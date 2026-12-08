import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 画面を静的ファイル（out/）に書き出し、公開環境では Nginx が配信する（基本設計書 2章）。
  output: "export",
  // 静的書き出しでは Cache Components・Partial Prefetching が使えないため無効にする
  // （node_modules/next/dist/docs/app/guides/static-exports.md）。
  cacheComponents: false,
  partialPrefetching: false,
  // 静的書き出しでは標準の画像最適化が使えないため、画像はそのまま配信する。
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
