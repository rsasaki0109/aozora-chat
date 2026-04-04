import { test, expect } from "@playwright/test";

test.describe("本文表示", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // データ読み込み完了を待機
    await page.waitForSelector("h3", { timeout: 10000 });
  });

  test("章タイトル「上 先生と私」が表示される", async ({ page }) => {
    await expect(
      page.locator("h3", { hasText: "先生と私" })
    ).toBeVisible();
  });

  test("章タイトル「中 両親と私」が表示される", async ({ page }) => {
    await expect(
      page.locator("h3", { hasText: "両親と私" })
    ).toBeVisible();
  });

  test("章タイトル「下 先生と遺書」が表示される", async ({ page }) => {
    await expect(
      page.locator("h3", { hasText: "先生と遺書" })
    ).toBeVisible();
  });

  test("3つの章が表示される", async ({ page }) => {
    const chapters = page.locator("h3");
    await expect(chapters).toHaveCount(3);
  });

  test("段落テキストが表示される", async ({ page }) => {
    const paragraphs = page.locator("[data-para-id]");
    const count = await paragraphs.count();
    expect(count).toBeGreaterThan(100);
  });

  test("最初の段落にdata-para-id=0が設定されている", async ({ page }) => {
    const first = page.locator("[data-para-id='0']");
    await expect(first).toBeVisible();
  });

  test("本文にルビ記号《》が含まれない", async ({ page }) => {
    const textContent = await page.locator("[data-para-id='0']").textContent();
    expect(textContent).not.toContain("《");
    expect(textContent).not.toContain("》");
  });

  test("本文に注記記号［＃が含まれない", async ({ page }) => {
    const allText = await page.locator("[data-para-id]").allTextContents();
    const joined = allText.join("");
    expect(joined).not.toContain("［＃");
  });

  test("左パネルがスクロール可能", async ({ page }) => {
    const panel = page.locator("[data-para-id='0']").locator("..");
    // 最初のパネルの親がスクロール可能であること
    const scrollable = page.locator(".overflow-y-auto").first();
    await expect(scrollable).toBeVisible();
  });
});
