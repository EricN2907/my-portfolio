import {beforeEach,it,expect,vi} from "vitest";
import {createHmac} from "node:crypto";
const mocks=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock("@/lib/server/supabase",()=>({rpc:mocks.rpc,sessionClient:vi.fn()}));
import {POST} from "@/app/api/webhooks/mailgun/route";
const mail=crypto.randomUUID();
function payload(){const timestamp=String(Math.floor(Date.now()/1000)),token='t'.repeat(50);return {signature:{timestamp,token,signature:createHmac('sha256','test-signing-key').update(timestamp+token).digest('hex')},'event-data':{id:'event-1',event:'delivered',recipient:'owner@example.com','user-variables':{portfolio_mail_id:mail}}};}
const request=(body:unknown)=>new Request('http://localhost/api/webhooks/mailgun',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
beforeEach(()=>{vi.stubEnv('MAILGUN_WEBHOOK_SIGNING_KEY','test-signing-key');mocks.rpc.mockReset().mockResolvedValue(null);});
it('requires a valid signature before any database operation',async()=>{const body=payload();body.signature.signature='0'.repeat(64);expect((await POST(request(body))).status).toBe(406);expect(mocks.rpc).not.toHaveBeenCalled();});
it('stores only event identifiers, correlation, recipient and status',async()=>{const body={...payload(),arbitrary:'SECRET_SENTINEL'};expect((await POST(request(body))).status).toBe(200);expect(mocks.rpc).toHaveBeenCalledWith('apply_mail_event',expect.objectContaining({p_event:'event-1',p_mail:mail,p_kind:'delivered'}));expect(JSON.stringify(mocks.rpc.mock.calls)).not.toContain('SECRET_SENTINEL');});
it('rejects a null request cleanly',async()=>{expect((await POST(request(null))).status).toBe(400);expect(mocks.rpc).not.toHaveBeenCalled();});
