import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3014",
    headless: true,
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
      args: ["--renderer-process-limit=1", "--disable-gpu"],
    },
  },
  webServer: [
    {
      command: "node tests/fixtures/supabase.mjs",
      url: "http://127.0.0.1:55441/health",
      reuseExistingServer: false,
    },
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3014",
      url: "http://127.0.0.1:3014",
      timeout: 180000,
      reuseExistingServer: false,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:55441",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon",
        SUPABASE_SERVICE_ROLE_KEY: "test-service",
        SITE_URL: "http://127.0.0.1:3014",
        CONTACT_RATE_SECRET: "test-only-not-production",
        TRUSTED_PROXY_IP_HEADER: "x-test-ip",
        RESEND_ALLOW_REPLIES: "false",
        RESEND_FROM_EMAIL: "onboarding@resend.dev",
        RESEND_API_KEY: "",
        RESEND_WEBHOOK_SECRET: "",
        MAILGUN_WEBHOOK_SIGNING_KEY: "",
      },
    },
  ],
  timeout: 60000,
});
