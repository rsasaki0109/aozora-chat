import { test, expect } from "@playwright/test";

test.describe("API連携", () => {
  test.setTimeout(60000);
  test("テキストAPIが正しいデータを返す", async ({ request }) => {
    const res = await request.get("http://localhost:8000/api/text");
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.paragraphs).toBeDefined();
    expect(data.paragraphs.length).toBeGreaterThan(100);
  });

  test("各段落にid, chapter, textがある", async ({ request }) => {
    const res = await request.get("http://localhost:8000/api/text");
    const data = await res.json();
    const para = data.paragraphs[0];
    expect(para).toHaveProperty("id");
    expect(para).toHaveProperty("chapter");
    expect(para).toHaveProperty("text");
  });

  test("段落のchapterが正しい章名を持つ", async ({ request }) => {
    const res = await request.get("http://localhost:8000/api/text");
    const data = await res.json();
    const chapters = [...new Set(data.paragraphs.map((p: any) => p.chapter))];
    expect(chapters).toHaveLength(3);
    expect(chapters.some((c: string) => c.includes("先生と私"))).toBeTruthy();
    expect(chapters.some((c: string) => c.includes("両親と私"))).toBeTruthy();
    expect(chapters.some((c: string) => c.includes("先生と遺書"))).toBeTruthy();
  });

  test("キャラクターAPIが4人を返す", async ({ request }) => {
    const res = await request.get("http://localhost:8000/api/characters");
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.characters).toHaveLength(4);
  });

  test("各キャラクターにid, name, descriptionがある", async ({ request }) => {
    const res = await request.get("http://localhost:8000/api/characters");
    const data = await res.json();
    for (const char of data.characters) {
      expect(char).toHaveProperty("id");
      expect(char).toHaveProperty("name");
      expect(char).toHaveProperty("description");
    }
  });

  test("キャラクターIDが正しい", async ({ request }) => {
    const res = await request.get("http://localhost:8000/api/characters");
    const data = await res.json();
    const ids = data.characters.map((c: any) => c.id);
    expect(ids).toContain("sensei");
    expect(ids).toContain("k");
    expect(ids).toContain("watashi");
    expect(ids).toContain("ojosan");
  });

  test("チャットAPIが応答を返す", async ({ request }) => {
    const res = await request.post("http://localhost:8000/api/chat", {
      data: {
        character_id: "sensei",
        message: "テスト",
        current_chunk_id: 0,
      },
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.response).toBeDefined();
    expect(data.response.length).toBeGreaterThan(0);
  });

  test("存在しないキャラクターでエラーメッセージが返る", async ({ request }) => {
    const res = await request.post("http://localhost:8000/api/chat", {
      data: {
        character_id: "nonexistent",
        message: "テスト",
      },
    });
    const data = await res.json();
    expect(data.response).toContain("見つかりません");
  });

  test("チャットAPIがselected_textを受け取れる", async ({ request }) => {
    const res = await request.post("http://localhost:8000/api/chat", {
      data: {
        character_id: "sensei",
        message: "これはどういう意味ですか",
        selected_text: "私はその人を常に先生と呼んでいた",
        current_chunk_id: 0,
      },
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.response.length).toBeGreaterThan(0);
  });

  test("モデルAPIがモデル一覧を返す", async ({ request }) => {
    const res = await request.get("http://localhost:8000/api/models");
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.models.length).toBeGreaterThan(0);
    for (const model of data.models) {
      expect(model).toHaveProperty("id");
      expect(model).toHaveProperty("name");
      expect(model).toHaveProperty("installed");
    }
  });

  test("ストリーミングチャットAPIが応答を返す", async ({ request }) => {
    const res = await request.post("http://localhost:8000/api/chat/stream", {
      data: {
        character_id: "sensei",
        message: "テスト",
        current_chunk_id: 0,
      },
    });
    expect(res.ok()).toBeTruthy();
    const text = await res.text();
    expect(text.length).toBeGreaterThan(0);
  });

  test("チャットAPIがhistoryを受け取れる", async ({ request }) => {
    const res = await request.post("http://localhost:8000/api/chat", {
      data: {
        character_id: "sensei",
        message: "続きを教えてください",
        history: [
          { role: "user", content: "こんにちは" },
          { role: "assistant", content: "こんにちは。何かご質問がありますか。" },
        ],
      },
    });
    expect(res.ok()).toBeTruthy();
    const data = await res.json();
    expect(data.response.length).toBeGreaterThan(0);
  });
});
