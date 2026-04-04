import { test } from "@playwright/test";

const DOCS_DIR = "../docs";

test.describe("スクリーンショット撮影", () => {
  test("こころ - メイン画面", async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.goto("/");
    await page.waitForSelector("[data-para-id]", { timeout: 15000 });
    // 少しスクロールして本文を見せる
    await page.locator("[data-para-id='2']").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${DOCS_DIR}/screenshot-kokoro.png` });
  });

  test("こころ - チャット中", async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.route("**/api/chat/stream", (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/plain; charset=utf-8",
        body: "それは…なかなか答えにくい問いですね。私が人を避けるのは、怠惰からではありません。かつて私は、人を信じすぎたことがあります。その結果、取り返しのつかないことが起こりました。それ以来、人との距離を保つことが、私なりの誠実さなのです。あなたには、いずれ全てをお話しする日が来るかもしれません。",
      })
    );
    await page.goto("/");
    await page.waitForSelector("[data-para-id]", { timeout: 15000 });
    await page.locator("input[type='text']").fill("なぜ人を避けるのですか？");
    await page.locator("button", { hasText: "送信" }).click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${DOCS_DIR}/screenshot-chat.png` });
  });

  test("モバイル - チャット画面", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.route("**/api/chat/stream", (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/plain; charset=utf-8",
        body: "おれが走るのは、友との約束を守るためだ。セリヌンティウスがおれを信じて待っている。おれは、その信頼を裏切るわけにはいかぬ。",
      })
    );
    await page.goto("/");
    await page.waitForSelector("button", { timeout: 15000 });
    await page.locator("button", { hasText: "チャット" }).click();
    await page.locator("input[type='text']").fill("なぜ走るの？");
    await page.locator("button", { hasText: "送信" }).click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${DOCS_DIR}/screenshot-mobile.png` });
  });
});
