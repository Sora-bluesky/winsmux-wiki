---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Webapp の認証"
description: "Hermes gateway の Webapp とリモート Desktop 接続のリモートサインインを設定します — Nous Portal OAuth、ユーザー名とパスワード、デプロイ用セッショントークン、セルフホスト OIDC"
upstream_path: user-guide/features/webapp-auth.md
upstream_blob: 2c70aeb533a56a011c5e880444c86076f2697447
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/webapp-auth
---

# Webapp の認証 {#webapp-authentication}

Hermes gateway が `webapp.public_url` を設定しないままループバック（`127.0.0.1`、`::1`、`localhost`）で [Webapp](/hermes/docs/user-guide/desktop/#use-the-desktop-workspace-from-a-browser) を配信している場合、`hermes webapp` は一度だけ使える専用リンクで Webapp を開きます。サインインのゲートは必要ありません。

`webapp.host` を `0.0.0.0`、`::`、LAN/Tailscale の IP に設定するか、リバースプロキシやトンネル用に `webapp.public_url` を設定して、ループバックの外から Webapp に届くようにした時点で、gateway は**サインインゲート**を有効にします。ブラウザーからのすべてのリクエストと WebSocket 接続は、設定済みのサインインプロバイダーで認証を通る必要があります。プロバイダーが設定されていなければ、gateway は Webapp のリスナーを起動しません。

同梱のサインインプロバイダーは 4 つあり、追加のインストールなしで使えます。

- **[Nous Research (OAuth)](#nous-research)（推奨）**：リモートからのアクセス全般で標準となる選択肢です。**Tailscale Serve**、**Cloudflare Tunnel**、TLS リバースプロキシ、**[Hermes Mobile](/hermes/docs/user-guide/mobile/)** アプリ、**Hermes Desktop** アプリのどれでも使えます。サインインのたびに Nous アカウントで検証されます。
- **[セルフホスト OIDC](#self-hosted-oidc)**：手持ちの OpenID Connect ID プロバイダー（Keycloak、Authentik、Zitadel、Authelia、Auth0、Okta、Google など）を HTTPS の背後で使います。
- **[デプロイ用セッショントークン](#deployment-session-token)**：HTTPS の背後で `HERMES_DASHBOARD_SESSION_TOKEN` を使う、シークレット管理されたトークンのみのデプロイ（Nix/agenix、ヘッドレスなリモート Desktop 接続）向けです。
- **[ユーザー名とパスワード](#username-password)（非推奨）**：1つの認証情報を共有する方式で、外部の ID プロバイダーも MFA もありません。OAuth/OIDC が使えない隔離された LAN やオフラインの LAN での最後の手段としてだけ使い、**インターネットに公開するホストでは決して使わないでください**。

:::tip セルフホストせずにすぐ使える環境がほしい場合
トンネル、TLS リバースプロキシ、OAuth の登録を設定したり、ホストになるマシンを裏で動かし続けたりしたくない場合は、Nous Portal の **[Hermes Cloud](https://portal.nousresearch.com/cloud)** を使うと、管理された Hermes のインスタンスが最初からすぐ使える状態で手に入ります。ネットワークの設定なしで、**Hermes Desktop** アプリ、**Hermes Mobile** アプリ、ブラウザーから接続できます。
:::

## クイックスタート {#quickstarts}

:::danger SSL/TLS なしで Hermes を直接ポート転送して Web に公開しない
**SSL/TLS を終端するリバースプロキシやトンネルを前段に置かずに、ルーターやファイアウォールでポート `9120` を公開インターネットへ直接ポート転送しては絶対にいけません**。gateway の Webapp は素の HTTP（`127.0.0.1:9120`）で待ち受けています。素の HTTP をインターネットにさらすと、セッショントークン、サインインの通信、エージェントを完全に操作できる権限が通信経路上に漏れます。必ず **[Tailscale Serve](#example-tailscale-serve)** か **[Cloudflare Tunnel](#example-cloudflare-tunnel)**（推奨）を使うか、リバースプロキシ（Caddy、nginx、Traefik）で HTTPS を終端し、**Nous Portal OAuth** と組み合わせてください。
:::

### Tailscale Serve または Cloudflare Tunnel と Nous Portal OAuth の組み合わせ（推奨） {#tailscale-serve-or-cloudflare-tunnel-with-nous-portal-oauth-recommended}

**Tailscale Serve**（tailnet 内だけの非公開 HTTPS）と **Cloudflare Tunnel**（自分のドメインへの外向きのトンネルで、ルーターのポートを開ける必要がありません）は、gateway の Webapp にリモートから接続するいちばん安全な方法です。どちらも `webapp.host` をループバックの `127.0.0.1:9120` に置いたまま、HTTPS で使えるブラウザーの機能（Agent Screen、マイク、クリップボード、通知）をすべて保ち、ブラウザー、**Hermes Desktop** アプリ、**[Hermes Mobile](/hermes/docs/user-guide/mobile/)** アプリで使えます（TLS を設定した Caddy、nginx、Traefik でも同じように動きます）。

```bash
hermes auth add nous            # sign in to Nous Portal (recommended auth)
hermes webapp register --public-url https://hermes.example.com
hermes webapp --host 127.0.0.1 --port 9120 --no-open   # keep loopback when the tunnel/proxy runs on this machine
hermes gateway restart --detach # reload public_url & OAuth registration if 9120 was already running
hermes webapp --status          # confirm: Serving at ...
```

トンネルやリバースプロキシが（ループバックではなく）**別のコンテナーやホスト**から接続してくる場合は、`--host 0.0.0.0`（または LAN の IP）で待ち受け、プロキシの IP または専用のプロキシ用サブネットを `~/.hermes/config.yaml` に記載してください。こうすると `X-Forwarded-Proto: https` と `X-Forwarded-For` が信頼されるようになります。

```yaml
dashboard:
  trusted_proxies:
    - "172.20.0.5"        # exact proxy IP, or a bounded CIDR such as "172.20.0.0/24"
```

手順を追った設定方法は、[例: Tailscale Serve](#example-tailscale-serve)、[例: Cloudflare Tunnel](#example-cloudflare-tunnel)、[公開 URL と信頼するプロキシ](#public-url-and-trusted-proxies)、[Docker → トンネルやリバースプロキシの背後で使う](/hermes/docs/user-guide/docker/#webapp-behind-a-proxy) を参照してください。

### セルフホスト OIDC（Keycloak、Authentik、Okta など） {#self-hosted-oidc-keycloak-authentik-okta-etc}

1. ID プロバイダーで、リダイレクト URI を `https://hermes.example.com/auth/callback`（ローカルでのテストなら `http://localhost:9120/auth/callback`）にした**パブリックな PKCE（S256）**の OIDC クライアントを登録します。
2. `~/.hermes/config.yaml` で issuer、クライアント ID、Webapp の公開 URL を設定します（TLS プロキシやトンネルが同じマシンで動いている場合は、`host: 127.0.0.1` のままにします）。

```yaml
webapp:
  enabled: true
  host: 127.0.0.1
  port: 9120
  public_url: "https://hermes.example.com"

dashboard:
  oauth:
    provider: self-hosted
    self_hosted:
      issuer: "https://auth.example.com/application/o/hermes/"
      client_id: "hermes-webapp"
```

3. gateway を再起動して Webapp を起動します。

```bash
hermes webapp --host 127.0.0.1 --port 9120 --no-open
```

一連の手順は、下の [Keycloak を使った実例](#worked-example-keycloak) で紹介しています。

### Nous Portal を使った LAN への直接公開（`0.0.0.0`、ローカルネットワーク限定） {#direct-lan-0000-with-nous-portal-local-network-only}

自宅やオフィスのプライベートな LAN で、[Tailscale Serve](#example-tailscale-serve)、[Cloudflare Tunnel](#example-cloudflare-tunnel)、TLS リバースプロキシのどれも動かせない場合にだけ使ってください。**`9120` を公開インターネットへポート転送しては絶対にいけません**。

```bash
hermes auth add nous            # if not already logged into Nous Portal
hermes webapp register --lan
hermes webapp --host 0.0.0.0
```

対象を指定するフラグなしで `hermes webapp register` を実行すると、コールバック URL も自動で判定されます。`webapp.public_url` があればそれを、なければ特定の `webapp.host` を、それもなければこのマシンの LAN IPv4 アドレスと `webapp.port`（既定は `9120`）を使います。

サインインは 1 つのアドレスに対して登録されます。あとからルーターがこのマシンに別のアドレスを割り当てると、ほかの機器からサインインしたときに Nous Portal が `redirect_uri_mismatch` を返します。その場合は、`hermes webapp`、`hermes webapp --status`、gateway のログ、Desktop の **Web Access** ペインに古いアドレスが示されるので、`hermes webapp register --lan` をもう一度実行して（またはペインで **Stop**、続けて **Start** を選んで）新しいアドレスを登録してください。ルーターで DHCP の予約を設定しておくと、アドレスは変わらなくなります。コンテナーの中では、ほかの機器が使うアドレスが Hermes から見えないため、この警告は出ません。

:::caution 別ホストへの素の HTTP 接続で使えなくなるもの
ブラウザーは、`localhost` / `127.0.0.1` 以外の素の `http://` オリジンでは、セキュアコンテキスト専用の API を無効にします。そのため `http://<lan-ip>:9120` 経由では、Agent Screen ビューアー、マイク（音声入力、ライブ音声、リモートのウェイクワード）、クリップボードの読み取り（ターミナルの右クリックメニューの **Paste**、画像の貼り付け。ターミナルでの **Ctrl+Shift+V** は引き続き使えます）、システム通知が動作しません。すべての機能を使えるようにし、通信中のデータも守るには、[Tailscale Serve](#example-tailscale-serve)、[Cloudflare Tunnel](#example-cloudflare-tunnel)、TLS リバースプロキシ（`webapp.public_url`）のいずれかで Webapp を HTTPS 配信するか、SSH トンネル経由で `127.0.0.1` に接続してください。
:::

## Hermes 1 つにつき持ち主は 1 人 {#one-owner-per-hermes}

Hermes は持ち主が 1 人だけの個人用エージェントです。サインインで決まるのは、ブラウザーやリモートアプリが Webapp を開けるかどうかだけで、2 つ目の ID が作られることはありません。**サインインした人は全員、あなたとして振る舞います**。同じチャットを見て再開でき、同じメモリを共有し、同じツールで同じエージェントを操作し、このマシン上の同じターミナルを使います。ターミナルは gateway を実行している OS ユーザーの権限で動きます（そのため、ほかのマシンから接続できる gateway を `root` で動かしては絶対にいけません）。1 つのプロファイルの中にユーザーごとのチャット一覧、メモリ、権限はなく、今後追加される予定もありません。

複数の人に Hermes を使ってもらうには、1 人ずつ次のどちらかを用意します。

- **[エージェント](/hermes/docs/user-guide/profiles/)**：1 台のホストを、互いに信頼している人同士で使う場合です。`hermes profile create <name>` を実行すると、その人専用の設定、チャット、メモリ、スキルが用意されます。既定の gateway に相乗りしているエージェントは、その gateway の Webapp とサインインを共有し、サインインした人なら誰でもエージェントを切り替えられます。エージェントに専用の Webapp ポートとサインインを持たせるには、`gateway.standalone: true` を指定して専用の gateway で動かし、そのエージェント自身の `webapp:` とサインインを設定します。それでもエージェントは分かれているだけで、サンドボックスではありません。同じ OS ユーザーで動くエージェント同士は、ターミナルやファイルツールを通じて互いのファイルを読めます。
- **インスタンス**：互いのデータに触れられては困る場合です。別の OS ユーザー、コンテナー、VM、マシンで、それぞれ専用のサインインを持つ Hermes を動かします。[SECURITY.md](https://github.com/NousResearch/hermes-agent/blob/main/SECURITY.md) の §2.2 が、人ごとのデータを分けておくための境界として挙げているのがこれです。

複数のアカウントを受け入れられるサインインプロバイダーは次のとおりです。

| プロバイダー | 受け入れるアカウント |
|----------|--------------------|
| ユーザー名/パスワード（`basic`） | 1 つ：設定したユーザー名 |
| Nous Portal（`nous`） | 1 つ：この Webapp を登録した Nous アカウント |
| デプロイ用セッショントークン（`session-token`） | 発行済みのトークン 1 つ |
| セルフホスト OIDC（`self-hosted`） | **IdP がアプリへのアクセスを許可しているすべてのアカウント**。Hermes にはその数がわかりません |
| サードパーティのプロバイダープラグイン | 不明（プラグインが `single_account = True` を設定している場合を除く） |

複数のアカウントを受け入れうるプロバイダーでサインインゲートが有効になると、gateway は起動時に一度だけ警告をログに出します。同じ警告は `hermes doctor` の **Dashboard Sign-in** の項目と、Webapp を配信している間の Desktop の **Web Access** ペインにも表示されます。IdP のアプリを 1 アカウントに限定していても、Hermes からはその設定が見えないため、警告は消えません。IdP でアプリを自分だけに制限するか、1 人ずつ専用のプロファイルかインスタンスを用意してください。

## サインインゲートが有効になる条件 {#when-the-sign-in-gate-engages}

| 設定 | サインインゲート | 開き方 |
|---------------|--------------|-----------------|
| `webapp.host: 127.0.0.1` / `::1` / `localhost` で、`webapp.public_url` なし | **OFF** | `hermes webapp` が一度だけ使える専用リンクを開きます |
| `webapp.host: 0.0.0.0`、`::`、または LAN/Tailscale の IP | **ON** | Webapp の URL を開き、設定済みのプロバイダーでサインインします |
| `webapp.public_url` にループバック以外のオリジンを設定（`webapp.host: 127.0.0.1` の場合でも） | **ON** | プロキシ/トンネル経由で `webapp.public_url` を開き、サインインします |

**`--insecure` のような、認証なしで公開バインドするモードはありません**。ループバック以外へのバインドや、ループバック以外の `webapp.public_url` には、必ず 1 つ以上のサインインプロバイダーの設定が必要です。別のマシンから認証なしで使いたい場合は、`webapp.host: 127.0.0.1` のまま `webapp.public_url` を設定せず、SSH トンネル経由で接続してください。

### フェイルクローズの動作 {#fail-closed-semantics}

サインインゲートが有効になる状況なのに `DashboardAuthProvider` が **1 つも**設定されていない場合、Hermes は**フェイルクローズ**します。つまり、認証なしのリモート Webapp を配信することは決してありません。

- gateway の Webapp リスナーが起動を拒否されても、gateway 自体は動き続け、ループバック上でローカルのネイティブクライアント（CLI、TUI、ローカルの Desktop）に応答します。Webapp は止まったままです。`hermes webapp --status` を実行すると正確な理由がわかるので、それを直してから gateway を再起動してください（`hermes gateway restart`）。
- gateway は、**gateway 自身の**環境変数、`~/.hermes/.env`、`~/.hermes/config.yaml`、`<gateway_home>/webapp/sign-in-registration.json` からサインインプロバイダーの設定を読み込みます。別のプロセスにだけ渡した認証情報は gateway に届きません。
- サインインの拒否によってゲート付きのリスナーがまったく起動できなかった場合、Hermes は正確な理由を stderr に出力し、次の終了コードで終了します。
  - **`78` (`EX_CONFIG`)**：設定が原因で拒否された場合（プロバイダー設定の不足）。生成された systemd ユニット（`RestartPreventExitStatus=78`）と launchd サービスは、設定を直して `hermes gateway start` を実行するまで再起動を繰り返しません。
  - **`1`**：再起動すればプロバイダーが登録される可能性がある場合（プロバイダーを登録しうる同梱外のプラグインの読み込みに失敗した、またはプラグインの読み込みが終わっていなかった）。生成されたユニットは自動で再試行します。

## Nous Research {#nous-research}

同梱の `plugins/dashboard_auth/nous` プラグインは**常にインストールされて**おり、自動で読み込まれます。サインインのたびに Nous Portal で検証され、あなたの Nous アカウントに紐づくため、**Webapp を公開インターネットやトンネル越しに公開するなら Nous プロバイダーがおすすめです。**

### Webapp を登録する（`hermes webapp register`） {#registering-the-webapp-hermes-webapp-register}

gateway が動いているホストで `hermes webapp register` を実行します（先に `hermes auth add nous` か `hermes setup --portal` で Nous Portal にログインしておいてください）。このコマンドは Nous Portal 上に Webapp 専用の OAuth クライアントを作成または更新し、登録内容を `<gateway_home>/webapp/sign-in-registration.json` に保存します。`.env` の `HERMES_DASHBOARD_OAUTH_CLIENT_ID` には一切触れません。

| フラグ | 説明 |
|------|-------------|
| `--lan` | LAN / Tailscale からのアクセス用に登録します（`http://<ip>:<port>/auth/callback`）。`webapp.enabled: true` と `webapp.host: 0.0.0.0` を設定し（すでに特定の IP が設定されていればそれを維持）、`webapp.public_url` を消去します。 |
| `--public-url URL` | リバースプロキシやトンネル用に `<public_url>/auth/callback` を登録します。`webapp.enabled: true` と `webapp.public_url` を設定します。 |
| `--redirect-uri URI` | `http(s)://.../auth/callback` 形式のコールバック URL を明示して登録します。ループバック以外の `https://` コールバックの場合は `webapp.public_url` も設定します。 |
| `--name NAME` | Nous Portal に表示する、わかりやすいラベル（任意）。 |
| `--portal-url URL` | Nous Portal のベース URL を上書きします（任意）。 |
| *（対象フラグなし）* | `webapp.public_url` から、なければ特定の `webapp.host` から、それもなければこのマシンの LAN IPv4 アドレス + `webapp.port` からコールバックを自動判定します。 |

例：

```bash
# Register behind an HTTPS tunnel or reverse proxy (Tailscale Serve, Cloudflare Tunnel, Caddy, nginx)
hermes auth add nous
hermes webapp register --public-url https://hermes.example.com
hermes webapp --host 127.0.0.1 --port 9120 --no-open   # keeps loopback when proxy/tunnel runs on this host
hermes gateway restart --detach                        # reload public_url & OAuth registration if 9120 was already running

# Register for direct LAN access (plain HTTP)
hermes webapp register --lan
hermes webapp --host 0.0.0.0

# Auto-detect from existing webapp.public_url / webapp.host / LAN IP
hermes webapp register
```

ネイティブ版 Hermes Desktop の **Settings → Machines → Web access** も同じ `<gateway_home>/webapp/sign-in-registration.json` ファイルに書き込むため、CLI で作った登録と Desktop で作った登録は同期されたままになります。

### Nous Portal で登録を管理する {#managing-registrations-in-nous-portal}

Nous Portal の [`/local-dashboards`](https://portal.nousresearch.com/local-dashboards) を開くと、登録済みの Webapp OAuth クライアントをブラウザーから確認、名前変更、取り消しできます。ホスト型やコンテナーでのデプロイ用に、ここでクライアント ID（`agent:{instance_id}`）を手動で作ることもできます。

### 設定と環境変数（ホスト型 / コンテナーでのデプロイ） {#config-and-environment-surface-hosted--container-deploys}

ホスト型、コンテナー、Fly、Docker、Nix でのプロビジョニングのように、`hermes webapp register` を実行する代わりに認証情報を宣言的に注入する場合、`nous` プラグインは `config.yaml` の `dashboard.oauth` と環境変数 `HERMES_DASHBOARD_OAUTH_CLIENT_ID` も読み込みます（空でなければ環境変数が優先され、空の値は未設定として扱われます）。

```yaml
dashboard:
  oauth:
    client_id: "agent:01HXYZ..."         # optional when registered via `hermes webapp register`
    portal_url: ""                       # blank -> default production Portal
    token_leeway: 60                     # optional; seconds of JWT clock-skew tolerance
```

| 環境変数 | 上書きする設定 | 形式 |
|---------|-----------|--------|
| `HERMES_DASHBOARD_OAUTH_CLIENT_ID` | `dashboard.oauth.client_id` | `agent:{instance_id}` |
| `HERMES_DASHBOARD_PORTAL_URL` | `dashboard.oauth.portal_url` | Portal のベース URL（任意。既定は本番の Portal） |

`dashboard.oauth.token_leeway`（`config.yaml` のみ）は、JWT の検証時に Portal アクセストークンの `exp`/`nbf`/`iat` クレームに適用する、時刻ずれの許容秒数を設定します（既定は RFC 7519 §4.1.4–4.1.6 に沿った `60`。`0` にすると厳密に検証します。不正な値はフェイルクローズで `0` として扱われます）。

## ユーザー名とパスワード {#username-password}

:::warning 非推奨：Nous Portal OAuth か OIDC を優先してください
**ユーザー名とパスワードによる basic 認証は推奨しません**。1つの認証情報を共有して守るだけで、外部の ID プロバイダーも MFA もないためです。Tailscale Serve や Cloudflare Tunnel で使う場合も含めて、**[Nous Research (OAuth)](#nous-research)**（推奨）か **[セルフホスト OIDC](#self-hosted-oidc)** を優先してください。`basic` は、OAuth/OIDC が使えない隔離された LAN やオフラインの LAN での最後の手段としてだけ使い、**パスワードだけで守られた Webapp を公開インターネットに直接さらしては絶対にいけません**。
:::

隔離された自宅ラボやオフラインのネットワークから外部の ID プロバイダーに接続できない場合のために、同梱の `plugins/dashboard_auth/basic` プラグインが、**ユーザー名とパスワード**で認証する `basic` という名前の `DashboardAuthProvider` を登録します。

セッションは、サーバー自身が発行する HMAC 署名付きのトークンです（データベースも外部 IdP も使いません）。パスワードのハッシュ化には標準ライブラリの `scrypt` を使います。署名鍵は設定したユーザー名とパスワードに結びついているため、どちらかを変えると既存のセッションはすべて即座に終了します。ログアウトすると、Hermes ホームの `dashboard_auth/basic-revoked-sessions.json` を通じて、そのセッション（と更新されたセッション）が無効になります。

### パスワードを設定する（`hermes webapp password`） {#setting-the-password-hermes-webapp-password}

```bash
# Interactive prompt (asks twice, never echoes the password)
hermes webapp password --username admin

# Non-interactive (scripts, containers, secret mounts)
hermes webapp password --username admin --password-stdin < /run/secrets/webapp_password
```

`hermes webapp password` は、`config.yaml` の `dashboard.basic_auth` に `username`、scrypt の `password_hash`（平文は保存しません）、署名用の `secret`（まだなければ）を書き込みます。`plugins.disabled` に同梱の `basic` プラグインが入っていれば、再び有効にします。その後 gateway を再起動してください（`hermes gateway restart`）。gateway は起動時に認証情報を読み込み、新しいパスワードで起動すると、それまでのサインインはすべて無効になります。

- `--username USERNAME`：サインインに使うユーザー名です（既定は設定済みのユーザー名、なければ `admin`）。空白は使えません。
- `--password-stdin`：stdin の 1 行目からパスワードを読み込みます（ターミナルではなくパイプかファイルである必要があります。UTF-8、最大 1024 バイト、空は不可）。
- `-p <profile>` を付けると、スタンドアロンのエージェント専用の gateway を設定できます。既定の gateway に相乗りしているエージェントは、既定のホームのサインインを使います（`hermes -p default webapp password`）。

終了コードと `.env` による上書きの挙動については、[CLI コマンド一覧 → `hermes webapp password`](/hermes/docs/reference/cli-commands/#hermes-webapp-password) を参照してください。

### 設定と環境変数による上書き {#configuration-and-environment-overrides}

他のプロバイダーと同じく、`basic` は `config.yaml`（正規の設定）を読み込み、空でない環境変数があればそちらを優先します。有効になるのは、`username` に加えて、`password_hash`（推奨）か `password` のどちらかが設定されている場合だけです。

```yaml
dashboard:
  basic_auth:
    username: admin
    # Preferred — no plaintext at rest. Prefer `hermes webapp password`, or compute with:
    #   python -c "from plugins.dashboard_auth.basic import hash_password; print(hash_password('PW'))"
    password_hash: "scrypt$16384$8$1$...$..."
    # Or plaintext (hashed in-memory at load; less safe at rest):
    # password: "s3cret"
    secret: "<32+ random bytes, base64 or hex>"  # token-signing key
    session_ttl_seconds: 43200                    # optional; access-token lifetime (default 12h)
```

| 環境変数 | 上書きする設定 | 備考 |
|---------|-----------|-------|
| `HERMES_DASHBOARD_BASIC_AUTH_USERNAME` | `dashboard.basic_auth.username` | 有効にするには必須 |
| `HERMES_DASHBOARD_BASIC_AUTH_PASSWORD_HASH` | `dashboard.basic_auth.password_hash` | 推奨（平文を保存しない） |
| `HERMES_DASHBOARD_BASIC_AUTH_PASSWORD` | `dashboard.basic_auth.password` | 平文。環境変数でのローテーション用に、**config の `password_hash` より優先されます** |
| `HERMES_DASHBOARD_BASIC_AUTH_SECRET` | `dashboard.basic_auth.secret` | トークンの署名鍵（32 バイト以上のランダム値） |
| `HERMES_DASHBOARD_BASIC_AUTH_TTL_SECONDS` | `dashboard.basic_auth.session_ttl_seconds` | アクセストークンの有効期間（秒） |

:::note サインインは再起動しても維持される
`secret` が空の場合、Hermes は署名鍵を一度だけ生成し、Hermes ホームの `webapp/basic-auth-key` に保存します。そのため、再起動しても誰もサインアウトされません。全員をサインアウトさせるには、このファイルを削除して再起動するか、パスワードを変更してください。Docker では、鍵は `/opt/data` ボリュームに置かれます。`HERMES_DASHBOARD_BASIC_AUTH_SECRET` を自分で設定するのは、複数の端末で 1 つの鍵を共有する必要がある場合だけです。その際は本物のランダム値（例：`openssl rand -base64 32`）を設定し、展開されていないシェルの文字列をそのまま入れてはいけません。
:::

`/auth/password-login` エンドポイントにはクライアント IP ごとのレート制限があります（既定は 1 分あたり 10 回で、超えると HTTP `429`）。また、存在しないユーザーにもパスワード違いにも同じ汎用の `401 Invalid credentials` を返すため、ユーザー名を探り当てられることはありません。

### 独自のパスワードプロバイダーを書く {#writing-your-own-password-provider}

どのプラグインでも、独自のパスワードプロバイダー（LDAP bind、認証情報データベースなど）を登録できます。`DashboardAuthProvider` のサブクラスで `supports_password = True` を設定し、`complete_password_login(*, username, password) -> Session` を実装してください（拒否するときは `InvalidCredentialsError`、裏側のストアに接続できないときは `ProviderError` を送出します）。OAuth 用の `start_login` / `complete_login` メソッドは `NotImplementedError` を送出してかまいません。ログインフォーム、cookie、更新、監査ログはフレームワークが処理します。

## デプロイ用セッショントークン {#deployment-session-token}

同梱の `plugins/dashboard_auth/session_token` プラグインを使うと、シークレット管理されたトークンのみのデプロイ（`HERMES_DASHBOARD_SESSION_TOKEN=file:<path>` をプロビジョニングする Nix/agenix や、**Session token** 認証で設定した Hermes Desktop のリモート接続など）で、`HERMES_DASHBOARD_SESSION_TOKEN` をゲートモードの正式な認証情報として扱えます。

`HERMES_DASHBOARD_SESSION_TOKEN` がプロビジョニングされると、このプロバイダーが自動で登録され、提示された認証情報を定数時間で比較します。対象は REST（`X-Hermes-Session-Token` または `Authorization: Bearer`。両方送られた場合は Bearer が優先されます。`X-Hermes-Session-Token` を受け付けるのはこのプロバイダーだけです）と WebSocket（`/api/ws?token=`）の両方です。**ブラウザーでのログインフローはありません**。`/login` にはサインインボタンの代わりにトークンの渡し方を説明する案内が表示され、このプロバイダーは自動 SSO リダイレクトの対象からも外れます。

:::warning トークンはパスワードと同じように扱う
プロビジョニングしたトークンは、それを持っている人に完全なアクセス権を与えます。トークンはシークレットマネージャーから供給し（Nix ストアのパスは使わないでください）、シークレットを再デプロイしてローテーションしてください。トークンの裏にユーザーごとの ID はありません。ブラウザーからのアクセスや、インターネットに公開するホストでは、[Nous Research](#nous-research) か [セルフホスト OIDC](#self-hosted-oidc) を使うほうが適しています。
:::

環境変数は内部用途だけに残しつつ、セッショントークンプロバイダーを無効にするには、次のように設定します（OAuth や basic 認証でゲートを認証する場合など）。

```yaml
dashboard:
  session_token_auth:
    enabled: false
```

トークンでゲートされた Webapp を確認するには：

```bash
curl -s http://<host>:9120/api/status | jq '.auth_required, .auth_providers'
# true
# ["session-token"]

curl -s -o /dev/null -w '%{http_code}\n' \
  -H "Authorization: Bearer $TOKEN" http://<host>:9120/api/auth/me
# 200
```

## セルフホスト OIDC {#self-hosted-oidc}

同梱の `plugins/dashboard_auth/self_hosted` プラグインは、仕様に準拠した任意の OpenID Connect ID プロバイダーで Webapp を認証します。IdP ごとのコードは不要で、Nous Portal も関わりません。

> **Authentik · Keycloak · Zitadel · Authelia · Auth0 · Okta · Google · …**

Nous プロバイダーと同じく自動で読み込まれ、設定が済んだときにだけ自身を登録します。

### 設定 {#configuration}

**issuer** と **client_id** を設定します。プラグインは `{issuer}/.well-known/openid-configuration` から `authorization_endpoint`、`token_endpoint`、`jwks_uri` を自動で検出します。**パブリックな PKCE クライアント**（シークレットなし）と**コンフィデンシャルクライアント**（PKCE に加えて `client_secret` を使う）の両方に対応しています。

**`config.yaml`**（正規の設定）：

```yaml
dashboard:
  oauth:
    provider: self-hosted
    self_hosted:
      issuer: "https://auth.example.com/application/o/hermes/"   # required
      client_id: "hermes-webapp"                                 # required
      scopes: "openid profile email"                             # optional (default)
      # client_secret: ""                                        # optional; prefer HERMES_DASHBOARD_OIDC_CLIENT_SECRET in .env
      id_token_leeway: 60                                        # optional; seconds of clock-skew tolerance
```

**環境変数による上書き**（空でない環境変数が `config.yaml` より優先されます）：

| 環境変数 | 上書きする設定 | 備考 |
|---------|-----------|-------|
| `HERMES_DASHBOARD_OIDC_ISSUER` | `dashboard.oauth.self_hosted.issuer` | OIDC の issuer URL（必須） |
| `HERMES_DASHBOARD_OIDC_CLIENT_ID` | `dashboard.oauth.self_hosted.client_id` | OIDC のクライアント ID（必須） |
| `HERMES_DASHBOARD_OIDC_CLIENT_SECRET` | `dashboard.oauth.self_hosted.client_secret` | コンフィデンシャルクライアント用のシークレット（任意。常に PKCE に重ねて使われます。`config.yaml` ではなく `.env` やシークレットストアに置いてください） |
| `HERMES_DASHBOARD_OIDC_SCOPES` | `dashboard.oauth.self_hosted.scopes` | 既定値：`openid profile email` |

IdP で Authorization Code + PKCE（`S256`）のクライアントを登録し、許可するリダイレクト URI に `<webapp.public_url>/auth/callback`（または `http://<host>:<port>/auth/callback`）を追加します。パブリッククライアントなら `client_secret` は空のままにします。設定した場合、Hermes はトークンエンドポイントでの認証に、IdP が `client_secret_post` だけを提示していればそれを、そうでなければ HTTP Basic（RFC 6749 §2.3.1）を使い、その際も PKCE を送信します。

### クレームの検証 {#claims-verification}

IdP が受け入れたアカウントは、どれもマシンの持ち主として振る舞います（[Hermes 1 つにつき持ち主は 1 人](#one-owner-per-hermes)）。IdP 側でアプリケーションを自分のアカウントだけに制限してください（Okta のアプリ割り当て、Microsoft Entra の「Assignment required」、Google Workspace の単一ユーザーへの割り当てなど）。Hermes は IdP の割り当てルールを確認できないため、`self-hosted` が設定されていると、起動時と `hermes doctor` で必ず警告を出します。

プラグインは OIDC の **ID トークン**（`RS256` / `ES256`）を、検出した `jwks_uri` で検証し、`iss` と `aud` を設定済みの `issuer` と `client_id` に固定します。時刻のクレーム（`exp`/`nbf`/`iat`）には `id_token_leeway` 秒の時刻ずれを許容します（既定は `60`。`0` で厳密に検証します。不正な値はフェイルクローズで `0` として扱われます）。クレームは次のようにセッションに対応付けられます。

| セッションのフィールド | OIDC のクレーム |
|---------------|---------------|
| `user_id` | `sub`（必須） |
| `email` | `email` |
| `display_name` | `name` → `preferred_username` → `nickname` → `email` |
| `org_id` | `org_id` / `organization`、なければ `groups` を連結したもの |

アクセストークンは、中身を解釈しない不透明な値として扱います。エンドポイントの URL は HTTPS でなければなりません（ローカル開発用の IdP に限り、ループバックの `http://` も使えます）。また、ディスカバリードキュメントの `issuer` は設定した issuer と一致している必要があります（末尾のスラッシュの違いは許容されます）。IdP がリフレッシュトークンを発行する場合は `refresh_token` で裏側で再認証し、ログアウト時には、提示されていれば RFC 7009 の `revocation_endpoint` を呼び出します。

### 実例：Keycloak {#worked-example-keycloak}

[Keycloak](https://www.keycloak.org/) は標準の OIDC ディスカバリーを備えた開発用コンテナー 1 つで動くので、ポート `9120` の `hermes webapp` と組み合わせて、エンドツーエンドの動作をすぐに試せます。

**1. 設定済みの realm を用意して Keycloak を起動します。** 次の内容を `realm-hermes.json` として保存します。

```json
{
  "realm": "hermes",
  "enabled": true,
  "clients": [
    {
      "clientId": "hermes-webapp",
      "name": "Hermes Agent Webapp",
      "enabled": true,
      "publicClient": true,
      "standardFlowEnabled": true,
      "protocol": "openid-connect",
      "redirectUris": ["http://localhost:9120/auth/callback"],
      "webOrigins": ["http://localhost:9120"],
      "attributes": { "pkce.code.challenge.method": "S256" }
    }
  ],
  "users": [
    {
      "username": "testuser",
      "enabled": true,
      "emailVerified": true,
      "email": "testuser@example.com",
      "firstName": "Test",
      "lastName": "User",
      "credentials": [
        { "type": "password", "value": "testpassword", "temporary": false }
      ]
    }
  ]
}
```

その realm をインポートして Keycloak 26 以降を起動します。

```bash
docker run --rm -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  -v "$PWD/realm-hermes.json:/opt/keycloak/data/import/realm-hermes.json:ro" \
  quay.io/keycloak/keycloak:26.0 \
  start-dev --import-realm
```

これで `http://localhost:8080/realms/hermes/.well-known/openid-configuration` でディスカバリーが使えるようになります。

**2. Webapp を設定して gateway を起動します。** ローカルでのテスト用に、ループバックの `http://` の issuer は許可されています（ループバック以外の issuer には HTTPS が必要です）。

```bash
hermes config set webapp.public_url http://localhost:9120
hermes config set dashboard.oauth.provider self-hosted
hermes config set dashboard.oauth.self_hosted.issuer http://localhost:8080/realms/hermes
hermes config set dashboard.oauth.self_hosted.client_id hermes-webapp
hermes webapp --host 0.0.0.0 --port 9120 --no-open
```

`webapp.public_url` によって Webapp のコールバック URL が `http://localhost:9120/auth/callback` になり、上の Keycloak クライアントの設定と一致します。`--host 0.0.0.0` を付けると、サインインゲートが有効な状態で gateway が再起動します。

**3. サインインします。** `http://localhost:9120/` を開いて **Sign in with Self-Hosted OIDC** をクリックし、Keycloak で `testuser` / `testpassword` として認証すると、認証済みの Webapp に戻ります。`GET /api/auth/me` は検証済みのセッション（`provider: self-hosted`、`email: testuser@example.com`）を返します。

> Webapp を別のオリジン（例：`https://hermes.example.com`）で公開する場合は、`webapp.public_url` を更新し、Keycloak の **Valid redirect URIs** に `https://hermes.example.com/auth/callback` を追加してください。

## 公開 URL と信頼するプロキシ {#public-url-and-trusted-proxies}

:::important `webapp.public_url` を使ってください（`HERMES_DASHBOARD_PUBLIC_URL` ではありません）
gateway の Webapp が読み込むのは、`config.yaml` の **`webapp.public_url`** です。`dashboard.public_url` や `HERMES_DASHBOARD_PUBLIC_URL` は**一切**読み込みません。これらの古い設定は、非推奨になったスタンドアロンの `hermes dashboard` / `hermes serve` プロセスにしか適用されません。リバースプロキシやトンネルの背後に移す場合は、`webapp.public_url` を設定してください（`hermes webapp register --public-url https://...` を実行すれば自動で設定されます）。
:::

単独の `hermes dashboard` で、プロキシが `Host` を書き換える場合は、プロキシで
`X-Forwarded-Host`（TLS を終端するなら `X-Forwarded-Proto` も）を設定するか、
[ブラウザーからの書き込みとサインアウト](/hermes/docs/user-guide/features/web-dashboard/#cookie-writes-behind-a-reverse-proxy)のために `dashboard.public_url` を設定する必要があります。

`webapp.public_url` を設定すると、次のように動作します。

- **コールバック URL：** OAuth のリダイレクトには `<webapp.public_url>/auth/callback` がそのまま使われます（`X-Forwarded-Prefix` は無視されるため、`webapp.public_url` に含めたパスのプレフィックスが二重になることはありません）。
- **Host / Origin のガード：** `webapp.public_url` のホスト名（既定以外ならポートも）が完全一致で、HTTP の `Host` と WebSocket の `Origin` の許可リストに追加されます。ワイルドカードやサフィックス一致は受け付けないため、DNS リバインディング対策は保たれます。
- **ループバック以外の公開ホストでは常に認証ゲートが有効：** （同じマシン上のリバースプロキシのために）`webapp.host` を `127.0.0.1` のままにしていても、ループバック以外の `webapp.public_url` を設定するとサインインゲートが有効になり、認証プロバイダーが設定されていなければ起動を拒否します。
- **正規ホストへのリダイレクト：** ユーザーが別名のホスト名で `/auth/login` や `/auth/native/authorize` を始めた場合、Hermes は `webapp.public_url` のホスト上の同じサインインパスにリダイレクトし、cookie がコールバック先のホストに保存されるようにします。
- **検証：** `webapp.public_url` は、認証情報、クエリ文字列、フラグメントを含まない、有効な `http://` または `https://` の URL でなければなりません。不正な値の場合、Webapp のリスナーは起動しません。

### `dashboard.trusted_proxies` {#dashboardtrusted_proxies}

Webapp のリスナーは `config.yaml` の `dashboard.trusted_proxies` を読み込みます。

```yaml
webapp:
  enabled: true
  host: 0.0.0.0
  port: 9120
  public_url: "https://hermes.example.com"

dashboard:
  trusted_proxies:
    - "172.20.0.5"        # exact proxy IP
    # Or a bounded CIDR for a dedicated proxy-only network:
    # - "172.20.0.0/24"
```

- **ループバックのプロキシは自動で信頼されます。** nginx、Caddy、Tailscale Serve が同じマシンで動いていて `http://127.0.0.1:9120` にプロキシしているなら、`trusted_proxies` に `127.0.0.1` を書く必要はありません。
- **別のコンテナーやホストにあるプロキシ**は、正確な IP か、専用プロキシネットワーク用に範囲を絞った CIDR で明示的に記載する必要があります。Hermes は `*`、`0.0.0.0/0`、`::/0` を拒否します。
- `X-Forwarded-Proto`（セッション cookie と PKCE cookie の `Secure` フラグを決める）と `X-Forwarded-For`（パスワードログインのレート制限、ネイティブサインインの上限、認証監査ログの IP に使われる）を渡せるのは、信頼されたピアだけです。信頼するプロキシとして登録しないと、そのプロキシの背後にあるクライアントはすべてプロキシと同じレート制限枠を共有し、監査ログにはプロキシの IP が記録されます。

### `dashboard.hsts` {#dashboardhsts}

HSTS（`Strict-Transport-Security`）は、あるホスト名に対して HTTPS だけを使うようブラウザーに伝える仕組みです。Hermes は、有効にしない限りこのヘッダーを送りません。

```yaml
dashboard:
  hsts: true
```

有効にすると、Webapp のリスナーと `hermes dashboard` は、HTTPS で届いたリクエストに返すページと API の応答に `Strict-Transport-Security: max-age=86400`（1 日）を付けます。HTTPS で届いたかどうかは、サインインゲートが有効な状態で、ループバックまたは `trusted_proxies` の TLS 終端が `X-Forwarded-Proto` で伝える内容から判断します。素の HTTP の応答にこのヘッダーが付くことはありません。設定を変えたら、gateway またはダッシュボードを再起動してください。

- **対象はポートではなくホスト名です。** ヘッダーを受け取ったブラウザーは、1 日が過ぎるまで、そのホスト名への素の `http://` 接続をどのポートでも拒否します。`http://<same name>:3000` のように同じ名前で使っている別のサービスも、そのブラウザーでは開けなくなります。そのホスト名で動くものすべてを HTTPS で配信している場合にだけ有効にしてください。
- **無効にしても、ブラウザー側の記録は消えません。** ブラウザーは期限が切れるまでこのルールを保持します。期限は、最後のアクセスから最長で 1 日です。
- **TLS の終端側がすでに送っている場合があります。** nginx、Caddy、Cloudflare にはそれぞれ独自の HSTS 設定があり、そちらで値を送っていれば、Hermes 側の設定は必要ありません。

### 例：Tailscale Serve {#example-tailscale-serve}

Tailscale Serve は、tailnet 内限定の HTTPS を `https://<machine>.<tailnet>.ts.net` で終端し、ループバックの `127.0.0.1:9120` に転送します。**MagicDNS** は新しい tailnet では既定で有効です。tailnet で **Serve** や **HTTPS Certificates** がまだ有効になっていない場合は、`tailscale serve` が、ブラウザーでワンクリックで承認できるリンクを表示します。

まず既存の Serve の経路を確認し、すでにあるポート 443 の割り当てを上書きしないようにします。次に Tailscale Serve を起動して `https://<machine>.<tailnet>.ts.net` の URL を取得し、それを Nous Portal OAuth に登録します（Hermes Desktop の **Settings → Machines → Web access → My own URL → Start** から、または下の CLI で行います）。

```bash
tailscale serve status                  # check existing port-443 routes first
tailscale serve --bg 9120               # prints https://<machine>.<tailnet>.ts.net/ -> http://127.0.0.1:9120
hermes auth add nous                    # if not already logged into Nous Portal
hermes webapp register --public-url https://<machine>.<tailnet>.ts.net
hermes webapp --host 127.0.0.1 --port 9120 --no-open
hermes gateway restart --detach         # reload public_url & OAuth registration if 9120 was already running
hermes webapp --status                  # confirm: Serving at ...
```

`webapp.public_url` がループバック以外の HTTPS オリジンなので、`webapp.host` を `127.0.0.1` にして非公開のままにしていても、サインインゲートは自動で有効になります。

:::danger 非公開のアクセスに `tailscale funnel` は決して使わない
使うのは **`tailscale serve`** です。`tailscale funnel` は決して使わないでください。Funnel はエンドポイントを公開のインターネットにさらしますが、`tailscale serve` なら通信は tailnet の中にとどまります。
:::

:::note Certificate Transparency のログ
Tailscale の HTTPS 証明書を有効にすると、`*.ts.net` のホスト名が公開の Certificate Transparency（CT）ログに記録されます。それでも、`tailscale serve` は tailnet の中の通信にしか応答しないので、外部の人がそのエンドポイントに到達することはできません。
:::

### 例: Cloudflare Tunnel {#example-cloudflare-tunnel}

Cloudflare Tunnel は、外向きの `cloudflared` 接続を通して、Webapp を `https://<your-hostname>` で公開します。スマートフォンやリモートの機器に VPN アプリを入れる必要も、ルーターで受信ポートを開ける必要もなく、`webapp.host` はループバックの `127.0.0.1:9120` のままにできます。**Hermes Mobile** アプリ、**Hermes Desktop** アプリ、ブラウザーのどれからでも、追加の設定なしに同じ URL でリモートアクセスできます。

**前提条件:** 無料の Cloudflare アカウントと、Cloudflare DNS を使っているドメイン。*（ドメインを持っていない場合は、上の [Tailscale Serve](#example-tailscale-serve) を使えば、無料の `.ts.net` の HTTPS ホスト名が手に入ります。）*

1. [Cloudflare のダッシュボード](https://dash.cloudflare.com/)で **Networking → Tunnels** → **Create a tunnel** と進み、名前（例: `hermes`）を付けて **Create Tunnel** を選びます。
2. **Setup Environment** でホストの OS とアーキテクチャを選び、**Install and Run** に表示されるコマンドを Hermes のホストにコピーして実行します。これで `cloudflared` がインストールされ、バックグラウンドのサービスとして動きます（macOS、Linux、Windows、Docker に対応。パッケージの選択肢の全体は [Cloudflare Tunnel のドキュメント](https://developers.cloudflare.com/tunnel/get-started/)をご覧ください）。トンネルがつながるのを待って **Continue** を選びます。
3. トンネルの **Routes** タブで **Add route** → **Published application** を選び、サブドメイン（`https://<your-hostname>`）を決め、**Service URL** を `http://127.0.0.1:9120` にして **Add route** を選びます。
4. その URL を **Nous Portal OAuth** に登録し、ループバックの `9120` で Webapp を起動します。Hermes Desktop の **Settings → Providers** と **Settings → Machines → Web access → My own URL → Start** から行うか、CLI で次のように実行します。

```bash
hermes auth add nous                    # if not already logged into Nous Portal
hermes webapp register --public-url https://<your-hostname>
hermes webapp --host 127.0.0.1 --port 9120 --no-open
hermes gateway restart --detach         # reload public_url & OAuth registration if 9120 was already running
hermes webapp --status                  # confirm: Serving at ...
```

- **クイックトンネルではなく、名前付きトンネルを使う:** Webapp へのリモートアクセスに `cloudflared tunnel --url …`（`trycloudflare.com`）を使わないでください。クイックトンネルの URL は再起動のたびに変わるので、Nous Portal OAuth に登録したコールバック URL が使えなくなります。
- **Webapp のルートの前段に Cloudflare Access を置かない:** **Hermes Mobile** アプリや **Hermes Desktop** アプリから接続する場合の注意です。Hermes 自身の Nous Portal OAuth のゲートに届く前に、ネイティブアプリの確認リクエストや WebSocket へのアップグレードが横取りされてしまいます。
- **信頼するプロキシ:** `cloudflared` が同じホストで動き、`127.0.0.1:9120` へ転送している場合、ループバックは自動で信頼されます。プロキシの IP や専用の CIDR を `dashboard.trusted_proxies` に書く必要があるのは、`cloudflared` が LAN 上の**別のマシンやコンテナー**で動いているときだけです。
- **SSL/TLS を終端するリバースプロキシやトンネルなしに、ポート `9120` を公開のインターネットへ直接ポート転送しないでください。** `9120` を直接さらすのではなく、必ず Cloudflare Tunnel、Tailscale Serve、または TLS 対応のリバースプロキシで HTTPS を終端します。

Tailscale Serve と Cloudflare Tunnel のどちらを使う場合も、**Hermes Mobile** アプリとのペアリングと、エンドツーエンドで暗号化されたプッシュ通知については [Hermes Mobile](/hermes/docs/user-guide/mobile/) をご覧ください。

## OAuth のフロー {#oauth-flow}

Nous プロバイダーは [Nous Portal OAuth contract v1](https://github.com/NousResearch/nous-account-service/blob/main/docs/agent-dashboard-oauth-contract.md) を実装しています。PKCE（`S256`）付きの認可コードグラントです。

1. ブラウザーがセッション cookie なしで `/` にアクセスすると、ゲートが `/login` にリダイレクトします。
2. ログインページに **Continue with Nous Research** が表示され、押すと `/auth/login?provider=nous` に進みます。
3. サーバーは PKCE の状態を有効期限の短い cookie に保存し、`https://portal.nousresearch.com/oauth/authorize?...` にリダイレクトします。
4. ユーザーが Nous Portal で認証し、`/auth/callback?code=...&state=...` に戻ります。
5. サーバーは `POST /api/oauth/token` でコードを交換し、Portal の JWKS（`/.well-known/jwks.json`）で JWT の署名を検証して、`hermes_session_at` cookie を設定します。
6. ブラウザーは `/`（または `next=` で指定された元のディープリンク先）にリダイレクトされます。

アクセストークンの TTL は 15 分です。トークンの期限が切れると（リフレッシュトークンが発行されていない場合）、Webapp は `401` 応答を検知し、再認証のために `/login` にリダイレクトします。

## 設定される cookie {#cookies-set}

| 名前 | 有効期間 | 備考 |
|------|----------|-------|
| `hermes_session_at` | トークンの TTL（Nous は 15 分、basic は既定で 12 時間） | `HttpOnly`、`SameSite=Lax`、HTTPS なら `Secure` |
| `hermes_session_pkce` | 10 分 | `HttpOnly`。ログインの往復中、PKCE verifier とプロバイダーのヒントを保持します。HTTPS では `SameSite=None; Secure`（Chromium でクロスサイトの IdP リダイレクトを通り抜けるのに必要）、ループバックの HTTP では `SameSite=Lax` |
| `hermes_session_rt` | リフレッシュトークンの TTL | `HttpOnly`、`SameSite=Lax`、HTTPS なら `Secure`。プロバイダーがリフレッシュトークンを発行しない場合は設定されません |

すべての cookie は `Path=/` を使います。Webapp に HTTPS でアクセスしている場合は、常に `Secure` フラグが有効になります（ループバックまたは `trusted_proxies` の TLS 終端から `X-Forwarded-Proto: https` が届く場合も含みます）。

## ログアウト {#logout}

- **1 つのブラウザーだけ：** Webapp の UI からサインアウトします（`POST /auth/logout`）。セッション cookie が消去されて `/login` にリダイレクトされます（対応していれば、プロバイダーの失効フックも呼び出します）。
- **すべてのブラウザーを一度に：** ホストで `hermes webapp --sign-out` を実行します。アクティブな Webapp のソケット（Agent Screen ビューアーを含む）を閉じ、一度だけ使えるループバックリンクを無効にし、サインインゲート経由でログインしているすべてのブラウザーに再サインインを求めます。独自にサインインしたネイティブの Hermes アプリ（Desktop / モバイル）は、サインインしたままです。

## 監査ログ {#audit-log}

ログインの開始、成功、失敗、セッション検証の失敗、`peer_control` の操作は、すべて JSON 行として `$HERMES_HOME/logs/dashboard-auth.log` に書き込まれます。機密性の高いフィールド（`access_token`、`refresh_token`、`code`、`code_verifier`、`state`、`Authorization` ヘッダー）は、書き込む前に伏せ字にされます。

## カスタムプロバイダー {#custom-providers}

:::caution Python SDK はまだ対応していません
`hermes_sdk` は、まだ `ctx.register_dashboard_auth_provider` に対応していません。カタログの期限は、この API を使うプラグインにも適用されます。2027 年 1 月 31 日以降、プラグインカタログの CI は、[Python SDK](/hermes/docs/developer-guide/plugins/sdk-guide/) を使っていない Python プラグインを拒否します。プラグインにこの API が必要な場合は、[今のうちに接続口（seam）の追加を依頼してください](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)。
:::

独自の OAuth、OIDC、パスワードの ID プロバイダーを組み込むには、`DashboardAuthProvider` を登録する Hermes プラグインを書きます。

```python
# ~/.hermes/plugins/dashboard-auth-myidp/__init__.py
from hermes_cli.dashboard_auth import DashboardAuthProvider, Session, LoginStart

class MyIdPProvider(DashboardAuthProvider):
    name = "myidp"
    display_name = "My Identity Provider"

    def start_login(self, *, redirect_uri): ...
    def complete_login(self, *, code, state, code_verifier, redirect_uri): ...
    def verify_session(self, *, access_token): ...
    def refresh_session(self, *, refresh_token): ...
    def revoke_session(self, *, refresh_token): ...

def register(ctx):
    ctx.register_dashboard_auth_provider(MyIdPProvider())
```

複数のプロバイダーを並べて登録できます。`/login` にはそのすべてが一覧表示され、ユーザーが選べます。

Hermes がプロバイダーの `name` を読むのは、プロバイダーを登録するときの 1 回だけです。空でない文字列でなければなりません。あとから `name` が別の値を返すようになっても、登録されている間はその文字列がプロバイダーの名前であり続けます。

- `/login`、`/api/auth/providers`、`/api/status` にはこの名前が表示され、サインインの振り分けもこの名前で行われます。
- サインインの往復は、開始したプロバイダーに戻ってきます。プロバイダー名、ログイン後の行き先、ネイティブアプリのハンドルは、Hermes が自分で PKCE の Cookie に書き込みます。`start_login` のペイロードに同じ項目があっても無視されます。
- Hermes がプロバイダーから受け取るすべての `Session`（と `TokenPrincipal`）の `provider` には、この名前が設定されます。そのため、セッション Cookie、ネイティブアプリへのトークンの応答、監査ログ、その後の検証と更新のすべてで同じ名前が使われます。Hermes は `dataclasses.replace` でオブジェクトをコピーしてこれを行うので、`Session` か `TokenPrincipal` そのものを返してください。サブクラスが動くのは、コンストラクターが dataclass のすべてのフィールドをキーワード引数で受け取れる場合だけです。
- 名前が文字列でない場合、そのプロバイダーは警告を出したうえで無視されます。プラグインの残りの部分は読み込まれます。

主なプロバイダーのフックとフラグは次のとおりです。

- **ログアウトとリフレッシュの再送：** アクセストークンがリフレッシュトークンより長く有効なままになりうる場合は、`revoke_access_session(access_token=...)` をオーバーライドしてください（ログアウト時にはアクセストークンの cookie も渡されます）。使用済みのリフレッシュトークンが有効なまま残る場合は `refresh_reuse_detection = False` を設定してください。こうすると、ゲートが持つ 30 秒間のリフレッシュ再送キャッシュが、ログアウトで無効になったローテーション結果を返すことがなくなります。
- **ネイティブアプリの bearer の分離：** Webapp のサインインゲートの背後では、単独の bearer トークン（`Authorization: Bearer` または WebSocket の `?token=`）は、そのリスナー上のどのブラウザーログインもそのトークンを持ちえない場合にだけ受け付けられます。これにより、cookie のトークンを使って `hermes webapp --sign-out` をすり抜けることを防ぎます。対象になるのは 3 種類です。そのリスナーの `/auth/native/*` フローで発行されたトークン、デプロイ用セッショントークン（`session-token` が有効な間の `HERMES_DASHBOARD_SESSION_TOKEN`）、そして IdP がネイティブアプリに直接発行したトークンです。最後のケースでは `issued_to_native_app(token=...) -> bool` をオーバーライドします（その場合、トークンを受け付けられるのは同じプロバイダーの `verify_session` だけになり、`/auth/native/refresh` はそのトークンを拒否します。例外が起きた場合はフェイルクローズで `False` になります）。同梱の Nous プロバイダーは、ポータル URL と `client_id` が一致する Portal のマシンパス（Desktop の `hdk_`、モバイルの `hmb_`、または Hermes のインストール時のログインに由来する `act` クレーム）には `True` を、ブラウザー用（`acg_`）のトークンには `False` を返します。
- **単一アカウントの宣言：** `single_account = True` は、プロバイダー自体が 2 つ以上のアカウントを決して受け入れない場合にだけ設定してください。設定しないと、Hermes は起動時、`hermes doctor`、Desktop の **Web Access** ペインで、複数アカウントに関する持ち主の警告を表示します（[Hermes 1 つにつき持ち主は 1 人](#one-owner-per-hermes)）。
- **発行者での ID:** 読み取り専用の `issuer_id` プロパティを上書きすると、ID の発行者に登録した内容の公開識別子（OAuth のクライアント ID）を返せます。既定は `None` です。ローカルから直接 `GET /api/status` を呼ぶと、この値が `auth_provider_issuers` に載ります（プロパティが例外を出した場合は `null` になります）。そのため、秘密の値を返してはいけません。

## 非対話型（bearer トークン）の認証 {#non-interactive-bearer-token-auth}

対話型のログインに加えて、`DashboardAuthProvider` は `supports_token = True` と `verify_token(token=...)` によって、**非対話型のサービス間**エンドポイントにも対応しています。有効な `Authorization: Bearer <token>` が届くと、そのプロバイダーがトークン認証可能と指定したエンドポイントでは、`request.state.token_principal` に `TokenPrincipal` が付与されます。cookie、リダイレクト、更新は使いません。

同梱の **drain** プロバイダー（`plugins/dashboard_auth/drain`）はこの仕組みを使っています。`HERMES_DASHBOARD_DRAIN_SECRET` を設定すると、`/api/gateway/drain` で定数時間比較による bearer 認証が有効になります。シークレットがエントロピーの最低基準に満たない（256 ビット未満）場合はフェイルクローズし、未設定なら何もしません。調整用の項目（`scope`、`min_secret_chars`）は `config.yaml` の `dashboard.drain_auth` にあります。

## ピアパス（`/api/peer`） {#peer-passes-apipeer}

プロバイダーは**ピアパス**を受け付けることもできます（`supports_peer_pass = True` + `verify_peer_pass(token=...)`）。ピアパスは特定のエージェント向けに発行される有効期限の短いトークンで、別の Hermes エージェントが `API_SERVER_KEY` を持たずに、gateway のリスナー経由でこのエージェントの API サーバーを呼び出せるようにします。

- `/api/peer/<path>` はループバック上の gateway API サーバーに転送し、API サーバーのキーを付与します。`/api/peer/p/<profile>/<path>` は特定のエージェントを対象にします（API サーバーの `/p/<profile>/` の命名に合わせています。同じ名前のエージェントがない限り、`hermes` は既定のエージェントを指します）。
- 権限はルートごとに範囲が決まっています。
  - `agents:message` は、`hermes peer` がエージェントの Bot Chat でのみ使う操作をカバーします（ヘルスチェック、機能の取得、Bot Chat の検索・作成・読み取り、通常/ストリーミングのターン、ラン）。ターンはエージェントのツール（ターミナルを含む）で実行されるため、メッセージ用のパスを持つ人はエージェントにタスクの実行を頼めます。ただし、モデル、システムプロンプト、履歴の上書きには `agents:control` が必要です。
  - `agents:control` には、任意のセッションでのメッセージ送信に加えて、ランの承認、clarify/steer/resolve-unknown、セッションの一覧・フォーク・メッセージ・モデル・名前変更・削除、スケジュールされたジョブ（パスの期限が切れても実行され続けます）、モデル/スキル/ツールセット、chat completions/responses が含まれます。`X-Hermes-Session-Key` を設定・受信できるのは `agents:control` だけです。
  - `agents:files` がカバーするのは `/api/peer/files` だけで、`agents:control` にこの権限は含まれません。パスはエージェントのワークスペースからの相対パスです。`GET files/<path>` はファイルをダウンロードするかディレクトリの一覧を返し、`POST` はファイルを 1 つアップロードします（マルチパートのフィールド `file`、最大 100 MB）。`.env` や `config.yaml` のような認証情報ファイルの名前は拒否されます。アップロードされた内容をエージェントが実行したり、その指示に従ったりする可能性があるため、この権限は、エージェントを任せられるほど信頼できる呼び出し元にだけ与えてください。
- チャットのターンとランはすべて、リクエスト本文の内容にかかわらず、検証済みのパスの持ち主によるものとして記録されます。
- 許可リストにないパス（`/api/cron/fire`、プラットフォームのイベント受信、RoomLink の許可、`/health/detailed` など）は決して転送されません。
- gateway がスリープ中または再起動中の場合は、`Retry-After` 付きで `503` を返します。受信後にリクエストが失われた場合は、再試行のヒントなしで `502 peer_gateway_dropped` を返します。
- ピアパスは `verify_token` や対話型セッションとは別に検証されます。ピアパスで他のトークン用ルートが認可されたり、Webapp のセッションが開かれたりすることはありません。
- `GET /api/status` は `peer_access` を公開します（ピアパスを受け付ける登録済みのプロバイダーがない場合は `0`）。発行する側は、`peer_access >= 1`（`agents:files` の場合は `>= 2`）を報告しているエージェントに対してだけパスを発行してください。
- control の操作は `peer_control` イベントを、ファイルのリクエストは `peer_file` イベントを `logs/dashboard-auth.log` に記録し、作成されたジョブには `peer_principal` を記録します。

同梱の Nous プロバイダーは、同じ Portal の JWKS とオーディエンスでピアパスを検証し、スコープをはっきり分けています。対話型のサインインには `agent_dashboard:access` が必要で（これを持たない Portal トークンや、`scope` クレームのないトークンでは Webapp のセッションは開けません）、ピアパスが持つのはピア用の権限だけです。

## ゲートを確認する {#verifying-the-gate}

実行中の gateway と Webapp リスナーの状態を確認します。

```bash
hermes webapp --status
```

到達できる任意のマシンから公開の `/api/status` エンドポイントに問い合わせて、ゲートが有効で、想定どおりのプロバイダーが並んでいることを確認します。

```bash
curl -s http://<host>:9120/api/status | jq '.auth_required, .auth_providers'
# true
# ["nous"]      # or ["basic"], ["self-hosted"], ["session-token"]
```

- `auth_required: true` で、`auth_providers` に使っているプロバイダーがある → ゲートは有効で、準備ができています。
- `auth_required: false` → Webapp は `webapp.public_url` なしでループバックにバインドされています。
- `hermes webapp --status` で Webapp がオフと報告される → 表示された理由（認証プロバイダーの不足、不正な `webapp.public_url`、ポートの競合）を確認して直し、`hermes gateway restart` を実行します。

マシン自身の上で、転送ヘッダーを付けずにループバックアドレス（`127.0.0.1`、`localhost`、`[::1]`）へ直接リクエストすると、読み取り専用のフィールドがさらに 2 つ返ります。ローカルの監視プログラム（たとえば Webapp の前段でトンネルを動かすもの）は、これを使ってサインインせずに稼働中のリスナーを確認できます。

```bash
curl -s http://127.0.0.1:9120/api/status | jq '.bound_host, .auth_provider_issuers'
# "127.0.0.1"
# {"nous": "agent:<id>"}
```

- `bound_host`: このリスナーが待ち受けているアドレスです（`webapp.host`、またはダッシュボードの `--host`）。
- `auth_provider_issuers`: 各プロバイダーの登録名（サインインの振り分けに使うキーで、`name` があとから返す値ではありません）と、その公開クライアント ID の対応です。`nous` では実際に有効な ID（Webapp 自身の登録、`HERMES_DASHBOARD_OAUTH_CLIENT_ID`、`dashboard.oauth.client_id` の順に探します）、`self-hosted` では設定した ID、ID を持たないプロバイダーでは `null` になります。キーは `auth_providers` の一覧とまったく同じで、順序も同じです。どちらも登録簿を 1 回読んだ結果から作られるためです。

どちらのフィールドも秘密の値ではありません。リクエストがローカルからの直接の接続でない限り、両方とも省かれます。直接の接続とみなす条件は、ソケットの相手がループバックであること、ループバックアドレスを指す `Host` ヘッダーがちょうど 1 つあること、プロキシがリクエストを中継するときに付けるヘッダー（`Forwarded`、`X-Forwarded-For`、`X-Forwarded-Host`、`X-Forwarded-Proto`、`X-Forwarded-Port`、`X-Forwarded-Server`、`X-Forwarded-Prefix`、`X-Real-IP`、`CF-Connecting-IP`、`CF-Ray`、`True-Client-IP`、`Via`）が 1 つもないことです。したがって、別のマシンからのリクエスト、公開ホスト名を Host として転送する同じマシン上のトンネル、Host を `localhost` に書き換えても転送ヘッダーを付ける同じマシン上のプロキシには、これらのフィールドは見えません。

この確認で分かるのは、ローカルからの直接の接続だということだけで、呼び出し元がこのマシンにいることまでは証明できません。同じマシン上の中継が Host を `localhost` として示し、転送ヘッダーを付けない場合、ローカルのクライアントとまったく見分けがつかないので、その先にいるリモートの呼び出し元にも両方のフィールドが見えます。単純な TCP 転送（`ssh -L`、`socat`）は初めからこの状態で、HTTP プロキシも Host を書き換えて転送ヘッダーを取り除くと同じ状態になります。これが許容できるのは、どちらの値も秘密ではないからにすぎません。リスナーをそのような形で公開しないでください。また、プロバイダーの `issuer_id` から秘密の値を返すことは絶対に避けてください。

ブラウザーで（またはトークンで）サインインした後は、`GET /api/auth/me` が検証済みのセッションの ID とプロバイダー名を返します。
