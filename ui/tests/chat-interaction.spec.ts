import { test, expect } from "@playwright/test";

test.describe("チャット送受信", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("select", { timeout: 10000 });
  });

  test("メッセージを送信するとユーザーメッセージが表示される", async ({ page }) => {
    // APIレスポンスをモックして高速化
    await page.route("**/api/chat", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ response: "テスト応答です。" }),
      })
    );

    await page.locator("input[type='text']").fill("こんにちは");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("text=こんにちは").first()).toBeVisible();
  });

  test("送信後にキャラクターの応答が表示される", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ response: "私は先生です。よろしく。" }),
      })
    );

    await page.locator("input[type='text']").fill("自己紹介してください");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(
      page.locator("text=私は先生です。よろしく。")
    ).toBeVisible({ timeout: 10000 });
  });

  test("送信中に「考えています...」が表示される", async ({ page }) => {
    // レスポンスを遅延
    await page.route("**/api/chat", (route) =>
      new Promise((resolve) =>
        setTimeout(
          () =>
            resolve(
              route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({ response: "応答" }),
              })
            ),
          2000
        )
      )
    );

    await page.locator("input[type='text']").fill("テスト");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("text=考えています...")).toBeVisible();
  });

  test("送信中は入力欄が無効化される", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      new Promise((resolve) =>
        setTimeout(
          () =>
            resolve(
              route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({ response: "応答" }),
              })
            ),
          2000
        )
      )
    );

    await page.locator("input[type='text']").fill("テスト");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("input[type='text']")).toBeDisabled();
  });

  test("送信後に入力欄がクリアされる", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ response: "応答" }),
      })
    );

    await page.locator("input[type='text']").fill("テスト質問");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(page.locator("input[type='text']")).toHaveValue("");
  });

  test("Enterキーでメッセージを送信できる", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ response: "Enter応答" }),
      })
    );

    await page.locator("input[type='text']").fill("Enterで送信");
    await page.locator("input[type='text']").press("Enter");

    await expect(page.locator("text=Enterで送信").first()).toBeVisible();
  });

  test("複数メッセージが順番に表示される", async ({ page }) => {
    let callCount = 0;
    await page.route("**/api/chat", (route) => {
      callCount++;
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ response: `応答${callCount}` }),
      });
    });

    await page.locator("input[type='text']").fill("質問1");
    await page.locator("button", { hasText: "送信" }).click();
    await expect(page.locator("text=応答1")).toBeVisible({ timeout: 5000 });

    await page.locator("input[type='text']").fill("質問2");
    await page.locator("button", { hasText: "送信" }).click();
    await expect(page.locator("text=応答2")).toBeVisible({ timeout: 5000 });

    // 両方のメッセージが存在する
    await expect(page.locator("text=質問1")).toBeVisible();
    await expect(page.locator("text=質問2")).toBeVisible();
  });

  test("応答にキャラクター名ラベルが表示される", async ({ page }) => {
    await page.route("**/api/chat", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ response: "テスト応答" }),
      })
    );

    await page.locator("input[type='text']").fill("テスト");
    await page.locator("button", { hasText: "送信" }).click();

    // 応答バブル内に「先生」ラベルがある
    const responseBubble = page.locator(".rounded-2xl", { hasText: "テスト応答" });
    await expect(responseBubble.locator("text=先生")).toBeVisible({
      timeout: 5000,
    });
  });

  test("APIエラー時にエラーメッセージが表示される", async ({ page }) => {
    await page.route("**/api/chat", (route) => route.abort());

    await page.locator("input[type='text']").fill("テスト");
    await page.locator("button", { hasText: "送信" }).click();

    await expect(
      page.locator("text=エラーが発生しました")
    ).toBeVisible({ timeout: 5000 });
  });
});
