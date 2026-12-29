---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "モデルプロバイダーと CLI ログイン"
description: "Python プラグイン SDK のモデルプロバイダーと CLI ログインです。"
upstream_path: developer-guide/plugins/sdk/models.md
upstream_blob: 683550fcc5edf5fe8089c22e40b6c4b2209c4a4e
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/models
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## DEFAULT_OAUTH_TIMEOUT_SECONDS {#default-oauth-timeout-seconds}

`from hermes_sdk.models import DEFAULT_OAUTH_TIMEOUT_SECONDS`

```python
DEFAULT_OAUTH_TIMEOUT_SECONDS = 600.0
```

## POOL_SOURCE {#pool-source}

`from hermes_sdk.models import POOL_SOURCE`

```python
POOL_SOURCE = 'manual:loopback_pkce'
```

## AccountUsage {#account-usage}

プロバイダーの使用量エンドポイントが報告する、アカウントの制限です。認証情報や応答の生データは含みません。

`unavailable_reason` は、サインイン済みのアカウントで制限を読み取れなかった理由を示します。`model_shares` は、
モデルと、これまでの使用量に占めるそのモデルの割合を組にしたものです。1つの利用枠の内訳であり、モデルごとの制限ではありません。

`from hermes_sdk.models import AccountUsage`

```python
AccountUsage(
    provider: str,
    title: str,
    fetched_at: float,
    plan: str = '',
    windows: tuple[UsageWindow, ...] = (),
    details: tuple[str, ...] = (),
    unavailable_reason: str = '',
    model_shares: tuple[tuple[str, float], ...] = (),
)
```

[`UsageWindow`](/hermes/docs/developer-guide/plugins/sdk/models/#usage-window) も参照してください。

## AcpOptions {#acp-options}

ホストが動かす Agent Client Protocol のサブプロセス向けのオプションです。

`from hermes_sdk.models import AcpOptions`

```python
AcpOptions(env: Mapping[str, str] = dict(), select_model: bool = True, timeout: float | None = None)
```

## ApiEndpoint {#api-endpoint}

OpenAI 互換のエンドポイントです。認証情報は、指定した名前のキーからホストが解決します。

`from hermes_sdk.models import ApiEndpoint`

```python
ApiEndpoint(base_url: str, env_vars: tuple[str, ...])
```

## AsyncCompletions {#async-completions}

同期と非同期の両方の呼び出し元に対応する Completions です。Hermes は、同期コードからは `create` を呼び出し、非同期コードからは `acreate` を await します。そのため、どちらのメソッドも呼び出し元を調べる必要がありません。`acreate(stream=True)` は、チャンクの非同期イテレーターを返します。

`from hermes_sdk.models import AsyncCompletions`

```python
class AsyncCompletions(Completions, Protocol): ...
```

[`Completions`](/hermes/docs/developer-guide/plugins/sdk/models/#completions) も参照してください。

### AsyncCompletions.create {#async-completions-create}

チャット補完のリクエストを1件送信します。

```python
AsyncCompletions.create(**kwargs: object) -> object
```

### AsyncCompletions.acreate {#async-completions-acreate}

イベントループをブロックせずに、チャット補完のリクエストを1件送信します。

```python
AsyncCompletions.acreate(**kwargs: object) -> object
```

## AuthError {#auth-error}

構造化された認証エラーです。画面での見せ方を決めるためのヒントが付いています。

`from hermes_sdk.models import AuthError`

```python
AuthError(message: str, *, provider: str = '', code: Optional[str] = None, relogin_required: bool = False, retry_after: Optional[float] = None, retryable: Optional[bool] = None)
```

## CallUsage {#call-usage}

1回のモデル呼び出しで使われたトークン数です。Hermes が料金計算のために数えた値です。

`input_tokens` には、キャッシュの読み取りと書き込みは含まれません。`reported` は、プロバイダーの
応答に入っていた使用量オブジェクトを、プレーンなデータにしたものです（クライアントが、プロバイダー側で計算された費用などの独自フィールドを加えることもあります）。

`from hermes_sdk.models import CallUsage`

```python
CallUsage(
    input_tokens: int = 0,
    output_tokens: int = 0,
    cache_read_tokens: int = 0,
    cache_write_tokens: int = 0,
    reasoning_tokens: int = 0,
    reported: Mapping[str, object] = (lambda: MappingProxyType({}))(),
)
```

## ClientFactory {#client-factory}

`ExternalProcess` 用の `ProcessClient` を作ります。

`from hermes_sdk.models import ClientFactory`

```python
class ClientFactory(Protocol): ...
```

### ClientFactory.__call__ {#client-factory-call}

クライアントを作ります。Hermes は、該当するオプションだけを渡します。

```python
ClientFactory.__call__(**kwargs: Unpack[ClientOptions]) -> ProcessClient
```

[`ClientOptions`](/hermes/docs/developer-guide/plugins/sdk/models/#client-options)、[`ProcessClient`](/hermes/docs/developer-guide/plugins/sdk/models/#process-client) も参照してください。

## ClientOptions {#client-options}

Hermes がクライアントファクトリーに渡すことのあるキーワード引数です。

`from hermes_sdk.models import ClientOptions`

```python
class ClientOptions(TypedDict, total=False):
    api_key: str | None
    base_url: str | None
    default_headers: dict[str, str] | None
    command: str | None
    args: list[str] | None
    acp_command: str | None
    acp_args: list[str] | None
    acp_cwd: str | None
    env: dict[str, str]
```

## Completions {#completions}

プロセスクライアントの `client.chat.completions` です。`create(stream=True)` は、チャンクのイテレーターを返します。

`from hermes_sdk.models import Completions`

```python
class Completions(Protocol): ...
```

### Completions.create {#completions-create}

チャット補完のリクエストを1件送信します。

```python
Completions.create(**kwargs: object) -> object
```

## CostBreakdown {#cost-breakdown}

トークンの種類ごとの費用（米ドル）です。その呼び出しで使われた種類だけが入ります。

推論トークンは `output` として課金されます。`request` は、呼び出し1回ごとの定額料金です。

`from hermes_sdk.models import CostBreakdown`

```python
class CostBreakdown(TypedDict, total=False):
    input: float
    output: float
    cache_read: float
    cache_write: float
    request: float
```

## ExternalLogin {#external-login}

アカウントのメタデータだけを持ちます。ログインへの参照はプールの中にとどまります。

`from hermes_sdk.models import ExternalLogin`

```python
ExternalLogin(
    id: str,
    label: str,
    kind: str,
    state: LoginState,
    reset_at: float | None,
    login_dir: str,
)
```

[`LoginState`](/hermes/docs/developer-guide/plugins/sdk/models/#login-state) も参照してください。

## ExternalLogins {#external-logins}

有効なプロファイルで、登録済みの `external_process` プロバイダー1つについてプールされているログインです。

`from hermes_sdk.models import ExternalLogins`

```python
ExternalLogins(provider: str)
```

### ExternalLogins.logins {#external-logins-logins}

プールされているすべてのログインと、それぞれの現在の状態です。

```python
ExternalLogins.logins() -> tuple[ExternalLogin, ...]
```

[`ExternalLogin`](/hermes/docs/developer-guide/plugins/sdk/models/#external-login) も参照してください。

### ExternalLogins.find {#external-logins-find}

この ID のログインを返します。なければ `None` を返します。

```python
ExternalLogins.find(login_id: str) -> ExternalLogin | None
```

[`ExternalLogin`](/hermes/docs/developer-guide/plugins/sdk/models/#external-login) も参照してください。

### ExternalLogins.add {#external-logins-add}

CLI がすでに持っているログインを追加します。`priority` で、ローテーションの中での順番を決めます。

```python
ExternalLogins.add(reference: str, *, label: str, kind: str, login_dir: str = '', priority: int | None = None) -> ExternalLogin
```

[`ExternalLogin`](/hermes/docs/developer-guide/plugins/sdk/models/#external-login) も参照してください。

### ExternalLogins.sign_out {#external-logins-sign-out}

ログインを、復帰させるまでローテーションから外します。サインアウト済みのログインでリクエストしたときと同じ扱いです。

```python
ExternalLogins.sign_out(login_id: str, message: str) -> None
```

### ExternalLogins.reinstate {#external-logins-reinstate}

ログインをローテーションに戻します。ID が見つからない場合は `False` です。

```python
ExternalLogins.reinstate(login_id: str) -> bool
```

### ExternalLogins.record_login_dir {#external-logins-record-login-dir}

ログインに対応する CLI の設定フォルダを保存します。ID が見つからない場合は `False` です。

```python
ExternalLogins.record_login_dir(login_id: str, login_dir: str) -> bool
```

## ExternalProcess {#external-process}

CLI のトランスポートです。コマンドと引数の上書きは、起動時にホストが解決します。

`from hermes_sdk.models import ExternalProcess`

```python
ExternalProcess(
    command: str,
    args: tuple[str, ...] = (),
    command_env_vars: tuple[str, ...] = (),
    args_env_var: str = '',
    login_args: tuple[str, ...] = (),
    login_dir_env_var: str = '',
    auth_handler: Callable[[str, Namespace], bool] | None = None,
    client: ClientFactory | None = None,
    keep_env: tuple[str, ...] = (),
    acp: AcpOptions | None = None,
)
```

[`ClientFactory`](/hermes/docs/developer-guide/plugins/sdk/models/#client-factory)、[`AcpOptions`](/hermes/docs/developer-guide/plugins/sdk/models/#acp-options) も参照してください。

## LoginState {#login-state}

プールされたログインが、使用中、利用可能、レート制限中、サインアウト済みのどれかを示します。

`from hermes_sdk.models import LoginState`

```python
LoginState = Literal['active', 'ready', 'rate_limited', 'signed_out']
```

## ModelFacts {#model-facts}

このプロファイルのモデルについて Hermes が把握している情報です。プラグイン独自の選択画面やチェックに使えます。

どの答えもその場で読み取ったもので、認証情報が含まれることはありません。

`from hermes_sdk.models import ModelFacts`

```python
class ModelFacts(Protocol): ...
```

### ModelFacts.providers {#model-facts-providers}

このプロファイルで `hermes model` が選択肢に出すプロバイダーです。

メイン以外の経路を選ぶための画面では、その経路を `current_*` として渡すと、そのエンドポイントと
モデルも一覧に入ります。空の値を渡すと、プロファイル自身の値がそのまま使われます。ただし、`model.base_url` が
別のプロバイダーと組み合わされることはありません。URL のない `custom` は、プロファイルに設定されたカスタムエンドポイントがあれば、それを指します。Hermes が
`current_base_url` を呼び出すことはありません。プロファイルに設定されていないエンドポイントでは、`current_model` だけが一覧に出ます。

```python
ModelFacts.providers(*, current_provider: str = '', current_model: str = '', current_base_url: str = '') -> tuple[ProviderRow, ...]
```

[`ProviderRow`](/hermes/docs/developer-guide/plugins/sdk/models/#provider-row) も参照してください。

### ModelFacts.models {#model-facts-models}

Hermes が *provider* について一覧に出すモデルです（カタログのモデル。エンドポイントが一覧を返す場合はそのモデル）。

`current_model` と `current_base_url` は、*provider* 上の、メインではない経路を表します。Hermes が
`current_base_url` を呼び出すことはありません。

```python
ModelFacts.models(provider: str, *, current_model: str = '', current_base_url: str = '') -> tuple[str, ...]
```

### ModelFacts.efforts {#model-facts-efforts}

*provider* 上の *model* が受け付ける推論レベルです（空の場合は、対応するレベルがないか、不明です）。

```python
ModelFacts.efforts(provider: str, model: str) -> tuple[str, ...]
```

### ModelFacts.known {#model-facts-known}

*provider* が、Hermes で解決できるプロバイダーまたはカスタムエンドポイントの名前かどうかを示します。

```python
ModelFacts.known(provider: str) -> bool
```

### ModelFacts.normalize_provider {#model-facts-normalize-provider}

*name* に対して Hermes が使うプロバイダー ID です（`claude` は `anthropic` になります）。エイリアスのない名前は小文字になります。

プロファイルが *name* という名前で設定しているカスタムエンドポイントは、その名前のままです。

```python
ModelFacts.normalize_provider(name: str) -> str
```

### ModelFacts.service_tier {#model-facts-service-tier}

*provider* 上の *model* が対応している場合に、*tier* が指す速度の段階（`normal`、`fast`、`ultrafast`）を返します。

その経路が対応していなければ None を返し、段階の名前ではない語には `ValueError` を送出します。
`ultrafast` を利用できないアカウントでは、プロバイダーが拒否することもあります。`base_url` は、独自のエンドポイントを指定する経路で使う、そのエンドポイントです。
この場合、*provider* は空でもかまいません。

```python
ModelFacts.service_tier(provider: str, model: str, tier: str, *, base_url: str | None = None) -> str | None
```

### ModelFacts.route {#model-facts-route}

プロファイルのメインのプロバイダーとモデルです。

```python
ModelFacts.route() -> ModelRoute
```

[`ModelRoute`](/hermes/docs/developer-guide/plugins/sdk/models/#model-route) も参照してください。

### ModelFacts.account_usage {#model-facts-account-usage}

プロファイルのサインイン情報を使って *provider* のアカウントの上限を読み取ります。サインイン情報の更新やローテーションは行いません。

プロバイダーが上限を報告しない場合や、サインイン情報がない場合は None です。

```python
ModelFacts.account_usage(provider: str) -> AccountUsage | None
```

[`AccountUsage`](/hermes/docs/developer-guide/plugins/sdk/models/#account-usage) も参照してください。

## ModelRoute {#model-route}

プロファイルの会話で使うプロバイダーとモデルです。現時点の config.yaml の内容を表します。

`base_url` は、そのプロバイダーとモデルのために Hermes が呼び出すエンドポイントです。認証情報、クエリ、フラグメントは含みません。
Hermes がエンドポイントを確実に特定できない場合は空になります。`auto` の場合、HTTP エンドポイントのないプロバイダーの場合、
サインインやキーによってエンドポイントが変わるプロバイダーの場合です。空のときに、推測したエンドポイントへキーを送らないでください。

`from hermes_sdk.models import ModelRoute`

```python
ModelRoute(provider: str, model: str, base_url: str = '')
```

## OAuthLoginCancelled {#oauth-login-cancelled}

ユーザーが OAuth の同意を断ったとき（`error=access_denied`）の、やり直しのできるキャンセルです。エラーとしては扱いません。

`from hermes_sdk.models import OAuthLoginCancelled`

```python
class OAuthLoginCancelled(AuthError): ...
```

[`AuthError`](/hermes/docs/developer-guide/plugins/sdk/models/#auth-error) も参照してください。

## OAuthPKCEConfig {#oauth-pkceconfig}

1つのプロバイダーについての、パブリッククライアント用 OAuth メタデータです。クライアントシークレットはなく、PKCE が証明の役目を果たします。

`from hermes_sdk.models import OAuthPKCEConfig`

```python
OAuthPKCEConfig(
    client_id: str,
    authorize_url: str,
    token_url: str,
    scopes: tuple[str, ...] = (),
    redirect_port: int = 0,
    redirect_path: str = '/callback',
    audience: Optional[str] = None,
    extra_authorize_params: Mapping[str, str] = dict(),
    extra_token_params: Mapping[str, str] = dict(),
    allowed_hosts: tuple[str, ...] = (),
    timeout_seconds: float = DEFAULT_OAUTH_TIMEOUT_SECONDS,
    label: str = '',
    token_request: Optional[Callable[[dict[str, str]], Mapping[str, Any]]] = None,
    scope_separator: str = ' ',
    redirect_host: str = '127.0.0.1',
    oidc_nonce: bool = False,
    allow_manual_callback_paste: bool = True,
    subject_extra_keys: tuple[str, ...] = ('sub',),
    redirect_tls: bool = False,
)
```

[`DEFAULT_OAUTH_TIMEOUT_SECONDS`](/hermes/docs/developer-guide/plugins/sdk/models/#default-oauth-timeout-seconds) も参照してください。

## ProcessClient {#process-client}

`ExternalProcess` のファクトリーが返すクライアントです。

`from hermes_sdk.models import ProcessClient`

```python
class ProcessClient(Protocol): ...
```

### ProcessClient.chat {#process-client-chat}

`completions` を持つオブジェクトです。

```python
ProcessClient.chat: Chat
```

### ProcessClient.close {#process-client-close}

クライアントのプロセスと接続を解放します。

```python
ProcessClient.close() -> None
```

## ProviderRow {#provider-row}

プロファイルが今使えるモデルプロバイダーです。認証情報がそろっている Hermes 自身またはプラグインのプロバイダーか、
カスタムエンドポイント（`custom` が True で、`base_url` には認証情報、クエリ、フラグメントを含まない値が入ります）を表します。

`sign_in` は、API キーではなくアカウントへのサインイン（OAuth）で利用するプロバイダーの場合に True です。
`anthropic` はどちらにも対応しており、False になります。`model_count` は、Hermes がそのプロバイダーについて一覧に出すモデルの数です。

`from hermes_sdk.models import ProviderRow`

```python
ProviderRow(
    id: str,
    label: str,
    custom: bool = False,
    base_url: str = '',
    sign_in: bool = False,
    model_count: int = 0,
)
```

## ReasoningEffort {#reasoning-effort}

Hermes が設定と経路で受け付けるすべての推論レベルを、弱い順に並べたものです。`ModelFacts.efforts` は
モデルが受け付けるレベルを一覧にし、`clamp_effort` はレベルをエンドポイントが受け付けるものに対応付けます。

`from hermes_sdk.models import ReasoningEffort`

```python
ReasoningEffort = Literal['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max', 'ultra', 'persistent']
```

## RequestContext {#request-context}

`ModelProvider.request_options` フックがフィールドを追加する対象のリクエストです。

`effort` は要求された推論レベルで、設定されたとおりの値です（推論がオフなら `none`、未設定なら None）。
`auxiliary` は、会話そのものではなく補助的なタスク（タイトルや圧縮の要約）であることを示します。
`delegated_child` はサブエージェントのターンで、親のプロンプトキャッシュを共有します。

`from hermes_sdk.models import RequestContext`

```python
RequestContext(
    model: str,
    effort: str | None = None,
    auxiliary: bool = False,
    delegated_child: bool = False,
)
```

## UnscopedSecretError {#unscoped-secret-error}

マルチプレックスモードで、スコープが設定されていない状態のままシークレットが読み取られたことを示します。

`from hermes_sdk.models import UnscopedSecretError`

```python
UnscopedSecretError(secret_name: str = '', developer_detail: str = '')
```

## UsageCost {#usage-cost}

1回のモデル呼び出しの価格です。Hermes 自身が計算したものか、`ModelProvider.usage_cost` フックが返したものです。

価格が不明なら `amount_usd` は None です。`included` は、呼び出しごとの請求がないサブスクリプションの経路を表します。
`label` は Hermes が表示するテキストです（`~$0.0046`、`included`、`n/a`）。`notes` は、
その金額が何では「ない」かを示します（`not subscription invoice`）。Hermes がトークンの種類ごとに価格を計算した場合、
`breakdown` の合計は `amount_usd` と一致します。合計しか分からない場合や、価格が分からない場合、
この内訳はありません。

`from hermes_sdk.models import UsageCost`

```python
class UsageCost(TypedDict):
    amount_usd: float | None
    status: Literal['actual', 'estimated', 'included', 'unknown']
    label: str
    notes: NotRequired[tuple[str, ...]]
    breakdown: NotRequired[CostBreakdown]
```

[`CostBreakdown`](/hermes/docs/developer-guide/plugins/sdk/models/#cost-breakdown) も参照してください。

## UsageWindow {#usage-window}

プロバイダーのアカウントにある上限の1つです。`scope` が `model` のものは1つのモデルファミリーだけを制限し、アカウント全体は制限しません。

`from hermes_sdk.models import UsageWindow`

```python
UsageWindow(
    label: str,
    used_percent: float | None = None,
    reset_at: float | None = None,
    detail: str = '',
    scope: Literal['account', 'model'] = 'account',
)
```

## clamp_effort {#clamp_effort}

要求された推論レベルを、通信方式が対応しているレベルに収めます。

`from hermes_sdk.models import clamp_effort`

```python
clamp_effort(effort: Optional[str], supported: Optional[Sequence[str]], overrides: Optional[dict[str, str]] = None) -> Optional[str]
```

## default_httpx_verify {#default_httpx_verify}

`from hermes_sdk.models import default_httpx_verify`

```python
default_httpx_verify = _default_verify
```

## format_cost_label {#format_cost_label}

費用の表示用ラベルです。ゼロなら "$0.00"、1セント未満なら "~$0.0046"（小数点以下4桁。丸めると 0.0000 になる場合は、ラベルがゼロに見えないように "~$&lt;0.0001"）、それ以外は "~$1.23" の形になります。応答ごとのラベルと、インサイトの費用区分で共通して使われます。

`from hermes_sdk.models import format_cost_label`

```python
format_cost_label(amount: Decimal) -> str
```

## is_sibling_cache_scope {#is_sibling_cache_scope}

*scope* が、同じ親を持つ子どうしで共有するスコープ（`sibling_cache_scope`）であれば True です。

`from hermes_sdk.models import is_sibling_cache_scope`

```python
is_sibling_cache_scope(scope: Any) -> bool
```

## login {#login}

ブラウザで Authorization-Code + PKCE のフローを実行し、新しい許可に対応するプールのフィールドを返します。

`from hermes_sdk.models import login`

```python
login(provider: str, cfg: OAuthPKCEConfig, *, open_browser: bool = True, manual_callback_reader: Optional[Callable[[], Optional[str]]] = None, force_consent: bool = False) -> dict[str, Any]
```

[`OAuthPKCEConfig`](/hermes/docs/developer-guide/plugins/sdk/models/#oauth-pkceconfig) も参照してください。

## make_user_dir {#make_user_dir}

引数もデフォルト値も `Path.mkdir` と同じです。Windows で管理者権限に昇格した状態で作成しても、同じユーザーが昇格なしで使えるディレクトリになります。

`from hermes_sdk.models import make_user_dir`

```python
make_user_dir(path: str | Path, mode: int = 511, *, parents: bool = False, exist_ok: bool = False, elevated: bool | None = None) -> Path
```

## normalize_type_array {#normalize_type_array}

`from hermes_sdk.models import normalize_type_array`

```python
normalize_type_array = _normalize_type_array
```

## parse_exact_service_tier {#parse_exact_service_tier}

クライアントが明示的に選んだ値のための、厳格な `parse_service_tier` です。`""` は通常の段階に固定します。知らない語は、黙って通常の段階として扱わずに `ValueError` を送出します。

`from hermes_sdk.models import parse_exact_service_tier`

```python
parse_exact_service_tier(raw: Any) -> str
```

## parse_reasoning_effort {#parse_reasoning_effort}

推論レベルを解析して、設定用の辞書にします。

`from hermes_sdk.models import parse_reasoning_effort`

```python
parse_reasoning_effort(effort) -> dict | None
```

## parse_retry_after_seconds {#parse_retry_after_seconds}

`Retry-After` の値（数値または HTTP 日付）か、ヘッダーのマッピング（大文字と小文字の両方の表記を試します）を解析して秒数にします。0.0 を下回ることはありません。値がない場合や解析できない場合は None を返します。マッピングに `retry-after-ms` があれば、`Retry-After` より優先します。これは OpenAI SDK の動作に合わせたもので、Hermes はこの SDK 自体の再試行を無効にしています（このヘッダーは Azure が送信します）。1秒未満の値は、`Retry-After` で要求できる最小値である1秒として扱います。そのため、20ミリ秒という指示によって再試行の回数を一気に使い切ることはありません。

`from hermes_sdk.models import parse_retry_after_seconds`

```python
parse_retry_after_seconds(value_or_headers: Any) -> Optional[float]
```

## provider_http_client {#provider_http_client}

プロバイダーのエンドポイント用の新しい HTTP クライアントです。プロキシと TLS の設定は、Hermes 自身の呼び出しと同じものを使います。

*base_url* に設定されたカスタムプロバイダーの `ssl_ca_cert` と `ssl_verify` を適用します。ストリーミングの返信に備えて、
読み取りのタイムアウトはありません。必要なリクエストには `timeout=` を渡してください。使い終わったら閉じてください。

`from hermes_sdk.models import provider_http_client`

```python
provider_http_client(base_url: str) -> httpx.Client
```

## read_streaming_error_body {#read_streaming_error_body}

成功以外のステータスで返ってきたストリーミングの本文を、バイト数の上限と厳格な期限を設けて読み取ります。

`from hermes_sdk.models import read_streaming_error_body`

```python
read_streaming_error_body(response: httpx.Response, *, max_bytes: int = DEFAULT_ERROR_BODY_MAX_BYTES, timeout_s: float = DEFAULT_ERROR_BODY_TIMEOUT_S) -> str
```

## start_pkce_session {#start_pkce_session}

ループバックのコールバックサーバーを待ち受け状態にし、アプリ内やデスクトップのフローで使う PKCE の認可 URL を組み立てます。

`from hermes_sdk.models import start_pkce_session`

```python
start_pkce_session(provider: str, cfg: OAuthPKCEConfig, *, force_consent: bool = False) -> PKCELoopbackSession
```

[`OAuthPKCEConfig`](/hermes/docs/developer-guide/plugins/sdk/models/#oauth-pkceconfig) も参照してください。

## strip_nullable_unions {#strip_nullable_unions}

null を許容する `anyOf`/`oneOf` のユニオン（MCP/Pydantic の省略可能なフィールド）を、null ではない唯一の分岐にまとめます。Anthropic は null の分岐を拒否し、省略できるかどうかは親の `required` ですでに表されているためです。まとめるのは、null の分岐が取り除かれ、かつ null ではない分岐がちょうど1つ残る場合だけです。`keep_nullable_hint` は、実行時に `"null"` → `None` の変換ができるように `nullable: true` を設定します。

`from hermes_sdk.models import strip_nullable_unions`

```python
strip_nullable_unions(schema: Any, *, keep_nullable_hint: bool = True) -> Any
```
