import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // コンテナイメージ用に、実行に必要なファイルだけを .next/standalone にまとめる(Dockerfile を参照)
  output: "standalone",
  // flagd のプロバイダーは gRPC(@grpc/grpc-js)を使う。バンドルせずに node_modules から読む
  serverExternalPackages: ["@openfeature/flagd-provider", "@grpc/grpc-js"],
};

export default nextConfig;
