# training-pfe-loan-portal-service

与信審査アプリ: 申込者・審査担当者向けポータル (Next.js)

> **現在は Hello World の段階です。** 開発環境(Dev Container、`make`、依存サービス)が動くことを確かめるための最小限のコードだけが入っています。申込の画面と審査担当者の画面は、これから実装します。

| 項目 | 内容 |
|---|---|
| 言語 | TypeScript、Next.js 16(App Router、Node.js 26) |
| アプリのポート | 3000 |
| 依存サービス | バックエンド 3 サービスの API。開発中は WireMock で模擬する。flagd(機能フラグ) |
| テスト | Vitest、Testing Library |
| カタログ(Backstage) | `catalog-info.yaml`(サービスの情報と、呼んでいる API) |

## 開発環境

標準の開発環境は「Windows の VS Code から Remote-SSH で RHEL 10 のサーバーにつなぎ、その上で Dev Container を動かす」構成です。PC とサーバーの準備は、`training-pfe-workshop` リポジトリの開発環境ガイド(`docs/dev-environment/`)の 1章と 2章を参照してください。この README では、このリポジトリに固有の手順を説明します。

### 1. クローンして Dev Container で開く

サーバーの上でクローンします(`GH_OWNER` は開発環境ガイドの 3.1 で設定した Owner)。

```bash
cd ~/work
gh repo clone "$GH_OWNER/training-pfe-loan-portal-service"
```

1. VS Code で **File → Open Folder...** を選び、`~/work/training-pfe-loan-portal-service` を開きます。
2. 通知の **Reopen in Container** をクリックします(またはコマンドパレットから **Dev Containers: Reopen in Container**)。
3. 初回はイメージの取得、ツールのインストール、`.devcontainer/post-create.sh`(kind のインストールなど)の実行で数分かかります。

VS Code のターミナル(コンテナの中)で、ツールが使えることを確認します。

```bash
node --version           # v26.x
npm --version
docker version           # Client と Server の両方が表示される(サーバーの Docker Engine を使っている)
docker compose version
kubectl version --client
helm version
kind version
gh auth status           # サーバーでのログインが引き継がれている
```

### 2. ビルドと単体テスト

```bash
make help    # ターゲットの一覧
make test    # 単体テスト(Vitest)
make lint    # ESLint と型のチェック(tsc)。自動で直せる指摘は make fmt で直す
make build   # 本番用のビルド(next build)
```

どのターゲットも、最初に `npm ci` で `package-lock.json` のとおりに依存パッケージを入れます(`package.json` か `package-lock.json` が変わったときだけ入れ直します)。npm のキャッシュは Docker の volume(`pfe-npm-cache`)に保存されるので、コンテナを作り直しても再取得しません。

依存パッケージを追加・更新するときは、`npm install <パッケージ>` を実行し、更新された `package-lock.json` もコミットしてください。

| テスト | 内容 |
|---|---|
| `src/components/Greeting.test.tsx` | コンポーネントの表示(jsdom の環境で動かす) |
| `src/app/api/hello/route.test.ts` | Route Handler(`GET /api/hello`)の応答 |
| `src/app/api/backends/route.test.ts` | Route Handler(`GET /api/backends`)。接続できないバックエンドがあるときに `ok` が `false` になること |
| `src/app/api/hello/events/route.test.ts` | Route Handler(`POST /api/hello/events`)。イベントの送信の結果に応じて画面に戻ること。受付を止めているとき(`applicationsOpen` が `false`)は送らないこと |
| `src/lib/flags.test.ts` | 機能フラグの評価。flagd の代わりに OpenFeature のメモリ上のプロバイダーを使う |
| `src/lib/backend.test.ts` | バックエンドの呼び出し。`fetch` を差し替えて、成功・エラー・接続できない場合を確認する |

### 3. ローカルで起動して画面を見る

```bash
make deps-up   # WireMock(バックエンドの模擬)と flagd(機能フラグ)を起動する
make run       # http://localhost:3000 で起動する(ソースを保存すると自動で反映される)
```

別のターミナルで確認します。VS Code で `api/hello.http` を開き、**Send Request** をクリックしても同じです。

```bash
curl -s http://localhost:3000/api/hello
# {"service":"loan-portal-service","message":"Hello, World","version":"dev"}

curl -s http://localhost:3000/api/backends             # 3 つのバックエンドに接続できるか
# {"ok":true,"backends":{"loan-application-service":true,...}}

curl -s http://localhost:8089/loan-application/hello   # WireMock が返す、loan-application-service の模擬の応答
# {"service":"loan-application-service (WireMock)","message":"Hello, World"}
```

画面(`http://localhost:3000/`)は PC のブラウザで開きます(下の「PC のブラウザで開く」を参照)。「Hello, World」の見出しと、3 つのバックエンドの応答(WireMock の模擬)が表示されます。「送信」を押すと、loan-application-service にイベントの送信を依頼し、「送信しました」と表示されます(WireMock は決まった応答を返すだけなので、最後に受け取ったイベントの表示は変わりません)。`make deps-down` で WireMock を止めてから再読み込みすると、「接続できません」と表示されます。

機能フラグ(OpenFeature)も試せます。`dev/flags/flags.json` の `debugEnabled` の `defaultVariant` を `enabled` にして保存してから再読み込みすると、画面の下に「デバッグ」(フラグの値とバックエンドの応答)が出ます。`applicationsOpen` を `disabled` にすると、送信のフォームの代わりに「受付を停止しています」と出ます。アプリと flagd の再起動は要りません。

バックエンドの応答は `dev/wiremock/mappings/` のスタブで決まります。WireMock は 1 つで 3 サービスを模擬し、パスの先頭(`/loan-application/...` など)でサービスを分けます。

終わったら停止します。

```bash
# make run は Ctrl+C で停止する
make deps-down
```

### 4. コンテナイメージを作る

```bash
make image                      # Dockerfile でイメージを作り、サーバーの Docker に入れる(push しない)
docker images loan-portal-service
```

タグは `sha-<コミットの短い SHA>` です。作ったイメージは次のように起動できます(`make deps-up` で WireMock を起動しておく)。

```bash
docker run --rm --network=host loan-portal-service:sha-<SHA>
```

`REGISTRY` を指定すると、そのレジストリに push します(例: `make image REGISTRY=docker.io/<namespace>`)。事前に `docker login` が必要です。勉強会では CI が push するので、手元で push する必要はありません。

イメージには、コミットの時刻のラベル(`platform.example.com/committed-at`)を付けます。コミットから環境に出るまでの時間(DORA メトリクスの「変更のリードタイム」。Ch9)を測るためです。

### PC のブラウザで開く

Dev Container の中で起動したアプリ(3000)と WireMock(8089)は、VS Code が PC に転送します。**PORTS** ビューで転送先のアドレスを確認し、ブラウザで開いてください(例: `http://localhost:3000/`)。

## make のターゲット

| ターゲット | 内容 |
|---|---|
| `make help` | ターゲットの一覧を表示する |
| `make install` | 依存パッケージを入れる(`npm ci`)。ほかのターゲットが自動で実行する |
| `make build` | 本番用のビルド(`next build`) |
| `make test` | 単体テスト(`vitest run`) |
| `make lint` / `make fmt` | ESLint と型のチェック / ESLint で自動で直せる指摘を直す |
| `make run` | アプリを開発モードで起動する(`next dev`) |
| `make image` | コンテナイメージを作る(`docker buildx build`)。`REGISTRY` を指定すると push する |
| `make scan` | イメージの脆弱性を調べる(Trivy)。直し方のある CRITICAL があれば失敗する。基準は `SCAN_SEVERITY` で変えられる(例: `SCAN_SEVERITY=HIGH,CRITICAL`) |
| `make sbom` / `make sign` | SBOM(イメージに入っている部品の一覧)を `bin/sbom.cdx.json` に作る(Syft)/ push したイメージに署名し、SBOM を付ける(cosign)。どちらも `training-pfe-workshop` の `docs/extra/03-supply-chain.md` |
| `make sonar` | ソースコードを SonarQube で解析する。`SONAR_HOST_URL` と `SONAR_TOKEN` を環境変数で渡す(`training-pfe-workshop` の `docs/extra/04-sonarqube.md`) |
| `make release-image` / `make print-version` | タグ `v1.2.3` のコミットで、このコミットのイメージ(`sha-<短い SHA>`)に `1.2.3` のタグを追加する(作り直さない)/ このコミットのイメージのタグを表示する。どちらも CI が使う(`training-pfe-workshop` の Ch4-4) |
| `make clean` | `.next` と `node_modules` を消す |
| `make deps-up` / `make deps-down` | 依存サービス(`compose.yaml`)の起動と停止 |
| `make deps-ps` / `make deps-logs` | 依存サービスの状態とログ |

## ディレクトリ構成

```
.devcontainer/          Dev Container の定義と、初回に実行するスクリプト
api/                    動作確認用の .http ファイル
dev/flags/              flagd のフラグの定義(ローカル用)
dev/wiremock/mappings/  WireMock のスタブ(バックエンドの API の模擬)
src/app/                画面(App Router)と Route Handler
src/components/         画面の部品
src/lib/                バックエンドの呼び出し(BFF)と機能フラグ(OpenFeature)
compose.yaml            ローカルの依存サービス
Dockerfile              コンテナイメージ(output: "standalone" の成果物だけを載せる)
Makefile                共通のターゲット(CI も同じターゲットを呼ぶ)
```

## 設定

| 設定 | 既定値 | 上書きする環境変数 |
|---|---|---|
| loan-application-service の URL | `http://localhost:8089/loan-application`(WireMock) | `LOAN_APPLICATION_API_URL` |
| loan-status-service の URL | `http://localhost:8089/loan-status`(WireMock) | `LOAN_STATUS_API_URL` |
| loan-notification-service の URL | `http://localhost:8089/loan-notification`(WireMock) | `LOAN_NOTIFICATION_API_URL` |
| ポート(イメージで起動したとき) | `3000` | `PORT` |
| flagd の接続先 | 無し(フラグはすべて既定値)。`make run` は `localhost` を指定する | `FLAGD_HOST` / `FLAGD_PORT`(既定 8013) |
| 画面と `GET /api/hello` に出すバージョン | `dev` | `APP_VERSION`(chart がイメージのタグを入れる) |

バージョンは、イメージに埋め込まずに環境変数で受け取ります。リリースではイメージを作り直さずにタグだけを足すので(`training-pfe-workshop` の Ch4-4)、埋め込むとタグと表示が合わなくなるためです。

機能フラグ:

| フラグ | 既定値 | 内容 |
|---|---|---|
| `applicationsOpen` | `true` | `false` のときは、送信のフォームを出さず、`POST /api/hello/events` でも送らない |
| `debugEnabled` | `false` | `true` のときは、画面にデバッグ用の情報(フラグの値、バックエンドの応答)を出す |

ポータルは Dapr を使いません(バックエンドを HTTP で呼ぶだけ)。

`GET /api/backends` は、カナリアリリースと Blue/Green の自動の判定(Argo Rollouts。`training-pfe-workshop` の Ch8)が、新しいバージョンの Pod に対して呼びます。Pod のヘルスチェックには使いません(バックエンドが止まったときに、ポータルまで再起動させないため)。

## バージョン

ツールとイメージのバージョンは `training-pfe-workshop` の `versions.env` に合わせています。変えるときは、次のファイルをそろえて更新してください。

| 対象 | ファイル |
|---|---|
| Next.js、React、開発用のパッケージ | `package.json` と `package-lock.json` |
| Node.js(イメージのベース) | `Makefile` の `NODE_VERSION`(Dockerfile に渡す) |
| Node.js の Dev Container のイメージ、kubectl、Helm、GitHub CLI | `.devcontainer/devcontainer.json` |
| kind | `.devcontainer/post-create.sh` |
| WireMock、flagd | `compose.yaml` |

ESLint 10 は、Next.js の設定(`eslint-config-next`)が使う一部のプラグインの対応範囲より新しいため、`npm install` で `ERESOLVE overriding peer dependency` の警告が出ます。create-next-app のひな形と同じ組み合わせで、動作には影響しません。

## トラブルシューティング

| 症状 | 原因と対処 |
|---|---|
| 画面に「接続できません」と表示される | WireMock が起動していない。`make deps-up` を実行する |
| `make run` で `Port 3000 is in use` | 3000 を使うアプリがすでに動いている。`ss -ltnp \| grep 3000` で確認する |
| `make deps-up` で `port is already allocated` | 別のリポジトリの依存サービス(8089 の WireMock など)が動いている。そのリポジトリで `make deps-down` を実行する |
| `npm ci` が `package-lock.json` と合わないというエラーで失敗する | `package.json` を変えたのに `package-lock.json` を更新していない。`npm install` を実行して両方をコミットする |
