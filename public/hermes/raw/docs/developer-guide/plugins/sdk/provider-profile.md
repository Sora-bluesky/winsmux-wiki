---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "モデルプロバイダーのプロファイル"
description: "Python プラグイン SDK のモデルプロバイダーのプロファイルです。"
upstream_path: developer-guide/plugins/sdk/provider-profile.md
upstream_blob: 47d676bfda23822bed0326cb7e07bfdd0fa1452b
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/provider-profile
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## ProviderProfile {#provider-profile}

プロバイダーのプロファイルの基底クラスです。サブクラスを作るか、値を上書きしてインスタンス化します。

`from hermes_sdk.providers import ProviderProfile`

```python
ProviderProfile(
    name: str,
    api_mode: str = 'chat_completions',
    aliases: tuple = (),
    display_name: str = '',
    description: str = '',
    signup_url: str = '',
    hidden: bool = False,
    env_vars: tuple = (),
    base_url: str = '',
    models_url: str = '',
    auth_type: str = 'api_key',
    supports_health_check: bool = True,
    supports_model_listing: bool = True,
    auth_handler: Callable[[str, Any], Any] | None = None,
    refresh_credential: Callable[[Any], Any] | None = None,
    classify_api_error: Callable[..., Any] | None = None,
    supports_vision: bool = False,
    supports_vision_tool_messages: bool = True,
    supports_prompt_cache_key: bool = False,
    native_reasoning_details_type: str | None = None,
    process_command: str = '',
    process_args: tuple = (),
    process_command_env_vars: tuple = (),
    process_args_env_var: str = '',
    fallback_models: tuple = (),
    model_aliases: dict = dict(),
    hostname: str = '',
    default_headers: dict[str, str] = dict(),
    fixed_temperature: Any = None,
    default_max_tokens: int | None = None,
    unsupported_response_formats: tuple = (),
    default_aux_model: str = '',
    model_capabilities: dict[str, dict[str, Any]] = dict(),
    *,
    supports_streaming: bool | None = None,
    recheck_signed_out: Callable[[Any], Any] | None = None,
    prompt_cache_max_ttl: str | None = None,
    prompt_cache_markers_from_catalog: bool = False,
    prompt_cache_spec: str | None = None,
    process_runs_own_tools: bool = True,
    login_args: tuple = (),
    use_builtin_acp: bool = False,
    acp_options: AcpOptions | None = None,
    acp_keep_env: tuple[str, ...] = (),
    login_dir_env_var: str = '',
    serves_cli_logins: tuple = (),
    forwards_max_tokens: bool = False,
    account_card: dict[str, Any] = dict(),
    account_status: Callable[[], Any] | None = None,
    start_device_login: Callable[[], Any] | None = None,
    poll_device_login: Callable[[Any], Any] | None = None,
    save_device_login: Callable[[Any], None] | None = None,
    start_pkce_login: Callable[[], PKCEStartResult | PKCESession] | None = None,
    disconnect_account: Callable[..., Any] | None = None,
    proactive_refresh_margin_seconds: int | None = None,
    secret_env_vars: tuple[str, ...] = (),
    single_use_refresh_token: bool = False,
    model_setup_flow: Callable[[Any, str, Any], Any] | None = None,
    setup_reasoning_efforts: Callable[[str], Any] | None = None,
    request_timeout_seconds: float | None = None,
    stale_timeout_seconds: float | None = None,
    hostnames: tuple = (),
    metadata_hostnames: tuple = (),
    models_dev_id: str = '',
    ambient_credentials: bool = False,
    responses_replay_item_ids: bool = True,
    responses_prompt_cache_key: bool = True,
    responses_issuer_kind: str = '',
    responses_trusts_completed_status: bool = True,
    responses_native_compaction: bool = True,
    responses_profile_reasoning: bool = False,
    message_carrier_opaque: str = '',
    message_carrier_text: str = '',
    replays_tool_call_signatures: bool = False,
    picker_catalog: Callable[[bool], Any] | None = None,
    static_models: tuple = (),
    catalog_credential_files: tuple = (),
    relay_aware_catalog: bool = False,
    picker_after: str = '',
    picker_group: tuple = (),
    catalog_aliases: bool = False,
    aggregator: bool = False,
    provider_overlay: dict = dict(),
    overlay_aliases: tuple = (),
    registry_auth_type: str = '',
    base_url_env_var: str = '',
    registry_after: str = '',
    strict_client: bool = False,
)
```

[`AcpOptions`](/hermes/docs/developer-guide/plugins/sdk/models/#acp-options) も参照してください。

### ProviderProfile.supports_callable_usage_key {#provider-profile-supports-callable-usage-key}

`fetch_account_usage` が、呼び出し可能オブジェクトの API キーを受け付けるかどうかを示します。

```python
ProviderProfile.supports_callable_usage_key: bool = False
```

### ProviderProfile.fetch_account_usage {#provider-profile-fetch-account-usage}

取得できる場合に、このプロバイダーのアカウント使用量のスナップショットを返します。

```python
ProviderProfile.fetch_account_usage(*, base_url: str | None = None, api_key: str | None = None) -> AccountUsageSnapshot | AccountUsage | None
```

[`AccountUsage`](/hermes/docs/developer-guide/plugins/sdk/models/#account-usage) も参照してください。

### ProviderProfile.account_usage_policy {#provider-profile-account-usage-policy}

各画面が、このプロバイダーのアカウント使用量をどう取得して表示するかを示します（`AccountUsagePolicy` を参照してください）。

```python
ProviderProfile.account_usage_policy() -> Mapping[str, Any] | None
```

### ProviderProfile.resolve_aux_model {#provider-profile-resolve-aux-model}

補助タスクに使う安価なモデルの、現在有効な ID を返します。なければ "" を返します。

```python
ProviderProfile.resolve_aux_model(*, vision: bool = False) -> str
```

### ProviderProfile.get_hostname {#provider-profile-get-hostname}

URL をもとに判別するための、プロバイダーのベースのホスト名を返します。

```python
ProviderProfile.get_hostname() -> str
```

### ProviderProfile.prepare_messages {#provider-profile-prepare-messages}

プロバイダー固有の、メッセージの前処理です。

```python
ProviderProfile.prepare_messages(messages: list[dict[str, Any]]) -> list[dict[str, Any]]
```

### ProviderProfile.build_extra_body {#provider-profile-build-extra-body}

プロバイダー固有の extra_body のフィールドです。

```python
ProviderProfile.build_extra_body(*, session_id: str | None = None, **context: Any) -> dict[str, Any]
```

### ProviderProfile.default_reasoning_config {#provider-profile-default-reasoning-config}

`agent.reasoning_effort` が未設定のときに、メインループが送る推論の設定です。

```python
ProviderProfile.default_reasoning_config(model: str | None = None) -> dict | None
```

### ProviderProfile.build_api_kwargs_extras {#provider-profile-build-api-kwargs-extras}

プロバイダー固有のキーワード引数を、extra_body と最上位の api_kwargs に分けたものです。

```python
ProviderProfile.build_api_kwargs_extras(*, reasoning_config: dict | None = None, **context: Any) -> tuple[dict[str, Any], dict[str, Any]]
```

### ProviderProfile.build_client_kwargs_extras {#provider-profile-build-client-kwargs-extras}

プロバイダー固有の、OpenAI クライアントのキーワード引数です。

```python
ProviderProfile.build_client_kwargs_extras(**context: Any) -> dict[str, Any]
```

### ProviderProfile.default_vision_model {#provider-profile-default-vision-model}

このプロバイダーのデフォルトの画像認識モデルの ID を返します。なければ None を返します。

```python
ProviderProfile.default_vision_model() -> str | None
```

### ProviderProfile.get_model_context_length {#provider-profile-get-model-context-length}

プロバイダーごとに定まるコンテキストの上限です。ユーザーが明示的に上書きした値が優先されます。

```python
ProviderProfile.get_model_context_length(model: str) -> int | None
```

### ProviderProfile.get_usage_cost {#provider-profile-get-usage-cost}

正規化された使用量から求める、省略可能な `hermes_sdk.models.UsageCost` または `CostResult` です。見積もりと請求額を区別してください。

```python
ProviderProfile.get_usage_cost(model: str, usage: Any) -> Any | None
```

### ProviderProfile.get_max_tokens {#provider-profile-get-max-tokens}

*model* のデフォルトの max_tokens の上限を返します。

```python
ProviderProfile.get_max_tokens(model: str | None) -> int | None
```

### ProviderProfile.supported_reasoning_efforts {#provider-profile-supported-reasoning-efforts}

このプロバイダーの *model* について宣言された、推論レベルの語彙です。

```python
ProviderProfile.supported_reasoning_efforts(model: str | None) -> tuple[str, ...] | None
```

### ProviderProfile.api_mode_for_model {#provider-profile-api-mode-for-model}

このプロバイダーが *model* を提供する通信方式（`api_mode`）です。None なら、静的な `api_mode` をそのまま使います。

```python
ProviderProfile.api_mode_for_model(model: str, *, api_key: str | None = None) -> str | None
```

### ProviderProfile.client_headers {#provider-profile-client-headers}

*base_url* 向けに作る OpenAI クライアントのデフォルトのヘッダーです。このプロファイルにそのエンドポイント固有のヘッダーがなければ None です（その場合、コアは静的な `default_headers` を使います）。`has_images` は、ネイティブの画像パートを運ぶ、リクエスト単位のクライアントのヘッダーを求めます。コアは結果にユーザーの `model.default_headers` を上書きで統合し、スナップショットの再構築時には欠けているキーを補います。

```python
ProviderProfile.client_headers(*, base_url: str, api_key: str = '', has_images: bool = False) -> dict[str, str] | None
```

### ProviderProfile.request_headers {#provider-profile-request-headers}

*base_url* に対するリクエストごとのヘッダー（`extra_headers`）です。`user_initiated` が True になるのは、ユーザーのターンで最初に行う API 呼び出しの、1回目の試行だけです（帰属の判別用）。純粋関数にしてください。コアは引数の組ごとに答えをメモ化します。

```python
ProviderProfile.request_headers(*, base_url: str, model: str = '', user_initiated: bool = False) -> dict[str, str]
```

### ProviderProfile.max_tokens_param {#provider-profile-max-tokens-param}

*base_url* へのリクエストに使う `"max_completion_tokens"` または `"max_tokens"` です。None なら、コアの経験則（OpenAI 直接または Azure のホストか、新しい OpenAI のモデルファミリーか）に従います。純粋関数にしてください。引数ごとにメモ化されます。

```python
ProviderProfile.max_tokens_param(*, base_url: str, model: str = '') -> str | None
```

### ProviderProfile.listed {#provider-profile-listed}

プロバイダーを探す画面に、このプロバイダーを出してよいかどうかを示します。

```python
ProviderProfile.listed() -> bool
```

### ProviderProfile.create_client {#provider-profile-create-client}

プロバイダー固有のクライアントを返します。標準のクライアントを使う場合は `None` を返します。

```python
ProviderProfile.create_client(**client_kwargs: Any) -> Any | None
```

### ProviderProfile.setup_status {#provider-profile-setup-status}

外部プロセスのプロバイダー用です。セットアップがログインの有無で進行を判断できるように、CLI 自身から得た `{available, logged_in, plan, detail, login_command}` を返します。`None` は、実行ファイルがあること以外に報告する内容がないことを表します。

```python
ProviderProfile.setup_status(**kwargs: Any) -> dict[str, Any] | None
```

### ProviderProfile.discover_models {#provider-profile-discover-models}

外部プロセスのプロバイダー用です。推論リクエストを一切送らずに、アカウントで現在選べるモデルを `[{id, label, note}]` の形で返します。`None` の場合は `fallback_models` を使います。

```python
ProviderProfile.discover_models(**kwargs: Any) -> list[dict[str, Any]] | None
```

### ProviderProfile.fetch_models {#provider-profile-fetch-models}

プロバイダーのモデル用エンドポイントから、最新のモデル一覧を取得します。

```python
ProviderProfile.fetch_models(*, api_key: str | None = None, base_url: str | None = None, timeout: float = 8.0) -> list[str] | None
```

### ProviderProfile.live_context_length {#provider-profile-live-context-length}

認証情報を使って取得する、プロバイダーの最新のカタログから得たコンテキストウィンドウです。永続キャッシュの次に参照されます。

```python
ProviderProfile.live_context_length(model: str, *, api_key: str = '', base_url: str = '') -> int | None
```

### ProviderProfile.normalize_model_id {#provider-profile-normalize-model-id}

*model* に対応する、プロバイダー本来の ID です（エイリアス表やカタログによる補正）。None なら、コアの汎用の正規化を使います。

```python
ProviderProfile.normalize_model_id(model: str, *, api_key: str = '') -> str | None
```

### ProviderProfile.resolve_api_key_secret {#provider-profile-resolve-api-key-secret}

プロバイダー側で行う `(runtime_api_key, source)` の解決です。None なら、環境変数とプールを順に調べる汎用の手順を使います。

```python
ProviderProfile.resolve_api_key_secret() -> tuple[str, str] | None
```

### ProviderProfile.runtime_base_url {#provider-profile-runtime-base-url}

認証情報から導き出すエンドポイントです。None なら、同梱の処理、汎用の処理の順に任せます。

```python
ProviderProfile.runtime_base_url(*, api_key: str, default: str, env_url: str) -> str | None
```

### ProviderProfile.prepare_pool_entry {#provider-profile-prepare-pool-entry}

選ばれたプールの行のシークレットを、実行時のキーに変換します（`entry` を更新することもあります）。デフォルトではそのまま使います。

```python
ProviderProfile.prepare_pool_entry(entry: Any, api_key: str) -> str
```

### ProviderProfile.seed_pool_credentials {#provider-profile-seed-pool-credentials}

このプロバイダーが自分で投入するプールの行 `{source, access_token, base_url, label}` です。`suppressed_sources` にある取得元（`hermes auth remove`）は飛ばしてください。単純なデータなので、`plugins.isolation: host` の境界を越えて渡せます。このメソッドを上書きすると、環境変数からの汎用の投入が置き換わります（汎用のループでは、交換済みのトークンが環境変数の生の値で上書きされてしまうためです）。そのため、上書きした側で投入するものがなければ `[]` を返します。環境変数からの汎用の投入が残るのは、基底の実装だけです。

```python
ProviderProfile.seed_pool_credentials(*, suppressed_sources: frozenset[str], explicitly_configured: bool) -> list[dict] | None
```

### ProviderProfile.remove_credential_source {#provider-profile-remove-credential-source}

*source* に対する `hermes auth remove` の処理です。`(sources_to_suppress, hints)` を返します。None なら汎用の削除を行います。

```python
ProviderProfile.remove_credential_source(source: str) -> tuple[tuple[str, ...], tuple[str, ...]] | None
```

### ProviderProfile.refresh_runtime_credentials {#provider-profile-refresh-runtime-credentials}

`reason`（`unauthorized` | `stale` | `auxiliary_unauthorized`）に応じて、使用中のクライアントの `(api_key, base_url or None)` を発行し直します。None は、これより新しいものがないことを表します。エラー時の経路だけで使われ、I/O を行ってもかまいません。

```python
ProviderProfile.refresh_runtime_credentials(*, reason: str) -> tuple[str, str | None] | None
```

### ProviderProfile.is_stale_credential_error {#provider-profile-is-stale-credential-error}

認証以外のエラーが、実際には認証情報の失効を意味する場合に True になります（純粋関数で、I/O は行いません）。

```python
ProviderProfile.is_stale_credential_error(*, status_code: int | None, message: str) -> bool
```

### ProviderProfile.credential_refresh_notice {#provider-profile-credential-refresh-notice}

`refresh_runtime_credentials(reason=...)` が成功したあとに出すステータス行です。"" なら汎用の文言を使います。

```python
ProviderProfile.credential_refresh_notice(*, reason: str) -> str
```

### ProviderProfile.request_rejection_hint {#provider-profile-request-rejection-hint}

経路の種類を *問わず*、エンドポイントがリクエストを完全に拒否したときに、その理由をユーザーに説明する行です（純粋関数）。デフォルトでは何も返しません。

```python
ProviderProfile.request_rejection_hint(*, status_code: int | None, base_url: str) -> tuple[str, ...]
```

### ProviderProfile.external_auth_evidence {#provider-profile-external-auth-evidence}

外部の CLI がログイン済みであることを、サブプロセスを使わずに示す `(verified, source)` です。None なら、実行ファイルが見つかるかどうかで判断します。

```python
ProviderProfile.external_auth_evidence() -> tuple[bool, str | None] | None
```

### ProviderProfile.missing_credentials_hint {#provider-profile-missing-credentials-hint}

「No usable credentials found」と表示するすべての箇所（実行時の解決、CLI とデスクトップの準備状況）の末尾に加える1文です。たとえば、プロバイダー自身のサインインコマンドを示します。None なら汎用のメッセージだけを表示します。

```python
ProviderProfile.missing_credentials_hint() -> str | None
```

### ProviderProfile.missing_command_hint {#provider-profile-missing-command-hint}

外部プロセスのプロバイダー用です。`process_command` がどこにも見つからないときの次の手順で、たとえば CLI のインストールコマンドを示します（純粋関数で、サブプロセスは使いません）。None なら、汎用の「Install it」の文を使います。

```python
ProviderProfile.missing_command_hint() -> str | None
```

### ProviderProfile.login_env {#provider-profile-login-env}

外部プロセスのプロバイダー用です。「この」プロファイルでログインするために CLI 自身のサインインが必要とする環境変数の指定（たとえば設定ディレクトリ）で、サインインの案内では実行ファイルの前に表示されます。純粋関数で、サブプロセスは使いません。

```python
ProviderProfile.login_env() -> dict[str, str]
```

### ProviderProfile.reasoning_payload {#provider-profile-reasoning-payload}

エンドポイントが *model* について受け付ける `reasoning` オブジェクトを、そのままの形で返します（カタログの範囲に収めた値）。なければ None です。純粋関数にしてください。引数ごとにメモ化されます。

```python
ProviderProfile.reasoning_payload(model: str | None, reasoning_config: dict | None, *, base_url: str) -> dict | None
```

### ProviderProfile.replay_message_carriers {#provider-profile-replay-message-carriers}

再送するアシスタントのメッセージに戻す、記録済みのメッセージキャリア（`message_carrier_*` のキー）です。内容ではなく、どのキーがあるかで判断してください。コアは（モデル、base_url、キーの組）ごとに1回だけ問い合わせ、同じキーの組を持つすべてのメッセージで同じキーを再送します（答えの値が入力値のコピーでない場合は、メッセージごとに問い合わせます）。

```python
ProviderProfile.replay_message_carriers(values: dict[str, Any], *, model: str | None, base_url: str) -> dict[str, Any]
```

### ProviderProfile.replays_function_thought_signature {#provider-profile-replays-function-thought-signature}

再送するツール呼び出しに `function.thought_signature` を残す場合に True になります（それ以外では必ず取り除かれます）。純粋関数にしてください。引数ごとにメモ化されます。

```python
ProviderProfile.replays_function_thought_signature(*, model: str | None, base_url: str) -> bool
```

### ProviderProfile.probe_models {#provider-profile-probe-models}

*base_url* への `/models` の問い合わせに、このプロバイダーが自身のカタログから答える場合の `(model ids or None, probed_url, resolved_base_url)` です。None なら、汎用の HTTP の問い合わせを行います。

```python
ProviderProfile.probe_models(*, base_url: str, api_key: str | None = None, timeout: float = 5.0) -> tuple[list[str] | None, str, str] | None
```

### ProviderProfile.invalidate_catalog_cache {#provider-profile-invalidate-catalog-cache}

プロセス内にあるカタログのメモを破棄します（`/model --refresh`）。デフォルトでは何もしません。

```python
ProviderProfile.invalidate_catalog_cache() -> None
```

### ProviderProfile.implicit_max_output_tokens {#provider-profile-implicit-max-output-tokens}

`max_tokens` が未設定のときに、コンテキストの圧縮が確保しておくデフォルトの出力トークンの枠です。None なら暗黙の確保は行いません。

```python
ProviderProfile.implicit_max_output_tokens(*, model: str | None = None, base_url: str = '') -> int | None
```

### ProviderProfile.validate_setup_api_key {#provider-profile-validate-setup-api-key}

セットアップ時に行う、省略可能な API キーの確認です（たとえば有料プランかどうかの確認）。False なら、プロバイダーの保存を中止します。

```python
ProviderProfile.validate_setup_api_key(api_key: str, *, base_url: str = '') -> bool
```
