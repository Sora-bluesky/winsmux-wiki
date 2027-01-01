---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "外部プログラムからの連携"
description: "hermes-agent を外部プログラムから動かすための 3 つのプロトコル: ACP、TUI ゲートウェイの JSON-RPC、OpenAI 互換の HTTP API"
upstream_path: developer-guide/programmatic-integration.md
upstream_blob: dad925e22c8e5e563b8f68f19dfea30ccb6845bf
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/programmatic-integration
---

# 外部プログラムからの連携 {#programmatic-integration}

Hermes には、エージェントを外部のプログラム（IDE プラグイン、自作の UI、CI パイプライン、組み込みのサブエージェントなど）から動かすためのプロトコルが 3 つ用意されています。使っている通信方式と、動かす側のプログラムに合うものを選んでください。

| プロトコル | 通信方式 | 向いている用途 | 実装場所 |
|----------|-----------|----------|------------|
| **ACP** | stdio 上の JSON-RPC | すでに [Agent Client Protocol](https://github.com/zed-industries/agent-client-protocol) を話せる IDE クライアント（VS Code、Zed、JetBrains） | `acp_adapter/` |
| **TUI ゲートウェイ** | stdio 上の JSON-RPC（または WebSocket） | セッション、スラッシュコマンド、承認、ストリーミングイベントを細かく制御したい自作のホスト | `tui_gateway/server.py` |
| **API サーバー** | HTTP + Server-Sent Events | OpenAI 互換のフロントエンド（Open WebUI、LobeChat、LibreChat など）や、言語を問わない Web クライアント | `gateway/platforms/api_server.py` |

3 つとも動かしているのは同じ `AIAgent` の中核です。違うのは通信の形式と、どこまでの機能を外に見せるかだけです。

---

## ACP（Agent Client Protocol） {#acp-agent-client-protocol}

`hermes acp` を実行すると、ACP を話す stdio の JSON-RPC サーバーが起動します。VS Code（Zed Industries の ACP 拡張）、Zed、ACP プラグインを入れた JetBrains 系 IDE で実際に使われています。

外に見せている機能は、セッションの作成、プロンプトの送信、エージェントのメッセージの逐次配信、ツール呼び出しのイベント、許可の要求、セッションの分岐、中断、そして認証です。ツールの出力は、IDE が解釈できる ACP の `Diff` / `ToolCall` の内容ブロックとして描画されます。

ライフサイクル、イベントの橋渡し、承認の流れの全体は [ACP の内部構造](/hermes/docs/developer-guide/acp-internals/) を参照してください。

```bash
hermes acp                  # serve ACP on stdio
hermes acp --check          # verify ACP dependencies and adapter imports
hermes acp --setup          # interactive provider/model setup for ACP terminal auth
```

---

## TUI ゲートウェイの JSON-RPC {#tui-gateway-json-rpc}

`tui_gateway/server.py` は、Ink 製の TUI（`hermes --tui`）、デスクトップアプリ、ダッシュボードに組み込まれた PTY ブリッジの裏側にある、メソッドとイベントの一覧です。Ink 製の TUI は、エージェントで共有しているゲートウェイに WebSocket（`/api/ws`、プロトコルは `hermes-gateway-v1`、接続ごとに使い捨てのチケット）でつながります。外部のホストからでも、stdio 越し（`tui_gateway/entry.py`）または WebSocket 越し（`tui_gateway/ws.py`）に同じフレームで話しかけられます。

### Node のクライアント: `@hermes/shared/gateway-client` {#a-node-client-hermessharedgateway-client}

Ink 製の TUI が使うゲートウェイのクライアントは `apps/shared`（`@hermes/shared`）に置かれているので、ほかの Node 製のフロントエンドも Ink のソースをコンパイルせずに使えます。このクライアントは、チケットを使って持ち主のプロセスに接続し、`session.create` の前に `runtime.describe` を読み、`hermes-gateway-v1` 向けに要求と結果を変換し（`@hermes/shared/gateway-canonical`）、間隔を空けながら再接続し、いなくなった持ち主の確保を 1 分あたり決まった回数まで試し直し、型の付いたイベントを送り出します（`@hermes/shared/gateway-types`）。

クライアント自身は、接続がどこから来るのかを知りません。呼び出し側が `connect(start, recover)` を渡します。これは `{url, protocols, profile_id, instance_id}` を返す関数で、再接続のたびにもう一度実行されます（チケットは 1 回しか使えないためです）。Ink は自前の補助処理 `gateway_bootstrap.py` を渡します。それ以外の手元のクライアントは、[`hermes gateway attach --json`](/hermes/docs/developer-guide/gateway-internals/#hermes-gateway-attach) を実行し（最初の呼び出しでは `--start` を、復旧を求められたときは `--recover` を付けます）、返ってきた `url` と `protocols` を渡せば使えます。

```ts
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { GatewayClient } from '@hermes/shared/gateway-client'
import type { AnyGatewayEvent } from '@hermes/shared/gateway-types'

const gw = new GatewayClient({
  connect: async (start, recover) => {
    const flags = start ? ['--start'] : recover ? ['--recover'] : []
    const { stdout } = await promisify(execFile)('hermes', ['gateway', 'attach', '--json', ...flags])
    const { url, protocols, endpoint } = JSON.parse(stdout)

    return { url, protocols, profile_id: endpoint.profile_id, instance_id: endpoint.instance_id }
  }
})

gw.on('event', (event: AnyGatewayEvent) => { /* … */ })
gw.start()
gw.drain()
const session = await gw.request('session.create', {})
```

`hermes gateway attach` は、接続できる持ち主がいないとき、判定結果を stdout に出して 0 以外の終了コードで終わります。そのため `execFile` が失敗し、クライアントは間隔を空けて再試行します。セッションはゲートウェイの端末クライアント向けの方針である `source: "tui"` で作られ、`runtime.describe` でそれを提供していない持ち主に対しては `session.create` が断ります。

誰が起動しているのかを伝えるオプションが 2 つあります。`source` は、`runtime.describe` の `session_create.sources` から別の方針のラベルを選びます（持ち主がそのラベルを載せていなければ `session.create` は断られます）。`client` はクライアント自身の名前で、持ち主が `session_create.parameters` に `client` を載せているときにだけ `session.create` で送られます。古い持ち主には、これを付けずに要求が届きます。`name` は `a-z`、`0-9`、`.`、`_`、`-` からなる 1〜64 文字で、先頭は英字か数字にします（`my-client` は使えますが、`My Client` や `@acme/client` は使えません）。省略できる `version` は空白を含まない 1〜64 文字の印字可能な ASCII 文字で、ほかのキーは付けられません。`client` を受け取る持ち主は、それ以外の形のものが来ると `session.create` を断ります。この名前は誰からの要求かを示すためのラベルにすぎず、Hermes がこれを理由に何かを許可することはありません。

```ts
const gw = new GatewayClient({
  connect,                                           // as above
  source: 'tui',                                     // the default: the terminal-client policy
  client: { name: 'my-client', version: '1.4.0' }    // version is optional
})
```

そのほかのオプション（`terminalConnectFailure`、`attachUrl`、`sidecarUrl`、タイムアウト、`toolProgress`、`onLifecycle`、`text`、`fallbackWebSocket`）の説明は `GatewayClientOptions` にあります。ブラウザーで使っても安全なモジュールは `apps/shared/src/` に、Node 専用のもの（クライアント本体と `prompt-history`）は `apps/shared/src/node/` に置かれています。また `apps/shared/src/node/boundary.test.ts` は、パッケージのプログラムに別のワークスペースのファイルが入り込むと失敗します。

### 共有ゲートウェイが答えるメソッド {#which-methods-the-shared-gateway-answers}

共有ゲートウェイの `/api/ws` ソケット（`hermes gateway attach --json` が開くソケット）では、ハートビートの `gateway.ping` にはソケット自身が答え、それ以外のフレームはすべてまずセッションの管理元（session authority）に渡されます。管理元が提供していないメソッドでも、`tui_gateway/server.py` にある古いハンドラーに届くことはあります。ただしそれは、チケットに対話操作のすべての権限が付いている接続に限られます（attach のチケットには付いています）。プロセス全体に作用するメソッドや、`session.*`、`prompt.*`、`message.*` のメソッドに古いハンドラーが使われることはありません。例外は、保存領域全体を対象にしたいくつかの読み取りと、外部の履歴の取り込みだけです（`session.most_recent`、`session.active_list`、`session.events.stats`、`session.foreign.*`。`tui_gateway/ws_legacy_fallback.py`）。それ以外にはすべて `-32601` が返ります。

OpenRPC ドキュメントの `x-canonical-methods`（53 個の名前）は、クライアントが呼び出してよいメソッドの一覧ではありません。これは、`hermes-gateway-v1` 独自の通信上のモデルを持つメソッドの一覧です（`tui_gateway/contracts/canonical*.py`）。管理元は、通信上の形が古い一覧（生成された TypeScript の `RpcMethods`）と同じメソッドも提供していて、それらはそのモデルに照らして検証します。

連携を作るときは、ゲートウェイが提供しているメソッドを土台にしてください。古いハンドラーが答えるメソッドは、扱いをどうするかの持ち主の判断がまだ決まっていません（`tests/hermes_cli/serve_handler_ledger.json`、`decision: undecided`）。そのため、それらのメソッドから `-32601` が返ってきたら「ここでは使えない」という意味に受け取ってください。以下の一覧は、振り分けの表から自動で生成されたものです。

<!-- gateway-methods:start -->
<!-- Generated by scripts/gen_serve_handler_ledger.py from the /api/ws dispatch tables. Do not edit. -->

**ゲートウェイが提供するメソッドの系統（パターンごとに名前は 1 つ）** (1): `plugin.{plugin_id}.{name}`

**クライアントが保持しているセッションについての呼び出しなら提供され、アカウント全体に対する呼び出しには古いハンドラーが使われる** (5): `connection.respond`, `connection.sign_in`, `connectors.connect`, `connectors.operation.status`, `connectors.operation.wake`

**断られる（`-32601`）** (16): `agents.list`, `session.activate`, `session.archive`, `session.branch`, `session.branch_stored`, `session.branch_whole`, `session.close`, `session.compress`, `session.cwd.set`, `session.delete`, `session.set_hidden`, `session.status`, `session.title`, `session.undo`, `session.usage`, `session.workspace.move`

**ゲートウェイが提供する** (134): `a2a.forward`, `approval.pending`, `approval.received`, `approval.respond`, `bot_delivery.list`, `bot_relay.cancel`, `bot_relay.deliver`, `bot_relay.outbox.drain`, `bot_relay.reply`, `bot_relay.roster.sync`, `bot_relay.settle`, `clarify.activity`, `clarify.lock`, `clarify.respond`, `client.activity`, `client.capabilities`, `client.hello`, `command.dispatch`, `command.observe`, `commands.catalog`, `complete.path`, `complete.slash`, `config.get`, `config.set`, `cron.cancel`, `cron.recover`, `cron.status`, `cron.submit`, `delegation.pause`, `file.attach`, `groups.approve`, `groups.attachment.download`, `groups.attachment.upload`, `groups.capabilities`, `groups.context`, `groups.continue`, `groups.create`, `groups.disband`, `groups.discard`, `groups.list`, `groups.list_all`, `groups.log`, `groups.members.update`, `groups.peer.invite`, `groups.peer.reachable`, `groups.peer.register`, `groups.peer.revoke`, `groups.peer.seat`, `groups.rename`, `groups.retry`, `groups.send`, `groups.state`, `groups.stop`, `groups.workspace.set`, `handoff.fail`, `handoff.request`, `handoff.state`, `image.attach_bytes`, `inbox.list`, `inbox.read`, `kanban.run`, `llm.oneshot`, `media.attach_bytes`, `message.react`, `model.options`, `onboarding.set_run`, `onboarding.skip`, `onboarding.start`, `onboarding.state`, `ping`, `plugins.list`, `preview.restart`, `process.kill`, `process.list`, `process.stop`, `profiles.list`, `prompt.background`, `prompt.btw`, `prompt.cancel`, `prompt.history.add`, `prompt.history.list`, `prompt.receipt`, `prompt.recheck_detached_hold`, `prompt.replace_queued`, `prompt.resolve_unknown`, `prompt.resume_queue`, `prompt.send_queued_next`, `prompt.steer_queued`, `prompt.submit`, `reload.env`, `reload.mcp`, `rollback.diff`, `rollback.file_history`, `rollback.file_restore`, `rollback.list`, `rollback.restore`, `rollback.session_diff`, `runtime.describe`, `session.account_usage`, `session.active_list`, `session.automation`, `session.context_breakdown`, `session.control`, `session.control.read`, `session.create`, `session.detach`, `session.events.since`, `session.export`, `session.history`, `session.info`, `session.interrupt`, `session.list`, `session.mutate`, `session.prune`, `session.redirect`, `session.resume`, `session.save`, `session.stats`, `session.steer`, `session.transcript`, `session.worktrees`, `setup.runtime_check`, `setup.status`, `shell.exec`, `skills.reload`, `slash.exec`, `subagent.interrupt`, `subagent.list`, `subagent.steer`, `subagent.tail`, `tools.show`, `worker.adopt`, `worker.persist`, `worker.register`

**古いハンドラーが答える** (165): `approval.save_rule`, `billing.auto_reload`, `billing.charge`, `billing.charge_status`, `billing.keep_going_on_credits`, `billing.state`, `billing.step_up`, `browser.manage`, `cli.exec`, `clipboard.paste`, `command.resolve`, `config.show`, `connectors.accounts`, `connectors.accounts.remove`, `connectors.accounts.rename`, `connectors.catalog`, `connectors.list`, `connectors.policy.get`, `connectors.policy.set`, `connectors.tools`, `cron.manage`, `delegation.status`, `diagnostics.share_nous`, `display.install`, `display.lease.acquire`, `display.lease.release`, `display.observe`, `display.start`, `display.status`, `display.stop`, `display.switchSandboxImage`, `display.thumbnail`, `free_tier.ack_notice`, `free_tier.challenge_result`, `free_tier.claim_nudge`, `free_tier.provision`, `free_tier.status`, `gateway.capabilities`, `groups.demote`, `groups.promote`, `groups.replica_state`, `groups.replicate`, `i18n.catalog`, `i18n.languages`, `image.attach`, `image.detach`, `image.generate`, `image.render`, `input.detect_drop`, `insights.get`, `learning.delete`, `learning.detail`, `learning.edit`, `learning.frames`, `machine.facts`, `mcp.catalog`, `mcp.servers.add`, `mcp.servers.list`, `mcp.servers.oauth.callback`, `mcp.servers.oauth.cancel`, `mcp.servers.oauth.poll`, `mcp.servers.oauth.start`, `mcp.servers.remove`, `mcp.servers.set_api_key`, `mcp.servers.status`, `mcp.servers.test`, `media.attach`, `model.disconnect`, `model.save_key`, `paste.collapse`, `pdf.attach`, `pet.cancel`, `pet.cells`, `pet.disable`, `pet.export`, `pet.gallery`, `pet.generate`, `pet.generate.status`, `pet.hatch`, `pet.info`, `pet.info.meta`, `pet.remove`, `pet.rename`, `pet.scale`, `pet.select`, `pet.thumb`, `plugins.catalog.lookup`, `plugins.manage`, `profiles.configure`, `profiles.create`, `profiles.describe`, `profiles.get_asset`, `profiles.set_asset`, `project.facts`, `projects.add_folder`, `projects.archive`, `projects.create`, `projects.delete`, `projects.discover_repos`, `projects.for_cwd`, `projects.get`, `projects.list`, `projects.project_sessions`, `projects.record_repos`, `projects.remove_folder`, `projects.set_active`, `projects.set_agents`, `projects.set_primary`, `projects.tree`, `projects.update`, `provider.auth.refresh`, `provider.auth.status`, `request.answer`, `session.events.stats`, `session.foreign.import`, `session.foreign.list`, `session.foreign.preview`, `session.most_recent`, `shared_metrics.desktop_connections`, `shared_metrics.desktop_daily`, `shared_metrics.desktop_dislike`, `shared_metrics.desktop_feature_use`, `shared_metrics.desktop_friction`, `shared_metrics.desktop_long_frames`, `shared_metrics.desktop_onboarding`, `shared_metrics.set`, `shared_metrics.slash_command`, `shared_metrics.startup_latency`, `shared_metrics.status`, `shared_metrics.update_run`, `skills.manage`, `spawn_tree.list`, `spawn_tree.load`, `spawn_tree.save`, `subagent.roster`, `subscription.change`, `subscription.preview`, `subscription.resume`, `subscription.state`, `subscription.upgrade`, `system.battery`, `terminal.resize`, `tools.configure`, `tools.list`, `toolsets.list`, `usage.bars`, `vault.add`, `vault.list`, `vault.lock`, `vault.preview.fill`, `vault.remove`, `vault.source.set`, `vault.sources`, `vault.unlock`, `vault.update`, `verification.status`, `voice.record`, `voice.toggle`, `voice.tts`, `wake.feed`, `wake.pause`, `wake.resume`, `wake.start`, `wake.status`, `wake.stop`

プラグインは、`plugin.<plugin_id>.<name>` という形のメソッドを [`@plugin.rpc(name)`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-rpc) で追加できます（まずは [Python SDK ガイド](/hermes/docs/developer-guide/plugins/sdk-guide/) から読んでください）。種類が `plugin.<plugin_id>.<event>` のセッションイベントは、旧来の `ctx.emit_to_session` で追加します。こちらは SDK が [まだ対応していません](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)。これらを提供する持ち主は、`runtime.describe` の `capabilities` に `plugin-rpc-v1` を載せます。詳しくは [プラグインの RPC メソッドとセッションイベント（旧来の方式）](/hermes/docs/developer-guide/plugins/#talk-to-your-own-frontend-plugin-rpc-methods-and-session-events) を参照してください。

`session.active_list`、`session.activate`、`session.close` は、単独で動いている `tui_gateway` プロセス（stdio、またはそのプロセス自身の WebSocket）で、今動いているセッションを操作するためのものです。共有ゲートウェイでは `session.activate` と `session.close` は断られるので、代わりに `session.resume` と `session.detach` を使ってください。保存済みの会話を扱うときは `session.list` を使います。

実行中のターンにどれだけ時間がかかっているかを表示するには、`turn_started_at` を読みます。これはターンが始まった時刻をエポック秒で表したもので、セッションが待機中のときは `null` です。再接続や、動作中であることを知らせるハートビートをはさんでも、ターンの間はずっと同じ値のままです。隣にある `started_at` は、セッションが作られた時刻です。この値は `session.active_list` の各行、`session.resume`（最上位と `info`）、`session.info` に入っていて、`GET /api/sessions`、`GET /api/profiles/sessions`、`GET /api/sessions/{id}` の行にも入っています。項目がない場合や、実行中のセッションなのに `null` の場合は、開始時刻が不明なものとして扱ってください。

共有ゲートウェイの `hermes-gateway-v1` ソケットでは、セッションの選択画面が、セッションに接続しないまま保存済みの会話を読み取れます。`session.list` は `workspace` によるフォルダーの絞り込みを受け付け、`picker: true` を付けると、各行の `preview`、`last_reply`、`cwd`、`git_branch`、`workspace`、`last_active_at`、`pinned` を返します。`scope: "stored"` を付けると `query`（タイトルまたは ID の文字列）も受け付け、`cursor` / `next_cursor` でページ単位に返します（ケイパビリティは `session-list-cursor-v1`）。`session.transcript({session_id, subagent_id?, cursor?, limit?, order?})` は、会話の表示用の行を、圧縮で引き継がれてきた系譜全体にわたって、古いほうからか新しいほうからページ単位で返します。圧縮による引き継ぎの箇所は、それぞれその位置に `row_kind: "compaction"` の行として入ります（返り値は `{rows, next_cursor, reset}`、カーソルの中身は外から読めない形で、1 ページは最大 2 MiB）。古い順のカーソルは、それ以降に書き込まれた行を定期的に確かめるのにも使えます（カーソルが指していた行の形が変わったときは `reset: true` になります）。また `subagent_id` を指定すると、そのセッションから作業を任された子のセッションを読み取れます。どれも呼び出し側をイベントの受け取り手として登録したり、エージェントを起動したりはしません。詳しくは [ゲートウェイのローカルセッション](/hermes/docs/developer-guide/gateway-local-sessions/) を参照してください。

同じ認証済みゲートウェイの中では、動いているセッションを再開したり呼び出したりしても、前の接続が置き換わるのではなく、イベントの受け取り手がもう一つ増えるだけです。ストリーミングと端末のイベントは接続中のすべてのクライアントに届き、片方のクライアントが切断しても、別のクライアントが見ているセッションは終わりません。送信の排他制御と、設定された「実行中の入力の扱い」の方針はそのまま生きています。接続しているクライアントはそのセッションのサブエージェントに指示を差し込めます。これは、別々のゲートウェイのプロセスが同じセッションに書き込めるようになるという意味ではありませんし、持ち主のプロセスを再起動してもプロンプトの受け付けが残るという意味でもありません。

### `session.create` でのモデルの上書き {#model-overrides-on-sessioncreate}

`session.create` では、セッションごとに `model` / `provider` を上書きできます。プロバイダー側で扱えない組み合わせ（`provider: anthropic` に `model: gpt-5.5` を指定した場合や、`provider` を書かずにエージェントの設定が Anthropic になっている場合）は、最初のやり取りがプロバイダーで失敗するようなセッションを作ってしまう前に、JSON-RPC のコード `-32602` で断ります。`error.data` には `model` と `provider`、そしてそのプロバイダーの一覧から選んだ最大 5 件の `suggestions` が入り、`error.message` にも同じ内容が書かれます。この確認は通信せずに行われ、断るのは Hermes が「よそのものだ」と分かっている名前だけです。独自のエンドポイント（`custom`、`custom:<name>`）、取りまとめ役のサービス（OpenRouter、Nous など）、そのプロバイダー自身の系列にあるもので手元の一覧がまだ追いついていないモデル、どの一覧にも載っていない名前は、これまでどおり受け付けます。

### `prompt.submit` に入力されたスラッシュコマンド {#slash-commands-typed-into-promptsubmit}

ローカルのセッションでは、クライアントがテキストとして送ったスラッシュコマンドのほとんど（`/undo`、`/compress`、`/retry`、スキル、プラグインのコマンド）が、通常のターンとして実行されます。`/new`（`/reset`）と `/branch`（`/fork`）は、最終的にこれらに行き着く書き方（別名や `quick_commands` の別名）も含めて、会話を別のセッションに移すコマンドです。これはそのセッション自身のターンの中からは行えないため、ターンは代わりに呼び出すべき `session.mutate` の操作（`reset` または `branch`）を答えるだけで、何も変更しません。確認を求める破壊的なコマンド（`approvals.destructive_slash_confirm` が有効なときの `/undo`）には、確認の問いかけが表示されたあとにクライアントが送る次の送信で答えます。使えるのは `/approve`、`/always`、`/cancel` のいずれか、またはスラッシュを付けない同じ単語です。その間に別のターンが挟まると、バックグラウンド処理の結果であっても確認の問いかけは破棄されるので、あとから「yes」と送ってもエージェントへの発言として届きます。

### `prompt.submit` で履歴を巻き戻す {#rewinding-history-on-promptsubmit}

巻き戻し・編集・やり直しは、保存済みの記録の一部を捨ててから新しいターンを走らせる `prompt.submit` です。この書き込みはセッションの永続的な行を壊す書き換えになるので、ゲートウェイはクライアントがその意図を明示したときにだけ受け付けます。

| パラメーター | 意味 |
|-----------|---------|
| `truncate_before_user_ordinal` | どのユーザーのターンで切るかを 0 始まりで指定します。そのターン以降はすべて捨てられます。表示専用のタイムラインの行（`display_kind`）は数に入りません。必ず整数で指定してください。JSON の真偽値を渡すとコード `4004` で拒否されます。 |
| `truncate_before_row_id` | 切る対象のユーザーのターンを指す SQLite の整数の行 ID（`messages.id` / `row_id`）です。永続的な指定方法としてはこちらが望ましい形です。序数と行 ID の両方が渡された場合、ゲートウェイは両者が一致するか確認します（食い違えば `4030` を返します）。存在しない行 ID や古い行 ID は `4018` で拒否され、序数へ**戻ることはありません**。 |
| `confirm_truncate` | 序数、メッセージ ID、行 ID のいずれかを送るときは必ず必要です。この送信が本当に巻き戻しであって、残っていたパラメーターをたまたま抱えたままの通常の送信ではないことを宣言します。対象を指定せずにこれだけ送るとコード `4004` で拒否されます。 |
| `confirm_empty_truncate` | 切った結果、記録が空になる場合（序数 `0`）に追加で必要です。 |
| `confirm_deep_truncate` | 切ると 2 つ以上のユーザーのターンが保管行きになる場合（最後のターンの再生成や編集より深い巻き戻し）に、利用者に確認したうえで送ります。このリリースでは、確認なしの深い巻き戻しはログに記録したうえでそのまま実行するので、古いクライアントも動き続けます。次のリリースでは、これをコード `4033` で拒否します（`error.data` に `archived_messages` と `archived_user_turns` が入り、何も書き込まれません）。 |

`confirm_truncate` の付いていない切り詰めのパラメーターはコード `4004` または `4029` で拒否され、何も書き込まれません。巻き戻しを実装するホストは、利用者がそれを求めたその瞬間にフラグを立てる必要があり、通常の送信をまたいで切り詰めのパラメーターを状態として持ち越してはいけません。序数よりも `truncate_before_row_id`（再開時の `row_id` / `_row_id` から取れます）を優先し、序数は永続的な ID がまだ得られないときの互換用・暫定用の経路としてだけ残してください。

切り詰めを伴う送信が、実行中の入力の扱いに吸収されることはありません。ターンがまだ動いている間、通常の `prompt.submit` は誘導・転送・待ち行列のいずれかになります（`display.busy_input_mode`）が、巻き戻し・編集・再生成はそうはならず、コード `4009`（`session busy`）で拒否されます。待ち行列に入れてしまうと記録を切る指定が落ちてしまい、編集前のターンが終わったあとに、編集がただの続きの発言として動いてしまうからです。ホストは `session.interrupt` を呼んでから同じ送信をやり直し、通るまで繰り返します。デスクトップアプリはこれを自動で行うので、Hermes がまだ考えている最中にメッセージを編集すると、動いているターンが止まり、編集後のプロンプトから動き直します。

利用者が停止を押したとき、待ち行列にある次のメッセージへそのまま進ませたくない場合は、`session.interrupt` に `hold_queue: true` を渡します。その時点で待ち行列に入っている入力は、`prompt.resume_queue` が呼ばれるか、いずれかのクライアントがそのセッションに新しい入力を `prompt.submit` で送るまで、待ち行列に留め置かれます（その間、待機中の入力のスナップショットには `queue_held: true` が付きます）。留め置きを解くのは、持ち主が新しい送信として受け付けたものだけです。受け付け済みの送信 ID と重複する送信は、再試行でも同時に送られたものでも、何も解きません。新しく送られた入力は、留め置かれていた行のあとに実行されます。待ち行列に届かせるための中断（今すぐ送る操作）では、このパラメーターを付けません。この留め置きの仕組みより前の持ち主は `queue_held` を送らず、このパラメーターも断るので、ホストはスナップショットに `queue_held` が付いている持ち主にだけこれを送ってください。留め置きは受け付けの記録と一緒に保存されるので、持ち主を再起動しても残ります。また、再起動で失われたターンやワーカー（`unknown`）が待ち行列をふさいでいる間は、新しい入力が来ても解除されません。再開や新しい入力の確定処理がまだ終わらないうちに停止が届いた場合は、停止が優先され、待ち行列は留め置かれたままになります。持ち主が留め置きを保存できなかった場合も、`session.interrupt` はターンを止め、この持ち主は待ち行列を留め置きます。ただし、結果に `hold_stored: false` が付きます（それ以外のときは付きません）。持ち主を再起動するとその留め置きは解除されてしまうため、ホストは利用者に警告します。

永続的なセッションに対して切り詰めを伴う送信が成功すると、`prompt.submit` の結果には `survivor_user_row_ids` も付いてきます。これは、残ったユーザーのターンの書き換え後の新しい行 ID を、画面に見えるユーザーの順番どおりに並べたものです。書き換えでは残す前半部分を新しい行として入れ直すため、巻き戻しの前にホストが覚えていた行 ID はすべて古くなります。このリストで覚え直してください（`null` の項目はそのターンに永続的な ID がないという意味なので、覚えていたものを捨てます）。そうしないと、次にもっと古い残存ターンを狙って巻き戻したときに `4018` で拒否されます。

### 返ってくるイベント {#events-streamed-back}

`message.delta`、`message.complete`、`tool.start`、`tool.generating`、`tool.complete`、`gateway.ready`、`request.cancel` に加えて、セッションのライフサイクルとエラーのイベントが流れてきます。

### サーバーからクライアントへの要求（エージェントからの質問） {#serverclient-requests-questions-the-agent-asks-you}

承認、確認の質問、sudo やシークレットの入力、保管庫のロック解除、MCP の設定、デスクトップの読み取り・操作の橋渡しは、イベントではなく **ゲートウェイからクライアントへ送られる JSON-RPC の要求** です。フレームには文字列の id が入っていて、クライアントは同じ id を付けた通常の JSON-RPC 応答で答えます。

```
← {"jsonrpc":"2.0","id":"srq-7","method":"approval","params":{"session_id":"…","request_id":"…","command":"rm -rf build","description":"…"}}
→ {"jsonrpc":"2.0","id":"srq-7","result":{"choice":"once"}}
```

メソッドと返す値は次のとおりです。`approval` → `{choice}`。`clarify` → 質問 ID をキーにした `{answers}`、取り消しなら `{}`（`clarify.lock` で答えを 1 つ先に確定でき、`null` にするとその質問を飛ばします）。`sudo`、`secret`、`vault.code`、`vault.unlock_prompt` → `{value}`。`connection` → `{settled_by, targets}`（`manage_connections` のカードで、対象ごとに結果が 1 つ）。`terminal.read`、`window.read`、`preview.act`、`tour` → `{value}`（JSON のテキスト）。ホストが実装していないメソッドには JSON-RPC のエラー（`-32601`）を返してください。そうすればエージェントはタイムアウトまで待たずにすぐ失敗を受け取れます。

**答えられることを宣言してください（既存の WebSocket 連携にとっては壊れる変更です）。** 接続ごとに 1 回、`gateway.ready` のあとで `client.capabilities` を `{"server_requests": true}` を付けて呼びます。結果には、このバックエンドが送ることのあるリクエストのメソッドが並びます。一度も呼ばない WebSocket のクライアントは、サーバーからクライアントへのリクエストが入る前の古いビルドとみなされ、ゲートウェイはそのクライアント宛てのリクエストをすべてその場で失敗させます（エージェントから見えるのは、エラーで応答されたときと同じ「答えがない」状態です。承認は拒否ではなく取り下げの扱いになります）。締め切りいっぱい待たされることはありません。猶予の経路はありません。この変更の前は `clarify` や `approval`、`sudo` などに答えられていた他社製の WebSocket クライアントでも、`client.capabilities` の呼び出しを 1 つ足さないかぎり、そうしたリクエストは今後すべて断られます。クライアントがつながっていないセッションは影響を受けません。開いたままの質問は `open_requests` に入り、再接続時の再送を待ちます。標準入出力の TUI、デスクトップアプリ、ダッシュボードは、共通の `JsonRpcRequestChannel` を通して宣言しています。

ゲートウェイが質問を取り下げたとき（タイムアウト、中断、別の画面で回答済みなど）は `request.cancel` `{ id, method, reason }` が送られてきます。対応する質問だけを消してください。`session.resume` / `session.activate` の結果と `session.events.since` には、まだ開いているフレームの一覧 `open_requests` が入っているので、再接続したクライアントはそれを表示し直し、そのまま答えることもできます。

### 再接続したときに、進行中のやり取りを組み立て直す {#rebuilding-the-in-flight-turn-on-reconnect}

`session.resume` / `session.activate` の結果には `inflight` が入っています。まだ動いているやり取り（または失敗して保持されているやり取り）のことで、履歴にはまだ入っていないものです。中身は `user`、そこまで配信された `assistant`、`streaming`、やり取りの途中での `corrections`、そしてエラーの項目です。人が入力したのではなくゲートウェイが始めたやり取り（裏で動いていた処理の完了、非同期で任せた作業の結果、表に出さない下準備のプロンプト）の場合、`inflight` には、保存される `messages` の行に付くのと同じ `display_kind` / `display_metadata` も入ります。そのため、やり取りが終わって履歴になったあとの見え方と、いま動いている最中の見え方を、クライアントがぴったり同じにできます。`process_complete` なら `display_metadata.display_text` を使ったタイムラインの印が出て、`hidden` なら何も出ません。本当に利用者が入力したときは、この 2 つの項目はどちらもありません。プロンプトの文面から出どころを推測しないでください（利用者が印の文字列を引用しただけでも、それは利用者の入力です）。

### 再接続後に、配信済みのテキストを再送する {#replaying-streamed-text-after-a-reconnect}

`session.events.since` は、逐次配信されたブロックを、細切れのまま 1 つずつではなく、1 つのフレームにまとめて再送します（`dashboard.replay_coalesce_deltas: false` にすると、細切れの 1 つ 1 つが別々の再送項目になります）。同じブロック（`turn_id` と `segment` が同じもの）の連続する `message.delta` / `reasoning.delta` フレームや、同じ `process_id` の連続する `agent.terminal.output` フレームは、1 つの再送項目になります。再接続したクライアントには、`last_seen` より新しい断片をすべて含んだ差分が、ブロックごとに 1 つ届きます。その `seq` はブロックの最後の断片の seq で、`offset` は含まれている最初の断片の offset です（クライアントがそのブロックをまったく受け取っていなければ `0`）。リアルタイムの配信では今も断片ごとに固有の `seq` が付くため、再送ではブロックの中の番号が飛びます。これは欠落ではなく、`truncated` にも当たりません。テキストのブロックは、必ず全文の入った記録（`message.interim` / `message.complete`）で閉じられます。端末のブロックは、古い断片を捨てることなく、最大 4 KiB ずつのまとまりに分けられます。古い断片が失われるのは、リングバッファーからの通常の追い出しのときだけで、その場合は `snapshot_required` が返ります。`thinking.delta` フレームは状態表示の行を置き換えるもので、1 つずつ再送されます。

`gateway.ready` に `replay_paging: true` が入っている接続では、再送の量に上限を付けられます。使うのは、`client.hello` の `replay_budget_bytes`（空白を省いた UTF-8 の JSON のバイト数で数え、`watermarks` の順に使っていくので、画面に出ているチャットを最初に書いてください）と、`session.events.since` の `max_bytes` です。収まりきらなかった範囲には `more: true` が付くので、最後に受け取った `seq` から `session.events.since` で続きを読んでください。呼び出し側が `max_bytes` か `replay_budget_bytes` を指定していて、読み込み直せば復元できる場合、256 KiB を超える範囲には代わりに `snapshot_required` が返ります。ただし、まだ閉じていない（締めくくりの `message.complete` がない）`message.delta`/`reasoning.delta` のブロックや `agent.terminal.output` を含む範囲と、`max_bytes`/`replay_budget_bytes` を指定しない呼び出しでは、これまでどおりリングバッファーの通常の保持上限まで再送されます。`open_requests` が削られることはありません。まだ答えを待っている質問は、すべて最初の応答に入ります。

### Pi 方式の RPC との対応 {#pi-style-rpc-mapping}

Pi-mono の RPC 仕様（[issue #360](https://github.com/NousResearch/hermes-agent/issues/360)）にあるコマンドには、すべて TUI ゲートウェイ側の対応物があります。

| Pi のコマンド | Hermes での対応 |
|------------|-------------------|
| `prompt` | `prompt.submit`（または ACP の `session/prompt`） |
| `steer` | `session.steer` |
| `follow_up` | 今のターンの後ろに並べる `prompt.submit` |
| `abort` | `session.interrupt` |
| `set_model` | `/model <provider:model>` を渡す `command.dispatch`（セッションの途中で切り替わり、以後も残ります） |
| `compact` | `session.compress` |
| `get_state` | `session.status` |
| `get_messages` | `session.history` |
| `switch_session` | `session.resume` |
| `fork` | `session.branch` |
| `ui_request` / `ui_response` | サーバーからクライアントへの要求 `clarify` / `sudo` / `secret` / `approval` に、JSON-RPC の応答フレームで答える |

---

## OpenAI 互換の API サーバー {#openai-compatible-api-server}

`gateway/platforms/api_server.py` は、すでに OpenAI の形式を話せるクライアントのために、hermes を HTTP で公開します。Web のフロントエンドを付けたいとき、curl で回す CI のランナーを作りたいとき、Python 以外から使いたいときに便利です。

エンドポイントは次のとおりです。

```
POST /v1/chat/completions        OpenAI Chat Completions (streaming via SSE)
POST /v1/responses               OpenAI Responses API (stateful)
POST /v1/runs                    Start a run, returns run_id (202); optional if_busy: queue|steer|interrupt
GET  /v1/runs/{id}               Run status
GET  /v1/runs/{id}/events        SSE stream of lifecycle events
POST /v1/runs/{id}/approval      Resolve a pending approval
POST /v1/runs/{id}/steer         Inject mid-run guidance at the next tool boundary
POST /v1/runs/{id}/resolve-unknown Acknowledge an exact restart-unknown admission
POST /v1/runs/{id}/stop          Interrupt the run
POST /v1/runs/{id}/cancel        Withdraw a still-queued run (409 run_not_cancellable otherwise)
GET  /v1/capabilities            Machine-readable feature flags
GET  /v1/models                  Lists hermes-agent
GET  /api/model/options          Provider-aware picker inventory
GET  /health, /health/detailed
```

準備の手順、ヘッダー（`X-Hermes-Session-Id`、`X-Hermes-Session-Key`）、フロントエンドとのつなぎ方は [API サーバー](/hermes/docs/user-guide/features/api-server/) にあります。

ブラウザー拡張機能のコントローラーのプロトコルは削除されました。すでに動かしているブラウザーを Hermes に操作させたい場合は、
`browser.cdp_url` か `/browser connect` を使います。[ブラウザー拡張機能からの操作（削除済み）](/hermes/docs/user-guide/features/api-server/#browser-extension-control-removed) を参照してください。

### モデル一覧が見られる場所 {#model-catalog-surfaces}

OpenAI 互換の API では、`GET /v1/models` はあえて最小限にしてあります。ここは
フロントエンドが期待する互換用のエンドポイントであって、Hermes の
プロバイダーとモデルを選ぶための全一覧ではありません。

外部の管理側で、Hermes が整えたプロバイダーの行、モデルごとの料金、
機能のヒントが必要なときは、認証付きの次のいずれかを使ってください。

- API サーバーの REST: API サーバーの bearer キーを付けた `GET /api/model/options`
- ダッシュボードのバックエンドの REST: `X-Hermes-Session-Token` を付けた `GET /api/model/options`
- TUI ゲートウェイの RPC: `model.options`

これらは同じ組み立て処理と、同じ独自プロバイダーの
探索方針を共有しています。

- 通常の表示: 今の独自プロバイダーだけを探索します。オフラインで保存された
  接続先が選択画面を止めてしまわないようにするためです。
- 明示的な再読み込み（`refresh=1` または `refresh: true`）: プロバイダーのモデルの
  キャッシュを捨て、保存済みの独自プロバイダーをすべて探索して、最新の一覧を丸ごと入れ直します。

OpenAI のクライアントとの互換のためには `/v1/models` を、Hermes を前提としたモデルの選択画面を作るときは `/api/model/options` か
`model.options` を使ってください。

`POST /v1/runs/{id}/steer` は Hermes の `/steer` を HTTP にしたものです。新しいユーザーのターンを作るわけでも、すでに流れ始めているエージェントの出力をその場で書き換えるわけでもありません。渡した文章は動いている実行に追加され、次にツールの区切りが来たところでエージェントの目に入ります。今のツール呼び出しの流れを捨てずに、進む方向を直せるということです。

まだ `run_id` を受け取っていないターンに指示を足したり、そのターンを置き換えたりしたいクライアントは、次の
メッセージを `if_busy` 付きの独立した実行として送ります。`steer` は、セッションで実行中のターンにテキストを組み込みます
（`delivery: "steered"`）。`interrupt` は、実行中のターンを止め、この実行の FIFO の待ち行列での
順番は保ちます（`delivery: "interrupted"`）。`queue` は
順番を待ちます（`delivery: "queued"`）。待っている間は `POST /v1/runs/{id}/cancel` で取り下げられます。
`if_busy` を付けない場合は、これまでどおりの動作です（セッションの待ち行列で待ち、`delivery`
フィールドは付きません）。詳しくは [API サーバー](/hermes/docs/user-guide/features/api-server/#busy-sessions-if_busy) を参照してください。

`/v1/runs/{id}/steer` を受け付けるのは、実行の状態が `running` のあいだだけです。待機中、承認待ちで止まっている、停止処理中、取り消し済み、失敗、完了の実行は `409 run_not_accepting_steer` を返します。行儀よく終了している途中で、サーバーがまだ内部的にエージェントへの参照を持っていても同じです。

`200` が返り `run.steered` のイベントが出たということは、その文章が**列に並んだ**という意味であって、エージェントが読んだという意味ではありません。エージェントの最終応答より後に届いてしまい、渡すためのツールの区切りがもう来ない場合、届かなかった文章は終了時のイベント（`run.completed`、`run.failed`、`run.cancelled` のいずれか）と実行の状態に `pending_steer` として返ります。クライアントはそれを捨てずに、次のユーザーのターンとして送り直せます。

#### 実行の終了状態 {#terminal-run-status}

実行の終了状態は、エージェントのターンが実際にどう終わったかから決まり、終了時のイベント名は必ずそれと一致します（`run.<status>`）:

| ターンの終わり方 | 状態 | 終了時のイベント | イベント / 状態に付くフラグ |
|---|---|---|---|
| 最終的な回答を出した | `completed` | `run.completed` | `completed: true` |
| 中断された（`/stop`、またはエージェント内部での中断） | `cancelled` | `run.cancelled` | `completed: false`、`interrupted: true`、それに誰が止めたかを示す `turn_exit_reason`。人が止めたときは `interrupted_by_user`、見張り役（`cron_inactivity_watchdog`、`turn_liveness_watchdog`、`gateway_inactivity_watchdog`、`session_turn_lease_lost` など）が終わらせたときは `interrupted_by_system(<issuer>)` / `interrupted_during_api_call(<issuer>)` |
| プロバイダーまたはエージェントの失敗 | `failed` | `run.failed` | `completed: false`、`error` |
| 実行中にゲートウェイが終了した（`/v1/runs` のみ） | `interrupted` | `run.interrupted` | `error: "Gateway shutdown interrupted the run."` — エージェントを止めにいく前に記録され、そのターンから遅れて届いた結果で上書きされることはありません。クライアントからの `/stop` は従来どおり `cancelled` で落ち着きます |
| 終わりきらずに止まった（反復回数の上限、途中で切れた返答や部分的な返答） | `failed` | `run.failed` | `completed: false`、該当する場合は `partial`、`turn_exit_reason`（例: `max_iterations_reached(60/60)`）、代わりの文章があれば `output` |

同じ内容の中で、`completed` と報告しつつ `completed: false` や `partial: true` が付くことはありません。同じ決まりは `/api/sessions/{id}/chat/stream` にも当てはまります。こちらの `assistant.completed` の内容には本当の `completed` / `partial` / `interrupted` のフラグが入り、終了時のイベントは `run.completed`、`run.failed`、`run.cancelled` のいずれかになります。

`POST /v1/runs/{id}/resolve-unknown` は、正規の管理元（canonical authority）が行う復旧の操作であって、
状態を自由に書き換えるための汎用の操作ではありません。実行の状態に示された `admission_id` と、
整数の `execution_generation` を、そのとおりに送ってください。サーバーは、管理元が比較と置き換え（compare-and-set）を行う前に、
認証済みの持ち主、選んだエージェント、パスで指定した実行、API の主体、対象のセッション、
受け付け、世代を結び付けます。
解決すると、失われた先頭の実行は中断として片付き、FIFO の次の項目が動き出します。
先頭の実行を列に戻すことはありません。旧来の実行モードではこのエンドポイントが告知されないので、
`features.run_unknown_resolution` で機能の有無を確かめてください。

新しい正規の API の受け付けでは、受け付けの行に中身の見えない持ち主の範囲（owner scope）が残ります。
そのため、キー付きの実行もキーなしの実行も、その正規の受け付けが残っている間は、アダプターの再起動後でも認可できます。
キーなしのリクエストの意味は変わりません。同じ内容を送れば、これまでどおり別々の実行が作られます。
更新前に作られたキーなしの受け付けには持ち主の範囲がなく、再起動後は意図的に解決できないままです。後から安全に補える認証情報の持ち主がないためです。
既存のキー付きの記録は、これまでどおり再実行台帳（replay ledger）からの復旧経路を持ちます。セッションを明示的に退役させると
正規の中身が消えるので、この持ち主による復旧の経路もそこで終わります。再実行の予約と正規の受け付けは今も別々の
データベースを使うため、このエンドポイントは全体として「ちょうど1回」の保証を与えるものではありません。

---

## どれを使えばよいのか {#which-one-should-i-use}

- **IDE プラグインを書いていて、その IDE がすでに ACP を話す** → ACP。IDE 側でプロトコルの実装は要りません。
- **自作のデスクトップ / Web / TUI ホストを書いていて、Hermes の機能を全部使いたい**（スラッシュコマンド、承認、確認の問い返し、マルチエージェント、セッションの分岐） → TUI ゲートウェイの JSON-RPC。
- **OpenAI 互換のフロントエンド、言語を問わない HTTP クライアント、curl で回す自動化を使いたい** → API サーバー。
- **別プロセスを立てずに Python の中へ直接組み込みたい** → `run_agent.AIAgent` をそのまま import します。[エージェントのループ](/hermes/docs/developer-guide/agent-loop/) を参照してください。
- **クライアントで利用者のクリップボードの画像が必要**（画像の貼り付け） → 利用者のマシンで `hermes clipboard image --out PATH --json` を実行します。ゲートウェイは離れた場所で動いていることもあるため、これはそのマシンの中だけで完結する処理で、ゲートウェイを呼び出すことはありません。[`hermes clipboard`](/hermes/docs/reference/cli-commands/#hermes-clipboard) を参照してください。

---

## モデルを動かしたまま切り替える {#model-hot-swapping}

セッションの途中でのモデル切り替えは、どの入口でも使えます。中身はどれも `/model` のスラッシュコマンドです。

- **CLI / TUI:** `/model claude-sonnet-4` または `/model openrouter:anthropic/claude-sonnet-4.6`
- **TUI ゲートウェイの RPC:** `{"command": "/model claude-sonnet-4"}` を渡した `command.dispatch`
- **ACP:** IDE がスラッシュコマンドをプロンプトとして送り、エージェントがそれを実行します
- **API サーバー:** リクエストの本文に `model` の項目を入れます

プロバイダーを踏まえた解決（同じモデル名を書けば、今のプロバイダーに合った形式が選ばれる仕組み）も入っています。`hermes_cli/model_switch.py` を参照してください。

---

## `--mode rpc` について {#a-note-on---mode-rpc}

Hermes に `--mode rpc` というフラグはありません。上の 3 つのプロトコルで用途は足りているからです。IDE のプロトコルを話すクライアントには ACP、stdio の JSON-RPC ホストには TUI ゲートウェイ、HTTP には API サーバーです。どれでも埋まらない穴が本当に見つかったら、作ろうとしている具体的な使い道を添えて issue を立ててください。
