import { backendNames, fetchHello } from "@/lib/backend";

export const dynamic = "force-dynamic";

// GET /api/backends: このポータルから、すべてのバックエンドに接続できるか。
// カナリアリリースの自動の判定(Argo Rollouts の AnalysisTemplate。Ch8)が、新しいバージョンの Pod に対して呼ぶ。
// Pod のヘルスチェックには使わない(バックエンドが止まったときに、ポータルまで再起動させないため)。
// 接続できないものがあっても 200 を返し、ok で知らせる(判定する側が、ポータル自体の異常と区別できるように)
export async function GET() {
  const results = await Promise.all(
    backendNames.map(async (name) => [name, (await fetchHello(name)) !== null] as const),
  );
  return Response.json({
    ok: results.every(([, connected]) => connected),
    backends: Object.fromEntries(results),
  });
}
