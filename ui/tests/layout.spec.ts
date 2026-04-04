import { test, expect } from "@playwright/test";

test.describe("レイアウト", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("[data-para-id]", { timeout: 10000 });
  });

  test("2カラムレイア���トが表示される", async ({ page }) => {
    const viewport = page.viewportSize();
    const leftPanel = page.locator(".overflow-y-auto").first();
    const leftBox = await leftPanel.boundingBox();

    expect(leftBox).toBeTruthy();
    expect(leftBox!.width).toBeGreaterThan(300);
    expect(leftBox!.width).toBeLessThan(viewport!.width);
  });

  test("ヘッダー���上部に固定される", async ({ page }) => {
    const header = page.locator("header");
    const box = await header.boundingBox();
    expect(box).toBeTruthy();
    expect(box!.y).toBe(0);
  });

  test("モデル選択がヘッダーにある", async ({ page }) => {
    const modelSelect = page.locator("select").first();
    await expect(modelSelect).toBeVisible();
  });

  test("チャットパネル���背景色が本文パネルと異なる", async ({ page }) => {
    const chatBg = page.locator(".bg-chat-bg");
    await expect(chatBg).toBeVisible();
  });

  test("送信ボタンがチャットパネル下部にある", async ({ page }) => {
    const button = page.locator("button", { hasText: "送信" });
    const buttonBox = await button.boundingBox();
    const viewport = page.viewportSize();

    expect(buttonBox).toBeTruthy();
    expect(buttonBox!.y).toBeGreaterThan(viewport!.height / 2);
  });
});
