import { beforeEach, it, expect, vi } from "vitest";
import { Webhook } from "svix";
const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/server/supabase", () => ({
  rpc: mocks.rpc,
  sessionClient: vi.fn(),
}));
import { POST } from "@/app/api/webhooks/resend/route";
const secret = `whsec_${Buffer.from("test-only-webhook-secret-32-bytes!").toString("base64")}`;
const mail = "11111111-1111-4111-8111-111111111111";
const provider = "22222222-2222-4222-8222-222222222222";
function payload(type = "email.delivered") {
  return {
    type,
    created_at: new Date().toISOString(),
    data: {
      email_id: provider,
      created_at: new Date().toISOString(),
      from: "Portfolio <portfolio@ericn2907.id.vn>",
      to: ["owner@example.com"],
      subject: "PRIVATE_SUBJECT",
      tags: { portfolio_mail_id: mail },
    },
  };
}
function request(
  body: unknown = payload(),
  options: {
    date?: Date;
    id?: string;
    tamper?: boolean;
    omit?: boolean;
    raw?: string;
  } = {},
) {
  const raw = options.raw ?? JSON.stringify(body),
    date = options.date ?? new Date(),
    id = options.id ?? "msg_test_event_1";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (!options.omit)
    Object.assign(headers, {
      "svix-id": id,
      "svix-timestamp": String(Math.floor(date.getTime() / 1000)),
      "svix-signature": new Webhook(secret).sign(id, date, raw),
    });
  return new Request("http://localhost/api/webhooks/resend", {
    method: "POST",
    headers,
    body: options.tamper ? raw + " " : raw,
  });
}
beforeEach(() => {
  vi.stubEnv("RESEND_WEBHOOK_SECRET", secret);
  mocks.rpc.mockReset().mockResolvedValue(null);
});
it("verifies the exact signed body before any database operation", async () => {
  expect((await POST(request(payload(), { tamper: true }))).status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it.each([{ omit: true }, { date: new Date(0) }])(
  "rejects missing or expired signatures before writes: %o",
  async (options) => {
    expect((await POST(request(payload(), options))).status).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
  },
);
it("preserves raw whitespace while verifying and stores only safe event metadata", async () => {
  const raw = JSON.stringify(
    { ...payload(), private_body: "SECRET_SENTINEL" },
    null,
    2,
  );
  expect((await POST(request(null, { raw }))).status).toBe(200);
  expect(mocks.rpc).toHaveBeenCalledWith("apply_mail_event", {
    p_event: "resend:msg_test_event_1",
    p_token: "resend:msg_test_event_1",
    p_mail: mail,
    p_recipient: "owner@example.com",
    p_kind: "delivered",
    p_severity: null,
  });
  const saved = JSON.stringify(mocks.rpc.mock.calls);
  expect(saved).not.toContain("SECRET_SENTINEL");
  expect(saved).not.toContain("PRIVATE_SUBJECT");
});
it.each([
  ["email.sent", "accepted", null],
  ["email.delivery_delayed", "accepted", null],
  ["email.bounced", "failed", "permanent"],
  ["email.failed", "failed", "permanent"],
  ["email.suppressed", "failed", "permanent"],
])("maps %s to the persisted mail lifecycle", async (type, kind, severity) => {
  expect((await POST(request(payload(type!)))).status).toBe(200);
  expect(mocks.rpc).toHaveBeenCalledWith(
    "apply_mail_event",
    expect.objectContaining({ p_kind: kind, p_severity: severity }),
  );
});
it("keeps the signed delivery identifier stable for database deduplication", async () => {
  await POST(request());
  await POST(request());
  expect(mocks.rpc).toHaveBeenCalledTimes(2);
  expect(mocks.rpc.mock.calls[0]).toEqual(mocks.rpc.mock.calls[1]);
});
it("ignores unsupported or unrelated messages without database writes", async () => {
  expect((await POST(request(payload("email.opened")))).status).toBe(200);
  const unrelated = payload();
  unrelated.data.tags.portfolio_mail_id = "not-a-portfolio-id";
  expect((await POST(request(unrelated))).status).toBe(200);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("rejects a signed null payload cleanly", async () => {
  expect((await POST(request(null))).status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("bounds the raw payload before verification", async () => {
  expect((await POST(request({ padding: "x".repeat(65537) }))).status).toBe(
    413,
  );
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("does not acknowledge a database outage as processed", async () => {
  mocks.rpc.mockRejectedValue(new Error("PRIVATE_DATABASE_ERROR"));
  const r = await POST(request());
  expect(r.status).toBe(503);
  expect(await r.text()).not.toContain("PRIVATE_DATABASE_ERROR");
});
