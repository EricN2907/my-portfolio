import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";
import {
  isOwner,
  verifyWebhook,
  nextMailState,
  validateFile,
} from "@/lib/security";
import { contactSchema } from "@/lib/models";
describe("owner boundary", () => {
  it("requires verified GitHub identity, never editable metadata", () => {
    expect(
      isOwner({ user_metadata: { sub: "136496226" }, identities: [] }),
    ).toBe(false);
    expect(
      isOwner({
        identities: [{ provider: "github", identity_data: { sub: "123" } }],
      }),
    ).toBe(false);
    expect(
      isOwner({
        identities: [
          { provider: "github", identity_data: { sub: "136496226" } },
        ],
      }),
    ).toBe(true);
  });
});
describe("mail safety", () => {
  it("validates signed webhooks and rejects expired/malformed signatures", () => {
    const timestamp = String(Math.floor(Date.now() / 1000)),
      token = "a".repeat(50),
      key = "test-only";
    const signature = createHmac("sha256", key)
      .update(timestamp + token)
      .digest("hex");
    expect(verifyWebhook({ timestamp, token, signature }, key)).toBe(true);
    expect(verifyWebhook({ timestamp, token, signature: "bad" }, key)).toBe(
      false,
    );
    expect(verifyWebhook({ timestamp: "0", token, signature }, key)).toBe(
      false,
    );
  });
  it("never regresses delivered and handles deferred failure", () => {
    expect(nextMailState("delivered", "accepted")).toBe("delivered");
    expect(nextMailState("accepted", "failed", "temporary")).toBe("accepted");
    expect(nextMailState("unknown", "failed", "permanent")).toBe("failed");
  });
  it("rejects header injection, oversized messages and arbitrary recipients", () => {
    const valid = {
      name: "Nam",
      email: "me@example.com",
      message: "Hello there",
      requestId: crypto.randomUUID(),
      website: "",
    };
    expect(contactSchema.safeParse(valid).success).toBe(true);
    expect(
      contactSchema.safeParse({
        ...valid,
        email: "me@example.com\r\nBcc: bad@example.com",
      }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...valid, message: "x".repeat(5001) }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...valid, to: "other@example.com" }).success,
    ).toBe(false);
  });
});
describe("uploads", () => {
  it("rejects MIME spoofing and oversized uploads", async () => {
    await expect(
      validateFile(Buffer.from("<script>bad</script>"), "image/png"),
    ).rejects.toThrow();
    await expect(
      validateFile(Buffer.alloc(10 * 1024 * 1024 + 1), "application/pdf"),
    ).rejects.toThrow();
    await expect(
      validateFile(Buffer.from("%PDF-1.7\nminimal\n%%EOF"), "application/pdf"),
    ).resolves.toBeUndefined();
  });
});
