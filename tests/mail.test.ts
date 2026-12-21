import { beforeEach, describe, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/server/supabase", () => ({ rpc: mocks.rpc, db: vi.fn() }));
import { sendMail } from "@/lib/server/mail";
const row = {
  id: "mail-id",
  kind: "notification",
  recipient: "owner@example.com",
  reply_to: "visitor@example.com",
  subject: "Portfolio",
  body: "Private body",
};
beforeEach(() => {
  vi.restoreAllMocks();
  mocks.rpc.mockReset();
  mocks.rpc.mockImplementation(async (name) =>
    name === "claim_mail" ? [row] : null,
  );
  vi.stubEnv("RESEND_FROM_EMAIL", "portfolio@ericn2907.id.vn");
  vi.stubEnv("RESEND_API_KEY", "test-secret");
  vi.stubEnv("RESEND_ALLOW_REPLIES", "false");
});
describe("Resend dispatch", () => {
  it("records acceptance with message correlation, fixed recipient and Reply-To", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ id: "provider-id" }), { status: 200 }),
      );
    await sendMail("mail-id");
    const options = fetch.mock.calls[0][1]!;
    expect(fetch.mock.calls[0][0]).toBe("https://api.resend.com/emails");
    const body = JSON.parse(options.body as string);
    expect(body).toEqual({
      from: "EricNem Portfolio <portfolio@ericn2907.id.vn>",
      to: ["owner@example.com"],
      reply_to: "visitor@example.com",
      subject: "Portfolio",
      text: "Private body",
      tags: [{ name: "portfolio_mail_id", value: "mail-id" }],
    });
    expect(new Headers(options.headers).get("Idempotency-Key")).toBe(
      "portfolio/mail-id",
    );
    expect(mocks.rpc).toHaveBeenLastCalledWith(
      "finish_mail",
      expect.objectContaining({
        p_state: "accepted",
        p_provider: "provider-id",
      }),
    );
  });
  it("does not resend an already claimed record", async () => {
    mocks.rpc.mockResolvedValue([]);
    const fetch = vi.spyOn(globalThis, "fetch");
    await sendMail("mail-id");
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each([400, 401, 429])(
    "records explicit rejection %s as failed without raw body",
    async (status) => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response("SECRET_BODY", { status }),
      );
      await sendMail("mail-id");
      expect(mocks.rpc).toHaveBeenLastCalledWith(
        "finish_mail",
        expect.objectContaining({
          p_state: "failed",
          p_error: `resend_http_${status}`,
        }),
      );
      expect(JSON.stringify(mocks.rpc.mock.calls)).not.toContain("SECRET_BODY");
    },
  );
  it.each([500, 502, 408, 409])(
    "keeps ambiguous %s uncertain",
    async (status) => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response("", { status }),
      );
      await sendMail("mail-id");
      expect(mocks.rpc).toHaveBeenLastCalledWith(
        "finish_mail",
        expect.objectContaining({ p_state: "unknown" }),
      );
    },
  );
  it("does not retry timeouts", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new DOMException("test-secret", "TimeoutError"));
    await sendMail("mail-id");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(mocks.rpc).toHaveBeenLastCalledWith(
      "finish_mail",
      expect.objectContaining({
        p_state: "unknown",
        p_error: "unconfirmed_transport",
      }),
    );
  });
  it("blocks replies from the test sender even if the feature flag was accidentally enabled", async () => {
    vi.stubEnv("RESEND_ALLOW_REPLIES", "true");
    vi.stubEnv("RESEND_FROM_EMAIL", "onboarding@resend.dev");
    mocks.rpc.mockImplementation(async (name) =>
      name === "claim_mail" ? [{ ...row, kind: "reply" }] : null,
    );
    const fetch = vi.spyOn(globalThis, "fetch");
    await sendMail("mail-id");
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenLastCalledWith(
      "finish_mail",
      expect.objectContaining({
        p_state: "failed",
        p_error: "replies_not_enabled",
      }),
    );
  });
  it("blocks replies until explicitly enabled for the verified sender", async () => {
    mocks.rpc.mockImplementation(async (name) =>
      name === "claim_mail" ? [{ ...row, kind: "reply" }] : null,
    );
    const fetch = vi.spyOn(globalThis, "fetch");
    await sendMail("mail-id");
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenLastCalledWith(
      "finish_mail",
      expect.objectContaining({
        p_state: "failed",
        p_error: "replies_not_enabled",
      }),
    );
  });
  it("sends an enabled reply only to the saved recipient with the saved Reply-To", async () => {
    vi.stubEnv("RESEND_ALLOW_REPLIES", "true");
    mocks.rpc.mockImplementation(async (name) =>
      name === "claim_mail"
        ? [
            {
              ...row,
              kind: "reply",
              recipient: "visitor@example.com",
              reply_to: "owner@example.com",
            },
          ]
        : null,
    );
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ id: "reply-provider-id" }), {
          status: 200,
        }),
      );
    await sendMail("mail-id");
    expect(JSON.parse(fetch.mock.calls[0][1]!.body as string)).toMatchObject({
      to: ["visitor@example.com"],
      reply_to: "owner@example.com",
    });
  });
  it("does not treat a success response without an email ID as accepted", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response("{}", { status: 200 }),
    );
    await sendMail("mail-id");
    expect(mocks.rpc).toHaveBeenLastCalledWith(
      "finish_mail",
      expect.objectContaining({
        p_state: "unknown",
        p_error: "unconfirmed_response",
      }),
    );
  });
  it("fails safely before network access when credentials are missing", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const fetch = vi.spyOn(globalThis, "fetch");
    await sendMail("mail-id");
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenLastCalledWith(
      "finish_mail",
      expect.objectContaining({
        p_state: "failed",
        p_error: "mail_not_configured",
      }),
    );
  });
  it("rejects an invalid configured sender before network access", async () => {
    vi.stubEnv(
      "RESEND_FROM_EMAIL",
      "sender@example.com\r\nBcc: other@example.com",
    );
    const fetch = vi.spyOn(globalThis, "fetch");
    await sendMail("mail-id");
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenLastCalledWith(
      "finish_mail",
      expect.objectContaining({
        p_state: "failed",
        p_error: "mail_not_configured",
      }),
    );
  });
});
