---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "プラグインのコア API"
description: "Python プラグイン SDK のプラグインのコア API です。"
upstream_path: developer-guide/plugins/sdk/plugin.md
upstream_blob: 1a712eeef2bf85b932501f725a3d6839b3233bea
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/plugin
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## API_VERSION {#api-version}

Python プラグイン API のバージョンです。Hermes のリリースとも、プラグインのマニフェストのバージョンとも独立しています。

`from hermes_sdk import API_VERSION`

```python
API_VERSION: str = '0.1.0-beta'
```

## HookContext {#hook-context}

イベントを受け取るプラグインの識別情報です。

`from hermes_sdk import HookContext`

```python
@dataclass(frozen=True, slots=True)
class HookContext:
    plugin_id: str
```

### HookContext.services {#hook-context-services}

処理中のプロファイルのサービスです。結び付いたサービスがない場合は `RuntimeError` を送出します。

```python
HookContext.services: Services
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。

### HookContext.session {#hook-context-session}

この呼び出しの元になったチャットです。チャットがない場合は `RuntimeError` を送出します。

```python
HookContext.session: SessionService
```

[`SessionService`](/hermes/docs/developer-guide/plugins/sdk/services/#session-service) も参照してください。

## Plugin {#plugin}

モジュールの最上位で `plugin` を公開し、ツールとイベントハンドラーを宣言します。

`from hermes_sdk import Plugin`

```python
Plugin()
```

### Plugin.include {#plugin-include}

機能の宣言を順番どおりにコピーします。セットアップを持てるのはルートのプラグインだけです。

```python
Plugin.include(group: Plugin) -> None
```

### Plugin.provider {#plugin-provider}

インスタンス、またはこの有効化の Services を受け取るファクトリーを登録します。

モデルのパッケージで、範囲の狭い ModelServices を使う場合は `model_provider` を、
セッションが所有するメモリーには `memory` を使ってください。`__call__` を実装したインスタンスも、インスタンスとして扱われます。

Hermes は、インストール元やプラグインの分離を理由に一部のプロバイダーを拒否します。その場合、プラグイン全体が
読み込まれなくなります。`optional=True` を指定すると、警告をログに残してそのプロバイダーだけを飛ばし、残りを
読み込みます。ファクトリー自体がエラーを送出した場合は、この指定があってもプラグインは読み込まれません。

```python
Plugin.provider(instance: Provider | ProviderFactory, *, optional: bool = False) -> None
```

### Plugin.providers {#plugin-providers}

プロバイダーのインスタンスを登録順に並べたものです。

```python
Plugin.providers: tuple[Provider, ...]
```

### Plugin.provider_factories {#plugin-provider-factories}

プロバイダーのファクトリーを登録順に並べたものです。

```python
Plugin.provider_factories: tuple[ProviderFactory, ...]
```

### Plugin.optional_providers {#plugin-optional-providers}

`optional=True` を付けて宣言された、プロバイダーのインスタンスとファクトリーです。

```python
Plugin.optional_providers: tuple[Provider | ProviderFactory, ...]
```

### Plugin.model_provider {#plugin-model-provider}

モデルプロバイダーのプラグインで、パッケージのストレージを使って ModelProvider または ProviderProfile を作成します。

```python
Plugin.model_provider(factory: ModelFactory) -> None
```

### Plugin.model_factories {#plugin-model-factories}

モデルプロバイダーのファクトリーを登録順に並べたものです。

```python
Plugin.model_factories: tuple[ModelFactory, ...]
```

### Plugin.speech {#plugin-speech}

この有効化の Services を使って、TTSProvider または TranscriptionProvider を作成します。

```python
Plugin.speech(factory: SpeechFactory) -> None
```

### Plugin.speech_factories {#plugin-speech-factories}

音声プロバイダーのファクトリーを登録順に並べたものです。

```python
Plugin.speech_factories: tuple[SpeechFactory, ...]
```

### Plugin.memory {#plugin-memory}

セッションに結び付いたインスタンスを共有せず、メモリーマネージャーごとに専用のプロバイダーを渡します。

```python
Plugin.memory(factory: Callable[[], MemoryProvider]) -> None
```

[`MemoryProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#memory-provider) も参照してください。

### Plugin.memory_factory {#plugin-memory-factory}

宣言されたメモリープロバイダーのファクトリーです（ある場合）。

```python
Plugin.memory_factory: Callable[[], MemoryProvider] | None
```

[`MemoryProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#memory-provider) も参照してください。

### Plugin.extensions {#plugin-extensions}

コマンド、skill、RPC メソッド、補助タスク、ロケールのディレクトリ、アイドルタスクを登録順に並べたものです。

```python
Plugin.extensions: tuple[Extension, ...]
```

### Plugin.command {#plugin-command}

スラッシュコマンドを (CommandContext, raw_args) で処理します。ツールが非表示のときも動作します。

```python
Plugin.command(name: str, description: str = '', *, args_hint: str = '', argument_mode: Literal['options', 'text', 'mixed'] | None = None, busy_policy: Literal['dispatch'] | None = None) -> Callable[[SlashHandler], SlashHandler]
```

### Plugin.cli_command {#plugin-cli-command}

ローカルの CLI アクションを宣言します。Hermes は、宣言された引数だけを解析してからハンドラーを呼び出します。

空白を含む名前はサブコマンドの宣言になります。`"fish speak"` は
`hermes fish speak` として実行されます。ハンドラーは、それぞれの
親コマンドで宣言されたオプションも受け取ります。サブコマンドを持つコマンドが受け付けるのはオプションだけです。
`aliases` には、`name` の最後の単語の代わりに使える別名を、それぞれ1単語で指定します。
`"fish list"` に `aliases=("ls",)` を付けると、`hermes fish ls` としても実行できます。
最上位のコマンドの別名が、Hermes や別のプラグインですでに使われている名前と重なる場合、Hermes は警告を出して
その別名を飛ばします。別のプラグインに同じ名前のコマンドがあれば、別名ではなくそのコマンドが使われます。

```python
Plugin.cli_command(name: str, description: str = '', *, arguments: tuple[CliArgument, ...] = (), aliases: Sequence[str] = ()) -> Callable[[CliHandler], CliHandler]
```

[`CliArgument`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-argument) も参照してください。

### Plugin.rpc {#plugin-rpc}

plugin.&lt;plugin_id>.&lt;name> という名前でセッションの RPC を提供します。

```python
Plugin.rpc(name: str) -> Callable[[RpcHandler], RpcHandler]
```

### Plugin.auxiliary_task {#plugin-auxiliary-task}

名前付きの補助モデルタスクを宣言します。経路の選択と上書きの方針は Hermes が管理します。

```python
Plugin.auxiliary_task(name: str, *, display_name: str, description: str, defaults: dict[str, object] | None = None, inherit_from: str | None = None) -> None
```

### Plugin.skill {#plugin-skill}

パッケージからの相対パスで指定したファイルを、読み取り専用の skill として公開します。

```python
Plugin.skill(name: str, path: str | Path, description: str = '') -> None
```

### Plugin.blueprint {#plugin-blueprint}

自動化ブループリントを `<plugin name>:<key>` という名前で、`/blueprint` と自動化のギャラリーに出します。

テンプレートでは `{slot}` 形式のプレースホルダーを使えます。`{minute}` と `{hour}` は `time` という名前のスロットから、
`{dow}` は `recurrence` または `day` という名前のスロットから値を取ります。Hermes はプラグインの有効化時に
テンプレートを確認し、値を埋められないブループリントがあれば有効化を拒否します。

```python
Plugin.blueprint(key: str, *, title: str, description: str, schedule_template: str, prompt_template: str, category: str = 'general', slots: Sequence[BlueprintSlot] = (), deliver_default: str = 'origin', skills: Sequence[str] = (), tags: Sequence[str] = ()) -> None
```

[`BlueprintSlot`](/hermes/docs/developer-guide/plugins/sdk/services/#blueprint-slot) も参照してください。

### Plugin.blueprints {#plugin-blueprints}

自動化ブループリントの宣言を登録順に並べたものです。

```python
Plugin.blueprints: tuple[Blueprint, ...]
```

### Plugin.locale_dir {#plugin-locale-dir}

言語パックを公開します。対象は、パッケージからの相対パスで指定したディレクトリにある `<lang>[.tui|.desktop].yaml` ファイルです。

Hermes は、プラグインが有効な間だけ言語パックを追加します。壊れたファイルは警告を出して読み飛ばします。

```python
Plugin.locale_dir(path: str | Path) -> None
```

### Plugin.idle_task {#plugin-idle-task}

Hermes がアイドル状態の間に、ハンドラーを専用のスレッドで実行します。実行は `interval_hours` ごとに最大1回です。

ハンドラーは `(services, run)` を受け取り、短い要約を返すこともできます。実行が始まるのは、
操作のない状態が `min_idle_hours` 続いたあとだけです。`first_run` が `"immediate"` でないかぎり、
初回は間隔1回分だけ待ちます。1時間未満の間隔は1時間とみなします。`hermes plugins idle-tasks` では、
実行の一覧表示と、タスクの一時停止や再開ができます。

```python
Plugin.idle_task(name: str, *, interval_hours: float, min_idle_hours: float = 2.0, first_run: Literal['defer', 'immediate'] = 'defer') -> Callable[[_Idle], _Idle]
```

### Plugin.platform {#plugin-platform}

ゲートウェイのトランスポートを宣言します。Hermes は、ゲートウェイのアダプターごとに `create` でトランスポートを1つ作ります。

```python
Plugin.platform(platform: Platform) -> None
```

[`Platform`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform) も参照してください。

### Plugin.platforms {#plugin-platforms}

プラットフォームの宣言を登録順に並べたものです。

```python
Plugin.platforms: tuple[Platform, ...]
```

[`Platform`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform) も参照してください。

### Plugin.button {#plugin-button}

`button_data(prefix, ...)` で作ったデータを持つ Telegram のインラインボタンについて、認可済みのタップを受け取ります。

ハンドラーは (Services, ButtonPress) を受け取ります。返したテキストが、タップへの応答になります。

```python
Plugin.button(prefix: str) -> Callable[[ButtonHandler], ButtonHandler]
```

[`ButtonHandler`](/hermes/docs/developer-guide/plugins/sdk/platform/#button-handler) も参照してください。

### Plugin.http_route {#plugin-http-route}

API サーバーのキーを持つ呼び出し元に、API サーバー上で `method /plugins/<plugin id><path>` を提供します。

ハンドラーは (Services, RouteRequest) を受け取り、RouteResponse を返します。
`path` の `{name}` の部分は `RouteRequest.params` に入ります。

```python
Plugin.http_route(method: HttpMethod, path: str) -> Callable[[RouteHandler], RouteHandler]
```

[`HttpMethod`](/hermes/docs/developer-guide/plugins/sdk/platform/#http-method)、[`RouteHandler`](/hermes/docs/developer-guide/plugins/sdk/platform/#route-handler) も参照してください。

### Plugin.endpoints {#plugin-endpoints}

ボタンと API ルートの宣言を登録順に並べたものです。

```python
Plugin.endpoints: tuple[Button | HttpRoute, ...]
```

### Plugin.surfaces {#plugin-surfaces}

表示とセッションの宣言を、取り込んだ順に並べたものです。

```python
Plugin.surfaces: tuple[surface.Surface, ...]
```

[`Surface`](/hermes/docs/developer-guide/plugins/sdk/surface/#surface) も参照してください。

### Plugin.approval_transport {#plugin-approval-transport}

同期または非同期の提示処理を宣言します。表示したリクエストに対して `request.respond(choice)` を返してください。

```python
Plugin.approval_transport(name: str, present: surface.Presenter) -> None
```

[`Presenter`](/hermes/docs/developer-guide/plugins/sdk/surface/#presenter) も参照してください。

### Plugin.system_prompt_section {#plugin-system-prompt-section}

テキスト、または PromptSession を受け取るレンダラーを追加します。

すべてのセクションは、セッションのコンテキストウィンドウに合わせて決まる1つの上限を共有します。`max_chars` は、
このセクションだけに適用する、より低い上限です。どちらかの上限を超えたセクションは、全文を収めたファイルの名前を示す
短い代替テキストに置き換えられます。

`services` 引数を宣言したレンダラーは、この有効化の Services も受け取ります。

```python
Plugin.system_prompt_section(id: str, content: surface.PromptContent, *, max_chars: int | None = None) -> None
```

[`PromptContent`](/hermes/docs/developer-guide/plugins/sdk/surface/#prompt-content) も参照してください。

### Plugin.redaction_patterns {#plugin-redaction-patterns}

トークンを検出する正規表現を、プロセスが終わるまで追加します。無効なパターンと短い接頭辞（&lt;2）は読み飛ばされます。

```python
Plugin.redaction_patterns(patterns: list[str] | tuple[str, ...]) -> None
```

### Plugin.session_env {#plugin-session-env}

指定した名前の変数の値を、子プロセスごとに決めます。HERMES_* という名前は、引き続きホストが所有します。

```python
Plugin.session_env(names: str | list[str] | tuple[str, ...], resolver: surface.Resolver) -> None
```

[`Resolver`](/hermes/docs/developer-guide/plugins/sdk/surface/#resolver) も参照してください。

### Plugin.setup {#plugin-setup}

プロファイルの有効化時に1回実行します。正常に読み込みを解除するための後始末の処理を返すこともできます。

```python
Plugin.setup(fn: _Setup) -> _Setup
```

### Plugin.initializer {#plugin-initializer}

宣言されたセットアップのコールバックです（ある場合）。

```python
Plugin.initializer: Setup | None
```

### Plugin.tools {#plugin-tools}

ツールの宣言を登録順に並べたものです。

```python
Plugin.tools: tuple[Tool, ...]
```

### Plugin.subscriptions {#plugin-subscriptions}

フックの購読を登録順に並べたものです。

```python
Plugin.subscriptions: tuple[Subscription, ...]
```

### Plugin.tool {#plugin-tool}

ツールを宣言します。ツールセットのデフォルトはプラグイン ID です。ユーザーの選択を保つために、
既存のツールセット名は変えないでください。表示用のアイコンと環境変数の名前はツールの説明にすぎず、
一覧に出すかどうかを決めるのは `available` だけです。最初の `ToolCall` は Hermes が渡します。

`default_platforms` には、ユーザーが `hermes tools` で選択を保存するまでの間、ツールが最初から有効になる
プラットフォームの名前を指定します。ツールセットがこの方法で制限されるのは、含まれるツールすべてが
プラットフォームを指定している場合だけです。指定がなければ、ツールはどこでも最初から有効です。

```python
Plugin.tool(fn: _F, *, available: Callable[[], bool] | Callable[[Services], bool] | None = None, toolset: str | None = None, summary: str = '', emoji: str = '', requires_env: tuple[str, ...] = (), default_platforms: Sequence[str] | None = None) -> _F
Plugin.tool(*, available: Callable[[], bool] | Callable[[Services], bool] | None = None, toolset: str | None = None, summary: str = '', emoji: str = '', requires_env: tuple[str, ...] = (), default_platforms: Sequence[str] | None = None) -> Callable[[_F], _F]
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。

### Plugin.on {#plugin-on}

ドメインイベントを購読します。保留された応答は、出力の変換が終わるのを待ってから届けられます。

```python
Plugin.on(event: OutputHook, *, hold_stream: bool = False) -> Callable[[_Output], _Output]
Plugin.on(event: Hook[_Event, _Answer]) -> Callable[[Handler[_Event, _Answer]], Handler[_Event, _Answer]]
```

[`OutputHook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#output-hook)、[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook) も参照してください。

### Plugin.wrappers {#plugin-wrappers}

宣言されたミドルウェアを登録順に並べたものです。

```python
Plugin.wrappers: tuple[Wrapper, ...]
```

### Plugin.middleware {#plugin-middleware}

同期のハンドラーで、リクエストを書き換えるか、実行の前後に処理を挟みます。

```python
Plugin.middleware(target: Middleware[_F]) -> Callable[[_F], _F]
```

[`Middleware`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware) も参照してください。

### Plugin.owns {#plugin-owns}

このコールバックが、すでに宣言の一部になっているかどうかを示します。

```python
Plugin.owns(callback: Callable[..., object]) -> bool
```

### Plugin.declarations {#plugin-declarations}

パッケージとともに公開する名前です。現在利用できるかどうかには左右されません。

```python
Plugin.declarations() -> dict[str, list[str]]
```

## ToolCall {#tool-call}

呼び出し元のチャットと、省略可能なタスクです。1つのチャットの中でタスクが変わることもあります。

チャットの外では、セッション ID は空です。タスクがなければ `task_id` は `None` です。
圧縮によってチャットが新しいセッション ID に移っても、`conversation_id` は変わりません。
`user_task` は、エージェントが取り組んでいるユーザーの依頼です。それぞれ、呼び出し元が渡さなければ `None` です。

`from hermes_sdk import ToolCall`

```python
@dataclass(frozen=True, slots=True)
class ToolCall:
    session_id: str
    task_id: str | None = None
    conversation_id: str | None = field(default=None, kw_only=True)
    user_task: str | None = field(default=None, kw_only=True)
```

### ToolCall.services {#tool-call-services}

処理中のプロファイルのサービスです。結び付いたサービスがない場合は `RuntimeError` を送出します。

```python
ToolCall.services: Services
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。

### ToolCall.session {#tool-call-session}

この呼び出しの元になったチャットです。チャットがない場合は `RuntimeError` を送出します。

```python
ToolCall.session: SessionService
```

[`SessionService`](/hermes/docs/developer-guide/plugins/sdk/services/#session-service) も参照してください。

### ToolCall.interrupted {#tool-call-interrupted}

呼び出し元が、このツールに停止を求めたかどうかを示します。

```python
ToolCall.interrupted: bool
```

## ToolError {#tool-error}

想定内の失敗をモデルに報告します。`details` を使うと、`error` と並べて JSON のフィールドを追加できます。

`from hermes_sdk import ToolError`

```python
ToolError(message: str, details: Mapping[str, str | int | float | bool | None] = (lambda: MappingProxyType({}))())
```

## ToolParams {#tool-params}

モデルの入力を、厳密に検証する1つのオブジェクトにまとめます。フィールドのエイリアスが、公開される引数名になります。

`from hermes_sdk import ToolParams`

```python
class ToolParams(BaseModel):
    model_config = ConfigDict(strict=True, extra='forbid', allow_inf_nan=False, validate_default=True)
```

## プラグインのシグネチャで使う型 {#types-in-plugin-signatures}

ここに挙げるローカルな型名は、コールバックと宣言を説明するためのものです。`hermes_sdk` からインポートするものではありません。

```python
OutputHandler = Callable[[HookContext, ModelOutput], str | None]
_F = TypeVar('_F', bound=Callable[..., object])
ModelFactory = Callable[[ModelServices], 'ProviderProfile | ModelProvider']
ProviderFactory = Callable[[Services], 'Provider']
SpeechFactory = Callable[[Services], 'TTSProvider | TranscriptionProvider']
Setup = Callable[[SetupContext], Callable[[], None] | None]
_Setup = TypeVar('_Setup', bound=Setup)
_Output = TypeVar('_Output', bound=OutputHandler)
_Idle = TypeVar('_Idle', bound=IdleHandler)
_Event = TypeVar('_Event')
_Answer = TypeVar('_Answer')
Handler = Callable[[HookContext, _Event], _Answer]
RpcHandler = Callable[[RpcContext, Mapping[str, object]], object]
_SHORT_OPTION = re.compile('-[A-Za-z]')
_HOST_SHORT_OPTIONS = frozenset({'-h', '-p', '-c', '-r'})
_HOST_OPTIONS = _HOST_SHORT_OPTIONS | {'--help', '--profile', '--continue', '--resume'}
CliScalar = str | int | float | bool
CliValue = CliScalar | tuple[CliScalar, ...] | None
CliStyle = Literal['info', 'success', 'warning', 'error', 'header']
SlashHandler = Callable[[CommandContext, str], str | None | Awaitable[str | None]]
CliHandler = Callable[[CliContext, Mapping[str, CliValue]], str | CliResult | None]
IdleHandler = Callable[[Services, 'IdleTaskRun'], str | None]
Extension = SlashCommand | CliCommand | Skill | AuxiliaryTask | Rpc | LocaleDir | IdleTask
_GATEWAY_ADAPTER_EXPORTS = frozenset({'ApprovalCard', 'Attachment', 'Authorized', 'ButtonPress', 'ChatInfo', 'ClarifyCard', 'DeleteTransport', 'Dispatch', 'EditTransport', 'HomeChat', 'Inbound', 'IntakeAllowed', 'Media', 'Outbound', 'PlatformAdapter', 'PlatformSettings', 'ProcessingTransport', 'Receipt', 'ReportFailure', 'ReportStatus', 'ResumeTransport', 'RouteRequest', 'RouteResponse', 'TypingTransport', 'VoiceTransport'})
_PLUGIN_ADAPTER_EXPORTS = frozenset({'PluginAdapter', 'CardAdapter'})
_ENV_NAME = re.compile('[A-Z][A-Z0-9_]*')
_ENV_FIELDS = ('home_channel_env', 'allowed_users_env', 'allow_all_env', 'allow_bots_env', 'group_allowed_chats_env', 'dm_policy_env', 'group_policy_env')
_CALLBACK_FIELDS = ('available', 'create', 'configured', 'seed', 'credential', 'standalone_send', 'parse_target', 'target_ref_syntax', 'config_connected', 'binds_port', 'setup')
ButtonHandler = Callable[[Services, 'ButtonPress'], str | None | Awaitable[str | None]]
RouteHandler = Callable[[Services, 'RouteRequest'], 'RouteResponse | Awaitable[RouteResponse]']
HttpMethod = Literal['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
_PREFIX = re.compile('[a-z][a-z0-9-]{3,15}')
_PATH = re.compile('(?:/[A-Za-z0-9._~-]+|/\\{[a-z_][a-z0-9_]*\\})+')
_TELEGRAM_DATA_BYTES = 64
Provider = BrowserProvider | BrowserPageBackend | ModelProvider | ImageGenProvider | TTSProvider | TerminalEnvironmentProvider | TranscriptionProvider | VideoGenProvider | ProviderProfile | ContextEngine | ContextReferenceProvider | DelegationProvider | WebSearchProvider | SecretSource | ComputerUseProvider
_remote_interrupt: Callable[[], bool] | None = None
```
