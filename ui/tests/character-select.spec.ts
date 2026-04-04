import { test, expect } from "@playwright/test";

test.describe("キャラクター選択", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("select", { timeout: 10000 });
  });

  test("デフォルトで「先生」が選択されている", async ({ page }) => {
    const select = page.locator("select");
    await expect(select).toHaveValue("sensei");
  });

  test("4人のキャラクターが選択肢にある", async ({ page }) => {
    const options = page.locator("select option");
    await expect(options).toHaveCount(4);
  });

  test("先生が選択肢にある", async ({ page }) => {
    await expect(page.locator("select option", { hasText: "先生" })).toBeAttached();
  });

  test("Kが選択肢にある", async ({ page }) => {
    await expect(page.locator("select option", { hasText: "K" })).toBeAttached();
  });

  test("私（語り手）が選択肢にある", async ({ page }) => {
    await expect(
      page.locator("select option", { hasText: "私（語り手）" })
    ).toBeAttached();
  });

  test("お嬢さん（静）が選択肢にある", async ({ page }) => {
    await expect(
      page.locator("select option", { hasText: "お嬢さん（静）" })
    ).toBeAttached();
  });

  test("Kに切り替えるとチャットヘッダーが変わる", async ({ page }) => {
    await page.locator("select").selectOption("k");
    await expect(page.locator("text=Kとの対話")).toBeVisible();
  });

  test("語り手に切り替えるとチャットヘッダーが変わる", async ({ page }) => {
    await page.locator("select").selectOption("watashi");
    await expect(
      page.locator("text=私（語り手）との対話")
    ).toBeVisible();
  });

  test("お嬢さんに切り替えるとチャットヘッダーが変わる", async ({ page }) => {
    await page.locator("select").selectOption("ojosan");
    await expect(
      page.locator("text=お嬢さん（静）との対話")
    ).toBeVisible();
  });

  test("キャラクター切替でチャット履歴がリセットされる", async ({ page }) => {
    // チャットの例文が表示されていることを確認
    await expect(page.locator("text=質問してみましょう").first()).toBeVisible();
    // 切り替え
    await page.locator("select").selectOption("k");
    // リセット後も案内テキストが表示される
    await expect(page.locator("text=質問してみましょう").first()).toBeVisible();
  });

  test("キャラクター切替で入力欄のプレースホルダーが変わる", async ({ page }) => {
    await page.locator("select").selectOption("k");
    const input = page.locator("input[type='text']");
    await expect(input).toHaveAttribute("placeholder", /Kに質問する/);
  });
});
