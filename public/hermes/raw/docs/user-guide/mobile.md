---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Hermes Mobile"
description: "Hermes Mobile アプリを、Tailscale Serve か Cloudflare Tunnel 経由で自分の Hermes gateway につなぐ方法。Nous Portal OAuth でのサインインと、エンドツーエンドで暗号化されたプッシュ通知も説明します。"
upstream_path: user-guide/mobile.md
upstream_blob: 861cb5c33e6c120579d360de291e9c98744fac6d
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/mobile
---

# Hermes Mobile {#hermes-mobile}

**Hermes Mobile** アプリは、**Hermes Desktop** アプリ、ブラウザーの Webapp、CLI、TUI、メッセージングのチャンネルを支えているのと同じ **Hermes gateway**（`hermes gateway`。Webapp の待ち受けは既定でポート `9120`）に直接つながります。セッション、メモリ、skill、ルーティンはすべて共通です。

:::tip 自分でホストせず、すぐに使いたい場合
自分でホストしたり、トンネルを設定したり、バックグラウンドサービスのためにコンピューターを起動したままにしたりしたくない場合は、Nous Portal の **[Hermes Cloud](https://portal.nousresearch.com/cloud)** をお使いください。ワンクリックで用意できる管理込みの Hermes インスタンスに、**Hermes Mobile** アプリ、**Hermes Desktop** アプリ、ブラウザーから直接つなげます。
:::

## 1. ホストマシンの Hermes を更新する {#1-update-hermes-on-your-host-machine}

**Hermes Desktop** アプリの中で直接更新するか、ターミナルで `hermes update` を実行します。

```bash
hermes update
```

既定のインストールでは、Hermes を最新版に更新すると、公式の **Hermes Mobile** 接続プラグイン（`hermes-mobile-app-connector`）が自動でインストールされ、有効になります。このプラグインは、デバイスのペアリングと、エンドツーエンドで暗号化されたプッシュ通知のプレビューを受け持ちます。`security.allow_lazy_installs` が無効な場合、以前にこのプラグインを無効化または削除した場合、カタログのダウンロードに失敗した場合は、自動インストールは行われません。そのときは、手順6で通知をペアリングする前に、手動で確認またはインストールできます。

```bash
hermes plugins list
# If missing or disabled:
hermes plugins install hermes-mobile-app-connector
hermes plugins enable hermes-mobile-app-connector
hermes gateway restart --detach
```

## 2. gateway をバックグラウンドで動かしておく {#2-make-sure-the-gateway-runs-in-the-background}

スマートフォンは、ホストマシンで動いている **Hermes gateway** につながります。最近の Hermes はインストール時にバックグラウンドの gateway を自動で設定するか確認するので、まずすでに動いているかどうかを確かめてください。

- **Hermes Desktop アプリの場合:** **Settings → System → Startup** を開き、**Run Hermes in the background at login** がオンになっていることを確かめます。
- **CLI の場合:** gateway のサービスがすでにインストールされ、動いているかを確かめます。

  ```bash
  hermes gateway status
  ```

  サービスが有効で、実行中になっているかを見ます（Linux の systemd では `enabled` と `active (running)`）。gateway のサービスがまだなければ、インストールして起動します。

  ```bash
  hermes gateway install
  hermes gateway start
  ```

**プラットフォームごとの補足:**

- **Linux（systemd）:** `hermes gateway install` は、まず `sudo` なしで `loginctl enable-linger <user>` を試します。これにより、ユーザーサービスがログアウト後も動き続け、システムの起動時に立ち上がります。`sudo loginctl enable-linger $USER` を手動で実行する必要があるのは、root 以外の linger をシステムが拒否した場合（または `loginctl` が失敗した場合）だけです。
- **macOS（launchd）:** サインイン時に自動で起動する LaunchAgent（`~/Library/LaunchAgents/ai.hermes.gateway.plist`）をインストールします。
- **Windows（タスク スケジューラ）:** **システムの起動時ではなくログイン時に**動くタスクを登録します。再起動した後は、Windows のアカウントにサインインすると gateway が起動します。

## 3. 非公開の HTTPS トンネルを用意する（Tailscale Serve か Cloudflare Tunnel） {#3-set-up-a-private-https-tunnel-tailscale-serve-or-cloudflare-tunnel}

`webapp.host` はループバック（`127.0.0.1`、ポート `9120`）のままにして、gateway の Webapp の前に **Tailscale Serve** か **Cloudflare Tunnel** を置きます。この2つが、推奨される安全なリモートアクセスの方法です。

:::danger SSL/TLS なしで Hermes を直接ウェブにポート転送しないでください
**SSL/TLS を終端するリバースプロキシやトンネルを前に置かずに、ルーターやファイアウォールでポート `9120` を公開インターネットへ直接転送しないでください。** gateway の Webapp は平文の HTTP（`127.0.0.1:9120`）で待ち受けています。直接公開すると、セッショントークン、サインインの通信、エージェントを完全に操作できる権限が、そのまま通信路に漏れます。必ず下の **Tailscale Serve** か **Cloudflare Tunnel**（または Caddy、nginx、Traefik などの TLS を終端するリバースプロキシ）を、**Nous Portal OAuth** と組み合わせて使ってください。
:::

### 方法 A: Tailscale Serve（推奨。非公開の tailnet） {#option-a-tailscale-serve-recommended--private-tailnet}

Tailscale Serve は、tailnet 内だけの HTTPS を `https://<machine>.<tailnet>.ts.net` で終端し、通信を `http://127.0.0.1:9120` に転送します。gateway が公開インターネットにさらされることはありません。

1. ホストのコンピューターとスマートフォンの両方に [Tailscale](https://tailscale.com/) をインストールし、サインインします。
   - 新しい tailnet では、**MagicDNS** が既定で有効です。
   - tailnet で **Serve** や **HTTPS Certificates** がまだ有効になっていない場合、`tailscale serve` がワンクリックで承認できるブラウザー用のリンクを表示します。一度開いて承認してから、コマンドをもう一度実行してください。
2. ポート 443 をすでに使っているアプリを上書きしないように、まず既存の Serve のルートを確かめます。その後、ポート `9120` に対して Tailscale Serve を起動します。

   ```bash
   tailscale serve status
   tailscale serve --bg 9120
   tailscale serve status
   ```

3. 出力に表示された `https://<machine>.<tailnet>.ts.net` の URL をコピーします。手順4で使います。

:::danger 非公開のアクセスに `tailscale funnel` を使わないでください
使うのは **`tailscale serve`** です。`tailscale funnel` は使わないでください。Funnel は gateway を公開インターネットにさらしますが、`tailscale serve` はアクセスを、自分の tailnet にサインインしたデバイスだけに限ります。
:::

:::note 証明書の透明性ログ（Certificate Transparency）
Tailscale の HTTPS 証明書を有効にすると、`*.ts.net` のホスト名が、公開されている証明書の透明性（CT）ログに載ります。それでも、`tailscale serve` のエンドポイントは自分の tailnet からの通信しか受け付けないため、外部の人は接続できません。
:::

### 方法 B: Cloudflare Tunnel（推奨。スマートフォンに VPN アプリが不要） {#option-b-cloudflare-tunnel-recommended--no-vpn-app-on-your-phone}

Cloudflare Tunnel は、`cloudflared` から外向きに張った接続を通ってホストに届きます（ルーターのポートを開ける必要も、スマートフォンに VPN アプリを入れる必要もありません）。追加の設定なしで、離れた場所のブラウザーや Hermes Desktop からも、同じ `https://<your-hostname>` の URL を使えます。

**事前に必要なもの:** 無料の Cloudflare アカウントと、Cloudflare DNS で管理しているドメイン。*（ドメインを持っていない場合は、上の **方法 A: Tailscale Serve** を使うと、無料の `.ts.net` のホスト名が手に入ります。）*

1. [Cloudflare のダッシュボード](https://dash.cloudflare.com/)で **Networking → Tunnels** → **Create a tunnel** に進み、名前を付けます（例: `hermes`）。
2. **Setup Environment** でホストの OS とアーキテクチャを選び、**Install and Run** に表示されたコマンドを、Hermes のホストのターミナルで実行します。これで `cloudflared` がバックグラウンドサービスとしてインストールされます（macOS、Linux、Windows、Docker に対応。[Cloudflare Tunnel のドキュメント](https://developers.cloudflare.com/tunnel/get-started/)を参照）。接続できたら **Continue** を選びます。
3. トンネルの **Routes** タブで **Add route** → **Published application** を選び、サブドメイン（`https://<your-hostname>`）を決めて、**Service URL** を `http://127.0.0.1:9120` に設定します（`cloudflared` が同じマシンで動く場合は `webapp.host: 127.0.0.1` のままにします）。最後に **Add route** を選びます。
4. 注意点が2つあります。
   - **クイックトンネル（`cloudflared tunnel --url …`）ではなく、名前付きトンネルを使ってください。** クイックトンネルの `trycloudflare.com` の URL は再起動のたびに変わり、登録済みの Nous Portal OAuth のコールバックが使えなくなります。
   - **このルートの前に Cloudflare Access を重ねないでください。** Hermes Mobile と Hermes Desktop は、手前に Cloudflare Access のログイン画面を挟まず、Webapp の Nous Portal OAuth のゲートに直接アクセスできる必要があります。
5. `cloudflared` が、同じホストの `127.0.0.1` ではなく、LAN 上の**別のマシンやコンテナ**で動いている場合は、Webapp を到達可能なインターフェースで待ち受けさせ、プロキシの IP か専用のサブネットを `~/.hermes/config.yaml` の `dashboard.trusted_proxies` に追加します（[公開 URL と信頼するプロキシ](/hermes/docs/user-guide/features/webapp-auth/#public-url-and-trusted-proxies)を参照）。

## 4. Nous Portal OAuth と Web access を有効にする {#4-enable-nous-portal-oauth-and-web-access}

認証には **Nous Portal OAuth** を使います（ユーザー名とパスワードによる基本的な認証より、こちらを強くおすすめします）。手順3の `https://` の URL を、**Hermes Desktop** か **CLI** のどちらかで登録してください。

- **Hermes Desktop アプリの場合:**
  1. **Settings → Providers**（`Accounts` タブ）を開き、**Nous Portal** にサインインします（**Connected** と表示されることを確かめます）。
  2. **Settings → Machines → Web access** を開いて **My own URL** を選び、`https://<your-hostname>` のアドレスを貼り付けて **Start** をクリックします。
  3. Hermes が Nous の OAuth クライアントを自動で登録し、**Running**（*"Served through your URL."*）と表示します。

- **CLI の場合（画面のないホストや、ターミナルだけのホスト）:**

  ```bash
  hermes auth add nous
  hermes webapp register --public-url https://<your-hostname>
  hermes webapp --host 127.0.0.1 --port 9120 --no-open
  hermes gateway restart --detach   # reload public_url & OAuth registration if the Webapp was already running on 9120
  hermes webapp --status
  ```

  `hermes webapp --status` が `Serving at http://127.0.0.1:9120` と報告することを確かめます（gateway を再起動すれば、新しい `webapp.public_url` と OAuth の登録が確実に反映されます）。

## 5. Hermes Mobile アプリをつなぐ {#5-connect-the-hermes-mobile-app}

- **Tailscale Serve を使う場合:**
  1. スマートフォンで **Tailscale** アプリを開き、**Connected** になっていて、ホストがピアとして表示されていることを確かめます。
  2. **Hermes Mobile** を開き、**Connect to a Self-Hosted Server** をタップします。
  3. **Direct** の下に、完全なアドレス `https://<machine>.<tailnet>.ts.net` を入力します（**ポート番号は付けません**）。Hermes が Nous Portal でのサインインを自動で検出し、**Method** を **Browser** に切り替えます。
  4. **Connect** をタップして **Nous アカウント**でサインインし、スマートフォンで使いたいエージェントを選びます。
- **Cloudflare Tunnel を使う場合:**
  1. **Hermes Mobile** を開き、**Connect to a Self-Hosted Server** をタップします。
  2. **Direct** の下に、完全なアドレス `https://<your-hostname>` を入力します（**ポート番号は付けません**）。
  3. **Connect** をタップして **Nous アカウント**でサインインし、エージェントを選びます。

## 6. プッシュ通知を設定する {#6-set-up-push-notifications}

接続できたら、プッシュ通知を受け取るために、スマートフォンを `hermes-mobile-app-connector` プラグインとペアリングします。

1. Hermes Mobile で **Settings → Notifications** を開き、**Instances** までスクロールして自分のサーバーをタップします。スマートフォンに通知の許可を求められたら許可し、**Set up notifications** をタップします。
   ペアリングが済むと、ステータスカードに **Paired on this device.** と表示されます（`THIS DEVICE: Paired`、`PLUGIN: Up to date`、`SERVER PLATFORM: Connected`）。
2. **Notify Me About** で、スマートフォンに知らせてほしい出来事を選びます。
   - **Agent Replies**
   - **Approvals & Questions**
   - **Automations & Deliveries**
   - **Gateway Status**
3. **Message Sources** で、**Desktop Messages** を **Always**、**Only when I’m away**、**Never** のいずれかに設定します。**Only when I’m away** を選ぶと、コンピューターを使っている間は通常の通知が省かれます（承認と質問は引き続き通知されます）。
4. 委任したサブエージェントの完了も知らせてほしい場合は、**Sub-agent Completions** を別途オンにします。最後に **Send Test** をタップして、通知が届くことを確かめます。

**エンドツーエンドで暗号化されたプレビュー:** 通知のプレビューは、エージェント側で **AES-256-GCM** を使ってエンドツーエンドで暗号化され、スマートフォンで復号されます。プッシュの中継サーバーや OS のプッシュ配信サービスは内容を読めません。暗号化されたプレビューを使えない場合、Hermes は平文を送るのではなく、内容を含まない通知を送ります。

## 困ったとき {#troubleshooting}

後でスマートフォンから接続できなくなったら、まず次の点を確かめてください。

- **スマートフォンで Tailscale が接続されているか:** Tailscale アプリを開き、VPN のスイッチがオンで、ホストのピアがオンラインと表示されていることを確かめます。
- **ホストのコンピューターが起動していて、ログイン済みか:** **Settings → System → Startup** の **Run Hermes in the background at login** を有効のままにします（macOS の LaunchAgent と Windows のタスク スケジューラのタスクは、ログイン時に起動します。Linux では `hermes gateway status` で systemd の linger が有効なことを確かめます）。
- **Web access が Running / Serving のままか:** Hermes Desktop の **Settings → Machines → Web access** に **Running** と表示されていることを確かめるか、ホストで `hermes webapp --status` を実行し、`Serving at http://127.0.0.1:9120` と出ることを確かめます。`Unavailable` や `The gateway is not running` と出た場合は、表示された原因に対処してから `hermes gateway restart` を実行します。
- **URL が拒否される、またはつながらない:** `https://<your-hostname>` を **`:9120` のポートなし**で入力したか確かめます。Tailscale Serve と Cloudflare Tunnel は、どちらも標準のポート 443 で HTTPS を終端します。
- **通知のペアリングに失敗する、または接続プラグインが見つからない:** ホストで `hermes plugins list` を実行し、`hermes-mobile-app-connector` がインストールされて有効になっていることを確かめます。インストールが省かれていた場合（`security.allow_lazy_installs: false`、以前の無効化や削除、過去のダウンロードの失敗）は、`hermes plugins install hermes-mobile-app-connector && hermes plugins enable hermes-mobile-app-connector && hermes gateway restart --detach` を実行してから、モバイルアプリで **Set up notifications** をもう一度試します。

ほかのサインインの提供元（自前の OIDC やデプロイ用のセッショントークンなど）と、リバースプロキシの詳細は、[Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/)をご覧ください。ユーザー名とパスワードによる基本的な認証はおすすめしません。オフラインの環境や隔離された LAN での予備の手段としてだけ使ってください。

## よくある質問 {#faq}

### 公式の Hermes Mobile アプリはどこからダウンロードできますか？ {#where-do-i-download-the-official-hermes-mobile-app}

**Nous Research** が公開しているアプリをインストールしてください。

- **iOS / iPadOS（Hermes Agent by Nous Research）:** [App Store](https://apps.apple.com/us/app/hermes-agent-by-nous-research/id6807440627)
- **Android（Hermes Agent by Nous Research）:** [Google Play](https://play.google.com/store/apps/details?id=ai.nousresearch.hermes.mobile)
- **紹介ページ:** [hermesagent.com/mobile](https://hermesagent.com/mobile)

サインインや API キーの入力は、**Nous Research** が公開しているアプリでだけ行ってください。非公式のアプリに認証情報を入力してしまった場合は、[portal.nousresearch.com](https://portal.nousresearch.com) でそのキーを失効させ、使い回しているパスワードも変更してください。

### 対応しているスマートフォン、OS のバージョン、地域は？ {#which-phones-os-versions-and-regions-are-supported}

- **iPhone:** iOS 26.0 以降
- **Android:** Android 9（API 28）以降
- **地域:** Apple App Store と Google Play が対応しているすべての地域で利用できます。ただし、制限対象の法域と、iOS の中国本土は除きます。

スマートフォンの OS がこれより古い場合は、[portal.nousresearch.com](https://portal.nousresearch.com) のウェブアプリをお使いください。

### 自分でホストした Hermes Agent で Hermes Mobile を使うのに、サブスクリプションは必要ですか？ {#do-i-need-a-subscription-to-use-hermes-mobile-with-a-self-hosted-hermes-agent}

いいえ。自分でホストした gateway に Hermes Mobile をつなぐだけなら、Nous Cloud のサブスクリプションは必要ありません。最初の画面で **Connect to a Self-Hosted Server** を選び、上の手順1〜6に従ってください。アプリ内のサブスクリプションとクレジットパックは、[Hermes Cloud](https://portal.nousresearch.com/cloud) のインスタンスと Portal のクレジットのためのものです。

### Device Access の連携（カレンダー、ヘルスケアなど）は使えますか？ {#are-device-access-integrations-calendar-health-etc-available}

Device Access の連携（カレンダー、ヘルスケアなど、デバイス上のデータへのアクセス）は、現在は有効になっていません。変更があればリリースノートでお知らせします。

### ロック画面のプッシュ通知にメッセージの内容は表示されますか？ {#do-lock-screen-push-notifications-show-message-content}

いいえ。プレビューはエージェント側でエンドツーエンドに暗号化され、復号されるのはスマートフォンの中だけです（[プッシュ通知を設定する](#6-set-up-push-notifications)を参照）。

- **Android:** 通知チャンネルはロック画面で非公開の表示設定を使い、スマートフォンのロック中は一般的な文言のプレビューだけを表示します。
- **iOS:** スマートフォンがロックされているときや、復号の鍵を使えないときは、メッセージの内容も操作ボタンもない一般的な通知になります。

### モバイルのサブスクリプションを解約・復元するには？ {#how-do-i-cancel-or-restore-a-mobile-subscription}

- **解約:** アプリを削除しても、ストアのサブスクリプションは解約されません。[Apple App Store](https://support.apple.com/en-us/118428) か [Google Play](https://support.google.com/googleplay/answer/7018481) で直接解約してください。通常は、支払い済みの期間が終わるまで利用できます。なお、Hermes Cloud のエージェントのホスティングはサブスクリプションとは別です。解約しても既存の Cloud のエージェントは停止も削除もされず、支払い済みの期間が終わった後も続くホスティングの料金は、アカウントのクレジットから引かれます。
- **新しいスマートフォンで復元する（iOS）:** Nous アカウントにサインインし、アプリ内のショップを開いて **Restore Purchases** をタップします。
- **新しいスマートフォンで復元する（Android）:** 同じ Google アカウントと Nous アカウントでサインインすると、自動で同期されます。
- **サブスクリプションが別のストアアカウントに結び付いている場合:** スマートフォンのストアのサインインを、プランの購入に使った Apple ID または Google アカウントに戻してください。

### 契約中のプランやクレジットが表示されない、またはモバイルのショップが出てこないのはなぜですか？ {#why-are-my-existing-plan-or-credits-missing-or-why-is-the-mobile-shop-hidden}

- **プランやクレジットが表示されない:** 2つ目の Nous アカウントでサインインしている可能性があります（別のログイン方法や、Apple の「メールを非公開」を使った場合など）。[portal.nousresearch.com](https://portal.nousresearch.com) の左下に表示されるメールアドレスを確かめてから、Hermes Mobile でログアウトし、**Switch account** をタップして、まったく同じメールアドレスでサインインしてください。
- **モバイルのショップが出てこない:** アカウントに有効なウェブのサブスクリプションや未払いのウェブの請求書がある場合、二重の請求を防ぐために、アプリ内のショップは意図的に非表示になります。ウェブのプランと請求は [portal.nousresearch.com](https://portal.nousresearch.com) で管理してください。

### 返金、アカウントの共有、プライバシー、年齢についての方針は？ {#what-are-the-policies-on-refunds-account-sharing-privacy-and-age}

- **返金:** [利用規約](https://portal.nousresearch.com/terms)により、未使用の請求期間や期間の一部について、料金は返金されません。Apple App Store や Google Play での購入については、[Apple](https://reportaproblem.apple.com/) または [Google Play](https://support.google.com/googleplay/workflow/9813244) に直接返金を申請してください。ウェブの請求に誤りがあると思われる場合は、`support@nousresearch.com` にメールしてください。
- **共有:** [利用規約](https://portal.nousresearch.com/terms)により、個人アカウントは1人で使うものです。チームでは、チームアカウントでメンバーごとに席を割り当ててください。
- **プライバシーと Privacy Mode:** [プライバシーポリシー](https://portal.nousresearch.com/privacy)をご覧ください。推論でやり取りした内容の保存と学習への利用を拒否するには、Portal の Account Settings で **Privacy Mode** を有効にします。データのエクスポートやプライバシーに関する依頼は、`privacy@nousresearch.com` にメールしてください。
- **最低年齢:** 利用できるのは13歳以上です（デジタルサービスへの同意年齢がそれより高い地域では、その年齢以上）。13歳から17歳の場合は、保護者の許可と監督、保護者の支払い情報が必要です。
- **アカウントの削除:** Hermes Mobile で **Settings → Nous Portal**（Account ページ）を開き、`...` メニューをタップして **Delete Account** を選びます（確認から7日後に反映されます）。請求が止まるように、Apple App Store や Google Play のサブスクリプションは、先にストアで解約してください。

### お困りのときは {#need-help}

- **コミュニティのサポート:** 設定についての質問や一般的な困りごとは、[Nous Research の Discord](https://discord.gg/NousResearch) に参加してご相談ください（アカウントや請求の詳細を公開チャンネルに書かないでください）。
- **アカウントや請求のサポート:** Nous アカウントのメールアドレスから `support@nousresearch.com` にメールしてください（または、[portal.nousresearch.com](https://portal.nousresearch.com) の左下に表示されるメールアドレスを本文に書いてください）。
- **プライバシーに関する依頼:** `privacy@nousresearch.com` にメールしてください。
