import { test, expect, type BrowserContext } from "@playwright/test";
test.beforeEach(async({context})=>{await context.route("https://**/*",route=>route.abort());});
function session(user = "11111111-1111-4111-8111-111111111111") {
  const part = (data: unknown) =>
    Buffer.from(JSON.stringify(data)).toString("base64url");
  return {
    access_token:
      part({ alg: "HS256", typ: "JWT" }) +
      "." +
      part({
        sub: user,
        exp: Math.floor(Date.now() / 1000) + 3600,
        aud: "authenticated",
        role: "authenticated",
      }) +
      ".test-only",
    refresh_token: "test-refresh",
    token_type: "bearer",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    expires_in: 3600,
    user: {
      id: user,
      aud: "authenticated",
      role: "authenticated",
      email: "owner@example.com",
    },
  };
}
async function login(context: BrowserContext, user?: string) {
  await context.addCookies([
    {
      name: "sb-127-auth-token",
      value:
        "base64-" +
        Buffer.from(JSON.stringify(session(user))).toString("base64url"),
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}
for (const width of [390, 1440]) {
  test("portfolio and web CV at " + width + "px", async ({ page, context }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    let weatherRequests = 0;
    await page.route("https://api.open-meteo.com/**", route => {
      weatherRequests++;
      return route.fulfill({ json: { current: { temperature_2m: 27, weather_code: 1, is_day: 1 } } });
    });
    await page.addInitScript(() => {
      // Reproduce an autoplay rejection even when the browser has remembered consent.
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        HTMLMediaElement.prototype.play = play;
        this.dataset.autoplayBlocked = "true";
        return Promise.reject(new DOMException("Interaction required", "NotAllowedError"));
      };
      localStorage.setItem("portfolio-season", window.innerWidth < 768 ? "christmas" : "tet");
      localStorage.setItem("theme", "dark");
    });
    await page.goto("/");
    await expect(page.locator("body")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("body[data-season], .season-toolbar, .season-particles, .festive-atmosphere, .seasonal-greeting")).toHaveCount(0);
    await expect(page.locator(".weather-temp")).toHaveText("27°C");
    expect(weatherRequests).toBe(1);
    expect(await page.evaluate(() => document.getAnimations().filter(a => a.effect?.getTiming().iterations === Infinity).length)).toBe(0);
    await expect(page.locator(".skill-pill .tech-icon")).toHaveCount(10);
    await expect(page.getByText("High Security")).toHaveCount(0);
    for (const link of ["https://zalo.me/0825561297", "https://github.com/EricN2907", "mailto:nemnguyenhoang2907@gmail.com"]) {
      await expect(page.locator(`a[href="${link}"]`)).toHaveCount(1);
      await expect(page.locator(`#contact a[href="${link}"]`)).toHaveCount(1);
    }
    await expect(page.locator('a[href="/cv"]')).toHaveCount(1);
    await expect(page.locator('a[href="/api/cv/download"]')).toHaveCount(1);
    await expect(page.locator("#about blockquote")).toHaveCount(1);
    await expect(page.locator('#about a[href*="spotify"], #about iframe, #about audio, aside input[type=file]')).toHaveCount(0);
    const dock = page.getByRole("complementary", { name: "Trình phát nhạc" });
    const player = dock.locator("audio");
    await expect(dock).toHaveCSS("position", "fixed");
    await expect(player).toBeHidden();
    await expect(player).toHaveAttribute("preload", "none");
    await expect(player).toHaveAttribute("src", "/music/the-end-of-the-world.mp3");
    await expect(player).toHaveAttribute("data-autoplay-blocked", "true");
    await expect(player).toHaveJSProperty("paused", true);
    await expect(dock.getByRole("status")).toHaveCount(0);
    await expect(player).toHaveJSProperty("controls", true);
    const mini = dock.locator("button svg path");
    const wave = dock.locator("[popover] svg path");
    const idleMini = await mini.getAttribute("d");
    const idleWave = await wave.getAttribute("d");
    await expect(dock).toHaveCSS("background-image", /dusk\.svg/);
    if (width === 390) await page.locator(".mega-center").click();
    else await page.keyboard.press("Enter");
    await expect.poll(() => player.evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0);
    await dock.getByRole("button", { name: "Điều khiển nhạc" }).click();
    await expect(player).toBeInViewport({ ratio: 1 });
    await expect(mini).toHaveAttribute("d", idleMini!);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(wave).not.toHaveAttribute("d", idleWave!);
    const firstBeat = await mini.getAttribute("d");
    await expect(mini).not.toHaveAttribute("d", firstBeat!);
    await expect.poll(() => wave.getAttribute("d").then(d => new Set(d?.match(/v\d+/g)).size)).toBeGreaterThan(2);
    await page.screenshot({ path: `test-results/player-${width}.png` });
    await dock.getByRole("button", { name: "Thu gọn" }).click();
    await expect(player).toBeHidden();
    await expect(player).toHaveJSProperty("paused", false);
    await dock.getByRole("button", { name: /^Tạm dừng The End/ }).click();
    await expect(mini).toHaveAttribute("d", idleMini!);
    await page.locator(".mega-center").click();
    await expect(player).toHaveJSProperty("paused", true);
    await dock.getByRole("button", { name: /^Phát The End/ }).click();
    await expect(mini).not.toHaveAttribute("d", idleMini!);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(mini).toHaveAttribute("d", idleMini!);
    await expect(player).toHaveJSProperty("paused", false);
    await expect(page).toHaveURL(/\/$/);
    const lazTar = page.locator("#experience .timeline-content").filter({ hasText: "LazTar" });
    await expect(lazTar.locator(".timeline-role")).toHaveText("Full Stack Developer");
    await expect(lazTar).toContainText("12 thành viên, gồm 2 BA, 3 QA và 7 Dev");
    await expect(lazTar).toContainText("chủ yếu làm backend");
    await expect(page.locator(".stats-container, .philosophy-principle, .social-hub-section")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "What I’m Learning" })).toBeVisible();
    const overflow = await page.locator(".tech-card, .timeline-meta, .skill-pill, .contact-socials, .hero-quick-actions")
      .evaluateAll(nodes => nodes.filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.className));
    expect(overflow).toEqual([]);
    await page.locator('.hero-quick-actions a[href="#contact"]').click();
    await expect(page.locator("#contact .email-text")).toBeInViewport();
    await expect(dock).toBeInViewport({ ratio: 1 });
    const bounds = await dock.boundingBox();
    expect(bounds!.x).toBeLessThan(32);
    expect(bounds!.y + bounds!.height).toBeGreaterThan(868);
    expect(bounds!.x + bounds!.width).toBeLessThan(width - 80);
    await dock.getByRole("button", { name: /^Tạm dừng The End/ }).click();
    await expect(player).toHaveJSProperty("paused", true);
    await page.getByRole("button", { name: "Back to top" }).click();
    await expect(page.locator(".mega-center")).toBeInViewport();
    await page.locator('.hero-quick-actions a[href="/cv"]').click();
    await expect(page).toHaveURL(/\/cv$/);
    await expect(page.getByRole("heading", { name: "Sinh viên Kỹ thuật phần mềm" })).toBeVisible();
    await expect(page.getByText("LazTar", { exact: true })).toBeVisible();
    await expect(page.locator("article").filter({ hasText: "LazTar" })).toContainText("2 BA, 3 QA và 7 Dev");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const button = page.getByRole("link", { name: "Tải CV PDF" });
    const [file, response] = await Promise.all([
      Promise.race([
        page.waitForEvent("download"),
        page.getByRole("alert").filter({ hasText: "Chưa tải được PDF" })
          .waitFor().then(() => { throw new Error("PDF download failed"); }),
      ]),
      page.waitForResponse(r => r.url().endsWith("/api/cv/download")).then(async r => {
        expect(r.status()).toBe(200);
        expect(r.headers()["content-type"]).toBe("application/pdf");
        expect(await r.finished()).toBeNull();
        return r;
      }),
      button.click(),
    ]);
    expect(response.headers()["content-disposition"]).toContain("attachment");
    expect(file.suggestedFilename()).toBe("Nguyen-Hoang-Nam-CV.pdf");
    expect(await file.failure()).toBeNull();
    await page.route("**/api/cv/download", route => route.fulfill({ status: 404 }));
    await button.click();
    await expect(page.getByRole("alert").filter({ hasText: "Chưa tải được PDF" })).toBeVisible();
    await expect(page).toHaveURL(/\/cv$/);
    expect(context.pages()).toHaveLength(1);
  });
}

test("public contact preserves failure and prevents duplicate clicks", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.locator("#name-input").fill("Visitor");
  await page.locator("#email-input").fill("visitor@example.com");
  await page.locator("#msg-input").fill("Please contact me about a project");
  await page.route("**/api/contact", (r) =>
    r.fulfill({
      status: 503,
      contentType: "application/json",
      body: '{"error":"unavailable"}',
    }),
  );
  await page.getByRole("button", { name: "Send Message", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Could not send" }),
  ).toBeVisible();
  await expect(page.locator("#msg-input")).toHaveValue(
    "Please contact me about a project",
  );
  let calls = 0;
  await page.route("**/api/contact", async (r) => {
    calls++;
    await new Promise((resolve) => setTimeout(resolve, 200));
    await r.fulfill({
      status: 202,
      contentType: "application/json",
      body: '{"accepted":true}',
    });
  });
  await page.getByRole("button", { name: "Send Message", exact: true }).click();
  await expect(
    page.getByText("Message received.", { exact: false }),
  ).toBeVisible();
  expect(calls).toBe(1);
  await expect(page.locator("#msg-input")).toHaveValue("");
});
test("anonymous and other GitHub users cannot read admin, API, drafts or media", async ({
  page,
  context,
}) => {
  await page.goto("/admin", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("button", { name: "Đăng nhập bằng GitHub" }),
  ).toBeVisible();
  expect((await page.request.get("/api/admin/contacts")).status()).toBe(401);
  expect((await page.request.get("/api/media/11111111-1111-4111-8111-111111111111")).status()).toBe(404);
  expect(
    (
      await page.request.get(
        "/admin/preview/11111111-1111-4111-8111-111111111111",
      )
    ).status(),
  ).toBe(404);
  await login(context, "22222222-2222-4222-8222-222222222222");
  expect((await page.request.get("/api/admin/contacts")).status()).toBe(403);
});
test("owner drafts, previews, publishes, restores and handles contacts", async ({
  page,
  context,
}) => {
  const draftName="Draft "+crypto.randomUUID().slice(0,8);
  await login(context);
  await page.goto("/admin", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("heading", { name: "Tổng quan", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".studio-stat")).toHaveCount(3);
  await page.screenshot({path:"test-results/admin-desktop.png",fullPage:true});
  await page.getByRole("button", { name: "Nội dung", exact: true }).click();
  await page.getByLabel("Tên", { exact: true }).fill(draftName);
  await page.getByRole("button", { name: "Lưu bản nháp", exact: true }).click();
  await expect(
    page.getByText("Đã lưu bản nháp.", { exact: false }),
  ).toBeVisible();
  const previewHref = await page
    .getByRole("link", { name: "Xem trước bản vừa lưu", exact: false })
    .getAttribute("href");
  const publicPage = await context.newPage();
  await publicPage.goto("/", { waitUntil: "domcontentloaded" });
  await expect(publicPage.locator(".mega-name")).not.toHaveText(
    draftName.toUpperCase(),
  );
  await publicPage.goto("/cv");
  await expect(publicPage.locator("h1")).not.toHaveText(draftName);
  await publicPage.goto(previewHref!, { waitUntil: "domcontentloaded" });
  await expect(publicPage.locator("body")).toHaveAttribute("data-theme", "dark");
  await expect(publicPage.locator("aside audio")).toHaveJSProperty("paused", true);
  // One second of silent mono PCM. No audio leaves the browser.
  const wav = Buffer.alloc(44 + 16000);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  await publicPage.getByRole("button", { name: "Điều khiển nhạc" }).click();
  await publicPage.getByLabel("Nghe thử trên máy này").setInputFiles({
    name: "silent.wav", mimeType: "audio/wav", buffer: wav,
  });
  const player = publicPage.locator("aside audio");
  await expect(player).toHaveAttribute("src", /^blob:/);
  await expect(player).toHaveJSProperty("controls", true);
  await expect(player).toHaveJSProperty("paused", true);
  await player.evaluate(async (audio: HTMLAudioElement) => {
    await audio.play();
    audio.pause();
  });
  await expect(player).toHaveJSProperty("duration", 1);
  await expect(publicPage).toHaveURL(new RegExp(previewHref! + "$"));
  await expect(publicPage.locator(".mega-name")).toHaveText(
    draftName.toUpperCase(),
  );
  page.on("dialog", (d) => d.accept());
  await page
    .getByRole("button", { name: "Xuất bản", exact: true })
    .first()
    .click();
  await expect(
    page.getByText("Đã xuất bản nội dung.", { exact: true }),
  ).toBeVisible();
  await publicPage.goto("/", { waitUntil: "domcontentloaded" });
  await expect(publicPage.locator(".mega-name")).toHaveText(
    draftName.toUpperCase(),
  );
  await publicPage.goto("/cv");
  await expect(publicPage.locator("h1")).toHaveText(draftName);
  await page
    .getByRole("button", { name: "Khôi phục thành nháp", exact: true })
    .first()
    .click();
  await expect(page.getByText("Đã tạo bản nháp khôi phục.")).toBeVisible();
  // Real Next.js contact API against the isolated test Supabase fixture.
  const response = await page.request.post("/api/contact", {
    headers: { origin: "http://127.0.0.1:3014", "x-test-ip": "192.0.2.10" },
    data: {
      name: "Browser Contact",
      email: "visitor@example.com",
      message: "A private test inquiry",
      website: "",
      requestId: crypto.randomUUID(),
    },
  });
  expect(response.status()).toBe(202);
  await page
    .getByRole("button", { name: "Hộp thư", exact: true })
    .first()
    .click();
  await page.getByRole("button").filter({ hasText: "Browser Contact" }).click();
  await expect(
    page.getByText("A private test inquiry", { exact: true }).first(),
  ).toBeVisible();
  await page.getByLabel("Trạng thái liên hệ").selectOption("processing");
  await expect(page.getByLabel("Trạng thái liên hệ")).toHaveValue("processing");
  await page
    .getByLabel("Trả lời", { exact: false })
    .fill("Thank you for your inquiry.");
  await page.getByRole("button", { name: "Gửi trả lời", exact: true }).click();
  await expect(page.getByText("replies_not_enabled")).toBeVisible();
  await page.getByRole("button", { name: "Nhật ký", exact: true }).click();
  await expect(page.getByText("mail.created", { exact: true })).toBeVisible();
  await page.getByRole("button",{name:"Email",exact:true}).click();
  await page.getByRole("button",{name:"Mở liên hệ",exact:true}).first().click();
  await expect(page.getByRole("heading",{name:"Browser Contact",exact:true})).toBeVisible();
  await publicPage.close();
});
test("mobile admin and public themes fit the viewport", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(context);
  await page.goto("/admin", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("heading", { name: "Tổng quan", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  await page.screenshot({
    path: "test-results/admin-mobile.png",
    fullPage: true,
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("body")).not.toHaveAttribute("data-theme", "dark");
  await page.screenshot({path:"test-results/public-light-mobile.png",fullPage:true});

  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "dark");
});
