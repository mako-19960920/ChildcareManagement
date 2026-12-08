import type { Metadata, Viewport } from "next";
import Navigation from "@/components/Navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "子育て管理",
  description: "子どもの情報と予定をまとめて管理するアプリ",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja">
      <body className="min-h-screen">
        <Navigation />
        {/* スマホは下部のナビゲーションに重ならないよう、下に余白をとる */}
        <main className="mx-auto max-w-5xl px-4 pt-4 pb-28 md:pb-12">{children}</main>
      </body>
    </html>
  );
}
