import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // コンテナイメージ用に、実行に必要なファイルだけを .next/standalone にまとめる(Dockerfile を参照)
  output: "standalone",
};

export default nextConfig;
