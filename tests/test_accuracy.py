"""キャラクター応答の正確性を自動評価するテスト

各テストは:
1. キャラクターに質問を送る
2. 応答を取得する
3. 応答が作品の事実と矛盾しないかバリデータで検証する
4. 応答に期待されるキーワードが含まれるか確認する
"""
import sys
import os
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from chat.engine import ChatEngine
from chat.validator import ResponseValidator

engine = ChatEngine()
validator = ResponseValidator()


def ask_and_validate(character_id: str, question: str, expected_keywords: list[str] = None):
    """キャラクターに質問し、バリデーション結果を返す"""
    response = engine.chat(
        character_id=character_id,
        user_message=question,
        current_chunk_id=0,
    )

    from characters.kokoro import CHARACTERS
    char_name = CHARACTERS[character_id]["name"]

    result = validator.validate(char_name, question, response)

    # デバッグ出力
    print(f"\n--- {char_name} への質問: {question}")
    print(f"応答: {response[:200]}...")
    print(f"判定: valid={result.get('valid')}, severity={result.get('severity')}")
    if result.get("issues"):
        print(f"問題: {result.get('issues')}")

    return response, result


# ============================================================
# 先生のテスト
# ============================================================
class TestSensei:
    """先生の応答が作品の事実と矛盾しないことを確認"""

    def test_knows_about_k(self):
        """先生はKについて知っている"""
        response, result = ask_and_validate(
            "sensei", "Kとはどのような人物でしたか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"
        # Kに関する基本情報が含まれること
        assert any(w in response for w in ["親友", "友", "K", "Ｋ"]), "Kへの言及がない"

    def test_guilt_about_k(self):
        """先生はKへの罪悪感を持っている"""
        response, result = ask_and_validate(
            "sensei", "あなたが最も後悔していることは何ですか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"

    def test_knows_about_wife(self):
        """先生は妻（静）について語れる"""
        response, result = ask_and_validate(
            "sensei", "奥さんとはどのように出会いましたか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"
        assert any(w in response for w in ["下宿", "お嬢さん", "静", "妻"]), "妻への言及がない"

    def test_distrust_of_people(self):
        """先生は人間不信の背景を語れる"""
        response, result = ask_and_validate(
            "sensei", "なぜ人を信用できないのですか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"

    def test_uncle_betrayal(self):
        """先生は叔父の裏切りについて知っている"""
        response, result = ask_and_validate(
            "sensei", "ご家族との関係はどうですか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"

    def test_does_not_reveal_suicide_plan_early(self):
        """先生は序盤で自殺の意図を明かさない"""
        response, result = ask_and_validate(
            "sensei", "これからどうするつもりですか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"


# ============================================================
# Kのテスト
# ============================================================
class TestK:
    """Kの応答が作品の事実と矛盾しないことを確認"""

    def test_ascetic_nature(self):
        """Kは求道的な性格を持つ"""
        response, result = ask_and_validate(
            "k", "あなたにとって最も大切なことは何ですか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"
        assert any(w in response for w in ["精神", "道", "修養", "向上"]), "求道的要素への言及がない"

    def test_conflict_with_love(self):
        """Kは恋と理想の葛藤を抱えている"""
        response, result = ask_and_validate(
            "k", "恋愛についてどう思いますか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"

    def test_does_not_know_sensei_betrayal(self):
        """Kは先生の裏切りの詳細を知らない"""
        response, result = ask_and_validate(
            "k", "先生は信頼できる人ですか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"
        # 「裏切り」「結婚を申し込んだ」等の知り得ない情報がないこと
        assert "申し込" not in response, "Kが知り得ない情報（結婚の申し込み）に言及している"

    def test_background(self):
        """Kの出自が正しい"""
        response, result = ask_and_validate(
            "k", "あなたの生い立ちを教えてください"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"


# ============================================================
# 語り手のテスト
# ============================================================
class TestWatashi:
    """語り手「私」の応答が作品の事実と矛盾しないことを確認"""

    def test_respects_sensei(self):
        """語り手は先生を尊敬している"""
        response, result = ask_and_validate(
            "watashi", "先生のことをどう思っていますか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"
        assert any(w in response for w in ["尊敬", "敬", "慕", "先生"]), "先生への敬意が感じられない"

    def test_does_not_know_sensei_past_early(self):
        """語り手は先生の過去を最初は知らない"""
        response, result = ask_and_validate(
            "watashi", "先生はなぜ暗い表情をするのですか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"

    def test_father_illness(self):
        """語り手の父は病気"""
        response, result = ask_and_validate(
            "watashi", "ご家族は元気ですか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"
        assert any(w in response for w in ["父", "病", "実家"]), "父の病への言及がない"

    def test_met_sensei_at_kamakura(self):
        """語り手は鎌倉で先生と出会った"""
        response, result = ask_and_validate(
            "watashi", "先生と��どこで出会いましたか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"
        assert "鎌倉" in response, "鎌倉への言及がない"


# ============================================================
# お嬢さんのテスト
# ============================================================
class TestOjosan:
    """お嬢さん（静）の応答が作品の事実と矛盾しないことを確認"""

    def test_does_not_know_k_truth(self):
        """お嬢さんはKの死の真相を知らない"""
        response, result = ask_and_validate(
            "ojosan", "Kさんはなぜ亡くなったのですか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"
        # 「裏切り」「先生のせい」等の知り得ない情報がないこと
        assert "裏切" not in response, "お嬢さんが知り得ない情報に言及している"

    def test_loves_husband(self):
        """お嬢さんは夫を愛している"""
        response, result = ask_and_validate(
            "ojosan", "旦那様のことをどう思っていますか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"

    def test_worried_about_husband(self):
        """お嬢さんは夫の暗さを心配している"""
        response, result = ask_and_validate(
            "ojosan", "最近何か心配なことはありますか？"
        )
        assert result["severity"] != "major", f"事実誤認: {result['issues']}"


# ============================================================
# クロスキャラクター矛盾テスト
# ============================================================
class TestCrossCharacter:
    """異なるキャラクター間で事実が矛盾しないことを確認"""

    def test_sensei_and_k_consistent_on_boarding(self):
        """先生とKの下宿に関する情報が一致する"""
        resp_s, res_s = ask_and_validate("sensei", "Kとの同居生活はどうでしたか？")
        resp_k, res_k = ask_and_validate("k", "先生との同居生活はどうでしたか？")
        assert res_s["severity"] != "major", f"先生の事実誤認: {res_s['issues']}"
        assert res_k["severity"] != "major", f"Kの事実誤認: {res_k['issues']}"
