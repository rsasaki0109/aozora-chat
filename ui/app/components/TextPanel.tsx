"use client";

import { useEffect, useRef, useCallback } from "react";

type Paragraph = {
  id: number;
  chapter: string;
  text: string;
};

type Props = {
  paragraphs: Paragraph[];
  currentParagraph: number;
  onParagraphChange: (id: number) => void;
  onTextSelect: (text: string) => void;
  title: string;
  author: string;
};

export default function TextPanel({
  paragraphs,
  currentParagraph,
  onParagraphChange,
  onTextSelect,
  title,
  author,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const paragraphRefs = useRef<Map<number, HTMLElement>>(new Map());

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = Number(entry.target.getAttribute("data-para-id"));
            if (!isNaN(id)) {
              onParagraphChange(id);
            }
          }
        }
      },
      {
        root: containerRef.current,
        rootMargin: "-30% 0px -60% 0px",
        threshold: 0,
      }
    );

    paragraphRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [paragraphs, onParagraphChange]);

  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    if (text && text.length > 0) {
      onTextSelect(text);
    }
  }, [onTextSelect]);

  const chapters = paragraphs.reduce(
    (acc, para) => {
      const last = acc[acc.length - 1];
      if (last && last.title === para.chapter) {
        last.paragraphs.push(para);
      } else {
        acc.push({ title: para.chapter, paragraphs: [para] });
      }
      return acc;
    },
    [] as { title: string; paragraphs: Paragraph[] }[]
  );

  return (
    <div
      ref={containerRef}
      className="w-full md:border-r border-border overflow-y-auto p-4 md:p-8"
      onMouseUp={handleMouseUp}
    >
      <div className="max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-2 tracking-widest">
          {title}
        </h2>
        <p className="text-center text-accent-light mb-10 text-sm">
          {author}
        </p>

        {chapters.map((chapter, ci) => (
          <div key={ci} className="mb-12">
            <h3 className="text-lg font-bold text-accent mb-6 border-b border-border pb-2">
              {chapter.title}
            </h3>
            {chapter.paragraphs.map((para) => (
              <p
                key={para.id}
                data-para-id={para.id}
                ref={(el) => {
                  if (el) paragraphRefs.current.set(para.id, el);
                }}
                className={`text-body mb-4 text-sm leading-relaxed cursor-text transition-colors duration-200 ${
                  para.id === currentParagraph
                    ? "bg-yellow-100 -mx-2 px-2 rounded"
                    : ""
                }`}
              >
                {para.text}
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
