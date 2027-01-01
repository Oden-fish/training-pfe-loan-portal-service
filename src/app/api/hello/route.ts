import { appVersion } from "@/lib/version";

// バージョンは起動したときの環境変数で決まるので、ビルドのときに応答を作らない
export const dynamic = "force-dynamic";

// GET /api/hello: ポータル自身の Hello World(Route Handler)
export function GET() {
  return Response.json({
    service: "loan-portal-service",
    message: "Hello, World",
    version: appVersion(),
  });
}
