---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "ACP の内部"
description: "ACP アダプタのしくみ — 起動から終了まで、セッション、イベントの橋渡し、承認、ツールの表示"
upstream_path: developer-guide/acp-internals.md
upstream_blob: 169919f1279f7e63b21e3b23c5527da36695854e
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/acp-internals
---

# ACP の内部 {#acp-internals}

`hermes acp` は、プロファイルの gateway デーモンが持つセッションをエディタに見せる、非同期の JSON-RPC stdio サーバーです。エージェント本体とそのツール、MCP サーバーを動かすのはデーモンで、ACP のプロセスが `AIAgent` を組み立てることはありません。

実装の中心となるファイルは次のとおりです。

- `acp_adapter/entry.py`
- `acp_adapter/gateway_server.py`
- `acp_adapter/gateway_reply.py`
- `acp_adapter/gateway_commands.py`
- `acp_adapter/gateway_session_meta.py`
- `acp_adapter/catalog.py`
- `acp_adapter/history.py`
- `acp_adapter/permissions.py`
- `acp_adapter/tools.py`
- `acp_adapter/auth.py`

## 起動の流れ {#boot-flow}

```text
hermes acp / hermes-acp / python -m acp_adapter
  -> acp_adapter.entry.main()
  -> parse --version / --check / --setup before server startup
  -> load ~/.hermes/.env
  -> configure stderr logging
  -> construct GatewayACPAgent
  -> acp.run_agent(agent, use_unstable_protocol=True)
```

標準出力は ACP の JSON-RPC のやり取り専用です。人が読むログは標準エラー出力へ送られます。

### ゲートウェイの終了結果の反映 {#gateway-terminal-projection}

`acp_adapter/gateway_server.py` は、送信したその受付（admission）そのものの完了を待ちます。受付がキャンセルされた場合は
`stopReason: cancelled` を返し、失敗した場合は `end_turn` を報告せずに ACP のリクエストエラーを発生させます。通常どおり
完了したときは、これまでどおり `end_turn` を返します。モデルの応答を待っている間にキャンセルされると、
`Operation interrupted: waiting for model response` というローカルの状態メッセージは表示されません。ただし、実際に
途中まで出力されたアシスタントのテキストはそのまま見えます。終了結果はゲートウェイが返す構造化された実行結果から決まり、
アシスタントの文面やセッション全体のキャンセルフラグからは決まりません。

## 主な構成要素 {#major-components}

### `GatewayACPAgent` {#gatewayacpagent}

`acp_adapter/gateway_server.py` が、gateway のクライアントとして ACP のエージェントプロトコルを実装しています。

役割は次のとおりです。

- 初期化と認証
- セッションの新規作成・読み込み・再開・分岐・一覧・中止・終了の各メソッド
- プロンプトの送信と、受け付けられたその送信の結果を待つこと
- セッションのモデル、モード、設定オプションの変更
- 再起動した gateway への再接続と、エディタのセッションのつなぎ直し

### セッションの一覧と再生 {#session-listing-and-replay}

`acp_adapter/catalog.py` は、保存済みの ACP セッションを読み取り専用で一覧にします。`session/load` と `session/resume` では、
`acp_adapter/history.py` が保存済みの会話記録を `session/update` の通知に変換し、それを送ってから
リクエストに応答します。

### イベントの変換 {#event-projection}

`GatewayACPAgent` は、gateway のセッションイベントを ACP の `session/update` 通知に変換します。
`acp_adapter/gateway_reply.py` は返答の本文を `messageId` ごとにまとめ、それぞれの部分を 1 回だけ表示します。

ACP のツール呼び出しは、必ずどれかの終端の状態にたどり着きます。`tool.complete` が
その呼び出し自身の結果（`completed` / `failed`）で決着を付け、ターンが終わった時点でまだ開いているもの（拒否された呼び出し、
遮断された呼び出し、途中で中断されたもの）は `failed` として記録されます。呼び出しはツール呼び出しの ID で対応付けるので、
同じツールを並行して呼んだ場合も、どの順番で終わってもかまいません。

### 承認の橋渡し {#permission-bridge}

`acp_adapter/permissions.py` が、gateway の承認の問いかけに対する ACP の許可の要求を組み立てます。

対応は次のとおりです。

- `allow_once` -> Hermes の `once`
- `allow_session` -> Hermes の `session`
- `allow_always` -> Hermes の `always`
- 拒否の選択肢 -> Hermes の `deny`

カードを閉じたり、エディタとの接続が切れたりしても、回答したことにはなりません。問いかけは gateway で開いたまま残り、
ほかのクライアントから回答できます。

### ツールの表示を助けるしくみ {#tool-rendering-helpers}

`acp_adapter/tools.py` が、Hermes のツールを ACP のツールの種類に対応づけ、エディタに見せる内容を組み立てます。

例を挙げます。

- `patch` / `write_file` -> ファイルの差分
- `terminal` -> シェルのコマンドの文字列
- `read_file` / `search_files` -> テキストの下読み
- 大きな結果 -> 画面が壊れないよう切り詰めたテキストの塊

## セッションの一生 {#session-lifecycle}

```text
new_session(cwd)
  -> gateway creates the session (source acp, editor cwd, editor MCP servers)

prompt(..., session_id)
  -> slash command? answer it through its gateway verb
  -> otherwise convert the ACP content blocks and stage images
  -> submit the prompt to the gateway
  -> project the turn's events to the editor
  -> return the admission's terminal outcome as stopReason
```

終端の失敗で終わったターン（プロバイダーによる拒否、やり直しのきかないエラー、
やり直しを使い切った場合、返答が 1 つも出る前の中断）は、中核のループが Hermes 自身の
書いたアシスタントの行（「Your request was not processed…」「This turn did not complete…」）で
締めくくります。こうして、保存される会話の記録が `user` の行を開いたまま終わらないように
します。これがないと、次のプロンプトが失敗した要求に混ぜられて、そのまま繰り返されて
しまいます。文脈があふれて失敗した場合だけは例外で、その立て直しはセッションの
入れ替えであって、行を足すことではありません。

### 中止 {#cancelation}

`cancel(session_id)` は、このエディタが送ったプロンプトを中止し、その応答は
`stop_reason="cancelled"` を返します。ほかのクライアントが始めたターンは、そのまま動き続けます。

### セッションを閉じる {#closing}

`session/close`（`sessionCapabilities.close` として公開されます）を使うと、エディタは自分を動かしたまま、
スレッドを 1 つだけ閉じられます。

- そのスレッドでのこのエディタの作業を中止し、購読を切り離して、ローカルの状態を片づけます
- gateway は、待ち行列が空いた時点でエディタの MCP サーバーを解放し、セッションの行を終了させます
  （`end_reason: acp_disconnect`）
- 会話記録は残り、あとで `session/load` を呼べばもう一度つなげます

### 分岐 {#forking}

`fork_session()` は、セッションの分岐を gateway に依頼します。分岐した側は履歴を引き継ぎ、独自のセッション ID と作業ディレクトリを持ちます。

## プロバイダと認証の扱い {#providerauth-behavior}

ACP は独自の認証情報の保管場所を持ちません。

代わりに、Hermes の実行時の解決のしくみをそのまま使います。

- `acp_adapter/auth.py`
- `hermes_cli/runtime_provider.py`

そのため ACP は、今 Hermes に設定されているプロバイダと認証情報を、そのまま告知して使います。加えて、ターミナルでのセットアップという認証方法（`hermes-setup`、引数は `--setup`）を常に告知するので、初めて使う ACP のクライアントは、通常の ACP セッションを始める前に Hermes の対話式のモデル・プロバイダ設定を開けます。

## 作業ディレクトリの結びつけ {#working-directory-binding}

ACP のセッションは、エディタ側の作業ディレクトリを持ちます。

gateway はその作業ディレクトリをセッションに保持するので、ファイルとターミナルのツールはエディタの作業場所を基準に動きます。

## 今のところの制限 {#current-limitations}

- ACP のセッションはプロファイルの `state.db` に保存され、再起動しても残ります。`session_search` にも出てきます
- エディタごとの使い勝手は、ACP クライアントの実装によって変わります

## 関連するファイル {#related-files}

- `tests/acp_adapter/` — ACP のテスト一式
- `tools/toolsets.py` — `hermes-acp` ツールセットの定義
- `hermes_cli/main.py` — `hermes acp` のサブコマンド
- `pyproject.toml` — `[acp]` の追加依存と `hermes-acp` のスクリプト
