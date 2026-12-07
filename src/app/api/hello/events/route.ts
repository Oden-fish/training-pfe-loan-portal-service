import { sendHelloEvent } from "@/lib/backend";

// POST /api/hello/events: 画面のフォームからイベントを送り、トップの画面に戻す。
// Location は相対パスにする(Gateway やポート転送を経由しても、ブラウザが開いている URL に戻れるように)
export async function POST(request: Request) {
  const message = (await request.formData()).get("message");
  const sent =
    typeof message === "string" && message.trim() !== "" && (await sendHelloEvent(message));

  return new Response(null, { status: 303, headers: { Location: `/?sent=${sent}` } });
}
