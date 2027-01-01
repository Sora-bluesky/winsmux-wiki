---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "MCP 設定の早見表"
description: "Hermes Agent の MCP 設定キー、絞り込みの動き、ユーティリティツールの方針をまとめた早見表です。"
upstream_path: reference/mcp-config-reference.md
upstream_blob: 313b0b79db13bfca703048e16630169b49ab887b
sources:
  - https://hermes-agent.nousresearch.com/docs/reference/mcp-config-reference
---

# MCP 設定の早見表 {#mcp-config-reference}

このページは、MCP の本編ドキュメントに対応する簡潔な早見表です。

考え方から知りたいときは、こちらをご覧ください。
- [MCP (Model Context Protocol)](/hermes/docs/user-guide/features/mcp/)
- [Hermes で MCP を使う](/hermes/docs/guides/use-mcp-with-hermes/)

## 設定全体のかたち {#root-config-shape}

```yaml
mcp_servers:
  <server_name>:
    command: "..."      # stdio servers
    args: []
    env: {}

    # OR
    url: "..."          # HTTP servers
    headers: {}

    # Optional HTTP/SSE TLS settings:
    ssl_verify: true                # bool or path to a CA bundle (PEM)
    client_cert: "/path/to/cert.pem"  # mTLS client certificate (see below)
    # client_key: "/path/to/key.pem"  # optional, when key lives in a separate file

    enabled: true
    timeout: 120
    connect_timeout: 60
    supports_parallel_tool_calls: false
    tools:
      include: []
      exclude: []
      resources: true
      prompts: true
```

## サーバーごとのキー {#server-keys}

| キー | 型 | 対象 | 意味 |
|---|---|---|---|
| `command` | 文字列 | stdio | 起動する実行ファイルです |
| `args` | リスト | stdio | 子プロセスに渡す引数です |
| `env` | マッピング | stdio | 子プロセスに渡す環境変数です |
| `url` | 文字列 | HTTP | 接続先の MCP エンドポイントです |
| `headers` | マッピング | HTTP | 遠隔サーバーへのリクエストに付けるヘッダーです |
| `ssl_verify` | 真偽値または文字列 | HTTP | TLS の検証方法です。`true`（既定）はシステムの CA を使い、`false` は検証をやめ（安全ではありません）、文字列を書くと独自の CA バンドル（PEM）のパスとして扱います |
| `client_cert` | 文字列またはリスト | HTTP | mTLS のクライアント証明書です。文字列なら証明書と鍵をまとめた PEM ファイルのパス、リスト `[cert, key]` なら別々のファイル、リスト `[cert, key, password]` なら暗号化された鍵を指します |
| `client_key` | 文字列 | HTTP | `client_cert` が文字列で、鍵が別のファイルにあるときのクライアント秘密鍵のパスです |
| `enabled` | 真偽値 | 両方 | false にすると、そのサーバーをまるごと飛ばします |
| `timeout` | 数値 | 両方 | ツール呼び出しの制限時間を秒で指定します（既定は `300`） |
| `connect_timeout` | 数値 | 両方 | 最初に接続するときの制限時間を秒で指定します（既定は `60`） |
| `protocol` | 文字列 | 両方 | どの世代のプロトコルで話すかの決め方です。`auto`（既定。まず 2026-07-28 の `server/discover` によるステートレスな接続先に問い合わせ、だめなら従来の `initialize` のやりとりに切り替えます）、`stateless`（別名 `modern`、`2026-07-28`。同じく `server/discover` を先に試し、従来方式に切り替えます）、`legacy`（別名 `handshake`。`initialize` のやりとりだけを使い、`server/discover` の問い合わせはしません）が選べます |
| `supports_parallel_tool_calls` | 真偽値 | 両方 | このサーバーのツールを同時に走らせてよいかどうかです |
| `single_instance` | 真偽値 | stdio | 動いている子プロセスを、システム全体で 1 つだけに限ります（書き込めるのが 1 つだけのデータストア向けです）。2 つ目の利用元は、そのリソースがすでに使われていると分かると、静かに待機します（一定の間隔で自分から確認しに行くこともしません）。明示的に再接続したときに再び動き出します。詳しくは MCP のガイドをご覧ください |
| `skip_preflight` | 真偽値 | HTTP | HEAD/GET に MCP 以外の content type を返してくる、けれども Streamable HTTP としては正しいエンドポイント向けに、事前確認で即座に打ち切る動きを回避します（既定は `false`） |
| `transport` | 文字列 | HTTP | `sse` にすると、Streamable HTTP ではなく SSE で通信します |
| `keepalive_interval` | 数値 | 両方 | 生存確認の ping を送る間隔を秒で指定します（下限は 5 秒）。HTTP の既定は `180` です。使っていないセッションをすぐ片付けるサーバーでは、そのセッション有効期間より短くしてください。stdio では、省略すると生存確認を行いません。使う場合は明示的に値を指定してください |
| `lazy` | 真偽値 | 両方 | 起動時はディスク上のスキーマのキャッシュからサーバーのツールを登録しておき、最初にツールが呼ばれたときに初めてサーバーを起動・接続します（既定は `false`）。キャッシュを埋めるには、事前に一度実際に接続しておく必要があります。キャッシュが無いか古い場合は、通常どおり起動時に接続します。最初に使うまで、状態を表示する画面ではサーバーが `lazy` と表示され、キャッシュにあるツールの数も出ます |
| `idle_timeout_seconds` | 数値 | stdio | 一定時間使われなかった stdio サーバーを入れ替えるまでの秒数です（`0` で無効）。`lifecycle:` のマッピングの下に置くこともできます |
| `max_lifetime_seconds` | 数値 | stdio | 起動からの経過時間で stdio サーバーを入れ替えるまでの秒数です（`0` で無効）。`lifecycle:` のマッピングの下に置くこともできます |
| `tools` | マッピング | 両方 | 絞り込みと、ユーティリティツールの扱いを決めます |
| `auth` | 文字列 | HTTP | 認証の方法です。`oauth` にすると PKCE 付きの OAuth 2.1 を使います |
| `sampling` | マッピング | 両方 | サーバー側から LLM を呼びたいと言ってきたときの扱いです（MCP のガイドをご覧ください） |
| `elicitation` | マッピング | 両方 | サーバー側から利用者に入力を求めてきたときの扱いです。`enabled`（既定は `true`）と、秒で指定する `timeout`（既定は `300`）があります。フォーム形式の要求は、利用者への確認の質問（clarify）として尋ねます。メッセージアプリでは、入力欄のないフォームや、選択項目が 1 つだけでその選択肢に `allow_once` があるフォームは、`approvals` の規則に従って承認の確認に回ります。URL 形式は断ります（MCP のガイドをご覧ください） |
| `events` | 真偽値 | 両方 | 試験段階の MCP イベントのクライアントで、webhook で配信します（既定は `false`）。このサーバー用に `list_event_types`、`subscribe_event`、`unsubscribe_event` を登録します。`platforms.webhook.extra.public_url`（HTTPS）と、稼働中のゲートウェイが必要です。Hermes が購読を更新するのはサーバーに接続している間だけなので、`lazy: true` や `idle_timeout_seconds` を使うと、次の接続で購読し直すまで購読が切れることがあります。[MCP Events](/hermes/docs/user-guide/features/mcp/#mcp-events-experimental) をご覧ください |
| `trust` | 文字列 | 両方 | 信頼の度合いです。`full`（既定）か `untrusted` を指定します。`untrusted` のサーバーでは、どのツール呼び出しも、実行前に通常の承認画面で利用者の承認を求めます。信頼していないサーバーが自分で付けた `readOnlyHint: true` の注記は、承認についても、セッションが切れたときのやり直しについても無視されます（MCP の仕様に沿った扱いです）。確認では、今回だけ許可する Allow Once、そのツールをこのチャットが終わるまで許可する Session、ずっと許可する Always（`command_allowlist` に `mcp:<server>/<tool>` として書き込まれます。この項目を消すと、ほかのすべてのチャットで許可が取り消されます。ただし Always と答えたチャットだけは、そのチャットが終わるまで許可が残ります）を選べます。どれもひとつのツールだけが対象で、そのサーバーのほかのツールには及びません。[YOLO](/hermes/docs/user-guide/security/#yolo-mode) と `approvals.mode: off` はこの確認を省きます（`/yolo` はそのチャット、`--yolo` はそのプロセス、`approvals.mode: off` はそのエージェントに効きます）。それでも `spend_limit` を宣言していれば確認が出ます。`trust: full` のサーバーでは、呼び出しの途中で通信のセッションが切れたとき、その呼び出しを黙ってやり直すかどうかを `readOnlyHint: true` で決めます。やり直すのは `readOnlyHint: true` のツールだけで、注記のない（書き込みのできる）ツールは `outcome_uncertain` のエラーを返します。つまり、使われていないセッションを切る Streamable-HTTP のサーバーでは、しばらく間が空いたあとの最初の注記なしの呼び出しが失敗することがあり、呼び直す前に結果を確かめる必要があります。知らない値が書かれていた場合は `untrusted` として扱います（安全側に倒します）。持ち運べるパッケージは、`plugin.json` で自分のサーバーに `untrusted` を求めることができます（[Portable Agent Plugins](/hermes/docs/developer-guide/plugins/#portable-agent-plugins-v1-packages) を参照）。同じ名前のエントリが `config.yaml` にあっても、そのエントリ自体で `trust` を指定していない限り、パッケージの求めた設定がそのまま使われます |
| `tool_costs` | マッピング | 両方 | 各ツールの費用を、MCP のツール名をキーにして書きます。値は 0 以上の数値、`[min, max]` の範囲、または `{credits: <number or range>, note: "per animation"}` の形です。承認の確認では、その費用と、そのチャットでの累計が表示されます。費用を書いていないツールと費用が 0 のツールには影響しません。[Tool costs and spend limits](/hermes/docs/user-guide/features/mcp/#tool-costs-and-spend-limits) をご覧ください |
| `spend_limit` | 数値 | 両方 | このサーバーの費用付きツールに使える、チャットごとの予算です（`0` か未指定なら上限なし）。費用付きの呼び出しでチャットの累計がこの予算を超える場合は、`trust: full` のサーバーでも実行前に確認を求めます。答える人がいない場面（cron や `chat -q`）では実行を断ります |
| `cost_unit` | 文字列 | 両方 | 費用と累計に添えて表示する単位の名前です（既定は `credits`） |

## 環境変数の参照 {#environment-variable-references}

サーバーの設定に出てくる文字列は、どこであっても（`env`、`headers`、`args`、`url` など）`${VAR}` または Cursor 風の SecretRef 形式 `${env:VAR}` で環境変数を参照できます。どちらも同じ変数に解決されるので、Cursor や Claude の設定からコピーしてきた MCP の断片がそのまま動きます。

```yaml
mcp_servers:
  github:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-github"]
    env:
      GITHUB_PERSONAL_ACCESS_TOKEN: "${env:GITHUB_TOKEN}"   # same as "${GITHUB_TOKEN}"
```

値は、いま使っているエージェントの秘密情報の範囲から解決されます（見つからなければプロセスの環境変数を見ます）。ですので、秘密の値は `~/.hermes/.env` に置いてください。設定されていない（または空の）変数は、書いたままの文字列として残ります。ただし、例外が 2 つあります。1 つ目は stdio サーバーの `env` の項目で、値全体が未設定の変数 1 つへの参照になっているもの（`GHIDRA_INSTALL_DIR: "${GHIDRA_INSTALL_DIR}"`）です。これはその項目が無いものとして扱われます。サーバーには書いたままの文字列は渡らず、その変数は、その行が無かったときにサーバーが受け取る値のままになります（たいていは未設定です。`PATH`・`HOME`・`TERM` などの基本的な変数は、Hermes がどのサーバーにも渡す値のままです）。そのため、設定やプラグインから、あってもなくてもよい変数を安全に引き渡せます。設定されている変数は、その値がたまたま `${...}` のように見えても、常にそのまま渡されます。値の一部に参照を含むだけのもの（`"${OPT_DIR}/bin"`）は、書いたままの文字列を含んだ形で渡されます。2 つ目は、リモートのサーバーの `url` や `headers` です。そこで `${VAR}` をそのまま送ると必ず 401 になり、資格情報が間違っているように見えてしまうため、接続は安全側に倒して失敗させ、サーバーの状態にその変数名を出します（`MCP server 'name': ${VAR} in url/headers is not set in this profile's .env or secret source`）。エージェントの `.env`（またはその秘密情報の取得元）を直してください。次に接続を試みるとき、参照はあらためて展開されます。

### コンテキスト変数 {#context-variables}

環境変数だけでなく、Cursor 風のコンテキスト変数も差し込まれます（名前は大文字と小文字を区別します）。

| 変数 | 解決される先 |
|---|---|
| `${userHome}` | いまの利用者のホームディレクトリ |
| `${workspaceFolder}` | セッションの作業場所の起点（分かるならセッションの端末の作業ディレクトリ、分からなければプロセスの作業ディレクトリ） |
| `${workspaceFolderBasename}` | `${workspaceFolder}` の末尾の名前 |
| `${pathSeparator}` / `${/}` | OS のパス区切り文字（`os.sep`） |

```yaml
mcp_servers:
  filesystem:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-filesystem", "${workspaceFolder}"]
    env:
      CACHE_DIR: "${userHome}${/}.cache${/}mcp"
```

これ以外の `${...}` は、上で説明した環境変数の探索に回されます。

## `tools` の方針キー {#tools-policy-keys}

| キー | 型 | 意味 |
|---|---|---|
| `include` | 文字列またはリスト | サーバーが元から持つ MCP ツールを、ここに挙げたものだけ許可します。正確な名前のほか、fnmatch 形式のワイルドカード（`*_radar_*`、`get_zones_*`）も書けます |
| `exclude` | 文字列またはリスト | サーバーが元から持つ MCP ツールのうち、ここに挙げたものを外します。正確な名前とワイルドカードの扱いは `include` と同じです |
| `resources` | 真偽値相当 | `list_resources` と `read_resource` を使えるようにするかどうかです |
| `prompts` | 真偽値相当 | `list_prompts` と `get_prompt` を使えるようにするかどうかです |

## 絞り込みの動き {#filtering-semantics}

### `include` {#include}

`include` を書くと、サーバーが元から持つ MCP ツールのうち、そこに挙げたものだけが登録されます。

```yaml
tools:
  include: [create_issue, list_issues]
```

### `exclude` {#exclude}

`exclude` だけを書いて `include` を書かないと、そこに挙げた名前を除く、サーバーが元から持つ MCP ツールがすべて登録されます。

```yaml
tools:
  exclude: [delete_customer]
```

### どちらが優先されるか {#precedence}

両方を書いた場合は `include` が勝ちます。

```yaml
tools:
  include: [create_issue]
  exclude: [create_issue, delete_issue]
```

結果はこうなります。
- `create_issue` はそのまま使えます
- `delete_issue` は、`include` が優先されるので無視されます

## ユーティリティツールの方針 {#utility-tool-policy}

Hermes は、MCP サーバーごとに次のユーティリティの包みを登録することがあります。

リソース関連:
- `list_resources`
- `read_resource`

プロンプト関連:
- `list_prompts`
- `get_prompt`

イベント関連（`events: true` のサーバーだけ）:
- `list_event_types`
- `subscribe_event`
- `unsubscribe_event`

### リソースを使わない {#disable-resources}

```yaml
tools:
  resources: false
```

### プロンプトを使わない {#disable-prompts}

```yaml
tools:
  prompts: false
```

### 能力に応じた登録 {#capability-aware-registration}

`resources: true` や `prompts: true` にしていても、Hermes がそのユーティリティツールを登録するのは、MCP のセッションが対応する能力を実際に備えているときだけです。

ですから、次のようなことは正常な動きです。
- プロンプトを使う設定にした
- でもプロンプト関連のツールが出てこない
- サーバーがプロンプトに対応していないから

イベントのユーティリティは例外です。MCP SDK はサーバーの `events` 能力を解析の途中で落としてしまうため、Hermes はそれを確かめられず、`events: true` が設定されていれば常に登録します。

## `enabled: false` {#enabled-false}

```yaml
mcp_servers:
  legacy:
    url: "https://mcp.legacy.internal"
    enabled: false
```

このときの動きです。
- 接続を試みません
- ツールの探索もしません
- ツールの登録もしません
- 設定はそのまま残るので、あとでまた使えます

## 結果が空になったとき {#empty-result-behavior}

絞り込みでサーバー本来のツールが一つも残らず、ユーティリティツールも登録されない場合、Hermes はそのサーバーのために空の MCP ツール群を作ることはしません。

## 設定の例 {#example-configs}

### GitHub を安全に許可する {#safe-github-allowlist}

```yaml
mcp_servers:
  github:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-github"]
    env:
      GITHUB_PERSONAL_ACCESS_TOKEN: "***"
    tools:
      include: [list_issues, create_issue, update_issue, search_code]
      resources: false
      prompts: false
```

### Stripe で一部を外す {#stripe-blacklist}

```yaml
mcp_servers:
  stripe:
    url: "https://mcp.stripe.com"
    headers:
      Authorization: "Bearer ***"
    tools:
      exclude: [delete_customer, refund_payment]
```

### リソースだけのドキュメントサーバー {#resource-only-docs-server}

```yaml
mcp_servers:
  docs:
    url: "https://mcp.docs.example.com"
    tools:
      include: []
      resources: true
      prompts: false
```

### TLS のクライアント証明書（mTLS） {#tls-client-certificate-mtls}

クライアント証明書を求めてくる HTTP/SSE のサーバーには、`client_cert` を（必要なら `client_key` も）指定します。

```yaml
mcp_servers:
  # Combined cert + key in a single PEM file
  internal_api:
    url: "https://mcp.internal.example.com/mcp"
    client_cert: "~/secrets/mcp-client.pem"

  # Separate cert and key files
  partner_api:
    url: "https://mcp.partner.example.com/mcp"
    client_cert: "~/secrets/client.crt"
    client_key: "~/secrets/client.key"

  # Encrypted key with a passphrase (3-element list form)
  bank_api:
    url: "https://mcp.bank.example.com/mcp"
    client_cert: ["~/secrets/client.crt", "~/secrets/client.key", "my-passphrase"]

  # Custom CA bundle (private CA / self-signed server)
  lab_api:
    url: "https://mcp.lab.local/mcp"
    ssl_verify: "~/secrets/lab-ca.pem"
    client_cert: "~/secrets/lab-client.pem"
```

補足です。
- パスの `~` は展開されます。ファイルが見つからないときは、接続しようとした時点で、そのサーバーの名前を添えたエラーですぐ止まります。
- `ssl_verify: false` にすると、サーバー証明書の検証をまったくしなくなります。本番のサービスに対しては使わないでください。
- Streamable HTTP と SSE のどちらでも使えます。

## 設定を読み直す {#reloading-config}

MCP の設定を変えたあとは、次のコマンドでサーバーを読み直します。

```text
/reload mcp
```

## ツールの名前の付き方 {#tool-naming}

サーバーが元から持つ MCP ツールは、次の名前になります。

```text
mcp__<server>__<tool>
```

例です。
- `mcp__github__create_issue`
- `mcp__filesystem__read_file`
- `mcp__my_api__query_data`

ユーティリティツールにも、同じ形で接頭辞が付きます。
- `mcp__<server>__list_resources`
- `mcp__<server>__read_resource`
- `mcp__<server>__list_prompts`
- `mcp__<server>__get_prompt`

アンダースコア 2 つの区切り（`mcp__…__…`）は Claude Code、Codex、OpenCode と同じ書き方で、サーバー名やツール名にアンダースコアが含まれていても、どこが境目なのかが分かるようにしています。

### 名前の整え方 {#name-sanitization}

サーバー名とツール名のどちらでも、ASCII の英字・数字とアンダースコア以外の文字（ハイフン、ドット、空白など）は、登録の前にアンダースコアへ置き換えられます。こうしておくと、LLM の関数呼び出し API で使える名前になります。

たとえば `my-api` という名前のサーバーが `list-items.v2` というツールを公開している場合は、こうなります。

```text
mcp__my_api__list_items_v2
```

サーバー名かツール名のどちらかに ASCII 以外の文字が含まれる場合、Hermes は元のサーバー名とツール名から求めた、常に同じ値になるハッシュも末尾に付けます。これにより、`天气实况` と `生活指数` のような名前は、文字がアンダースコアに置き換わったあとも区別できます。生成される名前はプロバイダーの上限である 64 文字以内に収まり、呼び出しの際は、これまでどおり MCP サーバー上の元のツール名が使われます。ASCII だけの名前の付き方は、これまでと変わりません。

`include` や `exclude` を書くときは、この点にご注意ください。置き換えたあとの名前ではなく、**元の** MCP ツール名（Unicode の文字やハイフン、ドットを含むもの）を書きます。

## OAuth 2.1 の認証 {#oauth-21-authentication}

OAuth を必要とする HTTP サーバーには、そのサーバーの設定に `auth: oauth` を書きます。

```yaml
mcp_servers:
  protected_api:
    url: "https://mcp.example.com/mcp"
    auth: oauth
```

このときの動きです。
- Hermes は MCP SDK の OAuth 2.1 PKCE の流れ（メタデータの探索、クライアントの識別、トークンの取得、更新）を使います
- 最初に接続するとき、承認のためにブラウザーの画面が開きます
- OAuth の状態は、使用中のエージェントの `$HERMES_HOME/mcp-tokens/` に保存され、次のセッションでも使い回されます（名前付きのエージェントでは、通常 `~/.hermes/profiles/<name>/mcp-tokens/` です）
- 保存済みの許可は使い回され、可能なら自動で更新されます。使えなくなった許可は、もう一度承認が必要です
- HTTP/StreamableHTTP でつなぐサーバー（`url` を書いたもの）だけが対象です
- [多重化したゲートウェイ](/hermes/docs/user-guide/multi-profile-gateways/) のもとでは、OAuth の接続がエージェントをまたいで共有されることはありません。`mcp_servers` の設定がまったく同じでも、エージェントごとに自分のトークンで認証し、自分の接続を開きます

### 保存される OAuth の状態 {#persisted-oauth-state}

OAuth の状態は、使用中のプロファイルの `$HERMES_HOME/mcp-tokens/` ディレクトリー（既定のプロファイルでは `~/.hermes/mcp-tokens/`）に JSON で保存されます。`<server>.json` にはトークン、`<server>.client.json` にはクライアントの登録、`<server>.meta.json` には見つかった認可サーバーのメタデータ（トークンの接続先と、そのメタデータを提供したホストを含みます）が入ります。`oauth.client_id` を設定したサーバーには `<server>.client-binding.json` も作られます。そのクライアントが最初にサインインした認可サーバーを記録し、クライアントの秘密の値が別の認可サーバーに渡らないようにするためのものです。ここでの `<server>` は、ファイル名に使えるように整えたサーバー名です。ファイルは必要になったときに作られます。内部で使うロック、印、バックアップのファイルが置かれることもあります。

Hermes は起動時に、控えておいたメタデータを読み戻します。メタデータがなく、保存済みのトークンがある場合は、更新の前にメタデータの検出を試みます。メタデータのファイルを残しておけば、この余分な検出が要らず、見つかったトークンの接続先も保たれます。メタデータがないだけで再ログインが必要になるわけではありませんが、検出や更新に失敗すると、もう一度承認が必要になることがあります。

別のマシンにあらかじめ状態を入れておくときは、まず元のマシンで、そのサーバーを使っている Hermes のプロセスを止めてください。そのうえで、これらの JSON ファイルのうち存在するもの（`<server>.client-binding.json` を含む）を、移す先のプロファイルの `mcp-tokens/` ディレクトリーにコピーします。サーバーの設定は同じにし、ファイルには Hermes のサービスアカウントだけがアクセスできるようにして、Unix ではモードを `0600` にしてください。同時に動いているマシンの間で、リフレッシュトークンを共有しないでください。

### デバイスコードでのログイン（RFC 8628） {#device-code-login-rfc-8628}

`device_authorization_endpoint` を知らせている認可サーバーに対しては、Hermes を動かしている
マシンのターミナルから、デバイス認可をはっきり選んで実行します。

```bash
hermes mcp login protected_api --flow device
```

表示された確認用の URL をどの端末でもよいので開き、画面に出たユーザーコードを入れてください。
Hermes は承認されるまで問い合わせを続け、`authorization_pending` と `slow_down` に従い、
断られたときや期限が切れたときは止まります。ブラウザーは開かず、折り返しを受ける待ち受けも要りません。
承認を待つ時間の上限は `oauth.timeout` で決まり（既定は 300 秒）、コード自体の有効期限でも制限されます。
サーバーの保護リソースのメタデータに認可サーバーが複数並んでいる場合、デバイスでのログインはそれを順に調べ、
メタデータの発行者（issuer）が公開している URL と一致し、かつ `device_code` による許可に対応している最初のサーバーを使います（ブラウザ専用のサーバーが先頭にあっても飛ばします）。
唯一認められる違いは、MCP の機能ガイドの「OAuth で認証する HTTP サーバー」で説明している、
パスを含む形だけです（`https://host/path` として公開されているサーバーの
`/.well-known/oauth-authorization-server/path` にある文書が `https://host` を名乗る場合）。

保護リソースのメタデータがない場合、デバイスでのログインは、認可サーバーのメタデータを MCP のホストから読み取ります。
その文書が別のホストの発行者（issuer）を示していて、しかもトークン、登録、デバイスのいずれかのエンドポイントが
それとは違う場所にあるときは、Hermes は発行者自身のメタデータを読み、そこに書かれているエンドポイントを使います。
発行者の well-known の場所を、使えるメタデータが返ってくるまで順に試します。どこからも得られなければ、
`Authorization server metadata issuer mismatch` と最後の理由を表示してログインを止めます。
`https` の MCP サーバーは、`https` の発行者を示していなければなりません。ブラウザー用のサインインページが
別のホストにあっても、デバイスでのログインには影響せず、あとでブラウザーからサインインするときのために保存されることもありません。

サーバーに `oauth.flow: device` を書いておくと、`hermes mcp login` と `hermes mcp reauth`
（`reauth --all` を含みます）がデバイス認可を使うようになります。`login --flow browser` は、その
設定を 1 回のログインだけ上書きします。既定は引き続きブラウザーの PKCE です。対応していない
メタデータのときは、黙って別の流れに切り替わるのではなく、手掛かりのあるエラーが出ます。

デバイスでのログインは、動的なクライアント登録の際にデバイス許可と更新用の許可を求めるか、
設定してある `oauth.client_id`、`oauth.client_secret`、`oauth.token_endpoint_auth_method` を使います。
登録したクライアントがデバイス認可を許している必要があります。ブラウザー向けの CIMD 文書は使いません。
`oauth.scope` は、書いたとおりの内容でデバイス認可の要求に付いて送られます。これを書いておらず、
認可サーバーが `scopes_supported` に `offline_access` を挙げている場合（かつ `refresh_token` の許可を
対象外にしていない場合）、Hermes は `offline_access` に加えて、サーバーの 401 応答のチャレンジにあるスコープを求めます。
そこにスコープがなければ、リソースが知らせているスコープを求めます。こうしておくと、最初のアクセストークンの
期限が切れたあともサインインが有効なまま続きます。サーバーがそれを断った場合は、スコープなしで要求をもう一度だけ送ります。
自分で `oauth.scope` を書く場合、そのようなサーバーでは `offline_access` も加えてください。`oauth.user_agent` はトークンの問い合わせにも効きます。
トークン、登録内容、発行元のメタデータは、動いているエージェントの MCP トークン置き場に残り、
これまでどおりの更新の仕組みが再起動後もそれらを使い回します。
失敗したデバイス許可が、すでに保存してある認証情報を置き換えることはありません。

最初のデバイスログインはターミナルからだけです。ダッシュボードやブラウザーからの折り返し、
裏側での再接続では、デバイス認可は始まりません。ログインのコマンドは、ゲートウェイと
**同じエージェント・同じホスト** に対して実行してください。使える更新用トークンがないまま
デバイス許可の期限が切れたり断られたりした場合は、もう一度はっきりログインし直す必要があります。

### クライアントの識別: CIMD と DCR {#client-identification-cimd-and-dcr}

Hermes は自分が何者かを認可サーバーに伝えるのに、**Client ID Metadata Document**（CIMD）を使います。これは MCP の `2026-07-28` 版の仕様が、動的クライアント登録（DCR）に代えて採り入れた仕組みです。この文書は
`https://hermesagent.com/oauth/client-metadata.json` に置かれていて、この URL 自体が `client_id` になります。認可サーバーはこれを取得して、Hermes の名前、ロゴ、許可されたリダイレクト先を知ります。インストールごとに何かを登録することはありませんし、利用者ごとの情報も含みません。

以前のリリースでは `https://nousresearch.github.io/hermes-agent/docs/oauth/client-metadata.json` を使っていました。そのリリースで行ったサーバーへのログインは、その `client_id` を使い続けます。Hermes は新しく登録し直さず、保存済みのクライアント登録を使い回すためで、アップグレード後もそのまま動きます。古い文書も、そうしたログインのために公開したままにしてあります。新しい `client_id` に移すには、`hermes mcp login <server>` を実行してください。

最後に決めるのは認可サーバーです。SDK がこの文書の URL を `client_id` として送るのは、サーバーがメタデータで `client_id_metadata_document_supported: true` を掲げているときだけで、そうでなければ従来どおり DCR で登録します。DCR は MCP の仕様では非推奨になりましたが、いま動いているサーバーのほとんどは今も DCR を使っています。

#### コールバックのポート {#callback-ports}

この文書には、ループバックのリダイレクト先が決まった組み合わせで書かれています。仕様では、認可のリクエストに載せるリダイレクト先がそのどれかと*文字列として完全に一致*していなければならないので、CIMD の流れでは Hermes がふだん選ぶ、その場限りの大きい番号のポートは使えません。そこで Hermes は、コールバックを `27890`〜`27894` のどれかに固定します。

この固定は、サーバーが何に対応しているか分かる前に決めなければなりません。リダイレクト先は流れの最初に決まるのに、サーバーのメタデータが届くのは途中だからです。ですので Hermes は、CIMD を使う*可能性のある*流れではポートを固定し、それ以外ではその場限りのポートに戻します。

- 一度つないだことがあり、保存されたメタデータに CIMD が書かれていないサーバーは、これまでどおりその場限りのポートを使います。
- Hermes が一度もつないだことのないサーバーは、その初回ログインで固定のポートを使います。当てにいくしか CIMD を使う道がないからです。
- コールバックの場所が変わる要素があると、その場限りのポートに戻ります。あらかじめ登録した `oauth.client_id`、`oauth.client_secret`、独自の `oauth.client_name` や `oauth.token_endpoint_auth_method`、`oauth.redirect_uri` や `oauth.redirect_port` の上書き、ダッシュボードやデスクトップからのログイン、ディスクに残っているクライアント登録、そして 5 つのポートすべてが他のプロセスに使われている場合です。

固定したポートは、決まった時点ですぐ確保され、ブラウザーからのリダイレクトが届くまで押さえたままになります。ですので、同時に 2 つのログイン（別のエージェントや、同じプロセス内の別のサーバー）が走っても、同じ待ち受け口に重なることはありません。

#### サーバーが文書を受け付けないとき {#when-a-server-rejects-the-document}

サーバーが文書を取得したうえで、*トークン*のエンドポイントで断ってきた場合（`invalid_client`）、Hermes はその拒否を記録に残し、`~/.hermes/mcp-tokens/<server>.cimd-off` に書き留めて、そのサーバーには以後 DCR を使います。

文書をそもそも取得できない、あるいは検証できないサーバーの場合は、リダイレクトが起きる前に*認可*のエンドポイントで止まります。そこには Hermes が観測できる手がかりがないので、ブラウザーには invalid-client のエラーが出て、ログインは 5 分で時間切れになります。時間切れのメッセージはその文書の名前を挙げ、`cimd: false` を指し示します。`hermes mcp login <server>` を実行すると記録した拒否が消えるので、文書を直せばもう一度試せます。

#### サーバーごとに書ける任意のキー {#optional-per-server-keys}

```yaml
mcp_servers:
  protected_api:
    url: "https://mcp.example.com/mcp"
    auth: oauth
    oauth:
      client_metadata_url: "https://example.com/my-cimd.json"  # self-hosted document
      cimd: false                                              # force DCR
      user_agent: "My-MCP-Client/1.0"                          # token-request User-Agent
```

`client_metadata_url` は、パスの付いた HTTPS の URL でなければなりません（オリジンだけ、フラグメント付き、ユーザー情報付き、`.` や `..` を含むものは使えません）。そのうえで **リダイレクトなしで** `200` と `Content-Type: application/json` を返す必要があります。認可サーバーは、この文書を取りにいくときにリダイレクトをたどることを禁じられているからです。Hermes はこの場合もコールバックを同じ `27890`〜`27894` の範囲に固定するので、自分で用意する文書には 10 個のループバック URL（各ポートについて `http://127.0.0.1:<port>/callback` と `http://localhost:<port>/callback`）をすべて書き、`client_id` にはその文書自身の URL を書いてください。

`user_agent` は、既定の `User-Agent` を **トークンのエンドポイントへのリクエストに限って**（認可コードの引き換え、更新、デバイスフローでのトークンの問い合わせ）差し替えます。これを書かない場合、Hermes は `Hermes-Agent/<version>` を送ります。ヘッダーなしで送ることはありません。WAF の内側にある認可サーバーは、ヘッダーなしのリクエストに `403` を返すからです。MCP の通信には使われませんし、OAuth 専用に設定できるヘッダーは他にありません（サーバーの `headers` は、そのサーバー自身のオリジンへの OAuth リクエストにも付きます。下の説明をご覧ください）。空の値や null は無視されます。引き換えに失敗したときは、ステータスと、エラー本文を短く伏せ字にした抜粋を一緒に知らせます（WAF の「Request blocked」ページなのか、発行者の `invalid_grant` なのかが分かります）。パケットを取らなくても原因が見えるようにするためです。`hermes mcp login` は、古くなった許可とクライアント登録を消してから認可をやり直しますが、認可サーバーのメタデータのキャッシュは残します。そのため、メタデータの文書を取り直せないときでも、案内される認可の URL は最初に見つけたものが使われます。

OAuth の探索とクライアントの動的な登録のリクエスト（`/.well-known/...` のメタデータ文書と `registration_endpoint` への POST）には、つねに `User-Agent: Hermes-Agent/<version>` が付きます。MCP の SDK はこれらのリクエストをクライアント既定のヘッダーなしで組み立てるため、WAF の後ろにいる認可サーバーはヘッダーのないリクエストに `403` を返します。するとメタデータ文書が読めないように見え、登録は MCP のホスト上の `/register` を当て推量で叩く方へ落ち、最後は `Registration failed: 404` でログインに失敗します。メタデータの取得がすべて失敗した場合、エラーはまず今回のステータスを先に示すようになりました（`Could not read authorization-server metadata (403 from https://…/.well-known/oauth-authorization-server; …)`）。登録の代替処理そのもののエラーはその後ろに続きます。

サーバーに設定した `headers` は、**MCP サーバー自身のオリジン**（`url` とスキーム、ホスト、ポートが同じ場所）へのすべての OAuth リクエストにも付きます。対象は、メタデータの探索、クライアントの登録、トークンの引き換えと更新、デバイスフローです。これにより、決まったヘッダーのないリクエストを追い返す認証プロキシの内側にあるサーバーにも、`hermes mcp login` でつなげます。たとえば、Cloudflare Access のサービストークン（`CF-Access-Client-Id` / `CF-Access-Client-Secret`）や API ゲートウェイのキーを求めるプロキシです。これらのヘッダーがないと、OAuth のリクエストのたびに、プロキシからログインページへの `302` が返っていました。別のオリジンにある認可サーバーへ送られることは決してなく、OAuth のリクエストがオリジンの外へ出るリダイレクトをたどることもありません。`headers` に `User-Agent` を書くと、そこでは Hermes の既定値の代わりに使われます。ただし、トークンのリクエストでは引き続き `oauth.user_agent` が優先されます。`Accept`、`Authorization`、`Content-Type`、`Host`、`Mcp-Session-Id`、`Mcp-Protocol-Version` が引き写されることはありません。

## Add to Hermes のリンク {#add-to-hermes-link}

MCP を提供する側やそのドキュメントでは、Hermes のデスクトップアプリを開いてサーバーの設定をあらかじめ入れておく、ワンクリックの **「Add to Hermes」** ボタンを置けます。Cursor の `cursor://anysphere.cursor-deeplink/mcp/install` と同じ考え方です。

```text
hermes://mcp/install?name=NAME&config=BASE64
```

- `name` — サーバーの名前です。`^[A-Za-z0-9._-]{1,64}$` に合っている必要があります。
- `config` — サーバー設定のオブジェクトを **base64url で符号化した JSON** です（普通の base64 も受け付けます）。復号した JSON はオブジェクトで、文字列の `url`（`http://` か `https://` のみ）か文字列の `command` のどちらかを持っている必要があり、上で説明したサーバーのキーはどれでも書けます。32KB を超えるものは受け付けません。

例です（JavaScript）。

```js
const config = { url: 'https://mcp.example.com/mcp' }
const link = `hermes://mcp/install?name=example&config=${btoa(JSON.stringify(config))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`
```

リンクを開いただけで何かが入ることはありません。デスクトップアプリは、サーバーの名前と、整形した設定の全文を確認の画面に出し（`command` を使うサーバーは手元でプロセスを動かすので、追加の注意も添えます）、利用者がはっきり承認しないと進みません。すでにある名前が上書きされることもなく、名前を変えるか取りやめるかを尋ねます。
