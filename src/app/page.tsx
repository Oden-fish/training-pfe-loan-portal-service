import { Greeting } from "@/components/Greeting";
import { backendNames, fetchHello } from "@/lib/backend";

// リクエストのたびにバックエンドを呼ぶ(ビルドのときには呼ばない)
export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: Readonly<{ searchParams: Promise<{ sent?: string }> }>) {
  const { sent } = await searchParams;
  const backends = await Promise.all(
    backendNames.map(async (name) => ({ name, hello: await fetchHello(name) })),
  );
  const lastEvent = backends.find(({ name }) => name === "loan-status-service")?.hello?.lastEvent;

  return (
    <main>
      <Greeting service="loan-portal-service" />

      <section>
        <h2>バックエンドの応答</h2>
        <ul>
          {backends.map(({ name, hello }) => (
            <li key={name}>
              {name}: {hello ? hello.message : "接続できません"}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>イベントの送信(Kafka)</h2>
        <form action="/api/hello/events" method="post">
          <input name="message" aria-label="メッセージ" defaultValue="Hello, Kafka" required />
          <button type="submit">送信</button>
        </form>
        {sent === "true" && <p>送信しました。少し待ってから再読み込みしてください。</p>}
        {sent === "false" && <p>送信できませんでした。</p>}
        <p>
          loan-status-service が最後に受け取ったイベント:{" "}
          {lastEvent ? `${lastEvent.message}(${lastEvent.id})` : "なし"}
        </p>
      </section>
    </main>
  );
}
