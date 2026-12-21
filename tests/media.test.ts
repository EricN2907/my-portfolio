import {it,expect,vi,beforeEach} from "vitest";
const mocks=vi.hoisted(()=>({published:true,download:vi.fn(),session:vi.fn()}));
vi.mock("@/lib/server/supabase",()=>({sessionClient:mocks.session,db:()=>({from:(table:string)=>({select:()=>({single:async()=>({data:{published_version:'version'},error:null}),eq:()=>table==='version_assets'?{eq:()=>({maybeSingle:async()=>({data:mocks.published?{asset_id:'id'}:null,error:null})})}:{single:async()=>({data:{path:'test.pdf',mime:'application/pdf',ready:true},error:null})}})}),storage:{from:()=>({download:mocks.download})}})}));
import {GET} from "@/app/api/media/[id]/route";
const context={params:Promise.resolve({id:'11111111-1111-4111-8111-111111111111'})};
beforeEach(()=>{mocks.published=true;mocks.download.mockReset();mocks.session.mockReset();vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','');});
it('streams a published PDF over the normal response cap with private cache headers',async()=>{
 const bytes=new Uint8Array(6*1024*1024);mocks.download.mockResolvedValue({data:new Blob([bytes],{type:'application/pdf'}),error:null});
 const r=await GET(new Request('http://localhost/api/media/id'),context);expect(r.status).toBe(200);expect(r.headers.get('content-length')).toBeNull();expect(r.headers.get('cache-control')).toBe('private, no-store');expect(r.headers.get('content-disposition')).toContain('attachment');
 let total=0;const reader=r.body!.getReader();while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;}expect(total).toBe(bytes.length);expect(mocks.session).not.toHaveBeenCalled();
});
it('does not download an unpublished asset for an anonymous visitor',async()=>{mocks.published=false;const r=await GET(new Request('http://localhost/api/media/id'),context);expect(r.status).toBe(404);expect(mocks.download).not.toHaveBeenCalled();});
