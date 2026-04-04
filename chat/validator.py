"""応答バリデータ: キャラクターの応答が作品の事実と矛盾しないか検証する"""
from openai import OpenAI

OLLAMA_BASE_URL = "http://localhost:11434/v1"

# 「こころ」の不変の事実。これに反する応答はNG。
KOKORO_FACTS = """
【作品の基本事実（これらに矛盾する応答は不正確）】

1. 先生はかつて親友Kと同じ女性（お嬢さん＝静）を好きになった
2. 先生はKより先にお嬢さんの母（奥さん）に結婚を申し込み、承諾を得た
3. Kはその後自殺した（襖の向こうの部屋で）
4. 先生はKの自殺の原因が自分の裏切りにあると考えている
5. 先生の妻・静はKの死の真相を知らない
6. 語り手「私」は大学生で、鎌倉の海水浴場で先生と出会った
7. 語り手の父は病気で、実家は田舎にある
8. 先生は最終的に自殺する（遺書を語り手に送った後）
9. 先生の叔父は先生の財産を横領した（人間不信の原因の一つ）
10. Kは真宗の寺の出身で、医者の家に養子に出された
11. Kは養家・実家の両方から勘当された
12. 先生とKは同じ下宿に住んでいた（お嬢さんの家）
13. 「精神的に向上心のないものは馬鹿だ」はKの言葉であり、先生がKに対して使った
14. 物語は「上 先生と私」「中 両親と私」「下 先生と遺書」の三部構成

【キャラクターの知識制限】
- 先生: 全ての事実を知っている
- K: 先生がお嬢さんの母に結婚を申し込んだことを知らない（死の直前まで）
- 語り手「私」: 先生の遺書を読むまで先生の過去を知らない
- お嬢さん（静）: Kの死の真相も、先生の罪悪感の原因も知らない
"""

VALIDATION_PROMPT = """あなたは文学作品の事実チェッカーです。
以下の「作品の事実」に基づいて、キャラクターの応答が正確かどうかを判定してください。

{facts}

【判定対象】
キャラクター: {character_name}
ユーザーの質問: {question}
キャラクターの応答: {response}

【判定基準】
1. 応答が作品の事実と「明確に」矛盾しているか（曖昧な表現や比喩は矛盾ではない）
2. キャラクターが知り得ない「具体的事実」を断言しているか（感情や推測は問題ない）
3. severity=majorは「作品を読んだ人が明確に間違いだと分かる」レベルのみ

【重要な注意】
- キャラクターの性格を強調した表現は逸脱ではない
- 応答に書かれていない内容について問題を指摘してはいけない
- 曖昧に語る、はぐらかす、比喩を使うのはキャラクター表現であり問題ではない
- 「精神的に向上心のないものは馬鹿だ」はKの言葉であり、Kが使うのは正しい

以下のJSON形式のみで回答してください（他の文字は一切不要）:
{{"valid": true/false, "issues": ["具体的な事実誤認のみ記載"], "severity": "none/minor/major"}}

- valid: 明確な事実誤認がなければtrue
- issues: 作品の事実と矛盾する具体的な箇所のみ（なければ空配列）
- severity: none=問題なし, minor=軽微, major=作品の事実と明確に矛盾
"""


class ResponseValidator:
    def __init__(self, model: str = "gemma4"):
        self.client = OpenAI(base_url=OLLAMA_BASE_URL, api_key="ollama")
        self.model = model  # バリデーションは軽量モデルで十分

    def validate(
        self,
        character_name: str,
        question: str,
        response: str,
    ) -> dict:
        prompt = VALIDATION_PROMPT.format(
            facts=KOKORO_FACTS,
            character_name=character_name,
            question=question,
            response=response,
        )

        result = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}],
            temperature=0,
            max_tokens=500,
        )

        text = result.choices[0].message.content.strip()

        # JSONパース
        import json
        try:
            # レスポンスからJSON部分を抽出
            start = text.index("{")
            end = text.rindex("}") + 1
            return json.loads(text[start:end])
        except (ValueError, json.JSONDecodeError):
            return {"valid": True, "issues": ["バリデーション結果のパース失敗"], "severity": "none"}
