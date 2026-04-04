import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "aozora-chat - 文学作品と対話する読書体験",
  description: "青空文庫の作品を登場人物と対話しながら読む",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="h-full antialiased">{children}</body>
    </html>
  );
}
