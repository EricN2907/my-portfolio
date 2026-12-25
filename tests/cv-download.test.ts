import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cv/download/route";

const id = "11111111-1111-4111-8111-111111111111";
const download = vi.fn();
const session = vi.hoisted(() => vi.fn());
let cv: string;
let published: boolean;
let mime: string;
let ready: boolean;

vi.mock("@/lib/server/content", () => ({
  publishedContent: async () => ({ profile: { cv } }),
}));
vi.mock("@/lib/server/supabase", () => ({
  sessionClient: session,
  db: () => ({
    from(table: string) {
      return {
        select() { return this; },
        eq() { return this; },
        async single() {
          return { data: table === "site_state" ? { published_version: "live" } : { path: "cv.pdf", mime, ready } };
        },
        async maybeSingle() { return { data: published ? { asset_id: id } : null }; },
      };
    },
    storage: { from: () => ({ download }) },
  }),
}));

beforeEach(() => {
  cv = "/api/media/" + id;
  published = true;
  mime = "application/pdf";
  ready = true;
  download.mockReset();
  session.mockReset();
});

it("downloads the bundled PDF as an attachment", async () => {
  cv = "/Nguyen-Hoang-Nam-CV.pdf";
  const response = await GET();
  expect(response.headers.get("content-type")).toBe("application/pdf");
  expect(response.headers.get("content-disposition")).toBe('attachment; filename="Nguyen-Hoang-Nam-CV.pdf"');
  expect(Buffer.from(await response.arrayBuffer()).subarray(0, 5).toString()).toBe("%PDF-");
  expect(download).not.toHaveBeenCalled();
});

it("streams the current published PDF from private storage", async () => {
  download.mockResolvedValue({ data: new Blob(["%PDF-upload"]) });
  const response = await GET();
  expect(download).toHaveBeenCalledWith("cv.pdf");
  expect(response.headers.get("content-disposition")).toContain("attachment");
  expect(await response.text()).toBe("%PDF-upload");
});

it("never falls back to an owner session for draft PDFs", async () => {
  published = false;
  expect((await GET()).status).toBe(404);
  expect(session).not.toHaveBeenCalled();
  expect(download).not.toHaveBeenCalled();
});

it("rejects images and unfinished uploads", async () => {
  mime = "image/png";
  expect((await GET()).status).toBe(404);
  mime = "application/pdf";
  ready = false;
  expect((await GET()).status).toBe(404);
  expect(download).not.toHaveBeenCalled();
});

it.each(["/other.pdf", "/../.env.local", "https://example.org/file.pdf", "/api/media/bad"])(
  "rejects unapproved locations %s",
  async value => {
    cv = value;
    expect((await GET()).status).toBe(404);
    expect(download).not.toHaveBeenCalled();
  },
);
