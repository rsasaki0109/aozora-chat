import { test, expect } from "@playwright/test";

test.describe("ページ読み込み", () => {
  test("トップページが��常に表示される", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/aozora-chat/);
  });

  test("ヘッダーにアプリ名が表���される", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText("aozora-chat");
  });

  test("ヘッダーに作品��報が表示される", async ({ page }) => {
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
    // 作品選択・モデル選択・キャラクター選択の3つのselectがある
    const selects = page.locator("select");
    await expect(selects).toHaveCount(3);
  });

  test("モデル選択ドロップダウンが存在する", async ({ page }) => {
    await page.goto("/");
    const modelSelect = page.locator("select").nth(1);
    await expect(modelSelect).toBeVisible();
  });

  test("ローディング状態が表示さ��る", async ({ page }) => {
    await page.route("**/api/text", (route) => route.abort());
    await page.route("**/api/characters", (route) => route.abort());
    await page.route("**/api/models", (route) => route.abort());
    await page.goto("/");
    await expect(
      page.locator("text=aozora-chat").first()
    ).toBeVisible();
  });
});
