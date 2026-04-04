"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import TextPanel from "./components/TextPanel";
import ChatPanel from "./components/ChatPanel";

const API_BASE = "http://localhost:8000";

type Work = {
  id: string;
  title: string;
  author: string;
};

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

type ModelInfo = {
  id: string;
  name: string;
  description: string;
  installed: boolean;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export default function Home() {
  const [works, setWorks] = useState<Work[]>([]);
  const [selectedWork, setSelectedWork] = useState<string>("kokoro");
  const [paragraphs, setParagraphs] = useState<Paragraph[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<string>("");
  const [selectedModel, setSelectedModel] = useState<string>("");
  const [currentParagraph, setCurrentParagraph] = useState<number>(0);
  const [selectedText, setSelectedText] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"text" | "chat">("text");
  const abortRef = useRef<AbortController | null>(null);

  // 初回: 作品一覧とモデル一覧を取得
  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE}/api/works`).then((r) => r.json()),
      fetch(`${API_BASE}/api/models`).then((r) => r.json()),
    ])
      .then(([worksData, modelData]) => {
        setWorks(worksData.works);
        setModels(modelData.models);
        const installed = modelData.models.find((m: ModelInfo) => m.installed);
        if (installed) setSelectedModel(installed.id);
        else if (modelData.models.length > 0)
          setSelectedModel(modelData.models[0].id);
      })
      .catch(() => {
        setError(
          "バックエンドに接続できません。APIサーバーが起動していることを確認してください。"
        );
        setDataLoading(false);
      });
  }, []);

  // 作品変更時: テキストとキャラクターを取得
  useEffect(() => {
    if (!selectedWork) return;
    setDataLoading(true);
    Promise.all([
      fetch(`${API_BASE}/api/works/${selectedWork}/text`).then((r) => r.json()),
      fetch(`${API_BASE}/api/works/${selectedWork}/characters`).then((r) =>
        r.json()
      ),
    ])
      .then(([textData, charData]) => {
        setParagraphs(textData.paragraphs);
        setCharacters(charData.characters);
        if (charData.characters.length > 0) {
          setSelectedCharacter(charData.characters[0].id);
        }
        setCurrentParagraph(0);
        setMessages([]);
        setDataLoading(false);
      })
      .catch(() => {
        setError("作品データの読み込みに失敗しました。");
        setDataLoading(false);
      });
  }, [selectedWork]);

  const currentWork = works.find((w) => w.id === selectedWork);

  const handleSendMessage = useCallback(
    async (message: string) => {
      const userMsg: ChatMessage = { role: "user", content: message };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);
      setActiveTab("chat");

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch(`${API_BASE}/api/chat/stream`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            work_id: selectedWork,
            character_id: selectedCharacter,
            message,
            current_chunk_id: currentParagraph,
            selected_text: selectedText || undefined,
            model: selectedModel || undefined,
            history: messages.slice(-10).map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
          signal: controller.signal,
        });

        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let accumulated = "";

        setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            accumulated += decoder.decode(value, { stream: true });
            const current = accumulated;
            setMessages((prev) => {
              const updated = [...prev];
              updated[updated.length - 1] = {
                role: "assistant",
                content: current,
              };
              return updated;
            });
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setMessages((prev) => [
            ...prev.filter((m) => m.content !== ""),
            {
              role: "assistant",
              content: "エラーが発生しました。もう一度お試しください。",
            },
          ]);
        }
      } finally {
        setLoading(false);
        setSelectedText("");
        abortRef.current = null;
      }
    },
    [
      selectedWork,
      selectedCharacter,
      selectedModel,
      currentParagraph,
      selectedText,
      messages,
    ]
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
      <header className="border-b border-border px-4 md:px-6 py-3 flex items-center justify-between shrink-0">
        <div className="min-w-0">
          <h1 className="text-lg md:text-xl font-bold tracking-wide">
            aozora-chat
          </h1>
          <p className="text-xs text-accent-light mt-0.5 hidden sm:block">
            {currentWork
              ? `${currentWork.author}「${currentWork.title}」 - 登場人物と対話しながら読む`
              : "登場人物と対話しながら読む"}
          </p>
        </div>
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          <select
            value={selectedWork}
            onChange={(e) => setSelectedWork(e.target.value)}
            className="border border-border rounded px-2 py-1.5 text-xs bg-white"
            title="作品"
          >
            {works.map((w) => (
              <option key={w.id} value={w.id}>
                {w.title}
              </option>
            ))}
          </select>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="border border-border rounded px-2 py-1.5 text-xs bg-white max-w-[120px] md:max-w-none"
            title="LLMモデル"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id} disabled={!m.installed}>
                {m.name} {m.installed ? "" : "(未DL)"}
              </option>
            ))}
          </select>
          <select
            value={selectedCharacter}
            onChange={(e) => {
              setSelectedCharacter(e.target.value);
              setMessages([]);
            }}
            className="border border-border rounded px-2 md:px-3 py-1.5 text-sm bg-white"
          >
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* モバイル用タブ */}
      <div className="md:hidden flex border-b border-border shrink-0">
        <button
          onClick={() => setActiveTab("text")}
          className={`flex-1 py-2 text-sm font-bold text-center ${
            activeTab === "text"
              ? "border-b-2 border-accent text-accent"
              : "text-accent-light"
          }`}
        >
          本文
        </button>
        <button
          onClick={() => setActiveTab("chat")}
          className={`flex-1 py-2 text-sm font-bold text-center ${
            activeTab === "chat"
              ? "border-b-2 border-accent text-accent"
              : "text-accent-light"
          }`}
        >
          チャット
        </button>
      </div>

      <div className="flex flex-1 min-h-0">
        <div
          className={`${activeTab === "text" ? "flex" : "hidden"} md:flex w-full md:w-1/2`}
        >
          <TextPanel
            paragraphs={paragraphs}
            currentParagraph={currentParagraph}
            onParagraphChange={setCurrentParagraph}
            onTextSelect={handleTextSelect}
            title={currentWork?.title || ""}
            author={currentWork?.author || ""}
          />
        </div>
        <div
          className={`${activeTab === "chat" ? "flex" : "hidden"} md:flex w-full md:w-1/2`}
        >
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
    </div>
  );
}
