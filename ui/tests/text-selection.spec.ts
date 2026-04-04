import { test, expect } from "@playwright/test";

test.describe("テキスト選択", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("[data-para-id='0']", { timeout: 10000 });
  });

  test("テキストを選択すると「選択中のテキスト」表示が出る", async ({ page }) => {
    // 最初の段落のテキストを選択
    const para = page.locator("[data-para-id='0']");
    await para.evaluate((el) => {
      const range = document.createRange();
      const textNode = el.firstChild;
      if (textNode) {
        range.setStart(textNode, 0);
        range.setEnd(textNode, Math.min(textNode.textContent!.length, 20));
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    });
    // mouseup イベントを発火
    await para.dispatchEvent("mouseup");

    await expect(page.locator("text=選択中のテキスト")).toBeVisible({
      timeout: 5000,
    });
  });

  test("選択テキストのクリアボタンが機能する", async ({ page }) => {
    const para = page.locator("[data-para-id='0']");
    await para.evaluate((el) => {
      const range = document.createRange();
      const textNode = el.firstChild;
      if (textNode) {
        range.setStart(textNode, 0);
        range.setEnd(textNode, Math.min(textNode.textContent!.length, 10));
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    });
    await para.dispatchEvent("mouseup");

    await expect(page.locator("text=選択中のテキスト")).toBeVisible({
      timeout: 5000,
    });

    // xボタンでクリア
    await page.locator("button", { hasText: "x" }).click();
    await expect(page.locator("text=選択中のテキスト")).not.toBeVisible();
  });
});
