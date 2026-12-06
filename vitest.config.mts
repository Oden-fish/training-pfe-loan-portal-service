import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    // 既定は Node.js の環境。画面のコンポーネントのテストは、ファイルの先頭で jsdom を指定する
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
