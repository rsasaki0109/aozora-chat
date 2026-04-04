"use client";

import { useState, useEffect, useCallback } from "react";
import TextPanel from "./components/TextPanel";
import ChatPanel from "./components/ChatPanel";

const API_BASE = "http://localhost:8000";

type Paragraph = {
  id: number;
  chapter: string;
  text: string;
};

type Character = {
  id: string;
  name: string;
  description: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export default function Home() {
  const [paragraphs, setParagraphs] = useState<Paragraph[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<string>("sensei");
  const [currentParagraph, setCurrentParagraph] = useState<number>(0);
  const [selectedText, setSelectedText] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/text`).then((r) => r.json()),
      fetch(`${API_BASE}/api/characters`).then((r) => r.json()),
    ])
      .then(([textData, charData]) => {
        setParagraphs(textData.paragraphs);
        setCharacters(charData.characters);
        setDataLoading(false);
      })
      .catch(() => {
        setError(
          "バックエンドに接続できません。APIサーバーが起動していることを確認してください。"
        );
        setDataLoading(false);
      });
  }, []);

  const handleSendMessage = useCallback(
    async (message: string) => {
      const userMsg: ChatMessage = { role: "user", content: message };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);

      try {
        const res = await fetch(`${API_BASE}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            character_id: selectedCharacter,
            message,
            current_chunk_id: currentParagraph,
            selected_text: selectedText || undefined,
            history: messages.slice(-10).map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });
        const data = await res.json();
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.response },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "エラーが発生しました。もう一度お試しください。",
          },
        ]);
      } finally {
        setLoading(false);
        setSelectedText("");
      }
    },
    [selectedCharacter, currentParagraph, selectedText, messages]
  );

  const handleTextSelect = useCallback((text: string) => {
    setSelectedText(text);
  }, []);

  if (dataLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-2xl mb-4">aozora-chat</div>
          <div className="text-accent-light">読み込み中...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="text-2xl mb-4">aozora-chat</div>
          <div className="text-red-600 mb-4">{error}</div>
          <code className="text-sm bg-gray-100 p-3 rounded block">
            python api/main.py
          </code>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      <header className="border-b border-border px-6 py-3 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-xl font-bold tracking-wide">aozora-chat</h1>
          <p className="text-xs text-accent-light mt-0.5">
            夏目漱石「こころ」 - 登場人物と対話しながら読む
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm text-accent-light">対話相手:</label>
          <select
            value={selectedCharacter}
            onChange={(e) => {
              setSelectedCharacter(e.target.value);
              setMessages([]);
            }}
            className="border border-border rounded px-3 py-1.5 text-sm bg-white"
          >
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <TextPanel
          paragraphs={paragraphs}
          currentParagraph={currentParagraph}
          onParagraphChange={setCurrentParagraph}
          onTextSelect={handleTextSelect}
        />
        <ChatPanel
          messages={messages}
          loading={loading}
          selectedText={selectedText}
          characterName={
            characters.find((c) => c.id === selectedCharacter)?.name || ""
          }
          onSendMessage={handleSendMessage}
          onClearSelection={() => setSelectedText("")}
        />
      </div>
    </div>
  );
}
