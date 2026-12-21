import { beforeEach, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), send: vi.fn() }));
vi.mock("@/lib/server/supabase", () => ({
  rpc: mocks.rpc,
  sessionClient: vi.fn(),
}));
vi.mock("@/lib/server/mail", () => ({
  sendMail: mocks.send,
  notificationFor: vi.fn(async () => "mail-id"),
}));
import { POST } from "@/app/api/contact/route";
const input = {
  name: "Visitor",
  email: "visitor@example.com",
  message: "Hello there",
  requestId: crypto.randomUUID(),
  website: "",
};
function request(data: unknown = input, origin = "http://localhost:3000") {
  return new Request("http://localhost:3000/api/contact", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      origin,
      "x-test-ip": "192.0.2.1",
    },
    body: JSON.stringify(data),
  });
}
beforeEach(() => {
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubEnv("CONTACT_RATE_SECRET", "test-only-secret");
  vi.stubEnv("TRUSTED_PROXY_IP_HEADER", "x-test-ip");
  mocks.rpc.mockReset().mockResolvedValue("contact-id");
  mocks.send.mockReset().mockResolvedValue(null);
});
it("saves before sending and acknowledges persisted contacts", async () => {
  const r = await POST(request());
  expect(r.status).toBe(202);
  expect(mocks.rpc).toHaveBeenCalledWith(
    "accept_contact",
    expect.objectContaining({
      p_email: input.email,
      p_recipient: "nemnguyenhoang2907@gmail.com",
    }),
  );
  expect(mocks.rpc.mock.invocationCallOrder[0]).toBeLessThan(
    mocks.send.mock.invocationCallOrder[0],
  );
  expect(JSON.stringify(mocks.rpc.mock.calls)).not.toContain("192.0.2.1");
});
it("does not claim success when database fails", async () => {
  mocks.rpc.mockRejectedValue(Error("private-error"));
  const r = await POST(request());
  expect(r.status).toBe(503);
  expect(mocks.send).not.toHaveBeenCalled();
  expect(await r.text()).not.toContain("private-error");
});
it("keeps persisted contact accepted if notification fails", async () => {
  mocks.send.mockRejectedValue(Error("failure"));
  expect((await POST(request())).status).toBe(202);
});
it("rejects foreign-origin, arbitrary recipients and invalid input before writes", async () => {
  expect((await POST(request(input, "https://other.example"))).status).toBe(
    403,
  );
  expect(
    (await POST(request({ ...input, to: "other@example.com" }))).status,
  ).toBe(400);
  expect((await POST(request({ ...input, email: "bad" }))).status).toBe(400);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("silently drops honeypot submissions", async () => {
  expect((await POST(request({ ...input, website: "bot" }))).status).toBe(202);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("returns 429 on the database rate limit", async () => {
  mocks.rpc.mockRejectedValue({ code: "P0003" });
  expect((await POST(request())).status).toBe(429);
});
it("bounds the actual body size", async () => {
  expect(
    (await POST(request({ ...input, message: "x".repeat(20000) }))).status,
  ).toBe(413);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
