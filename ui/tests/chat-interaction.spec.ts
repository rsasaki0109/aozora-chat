import { test, expect } from "@playwright/test";

function mockStreamResponse(page: any, text: string, delay = 0) {
  return page.route("**/api/chat/stream", (route: any) => {
    if (delay > 0) {
      return new Promise((resolve: any) =>
        setTimeout(
          () =>
            resolve(
              route.fulfill({
                status: 200,
                contentType: "text/plain; charset=utf-8",
                body: text,
              })
            ),
          delay
        )
      );
    }
    return route.fulfill({
      status: 200,
      contentType: "text/plain; charset=utf-8",
      body: text,
    });
  });
}

test.describe("チャット送受信", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("select", { timeout: 10000 });
  });

  test("メッセージを送信するとユーザーメッセージが表示される", async ({ page }) => {
    await mockStreamResponse(page, "OK");

    await page.locator("input[type='text']").fill("hello");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("text=hello").first()).toBeVisible();
  });

  test("送信後にキャラクターの応答が表示される", async ({ page }) => {
    await mockStreamResponse(page, "response-abc-123");

    await page.locator("input[type='text']").fill("question");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(
      page.locator("text=response-abc-123")
    ).toBeVisible({ timeout: 10000 });
  });

  test("送信中に考えていますが表示される", async ({ page }) => {
    await mockStreamResponse(page, "delayed", 3000);

    await page.locator("input[type='text']").fill("test");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("text=考えています")).toBeVisible();
  });

  test("送信中は入力欄が無効化される", async ({ page }) => {
    await mockStreamResponse(page, "delayed", 3000);

    await page.locator("input[type='text']").fill("test");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("input[type='text']")).toBeDisabled();
  });

  test("送信後に入力欄がクリアされる", async ({ page }) => {
    await mockStreamResponse(page, "ok");

    await page.locator("input[type='text']").fill("question");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("input[type='text']")).toHaveValue("");
  });

  test("Enterキーでメッセージを送信できる", async ({ page }) => {
    await mockStreamResponse(page, "enter-response");

    await page.locator("input[type='text']").fill("enter-test");
    await page.locator("input[type='text']").press("Enter");

    await expect(page.locator("text=enter-test").first()).toBeVisible();
  });

  test("複数メッセージが順番に表示される", async ({ page }) => {
    let callCount = 0;
    await page.route("**/api/chat/stream", (route: any) => {
      callCount++;
      route.fulfill({
        status: 200,
        contentType: "text/plain; charset=utf-8",
        body: `reply-${callCount}`,
      });
    });

    await page.locator("input[type='text']").fill("q1");
    await page.locator("button", { hasText: "送信" }).click();
    await expect(page.locator("text=reply-1")).toBeVisible({ timeout: 5000 });

    await page.locator("input[type='text']").fill("q2");
    await page.locator("button", { hasText: "送信" }).click();
    await expect(page.locator("text=reply-2")).toBeVisible({ timeout: 5000 });

    await expect(page.locator("text=q1")).toBeVisible();
    await expect(page.locator("text=q2")).toBeVisible();
  });

  test("応答にキャラクター名ラベルが表示される", async ({ page }) => {
    await mockStreamResponse(page, "labeled-response");

    await page.locator("input[type='text']").fill("test");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("text=labeled-response")).toBeVisible({
      timeout: 5000,
    });
    const labels = page.locator(".rounded-2xl .text-accent.font-bold");
    await expect(labels.first()).toContainText("先生");
  });

  test("APIエラー時にエラーメッセージが表示される", async ({ page }) => {
    await page.route("**/api/chat/stream", (route) => route.abort());

    await page.locator("input[type='text']").fill("test");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(
      page.locator("text=エラーが発生しました")
    ).toBeVisible({ timeout: 5000 });
  });
});
