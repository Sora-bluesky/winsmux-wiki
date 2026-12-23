---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "セッションの保存領域"
description: ""
upstream_path: developer-guide/session-storage.md
upstream_blob: 29f397c5240fd9a77b8b25f01f035059ad3459ae
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/session-storage
---

# セッションの保存領域 {#session-storage}

Hermes Agent は SQLite のデータベース（`~/.hermes/state.db`）を使い、セッションの
メタデータ、メッセージ履歴の全文、モデル設定を、CLI とゲートウェイの
どちらのセッションでも残し続けます。以前のセッションごとの JSONL ファイル方式を置き換えたものです。

正規のセッションに書き込むのは、そのエージェントのゲートウェイ**だけ**です。`hermes chat`、
TUI、Desktop（ローカル）、API サーバー、ACP、cron、Bot Chat、Kanban のワーカーはクライアントであり、
`/api/ws` を通じてゲートウェイのセッション管理に入力を受け付けてもらいます（
[ゲートウェイのローカルセッション](/hermes/docs/developer-guide/gateway-local-sessions/)を参照）。別プロセスで動く管理下の
ワーカーは、その持ち主を通じて書き込みます（`RuntimeSessionStore` の RPC）。会話の記録を書くために
自分で `state.db` を開くことはありません。

ソースファイル: `persistence/` にある保存領域の契約、入口となる `persistence_assembly.py`（`open_persistence`、`open_persistence_reader`）、そして `persistence/sqlite/` にある SQLite のバックエンド（スキーマ、FTS、検索、圧縮、可搬性、ゲートウェイ、ほか）

## Hermes のホームとエージェントの分離 {#hermes-home-and-profile-isolation}

状態と設定がファイルシステムのどこにあるかを決める正式な窓口は `get_hermes_home()` です。
まずその文脈だけに効く上書きを見て、次に環境変数 `HERMES_HOME` を見て、最後にプラットフォームの既定
（macOS と Linux では `~/.hermes`、Windows では `%LOCALAPPDATA%/hermes`）を使います。
そのため、既定のデータベースは常に `get_hermes_home() / "state.db"` です。呼び出す側が
`~/.hermes/state.db` というパスを直書きしてよいわけではありません。

名前付きのエージェントは、互いに切り離されたディレクトリです。たとえば `coder` という名前のエージェントは
`<default Hermes root>/profiles/coder/` を使うので、自分専用の
`state.db`、設定、ログ、そのほかエージェント単位の状態を持ちます。あるエージェントのために
データベースを作る、設定を読む、子プロセスを起動するといった処理では、そのエージェントの
`HERMES_HOME` を持ち続けるか、子へ渡さなければなりません。既定のルートに戻ってしまうと、
別のエージェントの状態が処理に混ざります。

CLI の起動処理は、Hermes のほかの部分を import する前に `_apply_profile_override()` を呼びます。
`--profile`/`-p` がはっきり指定されていれば、そのエージェントを解決し、
解決したディレクトリを `HERMES_HOME` に書き込みます。指定がない場合、エージェント専用の
`HERMES_HOME` が設定されていればそれを保ちます。そうでなければ、起動処理は既定のルートで
選ばれている「使用中のエージェント」を使うことがあります。`HOME` が決めるのは、文脈の上書きも
`HERMES_HOME` もないときに使うプラットフォームの既定だけです。
`HOME` を変えるのは、名前付きのエージェントを選ぶ安全な方法ではありません。とくに、
`HERMES_HOME` を落とした子プロセスは、別のエージェントが使用中でも既定のエージェントに戻ってしまうことがあります。
子プロセスを起動する側は `HERMES_HOME` を明示して渡してください。

`display_hermes_home()` は、利用者に見せる文字列にだけ使います。解決済みのホームを、できる限り
利用者のホームディレクトリからの相対表記に整えるものです（たとえば
`~/.hermes/profiles/coder`）。別の解決規則を持っているわけではありません。

### テストの分離ガード {#test-isolation-guard}

テストでは、一時的な `HERMES_HOME` か、明示した一時的なデータベースのパスを使わなければなりません。
本番環境を守るガードは、テスト中のプロセスが、実際の既定の Hermes ルートや実在する名前付きエージェントの下にある
本番の `state.db` を開こうとした時点で例外を投げます。これにより、テスト用のデータや SQLite の副作用が、
実際に使っている環境に届くのを防ぎます。

`HERMES_STATE_DB_GUARD_BYPASS=1` は、本番のデータベースにどうしても触る必要がある子プロセスのための、
テスト専用の抜け道です。同じプロセス内で使う抜け道は `@pytest.mark.live_system_guard_bypass` です。
ふつうの Hermes コマンド、開発用のシェル、アプリの設定では、どちらの抜け道も設定しないでください。
本番のセッション履歴を守るガード（容赦なく `RuntimeError` を出すもの）が無効になります。
また、シェルで export すると、そのあとに走るすべての pytest に抜け道が引き継がれてしまいます。

### デスクトップのエージェント分離と圧縮の世代 {#desktop-profile-isolation-and-compaction-generations}

名前付きのエージェントは、それぞれ自分の `$HERMES_HOME/state.db` に会話の記録を持ちます。1 つの
プロセス（複数のエージェントをまとめて扱うゲートウェイ、または `hermes serve`）が複数のエージェントを受け持っている場合も同じです。セッションの途中で
エージェントを組み直すとき（Bot Chat の機能更新と `tools.configure`）は、そのセッションの
データベースハンドルを保ったまま、組み立ての間そのエージェントのホームに結び付けておく必要があります。
役目を終えるエージェントを解放するときに、後継が引き継いだハンドルを閉じてはいけません。
`tools.configure` は、クライアントが `session_id` しか渡していないときでも、動いているセッションの
`profile_home` から設定を解決します。組み直しでは、後継を確保する前にモデル設定を用意し、そのうえで
エージェントを据えて所有権をまとめて移します。用意の段階で失敗した場合、後始末の責任は既存の
エージェントに残ります。明示されたエージェントが解決できない、あるいはそのディレクトリが消えている
場合は、起動設定や履歴に触れる前に失敗します。古くなった `tools.configure` のセッション ID も同様に、
設定を変えずに `session not found` を返します。セッション ID を省いたときは、これまでどおり全体設定の
操作として扱われます。

その場での圧縮では、古い行を `active=0` にして保管し、残したコンテキストを `active=1` の行として
入れ直します。そのため、保護されたメッセージが、同じ内容・同じ日時のまま両方の世代に現れることが
あります。これは正しい状態なので、重複と見なして保管側の行を消さないでください。実際に動いている
書き込みの重複を調べるときは `active=1` を使い、履歴が巻き戻ったように見えるときは、セッション ID
だけでなくデータベースのエージェントも確かめてください。

## Codex app-server における入力の持ち主 {#codex-app-server-input-ownership}

エージェントは、Codex のターンを始める前に、受け付けた利用者の入力を保存します。Codex はそのあと、
同じ入力を先頭の `userMessage` 通知として流してきます。実行時のつなぎ目では、Hermes は `turn/start`
に書き出したテキストと完全に一致する場合にかぎって、その先頭の項目だけを除きます。リッチな入力を
変換したものも一致の対象です。後から来た利用者イベントや、一致しないイベントはそのまま残り、別々に
受け付けられた同じ内容のターンも残ります。合成された入力やキーを持たない入力にも同じ扱いが適用され、
プラットフォーム側のメッセージ ID には依存しません。すでに履歴にある重複を書き換えることはしません。
エージェントが「保存は自分が持っている」と伝えた場合、ゲートウェイは会話記録の書き込みを行いません。

## ゲートウェイの例外経路における入力の持ち主 {#gateway-exception-path-input-ownership}

ゲートウェイの例外は、エージェントを組み立てる前に起きることもあれば、その入力が SQLite に届いた
あとに起きることもあります。ゲートウェイは受け付けた入力に、既存の `display_metadata` の付随領域を
使って持ち主の目印を付け、エージェントのふだんの保存経路へ渡します。プロバイダへ送るメッセージに
このメタデータが入ることはありません。プラットフォームの目印は、受信メッセージ ID をプラットフォーム・
エージェント・スコープ・チャット・スレッドで区切って一意にします。引用や返信の解決に使う
`platform_message_id` は元のまま変わりません。キーを持たないターンには、テキストと日時がまったく
同じでも新しい目印が振られます。

例外時の書き込み側は、その目印だけを探します。探す順番は、公表された転送先、正規の現行圧縮の後継、
そのあと圧縮の祖先です。数えるのは有効な行と圧縮の保管分で、取り消された行、観測された入力、
無関係な書き込み手は数えません。同じセッションに書き込んでいる無関係なプロセスが、このターンを
消してしまうことはありません。履歴全体の基準を取ったり、保管されたメッセージ本文を読み込んだりする
必要もありません。持ち主の読み取りに失敗したときに、当て推量で追記することは許されません。ふつうの
履歴読み取りの失敗は、これまでどおり「履歴を取得できない」という応答になります。

エージェントが持ち主になる通常の保存の流れは変わりません。これは失敗したときの書き込み手を裁くための
仕組みであって、あらゆる場合に 1 回きりの配送を保証するものでも、内容の重複を取り除くものでも、
スキーマの移行でもありません。過去の行を書き換えることはなく、目印のない過去の入力が、再配送された
イベントの持ち主を示す根拠になることもありません。

## 全体の構成 {#architecture-overview}

```
~/.hermes/state.db (SQLite, WAL mode)
├── sessions              — Session metadata, token counts, billing
├── messages              — Full message history per session
├── session_model_usage   — Per-model/per-task usage attribution rows
├── messages_fts          — FTS5 virtual table (content + tool_name + tool_calls)
├── messages_fts_trigram  — FTS5 virtual table with trigram tokenizer (CJK / substring search)
├── state_meta            — Key/value metadata table
├── gateway_routing       — Gateway routing metadata
├── compression_locks     — Cross-process compression locking
├── async_delegations     — Async delegation bookkeeping
├── delivery_obligations  — Gateway outbox (owed replies); created lazily by gateway/delivery_ledger.py
├── runtime_epoch         — Session authority's owner epoch + instance id (one row)
├── session_admissions    — Durable per-session input FIFO (queued → started → terminal; unknown on owner loss)
├── worker_executions     — Managed worker/child/cron/kanban executions bound to a session and epoch
├── worker_receipts       — Ordered, digest-checked results a managed worker reported
└── schema_version        — Single-row table tracking migration state
```

`session_admissions`、`worker_executions`、`worker_receipts` は `ON DELETE RESTRICT` で
`sessions` を参照します。セッションを削除または整理するときは、同じトランザクションの中で
終了済みの台帳の行を片付け、作業が動いている間や `unknown` のままの間は実行を拒否します。
持ち主が落ちたときに `started` だった入力は、次に持ち主が起動したときに `unknown` になり、
やり直されることはありません。その後ろの入力は、これが解決されるまで待ちます（`prompt.resolve_unknown`）。

`runtime_epoch` の行は、保存領域の持ち主を区切る柵の役目を果たします。ゲートウェイは起動時に一度だけこの値を読み取り、
すべての書き込みをこれと照らし合わせます。そのため、この値を上げると持ち主の座を奪うことになります。持ち主を引き継げるのは、
そのエージェントのロックを握っているプロセスだけです。別のプロセスがエージェントの `gateway.lock` の flock を握っている間は、
`begin_runtime_epoch()` は値の引き上げを拒みます。うっかり値を上げてしまうと、動いているゲートウェイがずっと柵の外に取り残されるからです。
そうなると、その保存領域への書き込みは、ゲートウェイを再起動するまですべて `stale_epoch` で失敗し、
`/reset` を実行しても元に戻りません（#142330）。

引き継ぎは、ビルドがストアの保存済みの状態を受け入れる場面でもあります。そのため同じ書き込みの中で、まず
このビルドがその状態を読めるかを確かめます（`persistence/sqlite/authority/state_compat.py`。規則は
`session_rules/state_compat.py` にあります）。ビルドは、自分が知らない保存済みの状態を探し当てることができません。そのため、
古いビルドが解釈できない状態を保存する機能は、それを宣言する必要があります。その状態を保存する
トランザクションの中で `state_meta` のマーカー `state_compat.feature.v1.<name>` を書き、
状態がなくなったらマーカーを削除し、`STATE_FEATURES` に `<name>` を加えます。引き継ぎは、
このビルドの `STATE_FEATURES` にない機能をマーカーが示しているとき、または `state_compat.writer.v1` の刻印（
最後にストアを引き継いだリリース）を解釈できないときに、
`IncompatibleSavedState`（`incompatible_saved_state`）で拒否します。このとき引き継ぎの書き込みは巻き戻され、
エポックもストアも元のまま残ります。復旧や振り分けはまだ何も動いていません。拒否のメッセージには、
妨げになっている機能か、読めない刻印の名前が示されます。起動に使ったプロファイルが拒否されると、起動は失敗します。
一緒に受け持つ2つ目以降のプロファイルが拒否された場合は、それだけを保留にし、ゲートウェイはほかのプロファイルを受け持ちます。（書き込み可能で
開くたびに走るスキーマの準備は引き継ぎより前に行われ、この確認の対象にはなりません。）このビルドが
読めるストアは引き継がれ、`state_compat.writer.v1` にこのビルドが刻まれます。マーカーを読むのは
この確認を備えたビルドだけなので、この確認より古いリリースへ移る場合の守りにはなりません。

`hermes sessions recover` を実行すると、上のうち行を持つテーブルが復旧先の
データベースへコピーされます（FTS の索引と `schema_version` は作り直されます）。
コピー元にあれば、必要になったときだけ作られる `delivery_obligations` の台帳も対象になり、
その行数は `sessions` や `messages` と同じように検証されます。実行時の台帳にあたる 4 つのテーブル
（`runtime_epoch`、`session_admissions`、`worker_executions`、`worker_receipts`）は、
一覧に載せたうえで対象外として報告され、コピーはされません。台帳が欠けていると、開始済みの処理を
やり直したり、別の持ち主のワーカーを引き取ったりするおそれがあるためです。`hermes backup` による完全な復元なら、
台帳を丸ごと残し、起動時の突き合わせに使います。

設計上の要点は次のとおりです。
- **WAL モード**により、読み手が複数いても書き手が 1 つなら並行して動きます（ゲートウェイの複数プラットフォーム対応）
- **FTS5 の仮想テーブル**で、全セッションのメッセージを高速に文字列検索できます
- **セッションの系譜**は `parent_session_id` の連なりで表します（圧縮をきっかけにセッションが分かれたとき）
- **発生元のタグ付け**（`cli`、`telegram`、`discord` など）により、プラットフォーム単位で絞り込めます
- バッチ実行と強化学習の軌跡はここには保存されません（別の仕組みです）

## SQLite のスキーマ {#sqlite-schema}

### sessions テーブル {#sessions-table}

以下は抜粋です。現行の列を全部見るには `persistence/sqlite/_schema_ddl.py` の `SCHEMA_SQL`
（適用するのは `persistence/sqlite/_schema.py`）を参照してください。そちらにはゲートウェイの
経路情報である `session_key`、`chat_id`、`chat_type`、`thread_id`、`display_name`、
`origin_json`、`expiry_finalized`、作業環境の `cwd` / `git_branch` / `git_repo_root`、
引き継ぎと圧縮失敗に関する列、`profile_name`、`transport_profile`（その通り道を
受け取った多重化の bot。空でも構いません）、`rewind_count`、`archived`、
`auto_archived`（アイドル時の掃除だけが立てる印です。再開や圧縮の続きが入ると、掃除だけによるアーカイブは解除されますが、意図して行ったアーカイブは解除されません）、
`pinned` も含まれます。

```sql
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    source TEXT NOT NULL,
    user_id TEXT,
    model TEXT,
    model_config TEXT,
    system_prompt TEXT,
    parent_session_id TEXT,
    started_at REAL NOT NULL,
    ended_at REAL,
    end_reason TEXT,
    message_count INTEGER DEFAULT 0,
    tool_call_count INTEGER DEFAULT 0,
    input_tokens INTEGER DEFAULT 0,
    output_tokens INTEGER DEFAULT 0,
    cache_read_tokens INTEGER DEFAULT 0,
    cache_write_tokens INTEGER DEFAULT 0,
    reasoning_tokens INTEGER DEFAULT 0,
    billing_provider TEXT,
    billing_base_url TEXT,
    billing_mode TEXT,
    estimated_cost_usd REAL,
    actual_cost_usd REAL,
    cost_status TEXT,
    cost_source TEXT,
    pricing_version TEXT,
    title TEXT,
    api_call_count INTEGER DEFAULT 0,
    -- ... additional gateway/workspace/handoff/compression columns ...
    prompt_cache_clock TEXT,  -- JSON of the latest prompt-cache event (agent/prompt_cache_clock.py)
    FOREIGN KEY (parent_session_id) REFERENCES sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_sessions_source ON sessions(source);
CREATE INDEX IF NOT EXISTS idx_sessions_parent ON sessions(parent_session_id);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_sessions_title_unique
    ON sessions(title) WHERE title IS NOT NULL;
```

`prompt_cache_clock` は NULL でもよい JSON です。直近のリクエストがプロバイダーのプロンプトキャッシュを読み書きした時点の情報を持ちます。
中身は、経路（プロバイダー、正規化したベース URL、モデル）、要求したキャッシュの段階と実際に認められた段階、段階ごとに 1 つずつの有効期限、
確実に保たれる終了時刻と推定の終了時刻、確からしさ、送信時刻、そしてセッションのコンテキスト世代です。
この値は、使用量のカウンターと同じく、キューに積まれたトークン数の一括書き込みに相乗りして保存されます（ターンのループで書き込みが増えることはありません）。
コンテキスト世代とは、圧縮や刈り込みで保管に回された行（`active = 0, compacted = 1`）の数です。この数は増える一方なので、その場での
圧縮より前に記録された時計は、再起動後には有効と見なされなくなります。管理下のワーカーの場合は、時計を運ぶ使用量の受領記録の中で、
持ち主がその数を時計に書き込みます。再開したエージェントは、最初の応答が記録される前に時計を復元します。エージェントを持たない
`session.context_breakdown` もこの値を読みますが、その行に保存されたモデルと `model_config` のプロバイダー・ベース URL と照らし合わせるので、
`/model` でモデルを切り替えたあとは `unknown` と報告されます。時計の読み取りはどれも参考情報の扱いです。保存領域からの読み取りに失敗しても
`unknown` と報告するだけで、ターンを失敗させることはありません。この列ができる前に保存されたセッションでは、
最新のアシスタントの行のタイムスタンプで代用します（`assumed` 扱いで、確実な値として扱われることはありません）。

`user_id` は、そのセッションの向こう側にいる主体です。メッセージのアダプターは
プラットフォームの送信者 ID を入れ、認証付きの `hermes serve`（OAuth、または
ユーザー名とパスワードによる基本認証のプロバイダー）から開いた `desktop` やダッシュボードの
セッションは、ログインを `<provider>:<user id>` の形（たとえば `basic:alice`）で入れます。
誰もいないセッション — 認証なしのループバックでの利用、`subagent`、`cron`、`kanban`
— では空のままです。値は行を作るときに決まり、あとから推測して埋めることはありません。

### messages テーブル {#messages-table}

以下は抜粋です。実際のスキーマには `effect_disposition`、
`platform_message_id`、`observed`、`active`、`compacted`、`api_content`、
`display_kind`、`display_metadata`、`message_uid`、`absorbed_message_uids`、
`tool_call_uids`、`tool_call_uid` も含まれます。

```sql
CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL REFERENCES sessions(id),
    role TEXT NOT NULL,
    content TEXT,
    tool_call_id TEXT,
    tool_calls TEXT,
    tool_name TEXT,
    timestamp REAL NOT NULL,
    token_count INTEGER,
    finish_reason TEXT,
    reasoning TEXT,
    reasoning_content TEXT,
    reasoning_details TEXT,
    codex_reasoning_items TEXT,
    codex_message_items TEXT
    -- ... additional display/compaction columns ...
);

CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id, id);
```

補足:
- `tool_calls` は JSON の文字列として保存されます（ツール呼び出しオブジェクトの配列を直列化したもの）
- `reasoning_details`、`codex_reasoning_items`、`codex_message_items` も JSON の文字列で保存されます
- `reasoning`、`reasoning_content`、`reasoning_details` は履歴に必ず残ります。chat-completions の通信では、アシスタントの各ターンが保存済みの推論を、その経路が読む項目に載せて送り直します（`agent/message_sanitization.py::route_reasoning_carriers`）。既定ではどこでも `reasoning_content` に載せます。これに加えて、OpenRouter 形式のゲートウェイ（OpenRouter、Kilo、Vercel AI Gateway、Nous Portal）では `reasoning` と `reasoning_details` にも載せます。Novita、MiniMax の `/v1`、TokenHub では `reasoning_details` に、ローカルのサーバー、Ollama、Upstage では `reasoning` に載せます。決まりの厳しいスキーマ（Mistral、Groq、Cerebras、SambaNova）には推論の項目を一切付けず、Fireworks には `reasoning_content` だけを付けます。推論を持たないツール呼び出しのターンを `" "` で埋めるのは DeepSeek、Kimi、MiMo だけです。経路が項目名を挙げて拒否したとき（"Extra inputs are not permitted, field: messages[N].reasoning_details"）は、Hermes がそのプロバイダー・ホスト・モデルの組について記録し、その項目を外して 1 回だけ再試行します。この記録はセッションのあいだだけ有効で、履歴には一切手を加えません。
- デスクトップの履歴の復元では、REST と JSON-RPC（`session.resume`、`session.activate`、`session.history`）のどちらの表現でも、アシスタント側の付随データを残します。推論やツール呼び出しを含む行も同じです。REST は SQLite の JSON 文字列をそのまま返すことがあり、RPC は復号した項目を返しますが、デスクトップはどちらも受け付けます。Responses の最終的な返答が `codex_message_items` にしか入っておらず、`content` が空のこともあります。それでも正規の content が優先され、分析や注釈の項目が返答の本文へ格上げされることはありません。
- `reasoning` には、生の推論テキストを出すプロバイダの場合にその本文が入ります
- 推論だけで正常に終わった応答（`content` が空、`finish_reason=stop`、推論あり）には推論のテキストがそのまま返答として使われますが、アシスタントの行にその本文が `content` として書かれることはありません。`content` は空のままで、本文は `reasoning` や `reasoning_content` に入り、`api_content` が同じ文字列を持つので、次のリクエストでもバイト単位で同じ返答を再生できます。そのため履歴の画面では、返答ではなく推論として表示されます。
- `api_content` はバイト単位で忠実さを保つための控えです。このメッセージについて実際に API へ送った内容の文字列が `content` と食い違うとき（一時的なメモリやプラグインの差し込み、persist による上書きなど）に、送ったとおりの文字列を保持します。プロンプトキャッシュを崩さずに再生できるよう通信時のバイト列を残すもので、例外は単独のサロゲートだけです。これは sqlite3 がバインドできず、会話ループが送信内容から常に取り除いています。`NULL` なら `content` をそのまま送ったという意味です。
- タイムスタンプは Unix エポック秒の浮動小数点数です（`time.time()`）
- `message_uid` はメッセージごとに長く保たれる ID です（16 進 32 桁、`uuid4().hex`）。行を最初に挿入したときに一度だけ発行し、行の複製（その場での圧縮の世代、ローテーションで生まれる子、並行する末尾の複製、`replace_messages` による再発行、エクスポートとインポート）のたびにそのまま写します。そのため物理的な `id` が変わっても、論理的に同じメッセージは同じ uid を持ち続けます。行を指定しての書き換えでは変わりません。どの投影でも復元され（`get_messages_as_conversation` は常に付け、`_row_id` は指定したときだけ付きます）、プロバイダへのリクエストからは取り除かれます。コンテキストエンジンは、メッセージごとの自前の状態をこの値で引きます。[コンテキストエンジンプラグイン](/hermes/docs/developer-guide/context-engine-plugin/#stable-message-identity-message_uid)を参照してください。
- `absorbed_message_uids` は統合の記録です。ホストがこの行へ畳み込んだメッセージの `message_uid` を JSON の配列で持ちます（交互の並びを直すときのユーザー同士・アシスタント同士の統合、圧縮器による処理途中の言い直しとアンカーの畳み込み、マイクロ圧縮による隣り合うユーザー発言の統合が対象で、まとめた行は最初の構成要素の uid を引き継ぎます）。残った行を書き出すときに書き込み、その行と一緒に書き直され、実行中の `_absorbed_message_uids` として復元されます。何も取り込んでいない行では `NULL` です。
- `tool_call_uids`（アシスタントの行）は JSON の `{tool_call_id: uid}` の対応表で、`tool_calls` の各項目に出現ごとの ID を与えます。プロバイダのツール呼び出し ID は重複するためです（1 つの応答の中で同じ ID を繰り返す呼び出しは uid を共有し、2 つのアシスタントのターンを畳み込んだあとは、両方が持つ ID が uid の配列、つまり呼び出し順に出現ごと 1 つずつの uid に対応します）。`tool_call_uid`（ツールの行）は、その結果に対応する値です。`tool_calls` の JSON 自体は変更しません。アシスタントの行を最初に挿入したときに発行し、書き出し時に結果の行へ対にして付けます。列が `NULL` の場合は、復元時に直前のアシスタントの行から導きます。実行中の `_tool_call_uids` / `_tool_call_uid` として復元されます。

### そのほかのテーブル {#other-tables}

上の一覧は、多くの利用側が問い合わせるテーブルを扱っています。`SCHEMA_SQL` では、ほかに
`schema_version`、`system_prompts`、`session_model_usage`、
`runtime_epoch`、`session_admissions`、`worker_executions`、`worker_receipts`、
`state_meta`、`sessions_change_journal`、`gateway_routing`、
`gateway_hygiene_state`、`conversation_generations`、`gateway_heartbeats`、
`compression_locks`、`session_turn_leases`、`async_delegations`、
`resumable_subagents` と、あとで説明する仮想テーブルの `messages_fts` と `messages_fts_trigram` も
宣言しています。

### FTS5 の全文検索 {#fts5-full-text-search}

```sql
CREATE VIRTUAL TABLE IF NOT EXISTS messages_fts USING fts5(
    content,
    tool_name,
    tool_calls,
    content='messages',
    content_rowid='id'
);
```

FTS5 のテーブルは、`messages` テーブルへの INSERT、UPDATE、DELETE で動く 3 つの
トリガーによって同期されます。現在のトリガーは `state_meta` にある
`fts_rebuild_high_water` / `fts_rebuild_progress` の目印で制御されており（背後で
FTS の作り直しが進んでいても二重に索引されません）、索引対象の 3 列すべてを
扱います。正確な SQL は `persistence/sqlite/_schema_ddl.py` の `SCHEMA_SQL` にあります。

## ダッシュボードでの閲覧と持ち主による保守 {#dashboard-browsing-and-owner-maintenance}

セッションの閲覧では、`state.db` を読み取り専用で開きます。GET による一覧、検索、詳細、
メッセージ、統計、書き出しは、存在しないデータベースを作ったり、0 バイトのファイルを隔離したり、
古いスキーマを合わせ直したり、自動アーカイブを動かしたりすることはありません。初期化されていない
保存先や互換性のない保存先には、持ち主の起動や復旧の案内を付けて HTTP 503 を返します。
複数のエージェントをまとめる集計では、スキーマの失敗をエージェントごとの `errors` の一覧で報告します。

保存先の初期化と突き合わせは、そのエージェントのゲートウェイが起動時に行います。
単独で動かす `serve` のバックエンドは、これまでどおり起動時の突き合わせ用ワーカーを持ちます。
`sessions.auto_archive` を設定している場合は、閲覧とは関係なく、ゲートウェイの起動時と定期的な片付け、
または単独のバックエンドの保守用タイマーで引き続き働きます。明示的に変更を加えるエンドポイントは、これまでどおり書き込みます。

SQLite の WAL を読む側も、共有メモリによる調整には加わります。`mode=ro`
でも、空の WAL/SHM の付随ファイルを作ったり、SHM の読み取り位置を更新したりすることがあります。読み取り専用の約束が
禁じているのは、正規のスキーマやデータへの書き込み、修復、チェックポイントです。動作中の
SQLite の調整用ファイルまで書き換え不可にするものではありません。

## ストレージを変更する {#making-storage-changes}

`persistence/` と `persistence_assembly.py` の外にあるコードは、ストレージのインターフェースを通してだけ `state.db` に触れます。この状態を保つための規則が3つあります。

1. インターフェースにないデータが必要なときは、契約テストを添えてインターフェースに操作を追加し、バックエンドで実装します。ファイルを直接開いてはいけません。
2. テーブルとトリガーはバックエンドのものです。どのストアも、何かがファイルを開いたときではなく、アップグレードの手順を通して受け取ります。
3. スキーマの変更をマージする前に、1つ前のリリースのストアを新しいコードで開きます。読み書き可能だけでなく、読み取り専用でも開いて確かめます。

1つ目の規則は、`scripts/ci/check_backend_imports.py` が CI と `scripts/check` で強制します。ストレージ層の外にある関数は、次のときに失敗します。SQLite の接続を開き、`state.db` の名前を書いているとき（`state-db-connect`）。別のデータベース向けだと分からない接続で、`state.db` のテーブルに SQL を実行しているとき（`state-db-sql`。引数で渡された接続は対象になり、`kanban.db` で開いた接続は対象になりません）。`state.db` の名前を書いているファイルで `sqlite_master` を読んでいるとき（`state-db-schema-read`）。失敗のたびに、ファイル、行、規則が示されます。テスト、`evals/` の下の評価用ハーネス、`scripts/desktop_rig/` の下の検証用ハーネスは、意図してストアを外から調べるものなので確認しません。

このガードは、テーブル名をバックエンドの `CREATE TABLE` 文から読み取ります。実行時に名前を組み立てるテーブルについては、ガードの中の `_RUNTIME_TABLES` も使います。新しいストアが作るテーブルを走査が見落としていると `tests/scripts/test_check_backend_imports.py` が報告したら、その名前を `_RUNTIME_TABLES` に追加してください。

ストレージのインターフェースへ移るまでこうしたアクセスを残すファイルは、`scripts/ci/state_db_access_allowlist.tsv` に `path<TAB>reason` の形で1行ずつ載せます。載っているファイルが `state.db` に触れなくなると、その行を取り除くまで確認は失敗します。

`state.db` に触れていないコードをガードが指摘したときは、接続を開く場所で別のデータベースの名前を示します。`kanban.db` のようなパスの文字列か、`kanban_db_path()` のようにそのデータベースの名前が付いたパス用の補助関数を使います。`gateway.hosted_rooms.default_db_path()` は対象になりません。これが返す `shared-state.db` は、ストレージ層のものだからです。コードが実際に `state.db` を読んでいて、インターフェースにそのための操作がないときは、操作を追加します。許可リストへの行の追加は例外で、persistence の担当者のレビューが必要です。

## スキーマのバージョンと移行 {#schema-version-and-migrations}

現在のスキーマバージョン: **35**

`schema_version` テーブルには整数が 1 つだけ入ります。単純な列の追加は `_reconcile_columns()` が宣言的に処理します（実際の列と `SCHEMA_SQL` を突き合わせ、足りない列を ADD します）。バージョンで段階を切る移行の連なりは、宣言的に書けないデータ移行や索引・FTS の変更のために取ってあります。

| バージョン | 変更内容 |
|---------|--------|
| 1 | 最初のスキーマ（sessions、messages、FTS5） |
| 2 | messages に `finish_reason` 列を追加 |
| 3 | sessions に `title` 列を追加 |
| 4 | `title` に一意索引を追加（NULL は許可、NULL 以外は重複不可） |
| 5 | 課金まわりの列を追加: `cache_read_tokens`、`cache_write_tokens`、`reasoning_tokens`、`billing_provider`、`billing_base_url`、`billing_mode`、`estimated_cost_usd`、`actual_cost_usd`、`cost_status`、`cost_source`、`pricing_version` |
| 6 | messages に推論の列を追加: `reasoning`、`reasoning_details`、`codex_reasoning_items` |
| 7 | messages に `reasoning_content` 列を追加 |
| 8 | sessions に `api_call_count` 列を追加 |
| 9 | Codex Responses のメッセージ id とフェーズを再生するため、messages に `codex_message_items` 列を追加 |
| 10 | `messages_fts_trigram` の仮想テーブルを追加（CJK と部分一致の検索向けトライグラム分割器）し、既存の行を埋め直し |
| 11 | `messages_fts` と `messages_fts_trigram` を作り直して `tool_name` と `tool_calls` も対象にし、外部コンテンツ方式からインライン方式へ変更。古いトリガーを落とし、全メッセージ行を入れ直し |
| 16 | 委任した副エージェントの行を `model_config` 内で印付け（`$._delegate_from`）し、親の削除で孤児になってもセッション選択画面が散らからないように |
| 18 | ゲートウェイのメタデータを一本化。`display_name` / `origin_json` / `expiry_finalized` を `sessions.json` から埋め直し |
| 20 | モデル別の使用量の割り当て。過去のセッションごとの合計値から `session_model_usage` の行を作成 |
| 22 | タスクの軸を加えた使用量の割り当て。`task` 列が PRIMARY KEY に加わるように `session_model_usage` を作り直し |
| 23 | FTS の保存方式の見直し。v11 のインライン方式の複製を外部コンテンツ方式の FTS テーブルに置き換え（既存のデータベースは希望した場合のみ移行） |
| 25 | システムプロンプトのスナップショットの重複をなくし、`system_prompts` テーブルにまとめます（以前の行内の `sessions.system_prompt` 列は、読み取りの代替として残ります） |
| 29 | cron のセッションをトライグラム（部分一致・CJK）索引から外す。`messages_fts_trigram_src` ビューとトリガーが `sessions.source` で絞り込み、一度だけの作り直しで過去の行を掃除 |
| 30 | 委任先（副エージェント）のセッションもトライグラム索引から外す。判定は `source='subagent'` か `$._delegate_from` の印（`FTS_TRIGRAM_SESSION_SQL`）。行は `messages` と通常の単語索引 `messages_fts` に残るので `session_search` では見つかり、約 2.6 倍に膨らむトライグラムの影テーブルだけが小さくなる。作り直しは v29 と同じく一度だけ |
| 31 | `messages.message_uid`、`absorbed_message_uids`、`tool_call_uids`、`tool_call_uid`（宣言的な列追加）。列ができる前からある全行に新しい `message_uid` を埋める（2,000 id ずつの塊に分け、塊ごとに短い書き込みにする。1 回の起動では最初の塊のあと約 1 秒だけ進め、次の起動で `message_uid_backfill_id` のメタ情報のカーソルから再開し、`message_uid_backfill` の印で終わる。そのため大きな保存領域でも表全体の書き込みロックを握り続けない）。さらに uid なしで挿入された行（古いビルドがこの保存領域へ書き込んだ場合）に 1 つ発行する `messages_message_uid_insert` トリガーを加える。これで v31 の保存領域は、すべての行を ID 付きで利用側へ渡す（ツール呼び出しの uid は行が次に書き込まれるときに発行し、結果は復元時に対にする） |
| 32 | データの移行はありません。v31 で宣言したテーブルと列（`SCHEMA_SQL` と `_reconcile_columns()` がすでに作成済み）がストアにあることを記録します |
| 33 | `model_config` から `$._delegate_from` の印が失われた、委任のサブエージェントの行（親を持つ `source='subagent'`）に印を付け直します。親を再開したときに、子を続きとしてたどることがなくなります |
| 34 | サブエージェントとして作られ、あとから `/handoff` で引き渡されたセッションに、チャットが引き取ったという印（`$._chat_adopted`）を付けます。経路のガードは、それらを取り込まれたものとして追い出さずに残します |
| 35 | 継続の処理が別の所有者のセッションで上書きしてしまった子セッションに、`$._delegate_from` の印を戻します。子が親自身の続きとして読まれることがなくなります |

上の表に出てこないバージョンは、`_reconcile_columns()` が処理した宣言的な列追加です（バージョンを上げるだけで、データ移行はありません）。

データ移行の連なりは、`schema_version` を最後に一度だけ書き込みます。FTS5 が使えない間は一度も書き込みません。一度書き込まれると、バージョンで区切った埋め直し（v16/v18/v20/v25/v33）が再び走ることはありません。これまでどおり、v16、v20、v33 はロック以外の `OperationalError` で、v18 はロック以外のあらゆる例外で、その段階を飛ばします。一方、別のプロセスが書き込みロックを握っているために起きた SQLite のロックエラーは、飛ばさずにそのまま上へ伝わります。そのため、開く処理のロック待ちのループが、バージョンを書き込む前に、期限まで開く処理全体をやり直します。FTS5 が使えない間はバージョンが書き込まれないので、そこでロックエラーが起きても今回開いたときの埋め直しを飛ばすだけで（次に開いたときにやり直されます）、開く処理が失敗することはありません。v25 のプロンプトの重複除去は、これまでどおりロックを含むあらゆる `OperationalError` で止まります。処理が届かなかった行では、インラインの `system_prompt` が読み取り時の代わりとして残ります。

宣言的な列追加では `ALTER TABLE ADD COLUMN` を try/except で包み、列がすでにある場合に備えています（何度実行しても同じ結果になります）。

## 書き込み競合の扱い {#write-contention-handling}

今も複数のプロセスが 1 つの `state.db` を開きます。ゲートウェイ（正規のセッションに書き込む側）、
読み取り専用で閲覧する側（ダッシュボード、`hermes sessions list`）、保守用のコマンド、
セッション以外のテーブルに書き込む側です。SQLite バックエンドで保存領域を保持する役（`persistence/sqlite/_holder.py` の `StoreHolder`）は、
書き込みの競合を次のように処理します。

- **SQLite のタイムアウトを短く**（既定の 30 秒ではなく 1 秒）
- **アプリ側での再試行に制限時間を設ける**。ランダムな揺らぎを持たせます（最初の 2 秒は 20〜150 ミリ秒、そのあとは 250 ミリ秒〜1 秒）。持ち時間は通常の書き込みが 20 秒、会話記録の書き込みが 60 秒（失敗するとそのターンが打ち切られるため）、記録目的だけの活動ログの書き込みが 0.5 秒です
- **BEGIN IMMEDIATE** のトランザクションで、ロックの競合をトランザクション開始時に表面化させる
- **WAL のチェックポイント**を書き込み 50 回成功ごとに実行（PASSIVE モード）

これにより、SQLite の内部的な待ち時間が決まりきっているせいで競合する書き手が
同じ間隔でいっせいに再試行してしまう「行列効果」を避けられます。

```
_WRITE_PATIENCE_S, _TRANSCRIPT_WRITE_PATIENCE_S, _ACTIVITY_WRITE_PATIENCE_S = 20.0, 60.0, 0.5
_WRITE_RETRY_MIN_S, _WRITE_RETRY_MAX_S = 0.020, 0.150
_WRITE_RETRY_SLOW_MIN_S, _WRITE_RETRY_SLOW_MAX_S = 0.250, 1.000
_CHECKPOINT_EVERY_N_WRITES = 50
```

書き手が持ち時間を使い切ると、そのターンは `session_persistence_failed:locked` で
終わります。さらに Linux では `persistence/sqlite/_state/lockowners.py` が WARNING を出し、その時点で
ロックを握っていたプロセスを名前付きで記録します
（`PID 594094 (hermes --worktree --yolo) holds WAL write lock on state.db-shm`）。
これは `/proc/locks` から読み取ったもので、SQLite のバイト範囲 `fcntl` ロックは
ロックの種類をオフセットで表しています（`state.db-shm` の 120 バイト目が WAL の書き込み、
121 がチェックポイント、123〜127 が読み取り枠。`state.db` 側の 1 GiB の pending バイトの
ページはロールバックジャーナルの PENDING / RESERVED / SHARED です）。開いている
ファイル記述子を調べるやり方ではこの区別ができません。Hermes のプロセスはどれも
この DB を開いているからです。`database is locked` の失敗のすぐ隣に出るこの行を、
`~/.hermes/logs/errors.log` で探してください。

ロックの競合は、メッセージの文面ではなく SQLite の結果コード（`SQLITE_BUSY` /
`SQLITE_LOCKED`、`storage_errors.is_sqlite_lock_error`）で見分けます。ロールバックジャーナル
（`delete`）モードでは、FTS5 のテーブルのコンストラクタの中でロックを失うと、`SQLITE_BUSY` と
`vtable constructor failed:
messages_fts` という文面で届きます。これも `database is locked` と同じ扱いです。書き込みできる
保存領域を開くときは最大 `_WRITE_PATIENCE_S` まで待ちます。読み取り専用で開くときは、読み取りの持ち時間
`_READ_BUSY_TIMEOUT_S`（5 秒）を1回だけ待ちます。ロックがそれより長く続くと、ダッシュボードは
500 ではなく 503（busy）を返します。

## よく使う操作 {#common-operations}

アプリケーションのコードは、ただ 1 つの入口である `persistence_assembly` を通じて保存領域を扱います。`open_persistence(scope)` は、1 つのエージェントの保存領域に結び付いたハンドルを返します。ハンドルは機能ごとに 1 つずつリポジトリ（`sessions`、`messages`、`lineage`、`search`、`maintenance`、`state_meta` など）を持っており、エージェントを引数に取る操作はありません。契約とその型付きの記録は `persistence/` にあり、`persistence/sqlite/` の SQLite バックエンドがそれを実装しています。asyncio のイベントループ上で動くコードは、await できる窓口 `store.aio` を使います（`await store.aio.messages.read_transcript(...)`）。各呼び出しはループの外で実行されます。

### 初期化 {#initialize}

```python
from pathlib import Path
from persistence_assembly import open_persistence, open_persistence_reader, profile_scope

store = open_persistence(profile_scope())          # Default: get_hermes_home() / "state.db"
store = open_persistence(profile_scope("coder"))   # A named profile's store
store = open_persistence(profile_scope(home=Path("~/.hermes/cache/scratch/test-home").expanduser()))  # <home>/state.db
store.close()                                      # Each handle releases its reference once

# Read-only access never creates, migrates or repairs a store
with open_persistence_reader("coder") as reader:
    count = reader.sessions.count_sessions()
```

同じエージェントのハンドルは、1 つのプロセスの中で 1 つのバックエンドを共有します。ハンドルを開いただけではファイルに触れません。保存領域が開かれるのはハンドルを最初に使ったときで、`open_persistence(scope, eager=True)` を使えばその場で開かれます。そのため、開けない保存領域の場合は、その時点で型付きのエラーが発生します。

### セッションの作成と管理 {#create-and-manage-sessions}

```python
from persistence.conversation.sessions import NewSession

# Create a new session
store.sessions.create(NewSession(
    session_id="sess_abc123",
    source="cli",
    model="anthropic/claude-sonnet-4.6",
    user_id="user_1",
    parent_session_id=None,  # or previous session ID for lineage
))

# End a session
store.sessions.end("sess_abc123", "user_exit")

# Reopen a session (clear ended_at/end_reason)
store.sessions.reopen("sess_abc123")
```

### メッセージの保存 {#store-messages}

```python
from persistence.conversation.messages import NewMessage

msg_id = store.messages.append("sess_abc123", NewMessage(
    role="assistant",
    content="Here's the answer...",
    tool_calls=({"id": "call_1", "function": {"name": "terminal", "arguments": "{}"}},),
    token_count=150,
    finish_reason="stop",
    reasoning="Let me think about this...",
))
```

### メッセージの取り出し {#retrieve-messages}

```python
# Stored rows with all metadata (TranscriptRow records; as_wire_row() gives the dict)
rows = store.messages.read_transcript("sess_abc123")

# OpenAI conversation format (for API replay)
conversation = [m.as_openai_message() for m in store.messages.read_conversation("sess_abc123")]
# Returns: [{"role": "user", "content": "..."}, {"role": "assistant", ...}]
```

`TranscriptRead` と `ConversationRequest`（同じモジュール）を使うと、どの表示で読むか（有効な行、表示用の行、全行）、どのページを読むか、圧縮の系譜を根元から先端まで読むかどうかを選べます。

### セッションのタイトル {#session-titles}

```python
# Set a title (must be unique among non-NULL titles; TitleConflict otherwise)
store.sessions.set_title("sess_abc123", "Fix Docker Build")

# Resolve by title (returns most recent in lineage)
session_id = store.sessions.resolve_by_title("Fix Docker Build")

# Auto-generate next title in lineage
next_title = store.sessions.next_title_in_lineage("Fix Docker Build")
# Returns: "Fix Docker Build #2"
```

## 全文検索 {#full-text-search}

`search` リポジトリの `search_messages()` は FTS5 のクエリ構文に対応しており、利用者が入力した文字列は自動で無害化されます。

### 基本の検索 {#basic-search}

```python
hits = store.search.search_messages("docker deployment")
```

### FTS5 のクエリ構文 {#fts5-query-syntax}

| 書き方 | 例 | 意味 |
|--------|---------|---------|
| キーワード | `docker deployment` | 両方の語を含む（暗黙の AND） |
| 引用符で囲む | `"exact phrase"` | その語順どおりに一致 |
| 論理和の OR | `docker OR kubernetes` | どちらかの語を含む |
| 否定の NOT | `python NOT java` | その語を除く |
| 前方一致 | `deploy*` | 先頭が一致 |

### 絞り込み検索 {#filtered-search}

```python
# Search only CLI sessions
hits = store.search.search_messages("error", source_filter=["cli"])

# Exclude gateway sessions
hits = store.search.search_messages("bug", exclude_sources=["telegram", "discord"])

# Search only user messages
hits = store.search.search_messages("help", role_filter=["user"])
```

### 検索結果の形式 {#search-results-format}

各ヒットは `SearchHit` の記録（`persistence/conversation/search.py`）で、次の項目を持ちます。
- `message_id`、`session_id`、`role`、`timestamp`、`tool_name`
- `snippet`: FTS5 が作る抜粋。一致部分に `>>>match<<<` の印が付きます
- `context`: 一致の直前のメッセージ、一致したメッセージそのもの、直後のメッセージを `SearchContext` の記録として持ちます（本文は 200 文字で切られます）
- `source`、`model`、`session_started`: 親セッションから取得

SQLite バックエンドの `_sanitize_fts5_query()`（`persistence/sqlite/conversation/_store/search.py`）は、次のような際どい入力を処理します。
- 対になっていない引用符や特殊文字を取り除く
- ハイフンを含む語を引用符で囲む（`chat-send` → `"chat-send"`）
- 末尾に残った論理演算子を取り除く（`hello AND` → `hello`）

## セッションの系譜 {#session-lineage}

セッションは `parent_session_id` によって連なりを作れます。ゲートウェイで
文脈の圧縮が起きてセッションが分かれたときにこうなります。

### クエリ: セッションの系譜をたどる {#query-find-session-lineage}

```sql
-- Find all ancestors of a session
WITH RECURSIVE lineage AS (
    SELECT * FROM sessions WHERE id = ?
    UNION ALL
    SELECT s.* FROM sessions s
    JOIN lineage l ON s.id = l.parent_session_id
)
SELECT id, title, started_at, parent_session_id FROM lineage;

-- Find all descendants of a session
WITH RECURSIVE descendants AS (
    SELECT * FROM sessions WHERE id = ?
    UNION ALL
    SELECT s.* FROM sessions s
    JOIN descendants d ON s.parent_session_id = d.id
)
SELECT id, title, started_at FROM descendants;
```

### クエリ: 直近のセッションと冒頭の抜粋 {#query-recent-sessions-with-preview}

```sql
SELECT s.*,
    COALESCE(
        (SELECT SUBSTR(m.content, 1, 63)
         FROM messages m
         WHERE m.session_id = s.id AND m.role = 'user' AND m.content IS NOT NULL
         ORDER BY m.timestamp, m.id LIMIT 1),
        ''
    ) AS preview,
    COALESCE(
        (SELECT MAX(m2.timestamp) FROM messages m2 WHERE m2.session_id = s.id),
        s.started_at
    ) AS last_active
FROM sessions s
ORDER BY s.started_at DESC
LIMIT 20;
```

### クエリ: トークン使用量の統計 {#query-token-usage-statistics}

```sql
-- Total tokens by model
SELECT model,
       COUNT(*) as session_count,
       SUM(input_tokens) as total_input,
       SUM(output_tokens) as total_output,
       SUM(estimated_cost_usd) as total_cost
FROM sessions
WHERE model IS NOT NULL
GROUP BY model
ORDER BY total_cost DESC;

-- Sessions with highest token usage
SELECT id, title, model, input_tokens + output_tokens AS total_tokens,
       estimated_cost_usd
FROM sessions
ORDER BY total_tokens DESC
LIMIT 10;
```

## 書き出しと後始末 {#export-and-cleanup}

```python
from hermes_constants import get_hermes_dir
from persistence.conversation.messages import ReplaceMode

# The profile's retained native inputs, removed with the sessions that hold them.
media_root = str((get_hermes_dir("cache/documents", "document_cache") / "native-inputs").resolve())

# Export a single session with messages (SessionExport: .session row, .messages)
export = store.maintenance.export_session("sess_abc123")

# Export all sessions (with messages)
all_exports = store.maintenance.export_all(source="cli")

# Delete old sessions (only ended sessions); returns PruneResult(count, deleted_ids)
result = store.maintenance.prune_sessions(older_than_days=90, media_root=media_root)
result = store.maintenance.prune_sessions(older_than_days=30, source="telegram", media_root=media_root)

# Clear messages but keep the session record
store.messages.replace_transcript("sess_abc123", [], ReplaceMode.DESTRUCTIVE)

# Delete session and all messages; returns the removed ids
store.sessions.delete("sess_abc123", media_root=media_root)
```

## データベースの置き場所 {#database-location}

既定のパス: `get_hermes_home() / "state.db"` — 既定のエージェントなら `~/.hermes/state.db`、
名前付きのエージェントなら `~/.hermes/profiles/<name>/state.db`、あるいは
`HERMES_HOME` が指す場所です（[Hermes のホームとエージェントの分離](#hermes-home-and-profile-isolation)を参照）。

データベース本体、WAL ファイル（`state.db-wal`）、共有メモリのファイル
（`state.db-shm`）は、いずれも同じディレクトリに作られます。
