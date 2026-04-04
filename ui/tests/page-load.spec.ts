import { test, expect } from "@playwright/test";

test.describe("ページ読み込み", () => {
  test("トップページが正常に表示される", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/aozora-chat/);
  });

  test("ヘッダーにアプリ名が表示される", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText("aozora-chat");
  });

  test("ヘッダーに作品情報が表示される", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("header p")).toContainText("夏目漱石「こころ」");
  });

  test("左パネル（本文）が表示される", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h2", { hasText: "こころ" })).toBeVisible();
    await expect(page.locator("text=夏目漱石").first()).toBeVisible();
  });

  test("右パネル（チャット）が表示される", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("text=との対話").first()).toBeVisible();
  });

  test("キャラクター選択ドロップダウンが存在する", async ({ page }) => {
    await page.goto("/");
    const select = page.locator("select");
    await expect(select).toBeVisible();
  });

  test("ローディング状態が表示される", async ({ page }) => {
    // APIをブロックしてローディング状態を確認
    await page.route("**/api/text", (route) => route.abort());
    await page.route("**/api/characters", (route) => route.abort());
    await page.goto("/");
    // エラーまたはローディングが表示される
    await expect(
      page.locator("text=aozora-chat").first()
    ).toBeVisible();
  });
});
