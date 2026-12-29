import { z } from "zod";
const text = z.string().trim().min(1).max(5000);
const line = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .regex(/^[^\r\n]*$/);
export const safeUrl = z
  .string()
  .max(2048)
  .refine(
    (v) => /^https:\/\//.test(v) || /^\/(?!\/)[^\\]*$/.test(v),
    "Use HTTPS or a local path",
  );
const linkUrl = z
  .string()
  .max(2048)
  .refine(
    (v) =>
      safeUrl.safeParse(v).success ||
      /^(mailto:[^\s@]+@[^\s@]+|tel:[+\d ()-]+)$/.test(v),
    "Invalid link",
  );
const icon = z
  .string()
  .max(100)
  .regex(/^[a-z0-9 -]+$/);
export const contentSchema = z
  .object({
    profile: z
      .object({
        name: line,
        role: line,
        tagline: text,
        avatar: safeUrl,
        cv: safeUrl,
        email: z.email(),
        phone: line,
        location: line,
        philosophy: text,
      })
      .strict(),
    projects: z
      .array(
        z
          .object({
            id: line,
            title: line,
            category: z.enum(["backend", "cloud", "ai"]),
            categoryLabel: line,
            description: text,
            image: safeUrl,
            github: safeUrl,
            tags: z.array(line).max(30),
            featured: z.boolean().optional(),
          })
          .strict(),
      )
      .max(50)
      .refine(
        (items) => new Set(items.map((item) => item.id)).size === items.length,
        "Project IDs must be unique",
      ),
    skills: z.array(z.object({ name: line, icon }).strict()).max(50),
    experience: z
      .array(
        z
          .object({
            period: line,
            role: line,
            organization: line,
            type: line,
            description: text,
            skills: z.array(line).max(30),
          })
          .strict(),
      )
      .max(30),
    socials: z
      .array(
        z
          .object({
            name: line,
            handle: line,
            url: linkUrl,
            icon,
            badgeClass: icon,
            isExternal: z.boolean().optional(),
          })
          .strict(),
      )
      .max(20),
    // Older drafts and published versions can still carry seasonal options.
    settings: z
      .object({
        season: z.enum(["normal", "christmas", "tet"]),
        effects: z.boolean(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .transform(({ profile, projects, skills, experience, socials }) => ({
    profile, projects, skills, experience, socials,
  }));
export type PortfolioContent = z.infer<typeof contentSchema>;
export const contactSchema = z
  .object({
    name: line.max(100),
    email: z
      .email()
      .max(254)
      .regex(/^[^\r\n]+$/),
    message: text.max(5000),
    requestId: z.uuid(),
    website: z.string().max(200).default(""),
  })
  .strict();
export const replySchema = z
  .object({
    requestId: z.uuid(),
    body: z.string().trim().min(1).max(10000),
    retryOf: z.uuid().optional(),
  })
  .strict();
export type MailState =
  "queued" | "sending" | "accepted" | "delivered" | "failed" | "unknown";
export function assetReferences(content: PortfolioContent): string[] {
  const refs = new Set<string>();
  const visit = (value: unknown) => {
    if (typeof value === "string") {
      const match = /^\/api\/media\/([0-9a-f-]{36})$/.exec(value);
      if (match) refs.add(z.uuid().parse(match[1]));
    } else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object")
      Object.values(value).forEach(visit);
  };
  visit(content);
  return [...refs];
}
