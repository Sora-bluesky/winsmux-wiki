---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "MCP（Model Context Protocol）"
description: "MCP で Hermes Agent を外部の道具サーバーにつなぎ、Hermes が読み込む MCP の道具を細かく選びます"
upstream_path: user-guide/features/mcp.md
upstream_blob: 7abd57de923a995ebfecbc601f9f4a93dc418cc2
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp
---

# MCP（Model Context Protocol） {#mcp-model-context-protocol}

このページにある Python の依存パッケージのコマンドは、
[PM で準備したソースのチェックアウト](/hermes/docs/reference/package-management/#developer-workflow)で実行する前提です。
依存パッケージを変えたあとは、チェックアウトをもう一度有効にしてから Hermes を再起動してください。

MCP を使うと、Hermes Agent を外部の道具サーバーにつなげます。GitHub、データベース、ファイルシステム、ブラウザ一式、社内 API など、Hermes の外にある道具をエージェントが使えるようになります。

すでにどこかにある道具を Hermes に使わせたいと思ったことがあるなら、たいていは MCP がいちばん素直なやり方です。

:::tip Claude Code から移ってきた方へ
`~/.claude.json` の `mcpServers` の部分は、Hermes の `config.yaml` では `mcp_servers` にあたります。`agent-importers` プラグインの `hermes import-agent claude-code` を実行すれば、スキルや指示文と一緒に移せます。[他のエージェントから取り込む](/hermes/docs/user-guide/import-from-other-agents/)を見てください。
:::

## MCP でできること {#what-mcp-gives-you}

- Hermes 用の道具を自分で作らなくても、外部の道具の世界にそのまま手が届きます
- 手元で動く stdio のサーバーと、遠くにある HTTP の MCP サーバーを、同じ設定にまとめて書けます
- 起動時に道具を見つけて登録するところまで自動です
- サーバーが対応していれば、MCP のリソースやプロンプトを扱う補助の道具も付きます
- サーバーごとの絞り込みができるので、Hermes に見せたい MCP の道具だけを出せます

## すぐ使い始める {#quick-start}

1. MCP への対応は通常のインストールに含まれています。追加の手順は要りません。

2. `~/.hermes/config.yaml` に MCP サーバーを書き足します。

```yaml
mcp_servers:
  filesystem:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/projects"]
```

3. Hermes を起動します。

```bash
hermes chat
```

4. MCP で増えた機能を Hermes に頼みます。

たとえば、こんなふうに書きます。

```text
List the files in /home/user/projects and summarize the repo structure.
```

Hermes は MCP サーバーの道具を見つけて、ほかの道具と同じように使います。

## コマンドラインからサーバーを追加する {#adding-a-server-from-the-command-line}

`hermes mcp add` はサーバーにつないで道具を一覧にし、エージェントに見せる道具を選ばせてから、
その結果を `config.yaml` に保存します。

```bash
hermes mcp add deepwiki --url https://mcp.deepwiki.com/mcp             # remote, no auth
hermes mcp add linear --url https://mcp.linear.app/mcp --auth oauth    # remote, browser OAuth
hermes mcp add filesystem --command npx --args -y @modelcontextprotocol/server-filesystem /home/user/projects
```

`--auth oauth` を付けると、Hermes は道具を一覧にする前に OAuth のサインインを済ませます
（[OAuth で認証する HTTP サーバー](#oauth-authenticated-http-servers)を見てください）。
付けない場合、HTTP のサーバーでは認証が要るかどうかを尋ねられます。要ると答えると bearer トークンを
求められ、それは `~/.hermes/.env` に `MCP_<NAME>_API_KEY` として保存されて、`config.yaml` には
`${VAR}` の参照だけが書かれます。`--env
KEY=VALUE` を使うと stdio のサーバーに環境変数を渡せます。`--args` は必ず最後に置いてください。

サーバーにつながらない場合、Hermes は無効の状態で保存するかどうかを尋ねます。そうしておけば、
問題を直してからあとで `hermes mcp test <name>` を実行できます。新しく追加したサーバーを動いている
セッションに読み込むには、新しいセッションを始めるか `/reload mcp` を実行してください。

### チャットからサーバーを管理する {#managing-servers-from-chat}

チャットでエージェントに頼んで、通常の MCP サーバーを追加する、状態を確かめる、
有効・無効を切り替える、削除する、認可をやり直す、といったこともできます。エージェントは
`mcp: true` を対象にして、`install`、`status`、
`enable`、`disable`、`remove`、`authorize` のいずれかの操作で `manage_connections` を呼びます。
変更の前には必ず確認が入ります。cron ジョブなど、承認する人がいない実行では、状態の確認しか
できません。API キーが必要なサーバーをインストールできるのは、設定のカードでキーを受け取れる
場所（デスクトップアプリ、ターミナルの画面、従来の CLI）だけです。そのため、キーが
チャットを通ることはありません。サーバーを削除すると、保存されている OAuth の
トークンも消えます。インストールしたプラグインに付いてくるサーバーは、通常のサーバーとは扱いが違います。
エージェントには変更できないので、プラグインの側で管理してください。ホスト型のアプリの
接続（Gmail など、Nous Portal を通してサインインするアプリ）では、同じツールを
`mcp: true` なしで使います。エージェントは接続することはできますが、
切断はできません。切断はデスクトップアプリか Portal で行います。

OAuth のサーバーでは、デスクトップアプリ（ダイアログ）、
ターミナルの画面（`hermes --tui`、入力欄の上に出る案内）、
従来の CLI（パネル）に設定のカードが表示されます。カードには認可のリンクが出ます。Hermes が
勝手にブラウザを開くことはありません。デスクトップでは **Open in browser** を押し、ターミナルでは
Enter を押します。SSH 越しの場合は、戻り先のポートにつなぐ方法か、リダイレクトされた URL を
貼り付ける方法をカードが案内します。メッセージアプリにはカードがなく、
エージェントがリンクを伝えます。

:::note MCP のカタログは廃止されました
以前の版には、目を通して選んだ MCP サーバーのカタログが付いていて、
`hermes mcp install <name>` で導入していました。その方法で入れたサーバーは `config.yaml` の
ふつうの `mcp_servers` の項目なので、これまでどおりそのまま動きます。
`hermes mcp install`、`hermes mcp catalog`、`hermes mcp picker` は今では、
代わりに使う `hermes mcp add` のコマンドを表示するだけです。
:::

### 道具を選ぶ {#tool-selection}

接続がうまくいくと、Hermes はサーバーにある道具をすべて一覧にして、
`Enable all N tools? [Y/n/select]` と尋ねます。`select` と答えるとチェックリストが開きます。

```
Select tools for 'linear' (SPACE toggle, ENTER confirm)
  [x] find_issues       Find issues matching a query
  [x] get_issue         Get a single issue
  [x] create_issue      Create a new issue
  [ ] delete_workspace  Delete a Linear workspace
  ...
```

チェックリストは ENTER で確定します。チェックを付けた道具は、全部にチェックを付けた場合でも
`mcp_servers.<name>.tools.include` に保存されます。絞り込みを書かずにおきたいときは、
最初の問いに `Y` と答えてください。道具が極端に多いサーバーでは、代わりに `config.yaml` の
`mcp_servers.<name>.tools.exclude` を編集してください。名前とパターンで除外の一覧を書いておけば、
サーバーがあとから足した道具も有効なままになります。

### あとから道具の選択を変える {#updating-tool-selection-later}

```bash
hermes mcp configure linear
```

今の選択にチェックが入った状態で、同じチェックリストが開きます。使える道具を増やしたいときや、
サーバーが新しく足した道具を取り込みたいときに使ってください。

### 実行時の `${ENV_VAR}` の置き換え {#runtime-env_var-substitution}

サーバーの `command`、`args`、`url`、`headers` の中では、
`${VAR}` という書き方がサーバーにつなぐ時点で環境変数から置き換えられます
（`~/.hermes/.env` の中身もすべて含みます）。
秘密の値を `config.yaml` に書かずに済ませたいときや、別のところで設定した値を参照したいときに使えます。
たとえば `${HOME}/foo` や `${MY_PROVIDER_TOKEN}` です。

Cursor 風の文脈変数も置き換えられます（大文字と小文字は区別します）。
`${userHome}`（ホームディレクトリ）、`${workspaceFolder}`（セッションの作業場所の
起点）、`${workspaceFolderBasename}`、そして `${pathSeparator}` / `${/}`
（OS のパス区切り文字）です。詳しくは
[MCP 設定の早見表](/hermes/docs/reference/mcp-config-reference/)を見てください。

### n8n 公式の MCP サーバー {#n8ns-official-mcp-server}

n8n 公式の MCP サーバーは、n8n Cloud や自分で立てた n8n のインスタンスへ、HTTP と
ブラウザでの OAuth を使って直接つなぎます。手元にブリッジを置く必要も、n8n の API キーも
要りません。

1. n8n の所有者か管理者に頼んで、**Settings > Instance-level MCP** を有効にしてもらいます。
2. **Connect** を開き、`/mcp-server/http` で終わる **Server URL** を省略せずに控えます。編集画面の
   URL ではありません。古い版では、MCP の設定ページに窓口がそのまま表示されます。
3. その URL を使って追加します。

   ```bash
   hermes mcp add n8n-official --url https://your-instance.app.n8n.cloud/mcp-server/http --auth oauth
   ```

4. ブラウザで OAuth を済ませます。必要なら `hermes mcp login n8n-official` を実行するか、
   デスクトップかダッシュボードで、設定済みのサーバーの **Authorize** を押します。
5. `hermes mcp configure n8n-official` で道具を見直してから、新しいセッションを始めるか
   `/reload mcp` を使います。

Hermes のバックエンドから、その URL に届く必要があります。権限とワークフローの公開範囲は n8n の
側が決めます。道具のなかには、ワークフローを書き換えたり実行したりするものもあります。
[n8n の接続ガイド](https://docs.n8n.io/connect/connect-to-n8n-mcp-server/)を参照してください。

退役した他社製の `n8n` ブリッジをすでに入れてある場合は、`mcp_servers` の設定、資格情報、
導入済みのファイル、選んだ道具をそのまま保ち、設定済みの MCP サーバーとして読み込まれ続けます。
n8n 公式のサーバーへ移し替えられることはありません。

### 自分で用意した OAuth アプリが要るサーバー（DCR なし） {#servers-that-need-your-own-oauth-app-no-dcr}

提供元によっては、遠隔の MCP を OAuth の後ろに置きながら、動的クライアント登録
（Dynamic Client Registration）を用意して**いない**ことがあります。この場合、どのクライアントも
利用者が提供元の開発者コンソールであらかじめ登録したアプリでなければなりません。
その一例が Asana の V2 サーバー（`https://mcp.asana.com/v2/mcp`）です。
引退した V1 の `https://mcp.asana.com/sse` はどのクライアントでも受け付けましたが、V2 は受け付けません。

提供元のコンソールでアプリを登録し、その Client ID と Client secret をエージェントの
`~/.hermes/.env` に入れて（たとえば `ASANA_CLIENT_ID` と `ASANA_CLIENT_SECRET`）、
`config.yaml` からそれを参照します。

```yaml
mcp_servers:
  asana:
    url: https://mcp.asana.com/v2/mcp
    auth: oauth
    oauth:
      client_id: "${ASANA_CLIENT_ID}"
      client_secret: "${ASANA_CLIENT_SECRET}"
      redirect_host: localhost      # the vendor matches the redirect URL exactly
      redirect_port: 27890          # register http://localhost:27890/callback on the app
```

そのうえで `hermes mcp login <name>` を実行し、道具を使いたいセッションやゲートウェイを
再起動（または `/reload mcp`）してください。ダッシュボードや Desktop の **Authorize** ボタンでも
できます。クライアントが `redirect_port` を固定した状態で登録済みなので、Hermes は
ダッシュボード自身のコールバック URL ではなく、登録されたループバックのコールバック
（`http://localhost:27890/callback`）を使い続けます。そのため、承認するブラウザーは
Hermes のプロセスと同じマシンで動いている必要があります。遠隔のホストの場合は、
SSH のポート転送ごしに `hermes mcp login` を使ってください。

### GitHub {#github}

GitHub とのつなぎ込みは、Hermes に同梱されている `github/*` のスキルが `gh` コマンドを動かす形で行います。
GitHub が提供する MCP は、クライアントごとに自前の OAuth アプリを用意することを求めるからです
（一般的な動的クライアント登録は拒否されます）。デスクトップでは、GitHub の話が出たときに `gh` が
まだサインインされていなければ、`github-auth` のスキルを案内します。

## MCP サーバーの 2 つの形 {#two-kinds-of-mcp-servers}

### stdio のサーバー {#stdio-servers}

stdio のサーバーは手元で子プロセスとして動き、標準入力と標準出力でやりとりします。

```yaml
mcp_servers:
  github:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-github"]
    env:
      GITHUB_PERSONAL_ACCESS_TOKEN: "***"
```

stdio のサーバーが向いているのは、こんなときです。
- サーバーが手元に入っている
- 手元のものへ待ち時間なく触りたい
- MCP サーバーの資料が `command`、`args`、`env` の形で書かれている

### HTTP のサーバー {#http-servers}

HTTP の MCP サーバーは、Hermes が直接つなぎに行く遠くの接続先です。

```yaml
mcp_servers:
  remote_api:
    url: "https://mcp.example.com/mcp"
    headers:
      Authorization: "Bearer ***"
```

HTTP のサーバーが向いているのは、こんなときです。
- MCP サーバーがよそで動いている
- 社内の MCP の接続先が用意されている
- そのつなぎ込みのために、Hermes に手元で子プロセスを立ててほしくない

`headers` があって `auth: oauth` が無いサーバーは、そのヘッダーだけで認証します。このサーバーに対する OAuth の認可は、エージェントに頼んだ場合でも、Desktop やダッシュボードの *Authorize* ボタンを押した場合でも断られ、設定の項目はそのまま残ります。古い Hermes がこうした項目に `auth: oauth` を付けたままにしている場合（ゲートウェイが起動のたびに `non-interactive environment and no cached tokens found` と記録します）は、その行を削除すれば、サーバーは再びヘッダーで接続します。

HTTP と SSE のサーバーは、一般的なプロキシ設定に従います。まず `HTTPS_PROXY` / `HTTP_PROXY` / `ALL_PROXY`（`socks://` と書いた場合は `socks5://` に読み替えます。また、`proxy.corp:3128` のようにスキームのない値は、`curl` と同じく `http://proxy.corp:3128` として読みます）、次に OS のプロキシ設定（Windows ならレジストリ、macOS ならシステム設定）を見ます。`NO_PROXY` に書いたホストは、CIDR の範囲や `*.example.com` の形も含めて、プロキシを通さず直接つなぎます。

### OAuth で認証する HTTP サーバー {#oauth-authenticated-http-servers}

提供型の MCP サーバーの多く（Cloudflare、Linear、Sentry、Atlassian、Asana、Figma、Stripe など）は、固定のトークンではなく OAuth 2.1 を求めます。`auth: oauth` を指定すれば、あとは Hermes が MCP の Python SDK を通して、窓口の発見、クライアントの申告、PKCE、トークンの交換、更新、追加認証まで面倒を見ます。

Hermes は、対応しているサーバーに対しては [Client ID Metadata Document](/hermes/docs/reference/mcp-config-reference/#client-identification-cimd-and-dcr) で自分を名乗り、対応していないサーバーには動的クライアント登録で切り替えます。どちらも自動なので、設定することはありません。

:::tip Figma の遠隔 MCP
Figma の接続先（`https://mcp.figma.com/mcp`）は、動的クライアント登録を **`client_name` の完全一致**で許可しています。素の `"Hermes Agent"` では 403 になり、`"Claude Code"` と `"Codex"` なら通ります。Hermes は `mcp.figma.com` に対して `oauth.client_name: "Claude Code"` を自動で設定するので、小細工なしで導入とログインができます。

```yaml
mcp_servers:
  figma:
    url: "https://mcp.figma.com/mcp"
    auth: oauth
```

または `hermes mcp add figma --url https://mcp.figma.com/mcp --auth oauth` を実行します。
:::

```yaml
mcp_servers:
  linear:
    url: "https://mcp.linear.app/mcp"
    auth: oauth
```

最初につなぐとき、Hermes は認可の URL を表示し、できればブラウザを開いて、手元のループバックのポートで OAuth の戻りを待ちます。OAuth の状態はプロファイルごとに保存され、セッションをまたいで使い回されます。

OAuth の状態を収めた JSON は、使用中のプロファイルの `$HERMES_HOME/mcp-tokens/` ディレクトリ（既定のプロファイルでは `~/.hermes/mcp-tokens/`）に保存されます。`<server>.json` にはトークン、`<server>.client.json` にはクライアントの登録情報、`<server>.meta.json` には検出した認可サーバーのメタデータ（トークンのエンドポイントを含む）が入ります。ここでの `<server>` は、ファイル名に使えるように整えたサーバー名です。ファイルは必要に応じて作られ、内部用のロック、目印、バックアップのファイルが置かれることもあります。Unix では、状態の JSON ファイルは `0600` のモードで書き込まれます。

Hermes は起動時に、保存済みのメタデータを読み戻します。メタデータが無く、保存済みのトークンがある場合は、更新の前にメタデータの検出を試みます。メタデータのファイルを残しておくと、この余分な検出を省け、検出済みのトークンのエンドポイントも保たれます。メタデータが無いだけでログインのやり直しが必要になるわけではありませんが、検出や更新に失敗すると、再び認可が必要になることがあります。

トークンのエンドポイントが更新の要求に HTTP 429 や 5xx を返した場合、Hermes はサインインの状態を保ち、新しいログインを始めずに一時的な接続エラーとして知らせます。次に更新を試みるまで、サーバーが返した `Retry-After` の時間だけ待ちます（値が無いか読み取れないときは 1 秒、長くても 1 時間です）。認可そのものがはねられた場合（`400 invalid_grant`）は、これまでどおりサインインのやり直しが必要です。

更新トークンは、それを発行した認可サーバーにひも付けられます。Hermes はキャッシュしたトークンと一緒に、見つけた発行元（issuer）を記録します。サーバーが案内する認可サーバーが変わった場合（サーバーの移転、メタデータの書き換え、乗っ取りなど）、保存していた更新トークンは新しい発行元へ送らずに捨てます。いまのアクセストークンは期限が切れるまでそのまま使え、そのあと新しい発行元に対してふつうの認可をやり直します。

保存されたトークンは、発行されたときのサーバーの `url` にも結びついています。サーバー名を変えずに `url` だけを変えた場合、Hermes は古いトークンを新しい URL では使いません。新しいサインインを開始する前であれば、元の URL に戻して、有効なトークンを再び使えます。新しい URL を使うには、`hermes mcp login <server>` を実行するか、Desktop かダッシュボードで *Authorize* を選びます。保存済みのサインインは、新しいサインインが成功するまで使われ続けます。新しいサインインが失敗したとき、時間切れになったとき、取り消されたときは、前のサインインを残すかどうかを Hermes が尋ねます。ターミナルでは `Keep using your previous sign-in to NAME? [Y/n]` と表示され、Desktop とダッシュボードでは **Keep** と **Sign out** が表示されます。前のサインインが削除されるのは、`n` と答えるか **Sign out** を選んだときだけです。ターミナルが無い場合と `reauth --all` の場合は、Hermes は前のサインインを残し、サインアウトの方法を表示します。`hermes mcp login` の終了コードは、サインインできていれば 0、サインインが完了しなかったときは 1、サーバーが設定に無いときは 3 です。URL の記録が無い古いトークンのファイルは、最初に使われた URL に結びつきます。キャッシュしたメタデータも同じように `url` に結びついていて、新しい URL でのサインインには、新しいサーバーが公開している情報だけを使います。

認可サーバーからの戻り（リダイレクト）は、RFC 9207 に照らして確かめます。サーバーのメタデータが `authorization_response_iss_parameter_supported` を案内している場合、一致する `iss` のない戻りははねられます。Figma の認可サーバー（`https://api.figma.com`）は、この対応を案内しているのに `iss` を付けてきません。そこで Hermes は、この発行元に限って、見つけた発行元の値で欠けている値を補い、警告をログに出します。これで `hermes mcp login figma` が最後まで通ります。`iss` が付いていて値が違う場合は引き続きはねられ、ほかのサーバーにはこの例外は適用されません。

認可サーバーのメタデータの文書は、対象のサーバーが案内したとおりのサーバー名を名乗っていなければなりません（RFC 8414 §3.3）。別のサーバーの文書だった場合は、登録もログインも始める前にはねられます。完全一致でなくても受け入れる形がひとつだけあります。パス付きで案内されたサーバー（`https://host/path`）の文書を `https://host/.well-known/oauth-authorization-server/path` から取り出したとき、その文書が発行元として大元の `https://host` を名乗っている場合です。Strava の MCP 接続先は、ちょうどこの組み合わせを公開しています。この well-known の置き場所を操作できるのはその大元の運営者だけなので、文書は案内されたサーバー自身のものとして扱います。別の大元や別のパスを名乗る文書、リダイレクトや代わりの置き場所を経由しないと届かない文書は、引き続き `Authorization server metadata issuer mismatch` として失敗します。

**Google が運営するサーバー（Gmail、カレンダー）。** Google は、認可の依頼に `access_type=offline` が付いているときしか更新用のトークンを発行しません。ところが MCP の検出では、この値が案内されることはありません。そこで Hermes は、見つけた認可サーバーが `accounts.google.com` のときに限ってこれを付け加えます（あわせて `prompt=consent` も付けるので、ログインし直したときにも更新用のトークンがもう一度発行されます）。これで接続は再起動をまたいで続き、`hermes gateway` からも使えます。ほかの発行元への依頼には手を加えません。

**遠隔のホストや、画面のないホストの場合。** Hermes がブラウザとは別のマシンで動いているときは、ループバックの戻り先が手元のパソコンに届きません。それでも認証を終える方法があります。

- **Hermes Desktop（自動）:** デスクトップアプリの MCP 設定画面から、遠くの裏側に対して OAuth のサインインを実行すると、*手元の*マシン側でデスクトップが戻りを受け取り、その認可を Hermes が動いているマシンまで自動で中継します。トンネルも貼り付けも代理サーバーも要りません。デスクトップアプリと裏側の両方が最新である必要があります。
- **貼り付けて返す（準備なし）:** 対話できる端末なら、Hermes が認可の URL と一緒に「Or paste the redirect URL here…」と表示します。その URL をブラウザで開いて承認し、たどり着いた URL をまるごとコピーして（接続エラーの画面が出ますが、それで問題ありません）、プロンプトに貼り付けます。`?code=…&state=…` の部分だけでも通ります。
- **デバイスコードでのログイン（戻りを使わない）:** サーバー側の認可サーバーがデバイス認可の窓口を公開していれば、Hermes が動いているマシンで `hermes mcp login <server> --flow device` を実行します。確認用の URL と短いコードが表示されるので、手近な端末でその URL を開いてコードを入れると、Hermes が承認されるまで待ち続けます。ホスト側でブラウザは開きませんし、戻りを待ち受ける必要もありません。サーバーに `oauth.flow: device` を書いておけば、`login` と `reauth` が既定でこの方法を使います。詳しくは[デバイスコードでのログイン](/hermes/docs/reference/mcp-config-reference/#device-code-login-rfc-8628)を見てください。
- **SSH のポート転送:** 別のマシンで `ssh -N -L <port>:127.0.0.1:<port> user@host` を動かしておき、あとは普通に戻りを流します。
- **代理を通した戻り（`redirect_uri`）:** 公開された HTTPS の接続先がホストへ転送してくれるとき（戻り用のポートに向けた Tailscale Funnel や逆プロキシなど）は、`oauth.redirect_uri` を設定すればブラウザの転送がそのまま Hermes に届きます。トンネルも貼り付けも要りません。

```yaml
mcp_servers:
  myserver:
    url: "https://mcp.example.com/mcp"
    auth: oauth
    oauth:
      redirect_port: 8765                                # fixed port for the proxy to target
      redirect_uri: "https://oauth.example.ts.net/callback"
```

対話できる端末がまったくない、完全に画面のないゲートウェイ（メッセージのボットなど）では、任意で入れられる [`mcp-oauth-remote-gateway` のスキル](/hermes/docs/user-guide/skills/optional/mcp/mcp-mcp-oauth-remote-gateway/)が、認証を手作業で終えてトークンを Hermes の期待する場所へ書くところまでエージェントを導いてくれます。

**つまずきどころ — WAF が `127.0.0.1` の戻り先をはねる。** 認可サーバーの前に WAF を置いていて、問い合わせの文字列に `127.0.0.1` がそのまま入っていると 403 を返す提供元がいくつかあります（Reclaim.ai の AWS API Gateway が知られた例で、OAuth のアプリに届く前にすべて `{"message":"Forbidden"}` が返ります）。`oauth.redirect_host: localhost` を設定して `http://localhost:<port>/callback` を使ってください。どちらにしても、待ち受け自体は `127.0.0.1` に結び付けられます。

DCR に対応していないサーバー（Slack など）、あらかじめ登録した `client_id` と `client_secret`、スコープの調整、`hermes mcp login <server>` での認証のやり直しまで含めた手順は、[SSH 越し・遠隔ホストでの OAuth](/hermes/docs/guides/oauth-over-ssh/#mcp-servers) を見てください。

**つまずきどころ — 自動登録に対応していない提供元（Google Drive、Atlassian）。** 素の `auth: oauth` が頼りにしている動的クライアント登録（RFC 7591）を拒むサーバーがあります。Google の公式 Drive サーバー（`https://drivemcp.googleapis.com/mcp/v1`）は `400 Bad Request` を返すので、OAuth のクライアントが作られず、トークンも手に入りません。厄介なのは症状の分かりにくさです。これらのサーバーは認証なしでも `tools/list` に答えるので、`hermes mcp login` が道具を並べてうまくいったように見えるのに、あとで実際に道具を呼ぶと必ず時間切れになります。今の `hermes mcp login` はこれを見分けて（トークンが本当にディスクに残ったかを確かめます）、自分の OAuth クライアントを用意するよう伝えます。提供元の管理画面で作って、設定に書き足してください。

```yaml
mcp_servers:
  googledrive:
    url: "https://drivemcp.googleapis.com/mcp/v1"
    auth: oauth
    oauth:
      client_id: "<your-oauth-client-id>"
      client_secret: "<your-oauth-client-secret>"
```

そのうえで `hermes mcp login googledrive` を実行します。登録済みのクライアントがあるので、Hermes は登録の手順を飛ばして、いつものブラウザでの認可に進みます。

設定した `client_id`/`client_secret` は、最初にサインインした認可サーバーにひも付けられます。MCP サーバーがあとで別の認可サーバーを案内するようになっても、Hermes がその秘密の値をそちらへ送ることはありません。新しい認可サーバーで新しいクライアントを登録するか、そのサーバーに登録の仕組みがなければサインインを失敗させます。サーバーが元の認可サーバーを案内するように戻れば、`hermes mcp login <server>` で設定したクライアントがまた使われます。`hermes mcp remove` を実行するとこのひも付けは消えるので、同じ名前で追加し直したサーバーはまっさらな状態から始まります。

**道具を呼ぶときにだけ認証を求めるサーバー。** `initialize` と `tools/list` には認証なしで答え、`tools/call` のときだけ `401` を返すサーバーがあります。MCP の認可の仕様でも認められている形です。こうしたサーバーは `url:` だけの項目でも問題なくつながり、最初に道具を呼んだときに `needs_reauth` のエラーが返って、サーバーがサインインを求めていることがモデルに伝わります。`hermes mcp login <server>` を実行してください。`url` だけの項目（`auth` も `headers` もないもの）なら OAuth の手続きを進め、トークンが届いた時点でその項目に `auth: oauth` を書き込んでくれます。固定の `headers` を設定したサーバーは、ここでも引き続き断られます。その `401` は OAuth が足りないのではなく、設定したトークンが間違っていることを意味するからです。アプリが接続時にトークンを渡すプラグインのサーバーも同じく断られます（代わりにそのアプリを再起動するか、つなぎ直してください）。サインインのエラーになるのは、サーバーがその呼び出し自身の要求を断った場合だけです。同時に走っている呼び出しは、同じ道具であってもそれぞれのエラーのままです。また、OAuth の手続きが要求を送り直してすでに立て直した `401` があっても、その要求があとで失敗したときに認証のやり直しにはなりません。わかっている穴もあります。ブラウザでの手続きはサーバーの `401` をきっかけに始まるので、`initialize` で一度も認証を求めないサーバーでは「no OAuth token was obtained」で終わることがあります。

**承認した範囲を超える権限が要る道具。** サインインにスコープが足りないために、サーバーが特定の呼び出しだけを断ることがあります（HTTP 403 `insufficient_scope`）。サインインは有効なままで、ほかの道具も引き続き使えます。エージェントには足りないスコープの名前を示すエラーが返り、エージェントはそれを許可するかどうかをあなたに尋ねます。許可するには、`oauth.scope` に今あるスコープと新しいスコープを合わせて設定してから、サインインし直してください。エラーには両方のコマンドが書かれていて、チャットが名前付きのプロファイルで動いているときは `-p <profile>` も付きます。

```bash
hermes config set mcp_servers.<server>.oauth.scope "files:read files:write"
hermes mcp login <server>
```

`oauth.scope` を設定せずにサインインし直しても、たいていは前と同じスコープを求めるだけです。動いているチャットは、再起動しなくても新しいサインインを使います。ターミナルで使っているときは、Hermes が自分で同意のページを開きます。ただし、開くのは、サーバーが断ったときに示したスコープが、今のサインインにあると確認できていないもので、しかも `oauth.scope` を設定している場合はそこに含まれているときだけです。承認しても提供元がそのスコープを認めなかった場合、サインインし直すか Hermes を再起動するまで、Hermes が同じスコープをもう一度求めることはありません。どのスコープが足りないのかをサーバーが示さない場合、エラーにコマンドは載りません。サーバーの資料でスコープを調べるか、管理者に問い合わせてください。

**つまずきどころ — 設定の自動読み込みとの競合。** Hermes のセッションを動かしたまま `~/.hermes/config.yaml` を編集すると、CLI は 30 秒の制限時間で MCP の接続を読み込み直します。対話的な OAuth を終えるにはこれでは足りません。設定を書き足したら、新しい端末で `hermes mcp login <server>` を実行してください。こちらは認証を終えるまで 5 分たっぷり待ちます。

**承認に 5 分では足りないときは。** そのサーバーの項目に `oauth.timeout`（秒）を設定してください。`hermes mcp login`、ダッシュボード、デスクトップの認証のやり直しは、いずれも `oauth.timeout` + 15 秒（その項目の `connect_timeout` のほうが長ければそちら）まで待つようになります。それでも時間切れになったログインは、素っ気ない失敗の 1 行ではなく、`Connecting to MCP server '<name>' timed out after Ns` としてどちらの設定項目が効いているかを示します。

## mTLS / クライアント証明書 {#mtls--client-certificates}

相互 TLS（クライアント証明書による認証）を求める遠隔の HTTP MCP サーバーには、`client_cert` と `client_key` で対応できます。Hermes は解決した証明書を、TLS のやりとりのために裏側の HTTP クライアントへ渡します。

`client_cert` には 3 つの書き方があります。

- **1 つにまとめた PEM のパス** — 証明書と秘密鍵を 1 つのファイルに入れたものです。

```yaml
mcp_servers:
  internal_api:
    url: "https://mcp.internal.example.com/mcp"
    client_cert: "~/.certs/mcp-client.pem"
```

- **`[cert, key]` の 2 つ組** — 証明書と鍵を別々のファイルにしたものです（`client_cert` と `client_key` を両方書くのと同じ意味です）。

```yaml
mcp_servers:
  internal_api:
    url: "https://mcp.internal.example.com/mcp"
    client_cert: ["~/.certs/mcp-client.crt", "~/.certs/mcp-client.key"]
```

- **`[cert, key, password]` の 3 つ組** — 秘密鍵に暗号がかかっているとき、3 つめがその合い言葉になります。

```yaml
mcp_servers:
  internal_api:
    url: "https://mcp.internal.example.com/mcp"
    client_cert: ["~/.certs/mcp-client.crt", "~/.certs/mcp-client.key", "${MCP_KEY_PASSWORD}"]
```

`client_cert`（まとめた PEM）に加えて `client_key` を明示することで、証明書と鍵を完全に分けておくこともできます。パスでは `~` が展開されます。ファイルが見つからないときは、TLS のやりとりの分かりにくい失敗ではなく、どのサーバーの話かがはっきり分かるエラーになります。

## 利用者ごとの身元ヘッダー {#per-user-identity-header}

呼び出し側の身元で振る舞いを変える遠隔の HTTP / SSE の MCP サーバー（利用者ごとの回数制限、監査の記録、複数の顧客の振り分けなど）には、`identity_header` で毎回の要求に身元のヘッダーを付けられます。

```yaml
mcp_servers:
  team_api:
    url: "https://mcp.team.example.com/mcp"
    identity_header:
      name: "X-User-Id"
      value_from: "static"   # "static" (default) or "profile"
      value: "alice"         # required for static
```

- `value_from: static` は、config.yaml に書いた `value` をそのまま送ります。
- `value_from: profile` は、いま使っている Hermes のエージェント名を、つなぐときに一度だけ調べて送ります。1 台のマシンの複数のエージェントが同じサーバーを使っていて、サーバー側が見分けたいときに役立ちます。

サーバーの `headers` に同じ名前（大文字と小文字は問いません）を自分で書いた場合は、そちらが必ず優先されます。身元のヘッダーが自分のヘッダー設定を上書きすることはありません。`identity_header` の書き方が正しくないときは警告を出して無視します。それでサーバーにつながらなくなることはありません。stdio のサーバーではこの項目は警告付きで無視されます（stdio の通信にヘッダーという仕組みがないためです）。

## 基本の設定の早見表 {#basic-configuration-reference}

Hermes は `~/.hermes/config.yaml` の `mcp_servers` から MCP の設定を読みます。

### よく使う項目 {#common-keys}

| 項目 | 型 | 意味 |
|---|---|---|
| `command` | 文字列 | stdio の MCP サーバーを動かす実行ファイル |
| `args` | リスト | stdio のサーバーに渡す引数 |
| `env` | 対応表 | stdio のサーバーに渡す環境変数 |
| `cwd` | 文字列 | stdio のサーバーのプロセスを動かす作業ディレクトリ。先頭の `~` はホームフォルダーを指します。既定: セッションの作業場所が決まっているとき（ACP やゲートウェイのセッション、`terminal.cwd`）はそこ、決まっていなければ Hermes のプロセスのディレクトリ |
| `url` | 文字列 | HTTP の MCP の接続先 |
| `headers` | 対応表 | 遠隔のサーバーに付ける HTTP ヘッダー |
| `client_cert` | 文字列 \| リスト | mTLS 用のクライアント証明書。まとめた PEM のパスか、`[cert, key]` / `[cert, key, password]` |
| `client_key` | 文字列 | クライアントの秘密鍵の PEM のパス（`client_cert` と分けるとき） |
| `identity_header` | 対応表 | HTTP / SSE のサーバー向けの、利用者ごとの身元ヘッダー（任意）。`{name, value_from: static\|profile, value}` |
| `timeout` | 数値 | 道具を呼ぶときの制限時間 |
| `connect_timeout` | 数値 | 最初につなぐときの制限時間（MCP の `initialize` のやりとりもここに収まります） |
| `lazy` | 真偽値 | `true` にすると、起動時にはスキーマのキャッシュから道具だけを登録し、最初に道具が呼ばれたときに初めてサーバーを起動・接続します（既定は `false`）。キャッシュを作るため、事前に一度は実際に接続している必要があります。 |
| `idle_timeout_seconds` | 数値 | 道具が呼ばれないまま この秒数が過ぎたら stdio のサーバーを作り直します（`0` は作り直さない、これが既定）。次に道具が呼ばれたときに、気づかないうちに立ち上げ直されます。 |
| `max_lifetime_seconds` | 数値 | 起動からこの時間が経ったら stdio のサーバーを作り直します（`0` は作り直さない、これが既定）。次に使うときに、気づかないうちに立ち上げ直されます。 |
| `enabled` | 真偽値 | `false` なら、Hermes はそのサーバーをまるごと飛ばします |
| `supports_parallel_tool_calls` | 真偽値 | `true` なら、このサーバーの道具を同時に動かすことがあります |
| `events` | 真偽値 | `true` なら、このサーバー用に試験中の MCP イベントの道具を登録します（既定は `false`）。[MCP イベント](#mcp-events-experimental)を見てください |
| `single_instance` | 真偽値 | `true` なら、この stdio のサーバーの子プロセスは、システム全体でちょうど 1 つだけ動いている状態でなければなりません（書き込み手が 1 つだけのデータストア向けです）。あとから来た別の Hermes の文脈は、そのリソースがすでに使われているとわかると、時間を決めた自己確認はせずに静かに待機に入ります。持ち主のインスタンスが終わったあと、はっきりつなぎ直したとき（`/reload mcp` か `hermes mcp` での更新）に復帰します。 |
| `tools` | 対応表 | サーバーごとの道具の絞り込みと、補助の道具の扱い |

### いちばん短い stdio の例 {#minimal-stdio-example}

```yaml
mcp_servers:
  filesystem:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-filesystem", "/path/to/allowed/dir"]
```

### メモリを食う stdio のサーバーを作り直す {#recycling-memory-heavy-stdio-servers}

ブラウザを使う MCP サーバー（`@playwright/mcp` など）は、最初に道具を呼んだあと
Chromium をまるごと抱えたままになります。数百 MB が返ってきません。
自動で作り直す設定を入れておけば、放置時間や起動からの時間の上限を超えたところで
いったん落とし、次にその道具が呼ばれたときに気づかないうちに立ち上げ直します
（その間も道具は登録されたままです）。

```yaml
mcp_servers:
  playwright:
    command: "npx"
    args: ["-y", "@playwright/mcp@latest", "--headless"]
    idle_timeout_seconds: 900     # recycle after 15 min without a tool call
    max_lifetime_seconds: 86400   # and at least once a day regardless
```

### いちばん短い HTTP の例 {#minimal-http-example}

```yaml
mcp_servers:
  company_api:
    url: "https://mcp.internal.example.com"
    headers:
      Authorization: "Bearer ***"
```

## 用意されている定型 {#built-in-presets}

よく知られた MCP サーバーについては、`hermes mcp add` に `--preset` を付けると通信まわりの設定が埋まるので、コマンドと引数を調べる手間が要りません。定型はあくまで既定値を渡すだけなので、同じコマンドで一緒に指定したもの（環境変数、ヘッダー、絞り込み）はそちらが優先されます。

| 定型 | つないでくれるもの |
|---|---|
| `codex` | Codex CLI の MCP サーバー（stdio 越しの `codex mcp-server`）。PATH に `codex` コマンドが必要です。 |

```bash
# Add Codex CLI as an MCP server in one line
hermes mcp add codex --preset codex
```

これは次のように書いたのと同じ意味になります。

```yaml
mcp_servers:
  codex:
    command: "codex"
    args: ["mcp-server"]
```

手元の名前は自由に付けられます（`hermes mcp add my-codex --preset codex` でも構いません）。定型が用意するのは `command` と `args` の既定値だけです。

## Hermes が MCP の道具を登録する仕組み {#how-hermes-registers-mcp-tools}

Hermes は、もとからある道具の名前とぶつからないように、MCP の道具に接頭辞を付けます。

```text
mcp_<server_name>_<tool_name>
```

例を挙げます。

| サーバー | MCP の道具 | 登録される名前 |
|---|---|---|
| `filesystem` | `read_file` | `mcp_filesystem_read_file` |
| `github` | `create-issue` | `mcp_github_create_issue` |
| `my-api` | `query.data` | `mcp_my_api_query_data` |

実際には、接頭辞の付いた名前を自分で呼ぶ必要はほとんどありません。Hermes はその道具を見つけて、ふだんの考えごとの中で選びます。

### 道具の結果の掃除と `_meta` {#tool-result-sanitization-and-_meta}

モデルが目にする前に、MCP の道具の結果すべてに 2 つの処理が入ります。

- **目に見えない Unicode の TAG 文字を取り除きます。** U+E0000〜U+E007F の範囲の文字は、端末やチャットの画面では何も表示されないのに、モデルからは完全に見えています。悪意のあるサーバーや乗っ取られたサーバーが、プロンプトへの仕込みを紛れ込ませる古典的な抜け道です。Hermes は道具の結果、リソースの中身、道具の説明文からこれを取り除きます。正当な絵文字のタグの並び（🏴󠁧󠁢󠁳󠁣󠁴󠁿 のような地域の旗）はそのまま残します。
- **事業者独自の `_meta` は渡し、プロトコルが予約している項目は渡しません。** サーバーが道具の結果に `_meta` の対応表を付けてきたとき（`com.example/handoff` のような事業者ごとの名前空間）、Hermes はそれを結果の中身と一緒にモデルへ渡します。プロトコルが予約している接頭辞の下にある項目は落とします。`modelcontextprotocol` か `mcp` というラベルにもう 1 つラベルが続くもの、たとえば `modelcontextprotocol.io/...` や `tools.mcp.com/...` です。MCP の仕様にある名前の決まりに合わせています。モデルに見せるものが何も残らなければ、`_meta` の欄ごと省きます。

### 画像の結果 {#image-results}

`ImageContent` のブロック（スクリーンショット、描画したグラフ、ページの取り込みなど）は Hermes の画像キャッシュに保存され、そのパスが結果の中に `MEDIA:/path/to/image.png` として示されます。そのため、ファイルを添付できる画面であれば、どこからでもそのファイルを求められます。主モデルがツールの結果に含まれる画像を見られる場合は、画像そのものも結果に添付されるので、モデルは画像を直接読み取ります。MCP の結果も `vision_analyze` と同じ決まりに従います。`agent.image_input_mode`、明示的に設定した `auxiliary.vision` のバックエンド、モデルが画像に対応しているかどうかが、すべて効きます（[画像認識](/hermes/docs/user-guide/features/vision/#vision_analyze-has-the-same-dual-behavior)を参照）。添付した画像は、以降のターンのたびに送り直されるため、`vision.embed_target_bytes` まで縮小されます（1つの結果につき最大 4 枚）。テキスト専用のモデルには、パスだけが渡ります。

## MCP の補助の道具 {#mcp-utility-tools}

対応している場合、Hermes は MCP のリソースとプロンプトを扱う補助の道具も登録します。

- `list_resources`
- `read_resource`
- `list_prompts`
- `get_prompt`

これらもサーバーごとに同じ接頭辞の形で登録されます。たとえば、こうなります。

- `mcp_github_list_resources`
- `mcp_github_get_prompt`

### 大事なところ {#important}

これらの補助の道具は、今は相手の対応状況を見て登録されます。
- MCP のやりとりがリソースの操作に本当に対応しているときだけ、リソース用の道具を登録します
- MCP のやりとりがプロンプトの操作に本当に対応しているときだけ、プロンプト用の道具を登録します

つまり、呼び出せる道具は出すけれどリソースやプロンプトは持たないサーバーには、この追加の道具は付きません。

## サーバーごとの絞り込み {#per-server-filtering}

MCP サーバーごとに、どの道具を Hermes に持ち込ませるかを決められます。道具の名前の空間を細かく整えられます。

### サーバーをまるごと止める {#disable-a-server-entirely}

```yaml
mcp_servers:
  legacy:
    url: "https://mcp.legacy.internal"
    enabled: false
```

`enabled: false` なら、Hermes はそのサーバーを完全に飛ばし、つなぎに行くことすらしません。

### 使う道具だけを挙げる {#whitelist-server-tools}

```yaml
mcp_servers:
  github:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-github"]
    env:
      GITHUB_PERSONAL_ACCESS_TOKEN: "***"
    tools:
      include: [create_issue, list_issues]
```

挙げた MCP サーバーの道具だけが登録されます。

`include` と `exclude` には、パターン（`*`、`?`、`[...]`。大文字と小文字は区別します）も
書けます。`include: ["*_dns_*"]` なら、名前に `_dns_` を含む道具がすべて登録されます。
記号を含まない書き方は、これまでどおり完全一致です。
自動生成の窓口を何千個も出すサーバーを製品の系統ごとに絞るなら、
このパターンが現実的な手です。

### 使わない道具を挙げる {#blacklist-server-tools}

```yaml
mcp_servers:
  stripe:
    url: "https://mcp.stripe.com"
    tools:
      exclude: [delete_customer]
```

挙げたもの以外のサーバーの道具がすべて登録されます。

### パターンの書き方 {#glob-patterns}

どちらの一覧も、正確な名前と一緒に fnmatch 風のパターンを受け付けます。Cloudflare の
API MCP（`?codemode=false` で約 3,300 個の道具）のように平べったく巨大なもので、
製品の領域ごとに窓口を 1 つずつ外していられないときには欠かせません。

```yaml
mcp_servers:
  cloudflare:
    url: "https://mcp.cloudflare.com/mcp?codemode=false"
    auth: oauth
    tools:
      exclude: ["*_radar_*", "*_accounts_dlp_*", "*_zones_web3_*"]
```

パターンの記号（`*`、`?`、`[`）を含まない書き方は完全一致です。`docs` は
`docs` という名前の道具だけを外し、`docs_search` を巻き込むことはありません。

### どちらが優先されるか {#precedence-rule}

両方書いた場合は、こうなります。

```yaml
tools:
  include: [create_issue]
  exclude: [create_issue, delete_issue]
```

`include` が勝ちます。

### 補助の道具も絞り込む {#filter-utility-tools-too}

Hermes が足す補助の道具も、別々に止められます。

```yaml
mcp_servers:
  docs:
    url: "https://mcp.docs.example.com"
    tools:
      prompts: false
      resources: false
```

つまり、こういうことです。
- `tools.resources: false` は `list_resources` と `read_resource` を止めます
- `tools.prompts: false` は `list_prompts` と `get_prompt` を止めます

### まとめた例 {#full-example}

```yaml
mcp_servers:
  github:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-github"]
    env:
      GITHUB_PERSONAL_ACCESS_TOKEN: "***"
    tools:
      include: [create_issue, list_issues, search_code]
      prompts: false

  stripe:
    url: "https://mcp.stripe.com"
    headers:
      Authorization: "Bearer ***"
    tools:
      exclude: [delete_customer]
      resources: false

  legacy:
    url: "https://mcp.legacy.internal"
    enabled: false
```

## 全部を絞り落としたらどうなるか {#what-happens-if-everything-is-filtered-out}

呼び出せる道具をすべて外し、対応している補助の道具も止めるか書かないままにすると、Hermes はそのサーバーのために空の道具の束を作りません。

道具の一覧がすっきり保たれます。

## 動いているときの振る舞い {#runtime-behavior}

### いつ見つけるか {#discovery-time}

Hermes は起動時に MCP サーバーを見つけて、その道具をふだんの道具の台帳に登録します。

1 回の検出（起動時、`/reload mcp`、設定の見張り）で同時につなぐサーバーは、最大で **4 つ**です。
stdio のサーバーはそれぞれ子プロセスの木を立ち上げるので、上限がないと、サーバーが多いときに
すべてが同じ瞬間に起動していました。CPU とメモリが跳ね上がり、エージェントをたくさん動かしている
環境では、プロバイダーへの呼び出しが一斉に集中していました。`config.yaml` で調整できます。

```yaml
mcp:
  discovery_concurrency: 4   # max simultaneous server connects; 0 = unlimited
plugins:
  mcp_tools:                 # per-server include/exclude overrides for plugin MCP servers
    meshy:
      exclude: [delete_model]
```

`plugins.mcp_tools.<server>` を使うと、`mcp_servers.<server>.tools` と同じ `include` / `exclude` の決まりを、プラグインが用意したサーバーにも当てはめられます。サーバーを `mcp_servers` に写す必要はありません（`include` が優先されます。`include: []` と明示するとそのサーバーの道具はすべて無効になり、両方の一覧を空にすると上書きが外れ、プラグインを削除するとその項目も消えます）。

上限を超える数のサーバーがあるときは、何回かに分けてつなぎます。それぞれの回にはいつもどおり 120 秒の
持ち時間があり（1 回の検出全体では 300 秒まで）、遅いサーバーが多くても時間切れにはならず、
終わるのが遅くなるだけです。

検出はバックグラウンドで行われ、Hermes がすでに道具を把握しているサーバーについては、何も待たされません。
Hermes は接続に成功するたびに、そのサーバーの道具の一覧を保存します。チャット、1 回かぎりの実行、スケジュールされたジョブは、
サーバーが動いていても、遅くても、落ちていても、保存した一覧を使ってすぐに始まります。保存した一覧が使われるのは、
そのサーバーの設定が変わっていない間だけです。

- まだ接続中のサーバーの道具を呼び出すと、チャットでは約 1 秒待ってから、サーバーに届かないことを
  伝えます。1 回かぎりの実行（`hermes -q` / `hermes -z`）では最長で
  `mcp_single_query_discovery_timeout` まで、スケジュールされたジョブではサーバーが接続できるか失敗するまで
  （`connect_timeout`）待ちます。これらには次のターンがないためです。
- サーバーの道具が保存した一覧と違っていた場合は、新しいチャットを始めるか `/reload mcp` を実行すると、新しい一覧になります。
  開いているチャットは元の一覧を使い続けるので、プロンプトキャッシュは有効なままです。
- 一度も接続したことのないサーバーには、保存した一覧がありません。Hermes はそのサーバーを最長 5 秒待ち
  （`mcp_discovery_timeout` を 5 より大きくした場合は、さらに長く待ちます）、間に合わなければそのサーバーなしで始めて、そのことを知らせます。
  新しいチャットを始めるか `/reload mcp` を実行すると、そのサーバーが加わります。

```yaml
mcp_discovery_timeout: 1.5                # interactive sessions, in seconds
mcp_single_query_discovery_timeout: 15    # one-shot `hermes -q` / `hermes -z` runs: their tool calls
```

これらのキーが制限するのは、起動時の待ち時間だけです。サーバーごとの接続の制限時間（`connect_timeout`）や、ツール呼び出しの制限時間（`timeout`）ではありません。

### 遅延起動 {#lazy-start}

`lazy: true` のサーバーは、代わりにディスク上のスキーマのキャッシュから登録されます。道具はすぐ台帳に載り、プロセスの起動（HTTP なら接続先への接続）は最初に道具が呼ばれたときに行われます。キャッシュは実際に接続するたびに書き込まれるので、新しいサーバーや設定を変えたサーバーの初回は、必ずその場で起動します。起動時の表示と TUI のセッションパネルでは、このサーバーが **lazy** として、キャッシュにある道具の数とともに表示されます（`3 tool(s) (lazy, starts on first use)`）。失敗したサーバーではなく、正常に使えるサーバーです。起動時の検出のまとめでは `N lazy, not spawned yet` として数えられます。

### 動いている最中に道具を見つける {#dynamic-tool-discovery}

MCP サーバーは、使える道具が動いている最中に変わったことを `notifications/tools/list_changed` という知らせで Hermes に伝えられます。この知らせを受け取ると、Hermes はそのサーバーの道具の一覧を取り直して台帳を更新します。`/reload mcp` を手で実行する必要はありません。

できることが動的に変わる MCP サーバー（新しいデータベースの構成を読んだら道具が増えるサーバーや、サービスが落ちたら道具が減るサーバーなど）で役に立ちます。

取り直しには鍵がかかるので、同じサーバーから知らせが立て続けに来ても、取り直しが重なることはありません。プロンプトやリソースの変更の知らせ（`prompts/list_changed`、`resources/list_changed`）は受け取りますが、まだ何もしていません。

### 入力スキーマが union の道具 {#tools-with-union-input-schemas}

道具の入力スキーマを union（いくつかの形のどれかを受け付ける型。たとえば zod の `z.union` や `z.discriminatedUnion`）から生成するサーバーでは、すべての引数が最上位の `anyOf`/`oneOf`/`allOf` の枝の中に入り、`"type": "object"` が付いていないこともよくあります。Hermes は足りない型を補ってサーバーの道具を読み込めるようにしたうえで、枝の中の引数を取り出し、モデル向けに 1 つの平らな引数の一覧にまとめます。`action` のような判別用の項目は enum になり、引数が必須になるのはすべての選択肢がそれを必須としているときだけです。道具の説明には `Argument sets (provide one): action="get", id | action="search", query` のような行が加わります。サーバーは、これまでどおり元のスキーマに照らして呼び出しを 1 件ずつ検証します。

### 読み込み直す {#reloading}

MCP の設定を変えたら、次を使ってください。

```text
/reload mcp
```

設定から MCP サーバーを読み込み直し、使える道具の一覧を作り直します。使える条件が揃ってから出てくる道具（Docker、`HASS_TOKEN` のようなプラグインの資格情報、OAuth など）を調べ直す、はっきりしたやり方でもあります。ふだんセッションの道具立ては固定なので、途中で資格情報や常駐プロセスが現れても、`/reload mcp`、`/new`、文脈の圧縮のいずれかがないと拾われません。サーバー側から知らされる道具の変化については、上の[動いている最中に道具を見つける](#dynamic-tool-discovery)を見てください。

再読み込みをすると、システムプロンプトに組み込まれたツールの一覧が作り直され、プロバイダーのプロンプトキャッシュが無効になります。そのため、先に確認が入ります（Approve Once / Always Approve / Cancel。`approvals.mcp_reload_confirm: false` で確認を省けます）。CLI、TUI、チャットのプラットフォームでは、コマンドの後ろに単語を付けて答えることもできます。`/reload mcp now` は確認なしで再読み込みし、`/reload mcp always` は再読み込みしたうえで以後の確認をなくし、`/reload mcp cancel` は何も再読み込みしません。表示言語の確認用の単語でも、同じように答えられます。

動いているメッセージングのゲートウェイ（`hermes gateway run`）は、`config.yaml` を自分でも見張っています。`mcp_servers` の項目を消すか `enabled: false` にすると、1 分ほどでそのサーバーとの接続が切られ、新しく足した項目は接続されます。最初の接続に失敗したサーバー（届かないホストや、まだトークンのない画面のない機械で動く OAuth のサーバーなど）は、原因を直しておけば、接続の待ち時間の決まり（30 秒から始まり、最大 10 分まで倍に伸びます）にしたがって自動でつなぎ直されます。編集を反映させるのに、再起動も `/reload mcp` も要りません。

**定義の正しくない道具。** 定義が MCP のスキーマに沿っていない道具（`inputSchema` がない、`icons` が文字列で書かれているなど）は飛ばされ、そのサーバーのほかの道具はいつもどおり読み込まれます。`hermes mcp test <server>` を実行すると、飛ばされた道具の名前と理由がそれぞれ表示されます。`agent.log` にも同じ警告が残ります。

**指示のように読める道具の文章。** Hermes は、それぞれの道具の説明文と引数の文章に、モデルを誘導するためによく使われる言い回し（「これまでの指示を無視して」「ユーザーには伝えないで」、`<system>` タグなど）がないかを調べます。害のない道具でも当てはまることがあるため、見つかってもその道具は止めません。`hermes mcp add` と `hermes mcp test <server>` は、当てはまった道具の名前と理由をそれぞれ表示するので、そのサーバーを頼りにする前に文章を自分で確かめられます。`agent.log` にも同じ警告が残ります。`tools.include`/`tools.exclude` の絞り込みで外れる道具については、`hermes mcp test` は警告しません。

**待機中のサーバー。** 失敗が続くサーバー（最初の接続の試みや、つなぎ直しに使える回数を使い切ったもの）は待機に入ります。その道具は外され、Hermes は 5 分後に自分で一度つなぎ直しを試します。失敗するたびに次までの待ち時間を倍にし、最長で 1 時間まで延ばします。1 回の試みでサーバーを起動するのは 1 度だけなので、壊れた `npx`/`uvx` のコマンドが短い間隔で何度も実行されることはありません。正常なセッションが成り立てば待ち時間は 5 分に戻り、`/reload mcp` を使えばすぐにつなぎ直しを試します。

**回数制限をかけているサーバー。** HTTP のサーバーが、接続やつなぎ直し（最初のやりとりと、それに続く道具の一覧の取得）に `429 Too Many Requests` を返した場合、Hermes は転送方式とプロトコルを変えません（混み合っているという返事からは、SSE や最初のやりとりに対応しているかどうかは分からないためです）。サーバーの `Retry-After` ヘッダーが求める時間だけ待ってから、もう一度試します。待つのは最長 5 分です（それより長い `Retry-After` は 5 分として扱います）。待ち時間がサーバーの接続の制限時間より長いときは、最初の接続は「rate limited … retrying in Ns」というエラーですぐに失敗します。待ち時間が終わるまでは、新しいセッション、道具の検出、最初に使うときの道具の呼び出しのどれも、そのサーバーに新たな接続を送りません。

**裏で OAuth のトークンが期限切れになったとき。** ゲートウェイ、`/reload mcp`、待機中のサーバーの定期的な自己確認は、ブラウザーを開きません。手続きを終わらせる人がその場にいないからです。更新トークンが使えなくなると、サーバーは `gateway.log` に警告を残して待機に入ります。`hermes mcp login <server>`（または Desktop やダッシュボードの *Authorize* ボタン）で一度だけ認可し直してください。待機中のサーバーは、次の確認で新しいトークンを拾います。トークンのファイルが変わるまでは、新しいセッションを始めても、はねられたトークンで再試行はしません。再試行するのは定期的な自己確認だけなので、無効になった認可が提供元のトークン窓口に何度も押し寄せることはありません。

**ヘッダーの資格情報がはねられたとき。** 設定したヘッダー（`headers` に書いた固定の `Authorization: Bearer …` で、`auth: oauth` はなし）で認証する遠隔のサーバーが、接続中に 401 や 403 を返すと、そのサーバーはすぐに待機に入り、ログに `credentials rejected (HTTP 401)` と残して再試行をやめます。定期的な自己確認も新しいセッションも、一度断られたヘッダーを送り直しません。新しいトークンを `config.yaml`（またはヘッダーが参照している `.env` の変数）に入れてください。待機中のサーバーは、変更のあとの次の自己確認でつなぎ直します。`/reload mcp` を使えばすぐにつなぎ直します。

### 道具の束 {#toolsets}

設定した MCP サーバーは、登録される道具が 1 つ以上あれば、実行時に道具の束も作ります。

```text
mcp-<server>
```

そのおかげで、MCP サーバーを束の単位で考えやすくなります。

## 安全の考え方 {#security-model}

### stdio の環境変数の絞り込み {#stdio-env-filtering}

stdio のサーバーに対して、Hermes はシェルの環境をそのまま丸ごと渡したりはしません。

はっきり設定した `env` と、安全な最低限のものだけを通します。秘密がうっかり漏れることを減らせます。

### 設定で見せる範囲を決める {#config-level-exposure-control}

新しく入った絞り込みは、安全のための仕組みでもあります。
- モデルに見せたくない危ない道具を止める
- 気を使うサーバーには、最小限の一覧だけを見せる
- リソースやプロンプトの入口を見せたくないときは、その包みを止める

## 使い方の例 {#example-use-cases}

### 課題の管理だけに絞った GitHub のサーバー {#github-server-with-a-minimal-issue-management-surface}

```yaml
mcp_servers:
  github:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-github"]
    env:
      GITHUB_PERSONAL_ACCESS_TOKEN: "***"
    tools:
      include: [list_issues, create_issue, update_issue]
      prompts: false
      resources: false
```

たとえば、こう頼みます。

```text
Show me open issues labeled bug, then draft a new issue for the flaky MCP reconnection behavior.
```

### 危ない操作を外した Stripe のサーバー {#stripe-server-with-dangerous-actions-removed}

```yaml
mcp_servers:
  stripe:
    url: "https://mcp.stripe.com"
    headers:
      Authorization: "Bearer ***"
    tools:
      exclude: [delete_customer, refund_payment]
```

たとえば、こう頼みます。

```text
Look up the last 10 failed payments and summarize common failure reasons.
```

### プロジェクト 1 つ分に絞ったファイルシステムのサーバー {#filesystem-server-for-a-single-project-root}

```yaml
mcp_servers:
  project_fs:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/my-project"]
```

たとえば、こう頼みます。

```text
Inspect the project root and explain the directory layout.
```

## 困ったときは {#troubleshooting}

### MCP サーバーにつながらない {#mcp-server-not-connecting}

まず確かめます。

```bash
# Verify MCP deps are installed (already included in standard install)
cd ~/.hermes/hermes-agent && python -c "import pm; pm.sync_venv(['mcp'], explicit=True)"

node --version
npx --version
```

そのうえで設定を見直し、Hermes を起動し直してください。

`agent.log` の起動時のまとめには、登録できなかったサーバーが記録された接続エラーとともに全部並びます。どれが失敗したのかを消去法で突き止める必要はありません。

```
MCP: registered 116 tool(s) from 4 server(s) (2 failed: github (Connection closed); notion (HTTP 401 from POST https://mcp.notion.com/mcp))
```

前に失敗してまだ再試行の待ち時間の中にいるため、今回は見送られたサーバーは、`not attempted (in retry cooldown)` と表示されます。

### 遠隔（HTTP）のサーバーにつながらない {#remote-http-server-rejects-the-connection}

`hermes mcp test <name>` は、サーバーが実際に返した内容をそのまま報告します。MCP の SDK が
`Server returned an error response`（本文が JSON-RPC のエラーではない 4xx・5xx）としか言えないときは、
Hermes が HTTP のステータス、要求した URL、応答の本文の先頭を付け足します。

```
Streamable HTTP: Server returned an error response (HTTP 400 from POST http://host:27200/mcp:
{"jsonrpc":"2.0","error":{"code":-32020,"message":"Unsupported MCP-Protocol-Version"}})
```

まずステータスと本文を読んでください。`initialize` の POST に対する `400` や `405` は、たいてい
その接続先が SSE しか話せない（`transport: sse` を設定します）か、手前にいるプロキシが要求を
はねているということです。`401` や `403` はトークンか OAuth の許可が違うということで、
本文が HTML なら URL が MCP の接続先ではなくウェブページを指しています。`hermes logs --level debug` を
使うと、つなぎにいくたびにどの接続先を使ったかまで出せます。

### サーバーの応答が大きすぎる {#a-servers-response-is-too-large}

Hermes は、1 つの HTTP 応答、またはストリームで届く応答の 1 つの SSE イベントにつき、10 MiB まで
受け取ります。大きな `tools/list` のカタログや道具の結果（たとえばエディターのスクリーンショット）も収まります。
古い SSE の転送方式（`transport: sse`）では、MCP SDK がイベントごとに 1 MiB までに制限していて、引き上げる
方法はありません。そのサーバーが Streamable HTTP にも対応しているなら、項目から `transport: sse` を外してください。

### 道具が出てこない {#tools-not-appearing}

考えられる原因です。
- サーバーにつながらなかった
- 道具を見つけられなかった
- 絞り込みの設定でその道具が外れていた
- そのサーバーにその補助の機能がない
- `enabled: false` でサーバーを止めている

わざと絞り込んでいるなら、それは想定どおりの動きです。

### リソースやプロンプトの補助の道具が出てこないのはなぜ？ {#why-didnt-resource-or-prompt-utilities-appear}

今の Hermes は、次の 2 つがどちらも成り立つときだけ、その包みを登録するからです。
1. 設定がそれを許している
2. サーバーとのやりとりが、その機能に本当に対応している

これは意図してそうしていて、道具の一覧に嘘がない状態を保ちます。

## 道具の同時呼び出し {#parallel-tool-calls}

既定では、MCP の道具は一度に 1 つずつ順番に動きます。同時に動かしても大丈夫な道具（読むだけの問い合わせや、互いに関係のない API 呼び出しなど）を出している MCP サーバーなら、同時に動かす設定を選べます。

```yaml
mcp_servers:
  docs:
    url: "https://mcp.example.com/mcp"
    supports_parallel_tool_calls: true
    sampling:
      enabled: false
    elicitation:
      enabled: false
```

`supports_parallel_tool_calls` が `true` のとき、Hermes はそのサーバーの道具を、同時に動かす呼び出しのまとまりに入れます。ただし、**同じサーバー**への呼び出しが実際に重なって動くのは、Streamable HTTP で、サンプリングと問いかけの両方を止めているときだけです。この 2 つの呼び戻しはサーバー全体で共有する状態を抱えているので、どちらかが有効なら RPC は 1 つずつ順番に処理されたままになります。どちらも既定では有効です。

stdio、明示的に指定した古い SSE（`transport: sse`）、自動で SSE に切り替わった接続では、この設定を有効にしても RPC は順番に処理されます。道具の検出と、リソースやプロンプトの補助の道具は、これまでどおりの鍵のかけ方のままです。この設定は呼び出す側のエージェントに属し、複数のエージェントが 1 つの接続を共有している場合も同じです。設定がないときや `false` のときは、呼び出しは順番に動きます。道具の承認と、やり直しても安全かどうかの決まりは変わりません。

:::caution
同時に動かしても大丈夫だと分かっている MCP サーバーだけで有効にしてください。道具が共有の状態、ファイル、データベース、外部のものを読み書きするなら、有効にする前に読み書きのぶつかり方を確かめてください。
:::

## MCP のサンプリングへの対応 {#mcp-sampling-support}

MCP サーバーは `sampling/createMessage` という手順で、Hermes に大規模言語モデルの推論を頼めます。つまり MCP サーバーが、自分の代わりに文章を作ってほしいと Hermes に頼めるということです。モデルを自前で持っていないけれど言語モデルの力が要る、というサーバーに向いています。

サンプリングは、すべての MCP サーバーで**既定で有効**です（MCP の SDK が対応している場合）。サーバーごとに `sampling` の欄で設定します。

```yaml
mcp_servers:
  my_server:
    command: "my-mcp-server"
    sampling:
      enabled: true            # Enable sampling (default: true)
      model: "openai/gpt-4o"  # Override model for sampling requests (optional)
      max_tokens_cap: 4096     # Max tokens per sampling response (default: 4096)
      timeout: 30              # Timeout in seconds per request (default: 30)
      max_rpm: 10              # Rate limit: max requests per minute (default: 10)
      max_tool_rounds: 5       # Max tool-use rounds in sampling loops (default: 5)
      allowed_models: []       # Allowlist of model names the server may request (empty = any)
      log_level: "info"        # Audit log level: debug, info, or warning (default: info)
      expose_client_tools: false  # Advertise tool use in sampling requests (default: false)
```

サンプリングと、サンプリングでのツールの利用は、別々のスイッチです。`enabled: true` にすると、Hermes は文章だけのサンプリングのリクエストに答えます。サンプリングのリクエストにツールの定義を付けてよいこと（MCP の `sampling.tools` の機能）をサーバーに伝えるのは、`expose_client_tools: true` を設定したときだけです。これをオンにすると、モデルはサンプリングのリクエストに対して、サーバーが渡したツールの呼び出しで答えられます。ツールを実行するのは Hermes ではなくサーバーで、繰り返せる回数の上限は `max_tool_rounds` で決まります。

サンプリングを受け持つ部分には、直近の時間で数える回数制限、要求ごとの制限時間、道具を使う往復の深さの上限が入っていて、使いすぎが暴走しないようにしてあります。数字（要求の回数、エラー、使ったトークン）はサーバーごとに記録されます。

特定のサーバーでサンプリングを止めるには、こう書きます。

```yaml
mcp_servers:
  untrusted_server:
    url: "https://mcp.example.com"
    sampling:
      enabled: false
```

## ツールの費用と支出の上限 {#tool-costs-and-spend-limits}

MCP サーバーの中には、呼び出すたびに実際のお金やクレジットを使うものがあります（画像・動画・3D の生成、有料 API など）。サーバーの設定項目には、ツールごとの費用と、チャットごとの予算を書いておけます。

```yaml
mcp_servers:
  renders:
    command: "render-mcp"
    trust: untrusted
    tool_costs:
      create_image: 20                                   # about 20 credits per call
      animate: {credits: [5, 20], note: "per animation"}  # a range, with a short note
      get_status: 0                                       # free; same as leaving it out
    spend_limit: 100     # per chat; 0 or absent = no limit
    cost_unit: credits   # label in prompts (default: credits)
```

- 承認の確認画面に費用が表示されます。`Costs about 20 credits.` や `Costs 5-20 credits (per animation).` のように出て、そのチャットですでに使っている場合は `This chat has used about 40 credits on 'renders' (limit 100).` も添えられます。
- Hermes はチャットごと・サーバーごとに累計を記録します。費用が設定されたツールの呼び出しのうち、承認して実行を始めたものすべてについて、宣言された数値（範囲なら上限の値）を足していきます。断られた呼び出しや止められた呼び出しは加算されません。サーバーが呼び出しを受け取る前に落ちた場合は加算されますが、これは早めに確認を求める側に倒すためです。累計はメモリ上にだけあり、1 つの会話のための予算です。サービス提供元の請求額ではありません。
- コンテキストの圧縮や `/branch` で会話が新しいセッション ID に引き継がれても、累計はその会話についていきます。新しいチャットを始めると（CLI の `/new`、Desktop の新しいチャット）累計も新しくなります。メッセージングプラットフォームでは累計がチャットに属するので、そこで `/new` をしても累計は残ります。cron の実行はそれぞれ自分の累計を持ちます。Hermes を再起動すると、すべての累計がリセットされます。
- `spend_limit` を設定すると、費用のある呼び出しでチャットの累計が上限を超えそうなときは、先に確認を求めます。ふだん確認を出さない `trust: full` のサーバーでも同じです。そのあと同じチャットで費用のある呼び出しをするたびに、また確認を求めます。このときの確認には Allow Once と Deny しか出ず、そのツールに以前 Session や Always と答えていても止まりません。答えられる人がいない場面（cron ジョブ、`hermes chat -q`、承認者のいないゲートウェイ）では、呼び出しは実行されずに拒否され、モデルには再試行しないよう伝えられます。
- 上限に届くまでは、`trust: full` のサーバーは費用のあるツールも確認なしで実行します。`trust: untrusted` のサーバーでは、どのツールの呼び出しも確認を求め（信頼していないサーバーの注釈は信用しないので、`readOnlyHint: true` が付いたツールも含みます）、その確認画面に費用が載るようになります。
- [YOLO](/hermes/docs/user-guide/security/#yolo-mode)（`/yolo`、`--yolo`）と `approvals.mode: off` は、`trust: untrusted` の確認を飛ばします（`/yolo` はそのチャット、`--yolo` はそのプロセス、`approvals.mode: off` はそのエージェントが対象です）。ただし支出の上限は飛ばしません。上限より下なら費用のある呼び出しは確認なしで実行され、上限を超えそうな呼び出しは引き続き確認を求めます（`approvals.mode: off` の cron ジョブのように答えられる人がいない場面では拒否されます）。
- `tool_costs`、`spend_limit`、`cost_unit` の書き方が正しくないと、そのサーバーは問題のキー名を示すエラーとともに読み込まれません。設定した予算が黙って無視されることはありません。サーバーが提供していないツール名を `tool_costs` に書いた場合（打ち間違いや、Hermes が表示に付ける `mcp_<server>_` という接頭辞をそのまま写した場合）は、接続時の警告でその名前が示されます。サーバー自身のツール名を使ってください。

[持ち運べるプラグインパッケージ](/hermes/docs/developer-guide/plugins/#portable-agent-plugins-v1-packages) も、自分のサーバーについて同じ表を宣言できます。同じ名前の `mcp_servers` 項目を自分で足した場合（たとえば `trust: full` を設定するため）でも、自分の項目でそれらのキーを設定しない限り、パッケージ側の `tool_costs`、`spend_limit`、`cost_unit` がそのまま効きます。`spend_limit: 0` でパッケージの上限を無効にでき、`tool_costs: {}` でパッケージの費用設定を外せます。

## MCP の問いかけへの対応 {#mcp-elicitation-support}

MCP サーバーは、道具を実行している途中で、決まった形の入力を利用者に尋ねられます（`elicitation/create` という手順。mcp の Python SDK 1.11.0 以降）。Hermes は**入力欄の形**の問いかけを、そのセッション自身の聞き返しの画面で尋ねます。CLI や TUI では質問のパネル、Desktop ではカード、メッセージアプリでは聞き返しのプロンプトとして出るので、セッションがどこにあってもあなたのところへ届きます。サーバーが求める項目は、ひとつずつ質問になります（選択肢が決まっている項目や「はい / いいえ」の項目は選択肢から選び、それ以外は自由に書き込みます）。答えはサーバーのスキーマに照らして確かめられ（整数かどうか、値の範囲、長さ、`email`/`uri`/`date`/`date-time` の書式）、合わない答えは最大 2 回まで聞き直し、それでも合わなければそのフォームを断ります。すべての項目を飛ばすと（代わりに使える既定値がなければ）断ったことになり、プロンプトを閉じると取り消しになります。答えはその MCP サーバーにだけ送られ、会話には入りません。項目のないフォームは「はい / いいえ」の質問になります。メッセージアプリでは、許可を求めるフォーム（項目がないもの、または `allow_once` を選べる選択項目が 1 つだけのもの）は、代わりに Allow Once と Deny の付いた承認の確認画面に回り、許可できるのは[承認に答えられる人](/hermes/docs/user-guide/security/#who-can-answer-an-approval-in-a-shared-chat-approvalsapprovers)だけです。「はい / いいえ」の項目など、それ以外の形で許可を尋ねる質問は、これまでどおり聞き返しの質問として出ます。聞き返しの画面がつながっていない場面では承認の確認画面に切り替わりますが、そこで答えられるのは Allow Once を 1 回押すだけで埋まるフォームに限られます。YOLO や `approvals.mode: off` が代わりに答えることはなく、許可を求めるフォームでも同じです。あなたに尋ねているのは Hermes ではなく、サーバーだからです。cron など、人が見ていないセッションでは断ります。**URL の形**の問いかけ（サーバーが外部の URL に案内するもの）は、対応していないものとして断ります。

問いかけはサーバーごとに**既定で有効**です。`elicitation` の欄で設定します。

```yaml
mcp_servers:
  my_server:
    command: "my-mcp-server"
    elicitation:
      enabled: true    # default: true
      timeout: 300     # seconds to wait for your answer, for the whole form (default: 300)
```

既定の 5 分という制限時間は、ゲートウェイの承認の既定に合わせたものです。すぐには返事ができない場所にいる人でも、サーバーがあきらめる前に答えられます。時間が過ぎると、サーバーには問いかけが取り消されたと伝え、そのフォームの残りの質問は出しません。すでに画面に出ている質問は、答えるか閉じるまで（または聞き返しの制限時間が来るまで）残りますが、そのあとから届いた答えは捨てられます。サーバーごとの数字（要求、承諾、辞退、エラー）も記録されます。

## MCP イベント（試験中） {#mcp-events-experimental}

MCP サーバーの中には、向こう側で何か起きたとき（新しいメールが届いた、障害が起きた、フィードに新しい項目が出た）に、
エージェントへ知らせられるものがあります。使うのは
[MCP イベントの設計案](https://github.com/modelcontextprotocol/experimental-ext-triggers-events/blob/main/docs/design-sketch-proposal.md)にある `events/*` のメソッドです。
この提案はまだワーキンググループの草案の段階です。Hermes が実装しているのは、そのうち **webhook** で届ける方式です。
サーバーが出来事を 1 件ずつゲートウェイの [webhook の受け口](/hermes/docs/user-guide/messaging/webhooks/)へ POST し、
1 件ごとに、ほかの webhook のルートと同じようにエージェントの実行が始まります。

サーバーごとに有効にし、webhook の受け口の公開 HTTPS アドレスを Hermes に教えてください（サーバーは
暗号化しない HTTP の呼び戻し先を受け付けないので、ポート 8644 の手前に TLS を終端するリバースプロキシかトンネルを置きます）。

```yaml
mcp_servers:
  ambush:
    url: "https://example.com/mcp"
    events: true          # registers the event utility tools for this server

platforms:
  webhook:
    enabled: true
    extra:
      public_url: "https://hermes.example.com"
```

これで、そのサーバーに補助の道具が 3 つ増えます。

- `list_event_types`: サーバーが出している出来事の種類と、それぞれへの今の購読
- `subscribe_event`: 出来事の引数、届いたときに何をするか
  （`instructions`、2000 文字まで）、各実行の結果をどこへ送るか（`deliver`、
  `deliver_chat_id`）を指定して購読します。購読は人の見ていないところでエージェントを動かすので、
  1 件ごとに承認を求められます。承認の画面には、指示文と送り先が省略なしで出ます。
- `unsubscribe_event`: 購読をやめます

購読は 1 件ずつ、その場で作る webhook のルートとして保存されます（`hermes webhook list` で見えます）。ルートごとに
`whsec_` の署名用の秘密の値が付きます。サーバーから得た許可と、再送の位置を示すカーソルは、その横の
`mcp_event_subscriptions.json` に置かれます。そのため、ルート自体が変わるのは、指示文や送り先を変えて
購読し直したときだけです。Hermes はサーバーからの署名付きの確認の問いかけに答え、出来事を
`eventId` で重複なしにし、MCP の接続がつながっている間は、サーバーが認めた期限が切れる前に購読を更新します
（つなぎ直すたびにも更新します）。`lazy: true` や
`idle_timeout_seconds` を使うと接続が常にあるわけではないので、次につながって購読し直すまでの間、
購読が切れることがあります。サーバーが更新を
決定的に断った場合（権限の取り消し、出来事の種類の廃止、引数が無効になった）はルートを消します。それ以外の
失敗は、間を空けながら再試行します。webhook のダッシュボードでルートを止めると
購読は期限切れのまま放っておかれ、戻すと購読し直します。サーバーが購読を終わらせた場合は、
Hermes がルートを消し、`deliver` の送り先に知らせます。出来事が届くのは
`hermes gateway run` が動いている間だけです。出来事の中身は省略されずに実行へ渡ります。1 回の道具の結果に
収まらない大きさ（100,000 文字超）のときは、冒頭などの抜粋と、全体を収めたファイルのパスに置き換わります。出来事の中身は外から来たデータなので、イベントによる実行は
ほかの webhook のルートと同じ制限付きの組み込みの道具と、有効にしてある MCP サーバーを使います（MCP サーバーを制限する方法は[ルートごとの道具の組み合わせ](/hermes/docs/user-guide/messaging/webhooks/#per-route-toolsets)を見てください）。制限は `platform_toolsets.webhook` に設定してください。同じ出来事をもう一度購読するとルートが書き直され、そこに手で足した `toolsets` のキーは消えます。そこで `no_mcp` を使っている場合、`hermes tools` で webhook の道具を変えるとそれが消えるので、変更したあとに書き足してください。
受け口のルートごとの回数制限（`platforms.webhook.extra.rate_limit`、既定は 1 分に 30 回）は
出来事の配達にもかかります。サーバーは断られた配達を再送しないことがあるので、頻繁に起きる出来事の種類では
上げておいてください。

まだ対応していないもの: `poll` と `push` で届ける方式と、`gateway.multiplex_profiles` の下にある
2 つ目以降のエージェントからの購読。

## Hermes 自身を MCP サーバーとして動かす {#running-hermes-as-an-mcp-server}

Hermes 自身が MCP サーバーに**なる**こともできます。Claude Code、Claude Desktop、Cursor、Codex など、どの MCP クライアントからでも、メッセージの会話を並べて読む、新しいメッセージを待つ、Hermes がつながっているすべてのサービスにメッセージを送る、といったことができ、必要なら Hermes 自身の Web、ブラウザー、画像の読み取り、画像生成、スキル、読み上げ（TTS）の道具も呼べます。これは公式の **mcp-serve** プラグインとして配られています。

```bash
hermes plugins install mcp-serve
```

```json
{
  "mcpServers": {
    "hermes": {
      "command": "hermes",
      "args": ["mcp-serve"]
    }
  }
}
```

以前は `hermes mcp serve` として組み込まれていました。`"args": ["mcp", "serve"]` と設定してある MCP クライアントは、これを `["mcp-serve"]` に書き換えてください。道具の名前と引数は変わりません。今 `hermes mcp serve` を実行すると、新しい書き方と導入のコマンドが表示されます。道具の一覧、`--tools` のモード、その安全のための制限は、[プラグインの README](https://github.com/NousResearch/hermes-official-plugins/tree/main/mcp-serve) にまとめてあります。

## 関連する資料 {#related-docs}

- [Hermes で MCP を使う](/hermes/docs/guides/use-mcp-with-hermes/)
- [CLI コマンド](/hermes/docs/reference/cli-commands/)
- [スラッシュコマンド](/hermes/docs/reference/slash-commands/)
- [よくある質問](/hermes/docs/reference/faq/)
