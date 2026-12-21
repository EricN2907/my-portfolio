import "server-only";
export function env(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error("configuration_missing");
  return value;
}
export const configured = () =>
  !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
export const siteOrigin = () => new URL(env("SITE_URL")).origin;
export const inbox = () =>
  process.env.CONTACT_EMAIL || "nemnguyenhoang2907@gmail.com";
