---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "プラグインをオフラインでテストする"
description: "Python プラグイン SDK で、プラグインをオフラインでテストする方法です。"
upstream_path: developer-guide/plugins/sdk/testing.md
upstream_blob: 7925b1a452200545a86552d978b36c6a00ad28d8
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/testing
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## FakeEvents {#fake-events}

メモリ上で動く `EventService` です。一斉に送ったイベントをすべて記録します。

`from hermes_sdk.testing import FakeEvents`

```python
FakeEvents()
```

### FakeEvents.emitted {#fake-events-emitted}

プラグインのプレフィックスを除いたイベント名とペイロードです。古い順に並びます。

```python
FakeEvents.emitted: list[tuple[str, dict[str, Json]]] = []
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

### FakeEvents.emit {#fake-events-emit}

イベントの複製を記録します。Hermes が拒否するイベント名には `ValueError` を送出します。

```python
FakeEvents.emit(event: str, payload: Mapping[str, object] | None = None) -> bool
```

## FakeLlm {#fake-llm}

メモリ上で動く `LlmService` です。呼び出しを記録し、あらかじめ用意した返答を返します。

`from hermes_sdk.testing import FakeLlm`

```python
FakeLlm(responder: Callable[..., str] | None = None, *, structured: Callable[..., Completion] | None = None, default_reply: str = '')
```

[`Completion`](/hermes/docs/developer-guide/plugins/sdk/services/#completion) も参照してください。

### FakeLlm.calls {#fake-llm-calls}

すべてのモデル呼び出しです。古い順に並びます。

```python
FakeLlm.calls: list[dict[str, object]] = []
```

### FakeLlm.complete {#fake-llm-complete}

呼び出しを記録し、用意した返答を返します。

```python
FakeLlm.complete(messages: Sequence[Mapping[str, object]], *, images: Sequence[Image] = (), max_tokens: int | None = None, task: str | None = None, purpose: str | None = None, temperature: float | None = None, timeout: float | None = None) -> str
```

[`Image`](/hermes/docs/developer-guide/plugins/sdk/services/#image) も参照してください。

### FakeLlm.acomplete {#fake-llm-acomplete}

`complete` の非同期版です。

```python
FakeLlm.acomplete(messages: Sequence[Mapping[str, object]], *, images: Sequence[Image] = (), max_tokens: int | None = None, task: str | None = None, purpose: str | None = None, temperature: float | None = None, timeout: float | None = None) -> str
```

[`Image`](/hermes/docs/developer-guide/plugins/sdk/services/#image) も参照してください。

### FakeLlm.structured {#fake-llm-structured}

呼び出しを記録し、用意した結果を返します。用意していなければ `RuntimeError` を送出します。

```python
FakeLlm.structured(instructions: str, inputs: Sequence[str | Image], *, schema: Mapping[str, object] | None = None, system: str | None = None, max_tokens: int | None = None, task: str | None = None, purpose: str | None = None, temperature: float | None = None, timeout: float | None = None) -> Completion
```

[`Image`](/hermes/docs/developer-guide/plugins/sdk/services/#image)、[`Completion`](/hermes/docs/developer-guide/plugins/sdk/services/#completion) も参照してください。

### FakeLlm.astructured {#fake-llm-astructured}

`structured` の非同期版です。

```python
FakeLlm.astructured(instructions: str, inputs: Sequence[str | Image], *, schema: Mapping[str, object] | None = None, system: str | None = None, max_tokens: int | None = None, task: str | None = None, purpose: str | None = None, temperature: float | None = None, timeout: float | None = None) -> Completion
```

[`Image`](/hermes/docs/developer-guide/plugins/sdk/services/#image)、[`Completion`](/hermes/docs/developer-guide/plugins/sdk/services/#completion) も参照してください。

## FakeOAuth {#fake-oauth}

メモリ上で動く `OAuthService` です。本物のトークンは発行せず、状態だけを保存します。

`from hermes_sdk.testing import FakeOAuth`

```python
FakeOAuth(statuses: Mapping[str, OAuthStatus] | None = None, *, responder: Callable[..., OAuthResponse] | None = None)
```

[`OAuthStatus`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-status)、[`OAuthResponse`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-response) も参照してください。

### FakeOAuth.requests {#fake-oauth-requests}

すべての OAuth リクエストです。古い順に並びます。

```python
FakeOAuth.requests: list[dict[str, object]] = []
```

### FakeOAuth.status {#fake-oauth-status}

このクライアントに設定した状態を返します。

```python
FakeOAuth.status(client: str) -> OAuthStatus
```

[`OAuthStatus`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-status) も参照してください。

### FakeOAuth.request {#fake-oauth-request}

リクエストを記録し、用意した応答を返します。用意していなければ `OAuthError` を送出します。

```python
FakeOAuth.request(client: str, method: str, url: str, *, json: object = None, content: bytes | None = None, headers: Mapping[str, str] | None = None, timeout: float = 30.0) -> OAuthResponse
```

[`OAuthResponse`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-response) も参照してください。

### FakeOAuth.sign_in {#fake-oauth-sign-in}

ブラウザーを開かずに、クライアントをサインイン済みにします。要求したスコープがあれば、それも反映します。

```python
FakeOAuth.sign_in(client: str, *, open_browser: bool = True, timeout: float | None = None, redirect_uri: str | None = None, scopes: Sequence[str] | None = None) -> OAuthStatus
```

[`OAuthStatus`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-status) も参照してください。

### FakeOAuth.sign_out {#fake-oauth-sign-out}

クライアントをサインアウト済みにします。すでにサインアウトしていた場合は `False` を返します。

```python
FakeOAuth.sign_out(client: str) -> bool
```

## FakePolicy {#fake-policy}

メモリ上で動く `PolicyService` です。拒否する対象とブロックするホストを設定できます。

`from hermes_sdk.testing import FakePolicy`

```python
FakePolicy(*, version: str = '0.0.0-test', managed: set[str] | frozenset[str] = frozenset(), denied_reads: set[str] | frozenset[str] = frozenset(), denied_writes: set[str] | frozenset[str] = frozenset(), blocked_hosts: set[str] | frozenset[str] = frozenset(), connected_platforms: Sequence[str] = ())
```

### FakePolicy.version {#fake-policy-version}

設定したバージョンを返します。

```python
FakePolicy.version() -> str
```

### FakePolicy.is_managed {#fake-policy-is-managed}

キーが、設定した `managed` のキーと重なるかどうかです。

```python
FakePolicy.is_managed(key: str) -> bool
```

### FakePolicy.check_read {#fake-policy-check-read}

`denied_reads` にあるパスには拒否の内容を、それ以外には `None` を返します。

```python
FakePolicy.check_read(path: str | Path) -> str | None
```

### FakePolicy.check_write {#fake-policy-check-write}

`denied_writes` にあるパスには拒否の内容を、それ以外には `None` を返します。

```python
FakePolicy.check_write(path: str | Path) -> str | None
```

### FakePolicy.check_navigation {#fake-policy-check-navigation}

ホストが `blocked_hosts` に含まれる URL を拒否します。

```python
FakePolicy.check_navigation(url: str) -> NavigationDecision
```

[`NavigationDecision`](/hermes/docs/developer-guide/plugins/sdk/services/#navigation-decision) も参照してください。

### FakePolicy.check_fetch {#fake-policy-check-fetch}

ブロックしたホストや無効な URL には拒否の内容を、それ以外には `None` を返します。

```python
FakePolicy.check_fetch(url: str) -> str | None
```

### FakePolicy.cache_path {#fake-policy-cache-path}

パスをそのまま返します。

```python
FakePolicy.cache_path(path: str) -> str
```

### FakePolicy.protected_paths {#fake-policy-protected-paths}

設定した `denied_writes` を並べ替えたものです。ホームが何であっても変わりません。

```python
FakePolicy.protected_paths(home: str | Path | None = None) -> tuple[str, ...]
```

### FakePolicy.connected_platforms {#fake-policy-connected-platforms}

設定したプラットフォームを並べ替えたものです。

```python
FakePolicy.connected_platforms() -> tuple[str, ...]
```

## FakeRedaction {#fake-redaction}

メモリ上で動く `RedactionService` です。設定した文字列そのものを伏せます。

`from hermes_sdk.testing import FakeRedaction`

```python
FakeRedaction(*, secrets: Sequence[str] = (), registered: Sequence[str] = ())
```

### FakeRedaction.redact {#fake-redaction-redact}

設定したすべての値を `[REDACTED]` に置き換えます。

```python
FakeRedaction.redact(text: str) -> str
```

### FakeRedaction.redact_registered {#fake-redaction-redact-registered}

`registered` の値だけを `[REDACTED]` に置き換えます。

```python
FakeRedaction.redact_registered(text: str) -> str
```

### FakeRedaction.redact_value {#fake-redaction-redact-value}

すべての文字列とキーに `redact` を適用します。キーの名前による判断は行いません。

```python
FakeRedaction.redact_value(value: object) -> Json
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

### FakeRedaction.proxy_error {#fake-redaction-proxy-error}

エラーの文に `redact` を適用したものです。`proxy` にシークレットが含まれる場合は、ホスト自身が返すのと同じ文になります。

プロキシの環境変数は読み取らず、`urls` の中からプロキシを探すこともしません。

```python
FakeRedaction.proxy_error(exc: BaseException | str, *urls: str, proxy: str | None = None) -> str
```

## FakeSecrets {#fake-secrets}

メモリ上で動く `SecretsService` です。宣言済みの名前だけに制限することもできます。

`from hermes_sdk.testing import FakeSecrets`

```python
FakeSecrets(values: Mapping[str, str] | None = None, *, location: str = '<test-secrets>', declared: AbstractSet[str] | None = None)
```

### FakeSecrets.get {#fake-secrets-get}

値を返します。`declared` を渡している場合、そこにない名前には `ValueError` を送出します。

```python
FakeSecrets.get(name: str) -> str | None
```

### FakeSecrets.set {#fake-secrets-set}

値を保存します。予約済みの名前や宣言していない名前には `ValueError` を送出します。

```python
FakeSecrets.set(name: str, value: str) -> None
```

### FakeSecrets.delete {#fake-secrets-delete}

値があれば削除します。予約済みの名前や宣言していない名前には `ValueError` を送出します。

```python
FakeSecrets.delete(name: str) -> None
```

### FakeSecrets.location {#fake-secrets-location}

設定した表示用の名前を返します。

```python
FakeSecrets.location() -> str
```

## FakeServices {#fake-services}

使い捨ての保存領域を持つ、ローカルのプロファイルとセッションです。外部のサービスは明示的に渡してください。

ネットワーク、履歴、スケジューラー、一覧、ルーティングの操作は、渡していなければ Hermes を呼び出さずに例外を送出します。
テストコードでは、呼び出しのあとに、記録された投稿、差し込まれたターン、モデル呼び出しを調べられます。

`from hermes_sdk.testing import FakeServices`

```python
FakeServices(*, settings: Mapping[str, object] | FakeSettings | None = None, secrets: Mapping[str, str] | FakeSecrets | None = None, state: Mapping[str, object] | FakeState | None = None, session_id: str = '', cwd: str | Path | None = None, surface: str = 'test', llm: FakeLlm | None = None, redaction: FakeRedaction | None = None, policy: FakePolicy | None = None, oauth: FakeOAuth | None = None, providers: set[tuple[str, str]] | frozenset[tuple[str, str]] = frozenset(), profile_home: str | Path | None = None, profile: str = 'default', process_role: ProcessRole = 'cli', session: FakeSession | None = None, http: HttpService | None = None, sessions: SessionReader | None = None, models: ModelFacts | None = None, backends: Backends | None = None, tools: ToolsService | None = None, cron: CronService | None = None, mcp: McpService | None = None, host_settings: HostSettings | None = None, media: MediaService | None = None, inventory: Callable[[], PluginInventory] = _offline, skills: tuple[SkillInfo, ...] = (), curated_memory: Mapping[CuratedMemory, str] | None = None)
```

[`FakeSettings`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-settings)、[`FakeSecrets`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-secrets)、[`FakeState`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-state)、[`FakeLlm`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-llm)、[`FakeRedaction`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-redaction)、[`FakePolicy`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-policy)、[`FakeOAuth`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-oauth)、[`ProcessRole`](/hermes/docs/developer-guide/plugins/sdk/services/#process-role)、[`FakeSession`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-session)、[`HttpService`](/hermes/docs/developer-guide/plugins/sdk/services/#http-service)、[`SessionReader`](/hermes/docs/developer-guide/plugins/sdk/services/#session-reader)、[`ModelFacts`](/hermes/docs/developer-guide/plugins/sdk/models/#model-facts)、[`Backends`](/hermes/docs/developer-guide/plugins/sdk/services/#backends)、[`ToolsService`](/hermes/docs/developer-guide/plugins/sdk/services/#tools-service)、[`CronService`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-service)、[`McpService`](/hermes/docs/developer-guide/plugins/sdk/services/#mcp-service)、[`HostSettings`](/hermes/docs/developer-guide/plugins/sdk/services/#host-settings)、[`MediaService`](/hermes/docs/developer-guide/plugins/sdk/services/#media-service)、[`PluginInventory`](/hermes/docs/developer-guide/plugins/sdk/services/#plugin-inventory)、[`SkillInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#skill-info)、[`CuratedMemory`](/hermes/docs/developer-guide/plugins/sdk/services/#curated-memory) も参照してください。

### FakeServices.events {#fake-services-events}

```python
FakeServices.events = FakeEvents()
```

[`FakeEvents`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-events) も参照してください。

### FakeServices.disposed {#fake-services-disposed}

`dispose()` がすでに呼び出されたかどうかです。

```python
FakeServices.disposed: bool
```

### FakeServices.data_dir {#fake-services-data-dir}

プラグインごとの一時的なデータディレクトリです。`dispose()` で削除されます。

Hermes と同じく、ディレクトリは作成しません。書き込む前に `mkdir(parents=True, exist_ok=True)` を呼び出してください。

```python
FakeServices.data_dir: Path
```

### FakeServices.legacy_data_dir {#fake-services-legacy-data-dir}

プラグインの `ctx.state` ディレクトリの代わりに使う一時的なディレクトリです。`dispose()` で削除されます。ディレクトリは作成しません。

```python
FakeServices.legacy_data_dir: Path
```

### FakeServices.profile_home {#fake-services-profile-home}

プロファイルのホームディレクトリです（既定では一時的なルートで、`dispose()` で削除されます）。

```python
FakeServices.profile_home: Path
```

### FakeServices.media_dir {#fake-services-media-dir}

生成メディア用の一時ディレクトリです。必要になったときに作成され、終了時に削除されます。

```python
FakeServices.media_dir(kind: MediaKind) -> Path
```

[`MediaKind`](/hermes/docs/developer-guide/plugins/sdk/services/#media-kind) も参照してください。

### FakeServices.has_provider {#fake-services-has-provider}

このテスト用の環境に `(family, name)` が登録されているかどうかを返します。

```python
FakeServices.has_provider(family: str, name: str) -> bool
```

### FakeServices.to_services {#fake-services-to-services}

この有効化の間は、どの呼び出しにも、同じプロファイルに結び付いた同一のサービスを返します。

```python
FakeServices.to_services() -> Services
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。

### FakeServices.dispose {#fake-services-dispose}

すべてのテスト用オブジェクトを破棄済みにし、使っていた一時ディレクトリを削除します。

```python
FakeServices.dispose() -> None
```

## FakeSession {#fake-session}

ローカルの会話です。投稿、編集、差し込まれたターンの記録を持ちます。

`from hermes_sdk.testing import FakeSession`

```python
FakeSession(session_id: str = '', *, cwd: str | Path = '', surface: str = 'test', key: str = '', origin: SessionOrigin | None = None, source: str = '', platform: str = '', fork_origin: str = '', turn_origin: str | None = None, turn_client: ClientInfo | None = None, viewers: Sequence[ClientPresence] = (), webhook_delivery_platforms: Sequence[str] | None = None, delegated_child: bool = False, kanban_task_id: str | None = None)
```

[`SessionOrigin`](/hermes/docs/developer-guide/plugins/sdk/services/#session-origin)、[`ClientInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#client-info)、[`ClientPresence`](/hermes/docs/developer-guide/plugins/sdk/services/#client-presence) も参照してください。

### FakeSession.posts {#fake-session-posts}

投稿したメッセージを ID ごとに収めたものです。編集は反映済みです。

```python
FakeSession.posts: dict[str, str] = {}
```

### FakeSession.injected {#fake-session-injected}

差し込まれたすべてのターンのテキストです。古い順に並びます。

```python
FakeSession.injected: list[str] = []
```

### FakeSession.to_session_service {#fake-session-to-session-service}

このテスト用オブジェクトに記録する `SessionService` を返します。

```python
FakeSession.to_session_service() -> SessionService
```

[`SessionService`](/hermes/docs/developer-guide/plugins/sdk/services/#session-service) も参照してください。

## FakeSettings {#fake-settings}

メモリ上で動く `SettingsService` です。ドット区切りのキーとプロバイダーの設定に対応しています。

`from hermes_sdk.testing import FakeSettings`

```python
FakeSettings(initial: Mapping[str, object] | None = None, *, provider_settings: Mapping[tuple[str, str, str], object] | None = None, platforms: Mapping[str, PlatformSettings] | None = None)
```

[`PlatformSettings`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-settings) も参照してください。

### FakeSettings.platform {#fake-settings-platform}

渡しておいた設定を返します。渡していないプラットフォームには `ValueError` を送出します。

```python
FakeSettings.platform(name: str) -> PlatformSettings
```

[`PlatformSettings`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-settings) も参照してください。

### FakeSettings.get {#fake-settings-get}

保存済みの値の複製、または `default` を返します。

```python
FakeSettings.get(key: str, default: object = None) -> object
```

### FakeSettings.set {#fake-settings-set}

ドット区切りのキーに、値の複製を保存します。

```python
FakeSettings.set(key: str, value: object) -> None
```

### FakeSettings.provider {#fake-settings-provider}

設定済みのプロバイダー設定を返します。なければ `default` を返します。用意していないプロバイダーを指定すると `ValueError` を送出します。

```python
FakeSettings.provider(family: str, name: str, key: str, default: object = None) -> object
```

## FakeState {#fake-state}

JSON の値を保存する、メモリ上の `StateService` です。

`from hermes_sdk.testing import FakeState`

```python
FakeState(initial: Mapping[str, object] | None = None)
```

### FakeState.get {#fake-state-get}

保存されている値のコピーを返します。なければ `default` を返します。

```python
FakeState.get(key: str, default: object = None) -> object
```

### FakeState.set {#fake-state-set}

JSON の値のコピーを保存します。

```python
FakeState.set(key: str, value: object) -> None
```

### FakeState.delete {#fake-state-delete}

キーがあれば削除します。

```python
FakeState.delete(key: str) -> None
```

## TestHost {#test-host}

使い捨てのプロファイルを使い、1つのプラグインをオフラインで動かします。

``python
with TestHost(plugin, services=FakeServices(session_id="demo")) as host:
    result = host.call_tool("tally", {"count": 3})
``

コンテキストマネージャー（`with TestHost(plugin) as host:`）として使うか、`finally` ブロックで
`dispose()` を明示的に呼び出してください。コールバックで起きた例外は、
そのままテストに伝わります。プロファイルを設定するには `services=FakeServices(...)` を渡します。
渡したフェイクはホストが所有します。セットアップタスクには非同期のテストが必要です。`async with TestHost(plugin) as host:`
か `await host.aclose()` を使うと、フェイクが破棄される前にタスクの後片づけが終わります。`wait` は実際には待機しません。
`interrupt_after` は、コマンドごとに、割り込みまでに許す時間指定つきの待機の回数を数えます（既定ではすぐに割り込みます）。
タイムアウトのない待機では、必ず割り込みが起きます。プラグインをまたぐフックの reducer の
順序や、`plugin_host` サブプロセスの RPC は再現しません。

`from hermes_sdk.testing import TestHost`

```python
TestHost(plugin: Plugin, *, services: FakeServices | None = None, plugin_id: str = 'test-plugin', ui: CliUI | None = None, interrupt_after: int = 0)
```

[`Plugin`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin)、[`FakeServices`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-services)、[`CliUI`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-ui) も参照してください。

### TestHost.echoed {#test-host-echoed}

CLI のハンドラーが `echo` で出力した行です。

```python
TestHost.echoed: list[str] = []
```

### TestHost.disposed {#test-host-disposed}

このホストとその `FakeServices` が破棄済みかどうかを示します。

```python
TestHost.disposed: bool
```

### TestHost.is_tool_available {#test-host-is-tool-available}

宣言されたツールの `available` の判定を、`FakeServices` に対して評価します。

```python
TestHost.is_tool_available(name: str) -> bool
```

### TestHost.call_tool {#test-host-call-tool}

デコード済みの入力を `Tool.parse` に渡し、ハンドラーの値を返します。

ここでは、モデルが渡した引数の修復もミドルウェアも動きません。引数が不正なときは `ArgumentError` を送出します。

```python
TestHost.call_tool(name: str, arguments: Mapping[str, object] | None = None, *, task_id: str | None = None, conversation_id: str | None = None, user_task: str | None = None) -> object
```

### TestHost.fire_hook {#test-host-fire-hook}

条件に合う購読者に `event` を届け、変換後の結果をそれぞれ返します。

結果は `hermes_sdk.hooks.lower` を通して、登録順に検証と変換が行われます。
プラグインをまたぐ reducer は適用されません。

```python
TestHost.fire_hook(selector: Hook[object, object] | str, event: object) -> list[object]
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook) も参照してください。

### TestHost.run_command {#test-host-run-command}

宣言された CLI コマンドまたはスラッシュコマンドを、名前で呼び出します。

```python
TestHost.run_command(name: str, args: Sequence[str] | Mapping[str, CliValue] | str = ()) -> object
```

[`CliValue`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-value) も参照してください。

### TestHost.dispose {#test-host-dispose}

後片づけのコールバックを逆順に実行してから、一時的なプロファイルを削除します。

セットアップタスクはキャンセルされますが、終了は待ちません。テストでセットアップタスクを起動する場合は `aclose()` を使ってください。

```python
TestHost.dispose() -> None
```

### TestHost.aclose {#test-host-aclose}

タスクの受け付けを止め、後片づけのコールバックを実行し、残っているタスクの終了を待ってから、フェイクを破棄します。

```python
TestHost.aclose() -> None
```
