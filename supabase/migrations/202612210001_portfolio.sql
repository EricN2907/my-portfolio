-- Apply to a dedicated Supabase project. No public write policies.
begin;
create extension if not exists pgcrypto;
create table public.content_versions (
 id uuid primary key default gen_random_uuid(), content jsonb not null,
 actor_id uuid not null references auth.users(id), restored_from uuid references public.content_versions(id),
 created_at timestamptz not null default now()
);
create table public.site_state (id boolean primary key default true check(id), published_version uuid references public.content_versions(id));
insert into public.site_state(id) values(true);
create table public.assets (
 id uuid primary key, path text unique not null, mime text not null check(mime in ('image/jpeg','image/png','image/webp','application/pdf')),
 size integer not null check(size>0 and size<=10485760), ready boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.version_assets (
 version_id uuid references public.content_versions(id), asset_id uuid references public.assets(id) on delete restrict,
 primary key(version_id,asset_id)
);
create table public.contacts (
 id uuid primary key default gen_random_uuid(), request_id uuid unique not null,
 name text not null, email text not null, message text not null,
 status text not null default 'new' check(status in ('new','processing','resolved')),
 spam boolean not null default false, archived boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.outbox (
 id uuid primary key default gen_random_uuid(), contact_id uuid not null references public.contacts(id),
 request_id uuid unique not null, kind text not null check(kind in ('notification','reply')),
 recipient text not null, reply_to text not null, subject text not null, body text not null,
 state text not null default 'queued' check(state in ('queued','sending','accepted','delivered','failed','unknown')),
 provider_id text, error_code text, retry_of uuid references public.outbox(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.audit_log (
 id bigint generated always as identity primary key, actor_id uuid references auth.users(id),
 action text not null, target_id text not null, created_at timestamptz not null default now()
);
create table public.contact_limits (key text primary key, attempts int not null, expires_at timestamptz not null);
create table public.mail_events (
 event_id text primary key, token text unique not null, outbox_id uuid not null references public.outbox(id),
 event text not null, severity text, created_at timestamptz not null default now()
);
create index on public.contacts(created_at desc);
create index on public.outbox(contact_id,created_at desc);
create index on public.audit_log(created_at desc);
create index on public.version_assets(asset_id);
create index on public.contact_limits(expires_at);

-- Read immutable provider identity from auth.identities, never user_metadata.
create function public.is_portfolio_owner(who uuid default auth.uid()) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.identities where user_id=who and provider='github' and provider_id='136496226');
$$;
revoke all on function public.is_portfolio_owner(uuid) from public,anon;
grant execute on function public.is_portfolio_owner(uuid) to authenticated,service_role;
create function public.assert_portfolio_owner(who uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not public.is_portfolio_owner(who) then raise exception 'forbidden' using errcode='42501'; end if;
end $$;

create function public.save_version(p_actor uuid,p_content jsonb,p_assets uuid[],p_restore uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_content jsonb;
begin
 perform public.assert_portfolio_owner(p_actor);
 if p_restore is not null then
  select content into strict v_content from public.content_versions where id=p_restore;
 else v_content:=p_content; end if;
 if jsonb_typeof(v_content)<>'object' then raise exception 'invalid content'; end if;
 insert into public.content_versions(content,actor_id,restored_from) values(v_content,p_actor,p_restore) returning id into v_id;
 if p_restore is not null then
  insert into public.version_assets select v_id,asset_id from public.version_assets where version_id=p_restore;
 else
  if exists(select 1 from unnest(p_assets) a where not exists(select 1 from public.assets where id=a and ready)) then raise exception 'asset not ready'; end if;
  insert into public.version_assets select v_id,a from unnest(p_assets) a;
 end if;
 insert into public.audit_log(actor_id,action,target_id) values(p_actor,case when p_restore is null then 'content.saved' else 'content.restored' end,v_id::text);
 return v_id;
end $$;
create function public.publish_version(p_actor uuid,p_version uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform public.assert_portfolio_owner(p_actor);
 perform 1 from public.content_versions where id=p_version for share;
 if not found then raise exception 'version not found'; end if;
 update public.site_state set published_version=p_version where id;
 insert into public.audit_log(actor_id,action,target_id) values(p_actor,'content.published',p_version::text);
end $$;
create function public.update_contact(p_actor uuid,p_id uuid,p_status text,p_spam boolean,p_archived boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform public.assert_portfolio_owner(p_actor);
 update public.contacts set status=p_status,spam=p_spam,archived=p_archived where id=p_id;
 if not found then raise exception 'contact not found'; end if;
 insert into public.audit_log(actor_id,action,target_id) values(p_actor,'contact.updated',p_id::text);
end $$;

create function public.accept_contact(p_request uuid,p_name text,p_email text,p_message text,p_limit text,p_recipient text) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_existing public.contacts; v_count int;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into v_existing from public.contacts where request_id=p_request;
 if found then
  if v_existing.name<>p_name or v_existing.email<>p_email or v_existing.message<>p_message then raise exception 'request conflict' using errcode='23505'; end if;
  return v_existing.id;
 end if;
 delete from public.contact_limits where expires_at<now();
 insert into public.contact_limits(key,attempts,expires_at) values(p_limit,1,now()+interval '15 minutes')
 on conflict(key) do update set attempts=public.contact_limits.attempts+1 returning attempts into v_count;
 if v_count>5 then raise exception 'rate limited' using errcode='P0003'; end if;
 insert into public.contacts(request_id,name,email,message) values(p_request,p_name,p_email,p_message) returning id into v_id;
 insert into public.outbox(contact_id,request_id,kind,recipient,reply_to,subject,body)
 values(v_id,p_request,'notification',p_recipient,p_email,'Portfolio: new contact',p_name||E'\n'||p_email||E'\n\n'||p_message);
 insert into public.audit_log(action,target_id) values('contact.received',v_id::text);
 return v_id;
end $$;
create function public.create_reply(p_actor uuid,p_contact uuid,p_request uuid,p_body text,p_reply_to text,p_retry uuid default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_contact public.contacts; v_old public.outbox; v_id uuid;
begin
 perform public.assert_portfolio_owner(p_actor);
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into v_old from public.outbox where request_id=p_request;
 if found then
  if v_old.contact_id<>p_contact or v_old.kind<>'reply' or v_old.body<>p_body or v_old.retry_of is distinct from p_retry then raise exception 'request conflict' using errcode='23505'; end if;
  return v_old.id;
 end if;
 select * into strict v_contact from public.contacts where id=p_contact for update;
 if v_contact.spam then raise exception 'contact is spam'; end if;
 if p_retry is not null then
  select * into strict v_old from public.outbox where id=p_retry for update;
  if v_old.state<>'failed' or v_old.contact_id<>p_contact or v_old.kind<>'reply' then raise exception 'retry forbidden'; end if;
  if exists(select 1 from public.outbox where retry_of=p_retry) then raise exception 'already retried'; end if;
 end if;
 insert into public.outbox(contact_id,request_id,kind,recipient,reply_to,subject,body,retry_of)
 values(p_contact,p_request,'reply',v_contact.email,p_reply_to,'Re: Portfolio contact',p_body,p_retry) returning id into v_id;
 insert into public.audit_log(actor_id,action,target_id) values(p_actor,'mail.created',v_id::text);
 return v_id;
end $$;
create function public.claim_mail(p_id uuid) returns setof public.outbox
language plpgsql security definer set search_path='' as $$
begin
 update public.outbox set state='unknown',error_code='interrupted',updated_at=now() where id=p_id and state='sending' and updated_at<now()-interval '2 minutes';
 return query update public.outbox set state='sending',updated_at=now() where id=p_id and state='queued' returning *;
end $$;
create function public.finish_mail(p_id uuid,p_state text,p_provider text,p_error text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if p_state not in ('accepted','failed','unknown') then raise exception 'invalid state'; end if;
 update public.outbox set state=p_state,provider_id=coalesce(p_provider,provider_id),error_code=p_error,updated_at=now()
 where id=p_id and state in ('sending','unknown');
 if found then insert into public.audit_log(action,target_id) values('mail.'||p_state,p_id::text); end if;
end $$;
create function public.apply_mail_event(p_event text,p_token text,p_mail uuid,p_recipient text,p_kind text,p_severity text) returns void
language plpgsql security definer set search_path='' as $$
declare v_row public.outbox; v_state text;
begin
 select * into v_row from public.outbox where id=p_mail for update;
 if not found or v_row.recipient<>p_recipient then return; end if;
 insert into public.mail_events(event_id,token,outbox_id,event,severity) values(p_event,p_token,p_mail,p_kind,p_severity) on conflict do nothing;
 if not found then return; end if;
 v_state:=v_row.state;
 if v_state<>'delivered' then
  if p_kind='delivered' then v_state:='delivered';
  elsif p_kind='failed' and p_severity='permanent' then v_state:='failed';
  elsif p_kind='accepted' and v_state<>'failed' then v_state:='accepted'; end if;
 end if;
 update public.outbox set state=v_state,error_code=case when v_state='failed' then 'delivery_failed' else null end,updated_at=now() where id=p_mail;
 insert into public.audit_log(action,target_id) values('mail.event.'||p_kind,p_mail::text);
end $$;
create function public.retry_notification(p_actor uuid,p_id uuid,p_request uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare v public.outbox; v_id uuid;
begin
 perform public.assert_portfolio_owner(p_actor);
 select * into strict v from public.outbox where id=p_id for update;
 select id into v_id from public.outbox where retry_of=p_id;
 if found then return v_id; end if;
 if v.kind<>'notification' or v.state<>'failed' then raise exception 'retry forbidden'; end if;
 insert into public.outbox(contact_id,request_id,kind,recipient,reply_to,subject,body,retry_of)
 values(v.contact_id,p_request,v.kind,v.recipient,v.reply_to,v.subject,v.body,p_id) returning id into v_id;
 insert into public.audit_log(actor_id,action,target_id) values(p_actor,'mail.retry',v_id::text);
 return v_id;
end $$;
create function public.manage_asset(p_actor uuid,p_action text,p_id uuid,p_path text default null,p_mime text default null,p_size int default null) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform public.assert_portfolio_owner(p_actor);
 if p_action='create' then insert into public.assets(id,path,mime,size) values(p_id,p_path,p_mime,p_size);
 elsif p_action='ready' then update public.assets set ready=true where id=p_id;
 elsif p_action='delete' then delete from public.assets where id=p_id; -- FK rejects any historical reference
 else raise exception 'invalid action'; end if;
 insert into public.audit_log(actor_id,action,target_id) values(p_actor,'asset.'||p_action,p_id::text);
end $$;

-- RPC mutations use the server service key only. RLS adds owner-only read access.
DO $$ declare t text; r record; begin
 foreach t in array array['content_versions','site_state','assets','version_assets','contacts','outbox','audit_log','contact_limits','mail_events'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon,authenticated',t);
  if t<>'contact_limits' then
   execute format('grant select on public.%I to authenticated',t);
   execute format('create policy owner_read on public.%I for select to authenticated using (public.is_portfolio_owner())',t);
  end if;
  execute format('grant all on public.%I to service_role',t);
 end loop;
 for r in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in
 ('assert_portfolio_owner','save_version','publish_version','update_contact','accept_contact','create_reply','claim_mail','finish_mail','apply_mail_event','retry_notification','manage_asset') loop
  execute format('revoke all on function %s from public,anon,authenticated',r.sig);
  execute format('grant execute on function %s to service_role',r.sig);
 end loop;
end $$;
grant usage,select on all sequences in schema public to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('portfolio-private','portfolio-private',false,10485760,array['image/jpeg','image/png','image/webp','application/pdf']);
-- No storage.objects policies: all reads/writes go through verified server operations or scoped upload tokens.
commit;
