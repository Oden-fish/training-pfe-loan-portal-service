import { Greeting } from "@/components/Greeting";
import { fetchApplicationHello } from "@/lib/backend";

// リクエストのたびにバックエンドを呼ぶ(ビルドのときには呼ばない)
export const dynamic = "force-dynamic";

export default async function Home() {
  const backend = await fetchApplicationHello();

  return (
    <main>
      <Greeting service="loan-portal-service" />
      <section>
        <h2>loan-application-service の応答</h2>
        {backend ? (
          <p>
            {backend.service}: {backend.message}
          </p>
        ) : (
          <p>接続できません。make deps-up で WireMock(バックエンドの模擬)を起動してください。</p>
        )}
      </section>
    </main>
  );
}
