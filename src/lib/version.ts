/**
 * 動いているイメージのタグ(chart が環境変数 APP_VERSION に入れる)。カナリアリリースや Blue/Green(Ch8)で、
 * どのバージョンが応答したかを見分けるのに使う。
 * リリースではイメージを作り直さずにタグだけを追加する(Ch4-4)ので、イメージには埋め込まず、実行するときに受け取る。
 */
export function appVersion(): string {
  return process.env.APP_VERSION || "dev";
}
