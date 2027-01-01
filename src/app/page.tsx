import { Greeting } from "@/components/Greeting";
import { backendNames, fetchHello } from "@/lib/backend";
import { getFlags } from "@/lib/flags";
import { appVersion } from "@/lib/version";

// リクエストのたびにバックエンドを呼ぶ(ビルドのときには呼ばない)
export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: Readonly<{ searchParams: Promise<{ sent?: string }> }>) {
  const { sent } = await searchParams;
  const [backends, flags] = await Promise.all([
    Promise.all(backendNames.map(async (name) => ({ name, hello: await fetchHello(name) }))),
    getFlags(),
  ]);
  const lastEvent = backends.find(({ name }) => name === "loan-status-service")?.hello?.lastEvent;

  return (
    <main>
      <Greeting service="loan-portal-service" version={appVersion()} />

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
        <h2>イベントの送信</h2>
        {flags.applicationsOpen ? (
          <form action="/api/hello/events" method="post">
            <input name="message" aria-label="メッセージ" defaultValue="Hello, Kafka" required />
            <button type="submit">送信</button>
          </form>
        ) : (
          <p>受付を停止しています。</p>
        )}
        {sent === "true" && <p>送信しました。少し待ってから再読み込みしてください。</p>}
        {sent === "false" && <p>送信できませんでした。</p>}
        {sent === "closed" && <p>受付を停止しているため、送信しませんでした。</p>}
        <p>
          loan-status-service が最後に受け取ったイベント:{" "}
          {lastEvent ? `${lastEvent.message}(${lastEvent.id})` : "なし"}
        </p>
      </section>

      {flags.debugEnabled && (
        <section>
          <h2>デバッグ</h2>
          <p>機能フラグ(OpenFeature)の値:</p>
          <ul>
            {Object.entries(flags).map(([name, value]) => (
              <li key={name}>
                {name}: {String(value)}
              </li>
            ))}
          </ul>
          <p>バックエンドの応答(JSON):</p>
          <pre>{JSON.stringify(backends, null, 2)}</pre>
        </section>
      )}
    </main>
  );
}
