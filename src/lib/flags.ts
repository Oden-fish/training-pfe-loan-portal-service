// 機能フラグ(OpenFeature)。フラグの値は flagd が返す。
// flagd の接続先は、flagd のプロバイダーが環境変数(FLAGD_HOST、FLAGD_PORT など)から読む。
// FLAGD_HOST が無いとき(ローカルで flagd を起動していないときなど)は flagd に接続せず、
// すべてのフラグがコードに書いた既定値になる。
import { FlagdProvider } from "@openfeature/flagd-provider";
import { OpenFeature } from "@openfeature/server-sdk";

/** フラグの名前と既定値。flagd のフラグの定義(training-pfe-helm-loan-screening-application の values.yaml)と合わせる */
export const FLAG_DEFAULTS = {
  /** on のときは、画面にデバッグ用の情報(フラグの値など)を出す */
  debugEnabled: false,
  /** off のときは、申込(Hello World ではイベントの送信)のフォームを出さない */
  applicationsOpen: true,
} as const;

export type Flags = { [K in keyof typeof FLAG_DEFAULTS]: boolean };

const CLIENT_NAME = "loan-portal-service";

let providerSet = false;

/** flagd をフラグの提供元に設定する(1 回だけ)。接続は裏で行うので、つながるまでは既定値を使う */
function setupProvider() {
  if (providerSet) {
    return;
  }
  providerSet = true;
  if (process.env.FLAGD_HOST) {
    OpenFeature.setProvider(new FlagdProvider());
  }
}

/** このサービスで使うフラグを評価する。評価できないとき(flagd に接続できないなど)は既定値になる */
export async function getFlags(): Promise<Flags> {
  setupProvider();
  const client = OpenFeature.getClient(CLIENT_NAME);
  const entries = await Promise.all(
    Object.entries(FLAG_DEFAULTS).map(
      async ([name, defaultValue]) =>
        [name, await client.getBooleanValue(name, defaultValue)] as const,
    ),
  );
  return Object.fromEntries(entries) as Flags;
}
