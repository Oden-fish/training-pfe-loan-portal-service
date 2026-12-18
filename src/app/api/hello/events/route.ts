import { sendHelloEvent } from "@/lib/backend";
import { getFlags } from "@/lib/flags";

// POST /api/hello/events: 画面のフォームからイベントを送り、トップの画面に戻す。
// Location は相対パスにする(Gateway やポート転送を経由しても、ブラウザが開いている URL に戻れるように)
export async function POST(request: Request) {
  // 受付を止めているときは送らない(フォームを隠す前に開いていた画面から送られることがあるため)
  if (!(await getFlags()).applicationsOpen) {
    return redirect("closed");
  }
  const message = (await request.formData()).get("message");
  const sent =
    typeof message === "string" && message.trim() !== "" && (await sendHelloEvent(message));

  return redirect(String(sent));
}

function redirect(sent: string) {
  return new Response(null, { status: 303, headers: { Location: `/?sent=${sent}` } });
}
