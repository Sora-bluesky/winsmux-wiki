---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "プロバイダーのインターフェース"
description: "Python プラグイン SDK のプロバイダーのインターフェースです。"
upstream_path: developer-guide/plugins/sdk/providers.md
upstream_blob: de1ea01d13b90a8048ef283f4790a75d8e8dbd0e
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/providers
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

プロバイダーのインスタンスには `Plugin.provider(instance)` を、メモリーには `Plugin.memory(factory)` を使います。モデルプロバイダーについては [`ProviderProfile`](/hermes/docs/developer-guide/plugins/sdk/provider-profile/#provider-profile) を参照してください。

## ContextEngine {#context-engine}

すべてのコンテキストエンジンが実装しなければならない基底クラスです。

`from hermes_sdk.context import ContextEngine` または `from hermes_sdk.providers import ContextEngine`

```python
class ContextEngine(ABC):
    last_prompt_tokens: int = 0
    last_completion_tokens: int = 0
    last_total_tokens: int = 0
    threshold_tokens: int = 0
    context_length: int = 0
    compression_count: int = 0
    awaiting_real_usage_after_compression: bool = False
    threshold_percent: float = 0.75
    protect_first_n: int = 3
    protect_last_n: int = 6
    emit_automatic_compaction_status: bool = True
```

### ContextEngine.name {#context-engine-name}

短い識別子です（例: 'compressor'、'lcm'）。

サブクラスで必ず実装します。

```python
ContextEngine.name: str
```

### ContextEngine.update_from_response {#context-engine-update-from-response}

LLM を呼び出すたびに、記録しているトークン使用量を更新します。

サブクラスで必ず実装します。

```python
ContextEngine.update_from_response(usage: dict[str, Any]) -> None
```

### ContextEngine.should_compress {#context-engine-should-compress}

このターンで圧縮を実行すべきなら True を返します。

サブクラスで必ず実装します。

```python
ContextEngine.should_compress(prompt_tokens: int | None = None) -> bool
```

### ContextEngine.should_compress_info {#context-engine-should-compress-info}

`(should_compress, reason)` を返します。

```python
ContextEngine.should_compress_info(prompt_tokens: int | None = None) -> tuple[bool, str | None]
```

### ContextEngine.compress {#context-engine-compress}

`messages` を、枠に収まる有効な OpenAI 形式のリストに圧縮します。

サブクラスで必ず実装します。

```python
ContextEngine.compress(messages: list[dict[str, Any]], current_tokens: Optional[int] = None, focus_topic: Optional[str] = None, force: bool = False, memory_context: str = '') -> list[dict[str, Any]]
```

### ContextEngine.prune_tool_results_only {#context-engine-prune-tool-results-only}

LLM を呼び出さずに、古いツール結果の中身を決まった手順で切り詰めます。

```python
ContextEngine.prune_tool_results_only(messages: list[dict[str, Any]], current_tokens: int | None = None, *, cold_cache: bool = False, turn_start: int | None = None) -> tuple[list[dict[str, Any]], int]
```

### ContextEngine.select_context {#context-engine-select-context}

生成の前に、「この」リクエストで使うコンテキストを必要に応じて *選択* します（置き換えます）。

```python
ContextEngine.select_context(request_messages: list[dict[str, Any]], *, conversation_messages: list[dict[str, Any]] | None = None, incoming_message: dict[str, Any] | None = None, budget_tokens: int = 0) -> list[dict[str, Any]] | None
```

### ContextEngine.on_turn_complete {#context-engine-on-turn-complete}

終わったターンを観測し（`select_context()` と対になります）、次のリクエストに向けて経路選択の状態を索引に登録したり更新したりします。

```python
ContextEngine.on_turn_complete(messages: list[dict[str, Any]], usage: dict[str, Any] | None = None, **kwargs: Any) -> None
```

### ContextEngine.should_compress_preflight {#context-engine-should-compress-preflight}

API を呼び出す前に行う、負荷の軽い大まかな確認です（実際のトークン数はまだ分かりません）。デフォルトでは行いません。

```python
ContextEngine.should_compress_preflight(messages: list[dict[str, Any]]) -> bool
```

### ContextEngine.should_defer_preflight_to_real_usage {#context-engine-should-defer-preflight-to-real-usage}

事前の確認で、誤差の大きい概算よりも直近の実際の使用量を信頼すべき場合に True になります（圧縮済みのリクエストがすでに収まったあとで、もう一度圧縮するのを防ぎます）。

```python
ContextEngine.should_defer_preflight_to_real_usage(rough_tokens: int) -> bool
```

### ContextEngine.get_automatic_compaction_status_message {#context-engine-get-automatic-compaction-status-message}

自動圧縮のときにユーザーへ見せるステータスです。表示しない場合は `None` です。

```python
ContextEngine.get_automatic_compaction_status_message(*, phase: str, default_message: str, **context: Any) -> str | None
```

### ContextEngine.has_content_to_compress {#context-engine-has-content-to-compress}

ゲートウェイの `/compress` を実行する前の確認です。False なら、LLM を呼び出さずに「nothing to compress yet」と報告します（たとえば、会話の記録がすべて保護されている場合）。

```python
ContextEngine.has_content_to_compress(messages: list[dict[str, Any]]) -> bool
```

### ContextEngine.bind_host {#context-engine-bind-host}

所有元のエージェントのホストハンドルを、作成後、`on_session_start` の前に1回だけ受け取ります。

```python
ContextEngine.bind_host(host: EngineHost) -> None
```

[`EngineHost`](/hermes/docs/developer-guide/plugins/sdk/context/#engine-host) も参照してください。

### ContextEngine.on_turn_snapshot {#context-engine-on-turn-snapshot}

使用中の履歴への参照を持たずに、確定したターンを観測します。

```python
ContextEngine.on_turn_snapshot(turn: TurnSnapshot) -> None
```

[`TurnSnapshot`](/hermes/docs/developer-guide/plugins/sdk/context/#turn-snapshot) も参照してください。

### ContextEngine.on_compaction_started {#context-engine-on-compaction-started}

ホストが `compress()` を呼び出す直前です。同じ試行について、このあと `on_compaction_ended` が1回呼ばれます。

```python
ContextEngine.on_compaction_started(event: CompactionStarted) -> None
```

[`CompactionStarted`](/hermes/docs/developer-guide/plugins/sdk/context/#compaction-started) も参照してください。

### ContextEngine.on_compaction_ended {#context-engine-on-compaction-ended}

試行の結果です。ホストが自分のトランザクションを確定する手動の `/compress` は、そのトランザクションがコミットまたはロールバックされた時点で終わります。

```python
ContextEngine.on_compaction_ended(event: CompactionEnded) -> None
```

[`CompactionEnded`](/hermes/docs/developer-guide/plugins/sdk/context/#compaction-ended) も参照してください。

### ContextEngine.on_session_start {#context-engine-on-session-start}

セッションの開始時に、保存済みの状態を読み込みます。kwargs には hermes_home、platform、model が入ることがあります。

```python
ContextEngine.on_session_start(session_id: str, **kwargs) -> None
```

### ContextEngine.on_session_end {#context-engine-on-session-end}

セッションの本当の区切り（CLI の終了、/reset、ゲートウェイでの期限切れ）で呼ばれます。ターンごとに呼ばれることはありません。

```python
ContextEngine.on_session_end(session_id: str, messages: list[dict[str, Any]]) -> None
```

### ContextEngine.compaction_session {#context-engine-compaction-session}

このエンジンのためにホストが所有する `CompactionSession` です。そのウィンドウは `context_length` と `threshold_tokens` に従います（`agent.compaction.turn.runtime_bridge.engine_policy`）。ホストは、プロバイダーが示したウィンドウに合わせて上限を抑えるためにこれを読み取り、セッションの区切りでリセットします。エンジン側で操作する必要はありません。

```python
ContextEngine.compaction_session: CompactionSession
```

### ContextEngine.reset_compaction_session {#context-engine-reset-compaction-session}

セッションの区切りでホストが呼び出します。`compaction_session` のラッチ（一度立つと保持される状態）と、ウィンドウの上限の抑制を解除します。

```python
ContextEngine.reset_compaction_session() -> None
```

### ContextEngine.discard_pending_compaction_verdict {#context-engine-discard-pending-compaction-verdict}

圧縮済みのスレッドやセッションが置き換えられたとき（Codex スレッドの廃止、プロンプトやプロバイダーの変更、セッションのリセット）に、ホストが呼び出します。保留中の判定（`awaiting_real_usage_after_compression`）は破棄されます。

```python
ContextEngine.discard_pending_compaction_verdict() -> None
```

### ContextEngine.on_session_reset {#context-engine-on-session-reset}

/new または /reset のときに、セッションごとの状態をリセットします（デフォルトではカウンターとトークンの記録）。

```python
ContextEngine.on_session_reset() -> None
```

### ContextEngine.get_tool_schemas {#context-engine-get-tool-schemas}

このエンジンがエージェントに公開するツールのスキーマです（デフォルトでは何も公開しません）。

```python
ContextEngine.get_tool_schemas() -> list[dict[str, Any]]
```

### ContextEngine.handle_tool_call {#context-engine-handle-tool-call}

このエンジンのツールへの呼び出しを処理します。必ず JSON 文字列を返してください。kwargs には `messages`（メモリ上で使用中のリスト）が入ることがあります。

```python
ContextEngine.handle_tool_call(name: str, args: dict[str, Any], **kwargs) -> str
```

### ContextEngine.get_status {#context-engine-get-status}

run_agent.py が求める標準のフィールドを持つ、ステータスの辞書です。

```python
ContextEngine.get_status() -> dict[str, Any]
```

### ContextEngine.clone_for_agent {#context-engine-clone-for-agent}

プラグインが登録したエンジンの、エージェントごとのインスタンスです（プラグインシステムが持つ共有インスタンスは1つだけです。子の update_model() が親のエンジンを変更しないように、AIAgent ごとに専用のインスタンスを渡します）。エンジンがコピーできない状態（ロックや DB 接続）を持つ場合は、このメソッドを上書きしてください。永続的なバックエンドを共有し、変更可能な枠の状態だけをコピーした新しいエンジンを返します。

```python
ContextEngine.clone_for_agent() -> ContextEngine
```

### ContextEngine.update_model {#context-engine-update-model}

モデルの切り替えやフォールバックのときに、threshold_tokens を計算し直します（ほかの処理も必要なら上書きしてください）。

```python
ContextEngine.update_model(model: str, context_length: int, base_url: str = '', api_key: str = '', provider: str = '', api_mode: str = '') -> None
```

## MemoryProvider {#memory-provider}

メモリープロバイダーの抽象基底クラスです。

`from hermes_sdk.memory import MemoryProvider` または `from hermes_sdk.providers import MemoryProvider`

```python
class MemoryProvider(ABC):
    pre_compress_checkpoint_api_version = 1
```

### MemoryProvider.name {#memory-provider-name}

このプロバイダーの短い識別子です（例: 'builtin'、'honcho'、'hindsight'）。

サブクラスで必ず実装します。

```python
MemoryProvider.name: str
```

### MemoryProvider.is_available {#memory-provider-is-available}

設定と認証情報がそろい、使える状態かどうかを返します。有効にするかどうかはこの結果で決まります。確認するのは設定と依存関係だけにし、ネットワークには接続しません。

サブクラスで必ず実装します。

```python
MemoryProvider.is_available() -> bool
```

### MemoryProvider.initialize {#memory-provider-initialize}

エージェントの起動時に1回だけ初期化します（接続、リソース、スレッド）。

サブクラスで必ず実装します。

```python
MemoryProvider.initialize(session_id: str, **kwargs) -> None
```

### MemoryProvider.bind_store {#memory-provider-bind-store}

初期化の前に、セッションを読み取るためのリーダーを受け取ります。リーダーはセッションの切り替わりに追従し、シャットダウン時に無効になります。

```python
MemoryProvider.bind_store(store: MemoryStore) -> None
```

[`MemoryStore`](/hermes/docs/developer-guide/plugins/sdk/memory/#memory-store) も参照してください。

### MemoryProvider.unavailable_reason {#memory-provider-unavailable-reason}

「プロバイダーが使えない」という警告に添える、ユーザー向けのヒントです（この場合、`initialize()` は実行されません）。

```python
MemoryProvider.unavailable_reason() -> str
```

### MemoryProvider.system_prompt_block {#memory-provider-system-prompt-block}

システムプロンプトに入れる、内容の変わらないテキストです。不要なら "" を返します。思い出したコンテキストは、ここではなく prefetch() で渡します。

```python
MemoryProvider.system_prompt_block() -> str
```

### MemoryProvider.prefetch {#memory-provider-prefetch}

次のターンに向けて思い出したコンテキストを、整形して返します（なければ ""）。すばやく返す必要があるため、思い出す処理はバックグラウンドで行い、キャッシュした結果を返してください。`session_id` は、同時に動くセッションを区別するために使います。

```python
MemoryProvider.prefetch(query: str, *, session_id: str = '') -> str
```

### MemoryProvider.queue_prefetch {#memory-provider-queue-prefetch}

各ターンのあとに、バックグラウンドで思い出す処理を予約します。結果は次のターンで prefetch() が使います。

```python
MemoryProvider.queue_prefetch(query: str, *, session_id: str = '') -> None
```

### MemoryProvider.recall_status {#memory-provider-recall-status}

直近の `prefetch` が差し込んだ内容を示します（`None` なら何も表示しません）。必ず最後の prefetch の結果だけを反映し、以前の古い件数を返してはいけません。

```python
MemoryProvider.recall_status() -> Optional[RecallStatus]
```

[`RecallStatus`](/hermes/docs/developer-guide/plugins/sdk/memory/#recall-status) も参照してください。

### MemoryProvider.sync_turn {#memory-provider-sync-turn}

完了したターンを保存します（処理は止めません）。`messages` は、それまでのやり取りを OpenAI 形式で並べたリストです。`turn_author`（`{"id", "name", "is_bot"}`）は、ユーザー側の発言を書いた人を示します。マネージャーがこれを渡すのは、シグネチャが受け付ける場合だけです。

```python
MemoryProvider.sync_turn(user_content: str, assistant_content: str, *, session_id: str = '', messages: Optional[list[dict[str, Any]]] = None, turn_author: Optional[dict[str, Any]] = None) -> None
```

### MemoryProvider.get_tool_schemas {#memory-provider-get-tool-schemas}

OpenAI の function calling 形式のスキーマ（{"name", "description", "parameters"}）を返します。なければ [] を返します。

サブクラスで必ず実装します。

```python
MemoryProvider.get_tool_schemas() -> list[dict[str, Any]]
```

### MemoryProvider.handle_tool_call {#memory-provider-handle-tool-call}

このプロバイダーのツールの呼び出しを処理します。必ず JSON 文字列を返してください。

```python
MemoryProvider.handle_tool_call(tool_name: str, args: dict[str, Any], **kwargs) -> str
```

### MemoryProvider.shutdown {#memory-provider-shutdown}

正常に終了させます。キューに残った処理を書き出し、接続を閉じます。

```python
MemoryProvider.shutdown() -> None
```

### MemoryProvider.on_turn_start {#memory-provider-on-turn-start}

ターンごとに呼び出されます。kwargs には remaining_tokens、model、platform、tool_count、author_id、author_name、author_is_bot、previous_message が含まれることがあります。`model` は、ターン開始時点での主モデルの ID です（未設定なら ""、mixture-of-agents ではプリセット名）。author で始まる3つの値は、今回のターンを書いた人を示します（いない場合は None、None、False）。共有セッションには複数の参加者がいるため、長く残す状態を個人にひも付けるプロバイダーは、この値をターンごとに読む必要があります。`previous_message` は、このターンの前にその人が最後に送ったメッセージから、秘密情報を取り除いたテキストです（最初のターンや、直前が画像だけの場合は ""）。Hermes が保持している会話履歴から取り出すので、再開したプロセスでも、動き続けていたプロセスがそのターンの終わりに予約した処理をやり直せます。Hermes が画像付きのターンに書き足したコンテキスト（思い出した記憶、プラグインやゲートウェイの注記）は含まれません。ただし、完全な保証はありません。実行環境がユーザーの発言として入れたと分かる行と /steer のメッセージは除かれますが、ゲートウェイが再起動後に再送する通知（cron の配信、プロセスのハートビート、監視を無効にした通知）は混ざることがあります。古い Hermes が保存した画像付きのターンや、修復や圧縮であとから別のターンと統合された画像付きのターンの注記も、混ざることがあります。

```python
MemoryProvider.on_turn_start(turn_number: int, message: str, **kwargs) -> None
```

### MemoryProvider.identity_signature {#memory-provider-identity-signature}

変わったときに、ゲートウェイがキャッシュしているエージェントを必ず破棄すべき、本人の対応付けに関わる値です（書き手の識別情報、別名の表、セッション名の接頭辞）。キーにはプロバイダー固有の名前空間を付け、値は JSON に変換できるものにします。ゲートウェイはメッセージを受信するたびに、初期化していないインスタンスでこれを呼び出すため、軽い読み取り専用の処理にしてください。

```python
MemoryProvider.identity_signature() -> dict[str, Any]
```

### MemoryProvider.on_session_end {#memory-provider-on-session-end}

セッションの終わりに情報を抽出します。呼び出されるのはセッションが本当に区切られたときだけで、ターンごとには呼び出されません。

```python
MemoryProvider.on_session_end(messages: list[dict[str, Any]]) -> None
```

### MemoryProvider.on_session_switch {#memory-provider-on-session-switch}

終了処理を挟まずに、プロセスの途中で session_id が割り当て直されたときに呼び出されます（/resume、/branch、/reset、/new、圧縮）。以降の書き込みが正しい記録に入るように、セッションごとの状態を結び付け直してください。`reset` が True になるのは、本当に新しい会話になったときだけです（バッファーを書き出します）。`rewound` は、ID は同じまま会話履歴が途中で切り詰められたことを示します。

```python
MemoryProvider.on_session_switch(new_session_id: str, *, parent_session_id: str = '', reset: bool = False, rewound: bool = False, **kwargs) -> None
```

### MemoryProvider.on_pre_compress {#memory-provider-on-pre-compress}

これから圧縮される `messages` から重要な情報を取り出します。結果は要約用のプロンプトに渡されます。

```python
MemoryProvider.on_pre_compress(messages: list[dict[str, Any]]) -> str
```

### MemoryProvider.on_delegation {#memory-provider-on-delegation}

完了した委任を、親の側で受け取ります（サブエージェントはプロバイダーのセッションを持ちません）。

```python
MemoryProvider.on_delegation(task: str, result: str, *, child_session_id: str = '', **kwargs) -> None
```

### MemoryProvider.get_config_schema {#memory-provider-get-config-schema}

`hermes memory setup` で使う設定項目を返します（なければ []）。使えるキーは、`key`、`description`、省略できる `secret`（.env に保存されます）、`required`、`default`、`choices`、`type`（text | integer | number | boolean）、`minimum`/`maximum`/`step`、`url`、`env_var`（秘密情報の環境変数を明示する場合。既定では自動で作られます）です。

```python
MemoryProvider.get_config_schema() -> list[dict[str, Any]]
```

### MemoryProvider.save_config {#memory-provider-save-config}

初期設定で入力された秘密でない `values` を、プロバイダー独自の設定に書き込みます。プラグインは必ず、これを上書きするか、環境変数だけを使う（スキーマのすべての項目に `env_var` を付ける）かのどちらかにしてください。

```python
MemoryProvider.save_config(values: dict[str, Any], hermes_home: str) -> None
```

### MemoryProvider.on_memory_write {#memory-provider-on-memory-write}

組み込みのメモリーツールによる書き込みを反映します（`action`: add | replace | remove、`target`: memory | user、`metadata`: write_origin、session_id、tool_name などの出どころ）。replace と remove では、`metadata["previous_content"]` に、組み込みストアのロック中に選ばれた項目の全文が入ります。メモリーツールの patch は replace として届き、`content` は編集後の項目全体になります。通知は、書き込みやまとめ処理がすべて成功したあとに送られます。まとめ処理の各操作からは、直前の操作の結果が見えます。すでにある項目の add は送られません。`metadata["scope_version"]` は、書き込み後に確定した対象の内容のバージョンです（`CommittedScopeVersions` を参照）。古い呼び出し元はこの項目を省くことがあります。`old_text` だけでは、項目を確実には特定できません。

```python
MemoryProvider.on_memory_write(action: str, target: str, content: str, metadata: Optional[dict[str, Any]] = None) -> None
```

### MemoryProvider.backup_paths {#memory-provider-backup-paths}

`hermes backup`/`import` の対象にする、HERMES_HOME の外にあるプロバイダーの状態を絶対パスで返します（ホームディレクトリの外にあるパスは対象になりません）。`initialize()` やネットワークがなくても必ず動くようにしてください。

```python
MemoryProvider.backup_paths() -> list[str]
```

### MemoryProvider.on_profile_created {#memory-provider-on-profile-created}

このプロバイダーを選んでいる設定のプロファイルが、`create_profile` で作られた直後に呼び出されます（CLI、ダッシュボード、デスクトップアプリ/TUI。複製したプロファイルは `memory.provider` を引き継ぎます）。プロファイルのインポートでは呼び出されません。プロファイルごとのプロバイダーの状態（ピアやホストの登録など）は、ここで用意します。

```python
MemoryProvider.on_profile_created(profile_name: str, hermes_home: str) -> None
```

### MemoryProvider.on_profile_renamed {#memory-provider-on-profile-renamed}

このプロバイダーを選んでいる設定のプロファイルの名前が変わったときに呼び出されます。`hermes_home` は新しいディレクトリです。プロバイダーが古いプロファイル名で保存しているものは、キーを付け替えてください。

```python
MemoryProvider.on_profile_renamed(old_name: str, new_name: str, hermes_home: str) -> None
```

### MemoryProvider.read_config_fields {#memory-provider-read-config-fields}

`{"values": {field key: stored native value}, "placeholders": {field key: text}}` を返します。`values` にないキーは未設定として扱われます。プレースホルダーは、空欄の項目が実際にどの値になるかを示します。保存済みの秘密情報を含めてもかまいません。その項目が設定済みだと示すためだけに使われ、外部に送られることはありません。

```python
MemoryProvider.read_config_fields(hermes_home: str) -> dict[str, Any]
```

### MemoryProvider.write_config_fields {#memory-provider-write-config-fields}

送信された項目（含まれているものだけ）を保存します。独自の値は変換済みで、`None` はキーの消去を表し、空でない秘密情報も含まれます（この処理が戻ると、本体がそれぞれを `env_key` の名前で `.env` に保存します）。保存を断るには `ValueError` を送出します（`json.JSONDecodeError` などのサブクラスも有効で、`plugins.isolation: host` でも同じです）。ダッシュボードには 400 として表示されます。

```python
MemoryProvider.write_config_fields(values: dict[str, Any], hermes_home: str) -> None
```

## ModelProvider {#model-provider}

モデルプロバイダーです。省略できるフックはプラグインのプロセスで動き、単純なデータだけを受け渡しします。

`from hermes_sdk.models import ModelProvider` または `from hermes_sdk.providers import ModelProvider`

```python
ModelProvider(
    name: str,
    transport: ApiEndpoint | ExternalProcess,
    aliases: tuple[str, ...] = (),
    display_name: str = '',
    models: tuple[str, ...] = (),
    supports_streaming: bool | None = None,
    usage_cost: Callable[[str, CallUsage], UsageCost | None] | None = None,
    account_usage: Callable[[ClientOptions], AccountUsage | None] | None = None,
    request_options: Callable[[RequestContext], Mapping[str, object]] | None = None,
    request_timeout_seconds: float | None = None,
    stale_timeout_seconds: float | None = None,
)
```

[`ApiEndpoint`](/hermes/docs/developer-guide/plugins/sdk/models/#api-endpoint)、[`ExternalProcess`](/hermes/docs/developer-guide/plugins/sdk/models/#external-process)、[`CallUsage`](/hermes/docs/developer-guide/plugins/sdk/models/#call-usage)、[`UsageCost`](/hermes/docs/developer-guide/plugins/sdk/models/#usage-cost)、[`ClientOptions`](/hermes/docs/developer-guide/plugins/sdk/models/#client-options)、[`AccountUsage`](/hermes/docs/developer-guide/plugins/sdk/models/#account-usage)、[`RequestContext`](/hermes/docs/developer-guide/plugins/sdk/models/#request-context) も参照してください。

### ModelProvider.register {#model-provider-register}

現在の検出範囲に登録します。分離されたプロファイルの取り込みも含みます。

```python
ModelProvider.register() -> None
```

### ModelProvider.profile {#model-provider-profile}

この宣言が表す、組み込みレジストリのプロファイルを返します。何も登録しません。

```python
ModelProvider.profile() -> ProviderProfile
```

[`ProviderProfile`](/hermes/docs/developer-guide/plugins/sdk/provider-profile/#provider-profile) も参照してください。

### ModelProvider.logins {#model-provider-logins}

有効な Hermes プロファイルにある、外部 CLI のアカウント情報を管理します。

```python
ModelProvider.logins() -> ExternalLogins
```

[`ExternalLogins`](/hermes/docs/developer-guide/plugins/sdk/models/#external-logins) も参照してください。

## DEFAULT_ASPECT_RATIO {#default-aspect-ratio}

リクエストに縦横比の指定がないか、未知の値が指定されたときに使う縦横比です。

`from hermes_sdk.providers import DEFAULT_ASPECT_RATIO`

```python
DEFAULT_ASPECT_RATIO = 'landscape'
```

## ActionResult {#action-result}

操作（クリック / 入力 / スクロール / ドラッグ / キー / 待機）の結果です。`ok` が示すのはツールと通信が成功したことだけで、操作の狙いが達成できたかどうかではありません。確認してから次の手段へ進む流れの中で次の段階を選ぶには、`effect` / `escalation`（cua-driver の構造化された判定）を読んでください。構造化された項目は省略でき、あとから追加されたものです。`structuredContent` を返さない古いドライバーでは `None` のままになり、動作は変わりません。

`from hermes_sdk.providers import ActionResult`

```python
ActionResult(
    ok: bool,
    action: str,
    message: str = '',
    capture: Optional[CaptureResult] = None,
    meta: dict[str, Any] = dict(),
    verified: Optional[bool] = None,
    effect: Optional[str] = None,
    escalation: Optional[dict[str, Any]] = None,
    path: Optional[str] = None,
    degraded: Optional[bool] = None,
    delivery_mode: Optional[str] = None,
    code: Optional[str] = None,
)
```

[`CaptureResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#capture-result) も参照してください。

## BrowserBackend {#browser-backend}

開いているページとやり取りするための経路です。登録とページの所有は、ホストが受け持ちます。

`from hermes_sdk.providers import BrowserBackend`

```python
class BrowserBackend(Protocol): ...
```

### BrowserBackend.name {#browser-backend-name}

バックエンドの名前です。

```python
BrowserBackend.name: str
```

### BrowserBackend.has_page {#browser-backend-has-page}

このタスクがすでに開いているページを持っているかどうかを返します。

```python
BrowserBackend.has_page(task_id: str) -> bool
```

### BrowserBackend.evaluate {#browser-backend-evaluate}

タスクが現在開いているページで JavaScript を評価します。`secret` は、式に認証情報が含まれることを示します。

```python
BrowserBackend.evaluate(task_id: str, expression: str, *, secret: bool) -> PageValue
```

[`PageValue`](/hermes/docs/developer-guide/plugins/sdk/providers/#page-value) も参照してください。

## BrowserPageBackend {#browser-page-backend}

`browser_vault` が、開いているページで JavaScript を評価できるプラグイン製のブラウザーです。

`from hermes_sdk.providers import BrowserPageBackend`

```python
class BrowserPageBackend(ProviderBase): ...
```

### BrowserPageBackend.name {#browser-page-backend-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
BrowserPageBackend.name: str
```

### BrowserPageBackend.display_name {#browser-page-backend-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name` です。

```python
BrowserPageBackend.display_name: str
```

### BrowserPageBackend.get_setup_schema {#browser-page-backend-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
BrowserPageBackend.get_setup_schema() -> dict[str, Any]
```

### BrowserPageBackend.has_page {#browser-page-backend-has-page}

このバックエンドが、`task_id` のために開いているページ（エージェントが移動したページ）をすでに持っていれば True を返します。

サブクラスで必ず実装します。

```python
BrowserPageBackend.has_page(task_id: str) -> bool
```

### BrowserPageBackend.evaluate {#browser-page-backend-evaluate}

タスクが現在開いているページで `expression` を評価し、その値を返します。失敗したときは例外を送出します。

サブクラスで必ず実装します。

```python
BrowserPageBackend.evaluate(task_id: str, expression: str, *, secret: bool) -> PageValue
```

[`PageValue`](/hermes/docs/developer-guide/plugins/sdk/providers/#page-value) も参照してください。

## BrowserProvider {#browser-provider}

クラウドブラウザーのバックエンドの抽象基底クラスです。

`from hermes_sdk.providers import BrowserProvider`

```python
class BrowserProvider(ProviderBase): ...
```

### BrowserProvider.name {#browser-provider-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
BrowserProvider.name: str
```

### BrowserProvider.display_name {#browser-provider-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name` です。

```python
BrowserProvider.display_name: str
```

### BrowserProvider.get_setup_schema {#browser-provider-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
BrowserProvider.get_setup_schema() -> dict[str, Any]
```

### BrowserProvider.is_available {#browser-provider-is-available}

このプロバイダーが呼び出しに応じられるなら True を返します。軽い確認（環境変数、読み取れるトークン、インポートできる依存関係）だけにし、ネットワークには決して接続しないでください。ツールの登録時と、`hermes tools` の画面を描くたびに実行されます。

サブクラスで必ず実装します。

```python
BrowserProvider.is_available() -> bool
```

### BrowserProvider.create_session {#browser-provider-create-session}

クラウドブラウザーのセッションを作り、モジュールの docstring に書かれたメタデータの辞書を返します。`ValueError`（認証情報がない）か `RuntimeError`（ネットワークや API の失敗）を送出することがあり、振り分け側がその内容をユーザーに伝えます。

サブクラスで必ず実装します。

```python
BrowserProvider.create_session(task_id: str) -> dict[str, object]
```

### BrowserProvider.close_session {#browser-provider-close-session}

プロバイダーのセッション ID を指定して、クラウドのセッションを解放します。成功なら True、失敗なら False を返します。例外は送出しないでください（ログに残して False を返せば、振り分け側の後片付けのループが止まりません）。

サブクラスで必ず実装します。

```python
BrowserProvider.close_session(session_id: str) -> bool
```

### BrowserProvider.emergency_cleanup {#browser-provider-emergency-cleanup}

atexit やシグナルハンドラーから呼び出される、できる範囲での後片付けです。認証情報がない場合やネットワークエラーが起きた場合にも耐え、例外は決して送出しないでください。

サブクラスで必ず実装します。

```python
BrowserProvider.emergency_cleanup(session_id: str) -> None
```

## CaptureResult {#capture-result}

画面キャプチャの結果です。mode="vision" では png_b64 だけ、mode="ax" では elements だけが入ります。mode="som"（既定）では両方が入り、PNG にはバックエンドが描いた番号がすでに重なっていて、`elements` には番号と要素の対応が入ります。

`from hermes_sdk.providers import CaptureResult`

```python
CaptureResult(
    mode: str,
    width: int,
    height: int,
    png_b64: Optional[str] = None,
    elements: list[UIElement] = list(),
    app: str = '',
    window_title: str = '',
    png_bytes_len: int = 0,
    image_mime_type: Optional[str] = None,
    note: str = '',
    ax_max_elements: int = 0,
)
```

[`UIElement`](/hermes/docs/developer-guide/plugins/sdk/providers/#uielement) も参照してください。

## ComputerUseBackend {#computer-use-backend}

最初に使う前に `start()` を、シャットダウン時に `stop()` を呼び出します。ポインターとキーボードの操作は、`delivery_mode`（background（既定）| foreground）と `bring_to_front` を受け取ります。`button` は left | right | middle、`modifiers` はキー名のリストです。`element` の引数は、直前のキャプチャで付いた1から始まる SOM の番号です。`direction` は up | down | left | right、`amount` はホイールの目盛り数です。`keys` は 'cmd+s'、'ctrl+alt+t'、'return' のようなキーの組み合わせです。

`from hermes_sdk.providers import ComputerUseBackend`

```python
class ComputerUseBackend(ABC):
    input_fence: Optional[Callable[[], None]] = None
```

### ComputerUseBackend.input_target {#computer-use-backend-input-target}

キャプチャやフォーカスのあとに、入力を受け取るアプリケーションとウィンドウです。

```python
ComputerUseBackend.input_target() -> InputTarget
```

[`InputTarget`](/hermes/docs/developer-guide/plugins/sdk/providers/#input-target) も参照してください。

### ComputerUseBackend.start {#computer-use-backend-start}

ドライバーを準備します。最初に使う前に呼び出されます。

サブクラスで必ず実装します。

```python
ComputerUseBackend.start() -> None
```

### ComputerUseBackend.stop {#computer-use-backend-stop}

シャットダウン時にドライバーを解放します。

サブクラスで必ず実装します。

```python
ComputerUseBackend.stop() -> None
```

### ComputerUseBackend.is_available {#computer-use-backend-is-available}

このホストで今ドライバーを動かせるかどうかを返します。

サブクラスで必ず実装します。

```python
ComputerUseBackend.is_available() -> bool
```

### ComputerUseBackend.capture {#computer-use-backend-capture}

画面全体、アプリケーション、または1つのウィンドウをキャプチャします。

サブクラスで必ず実装します。

```python
ComputerUseBackend.capture(mode: str = 'som', app: Optional[str] = None, pid: Optional[int] = None, window_id: Optional[int] = None) -> CaptureResult
```

[`CaptureResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#capture-result) も参照してください。

### ComputerUseBackend.click {#computer-use-backend-click}

直前のキャプチャにある要素、または指定した位置をクリックします。

サブクラスで必ず実装します。

```python
ComputerUseBackend.click(*, element: Optional[int] = None, x: Optional[int] = None, y: Optional[int] = None, button: str = 'left', click_count: int = 1, modifiers: Optional[list[str]] = None, delivery_mode: Optional[str] = None, bring_to_front: bool = False) -> ActionResult
```

[`ActionResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#action-result) も参照してください。

### ComputerUseBackend.drag {#computer-use-backend-drag}

2つの要素や位置の間をドラッグします。

サブクラスで必ず実装します。

```python
ComputerUseBackend.drag(*, from_element: Optional[int] = None, to_element: Optional[int] = None, from_xy: Optional[tuple[int, int]] = None, to_xy: Optional[tuple[int, int]] = None, button: str = 'left', modifiers: Optional[list[str]] = None, delivery_mode: Optional[str] = None, bring_to_front: bool = False) -> ActionResult
```

[`ActionResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#action-result) も参照してください。

### ComputerUseBackend.scroll {#computer-use-backend-scroll}

要素や指定した位置で、ホイールを `amount` 目盛り分スクロールします。

サブクラスで必ず実装します。

```python
ComputerUseBackend.scroll(*, direction: str, amount: int = 3, element: Optional[int] = None, x: Optional[int] = None, y: Optional[int] = None, modifiers: Optional[list[str]] = None, delivery_mode: Optional[str] = None, bring_to_front: bool = False) -> ActionResult
```

[`ActionResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#action-result) も参照してください。

### ComputerUseBackend.type_text {#computer-use-backend-type-text}

現在の入力先にテキストを入力します。

サブクラスで必ず実装します。

```python
ComputerUseBackend.type_text(text: str, *, delivery_mode: Optional[str] = None, bring_to_front: bool = False) -> ActionResult
```

[`ActionResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#action-result) も参照してください。

### ComputerUseBackend.key {#computer-use-backend-key}

キー、またはキーの組み合わせを押します。

サブクラスで必ず実装します。

```python
ComputerUseBackend.key(keys: str, *, delivery_mode: Optional[str] = None, bring_to_front: bool = False) -> ActionResult
```

[`ActionResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#action-result) も参照してください。

### ComputerUseBackend.list_apps {#computer-use-backend-list-apps}

起動中のアプリケーションを、バンドル ID、プロセス ID、ウィンドウ数とともに一覧にします。

サブクラスで必ず実装します。

```python
ComputerUseBackend.list_apps() -> list[dict[str, Any]]
```

### ComputerUseBackend.list_windows {#computer-use-backend-list-windows}

表示されているネイティブウィンドウを、PID とウィンドウの識別子とともに返します。互換性のための省略できるフックです。ウィンドウの検出に対応する前のバックエンドもそのままインスタンス化でき、その場合は何も返しません。

```python
ComputerUseBackend.list_windows() -> list[dict[str, Any]]
```

### ComputerUseBackend.focus_app {#computer-use-backend-focus-app}

名前かバンドル ID で指定したアプリケーションに、入力を向けます。

サブクラスで必ず実装します。

```python
ComputerUseBackend.focus_app(app: str, raise_window: bool = False) -> ActionResult
```

[`ActionResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#action-result) も参照してください。

### ComputerUseBackend.set_value {#computer-use-backend-set-value}

ポップアップメニューの選択など、要素の値を直接設定します。

サブクラスで必ず実装します。

```python
ComputerUseBackend.set_value(value: str, element: Optional[int] = None) -> ActionResult
```

[`ActionResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#action-result) も参照してください。

### ComputerUseBackend.wait {#computer-use-backend-wait}

最長 30 秒間待機します。

```python
ComputerUseBackend.wait(seconds: float) -> ActionResult
```

[`ActionResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#action-result) も参照してください。

## ComputerUseProvider {#computer-use-provider}

computer_use のドライバー1つを作るファクトリーです。ディレクトリ名が `computer_use.backend` の値になるプロバイダープラグインから、`ctx.register_computer_use_provider` で登録します（組み込みは `plugins/computer_use/cua`）。インポートしてインスタンス化されるのは、選ばれたプロバイダーだけです。モデルに見せるツールのスキーマは、どのバックエンドでも同じです。ドライバーが実行できない操作では、スキーマを変えずに `ActionResult(ok=False, code="unsupported_action", message=...)` を返します。

`from hermes_sdk.providers import ComputerUseProvider`

```python
class ComputerUseProvider(ProviderBase): ...
```

### ComputerUseProvider.name {#computer-use-provider-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
ComputerUseProvider.name: str
```

### ComputerUseProvider.display_name {#computer-use-provider-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name` です。

```python
ComputerUseProvider.display_name: str
```

### ComputerUseProvider.get_setup_schema {#computer-use-provider-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
ComputerUseProvider.get_setup_schema() -> dict[str, Any]
```

### ComputerUseProvider.create_backend {#computer-use-provider-create-backend}

Hermes のセッション1つのために、まだ開始していない新しいバックエンドを返します（`start()`/`stop()` はツールが呼び出します）。`permission_mode` は `standard` | `bounded` | `unrestricted`（承認の省略が有効）です。

サブクラスで必ず実装します。

```python
ComputerUseProvider.create_backend(*, permission_mode: str) -> ComputerUseBackend
```

[`ComputerUseBackend`](/hermes/docs/developer-guide/plugins/sdk/providers/#computer-use-backend) も参照してください。

### ComputerUseProvider.is_available {#computer-use-provider-is-available}

このホストで今すぐ使えるかどうかを返します（ツールの `check_fn`）。軽い処理にし、ネットワークへの接続やプロセスの起動は行いません。

```python
ComputerUseProvider.is_available() -> bool
```

### ComputerUseProvider.doctor {#computer-use-provider-doctor}

このバックエンド用の `hermes computer-use doctor` です。診断結果を表示し、終了コードを返します。`None`（既定）は、バックエンドに診断機能がないことを示します。

```python
ComputerUseProvider.doctor() -> Optional[int]
```

## ContextCompletionItem {#context-completion-item}

コンテキスト参照プロバイダーが返す、自動補完の候補1件です（dataclass なので、プラグインホストとの通信ではデータとして受け渡されます）。

`from hermes_sdk.providers import ContextCompletionItem`

```python
ContextCompletionItem(text: str, display: str = '', meta: str = '')
```

## ContextReferenceProvider {#context-reference-provider}

@ で始まる参照を扱うプラグイン製プロバイダーの基底クラスです。`PluginContext.register_context_reference()` で登録します。

`from hermes_sdk.providers import ContextReferenceProvider`

```python
class ContextReferenceProvider(ABC):
    prefix: str = ''
    description: str = ''
```

### ContextReferenceProvider.autocomplete {#context-reference-provider-autocomplete}

渡された検索文字列に対する自動補完の候補を返します。

サブクラスで必ず実装します。

```python
ContextReferenceProvider.autocomplete(query: str, *, limit: int = 10) -> list[ContextCompletionItem]
```

[`ContextCompletionItem`](/hermes/docs/developer-guide/plugins/sdk/providers/#context-completion-item) も参照してください。

### ContextReferenceProvider.expand {#context-reference-provider-expand}

*target* をプロンプトの内容に展開します。`None` を返すと、展開を見送ります。

サブクラスで必ず実装します。

```python
ContextReferenceProvider.expand(target: str) -> str | None
```

## DelegationProvider {#delegation-provider}

差し替えられる委任方式の抽象基底クラスです。

`from hermes_sdk.providers import DelegationProvider`

```python
class DelegationProvider(ProviderBase): ...
```

### DelegationProvider.name {#delegation-provider-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
DelegationProvider.name: str
```

### DelegationProvider.display_name {#delegation-provider-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name` です。

```python
DelegationProvider.display_name: str
```

### DelegationProvider.get_setup_schema {#delegation-provider-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
DelegationProvider.get_setup_schema() -> dict[str, Any]
```

### DelegationProvider.settings {#delegation-provider-settings}

このバックエンドの設定である `delegation.backends.<name>` を返します（未設定の場合や、マッピングでない場合は空です）。

```python
DelegationProvider.settings(config: Mapping[str, Any]) -> Mapping[str, Any]
```

### DelegationProvider.summary {#delegation-provider-summary}

バックエンドの選択画面（`/delegation`）に出す、ユーザー向けの1行の説明です。モデルには決して見せません。

```python
DelegationProvider.summary: str
```

### DelegationProvider.route_keys {#delegation-provider-route-keys}

このバックエンド独自のルート項目のうち、本体のルート項目のほかに、設定エディターが書き込めて、必ず残しておくべきキーです（例: ルートごとに有効にする `daybreak`）。エディターは、ここに載っているキーの操作欄だけを出します。そのため、古いプラグインに、無視されるだけの設定が渡ることはありません。値の検証は、バックエンドが自分で行います。

```python
DelegationProvider.route_keys: tuple[str, ...]
```

### DelegationProvider.is_available {#delegation-provider-is-available}

このプロバイダーをここで動かせるかどうかを返します。ネットワークには決して接続しないでください。False の場合、委任は実行されずに失敗します。このバックエンドでの `delegate_task` の呼び出しは、バックエンドの名前を示すツールエラーになり、別のルートで実行されることはありません。

```python
DelegationProvider.is_available() -> bool
```

### DelegationProvider.task_parameters {#delegation-provider-task-parameters}

タスクごとに追加する JSON スキーマのプロパティ `{name: schema}` です。`delegate_task` の `tasks.items.properties` に統合されます。

```python
DelegationProvider.task_parameters(config: Mapping[str, Any]) -> dict[str, dict[str, Any]]
```

### DelegationProvider.description {#delegation-provider-description}

`delegate_task` の説明に書き足す、省略できる案内文です（キャッシュの規則は `task_parameters` と同じです）。

```python
DelegationProvider.description(config: Mapping[str, Any]) -> str
```

### DelegationProvider.route_task {#delegation-provider-route-task}

タスク1件のルートを返します（使える語彙はモジュールの docstring にあります）。

サブクラスで必ず実装します。

```python
DelegationProvider.route_task(task: Mapping[str, Any], config: Mapping[str, Any]) -> dict[str, Any]
```

## DelegationRouteError {#delegation-route-error}

タスクを断るときに `DelegationProvider.route_task` が送出します。メッセージは、モデルが読む `delegate_task` のツールエラーになるため、指示の形で書いてください。

`from hermes_sdk.providers import DelegationRouteError`

```python
class DelegationRouteError(ValueError): ...
```

## ErrorKind {#error-kind}

`FetchResult.error` で使う失敗の分類です。種類に応じた方針を、統括側が1か所で適用できるようにします（NETWORK/TIMEOUT/RATE_LIMITED では古いキャッシュを代わりに使い、AUTH_FAILED では決して使いません）。

`from hermes_sdk.providers import ErrorKind`

```python
class ErrorKind(str, Enum):
    NOT_CONFIGURED = 'not_configured'
    BINARY_MISSING = 'binary_missing'
    AUTH_FAILED = 'auth_failed'
    AUTH_EXPIRED = 'auth_expired'
    REF_INVALID = 'ref_invalid'
    NETWORK = 'network'
    EMPTY_VALUE = 'empty_value'
    TIMEOUT = 'timeout'
    RATE_LIMITED = 'rate_limited'
    INTERNAL = 'internal'
```

## FetchResult {#fetch-result}

1つの提供元から取得した結果です。`secrets` は、その提供元が *提供できる* 内容です。`applied`/`skipped` は、取得と適用をまとめて行う旧来の入口のための項目で、`fetch()` では空のままです。

`from hermes_sdk.providers import FetchResult`

```python
FetchResult(
    secrets: dict[str, str] = dict(),
    applied: list[str] = list(),
    skipped: list[str] = list(),
    warnings: list[str] = list(),
    error: Optional[str] = None,
    error_kind: Optional[ErrorKind] = None,
    binary_path: Optional[Path] = None,
)
```

[`ErrorKind`](/hermes/docs/developer-guide/plugins/sdk/providers/#error-kind) も参照してください。

### FetchResult.ok {#fetch-result-ok}

エラーなしで取得が終わったかどうかを示します。

```python
FetchResult.ok: bool
```

### FetchResult.fail {#fetch-result-fail}

エラーを記録し、この結果を返します。

```python
FetchResult.fail(error: str, kind: ErrorKind) -> FetchResult
```

[`ErrorKind`](/hermes/docs/developer-guide/plugins/sdk/providers/#error-kind) も参照してください。

## ImageGenProvider {#image-gen-provider}

画像生成バックエンドの抽象基底クラスです。サブクラスは `name` と `generate` を実装します。`list_models` の各項目には、選択画面向けに `speed` / `strengths` / `price` を加えられます。

`from hermes_sdk.providers import ImageGenProvider`

```python
class ImageGenProvider(CatalogProviderBase): ...
```

### ImageGenProvider.name {#image-gen-provider-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
ImageGenProvider.name: str
```

### ImageGenProvider.display_name {#image-gen-provider-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name.title()` です。

```python
ImageGenProvider.display_name: str
```

### ImageGenProvider.get_setup_schema {#image-gen-provider-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
ImageGenProvider.get_setup_schema() -> dict[str, Any]
```

### ImageGenProvider.is_available {#image-gen-provider-is-available}

このプロバイダーが呼び出しに応じられるなら True を返します（API キーがあり、SDK をインポートできる状態）。

```python
ImageGenProvider.is_available() -> bool
```

### ImageGenProvider.list_models {#image-gen-provider-list-models}

モデルカタログの項目です（`{"id": ..., "display": ...}` と、プロバイダー固有のキー）。

```python
ImageGenProvider.list_models() -> list[dict[str, Any]]
```

### ImageGenProvider.default_model {#image-gen-provider-default-model}

カタログの先頭の項目の ID です。カタログが空なら None です。

```python
ImageGenProvider.default_model() -> Optional[str]
```

### ImageGenProvider.capabilities {#image-gen-provider-capabilities}

`modalities`（`"text"` と `"image"` の片方または両方）と `max_reference_images` を返します。省略できる項目は、`supports_upscale`（bool）、`creative_controls`（ツールが定める表現調整の語彙 `creativity`、`intensity`、`complexity`、`movement`、`thinking`、`resolution` から選んだ名前）、`source_image_role`（入力画像が見た目の手本になるだけで編集されない場合は `"style"`）です。これらは動的なツールスキーマに反映されるため、`image_url` / `upscale` / 各調整項目がいつ有効なのかをモデルが判断できます。`generate` に渡されるのは、宣言した調整項目だけです。既定はテキストのみなので、上書きしていないプロバイダーも以前と同じように動きます。

```python
ImageGenProvider.capabilities() -> dict[str, Any]
```

### ImageGenProvider.generate {#image-gen-provider-generate}

画像を生成するか、`image_url` を編集します（`reference_image_urls` は画風や構図の追加の参考画像で、`max_reference_images` 件までに抑えられます）。元になる画像が1つでもあれば、編集用のエンドポイントに送られます。`success_response` / `error_response` を返してください。未知の `kwargs` は、将来の互換性のために必ず無視します。`upscale`（bool）は生成後に高解像度化する処理で、行った場合は `extra` に `upscaled: True` を入れて伝えます。

サブクラスで必ず実装します。

```python
ImageGenProvider.generate(prompt: str, aspect_ratio: str = DEFAULT_ASPECT_RATIO, *, image_url: Optional[str] = None, reference_image_urls: Optional[list[str]] = None, **kwargs: Any) -> dict[str, Any]
```

[`DEFAULT_ASPECT_RATIO`](/hermes/docs/developer-guide/plugins/sdk/providers/#default-aspect-ratio) も参照してください。

## InputTarget {#input-target}

入力を受け取るアプリケーションとウィンドウです。`None` は不明であることを示します。

`from hermes_sdk.providers import InputTarget`

```python
class InputTarget(TypedDict):
    app: str | None
    pid: int | None
    window_id: int | None
```

## PageValue {#page-value}

ページの JavaScript から返される、単純な JSON 値です。

`from hermes_sdk.providers import PageValue`

```python
PageValue: TypeAlias = None | bool | int | float | str | list['PageValue'] | dict[str, 'PageValue']
```

## RouteContext {#route-context}

委任元のターンを、そのターンが動いている場所で Hermes から見えるとおりに表したものです。プラグインホストで動くプロバイダーでも同じです。

`from hermes_sdk.providers import RouteContext`

```python
RouteContext(source: str, owner_chat: Optional[bool] = None, cron: bool = False)
```

## SecretSource {#secret-source}

外部の秘密情報バックエンド1つを表します。サブクラスは属性を設定し、`fetch` を実装します。

`from hermes_sdk.providers import SecretSource`

```python
class SecretSource(ABC):
    api_version: int = SECRET_SOURCE_API_VERSION
    name: str = ''
    label: str = ''
    shape: str = 'mapped'
    scheme: Optional[str] = None
    token_env_key: Optional[str] = None
    default_token_env: str = ''
    override_existing_default: bool = False
    remediation_hints: dict[ErrorKind, str] = {}
```

[`ErrorKind`](/hermes/docs/developer-guide/plugins/sdk/providers/#error-kind) も参照してください。

### SecretSource.fetch {#secret-source-fetch}

この提供元の秘密情報を取得します。例外の送出や入力の要求は、決して行わないでください。`cfg` は加工前の `secrets.<name>` セクションで、形式が正しくないことがあります。

サブクラスで必ず実装します。

```python
SecretSource.fetch(cfg: dict, home_path: Path) -> FetchResult
```

[`FetchResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#fetch-result) も参照してください。

### SecretSource.is_enabled {#secret-source-is-enabled}

設定のセクションで、この提供元が有効になっているかどうかを返します。

```python
SecretSource.is_enabled(cfg: dict) -> bool
```

### SecretSource.override_existing {#secret-source-override-existing}

.env やシェルですでに設定されている変数を、この提供元が上書きしてよいかどうかを返します。別の提供元が受け持つ変数には決して及びません（その場合は設定の誤りとして、統括側が警告します）。

```python
SecretSource.override_existing(cfg: dict) -> bool
```

### SecretSource.token_env {#secret-source-token-env}

この提供元に最初に接続するための認証情報が入る、環境変数の名前です。

```python
SecretSource.token_env(cfg: dict) -> str
```

### SecretSource.protected_env_vars {#secret-source-protected-env-vars}

どの提供元にも決して上書きさせてはいけない環境変数です。統括側がこれを守ります。

```python
SecretSource.protected_env_vars(cfg: dict) -> frozenset[str]
```

### SecretSource.fetch_timeout_seconds {#secret-source-fetch-timeout-seconds}

fetch() にかけてよい実時間の上限です。統括側がこれを守らせます。

```python
SecretSource.fetch_timeout_seconds(cfg: dict) -> float
```

### SecretSource.config_schema {#secret-source-config-schema}

設定画面のための参考情報 `{key: {"description": str, "default": Any}}` です。

```python
SecretSource.config_schema() -> dict
```

### SecretSource.remediation {#secret-source-remediation}

取得に失敗したときに、次に何をすればよいかを1行で返します（副作用のない処理です）。"" を返すと、ヒントは表示されません。

```python
SecretSource.remediation(kind: Optional[ErrorKind], cfg: dict) -> str
```

[`ErrorKind`](/hermes/docs/developer-guide/plugins/sdk/providers/#error-kind) も参照してください。

## TTSProvider {#ttsprovider}

テキスト読み上げバックエンドの抽象基底クラスです。

`from hermes_sdk.providers import TTSProvider`

```python
class TTSProvider(CatalogProviderBase):
    streams_pcm: bool = False
    stream_sample_rate: Optional[int] = None
```

### TTSProvider.name {#ttsprovider-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
TTSProvider.name: str
```

### TTSProvider.display_name {#ttsprovider-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name.title()` です。

```python
TTSProvider.display_name: str
```

### TTSProvider.get_setup_schema {#ttsprovider-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
TTSProvider.get_setup_schema() -> dict[str, Any]
```

### TTSProvider.is_available {#ttsprovider-is-available}

このプロバイダーが呼び出しに応じられるなら True を返します（API キーがあり、SDK をインポートできる状態）。

```python
TTSProvider.is_available() -> bool
```

### TTSProvider.list_models {#ttsprovider-list-models}

モデルカタログの項目です（`{"id": ..., "display": ...}` と、プロバイダー固有のキー）。

```python
TTSProvider.list_models() -> list[dict[str, Any]]
```

### TTSProvider.default_model {#ttsprovider-default-model}

カタログの先頭の項目の ID です。カタログが空なら None です。

```python
TTSProvider.default_model() -> Optional[str]
```

### TTSProvider.list_voices {#ttsprovider-list-voices}

音声カタログの項目です。`{"id"}` は必須で、`display` / `language` / `gender` / `preview_url` は省略できます。既定は空です。

```python
TTSProvider.list_voices() -> list[dict[str, Any]]
```

### TTSProvider.default_voice {#ttsprovider-default-voice}

先頭の音声の項目の ID です。当てはまるものがなければ None です。

```python
TTSProvider.default_voice() -> Optional[str]
```

### TTSProvider.synthesize {#ttsprovider-synthesize}

`text` を音声に合成して `output_path` に書き出し、書き出したパスを返します。

サブクラスで必ず実装します。

```python
TTSProvider.synthesize(text: str, output_path: str, *, voice: Optional[str] = None, model: Optional[str] = None, speed: Optional[float] = None, format: str = DEFAULT_OUTPUT_FORMAT, **extra: Any) -> str
```

### TTSProvider.stream {#ttsprovider-stream}

合成した音声のバイト列を順次返します（省略できます）。

```python
TTSProvider.stream(text: str, *, voice: Optional[str] = None, model: Optional[str] = None, format: str = 'opus', **extra: Any) -> Iterator[bytes]
```

### TTSProvider.warm {#ttsprovider-warm}

音声出力がオンになった直後に呼び出されます。最初の返答からすぐに話せるように、先に読み込んでおきます。このプロバイダーが設定されているときに、TTS の利用権を確保する処理から呼び出されます。できる範囲での処理で、既定では何もしません。

```python
TTSProvider.warm() -> None
```

### TTSProvider.release {#ttsprovider-release}

音声出力の最後の利用権が解放されたときに呼び出されます。常駐しているリソースを解放してください（`warm` と対になる処理です）。できる範囲での処理で、既定では何もしません。

```python
TTSProvider.release() -> None
```

### TTSProvider.voice_compatible {#ttsprovider-voice-compatible}

出力がボイスメッセージとしての配信に向いているかどうかを返します（`tts.providers.<name>.voice_compatible` と同じ意味です）。True なら、ゲートウェイが必要に応じて ffmpeg で Opus に変換します。False なら、通常の音声ファイルとして添付します。既定は False です（使う場合は明示的に有効にします）。

```python
TTSProvider.voice_compatible: bool
```

## TranscriptionProvider {#transcription-provider}

音声の文字起こしバックエンドの抽象基底クラスです。

`from hermes_sdk.providers import TranscriptionProvider`

```python
class TranscriptionProvider(CatalogProviderBase): ...
```

### TranscriptionProvider.name {#transcription-provider-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
TranscriptionProvider.name: str
```

### TranscriptionProvider.display_name {#transcription-provider-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name.title()` です。

```python
TranscriptionProvider.display_name: str
```

### TranscriptionProvider.get_setup_schema {#transcription-provider-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
TranscriptionProvider.get_setup_schema() -> dict[str, Any]
```

### TranscriptionProvider.is_available {#transcription-provider-is-available}

このプロバイダーが呼び出しに応じられるなら True を返します（API キーがあり、SDK をインポートできる状態）。

```python
TranscriptionProvider.is_available() -> bool
```

### TranscriptionProvider.list_models {#transcription-provider-list-models}

モデルカタログの項目です（`{"id": ..., "display": ...}` と、プロバイダー固有のキー）。

```python
TranscriptionProvider.list_models() -> list[dict[str, Any]]
```

### TranscriptionProvider.default_model {#transcription-provider-default-model}

カタログの先頭の項目の ID です。カタログが空なら None です。

```python
TranscriptionProvider.default_model() -> Optional[str]
```

### TranscriptionProvider.transcribe {#transcription-provider-transcribe}

`file_path`（存在とサイズは確認済み）を文字起こしし、モジュールが定める形式の結果にして返します。

サブクラスで必ず実装します。

```python
TranscriptionProvider.transcribe(file_path: str, *, model: Optional[str] = None, language: Optional[str] = None, **extra: Any) -> dict[str, Any]
```

### TranscriptionProvider.streaming_capable {#transcription-provider-streaming-capable}

`open_stream_session` が、16 kHz モノラルの s16le PCM をリアルタイムに文字起こしできるなら True を返します（`stt.streaming`）。既定は False で、ファイルを使う `transcribe` だけが使われます。

```python
TranscriptionProvider.streaming_capable: bool
```

### TranscriptionProvider.open_stream_session {#transcription-provider-open-stream-session}

1回の発話のための、使い切りのリアルタイムセッションを返します（ストリーミングに対応するプロバイダーのみ）。

```python
TranscriptionProvider.open_stream_session(*, language: Optional[str] = None, prompt: Optional[str] = None) -> TranscriptionStreamSession
```

[`TranscriptionStreamSession`](/hermes/docs/developer-guide/plugins/sdk/providers/#transcription-stream-session) も参照してください。

## TranscriptionStreamSession {#transcription-stream-session}

1回の発話について、リアルタイムの音声を文字起こしに変えます。`push_audio` は、1つの供給用スレッドから 16 kHz モノラルの s16le PCM を任意の大きさのかたまりで受け取ります。`finalize` は残りを処理して標準形式の結果（`success`/`transcript`/`provider`/`error`）を返します。例外を送出してはいけません。

`from hermes_sdk.providers import TranscriptionStreamSession`

```python
class TranscriptionStreamSession(abc.ABC): ...
```

### TranscriptionStreamSession.push_audio {#transcription-stream-session-push-audio}

16 kHz モノラルの s16le PCM のかたまりを1つ渡します。

サブクラスで必ず実装します。

```python
TranscriptionStreamSession.push_audio(chunk: bytes) -> None
```

### TranscriptionStreamSession.finalize {#transcription-stream-session-finalize}

セッションを終え、標準形式の文字起こし結果を返します（結果が確定するまで待ちます）。

サブクラスで必ず実装します。

```python
TranscriptionStreamSession.finalize() -> dict[str, Any]
```

### TranscriptionStreamSession.partial_transcript {#transcription-stream-session-partial-transcript}

まだ確定していない最新のテキストです。リアルタイムの字幕のために定期的に読み取られます。既定ではありません。

```python
TranscriptionStreamSession.partial_transcript() -> str
```

## UIElement {#uielement}

現在の画面にある、操作できる要素1つを表します。

`from hermes_sdk.providers import UIElement`

```python
UIElement(
    index: int,
    role: str,
    label: str = '',
    bounds: tuple[int, int, int, int] = (0, 0, 0, 0),
    app: str = '',
    pid: int = 0,
    window_id: int = 0,
    attributes: dict[str, Any] = dict(),
    element_token: Optional[str] = None,
)
```

## VideoGenProvider {#video-gen-provider}

動画生成バックエンドの抽象基底クラスです。`name` と `generate` を実装します。`list_models` の項目は**モデルファミリー**で、`speed` / `strengths` / `price` と、目安としての `modalities` を加えられます。

`from hermes_sdk.providers import VideoGenProvider`

```python
class VideoGenProvider(CatalogProviderBase): ...
```

### VideoGenProvider.name {#video-gen-provider-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
VideoGenProvider.name: str
```

### VideoGenProvider.display_name {#video-gen-provider-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name.title()` です。

```python
VideoGenProvider.display_name: str
```

### VideoGenProvider.get_setup_schema {#video-gen-provider-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
VideoGenProvider.get_setup_schema() -> dict[str, Any]
```

### VideoGenProvider.is_available {#video-gen-provider-is-available}

このプロバイダーが呼び出しに応じられるなら True を返します（API キーがあり、SDK をインポートできる状態）。

```python
VideoGenProvider.is_available() -> bool
```

### VideoGenProvider.list_models {#video-gen-provider-list-models}

モデルカタログの項目です（`{"id": ..., "display": ...}` と、プロバイダー固有のキー）。

```python
VideoGenProvider.list_models() -> list[dict[str, Any]]
```

### VideoGenProvider.default_model {#video-gen-provider-default-model}

カタログの先頭の項目の ID です。カタログが空なら None です。

```python
VideoGenProvider.default_model() -> Optional[str]
```

### VideoGenProvider.capabilities {#video-gen-provider-capabilities}

対応している機能を返します（キーは以下のとおりで、すべて省略できます）。ゆるやかな検証、動的な `video_generate` スキーマで機能に応じて出すパラメーター、選択画面に使われます。既定は安全側で、テキストのみ、追加機能なしです。省略できる `description_notes`（str のリスト）は、`video_generate` の説明に `- <note>` の行として書き足されます。モデルに必要な、バックエンド固有の使い方を伝えるためのものです。省略できる `supports_end_image`（bool）と `camera_motions`（受け付ける値を並べた str のリスト）は、kwargs の `end_image_url` / `camera_motion` に対応していることを知らせます。プロバイダーは、`list_models` の項目でモデルごとに同じものを書くこともできます。省略できる `accepts_local_image_paths`（bool）は、`generate` が画像の入力としてローカルのファイルパスを自分で扱えることを示します。この場合、`video_generate` は画像を埋め込まずにパスのまま渡します。参照の件数を表す `max_reference_images` / `max_reference_videos` / `max_reference_audios`（0 は受け付けないという意味）は、選ばれたモデルとルートで `reference_*_urls` のリストが使えることを知らせます。`min_reference_images` は、必要な最低件数です。プロバイダーが知らせていないリストを渡された場合、`video_generate` は黙って捨てずに拒否します。参照用の動画と音声は、渡されたまま（URL、`data:` URL、ローカルパス）`generate` に届きます。これらに対応すると知らせるプロバイダーは、ローカルファイルを自分で読み込みます。省略できる `model_options`（名前 -> JSON スキーマ）は、モデル固有のオプションを知らせます。ツールはこれを `model_options` オブジェクトの中に入れ、辞書として `generate` に渡します。`model_options_media`（参照リスト -> 件数）は、`model_options.elements` が渡されたときに参照リストの上限を広げます（要素の素材は、入れ子のない参照リストの番号で指定するため、保護された経路から外れません）。省略できる `aspect_ratio_follows_input`（bool）を有効にすると、`aspect_ratio` が省略された場合に、16:9 に置き換えず、省略されたまま `generate` に届きます。開始画像やモデル自身が構図を決めるためです。省略できる `strict_duration`（bool）を有効にすると、`whole_number` で正確に読み取れない長さや、`min_duration`-`max_duration` の範囲外の長さ（この2つは一緒に指定する必要があります）を、`video_generate` が丸めたり、範囲内に収めたり、捨てたりせずに拒否します。省略できる `strict_controls`（bool）は、そのほかの設定（`audio`、`upscale`、`seed`、`aspect_ratio`、`resolution`、`negative_prompt`）を同じように扱います。この3つのどれかが有効なら、空の値は拒否されます。省略として扱われるのは、値そのものがない場合だけです。空の `negative_prompt` は何も求めていないので、そのまま通ります。

```python
VideoGenProvider.capabilities() -> dict[str, Any]
```

### VideoGenProvider.generate {#video-gen-provider-generate}

プロンプトから動画を生成するか、`image_url` が渡された場合はその画像を動かします。`success_response` / `error_response` を返してください。未知の `kwargs` は必ず無視します。省略できる既知の kwargs は次のとおりです。`upscale`（bool）は生成後に高解像度化する処理です（対応するプロバイダーは `extra` に `upscaled: True` を入れて伝えます）。`end_image_url`（str）は、画像から動画を作るときの最後のフレームです。`camera_motion`（str）は、モデルの `camera_motions` のうちの1つです。`reference_video_urls` / `reference_audio_urls`（str のリスト）は、`reference_image_urls` と並んで、参照素材から動画を作るときの入力です。`model_options`（dict）は、対応を知らせたモデル固有のオプションです。渡された最後のフレームやカメラの動きに対応できないプロバイダーは、黙って捨てずにエラーを返します。

サブクラスで必ず実装します。

```python
VideoGenProvider.generate(prompt: str, *, model: Optional[str] = None, image_url: Optional[str] = None, reference_image_urls: Optional[list[str]] = None, duration: Optional[int] = None, aspect_ratio: str = DEFAULT_ASPECT_RATIO, resolution: str = DEFAULT_RESOLUTION, negative_prompt: Optional[str] = None, audio: Optional[bool] = None, seed: Optional[int] = None, **kwargs: Any) -> dict[str, Any]
```

[`DEFAULT_ASPECT_RATIO`](/hermes/docs/developer-guide/plugins/sdk/providers/#default-aspect-ratio) も参照してください。

## WebSearchProvider {#web-search-provider}

Web の検索と本文抽出を行うバックエンドの抽象基底クラスです。`is_available` と、`search` / `extract` の少なくとも一方を実装します。それぞれの機能の振り分けには、`supports_*` のフラグが使われます。

`from hermes_sdk.providers import WebSearchProvider`

```python
class WebSearchProvider(ProviderBase): ...
```

### WebSearchProvider.name {#web-search-provider-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
WebSearchProvider.name: str
```

### WebSearchProvider.display_name {#web-search-provider-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name` です。

```python
WebSearchProvider.display_name: str
```

### WebSearchProvider.get_setup_schema {#web-search-provider-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
WebSearchProvider.get_setup_schema() -> dict[str, Any]
```

### WebSearchProvider.is_available {#web-search-provider-is-available}

このプロバイダーが呼び出しに応じられるなら True を返します。軽い確認（環境変数、インポートできる依存関係、インスタンスの URL）だけにし、ネットワークには接続しないでください。ツールの登録時と、`hermes tools` の画面を描くたびに実行されます。

サブクラスで必ず実装します。

```python
WebSearchProvider.is_available() -> bool
```

### WebSearchProvider.supports_search {#web-search-provider-supports-search}

このプロバイダーが `search` を実装していれば True を返します。

```python
WebSearchProvider.supports_search() -> bool
```

### WebSearchProvider.is_keyless_available {#web-search-provider-is-keyless-available}

このプロバイダーが認証情報なしで呼び出しに応じられるなら True を返します（Exa / Parallel MCP などの、匿名で使える公開の無料枠）。使われるのは、設定済みのプロバイダーもキーのあるプロバイダーも1つもない場合だけです。これを理由に `is_available` を True にしてはいけません。True にすると、旧来の優先順位の探索によって、キーを持つユーザーが、より優先度の高いバックエンドの無料枠に回されてしまいます。軽い処理にし、ネットワークには接続しません。

```python
WebSearchProvider.is_keyless_available() -> bool
```

### WebSearchProvider.supports_extract {#web-search-provider-supports-extract}

このプロバイダーが `extract` を実装していれば True を返します（同期関数でも `async def` でもかまいません。コルーチン関数は振り分け側が await します）。

```python
WebSearchProvider.supports_extract() -> bool
```

### WebSearchProvider.search {#web-search-provider-search}

Web 検索を実行します。呼び出し側は、先に `supports_search` を確認します。

```python
WebSearchProvider.search(query: str, limit: int = 5) -> dict[str, Any]
```

### WebSearchProvider.extract {#web-search-provider-extract}

URL から内容を抽出します（呼び出し側は、先に `supports_extract` を確認します）。`async def` でもかまいません。`[{"url", "title", "content", "raw_content", "metadata"?, "error"?}, ...]` を返します（`error` は、その URL で失敗した場合だけ入ります）。未知の `kwargs`（`format`、`include_raw`、`max_chars`）は無視してください。

```python
WebSearchProvider.extract(urls: list[str], **kwargs: Any) -> Any
```

## error_response {#error_response}

形式をそろえたエラー応答の辞書を作ります。

`from hermes_sdk.providers import error_response`

```python
error_response(*, error: str, error_type: str = 'provider_error', provider: str = '', model: str = '', prompt: str = '', aspect_ratio: str = DEFAULT_ASPECT_RATIO) -> dict[str, Any]
```

[`DEFAULT_ASPECT_RATIO`](/hermes/docs/developer-guide/plugins/sdk/providers/#default-aspect-ratio) も参照してください。

## image_result {#image_result}

形式をそろえた成功時の辞書です。`extra` のキーは、標準のキーを上書きせずに追加されます。

`from hermes_sdk.providers import image_result`

```python
image_result(*, image: str, model: str, prompt: str, aspect_ratio: str, provider: str, modality: str = 'text', extra: Optional[dict[str, Any]] = None) -> dict[str, Any]
```

## interrupted {#interrupted}

このスレッドで実行中の呼び出しを止めるよう、ユーザーが求めたかどうかを返します。プロバイダーの長い処理では、定期的に確認してください。

Hermes からの呼び出しの外と、プロバイダーが自分で開始したスレッドでは False になります。

`from hermes_sdk.providers import interrupted`

```python
interrupted() -> bool
```

## is_page_value {#is_page_value}

`value` が単純な JSON データ（組み込みのスカラー、リスト、文字列をキーに持つ辞書）なら True を返します。

`from hermes_sdk.providers import is_page_value`

```python
is_page_value(value: object) -> TypeGuard[PageValue]
```

[`PageValue`](/hermes/docs/developer-guide/plugins/sdk/providers/#page-value) も参照してください。

## normalize_reference_images {#normalize_reference_images}

文字列またはリストを、空白だけの文字列を除いたリストに整えます。使えるものが残らなければ `None` を返すので、プロバイダーは「参考画像なし」を1つの値で判定できます。

`from hermes_sdk.providers import normalize_reference_images`

```python
normalize_reference_images(value: Any) -> Optional[list[str]]
```

## resolve_aspect_ratio {#resolve_aspect_ratio}

縦横比を `VALID_ASPECT_RATIOS` のどれかに収めます。無効な値は landscape に置き換えるので、エージェントが間違えても、ツールは拒否せずに受け止めます。

`from hermes_sdk.providers import resolve_aspect_ratio`

```python
resolve_aspect_ratio(value: Optional[str]) -> str
```

## resolve_output_format {#resolve_output_format}

output_format を `VALID_OUTPUT_FORMATS` のどれかに収めます。無効な値は `DEFAULT_OUTPUT_FORMAT` に置き換えるので、エージェントが間違えても、ツールは拒否せずに受け止めます。

`from hermes_sdk.providers import resolve_output_format`

```python
resolve_output_format(value: Optional[str]) -> str
```

## save_b64_image {#save_b64_image}

base64 の画像データをデコードして `$HERMES_HOME/cache/generated/images/` に保存し、パスを返します。データが空の場合や、デコード後のサイズが 100 MB を超える場合は `ValueError` を送出します。

`from hermes_sdk.providers import save_b64_image`

```python
save_b64_image(b64_data: str, *, prefix: str = 'image', extension: str = 'png') -> Path
```

## save_url_image {#save_url_image}

画像の URL（多くは一時的なもの）から `$HERMES_HOME/cache/generated/images/` にダウンロードします。ネットワークや HTTP のエラー、サイズ超過、空のデータでは例外を送出するので、呼び出し側は元の URL をそのまま使う方法に切り替えられます。

`from hermes_sdk.providers import save_url_image`

```python
save_url_image(url: str, *, prefix: str = 'image', timeout: float = 60.0, max_bytes: int = 25 * 1024 * 1024) -> Path
```

## save_url_video {#save_url_video}

動画の URL（多くは一時的なもの）から `$HERMES_HOME/cache/generated/videos/` にダウンロードします。ネットワークや HTTP のエラー、サイズ超過、空のデータでは例外を送出するので、呼び出し側は元の URL を使う方法に切り替えられます。`trusted_origin` は、運用者が設定したプロバイダーの `base_url` から組み立てた URL にだけ使います（`provider_media.save_url` を参照）。

`from hermes_sdk.providers import save_url_video`

```python
save_url_video(url: str, *, prefix: str = 'video', timeout: float = 180.0, max_bytes: int = 200 * 1024 * 1024, headers: Optional[dict[str, str]] = None, require_video_content_type: bool = False, trusted_origin: bool = False) -> Path
```

## video_error {#video_error}

形式をそろえたエラー応答の辞書を作ります。

`from hermes_sdk.providers import video_error`

```python
video_error(*, error: str, error_type: str = 'provider_error', provider: str = '', model: str = '', prompt: str = '', aspect_ratio: str = '') -> dict[str, Any]
```

## video_result {#video_result}

形式をそろえた成功時の辞書です。`extra` のキーは、標準のキーを上書きせずに追加されます。

`from hermes_sdk.providers import video_result`

```python
video_result(*, video: str, model: str, prompt: str, modality: str = 'text', aspect_ratio: str = '', duration: int = 0, provider: str, extra: Optional[dict[str, Any]] = None) -> dict[str, Any]
```
