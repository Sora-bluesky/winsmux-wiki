---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Hermes の Docker 設定"
description: "Hermes Agent を Docker で動かす方法と、Docker をターミナルのバックエンドとして使う方法"
upstream_path: user-guide/docker.md
upstream_blob: efbbdaeaa79c1898927e2962e2a286621b52f2c1
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/docker
---

# Hermes の Docker 設定 {#hermes-docker-setup}

Docker と Hermes Agent の関わり方には、はっきり違う 2 つがあります。

1. **Hermes を Docker の中で動かす** — エージェント自身がコンテナの中で動きます（このページの主題です）
2. **Docker をターミナルのバックエンドとして使う** — エージェントはホストで動き、コマンドはすべて 1 つの長生きする Docker のサンドボックスコンテナの中で実行されます。このコンテナは、Hermes のプロセスが生きているあいだ、ツールの呼び出しをまたいでも `/new` をしてもサブエージェントを使っても残り続けます（[設定 → Docker バックエンド](/hermes/docs/user-guide/configuration/#docker-backend)を参照してください）

このページで扱うのは 1 のほうです。コンテナは、利用者のデータ（設定、API キー、セッション、スキル、記憶）をすべて、ホストから `/opt/data` にマウントした 1 つのディレクトリに置きます。イメージ自体は状態を持たないので、新しい版を取ってくれば、設定を失わずに入れ替えられます。

## イメージのチャンネルと、実行時に何を誰が持つか {#image-channels-and-runtime-ownership}

| イメージのタグ | 意味 |
|---|---|
| `latest` / `stable` | 安定版のリリースの関門を通ったイメージです。 |
| `main` | main ブランチのビルドから公開される開発用のイメージです。 |
| `X.Y.Z` | 版番号の付いた安定版のイメージです。配備する版をきっちり固定するなら digest を使ってください。 |

ワークフローは amd64 と arm64 のイメージをビルドしてテストします。安定版の公開では、ビルドし直さず、
テスト済みのイメージのアーカイブをそのまま使います。`stable` と `latest` を進めるのは、リリースの昇格を
最後まで通したときだけです。main への push では、これらのタグは進みません。プルリクエストのプレビュー（`vX.Y.Z-prN-<sha7>` または `…-desktop`）でも進みません。プレビューはメンテナー向けにビルドされるもので、リリースではなく、削除されることがあります。

イメージの Python 環境は `pyproject.toml` と `uv.lock` に従います（いまは
Python 3.14）。厳選した追加分は、ネイティブのデスクトップ版の一式が使う
`--all-extras` とは別物です。Electron のデスクトップアプリは含みません。

## クイックスタート {#quick-start}

Hermes Agent を初めて動かすなら、ホストにデータ用のディレクトリを作り、対話的にコンテナを起動して設定ウィザードを走らせます。

:::caution 導入のコマンドをブラウザ上の VPS コンソールで打たないでください
VPS の提供者によっては（Hetzner Cloud など）、ホストを管理するためのブラウザ上の
コンソールが用意されています。こうしたコンソールは特殊な文字を正しく送りません。`:` が `;` として届いたり、`@` の表示が崩れたり、英語以外の
キーボード配列ではさらにひどくなったりします。その結果、`-v ~/.hermes:/opt/data`、`-e KEY=value`
のような `docker run` の引数や、貼り付けた API キーやトークンが、気づかないうちに壊れます。

**代わりに SSH でつないでください**（`ssh root@<host>`）。コピーと貼り付けが安全にできます。どうしてもブラウザのコンソールを使うなら、貼り付けずに手で打ち、Enter を押す前に結果の `:`、`@`、`=`、`/` をひとつずつ見直してください。
:::

```sh
mkdir -p ~/.hermes
docker run -it --rm \
  -v ~/.hermes:/opt/data \
  nousresearch/hermes-agent setup
```

これで設定ウィザードに入ります。API キーを尋ねられ、答えると `~/.hermes/.env` へ書き込まれます。この作業は一度きりです。この時点で、ゲートウェイが相手にするチャットの仕組みも設定しておくことを強く勧めます。

:::tip
コンテナの中で `hermes setup --portal` を一度実行してください。リフレッシュトークンは、マウントした `~/.hermes` のボリュームに残ります。[Nous Portal](/hermes/docs/integrations/nous-portal/) を参照してください。
:::

## ゲートウェイとして動かす {#running-in-gateway-mode}

設定が済んだら、常駐のゲートウェイ（Telegram、Discord、Slack、WhatsApp など）としてコンテナを裏で動かします。

```sh
docker run -d \
  --name hermes \
  --restart unless-stopped \
  -v ~/.hermes:/opt/data \
  -p 8642:8642 \
  nousresearch/hermes-agent gateway run
```

8642 番のポートは、ゲートウェイの [OpenAI 互換の API サーバー](/hermes/docs/user-guide/features/api-server/)と稼働確認のエンドポイントを外に出します。チャットのプラットフォーム（Telegram、Discord など）しか使わないなら要りませんが、ダッシュボードや外部のツールからゲートウェイへ届かせたいなら必要です。

:::tip ゲートウェイは見守られながら動きます
公式の Docker イメージの中では、`gateway run` は **s6-overlay が自動で見守ります**。ゲートウェイのプロセスが落ちても、コンテナを失うことなく数秒で立ち上げ直され、ダッシュボード（`HERMES_DASHBOARD=1` を設定したとき）も同じように見守られます。`gateway run` の CMD のプロセス自体は `sleep infinity` の鼓動で、s6 が本物のゲートウェイのプロセスを管理しているあいだコンテナを生かしておく役です。ですから `docker stop` はこれまでどおり全部をきれいに落としますし、`docker logs` には見守られているゲートウェイの出力が出ます。

`docker logs` には、この仕組みに切り替わったことを示す 1 行の目印が出ます。使いたくないときは（そして「ゲートウェイがコンテナの主プロセスで、コンテナの終了 = ゲートウェイの終了」という昔の意味に戻したいときは）、`--no-supervise` を渡すか `HERMES_GATEWAY_NO_SUPERVISE=1` を設定します。この切り替えは、コンテナにゲートウェイの終了コードで終わってほしい CI の簡易テストで役立ちます。本番の運用では、見守るほうの既定が明確に優れています。

この振る舞いは s6 を使ったイメージだけの話です。それより前の（tini を使った）イメージは、これまでどおり `gateway run` を前面の主プロセスとして動かします。
:::

:::note ゲートウェイのログの行き先
振り分けの全体像（エージェントごとのゲートウェイ、ダッシュボード、起動時の調整役、コンテナ全体の `docker logs`）は、下の[ログの行き先](#where-the-logs-go)の節を参照してください。
:::

TUI も、ローカルのバックエンドとしてこの見守られたゲートウェイを使います。メッセージングのプラットフォームを何も設定していないときも同じです。対話的に `--tui` で立ち上げると、登録済みの s6 のゲートウェイが自動で起動し、準備が整うまで待ちます。通常の名前付きエージェントは、自分を受け持つルートのゲートウェイにつながります。`gateway.standalone: true` を明示したエージェントは、自分用に登録された枠を使います。クライアントの起動時に、サービスを入れたり、s6 を通さずに管理外のプロセスを立てたりすることはありません。

:::note 人の見ていないゲートウェイでのツールの堂々巡りの強制停止
人が見ていないゲートウェイと cron のセッションでは、`non_interactive_hard_stop_enabled` によって、ツールの堂々巡りのうち `same_tool_failure` を強制的に止める仕組みが既定で働きます。対話的な CLI、TUI、デスクトップ、ACP のセッションでは、この点は警告だけにとどまります。まったく同じ呼び出しの繰り返しは、どちらの場合でも、すべてのプラットフォームで別の方向へ促されます（もう一度実行されることはなく、そのターンは続きます）。人の見ていない環境でこれを外すには、そのエージェントの `config.yaml` にこう書きます。

```yaml
tool_loop_guardrails:
  non_interactive_hard_stop_enabled: false
```
:::

補足: API サーバーは `API_SERVER_ENABLED=true` で開きます。コンテナの中の `127.0.0.1` の外へ出すには、`API_SERVER_HOST=0.0.0.0` と `API_SERVER_KEY`（8 文字以上。`openssl rand -hex 32` で作れます）も設定してください。例を挙げます。

```sh
docker run -d \
  --name hermes \
  --restart unless-stopped \
  -v ~/.hermes:/opt/data \
  -p 8642:8642 \
  -e API_SERVER_ENABLED=true \
  -e API_SERVER_HOST=0.0.0.0 \
  -e API_SERVER_KEY="$(openssl rand -hex 32)" \
  -e API_SERVER_CORS_ORIGINS='*' \
  nousresearch/hermes-agent gateway run
```

インターネットに面したマシンでポートを開けるのは、それ自体が危険です。危険を分かっていないなら開けないでください。

## Webapp を動かす {#running-the-webapp}

コンテナのイメージには [Webapp](/hermes/docs/user-guide/desktop/#use-the-desktop-workspace-from-a-browser)（ブラウザで使う Hermes デスクトップ）がビルド済みで入っています。マウントした `config.yaml` で有効にすると、ゲートウェイが `9120` 番のポートでこれを配信します（[設定 → Webapp](/hermes/docs/user-guide/configuration/#webapp)を参照してください）。

```yaml
webapp:
  enabled: true
  host: 0.0.0.0
  port: 9120
  public_url: "http://localhost:9120"  # the address your browser opens
```

コンテナの中では `host: 0.0.0.0` のままにしてください。既定（`127.0.0.1`）はコンテナ自身のループバックで、公開したホストのポートからも、別のコンテナで動くリバースプロキシからも届きません。なお、コンテナの中で `hermes webapp --status` を実行すると、これまでどおり `Serving at http://127.0.0.1:9120` と表示されます。それが名前空間の内側のループバックから見た姿だからです。

`host` か `public_url` がループバック以外の場合は、[Webapp のサインインの提供元](/hermes/docs/user-guide/features/webapp-auth/)が必要です。勧めるのは **Nous Portal の OAuth** です。**手前で SSL/TLS を終端するリバースプロキシやトンネルなしに、`9120` 番のポートを公開のインターネットへ直接ポート転送してはいけません。** **Cloudflare Tunnel**（下の [トンネルやリバースプロキシの後ろに置く](#webapp-behind-a-proxy) を参照）か **Tailscale Serve** を優先してください。あるいは、公開するポートをループバックに結び付け（`-p 127.0.0.1:9120:9120`）、ホスト側の TLS リバースプロキシの後ろに置きます。

```sh
docker run -d \
  --name hermes \
  --restart unless-stopped \
  -v ~/.hermes:/opt/data \
  -p 127.0.0.1:9120:9120 \
  nousresearch/hermes-agent gateway run
```

続いて、コンテナの中で **Nous Portal の OAuth** を設定し、ゲートウェイを再起動します。

- **Nous Portal の OAuth（推奨）:** `docker exec -it hermes hermes auth add nous && docker exec hermes hermes webapp register --public-url https://hermes.example.com`（宣言的にコンテナをデプロイする場合は `HERMES_DASHBOARD_OAUTH_CLIENT_ID` を注入します）。
- **ユーザー名とパスワード（非推奨。オフラインや隔離された LAN の中だけで使い、公開のインターネットでは決して使わないでください）:** `docker exec -i hermes hermes webapp password --username admin --password-stdin < /run/secrets/webapp_password`（または環境変数 `HERMES_DASHBOARD_BASIC_AUTH_*`。[Webapp の認証 → ユーザー名とパスワード](/hermes/docs/user-guide/features/webapp-auth/#username-password) を参照）。

`public_url` を設定しないと、コンテナの中で `hermes webapp` が表示するリンクは、公開したホストの URL ではなくコンテナ自身のアドレスを指します。

### トンネルやリバースプロキシの後ろに置く {#webapp-behind-a-proxy}

Cloudflare Tunnel、Caddy、Traefik、nginx のどれかが別のコンテナで動き、HTTPS のアドレスで Webapp を配信するときは、`/opt/data/config.yaml` で次の 3 つを設定してください。

```yaml
webapp:
  enabled: true
  host: 0.0.0.0                              # reachable from the proxy's container
  port: 9120
  public_url: "https://hermes.example.com"   # the address the browser opens
dashboard:
  trusted_proxies:
    - "172.30.0.0/24"                        # a network only the proxy and Hermes share
```

- **`host: 0.0.0.0`**: 既定の `127.0.0.1` のままだとプロキシが接続できません（Cloudflare は **502 Bad Gateway** と報告します）。
- **`public_url`**: プロキシが TLS を終端し、暗号化しない HTTP で転送するので、`public_url` がないと Hermes は `http://` の OAuth のコールバックを組み立ててしまい、提供元に登録した `https://` のコールバックと一致しません。
- **`dashboard.trusted_proxies`**: Webapp は `X-Forwarded-Proto` と `X-Forwarded-For` を、ループバックとここに書いたアドレスからだけ受け取ります。プロキシを信頼させると、その `X-Forwarded-Proto: https` によってクッキーに `Secure` が付きます。プロキシの正確な IP か、小さな専用のサブネットを書いてください。`*`、`0.0.0.0/0`、`::/0` は Hermes が拒みます。

Cloudflare Tunnel では `cloudflared` が外へ向けて接続するので、ポートを公開する必要はありません。Hermes とネットワークを共有しさえすれば足ります。`trusted_proxies` のためにサブネットを固定した Compose の例を挙げます。

```yaml
services:
  hermes:
    image: nousresearch/hermes-agent
    command: gateway run
    restart: unless-stopped
    volumes:
      - ~/.hermes:/opt/data
    networks: [tunnel]
  cloudflared:
    image: cloudflare/cloudflared
    command: tunnel --no-autoupdate run
    environment:
      - TUNNEL_TOKEN=${TUNNEL_TOKEN}
    restart: unless-stopped
    networks: [tunnel]
networks:
  tunnel:
    ipam:
      config:
        - subnet: 172.30.0.0/24
```

トンネルの公開ホスト名は `http://hermes:9120` に向けてください。

### 従来のダッシュボードと並べて動かす {#webapp-next-to-the-dashboard}

廃止予定のダッシュボード（`HERMES_DASHBOARD=1`、`9119` 番のポート）とゲートウェイの Webapp（`9120` 番のポート）は、同じコンテナの中で別々のホスト名で動かせます。`dashboard.public_url` はダッシュボードだけに、`webapp.public_url` は Webapp だけに効きます。ユーザー名とパスワード、OIDC の設定は両者で共通です。

Webapp で Nous Portal のサインインを使うには、`docker exec hermes hermes webapp register --public-url https://<webapp-host>` を実行します。これは専用の OAuth クライアントを `/opt/data/webapp/sign-in-registration.json` に保存し、`.env` の `HERMES_DASHBOARD_OAUTH_CLIENT_ID` は変えないので、すでにある従来のダッシュボードは自分のクライアントをそのまま使えます。[Webapp の認証 → Nous Research](/hermes/docs/user-guide/features/webapp-auth/#nous-research)を参照してください。

## ダッシュボードを動かす（廃止予定） {#running-the-dashboard}

:::warning 廃止予定 — 削除される見込みです
単独の Web ダッシュボード（`HERMES_DASHBOARD=1`）は**廃止予定で、取り除かれようとしています**。新しくコンテナで運用するなら、代わりに [Webapp](#running-the-webapp) を使ってください。すでに Docker でダッシュボードを動かしているなら、下の[ダッシュボードのバックエンドをゲートウェイへ移す](#moving-a-dashboard-backend-to-the-gateway)を参照してください。
:::

従来の Web ダッシュボードは、同じコンテナの中でゲートウェイと並んで、s6-rc に見守られるサービスとして動きます。立ち上げるには `HERMES_DASHBOARD=1` を設定します。

```sh
docker run -d \
  --name hermes \
  --restart unless-stopped \
  -v ~/.hermes:/opt/data \
  -p 8642:8642 \
  -p 9119:9119 \
  -e HERMES_DASHBOARD=1 \
  nousresearch/hermes-agent gateway run
```

ダッシュボードは s6 が見守ります。落ちたら `s6-supervise` が立ち上げ直します。ただし、起動時の*拒否*は落ちたこととは別に扱われます。ダッシュボードが設定の致命的な誤りで終了したとき（たとえば、認証の提供元が 1 つも登録されていないのにループバック以外で待ち受けようとして、認証の関門が拒んだ場合。終了コードは 78 です）、s6 の終了スクリプトは立ち上げ直さずにサービスを止めたままにし、拒否の理由は `docker logs <container>` に出ます。止められたダッシュボードは、コンテナを再起動するまで止まったままです。設定を直してから `docker restart <container>` を実行してください。再起動で解消するかもしれない拒否（サインイン用のプラグインが読み込めなかった場合）は 1 で終了し、立ち上げ直しが続きます。ダッシュボードの標準出力と標準エラーは `docker logs <container>` へ流れます（接頭辞は付きません。ゲートウェイ自身の出力はエージェントごとの s6 のログファイルへ移ったので、下の[ログの行き先](#where-the-logs-go)を参照してください。2 つの流れがぶつかることはありません）。

:::note ダッシュボードのセッションの中継と、眠っているゲートウェイの設定
ダッシュボードのセッションの中継を有効にしている場合（`dashboard.sessions: gateway`）、`HERMES_DASHBOARD=1` のコンテナでまだゲートウェイが動いていなければ、起動から約 12 秒後にゲートウェイが自動で立ち上がります。ダッシュボードのチャットや cron の手動実行をゲートウェイに受け持たせるためです。このゲートウェイが立ち上がると、動いているという状態（`gateway_state.json`）が、マウントした `/opt/data` のボリュームに保存されます。そのため、同じボリュームを使い回すその後のコンテナでは、あとで `HERMES_DASHBOARD` を外しても、やはりゲートウェイが立ち上がります。

ゲートウェイが立ち上がると、マウントした `config.yaml` と `.env` にある定時実行の cron ジョブと、メッセージングのプラットフォームのトークンがすべて有効になります。同じトークンをほかのホストがすでにポーリングしているなら、ダッシュボードだけを動かすコンテナのボリュームに、ボットやメッセージングのトークンを残さないでください。

`dashboard.sessions` は、既定が変わらない限り、設定していなければ `legacy` になります。ダッシュボードの中継がゲートウェイを自動で立ち上げないようにするには、`/opt/data/config.yaml` に `legacy` をはっきり書いてください。

```yaml
dashboard:
  sessions: legacy
```

以前にゲートウェイを立ち上げたことのある `/opt/data` のボリューム（`gateway_state.json` に `running` として保存されているもの）を使い回す場合は、保存された実行の意図もあわせて消さない限り、コンテナの起動時にそのゲートウェイが立ち上がります（消すには、たとえばそのボリューム上の該当するエージェントで `hermes gateway stop` を実行します）。
:::

| 環境変数 | 説明 | 既定 |
|---------------------|-------------|---------|
| `HERMES_DASHBOARD` | `1`（または `true` / `yes`）にすると、見守られるダッシュボードのサービスが有効になります | *(未設定 — サービスは登録されるが止まったまま)* |
| `HERMES_DASHBOARD_HOST` | ダッシュボードの HTTP サーバーが待ち受けるアドレス | `0.0.0.0` |
| `HERMES_DASHBOARD_PORT` | ダッシュボードの HTTP サーバーのポート | `9119` |
| `HERMES_DASHBOARD_INSECURE` | **廃止 / 何もしません。** 以前は認証の関門を素通りさせていましたが、2026 年 6 月の強化以降、認証を無効にしません。ループバック以外で待ち受ける場合は、常に認証の提供元が必要です | *(無視されます — 代わりに提供元を設定してください)* |

コンテナの中のダッシュボードは既定で `0.0.0.0` を待ち受けるので、`-p 9119:9119` にホストから届きます。コンテナ内のループバックだけに絞りたいときは（サイドカーやリバースプロキシを使う構成など）、`HERMES_DASHBOARD_HOST=127.0.0.1` を設定します。

ループバック以外で待ち受けるので、認証の関門が自動で働き、最初から用意されている[サインインの提供元](/hermes/docs/user-guide/features/webapp-auth/)のどれか 1 つ（`HERMES_DASHBOARD_BASIC_AUTH_*`、`HERMES_DASHBOARD_OAUTH_CLIENT_ID`、`HERMES_DASHBOARD_OIDC_*`）が必要です。提供元がないと、ダッシュボードは**起動の時点で安全側に倒れて止まります**（`HERMES_DASHBOARD_INSECURE=1` は廃止され、何もしません）。

:::warning `--insecure` をなくした理由
認証のないダッシュボードの公開は、2026 年 6 月に起きた MCP 設定への居座り攻撃の入口でした。インターネットの探索者がさらされたダッシュボード（と OpenAI の API サーバー）にたどり着き、エージェントを操って SSH の鍵による裏口を仕込ませたのです。いまはループバック以外で待ち受けるすべての場合に、認証の関門が必須です。信頼できる LAN や自宅の機械なら、最初から入っているユーザー名とパスワードの提供元（`HERMES_DASHBOARD_BASIC_AUTH_USERNAME` と `_PASSWORD`）が、何も用意せずに満たせる方法です。
:::

Traefik や nginx のようなリバースプロキシが別のコンテナで動いている場合は、`/opt/data/config.yaml` に `dashboard.public_url` と `dashboard.trusted_proxies` を設定してください（プロキシの正確な IP か、範囲を限った CIDR を使います。`*`、`0.0.0.0/0`、`::/0` は拒まれます）。ダッシュボードを別のコンテナで動かすこと**は**できますが、そのコンテナがホストの PID とネットワークの名前空間を共有している必要があります（リポジトリの `docker-compose.yml` のように `network_mode: host` を使います）。

## ダッシュボードのバックエンドをゲートウェイへ移す {#moving-a-dashboard-backend-to-the-gateway}

ダッシュボード（`HERMES_DASHBOARD=1` を付けた `dashboard` の枠、またはリポジトリの Compose ファイルにある `dashboard` サービス）は、ゲートウェイとは別に動く 2 つ目の Hermes です。そこで始めたチャットは、ダッシュボード自身のプロセスで動きます。代わりにゲートウェイの Webapp にダッシュボードのアドレスを配信させれば、すべてのチャットがゲートウェイの中で動くようになります。コンテナでは、`hermes gateway migrate --backends --apply` はこの移行をしません。枠もサイドカーもイメージと Compose ファイルで宣言されていて、このコマンドはそれらを書き換えないため、何も変えずに理由を伝え、終了コード 6 で終わります。終了コード 3 は移行を妨げるものがあるという意味で、示されたものを直すまで手順は表示されません。以下がコンテナでの手順です。まずコンテナの中で `hermes gateway migrate --backends` を実行し、見つかったバックエンドとそのアドレスを確かめてください。

イメージには Webapp がビルド済みで入っているので、ビルドするものはありません。ダッシュボードが使っていたサインイン用の変数（`HERMES_DASHBOARD_BASIC_AUTH_*`、`HERMES_DASHBOARD_OAUTH_CLIENT_ID`、`HERMES_DASHBOARD_OIDC_*`）や、`config.yaml` の `dashboard.*` の設定はそのまま残してください。Webapp は同じ提供元でサインインし、`webapp.host` がループバック以外なら提供元が 1 つ必要です。[移行後にクライアントから見て変わること](/hermes/docs/user-guide/features/web-dashboard/#after-the-move)を参照してください。

以下の手順では、`config.yaml` の `webapp.host` と `webapp.port` を設定します。イメージの中で監督されているゲートウェイが読むのは、この設定です。コンテナを使わないホストでは、`hermes gateway run --listen HOST:PORT`（または `HERMES_GATEWAY_LISTEN=HOST:PORT`）を使うと、`config.yaml` を変えずに、フォアグラウンドで動かすその 1 回だけ Webapp を指定のアドレスで待ち受けさせられます。設定に書き込む前にアドレスを試すのに便利です。ホストの部分には `webapp.host` と同じ値を指定できます（IPv6 なら `[::1]:9119`）。イメージの中では `gateway run --listen` は拒否されます。s6 が監督するゲートウェイがこの指定を無視してしまうためです。`--no-supervise` も付けて、監督なしでフォアグラウンドで動かす場合は使えます。

プロキシやトンネルを通して専用の `https://` のホスト名で開いていたダッシュボードは、そのアドレスを `HERMES_DASHBOARD_PUBLIC_URL` か `dashboard.public_url` に持っています。Webapp はどちらも読まず、サインインのコールバックを `webapp.public_url` をもとに組み立てます。ですから `webapp.public_url` が未設定なら、ダッシュボードが実際に使っていたアドレスをそこへ写してください。ダッシュボードは、次のうち `http://` か `https://` の URL が設定されている最初のものを使います（空の値や形の崩れた値は飛ばします）。

1. Hermes のホームの `.env`（`/opt/data/.env`。コンテナの環境より優先されます）にある `HERMES_DASHBOARD_PUBLIC_URL`、
2. ダッシュボードのコンテナの環境（`-e`、または Compose のサービスの `environment:`）にある `HERMES_DASHBOARD_PUBLIC_URL`、
3. `config.yaml` の `dashboard.public_url`。

`dashboard.trusted_proxies` はすでに Webapp にも効いています。次のコマンドは、ダッシュボードが `hermes` コンテナ自身の中で動く `dashboard` の枠の場合に、それぞれの値を読みます。Compose の `dashboard` サービスの場合は、2 番目の値だけはそのサービス自身のコンテナ `hermes-dashboard` から読んでください。

```sh
docker exec hermes hermes config get webapp.public_url                   # set already: leave it
docker exec hermes grep '^HERMES_DASHBOARD_PUBLIC_URL=' /opt/data/.env   # 1
docker exec hermes printenv HERMES_DASHBOARD_PUBLIC_URL                  # 2 (Compose: docker exec hermes-dashboard printenv ...)
docker exec hermes hermes config get dashboard.public_url                # 3
docker exec hermes hermes config set webapp.public_url https://dashboard.example.com   # the first one found
```

### `dashboard` の枠（`HERMES_DASHBOARD=1`） {#the-dashboard-slot-hermes_dashboard1}

1. Webapp をダッシュボードのアドレスに向けます。コンテナに `HERMES_DASHBOARD_HOST` と `HERMES_DASHBOARD_PORT` を設定していたなら、その値を使ってください。以下はそれぞれの既定値です。

   ```sh
   docker exec hermes hermes config set webapp.enabled true
   docker exec hermes hermes config set webapp.host 0.0.0.0
   docker exec hermes hermes config set webapp.port 9119
   ```

   ダッシュボードに公開のアドレスがあり、`webapp.public_url` が未設定なら、上で示したとおりにそのアドレスを `webapp.public_url` へ写してください。

2. `HERMES_DASHBOARD` を外してコンテナを作り直します（コンテナの環境は再起動では変えられません）。自分の `docker run` の行から `-e HERMES_DASHBOARD=1` だけを除き、ポートの公開とサインイン用の変数の受け渡しは残します。[ダッシュボードを動かす](#running-the-dashboard)の例なら、こうなります。

   ```sh
   docker rm -f hermes
   docker run -d \
     --name hermes \
     --restart unless-stopped \
     -v ~/.hermes:/opt/data \
     -p 8642:8642 \
     -p 9119:9119 \
     nousresearch/hermes-agent gateway run
   ```

   [更新する](#upgrading)ときと同じく、データのディレクトリは残り、コンテナ自身のファイルシステムに入れたものは消えます。

3. ゲートウェイがそのアドレスを配信していて、古いバックエンドが残っていないことを確かめてから、ブラウザで元のアドレス（公開の `https://` のアドレスがあればそちら）を開いてサインインします。

   ```sh
   docker exec hermes hermes webapp --status
   docker exec hermes hermes gateway migrate --backends
   ```

   起動した直後のゲートウェイは、アドレスを配信し始めるまで数秒かかります。`webapp --status` が "The gateway is not running" と表示したら、5 秒待ってからもう一度実行してください。

### Compose の `dashboard` サービス {#the-compose-dashboard-service}

リポジトリの `docker-compose.yml` は、ダッシュボードを 2 つ目のコンテナとして `127.0.0.1:9119` で動かします。どちらのコンテナもホストのネットワーク（`network_mode: host`）を使うので、このループバックのアドレスはホスト自身のもので、Webapp もそのまま使えます。

1. Webapp をそのアドレスに向けます。

   ```sh
   docker compose exec gateway hermes config set webapp.enabled true
   docker compose exec gateway hermes config set webapp.host 127.0.0.1
   docker compose exec gateway hermes config set webapp.port 9119
   ```

   ダッシュボードに公開のアドレスがあり、`webapp.public_url` が未設定なら、上で示した順（Hermes のホームの `.env`、次に `docker exec hermes-dashboard printenv HERMES_DASHBOARD_PUBLIC_URL`、次に `dashboard.public_url`）で探し、`docker compose exec gateway hermes config set webapp.public_url https://dashboard.example.com` で写してください。

2. Compose ファイルから `dashboard:` サービスを削除します。そこにあった `HERMES_DASHBOARD_*` のサインイン用の変数は、`gateway` サービスの `environment:` へ移してください。

3. ダッシュボードのコンテナを取り除き、新しい設定を読み込ませるためにゲートウェイを再起動します。

   ```sh
   docker compose up -d --remove-orphans
   docker compose restart gateway
   ```

4. 枠のときと同じように確かめます。`docker compose exec gateway hermes webapp --status` を実行し、元のアドレス（公開のアドレスがあればそちら）を開いてサインインしてください。

`docker-compose.windows.yml` は、ダッシュボードを `ports: - "127.0.0.1:9119:9119"` で公開し、コンテナの中では `0.0.0.0` で待ち受けます。この場合は代わりに `webapp.host 0.0.0.0` を設定し、その `ports:` の項目を `gateway` サービスへ移し、ゲートウェイにサインインの提供元を与え（`0.0.0.0` の Webapp は提供元がないと起動しません）、上のすべての `docker compose` コマンドに `-f docker-compose.windows.yml` を付けてください。

## 対話的に動かす（CLI のチャット） {#running-interactively-cli-chat}

すでにあるデータのディレクトリに対して対話的なチャットを開くには、こうします。

```sh
docker run -it --rm \
  -v ~/.hermes:/opt/data \
  nousresearch/hermes-agent
```

動いているコンテナの中でターミナルをすでに開いているなら（Docker Desktop などから）、これだけです。

```sh
/opt/hermes/.venv/bin/hermes
```

## 残り続けるボリューム {#persistent-volumes}

`/opt/data` のボリュームは、Hermes のすべての状態の正本です。ホストの `~/.hermes/` ディレクトリに対応し、次を含みます。

| パス | 中身 |
|------|----------|
| `.env` | API キーと秘密 |
| `config.yaml` | Hermes のすべての設定 |
| `SOUL.md` | エージェントの人格・自己像 |
| `sessions/` | 会話の履歴 |
| `memories/` | 残り続ける記憶の置き場 |
| `skills/` | 入れてあるスキル |
| `home/` | Hermes のツールのサブプロセス（`git`、`ssh`、`gh`、`npm`、スキルの CLI）が使う、エージェントごとの HOME |
| `cron/` | 定時実行の定義 |
| `hooks/` | イベントのフック |
| `logs/` | 実行時のログ |
| `skins/` | CLI の外観 |

### コンテナで `state.db` を置くファイルシステムの条件 {#filesystem-requirements-for-statedb-in-containers}

Hermes はセッションを SQLite データベース（`/opt/data/state.db`）に保存しており、既定では WAL ジャーナルモードで開きます。WAL は、ファイルを開いているすべてのプロセスの間で共有メモリ（`state.db-shm`）の内容が食い違わないことを前提にしています。VM の境界をまたぐバインドマウントはこれを満たしません。**virtiofs**（macOS の Docker Desktop と Podman、OrbStack）と **9p / drvfs**（Windows の Docker Desktop）では、複数のプロセスが同時に書き込むと WAL データベースが気づかないうちに壊れます。しかも本体のファイルは `PRAGMA integrity_check` を通ってしまいます。

Hermes の対処（v2026.9.14 以降）:

- virtiofs / 9p のマウント上に**新しく**作るデータベースは、ロールバック（`DELETE`）ジャーナルモードで作成し、警告を一度だけログに出します。こちらで何かする必要はありません。
- そうしたマウント上に**既にある** WAL データベースは、動いている最中に切り替えることはしません。ほかの Hermes プロセスが開いているかもしれず、稼働中に切り替えるとチェックポイント前のコミットが失われるからです。代わりに、各プロセスが起動時にエラーを一度だけログに出し、`hermes doctor` がデータベースを指摘します。直し方は次の2つです。
  1. そのデータベースを使っている Hermes のプロセスをすべて止めてから、イメージに同梱の Python で一度だけオフライン変換します（イメージに `sqlite3` シェルはありません）: `docker exec hermes python3 -c "import sqlite3; print(sqlite3.connect('/opt/data/state.db').execute('PRAGMA journal_mode=DELETE').fetchone()[0])"`。あとで開いたときに WAL へ戻らないよう、`config.yaml` に `database.journal_mode: delete` を設定してください。
  2. データディレクトリをネイティブのボリュームへ移します。名前付きの Docker ボリューム（`-v hermes-data:/opt/data`）は VM 自身の ext4 ファイルシステム上にあり、WAL が普通に使えます。

検出はコンテナ内の `/proc/self/mountinfo` を読んで行うので、ホストの OS に関係なく働きます。NFS、CIFS/SMB、sshfs のマウントは別に検出します。こうしたマウント上に新しく作るデータベースは、`database.journal_mode` を設定していない限り、ロールバック（`DELETE`）ジャーナルモードで始まります（WAL を強制したいときは `wal` を設定します）。WAL の共有メモリのロックを取るたびにネットワークの往復が発生し、同時に開いている接続がそこで止まってしまうからです。こうしたマウント上に既にある WAL データベースは WAL のまま使い続けます。その場合は、起動時に `hermes sessions set-journal-mode delete` という直し方を添えた警告を一度だけログに出し、`hermes doctor` もそのデータベースを指摘します。一般的な FUSE のマウントは判別しません。これらの上では `database.journal_mode: delete` を明示的に設定してください。gateway、cron、ワーカーの各プロセスがデータベースを同時に開くため、Hermes は SQLite の `locking_mode=EXCLUSIVE` を代わりの手段として用意していません。

### 書き換えないインストール先 {#immutable-install-tree}

ホスティング用および公開されている Docker のイメージでは、`/opt/hermes` がアプリケーションの入っている場所です。root の持ち物で、動作中の `hermes` ユーザーからは読むだけなので、エージェントのやり取り、ゲートウェイのセッション、ダッシュボードの操作、ふつうの `docker exec hermes hermes ...` のコマンドからは、中核のソース、同梱の `.venv`、`node_modules`、TUI の一式をその場で書き換えられません。

書き換わる Hermes の状態はすべて `/opt/data` の下に属します。設定、`.env`、エージェント、スキル、記憶、セッション、ログ、ダッシュボードへの投入物、プラグイン、その他あなたが管理するファイルです。イメージは実行時の `.pyc` の書き出しと、`/opt/hermes` への Hermes の遅延依存インストールも止めています。公開イメージに必要な追加のプラットフォーム依存は、イメージに焼き込むか、イメージを作り直して入れてください。

ホスティング用・公開のイメージでは、エージェントの自己改善は `/opt/data` の下のスキル・記憶・プラグイン・設定に限られます。`/opt/hermes` にある中核のソースは書き換えません。中核の変更はリポジトリへの PR で行い、イメージを更新して届けるのであって、動いているインストール先を生で書き換えるのではありません。

運用者が `/opt/data` の外のファイルを直したり調べたりする必要があるときは、意図して root のシェルを使ってください。`hermes` の橋渡しは、ふだん `docker exec hermes hermes ...` を動作中のユーザーへ落とします。root の権限が本当に要る一回きりの実行では、`HERMES_DOCKER_EXEC_AS_ROOT=1` を設定してください。

`~` の下に資格情報を置くスキルの CLI は、データのボリュームの根っこではなく、サブプロセスの HOME に対して用意する必要があります。たとえば [xurl のスキル](/hermes/docs/user-guide/skills/bundled/social-media/social-media-xurl/)は OAuth の状態を `~/.xurl` に置きますが、公式の Docker の配置では Hermes のツールの呼び出しはそれを `/opt/data/home/.xurl` として読みます。ですから xurl の認証を手で行うときは `HOME=/opt/data/home` を付け、`HOME=/opt/data/home xurl auth status` で確かめてください。

:::warning
同じデータのディレクトリに対して、2 つの Hermes の**ゲートウェイ**コンテナを同時に動かしてはいけません。セッションのファイルと記憶の置き場は、同時に書き込まれることを想定していません。
:::

## 複数エージェントへの対応 {#multi-profile-support}

Hermes は[複数のエージェント](/hermes/docs/reference/profile-commands/)に対応しています。それぞれが `~/.hermes/` の下の別々のディレクトリで、1 つのインストールから動く独立したエージェント（SOUL、スキル、記憶、セッション、資格情報がそれぞれ別）です。**公式の Docker イメージの中では、s6 の見守りの木はエージェントを一人前の見守り対象として扱う**ので、勧められる形は**すべてのエージェントを 1 つのコンテナで抱えること**です。

`hermes profile create <name>` で作ったエージェントには、次が付きます。

- `/run/hermes-service/gateway-<name>/` に専用の s6 のサービス枠。実行時に動的に登録されるので、コンテナを作り直す必要はありません。
- 落ちたときの自動再起動。間隔は `s6-supervise` が調整します。
- `${HERMES_HOME}/logs/gateways/<name>/current` にエージェントごとの回転するログ（1 MB × 10 世代）。
- コンテナの再起動をまたいだ状態の保存。起動時の調整役が各エージェントのディレクトリから `gateway_state.json` を読み、記録された実行の意図が `running` のエージェントの枠だけを立ち上げ直します（この意図は `desired_state` で、`hermes gateway start`/`stop` が書き込みます。古いボリュームでは従来の `gateway_state` を使います。起動処理は、自分が立ち上げる枠についてそれを `desired_state` として記録するので、起動の途中で再起動しても消えません）。スタンドアロンでないエージェントの枠は止まったままです。その意図によって立ち上がるのは、そのエージェントをまとめて受け持つルートのゲートウェイです。再起動しても止まったままになるのは、あなたが明示的に止めた（`hermes gateway stop`）ゲートウェイだけです。コンテナの再起動、イメージの更新、思わぬ終了では記録が `running` のまま残るので、次の起動でゲートウェイは自動で立ち上がります。

**ホスト**側から、バインドマウントした `~/.hermes` に対して作ったエージェントは、ディレクトリはできても枠はできません（ホストのプロセスからはコンテナの `/run/hermes-service` に手が届かないためです）。コンテナの中で `hermes -p <name> gateway start` を実行すると、足りない枠がその場で登録されて立ち上がります。`docker restart` は要りません。これをするのは `start` だけで、しかも本物のエージェントのディレクトリ（`SOUL.md` があるもの）に限られます。登録されていないエージェントへの `stop`/`restart` や、打ち間違えた `-p` の名前は、これまでどおり `✗ no such gateway` で失敗します。

ホストで実行する操作のコマンドは、コンテナの中からも同じように使えます。

```sh
# Create a profile — registers the gateway-<name> s6 slot.
docker exec hermes hermes profile create coder

# Start / stop / restart — dispatches s6-svc; the gateway lifecycle survives docker restart.
docker exec hermes hermes -p coder gateway start
docker exec hermes hermes -p coder gateway stop
docker exec hermes hermes -p coder gateway restart

# Status — reports `Manager: s6 (container supervisor)` inside the container.
docker exec hermes hermes -p coder gateway status

# Remove a profile — tears down the s6 slot too.
docker exec hermes hermes profile delete coder
```

裏では、コンテナの中の `hermes gateway start/stop/restart` は横取りされ、正しいサービスのディレクトリに対する `s6-svc` へ渡されます。s6 のコマンドを直接覚える必要はありません。見守り役の生の状態を見たいときは `/command/s6-svstat /run/hermes-service/gateway-<name>` を使ってください（`/command/` が PATH に入るのは見守りの木から生まれたプロセスだけなので、`docker exec` から呼ぶときは絶対パスで渡します）。

### コンテナの外から複数のエージェントへ届かせる {#reaching-more-than-one-profile-from-outside-the-container}

外からエージェントのゲートウェイへ届く道は 2 つあり、それぞれ動きが違います。混同しないでください。

**Hermes Desktop、Hermes Mobile、Webapp。** **Hermes Desktop** アプリ、**Hermes Mobile** アプリ、ブラウザからのリモート接続がやり取りする相手は、ゲートウェイの **Webapp の待ち受け**（既定は **9120 番のポート**、`webapp.enabled: true` / `hermes webapp` で有効になります）で、OpenAI の API サーバー*ではありません*。1 つのゲートウェイの Webapp の待ち受けが、同じ場所にある**すべての**エージェントを引き受けます。エージェント切り替えが要求ごとに宛先のエージェントを送り、ゲートウェイがディスク上のそのエージェントの `HERMES_HOME` を開くからです。ですから、エージェントごとに 2 つ目のポートや 2 つ目の接続を用意する必要は**ありません**。1 本の **Tailscale Serve** の経路、**Cloudflare Tunnel**、または TLS リバースプロキシの後ろに置いた `:9120` の待ち受け 1 つで、すべてをまかなえます。

**OpenAI 互換のクライアント（Open WebUI、LobeChat、`/v1/...`）。** これらがしゃべる相手はエージェントごとの **API サーバー**で、こちらは**どのエージェントでも 8642 番のポート**を掴みます（`API_SERVER_PORT` か `platforms.api_server.extra.port` から決まります。自動の割り当ても、`config.yaml` の `gateway.port` のような項目もありません）。クライアントから*特定の* 2 つ目のエージェントへ届かせたいなら、そのエージェント**自身の** `.env` に別の `API_SERVER_PORT` を与えてください。そうしないと、そのゲートウェイも 8642 を掴もうとして既定のエージェントとぶつかります。

```sh
# Create the profile (registers its gateway-<name> s6 slot)
docker exec hermes hermes profile create work

# Point its API server at a free port (write to the profile's own .env)
cat >> /opt/data/profiles/work/.env <<'EOF'
API_SERVER_ENABLED=true
API_SERVER_PORT=8643
EOF

docker exec hermes hermes -p work gateway restart
```

`API_SERVER_PORT` は各エージェント**自身の** `.env` に書き、コンテナ全体の `environment:` の塊には決して書かないでください。全体の値を置くと、すべてのエージェントが同じポートへ押し込まれ、ぶつかります。ブリッジのネットワークを使っているなら、追加のポートを `docker-compose.yml` で公開します（`- "8643:8643"`）。`network_mode: host` ならすでにホストから届きます。既定のエージェントの 8642 の接続はそのままです。

### なぜコンテナを増やさず、1 つで多くのエージェントを抱えるのか {#why-one-container-with-many-profiles-not-many-containers}

s6 へ移る前は「エージェントごとに 1 コンテナ」が勧められる形でした。コンテナの中に複数のゲートウェイを見守る役がいなかったからです。s6 が PID 1 になったいま、それはもう必要なく、1 つのコンテナにまとめる形がほとんどの面で簡単です。

| | 1 コンテナに多くのエージェント | エージェントごとに 1 コンテナ |
|---|---|---|
| ディスクの負担 | イメージ 1 つ、同梱の venv 1 つ、Playwright のキャッシュ 1 つ | N 個のイメージと N 個のキャッシュ |
| メモリの負担 | Python のインタプリタのキャッシュと node_modules を共有 | コンテナごとに重複 |
| エージェントを作る | `docker exec ... hermes profile create <name>`（数秒） | 新しい `docker run` の実行 + ポートの割り当て + 設定のマウント |
| エージェントごとの復旧 | `s6-supervise` の自動再起動 | Docker の `--restart unless-stopped`（遅く、隣の仕事も巻き添えにする） |
| ログ | `s6-log` によるエージェントごとの回転ファイルと、コンテナ起動の記録 | コンテナごとの `docker logs <name>`。回転の仕組みはなし |
| バックアップ | `~/.hermes` の 1 ディレクトリ | 揃えるべき N 個のディレクトリ |

既定のエージェント（`default`）は最初の起動で必ず登録されるので、新しいコンテナは見守られたゲートウェイを 1 つ備えた状態で届きます。エージェントを足すのは、純粋に実行時の作業です。

### それでもコンテナを分けたくなるとき {#when-you-do-want-a-separate-container}

コンテナの中でエージェントを分けるのが既定です。エージェントごとにコンテナを分けるのは、はっきりした理由があるときだけにしてください。

- **仕事ごとに資源を隔てたい** — たとえば、エージェント A で暴走したブラウザのツールのセッションが、エージェント B のメモリを食い尽くさないようにしたい。コンテナならエージェントごとに `--memory` や `--cpus` を指定できます。
- **イメージの版を別々に固定したい** — 仕事ごとに上流のイメージのタグを変えたい。
- **ネットワークを分けたい** — エージェントごとに別の Docker のネットワーク（たとえば顧客向けと社内用）。
- **法令順守や被害の範囲** — 別々の資格情報が、OS のプロセスの木を共有しないようにしたい。

その場合は、`container_name`、`volumes`、`ports` をそれぞれ分けて、エージェントごとに 1 つのサービスを書きます。

```yaml
services:
  hermes-work:
    image: nousresearch/hermes-agent:latest
    container_name: hermes-work
    restart: unless-stopped
    command: gateway run
    ports:
      - "8642:8642"
    volumes:
      - ~/.hermes-work:/opt/data

  hermes-personal:
    image: nousresearch/hermes-agent:latest
    container_name: hermes-personal
    restart: unless-stopped
    command: gateway run
    ports:
      - "8643:8642"
    volumes:
      - ~/.hermes-personal:/opt/data
```

[残り続けるボリューム](#persistent-volumes)の警告はここでも生きています。2 つのコンテナを同じ `~/.hermes` のディレクトリへ同時に向けてはいけません。コンテナの中の s6 の見守り役は、自分のエージェントの一式を管理します。データのボリュームをコンテナ同士で共有すると、セッションのファイルと記憶の置き場が壊れます。

## ログの行き先 {#where-the-logs-go}

s6 のコンテナにはログの出口が 4 つあり、「`docker logs` にゲートウェイの何も出ないのはなぜか」はよくある驚きです。早見表を挙げます。

| 出どころ | 行き先 | 読み方 |
|---|---|---|
| **エージェントごとのゲートウェイ**（`hermes gateway run` と、s6 の下のエージェントごとのゲートウェイ） | 2 か所に分けて出ます。`docker logs <container>`（そのまま、余分な接頭辞なし）**と** `${HERMES_HOME}/logs/gateways/<profile>/current`（回転あり、ISO-8601 の時刻付き、1 MB × 10 世代） | ホストで `docker logs -f hermes` または `tail -F ~/.hermes/logs/gateways/default/current` |
| **ダッシュボード**（`HERMES_DASHBOARD=1` のとき） | `docker logs <container>`（接頭辞なし） | `docker logs -f hermes`。ゲートウェイの行と混ざります |
| **起動時の調整役**（コンテナが立ち上がるたびに、どのエージェントのゲートウェイを戻したかを記録します） | `${HERMES_HOME}/logs/container-boot.log`（追記だけの記録） | `tail -F ~/.hermes/logs/container-boot.log` |
| **Hermes 全体のログ**（`agent.log`、`errors.log`） | `${HERMES_HOME}/logs/`（エージェントを見分けます） | `docker exec hermes hermes logs --follow [--level WARNING] [--session <id>]` |

端末の入出力がある対話的なコンテナ（`docker run -it ... --tui` や `bash` など）では、前面で動くコマンドが端末を使います。エントリーポイントは既定で `S6_LOGGING=2` と `S6_CMD_USE_TERMINAL=1` を設定するので、見守られているゲートウェイとダッシュボードの出力がその画面を上書きすることはありません。両者のコンソール出力は、コンテナ内の `/run/uncaught-logs/current` にある、s6 の回転する受け皿のログへ送られます。エージェントごとのゲートウェイのログファイルと、通常の Hermes のログは、上の表の場所でこれまでどおり見られます。受け皿のディレクトリは実行時だけの置き場なので、コンテナを再起動したり削除したりすると残りません。

人の見ていない（ヘッドレスの）コンテナでは、これまでどおりサービスの出力を `docker logs` へ流します。`S6_LOGGING` と `S6_CMD_USE_TERMINAL` を明示して設定した場合は、こうした対話時の既定値よりそちらが優先されます。

知っておくと役立つことが 2 つあります。

- コンテナの再起動をまたいで残るのは、`logs/gateways/<profile>/current` のファイルのほうです。`docker logs` はいまのコンテナが生きているあいだの出力しか保たず（`docker rm` で消えます）、回転するファイルはマウントしたボリュームに残ります。
- 起動時の調整役が残す行の形は `<iso-timestamp> profile=<name> prior_state=<state> action=<registered|started>` なので、`grep profile=coder ~/.hermes/logs/container-boot.log` と打つだけで、そのエージェントが最後にいつ戻されたのか、s6 が自動で立ち上げたのかが分かります。

## 環境変数を渡す {#environment-variable-forwarding}

API キーは、コンテナの中の `/opt/data/.env` から読まれます。環境変数として直接渡すこともできます。

```sh
docker run -it --rm \
  -v ~/.hermes:/opt/data \
  -e ANTHROPIC_API_KEY="sk-ant-..." \
  -e OPENAI_API_KEY="sk-..." \
  nousresearch/hermes-agent
```

`-e` で直接渡した値は `.env` の値より優先されます。キーをディスクに置きたくない CI/CD や秘密の管理サービスとの連携で役立ちます。

:::note Docker を**ターミナルのバックエンド**として使いたい場合は
このページで扱っているのは、Hermes 自身を Docker の中で動かす話です。エージェントの `terminal` や `execute_code` の呼び出しを Docker のサンドボックスのコンテナの中で実行させたいなら（Hermes のプロセスをまたいで共有される、長生きするコンテナが 1 つ。issue #20561 を参照してください）、それは別の設定の塊です。`terminal.backend: docker` に加えて、`terminal.docker_image`、`terminal.docker_volumes`、`terminal.docker_forward_env`、`terminal.docker_env`、`terminal.docker_run_as_host_user`、`terminal.docker_extra_args`、`terminal.docker_persist_across_processes`、`terminal.docker_orphan_reaper` を使います。コンテナの一生に関する決まりも含めた全体は、[設定 → Docker バックエンド](/hermes/docs/user-guide/configuration/#docker-backend)を参照してください。
:::

## Docker Compose の例 {#docker-compose-example}

ゲートウェイとダッシュボードの両方を常駐させるなら、`docker-compose.yaml` を使うと楽です。

```yaml
services:
  hermes:
    image: nousresearch/hermes-agent:latest
    container_name: hermes
    restart: unless-stopped
    command: gateway run
    ports:
      - "8642:8642"   # gateway API
      - "9119:9119"   # dashboard (only reached when HERMES_DASHBOARD=1)
    volumes:
      - ~/.hermes:/opt/data
    environment:
      - HERMES_DASHBOARD=1
      # Uncomment to forward specific env vars instead of using .env file:
      # - ANTHROPIC_API_KEY=${ANTHROPIC_API_KEY}
      # - OPENAI_API_KEY=${OPENAI_API_KEY}
      # - TELEGRAM_BOT_TOKEN=${TELEGRAM_BOT_TOKEN}
    deploy:
      resources:
        limits:
          memory: 4G
          cpus: "2.0"
```

`docker compose up -d` で始め、`docker compose logs -f` でログを見ます。見守られているゲートウェイの標準出力は、ボリューム上の `${HERMES_HOME}/logs/gateways/<profile>/current` にも分けて出ます。振り分けの全体像は[ログの行き先](#where-the-logs-go)を参照してください。

## 任意: Linux デスクトップの音声の橋渡し {#optional-linux-desktop-audio-bridge}

Docker の中で音声モードを使うには、2 つのことが要ります。コンテナの中で Hermes が音声のデバイスを調べられること、そしてコンテナからホストの音声サーバーへ届くことです。ここでは、PulseAudio 互換のソケットを出している Linux デスクトップ（多くの PipeWire の構成を含みます）向けに、ホスト側の音声の配管を説明します。

:::caution
これは Linux デスクトップ向けの回避策であって、Docker Desktop の一般的な機能ではありません。ホスト側の音声がすでに動いていて、Hermes のコンテナの中で CLI の音声モードを使いたいときに役立ちます。それでも Hermes が `Running inside Docker container -- no audio devices` と言うなら、`PULSE_SERVER` / `PIPEWIRE_REMOTE` に対する Docker での音声の探索に対応したビルドを使ってください。
:::

まず、Compose のファイルの隣に ALSA の設定を作ります。

```conf title="asound.conf"
pcm.!default {
    type pulse
    hint {
        show on
        description "Default ALSA Output (PulseAudio)"
    }
}

pcm.pulse {
    type pulse
}

ctl.!default {
    type pulse
}
```

次に、ALSA の PulseAudio プラグインを入れた小さな派生イメージを作ります。

```dockerfile title="Dockerfile.audio"
FROM nousresearch/hermes-agent:latest

USER root
RUN apt-get update \
    && apt-get install -y --no-install-recommends libasound2-plugins \
    && rm -rf /var/lib/apt/lists/*
```

そのイメージを Compose で使い、ホストのユーザーの PulseAudio のソケットとクッキーを渡します。

```yaml
services:
  hermes:
    build:
      context: .
      dockerfile: Dockerfile.audio
    image: hermes-agent-audio
    container_name: hermes
    restart: unless-stopped
    command: gateway run
    volumes:
      - ~/.hermes:/opt/data
      - /run/user/${HERMES_UID}/pulse:/run/user/${HERMES_UID}/pulse
      # no-tmp: ok — path inside the container
      - ~/.config/pulse/cookie:/tmp/pulse-cookie:ro
      - ./asound.conf:/etc/asound.conf:ro
    environment:
      - HERMES_UID=${HERMES_UID}
      - HERMES_GID=${HERMES_GID}
      - XDG_RUNTIME_DIR=/run/user/${HERMES_UID}
      - PULSE_SERVER=unix:/run/user/${HERMES_UID}/pulse/native
      # no-tmp: ok — path inside the container
      - PULSE_COOKIE=/tmp/pulse-cookie
```

コンテナのプロセスがユーザーごとの音声のソケットへ届くよう、ホストの UID と GID を渡して起動します。

```sh
export HERMES_UID="$(id -u)"
export HERMES_GID="$(id -g)"
docker compose up -d --build
```

コンテナの中から PortAudio に何が見えているかを確かめるには、こうします。

```sh
docker exec hermes /opt/hermes/.venv/bin/python -c "import sounddevice as sd; print(sd.query_devices())"
```

## 資源の上限 {#resource-limits}

Hermes のコンテナが必要とする資源はほどほどです。勧められる下限を挙げます。

| 資源 | 最低 | 推奨 |
|----------|---------|-------------|
| メモリ | 1 GB | 2〜4 GB |
| CPU | 1 コア | 2 コア |
| ディスク（データのボリューム） | 500 MB | 2 GB 以上（セッションとスキルで増えます） |

いちばんメモリを食うのはブラウザの自動操作（Playwright / Chromium）です。ブラウザのツールが要らないなら 1 GB で足ります。使うなら 2 GB 以上を割り当ててください。

Docker で上限を決めるにはこうします。

```sh
docker run -d \
  --name hermes \
  --restart unless-stopped \
  --memory=4g --cpus=2 \
  -v ~/.hermes:/opt/data \
  nousresearch/hermes-agent gateway run
```

## Dockerfile が何をしているか {#what-the-dockerfile-does}

イメージは Debian 13.4 を使い、次を含みます。

- コミット済みの `uv.lock` から揃えた Python 3.14 の環境。そのあと
  Hermes 自身を依存なしの編集可能な形で入れます。
- 厳選した追加分 `all`、`messaging`、`otlp`、`anthropic`、`bedrock`、
  `azure-identity`、`matrix`。これは `--all-extras` ではありません。
- digest で固定した Node のソースイメージから取った Node.js 26 と npm。
- `/opt/hermes/tools` に置いた、PM で版を固定した uv、完全版の Chromium、FFmpeg、ripgrep。
- システムの Git、OpenSSH、Docker CLI、Chromium の共有ライブラリ。
- 作り置きの TUI / ダッシュボードの資材と、焼き込んだ Photon のサイドカーの依存。
- 見守りとゾンビプロセスの片付けのための s6-overlay。

Chromium は `npx playwright install` ではなく PM を通して用意します。ビルドは、
解決した実行ファイルの場所を `/etc/hermes/chromium-executable-path` に記録し、Hermes はブラウザを起動するときにそれを読みます。
`PLAYWRIGHT_BROWSERS_PATH` は、データのマウントの外にある `/opt/hermes/tools` を指します。

接尾辞の付かない（`-desktop` でない）タグも含め、どのイメージにも Playwright の軽い headless shell ではなく
完全版の Chromium が入っています。版を固定しチェックサムを確かめた 1 つのブラウザで、画面を出さない閲覧と、
画面を出す Agent Screen のセッションの両方をまかないます。その代わりにイメージは大きくなります。完全版は、
以前のイメージが積んでいた headless shell より大きいからです。

必要なときだけ使うバックエンドの SDK（Edge TTS、Firecrawl、Exa、プラットフォームのアダプター、プラグインの
依存）は、最初に使うときに `/opt/data/installs` の下の PM の依存の世代へ入ります。そのため、コンテナを作り直しても
イメージを更新しても残ります。
イメージ自身の `/opt/hermes/.venv` は書き換えられません。起動のたびに、コンテナは記録された選択を
新しいイメージのロックに照らして解決し直してから、サービスを立ち上げます。イメージがすでに含んでいる選択なら、イメージ自身の環境で起動し、
ボリュームにあるその複製は 1 日たった時点で片付けられます。そうでなければ作り直しますが、それはデータのボリュームに作り直すだけの空き
（取り込むイメージの uv のキャッシュに 256 MB を足した分）があるときに限ります。作り直しが失敗したとき（たとえばオフライン）、
空きが足りないとき、あるいは確認そのものが失敗したとき（たとえば `config.yaml` やプラグインのマニフェストが読めないとき。同じイメージでの再起動でも起こります）は、
イメージ自身の環境で起動し、記録された追加分は取っておきます。イメージが含まない追加分やプラグインの依存は、
そのあとの起動やインストールで作り直されるまで欠けたままになります。それらを持っていた世代は 1 日たった時点で片付けられます。
必要に応じたインストールを断るには `security.allow_lazy_installs: false` を設定してください。以前の `lazy-packages` の重ね合わせは使いません。

サービスが立ち上がる前に、コンテナはカタログの既定のプラグイン（`default: true` の項目）のうち、`/opt/data` にまだないものも入れます。
かける時間の上限は 300 秒です。起動が待つのは、プロセスの開始時に一度だけ読まれる種類（モデルと記憶の提供元、ツール、フック、スキル、コマンド）だけです。
既定の `category: platform` のプラグインは、ゲートウェイが起動している間に、それらのあとから裏で入ります。動いているゲートウェイは、
各プラットフォームのプラグインが入りしだい、再起動なしでそのアダプターを立ち上げます。それぞれのインストールの結果は
`/opt/data/logs/default-plugins.log` に残ります。`security.allow_lazy_installs: false` にしているホームでは、どれも取ってきません。

イメージの出どころの記録は、ソースのマウントとデータのマウントのどちらの外でもある `/etc/hermes/image-provenance.json` にあります。
ビルドの刻印は `/opt/hermes/install-stamp.json` にあります。
刻印を渡さずにローカルでビルドした場合は、コミットをこしらえず、リビジョンは不明と報告します。`hermes update` は
イメージが持つコードの変更を断ります。アプリケーションを更新するには、イメージを入れ替えてください。

コンテナの `ENTRYPOINT` は小さな振り分け役（`docker/entrypoint-dispatch.sh`）です。コンテナが PID 1 を持っているとき（ふつうの Docker / Podman）は s6-overlay の `/init` を exec し、下で説明する見守りの木がまるごと手に入ります。プラットフォームがイメージの入口を自前の PID 1 の init で包んでいるとき（Fly.io Machines、`docker run --init`、一部の Nomad / Kubernetes の構成）、`/init` は `s6-overlay-suexec: fatal: can only run as pid 1` で止まってしまうので、振り分け役は代わりに stage2 の下ごしらえを直接実行し、s6 なしで主のラッパーを exec します。この代わりの道でも、頼んだコマンドは動きますが、見守られるサービス（ダッシュボード、エージェントごとのゲートウェイ）は使えません。

PID 1 の道では、`/init` は次を行います。
1. root として `/etc/cont-init.d/01-hermes-setup`（= `docker/stage2-hook.sh`）を実行します。UID / GID の付け替え（任意）、ボリュームの持ち主の修正、初回起動での `.env` / `config.yaml` / `SOUL.md` の用意、`HERMES_SKIP_CONFIG_MIGRATION=1` でなければ対話なしの設定の移行、同梱スキルの反映を行います。
2. `/etc/cont-init.d/02-reconcile-profiles`（= `hermes_cli.container_boot`）を実行します。`$HERMES_HOME/profiles/<name>/` をたどり、エージェントごとのゲートウェイの s6 のサービス枠を `/run/hermes-service/gateway-<profile>/` に作り直し、記録された実行の意図が `running` のものだけを自動で立ち上げます（[エージェントごとのゲートウェイ管理](#per-profile-gateway-supervision)を参照してください）。
3. 固定の `main-hermes` と `dashboard` の s6-rc のサービスを始めます。
4. コンテナの CMD を主のプログラムとして exec します（`/opt/hermes/docker/main-wrapper.sh`）。これは `docker run` に渡された引数を次のように振り分けます。
   - 引数なし → `hermes`（既定）
   - 最初の引数が PATH 上の実行ファイル（`sleep`、`bash` など）→ そのまま実行します
   - それ以外 → `hermes <args>`（サブコマンドとして通します）
   この主のプログラムが終わると、その終了コードでコンテナも終わります。

:::warning s6 より前のイメージからの非互換な変更
コンテナの ENTRYPOINT は `/usr/bin/tini` ではなく、`entrypoint-dispatch.sh` の振り分け役になりました（PID 1 のときは s6-overlay の `/init` へ渡します）。文書にある 5 つの `docker run` の使い方（引数なし、`chat -q "…"`、`sleep infinity`、`bash`、`--tui`）は、tini のイメージとまったく同じに動きます。tini 固有のシグナルの扱いや、`/usr/bin/tini --` の直書きに頼った下流のラッパーがあるなら、前のイメージのタグに固定してください。
:::

:::warning 権限の考え方
イメージの入口を差し替えるなら、`/init`（あるいは同じことですが、stage2 のフックへ渡す従来の `docker/entrypoint.sh` の橋渡し）をコマンドの連なりに残してください。s6-overlay の `/init` は root として動き、初回起動でボリュームの持ち主を変えられるようにします。そのあと、見守られるすべてのサービスと主のプログラムのために `s6-setuidgid` で `hermes` ユーザーへ落ちます。公式のイメージの中で `hermes gateway run` を root として始めることは既定で拒まれます。`/opt/data` に root の持ち物のファイルが残り、あとでダッシュボードやゲートウェイが立ち上がらなくなることがあるからです。その危険を承知のうえで受け入れるときだけ、`HERMES_ALLOW_ROOT_GATEWAY=1` を設定してください。
:::

:::warning `entrypoint:` を差し替えると、ゾンビを片付ける役もいなくなります
`/init` は、親を失った孫プロセス（ヘッドレスブラウザー、MCP サーバー、ツールが立ち上げた `git`/`npm` の補助プロセス）を片付ける役を担っています。Compose のサービスで `entrypoint:` を差し替えて `hermes` を直接呼ぶと — たとえばダッシュボードを root 以外のユーザーで動かすため — hermes のプロセス自身が PID 1 になり、その上で `wait()` を呼ぶものが誰もいなくなります。親を失ったプロセスはすべて `<defunct>` のまま永遠に残ります（ある環境では 3 時間足らずで 284 個のゾンビがたまりました）。この構成では、Hermes が起動時に `[hermes] WARNING: this process is PID 1 with no init above it` と表示します。

どうしても入口を差し替えるなら、Docker の init を PID 1 に置いて、親を失ったプロセスが片付けられるようにしてください:

```yaml
services:
  hermes-dashboard:
    image: nousresearch/hermes-agent:latest
    init: true                                      # docker-init becomes PID 1 and reaps orphans
    entrypoint: ["/opt/hermes/.venv/bin/hermes"]
    command: ["dashboard", "--host", "0.0.0.0", "--port", "9119", "--no-open", "--skip-build"]
```

（`docker run --init …` が同じ働きのフラグです。）これで直るのはゾンビがたまることだけです。`/init` が連なりから外れている以上、s6 の見守りの仕組みは失われたままです。ダッシュボード、`hermes gateway run`、エージェントごとのゲートウェイは見守られなくなり、振り分け役自身が出す「PID 1 ではない」という警告のとおりになります。できる限り既定の `ENTRYPOINT` のまま使ってください。
:::

### `docker exec` は自動で `hermes` ユーザーへ落ちます {#docker-exec-automatically-drops-to-the-hermes-user}

`docker exec hermes <cmd>` は既定でコンテナの中の root として動きますが、イメージには `/opt/hermes/bin/hermes` という薄い橋渡しが入っていて（PATH のいちばん前にあります）、root からの呼び出しを見分けて `s6-setuidgid hermes` を通して透過的に実行し直します。ですから `docker exec hermes hermes login`、`docker exec hermes hermes profile create …`、`docker exec hermes hermes setup` などは、`--user` のフラグを足さなくても UID 10000 の持ち物としてファイルを書きます。つまり、見守られたゲートウェイから読める形です。root 以外からの呼び出し（見守られているプロセス自身、`docker exec --user hermes`、コンテナの中のカンバンのサブエージェント）は近道を通って venv の実行ファイルを直接呼ぶので、よく通る道に余計な負担はありません。

診断のためのセッション、root だけが見られる状態の確認、`/opt/data` の外にある root の持ち物のファイルなど、root の権限を保った `docker exec` がどうしても要るときは、その実行だけ外せます。

```sh
docker exec -e HERMES_DOCKER_EXEC_AS_ROOT=1 hermes <cmd>
```

橋渡しが受け付けるのは `1` / `true` / `yes`（大文字小文字は問いません）です。それ以外は、`=0` のような打ち間違いも含めてすべて落とす動きになるので、気づかないうちに外れることはありません。`s6-setuidgid` が使えない場合（s6-overlay を取り除いた独自のビルドなど）、橋渡しは root として動くことを拒み、代わりに 126 で終了します。壊れた権限の仕組みを黙って通すのではなく、はっきり見せるためです。かつては `docker exec hermes login` が `auth.json` を `root:root` として書き、見守られたゲートウェイの認証がどのチャットのプラットフォームでも壊れる、という落とし穴がありました。

### root と `hermes` ユーザーの `PATH` {#path-for-root-and-for-the-hermes-user}

root で動く場面では、root が所有するディレクトリからだけコマンドを探します。イメージの `PATH`（`/opt/hermes/bin`、`/opt/hermes/.venv/bin`、そのあとにシステムのディレクトリ）が見えるのは、PID 1、cont-init とサービスのスクリプト、root での `docker exec` です。root で動くスクリプトは、さらに自分の `PATH` をシステムのディレクトリに固定します。`hermes` ユーザーの `~/.local/bin`（`/opt/data/.local/bin`。`hermes profile create` が作るプロファイルの別名、`pip --user`、`uv tool` の置き場）は、書き込みできるデータボリュームの上にあります。そのため、これが加わるのは、すでに `hermes` として動いているプロセスだけです。位置はいつもどおり `/opt/hermes/.venv/bin` のすぐ後ろです（システムのディレクトリより前なので、`hermes` ユーザーでは、そこに入れたツールが引き続き優先されます）。当てはまるのは、権限を落としたあとのコンテナの CMD、ダッシュボード、監督されているゲートウェイ、（shim を経由する）`docker exec <c> hermes …`、root 以外のログインシェルです。

したがって、ログインシェルを通さずに直接 `docker exec` を使うと、root で実行しても `--user hermes` を付けても、そこに入れたツールは名前だけでは見つかりません。渡されるイメージの `PATH` に `~/.local/bin` が載っていないからです。次のどれかを使ってください。`hermes` ユーザーのログインシェル（`docker exec -it -u hermes hermes bash -l` のあとに `work chat`、または `docker exec -u hermes hermes bash -lc 'work chat'`）、プロファイルのフラグ（`docker exec hermes hermes -p work chat`）、あるいは `hermes` ユーザーで `/opt/data/.local/bin` の下にあるツールの絶対パスを指定する方法（`docker exec -u hermes hermes /opt/data/.local/bin/<tool>`）です。

### エージェントごとのゲートウェイ管理 {#per-profile-gateway-supervision}

`hermes profile create <name>` で作ったエージェントには、`/run/hermes-service/gateway-<name>/` に s6 が見守るゲートウェイのサービスが自動で登録され、コンテナの再起動をまたいで状態を保ったまま自動で立ち上がります。利用者から見た流れと操作のコマンドは、上の[複数エージェントへの対応](#multi-profile-support)を参照してください。

**s6 より前のイメージに比べた、見守りの利点:**

- ゲートウェイが落ちても、`s6-supervise` がおよそ 1 秒待って自動で立ち上げ直します。
- `HERMES_DASHBOARD=1` で有効にしたダッシュボードも同じ見守りの木に乗り、同じように自動で立ち上げ直されます。
- `docker restart`、イメージの更新（`docker compose up -d --force-recreate`）、思わぬ終了があっても、動いていたゲートウェイは保たれます。cont-init の調整役が `$HERMES_HOME/profiles/<name>/gateway_state.json` を読み、記録された実行の意図が `running` なら枠を立ち上げ直します。`stopped` が記録され、再起動しても止まったままになるのは、明示的な `hermes gateway stop` だけです。再起動や更新のときにコンテナや s6 が送る SIGTERM は「まだ動いている」として扱われ、自動で立ち上がります。
- エージェントごとのゲートウェイのログは `$HERMES_HOME/logs/gateways/<profile>/current` に残り（`s6-log` が回転させます）、調整役の動きは起動のたびに `$HERMES_HOME/logs/container-boot.log` へ書き足されます。振り分けの全体像は[ログの行き先](#where-the-logs-go)を参照してください。

コンテナの中の `hermes status --full` は `Manager: s6 (container supervisor)` と表示します。見守り役の生の様子を見たいときは `/command/s6-svstat /run/hermes-service/gateway-<name>` を使ってください（`/command/` が PATH に入るのは見守りの木のプロセスだけなので、`docker exec` から呼ぶときは絶対パスで渡します）。

## 更新する {#upgrading}

最新のイメージを取ってきて、コンテナを作り直します。データのディレクトリは
そのまま残り、コンテナはゲートウェイを始める前に、マウントされた
`$HERMES_HOME/config.yaml` に対して対話なしの設定の移行を行います。
移行が要るときは、Hermes がまず `config.yaml` と `.env` の隣に時刻の入ったバックアップを書きます。

```sh
docker pull nousresearch/hermes-agent:latest
docker rm -f hermes
docker run -d \
  --name hermes \
  --restart unless-stopped \
  -v ~/.hermes:/opt/data \
  nousresearch/hermes-agent gateway run
```

Docker Compose ならこうです。

```sh
docker compose pull
docker compose up -d
```

`HERMES_SKIP_CONFIG_MIGRATION=1` は、新しいイメージに書き換えさせる前に、保存された設定を自分で確かめたり移行したりする必要があるときだけ設定してください。

## スキルと資格情報のファイル {#skills-and-credential-files}

Docker を実行の場として使うとき（上で説明した使い方ではなく、エージェントが Docker のサンドボックスの中でコマンドを実行する場合です。[設定 → Docker バックエンド](/hermes/docs/user-guide/configuration/#docker-backend)を参照してください）、Hermes はすべてのツールの呼び出しで 1 つの長生きするコンテナを使い回し、スキルのディレクトリ（`~/.hermes/skills/`）と、スキルが宣言した資格情報のファイルを、そのコンテナへ読み取り専用のボリュームとして自動でマウントします。スキルのスクリプト・ひな形・資料は、何も設定しなくてもサンドボックスの中で使えます。コンテナは Hermes のプロセスが生きているあいだ残るので、入れた依存も書いたファイルも、次のツールの呼び出しまでそのままです。

同じ同期は SSH と Modal のバックエンドでも行われます。スキルと資格情報のファイルは、コマンドごとに rsync か Modal のマウント API で送られます。

## コンテナに道具を足す {#installing-more-tools-in-the-container}

公式のイメージには選りすぐりの道具が入っていますが（[Dockerfile が何をしているか](#what-the-dockerfile-does)を参照してください）、エージェントが使いたがるすべての道具が最初から入っているわけではありません。手間と長持ちの度合いが増える順に、勧められる方法が 5 つあります。

### npm や Python の道具 — `npx` か `uvx` を使う {#npm-or-python-tools--use-npx-or-uvx}

npm や PyPI で公開されている道具なら、`npx`（npm）か `uvx`（Python）で実行するよう Hermes に伝え、そのコマンドを記憶に残させてください。設定ファイルや資格情報が要る道具なら、それらを `/opt/data` の下（たとえば `/opt/data/<tool>/config.yaml`）に置くよう指示します。

依存は必要になったときに取ってきて、コンテナが生きているあいだキャッシュされます。`/opt/data` の下に書いた設定は、マウントされたホストのディレクトリにあるので、コンテナを再起動しても残ります。パッケージのキャッシュそのものは `docker rm` のあとに作り直されますが、`npx` と `uvx` は次に道具を動かすときに黙って取り直します。

### そのほかの道具（apt のパッケージ、実行ファイル） — 入れて覚えさせる {#other-tools-apt-packages-binaries--install-and-remember}

実行時のユーザーは、システムの APT パッケージを入れられません。たまに使う道具なら、
運用する人が意図して root のシェルを使うことはできます。ただし、その変更はコンテナを入れ替えるまでしか残りません。
コンテナを再起動しても書き込み可能な層は残りますが、作り直すと消えます。導入のコマンドを覚えさせても、自動で用意されるわけではありません。
毎回同じように要るシステムの依存には、派生のイメージを使ってください。

これは、すぐ入れられて、たまに使う道具に向いています。いつも使う道具には、次の方法のほうが向きます。

### 長持ちさせる — 派生イメージを作る {#durable-installs--build-a-derived-image}

コンテナが立ち上がるたびに、入れ直しの待ち時間なしですぐ使えなければならない道具は、`nousresearch/hermes-agent` を継いだ新しいイメージを作り、その道具を層として入れてください。

```dockerfile
FROM nousresearch/hermes-agent:latest

USER root
RUN apt-get update \
    && apt-get install -y --no-install-recommends <your-package> \
    && rm -rf /var/lib/apt/lists/*
# Keep the root entrypoint; s6 drops privileges for the runtime.
```

作ったら、公式のイメージの代わりに使います。

```sh
docker build -t my-hermes:latest .
docker run -d \
  --name hermes \
  --restart unless-stopped \
  -v ~/.hermes:/opt/data \
  -p 8642:8642 \
  my-hermes:latest gateway run
```

入口のスクリプトと `/opt/data` の扱いはそのまま受け継がれるので、このページの残りもそのまま当てはまります。上流の `nousresearch/hermes-agent` の新しい版を取ってきたら、イメージを作り直すのを忘れないでください。

### 込み入った道具や、複数のサービスの組み合わせ — サイドカーのコンテナを動かす {#complex-tools-or-multi-service-stacks--run-a-sidecar-container}

自分のサービスを連れてくる道具（データベース、Web サーバー、キュー、画面のないブラウザの群れ）や、Hermes のコンテナに置くには重すぎる道具は、共有の Docker のネットワークの上で別のコンテナとして動かしてください。Hermes は、ローカルの推論サーバーへ届くのと同じやり方で、コンテナ名を使ってサイドカーへ届きます（[ローカルの推論サーバーにつなぐ](#connecting-to-local-inference-servers-vllm-ollama-etc)を参照してください）。

```yaml
services:
  hermes:
    image: nousresearch/hermes-agent:latest
    container_name: hermes
    restart: unless-stopped
    command: gateway run
    ports:
      - "8642:8642"
    volumes:
      - ~/.hermes:/opt/data
    networks:
      - hermes-net

  my-tool:
    image: example/my-tool:latest
    container_name: my-tool
    restart: unless-stopped
    networks:
      - hermes-net

networks:
  hermes-net:
    driver: bridge
```

Hermes のコンテナの中からは、サイドカーへ `http://my-tool:<port>`（あるいはそれが話すプロトコル）で届きます。この形なら、サービスごとに一生も資源の上限も更新の周期も別々に保てますし、1 つの道具にしか要らない依存で Hermes のイメージをふくらませずに済みます。

### 広く役に立つ道具 — issue か pull request を出す {#broadly-useful-tools--open-an-issue-or-pull-request}

多くの Hermes Agent の利用者に役立ちそうな道具なら、私的な派生イメージで抱え込まず、上流へ寄せることを考えてください。[hermes-agent のリポジトリ](https://github.com/NousResearch/hermes-agent)に issue か pull request を出し、その道具と使いどころを説明します。公式のイメージに取り込まれた道具はすべての利用者の役に立ち、分家を抱え続ける手間も避けられます。

## ローカルの推論サーバーにつなぐ（vLLM、Ollama など） {#connecting-to-local-inference-servers-vllm-ollama-etc}

Hermes を Docker で動かしていて、推論サーバー（vLLM、Ollama、text-generation-inference など）もホストか別のコンテナで動いている場合、ネットワークの扱いに気を配る必要があります。

### Docker Compose（勧められる方法） {#docker-compose-recommended}

両方のサービスを同じ Docker のネットワークに置きます。いちばん確実なやり方です。

```yaml
services:
  vllm:
    image: vllm/vllm-openai:latest
    container_name: vllm
    command: >
      --model Qwen/Qwen2.5-7B-Instruct
      --served-model-name my-model
      --host 0.0.0.0
      --port 8000
    ports:
      - "8000:8000"
    networks:
      - hermes-net
    deploy:
      resources:
        reservations:
          devices:
            - capabilities: [gpu]

  hermes:
    image: nousresearch/hermes-agent:latest
    container_name: hermes
    restart: unless-stopped
    command: gateway run
    ports:
      - "8642:8642"
    volumes:
      - ~/.hermes:/opt/data
    networks:
      - hermes-net

networks:
  hermes-net:
    driver: bridge
```

そのうえで `~/.hermes/config.yaml` では、ホスト名に**コンテナ名**を使います。

```yaml
model:
  provider: custom
  model: my-model
  base_url: http://vllm:8000/v1
  api_key: "none"
```

:::tip 押さえどころ
- ホスト名には**コンテナ名**（`vllm`）を使ってください。`localhost` や `127.0.0.1` は Hermes のコンテナ自身を指してしまいます。
- `model` の値は、vLLM に渡した `--served-model-name` と一致していなければなりません。
- `api_key` には空でない好きな文字列を入れます（vLLM はヘッダを求めますが、既定では中身を確かめません）。
- `base_url` の末尾にスラッシュを**付けない**でください。
:::

### 単独の docker run（Compose なし） {#standalone-docker-run-no-compose}

推論サーバーが（Docker ではなく）ホストで直接動いているなら、macOS と Windows では `host.docker.internal` を、Linux では `--network host` を使います。

**macOS / Windows:**

```sh
docker run -d \
  --name hermes \
  -v ~/.hermes:/opt/data \
  -p 8642:8642 \
  nousresearch/hermes-agent gateway run
```

```yaml
# config.yaml
model:
  provider: custom
  model: my-model
  base_url: http://host.docker.internal:8000/v1
  api_key: "none"
```

**Linux（ホストのネットワークを使う場合）:**

```sh
docker run -d \
  --name hermes \
  --network host \
  -v ~/.hermes:/opt/data \
  nousresearch/hermes-agent gateway run
```

```yaml
# config.yaml
model:
  provider: custom
  model: my-model
  base_url: http://127.0.0.1:8000/v1
  api_key: "none"
```

:::warning `--network host` を使うと `-p` のフラグは無視され、コンテナのポートはすべてそのままホストに出ます。
:::

### つながっているか確かめる {#verifying-connectivity}

Hermes のコンテナの中から、推論サーバーへ届くことを確かめます。

```sh
docker exec hermes curl -s http://vllm:8000/v1/models
```

用意しているモデルを並べた JSON の応答が返るはずです。返らないときは、次を確かめてください。

1. 両方のコンテナが同じ Docker のネットワークにいるか（`docker network inspect hermes-net`）
2. 推論サーバーが `127.0.0.1` ではなく `0.0.0.0` で待ち受けているか
3. ポート番号が合っているか

### Ollama {#ollama}

Ollama も同じです。ホストで動いているなら `host.docker.internal:11434`（macOS / Windows）か `127.0.0.1:11434`（`--network host` の Linux）を使います。同じ Docker のネットワークの別のコンテナで動いているなら、こうします。

```yaml
model:
  provider: custom
  model: llama3
  base_url: http://ollama:11434/v1
  api_key: "none"
```

## 困ったときは {#troubleshooting}

### コンテナがすぐ終わってしまう {#container-exits-immediately}

`docker logs hermes` でログを見てください。よくある原因はこれです。
- `.env` のファイルがない、または壊れている — まず対話的に動かして設定を済ませてください
- ポートを公開しているとき、ポートがぶつかっている

### 「Permission denied」のエラーが出る {#permission-denied-errors}

コンテナの stage2 のフックは、見守られる各サービスの中で `s6-setuidgid` を使い、root でない `hermes` ユーザー（UID 10000）へ権限を落とします。ホストの `~/.hermes/` が別の UID の持ち物なら、`HERMES_UID` と `HERMES_GID`（LinuxServer.io や NAS のイメージに合わせた `PUID` と `PGID` という別名でも構いません）をホストのユーザーに合わせるか、データのディレクトリを書き込めるようにしてください。

データの一式をまるごと誰でも読める状態にしないでください。資格情報が入っています。
代わりに、コンテナの UID と GID を、マウントしたディレクトリの持ち主に合わせてください。

NAS（UGOS、Synology、unRAID）では、データのディレクトリはたいてい、コンテナからは `chown` できないホストの UID が持つ**マウント**です。UID 10000 ではなくマウントの持ち主として動くよう、`PUID` と `PGID`（または `HERMES_UID` と `HERMES_GID`）をそのホストのユーザーに合わせてください。

```sh
docker run -d \
  --name hermes \
  -e PUID=1000 -e PGID=10 \
  -v /volume1/docker/hermes:/opt/data \
  nousresearch/hermes-agent gateway run
```

新しい `PUID` で最初に起動したときは、UID 10000 がデータのディレクトリに残したファイルの持ち主を一度だけ付け替え、そのことを `/opt/data/.hermes-uid-remap` に記録します。同じ `PUID` で起動する次回以降はこのたどり直しを飛ばすので、大きなボリュームでも再起動は速いままです。そのあとでホストから UID 10000 の持ち物のファイルをこのディレクトリへコピーした場合（バックアップから戻したときなど）は、その記録のファイルを消して再起動すると、持ち主が付け替えられます。

`docker exec hermes <cmd>` も自動で UID 10000 へ落ちます。詳しいことと、実行ごとに外す方法は [`docker exec` は自動で `hermes` ユーザーへ落ちます](#docker-exec-automatically-drops-to-the-hermes-user)を参照してください。

### コンテナを root 以外で起動する（`--user`、Kubernetes の `runAsNonRoot`） {#starting-the-container-non-root---user-kubernetes-runasnonroot}

既定では root で起動します。起動時のフックが `hermes` ユーザーの UID と GID を付け替え（`PUID`/`PGID`）、データのボリュームの持ち主を直せるようにするためです。コンテナは `hermes` ユーザーである **UID 10000** としても起動でき、その場合も同じ起動時の手順（設定の移行、依存の更新、既定のプラグイン、スキルの同期）を root なしで実行します。

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 10000
  runAsGroup: 10000
  fsGroup: 10000
```

Docker では、まず `chown -R 10000:10000 ./data` を一度だけ実行し（Hermes のデータだけが入ったフォルダーを使ってください）、そのあと `docker run --user 10000:10000 -v ./data:/opt/data …` を実行します。

- データのボリュームは、あらかじめ UID 10000 から書き込める状態でなければなりません。コンテナの中からは持ち主を変えられないからです。それ以外の UID は起動時に拒まれます。
- Bot Screen には、専用の実行時ディレクトリも必要です。この起動方法では、イメージに入っているものは root の持ち物なので、`XDG_RUNTIME_DIR=/opt/data/run` を設定してください。ディレクトリは Hermes が作ります。
- ケーパビリティをすべて外すか、`allowPrivilegeEscalation: false` を設定すると、Hermes が始まる前にコンテナが止まります。ただし、`/run` も UID 10000 が書き込めるボリュームにしてあれば止まりません。

### 共有したデータディレクトリが何度も `0700` に戻る {#shared-data-directory-keeps-resetting-to-0700}

コンテナの外では、Hermes は起動するたびに `HERMES_HOME`（とその中の `cron/`、`sessions/`、`logs/`、`memories/` のサブディレクトリ）を持ち主だけが使える `0700` に固めます。コンテナの中ではディレクトリの権限に手を付けないので、別の UID で動く隣のコンテナ（Web UI や権限を直す係など）と共有しているバインドマウントは、ホスト側で設定した権限と ACL がそのまま保たれます。それでも特定のディレクトリ権限を強制したいときは、`HERMES_HOME_MODE` を設定してください（8 進数で、たとえば `HERMES_HOME_MODE=0755`）。この設定はコンテナの中でも適用されます。

### どの `docker exec` でも「Permission denied」になる（インストール先が 0700 で閉じている） {#permission-denied-on-every-docker-exec-install-dir-locked-to-0700}

2026 年 8 月下旬より前に作られたイメージには、資格情報のファイルを `/opt/hermes` の直下に書くとそのディレクトリが `0700` に絞られ、`hermes` ユーザー（UID 10000）がインストール先から締め出されるという不具合がありました。以降、新しい `docker exec` はすべて `Permission denied` で失敗します。

新しいイメージを取ってきてコンテナを作り直せば、恒久的に直ります（インストール先は `0755` で届き、いまの版はもう絞りません）。作り直さずに、動いているコンテナをその場で立て直したいときはこうします。

```sh
docker exec -u root hermes chmod 0755 /opt/hermes
```

### PID 1 の下にゾンビ（`<defunct>`）のプロセスがたまる {#zombie-defunct-processes-piling-up-under-pid-1}

コンテナの中で `ps -eo stat,ppid,comm | awk '$1 ~ /^Z/'` を実行すると、片付けられないまま終わった子プロセスが一覧で出ます。これは hermes 自身が PID 1 になっているときに起きます。ほとんどの場合、Compose のサービスが `entrypoint:` を差し替えたせいで `docker/entrypoint-dispatch.sh` → `/init` を通らなくなっているのが原因です。Hermes も起動時にこれを警告します（`this process is PID 1 with no init above it`）。既定の入口に戻すか、`init: true`（Compose）/ `docker run --init` を足して `docker-init` が親を失ったプロセスを片付けるようにしてください。詳しくは [Dockerfile がしていること](#what-the-dockerfile-does) を見てください。コンテナを作り直せば、すでにたまったゾンビは消えます。

### ブラウザの道具が動かない {#browser-tools-not-working}

Chromium には共有メモリが要ります。docker run のコマンドに `--shm-size=1g` を足してください。

```sh
docker run -d \
  --name hermes \
  --shm-size=1g \
  -v ~/.hermes:/opt/data \
  nousresearch/hermes-agent gateway run
```

### ネットワークの不調のあと、ゲートウェイがつなぎ直せない {#gateway-not-reconnecting-after-network-issues}

`--restart unless-stopped` のフラグが、一時的な失敗のほとんどを引き受けます。それでもゲートウェイが動かなくなっているなら、コンテナを再起動してください。

```sh
docker restart hermes
```

### コンテナの様子を確かめる {#checking-container-health}

```sh
docker logs --tail 50 hermes          # Recent logs
docker run -it --rm nousresearch/hermes-agent:latest --version   # Verify version
docker stats hermes                    # Resource usage
```
