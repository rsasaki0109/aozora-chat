"use client";

import { useState, useRef, useEffect } from "react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type Props = {
  messages: ChatMessage[];
  loading: boolean;
  selectedText: string;
  characterName: string;
  onSendMessage: (message: string) => void;
  onClearSelection: () => void;
};

export default function ChatPanel({
  messages,
  loading,
  selectedText,
  characterName,
  onSendMessage,
  onClearSelection,
}: Props) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    onSendMessage(input.trim());
    setInput("");
  };

  return (
    <div className="w-full flex flex-col bg-chat-bg">
      <div className="border-b border-border px-4 md:px-6 py-3 shrink-0 hidden md:block">
        <h2 className="text-sm font-bold">{characterName}との対話</h2>
        <p className="text-xs text-accent-light mt-0.5">
          本文を選択して質問することもできます
        </p>
      </div>

      {selectedText && (
        <div className="mx-4 mt-3 p-3 bg-white border border-border rounded-lg text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold text-accent">選択中のテキスト</span>
            <button
              onClick={onClearSelection}
              className="text-accent-light hover:text-accent"
            >
              x
            </button>
          </div>
          <p className="text-gray-600 line-clamp-3">{selectedText}</p>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-accent-light text-sm mt-12">
            <p className="mb-3">{characterName}に質問してみましょう。</p>
            <div className="space-y-2 text-xs">
              <p className="bg-white rounded-lg px-3 py-2 inline-block">
                例: 「なぜ人を避けるのですか?」
              </p>
              <br />
              <p className="bg-white rounded-lg px-3 py-2 inline-block">
                例: 「Kとの関係について教えてください」
              </p>
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-accent text-white"
                  : "bg-white border border-border text-foreground"
              }`}
            >
              {msg.role === "assistant" && (
                <span className="text-xs font-bold text-accent block mb-1">
                  {characterName}
                </span>
              )}
              {msg.content}
            </div>
          </div>
        ))}

        {loading && messages[messages.length - 1]?.content === "" && (
          <div className="flex justify-start">
            <div className="bg-white border border-border rounded-2xl px-4 py-2.5 text-sm">
              <span className="text-xs font-bold text-accent block mb-1">
                {characterName}
              </span>
              <span className="text-accent-light animate-pulse">
                考えています...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-t border-border p-4 shrink-0"
      >
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`${characterName}に質問する...`}
            className="flex-1 border border-border rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:border-accent"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-accent text-white rounded-xl px-5 py-2.5 text-sm font-bold hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            送信
          </button>
        </div>
      </form>
    </div>
  );
}
