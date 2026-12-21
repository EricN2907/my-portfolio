import { beforeEach, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({ getUser: vi.fn(), db: vi.fn() }));
vi.mock("@/lib/server/supabase", () => ({
  sessionClient: async () => ({ auth: { getUser: mocks.getUser } }),
  db: mocks.db,
  rpc: vi.fn(),
}));
import { GET, POST } from "@/app/api/admin/[...segments]/route";
const context = { params: Promise.resolve({ segments: ["contacts"] }) };
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  mocks.getUser.mockReset();
  mocks.db.mockReset();
});
it("denies anonymous API reads and writes", async () => {
  mocks.getUser.mockResolvedValue({ data: { user: null }, error: null });
  expect(
    (
      await GET(
        new Request("http://localhost:3000/api/admin/contacts"),
        context,
      )
    ).status,
  ).toBe(401);
  expect(
    (
      await POST(
        new Request("http://localhost:3000/api/admin/content", {
          method: "POST",
        }),
        context,
      )
    ).status,
  ).toBe(401);
  expect(mocks.db).not.toHaveBeenCalled();
});
it("denies forged metadata and other GitHub identities", async () => {
  mocks.getUser.mockResolvedValue({
    data: {
      user: {
        id: "other",
        user_metadata: { sub: "136496226" },
        identities: [{ provider: "github", identity_data: { sub: "123" } }],
      },
    },
    error: null,
  });
  expect(
    (
      await GET(
        new Request("http://localhost:3000/api/admin/contacts"),
        context,
      )
    ).status,
  ).toBe(403);
  expect(mocks.db).not.toHaveBeenCalled();
});
it("requires same-origin for authenticated mutations", async () => {
  mocks.getUser.mockResolvedValue({
    data: {
      user: {
        id: "owner",
        identities: [
          { provider: "github", identity_data: { sub: "136496226" } },
        ],
      },
    },
    error: null,
  });
  expect(
    (
      await POST(
        new Request("http://localhost:3000/api/admin/content", {
          method: "POST",
          headers: { origin: "https://other.example" },
        }),
        context,
      )
    ).status,
  ).toBe(403);
  expect(mocks.db).not.toHaveBeenCalled();
});
