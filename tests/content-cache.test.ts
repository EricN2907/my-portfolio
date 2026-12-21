import {beforeEach,it,expect,vi} from "vitest";
const mocks=vi.hoisted(()=>({cache:new Map<string,unknown>(),content:{profile:{name:""}} as Record<string,unknown>}));
vi.mock("next/cache",()=>({unstable_cache:(fn:(...args:unknown[])=>Promise<unknown>,keys:string[])=>async(...args:unknown[])=>{const key=JSON.stringify([keys,args]);if(!mocks.cache.has(key))mocks.cache.set(key,await fn(...args));return mocks.cache.get(key);}}));
vi.mock("@/lib/server/supabase",()=>({db:()=>({from:(table:string)=>({select:()=>table==='site_state'?{single:async()=>({data:{published_version:'test-version'},error:null})}:{eq:()=>({single:async()=>({data:{content:mocks.content},error:null})})}})})}));
import {publishedContent} from "@/lib/server/content";
import {defaultContent} from "@/lib/default-content";
beforeEach(()=>{mocks.cache.clear();vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY','test');vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY','test');});
it('isolates published cache between Supabase environments and unconfigured builds',async()=>{
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://preview.example');mocks.content={...defaultContent,profile:{...defaultContent.profile,name:'Preview owner'}};
 expect((await publishedContent()).profile.name).toBe('Preview owner');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','https://production.example');mocks.content={...defaultContent,profile:{...defaultContent.profile,name:'Production owner'}};
 expect((await publishedContent()).profile.name).toBe('Production owner');
 vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL','');expect((await publishedContent()).profile.name).toBe(defaultContent.profile.name);
});
