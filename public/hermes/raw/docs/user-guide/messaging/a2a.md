---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "A2A（エージェント間連携）"
description: ""
upstream_path: user-guide/messaging/a2a.md
upstream_blob: a22468bdf54e40b210247587877fbaeb30d967a6
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/a2a
---

# A2A（エージェント間連携） {#a2a-agent-to-agent}

[A2A](https://a2a-protocol.org) は、独立した AI エージェント同士がやり取りするためのオープンな Agent2Agent プロトコル（v1.0、Linux Foundation が運営）です。Hermes の A2A プラグインは **双方向** に働きます。自分のエージェントがほかの A2A エージェントをツールとして呼べますし、ほかのエージェントが HTTP 経由で自分の Hermes にタスクを送ることもできます。

A2A に対応した相手なら何とでもつながります。別の Hermes、LangChain、CrewAI、Google ADK のエージェント、公式の `a2a-sdk` で作られたものなど、どれでも構いません。

## A2A を使う場面 {#when-to-use-a2a}

- **マシンをまたいだ Hermes 同士** — 手元のエージェントからサーバー上の Hermes へ仕事を渡す、あるいはその逆。それぞれが自分の記憶、ツール、認証情報を持ったまま連携できます。
- **専門のエージェントに任せる** — Agent Card に `web_search`/`research`/`coding` といったスキルを掲げている相手を、会話の途中で見つけて呼び出せます。
- **呼び出される側になる** — 自分の Hermes を公開して、ほかのフレームワークのエージェントからタスクを送れるようにします。

**同じマシンの中** で複数のエージェントを動かしたい場合は、[委任](/hermes/docs/user-guide/features/delegation/)（プロセス内のサブエージェント）や [かんばんボード](/hermes/docs/user-guide/features/kanban/)（複数のエージェントで使う永続的な作業キュー）のほうが向いています。A2A は、プロセス・マシン・フレームワークの境界を越えるためのものです。

## 有効にする {#enable}

```bash
hermes gateway setup      # pick A2A
```

あるいは `~/.hermes/config.yaml` に書きます。

```yaml
gateway:
  platforms:
    a2a:
      enabled: true
      extra:
        port: 9900
```

呼び出す側のツールは `a2a` ツールセットとして同梱されていますが、**既定では無効** です。プラットフォームごとに有効にします。

```bash
hermes tools enable a2a --platform cli        # CLI/TUI sessions
hermes tools enable a2a --platform telegram   # or any messaging platform
hermes tools enable a2a --platform a2a        # let inbound A2A tasks call peers (agent chaining)
```

これらのツールは、受信側のプラットフォームを有効にしていなくても、CLI、TUI、ゲートウェイ、定期実行のどのプロセスでも使えます。

## 呼び出す側: ほかのエージェントを使う {#outbound-calling-other-agents}

`a2a` ツールセットを有効にすると、エージェントは次のツールを使えるようになります。

| ツール | 何をするか |
|---|---|
| `a2a_discover(url)` | 相手の Agent Card を取得して要約する |
| `a2a_call(agent, message, context_id?)` | タスクを送って返事を受け取る。`context_id` を使えば複数回のやり取りもできる |
| `a2a_list()` | 設定済みの相手、保存された会話、指標を表示する |
| `a2a_history(context_id)` | 保存された A2A の会話を呼び戻す |
| `a2a_orchestrate(capability, message, mode?)` | ある能力を掲げているすべての相手にタスクを投げる（`all` / `first` / `best`） |

知っている相手を `config.yaml` に書いておきます。

```yaml
a2a_agents:
  researcher:
    url: "http://research-box.local:9900"
    auth: { type: bearer, token: "..." }
    timeout: 120
    capabilities: [web_search, research]
```

あとは *「researcher のエージェントに、今日の arXiv の投稿をまとめてもらって」* のように頼むだけです。URL を直接指定することもできます。`a2a_call` は A2A のエンドポイントであれば何でも受け付けます。

## 受ける側: 呼び出せる存在になる {#inbound-being-callable}

プラットフォームを有効にすると、Hermes は次を提供します。

- **Agent Card** を `GET /.well-known/agent-card.json` で（v1.0 の正式なパス。従来の `agent.json` も応答します）。ここでエージェントの名前、スキル（有効なツールセットから導かれます）、認証の要件を掲げます。
- **JSON-RPC 2.0** を `POST /` で。v1.0 の正式なメソッド（`SendMessage`、`SendStreamingMessage`、`GetTask`、`ListTasks`、`CancelTask`、`SubscribeToTask`、プッシュ通知設定の作成・取得・更新・削除）に加えて、1.0 より前のパス形式の別名（`message/send` など）も使えます。
- **SSE のストリーミング** を `SendStreamingMessage` で。仕様どおりに JSON-RPC で包んだフレームを返します。
- **プッシュ通知**（Webhook）を、時間のかかるタスク向けに。HMAC-SHA256 で署名されます。

受け取ったタスクは **稼働中のゲートウェイのセッション** へ差し込まれます。ほかのチャンネルを担当しているのと同じエージェント、同じ記憶、同じツールが処理し、最終的な返事がタスクの結果として呼び出し元へ返ります。会話は A2A の `contextId` で紐づくので、相手は何度かやり取りを続けられます。呼び出し元が指定する `contextId` に使えるのは、ASCII の英字、数字、`-`、`_` だけです（UUID や、このサーバーが発行する ID は条件を満たします）。それ以外の文字を含むものは拒否されます。

相互運用性は、公式の Python 版 `a2a-sdk` に対して検証されています（カードの解決、`SendMessage`、ストリーミング）。

## 所有者の切り替え後に転送されたエージェントのセッション {#forwarded-profile-sessions-after-the-ownership-cutover}

ローカルの別のエージェントへ転送すると、いまはそのエージェントのゲートウェイの所有者へ送られます。
代わりに `hermes chat` のプロセスを立ててセッションのデータベースへ書き込む、という予備の経路はありません。
新しく転送された会話は、エージェント、テナント、認証済みの相手、コンテキスト ID をそのまま
所有者との紐づけに残します。

過去に転送されたセッションは、タイトルから安全に見分けることができません。
以前のアダプターは `a2a-{agent}-{sanitized-context}` という名前を使い、相手とテナントの
情報を残していませんでした。そのため `ctx/exact` と `ctx-exact` のように別々のコンテキストが、
たとえ相手が違っても、すでに1つの会話記録を共有している場合があります。会話の JSONL ログも
情報の欠けるファイル名を使っており、この情報を完全には残していません。ユーザーのメッセージ本文に
書かれた相手の名前は、所有者を示す情報にはなりません。

このため、過去のタイトルと一致した場合は `runtime_coordination_required` を返します。
無関係かもしれない履歴に相手をつないだり、黙って代わりのセッションを始めたりはしません。
過去のセッション ID、タイトル、メッセージはそのまま残ります。CLI の一般的な再開操作でも、
この拒否は回避できません。

**過去に転送されたこれらのセッションを自動で移行する機能には、まだ対応していません。**
復旧するには、セッションとエージェント・テナント・相手・コンテキストの紐づけを正確にどうするか、
ローカルの所有者が明示的に決める必要があります。すでに混ざってしまった会話記録では特にそうです。
起動方針についての明示的な判断も必要です。過去の行にはモデルと一部のモデル設定が残っていても、
元の作業ディレクトリ、システムプロンプト、固定されたツール・設定の方針がそろっていないことがあります。
タイトルの一致や現在のエージェントの設定から、以前の書き込み側が保存しなかった情報を取り戻すことはできません。
いまのところ対応済みの移行コマンドはありません。所有者の確認をすり抜けるために、タイトルを変えたり
データベースの行を編集したりしないでください。

## セキュリティの考え方 {#security-model}

既定で安全側に倒し、緩めるときは必ず明示的に設定します。

- **トークンがなければ localhost だけ。** サーバーは `127.0.0.1` を待ち受けます。外部へ公開するには、ベアラートークン **と** 明示的な `A2A_HOST` の両方が必要です。トークンがない場合は、ブラウザーから送られた POST（`Origin` ヘッダー付き、クロスサイトの `Sec-Fetch-Site` 付き、または JSON 以外の `Content-Type`）も拒否するので、同じマシンで開いている Web ページからタスクを送り込まれることはありません。JSON を POST するローカルのエージェントや SDK には影響しません。ただし Linux では、ゲートウェイと同じ OS ユーザーか root として動いていることが条件です（次の項目を参照）。そうでない場合はトークンを設定してください。
- **トークンがなければ自分の OS ユーザーだけ（Linux）。** `127.0.0.1` にはマシン上のどのアカウントからでも到達できます。そのため Linux のサーバーは、トークンがない場合、ゲートウェイを動かしている OS ユーザー（または root）が所有する接続だけを受け付け、所有者を調べられない接続は拒否します。専用のアカウントで動くローカルのリバースプロキシ（ディストリビューションの `nginx` や `caddy`）も拒否されるので、`A2A_BEARER_TOKEN` か `A2A_PEER_TOKENS` を設定してください。macOS と Windows には、ローカル接続の所有者を特権なしで調べる方法がないため、サーバーは引き続きローカルからの呼び出しをすべて受け付け、起動時に警告をログへ記録します。ほかの人もログインするマシンでは、トークンを設定してください。
- **ゲートウェイの許可リストは適用されません。** A2A の呼び出し元に対しては、`A2A_ALLOWED_USERS`、`GATEWAY_ALLOWED_USERS`、ペアリングのいずれも参照されません。ダッシュボードの Channels のチェックも、A2A のアクセス状況を示すものではありません。アクセスの可否は、上で説明したトークンの設定と、トークンを設定している場合は `A2A_TRUSTED_PEERS`（`A2A_ALLOW_ALL_USERS=true` を設定するとそちらが優先されます）で決まります。トークンがない場合は `A2A_TRUSTED_PEERS` も参照されません。`A2A_ALLOWED_USERS` に書いても、誰にも権限は与えられません。プラグインが A2A の会話でターンを開始できるようにするには、呼び出し元（相手ごとのトークンの名前、それがなければ `ip:<address>`）を `platforms.a2a.extra.allow_from` に書きます。`GATEWAY_ALLOWED_USERS` のリストを使っている場合は、そちらに書いても構いません。
- **相手ごとのトークン** — `A2A_PEER_TOKENS="alice:tok1,bob:tok2"` のように相手ごとに認証情報を分けられます。認証された名前がレート制限、信頼度、監査の基準になり、タスクと会話の所有者にもなります。別の相手が `GetTask`/`CancelTask`/`SubscribeToTask` を呼ぶと「タスクが見つからない」と返り、`ListTasks` にも一切表示されず、その相手の `contextId` を指定したメッセージは拒否されます。共有の `A2A_BEARER_TOKEN` を使う呼び出し元（または localhost だけのモード）は、1 つの共用の範囲を分け合います。所有者を記録するようになる前の会話や、名前付きの相手を設定していない間に記録された会話には、所有者がいません。名前付きのトークンを設定したあとは、その会話に最初に送信した呼び出し元が所有者になります。共有トークンの呼び出し元も例外ではありません。
- **プロンプトインジェクションの遮断** — 受け取ったテキストは選別され、信頼できない相手からの入力として扱われます。外部の相手が運用者向けのスラッシュコマンドを実行することはできません。
- **`@` の参照は文字のまま** — 相手から届いたテキストにある `@` のコンテキスト参照は展開されません。ゲートウェイがファイル、フォルダー、git、URL の内容を添付することはありません。
- **送信時の伏せ字化** — 返信からは、認証情報らしい文字列（API キー、JWT、トークン）が取り除かれます。
- **相手への呼び出しは設定したオリジンにとどまる** — 相手の Agent Card が選べるのは、`a2a_agents` の URL と同じスキーム、ホスト、ポートの上での RPC のパスとテナントです。別のオリジンを示すカードは、リダイレクトの先の別のホストから配られたものも含めて、警告を出して無視され、呼び出しは設定した URL へ送られます。相手の RPC エンドポイントがそちらにある場合は、カードが示すオリジンを `url:` に指定してください。
- **稼働状況のカウンターにはトークンが必要** — トークンを設定している場合、`GET /metrics` は、リクエストに `Authorization: Bearer <token>` が付いていなければ `401` を返します。そのため、これを読み取る監視ツールはトークンを送る必要があります。`GET /health` は、稼働しているかどうかを確認できるように、これまでどおりトークンなしでも応答します。
- **監査ログ** — やり取りはすべて `~/.hermes/a2a_audit.jsonl` に追記されます。
- **ループ防止** — コンテキストごとにターン数の上限があり、2 つのエージェントが延々と応酬するのを止めます。
- **相手の Agent Card の署名**（A2A v1.0 §8.4） — `A2A_TRUSTED_SIGNERS` に信頼する公開鍵の JWKS を設定するまでは無効です。設定すると、そのどの鍵でも署名を検証できない相手のカードは、`a2a_discover`、`a2a_call`、`a2a_orchestrate` で拒否されます。ただし、カードを乗っ取った攻撃者は署名ごと取り除くこともできます。そのため、署名のないカードや取得できないカードも拒否したい場合は `A2A_REQUIRE_CARD_SIGNATURE=true` を設定してください。これを設定しなければ、署名のないカードはそのまま受け入れられます。

## 設定の早見表 {#configuration-reference}

| 環境変数 | 既定値 | 意味 |
|---|---|---|
| `A2A_PEER_TOKENS` | _(未設定)_ | 相手ごとの認証情報 `name:token,…`（こちらを推奨） |
| `A2A_BEARER_TOKEN` | _(未設定)_ | 共有のトークン。相手の識別は呼び出し元 IP に頼ることになります |
| `A2A_HOST` | `127.0.0.1` | 待ち受けるホスト。トークンを設定したときだけ広げられます。`::1` や `::` のような IPv6 の表記も、そのままでも角かっこ付き（`[::1]`）でも使えます |
| `A2A_PORT` | `9900` | 受信用のポート |
| `A2A_AGENT_NAME` | ホスト名から生成 | Agent Card に載せる名前 |
| `A2A_PUBLIC_URL` | _(未設定)_ | カードに掲げる、実際につながる URL（リバースプロキシや k8s 向け） |
| `A2A_TRUSTED_PEERS` | _(未設定)_ | 認証済みの識別名の許可リスト |
| `A2A_ALLOW_ALL_USERS` | `false` | 認証さえ通れば誰でも許可します（開発時のみ） |
| `A2A_RATE_LIMIT` | `60` | 識別名ごとの 1 分あたりのリクエスト数 |
| `A2A_MAX_PINGPONG_TURNS` | `5` | コンテキストごとのループ防止のターン上限（最大 20） |
| `A2A_REPLY_TIMEOUT` | `300` | エージェントの返事を待つ秒数です。取り残されたタスクの掃除は、この時間が過ぎるまで（下限は 300 秒）タスクを失敗扱いにせず、リクエストがまだそのタスクを待っている間も失敗扱いにしません |
| `A2A_TRUSTED_SIGNERS` | _(未設定)_ | 相手の Agent Card に署名してよい公開鍵の JWKS（JSON を直接書くか、ファイルのパスを指定）。設定すると、そのどの鍵でも署名を検証できないカードは拒否されます |
| `A2A_REQUIRE_CARD_SIGNATURE` | `false` | カードに署名がない相手や、カードを取得できない相手も拒否します（その場合、設定済みの URL に切り替えて呼び出すことはありません） |
| `A2A_PUSH_SECRET` | ベアラートークン | プッシュ通知の署名に使う HMAC の秘密鍵 |
| `A2A_ADVERTISED_TOOLSETS` | 登録済みのすべて | Agent Card に載せるスキルを絞ります |

リバースプロキシや Kubernetes の Service の後ろで動かす場合は、相手が実際に折り返せる URL を Agent Card が掲げるように `A2A_PUBLIC_URL` を設定します（あるいは `X-Forwarded-Host`/`X-Forwarded-Proto` に任せます）。

## 手早く動作を確かめる {#quick-test}

```bash
# From another machine / agent:
curl http://your-host:9900/.well-known/agent-card.json

curl -X POST http://your-host:9900/ \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <token>' \
  -d '{"jsonrpc":"2.0","id":1,"method":"SendMessage",
       "params":{"message":{"messageId":"m1","role":"ROLE_USER",
                 "parts":[{"text":"What tools do you have?"}]}}}'
```

## 困ったときは {#troubleshooting}

- **相手がカードの URL にたどり着けない** — カードが待ち受け用のアドレスを掲げていたのが原因です。外からつながる URL を `A2A_PUBLIC_URL` に設定してください。
- **`401 Unauthorized`** — トークンが一致していません。サーバー側の `A2A_PEER_TOKENS`/`A2A_BEARER_TOKEN` と、相手の `auth:` の設定を確認してください。`A2A_PEER_TOKENS` の各項目は `name:token` の形で書く必要があります。トークンだけを書いた項目は無視されます。また、`name:token` の組が 1 つもない値を設定すると、`A2A_BEARER_TOKEN` も設定していない限り、すべての呼び出し元が拒否されます（どちらに当たるかは、ゲートウェイのログに ERROR として記録されます）。
- **localhost 以外を待ち受けてくれない** — そういう作りです。先にベアラートークンを設定してから `A2A_HOST=0.0.0.0` にしてください。
- **トークンなしで `403` "Host must be a loopback name…" が返る** — トークンがない場合、サーバーはループバックの名前（`localhost`、`127.x.x.x`、`[::1]`）か `A2A_PUBLIC_URL` のホスト宛てのリクエストにしか応えません。そのため、別のホスト名で開かれていても実際は自分のマシンを指している Web ページからは、カードも、提供しているエージェントの一覧も読み取れません。これらの名前のどれかで呼び出すか、ローカルのプロキシが転送してくる名前を `A2A_PUBLIC_URL` に設定するか、トークンを設定してください。
- **トークンなしで `403`「caller runs as another OS user」が出る** — Linux で、ゲートウェイとは別のアカウント（別のユーザーや、専用のユーザーで動くリバースプロキシ）から接続が来たか、接続の所有者を特定できませんでした（たとえばサンドボックスの中で `/proc/net/tcp` が読めない場合）。`A2A_BEARER_TOKEN` か `A2A_PEER_TOKENS` を設定し、呼び出し元からそれを送るようにしてください。
- **トークンなしで `403` "Content-Type must be application/json" が返る** — POST に `Content-Type` が付いていないか、JSON 以外になっています（素の `curl -d` はフォーム形式で送ります）。`-H 'Content-Type: application/json'` を付けてください。
- **トークンなしで `403` "browser-originated" や "cross-site request refused" が返る** — リクエストに `Origin` ヘッダーかクロスサイトの `Sec-Fetch-Site` が付いていました。これらはブラウザーしか送りません。ローカルのスクリプトや SDK から呼び出すか、トークンを設定してください。
- **長い処理で返事がタイムアウトする** — `A2A_REPLY_TIMEOUT` を延ばすか（取り残されたタスクの掃除もこの値に従うので、遅れて届いた返事は捨てられずに保存されます）、呼び出し元にプッシュ通知の設定を登録してもらい `GetTask` で確認してもらってください。
