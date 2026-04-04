import { test, expect } from "@playwright/test";

test.describe("モバイル表示", () => {
  test.use({ viewport: { width: 375, height: 812 } }); // iPhone風

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("[data-para-id]", { timeout: 10000 });
  });

  test("タブ切替UIが表示される", async ({ page }) => {
    await expect(page.locator("button", { hasText: "本文" })).toBeVisible();
    await expect(page.locator("button", { hasText: "チャット" })).toBeVisible();
  });

  test("初期状態で本文タブがアクティブ", async ({ page }) => {
    const textTab = page.locator("button", { hasText: "本文" });
    await expect(textTab).toHaveClass(/border-accent/);
  });

  test("チャットタブに切り替えると入力欄が表示される", async ({ page }) => {
    await page.locator("button", { hasText: "チャット" }).click();
    await expect(page.locator("input[type='text']")).toBeVisible();
  });

  test("本文タブに戻ると本文が表示される", async ({ page }) => {
    await page.locator("button", { hasText: "チャット" }).click();
    await page.locator("button", { hasText: "本文" }).click();
    await expect(page.locator("[data-para-id='0']")).toBeVisible();
  });

  test("ヘッダーの作品情報がモバイルでは非表示", async ({ page }) => {
    const subtitle = page.locator("header p");
    await expect(subtitle).toBeHidden();
  });

  test("モバイルでもチャット送受信できる", async ({ page }) => {
    await page.route("**/api/chat/stream", (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/plain; charset=utf-8",
        body: "モバイル応答",
      })
    );

    await page.locator("button", { hasText: "チャット" }).click();
    await page.locator("input[type='text']").fill("テスト");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("text=モバイル応答")).toBeVisible({
      timeout: 5000,
    });
  });
});
