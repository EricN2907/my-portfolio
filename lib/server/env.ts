import "server-only";
export function env(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("configuration_missing");
  return value;
}
export const configured = () =>
  ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]
    .every(name => Boolean(process.env[name]?.trim()));
export const siteOrigin = () => new URL(env("SITE_URL")).origin;
export const inbox = () =>
  process.env.CONTACT_EMAIL || "nemnguyenhoang2907@gmail.com";
