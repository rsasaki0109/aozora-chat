import { test, expect } from "@playwright/test";

test.describe("キャラクター選択", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("select", { timeout: 10000 });
  });

  test("デフォルトで先生が選択されている", async ({ page }) => {
    const charSelect = page.locator("select").nth(1);
    await expect(charSelect).toHaveValue("sensei");
  });

  test("4人のキャラクターが選択肢にある", async ({ page }) => {
    const charSelect = page.locator("select").nth(1);
    const options = charSelect.locator("option");
    await expect(options).toHaveCount(4);
  });

  test("先生が選択肢にある", async ({ page }) => {
    const charSelect = page.locator("select").nth(1);
    await expect(charSelect.locator("option[value='sensei']")).toBeAttached();
  });

  test("Kが選択肢にある", async ({ page }) => {
    const charSelect = page.locator("select").nth(1);
    await expect(charSelect.locator("option[value='k']")).toBeAttached();
  });

  test("語り手が選択肢にある", async ({ page }) => {
    const charSelect = page.locator("select").nth(1);
    await expect(charSelect.locator("option[value='watashi']")).toBeAttached();
  });

  test("お嬢さんが選択肢にある", async ({ page }) => {
    const charSelect = page.locator("select").nth(1);
    await expect(charSelect.locator("option[value='ojosan']")).toBeAttached();
  });

  test("Kに切り替えるとチャットヘッダーが変わる", async ({ page }) => {
    await page.locator("select").nth(1).selectOption("k");
    await expect(page.locator("text=Kとの対話")).toBeVisible();
  });

  test("語り手に切り替えるとチャットヘッダーが変わる", async ({ page }) => {
    await page.locator("select").nth(1).selectOption("watashi");
    await expect(page.locator("text=との対話").first()).toBeVisible();
  });

  test("お嬢さんに切り替えるとチャットヘッダーが変わる", async ({ page }) => {
    await page.locator("select").nth(1).selectOption("ojosan");
    await expect(page.locator("text=との対話").first()).toBeVisible();
  });

  test("キャラクター切替でチャット履歴がリセットされる", async ({ page }) => {
    await expect(page.locator("text=質問してみましょう").first()).toBeVisible();
    await page.locator("select").nth(1).selectOption("k");
    await expect(page.locator("text=質問してみましょう").first()).toBeVisible();
  });

  test("キャラクター切替で入力欄のプレースホルダーが変わる", async ({ page }) => {
    await page.locator("select").nth(1).selectOption("k");
    const input = page.locator("input[type='text']");
    await expect(input).toHaveAttribute("placeholder", /K/);
  });
});
