import { test, expect } from "@playwright/test";

test.describe("モデル選択", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("select", { timeout: 10000 });
  });

  test("モデル選択ドロップダウンが存在する", async ({ page }) => {
    const modelSelect = page.locator("select").first();
    await expect(modelSelect).toBeVisible();
  });

  test("インストール済みモデルがデフォルト選択されている", async ({ page }) => {
    const modelSelect = page.locator("select").first();
    const value = await modelSelect.inputValue();
    expect(value.length).toBeGreaterThan(0);
  });

  test("複数のモデル選択肢がある", async ({ page }) => {
    const modelSelect = page.locator("select").first();
    const options = modelSelect.locator("option");
    const count = await options.count();
    expect(count).toBeGreaterThanOrEqual(2);
  });

  test("未インストールモデルは(未DL)表示", async ({ page }) => {
    const modelSelect = page.locator("select").first();
    const options = await modelSelect.locator("option").allTextContents();
    // 少なくとも1つは未DLのモデルがある（gemma4等）
    const hasUninstalled = options.some((o) => o.includes("未DL"));
    expect(hasUninstalled).toBeTruthy();
  });

  test("モデル選択を変更してもチャット履歴が保持される", async ({ page }) => {
    await page.route("**/api/chat/stream", (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/plain; charset=utf-8",
        body: "persist-check-ok",
      })
    );

    await page.locator("input[type='text']").fill("test-q");
    await page.locator("button", { hasText: "送信" }).click();
    await expect(page.locator("text=persist-check-ok")).toBeVisible({ timeout: 10000 });

    // インストール済みの別モデルに変更してもメッセージは残る
    const modelSelect = page.locator("select").first();
    await modelSelect.selectOption("gemma3:4b");
    await expect(page.locator("text=persist-check-ok")).toBeVisible();
  });
});
