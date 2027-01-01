import { expect, test } from "@playwright/test";

test.use({
  launchOptions: {
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    args: ["--renderer-process-limit=1", "--disable-gpu", "--autoplay-policy=no-user-gesture-required"],
  },
});

test("music starts on arrival and stays paused after a manual pause", async ({ page }) => {
  await page.route("https://**/*", route => route.abort());
  await page.goto("/");
  const player = page.locator("aside audio");
  await expect.poll(() => player.evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0);
  await expect(player).toHaveJSProperty("muted", false);
  await page.getByRole("button", { name: /^Tạm dừng The End/ }).click();
  await page.locator(".mega-center").click();
  await expect(player).toHaveJSProperty("paused", true);
});
