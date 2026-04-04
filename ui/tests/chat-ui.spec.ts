import { test, expect } from "@playwright/test";

test.describe("チャットUI", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("select", { timeout: 10000 });
  });

  test("チャット入力欄が表示される", async ({ page }) => {
    const input = page.locator("input[type='text']");
    await expect(input).toBeVisible();
  });

  test("送信ボタンが表示される", async ({ page }) => {
    await expect(page.locator("button", { hasText: "送信" })).toBeVisible();
  });

  test("空入力で送信ボタンが無効化されている", async ({ page }) => {
    const button = page.locator("button", { hasText: "送信" });
    await expect(button).toBeDisabled();
  });

  test("テキスト入力で送信ボタンが有効化される", async ({ page }) => {
    await page.locator("input[type='text']").fill("テスト");
    const button = page.locator("button", { hasText: "送信" });
    await expect(button).toBeEnabled();
  });

  test("初期状態で例文が表示される", async ({ page }) => {
    await expect(
      page.locator("text=なぜ人を避けるのですか").first()
    ).toBeVisible();
  });

  test("初期状態でKの例文が表示される", async ({ page }) => {
    await expect(
      page.locator("text=Kとの関係について教えてください").first()
    ).toBeVisible();
  });

  test("プレースホルダーに先生が表示される", async ({ page }) => {
    const input = page.locator("input[type='text']");
    await expect(input).toHaveAttribute("placeholder", /先生に質問する/);
  });

  test("本文選択の案内テキストが表示される", async ({ page }) => {
    await expect(
      page.locator("text=本文を選択して質問することもできます")
    ).toBeVisible();
  });
});
