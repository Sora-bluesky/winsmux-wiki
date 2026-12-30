---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "モデルプロバイダーのプラグイン"
description: "Hermes Agent 向けにモデルプロバイダー（推論バックエンド）のプラグインを作る方法"
upstream_path: developer-guide/model-provider-plugin.md
upstream_blob: f8675da7260e0939db1a5fd458bbe83cb731120d
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/model-provider-plugin
---

# モデルプロバイダーのプラグインを作る {#building-a-model-provider-plugin}

:::caution 旧来のネイティブ API
Python プラグインでは、`register_provider` は非推奨です。`plugin.provider(...)` か `plugin.model_provider(factory)` を、[`ModelProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#model-provider) か [`ProviderProfile`](/hermes/docs/developer-guide/plugins/sdk/provider-profile/) と組み合わせて使ってください。まずは [Python SDK ガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)をご覧ください。
2027 年 1 月 31 日以降、プラグインカタログの CI は、これをまだ使っている Python プラグインを受け付けません。[今すぐ移行してください](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

モデルプロバイダーのプラグインは、推論バックエンドを宣言します。OpenAI 互換のエンドポイント、Anthropic Messages のサーバー、Codex 形式の Responses API、Bedrock ネイティブの窓口などで、Hermes は `AIAgent` の呼び出しをここへ振り分けます。組み込みのプロバイダー（OpenRouter、Anthropic、GMI、DeepSeek、Nvidia など）は、すべてこの形のプラグインとして同梱されています。第三者も、`$HERMES_HOME/plugins/model-providers/` の下にディレクトリを置くだけで、リポジトリに手を入れずに独自のものを追加できます。

:::tip
モデルプロバイダーのプラグインは、3 種類ある**プロバイダープラグイン**のうちの 1 つです。ほかの 2 つは[メモリプロバイダーのプラグイン](/hermes/docs/developer-guide/memory-provider-plugin/)（セッションをまたぐ知識）と[コンテキストエンジンのプラグイン](/hermes/docs/developer-guide/context-engine-plugin/)（コンテキストの圧縮方式）です。3 つとも「ディレクトリを置いてプロファイルを宣言する。リポジトリは触らない」という同じ形をとります。
:::

## 見つけられる仕組み {#how-discovery-works}

`providers/__init__.py._discover_providers()` は、どこかのコードが最初に `get_provider_profile()` か `list_providers()` を呼んだ時点で遅延実行されます。探す順番は次のとおりです。

1. **同梱のプラグイン** — `<repo>/plugins/model-providers/<name>/` — Hermes に最初から入っているもの
2. **利用者のプラグイン** — `$HERMES_HOME/plugins/model-providers/<name>/` — ディレクトリを置くだけで、動いているプロセスも次のプロバイダー検索のときに拾います（再起動は不要です）
3. **インストール済みのプラグイン** — `$HERMES_HOME/plugins/<name>/`（`hermes plugins install owner/repo` がクローンする場所）— `plugin.yaml` が `kind: model-provider` と宣言しているときだけ読み込まれます。それ以外の種類は、汎用の PluginManager の担当です。`model-providers` は手順 2 のフォルダーなので、`hermes plugins install` は、プラグイン自身の名前が `model-providers`（大文字・小文字を問わない）のものを拒否します。ただし、その名前ですでにインストールされているものを、記録された入手元から入れ直す場合は除きます
4. **従来の単一ファイル** — `<repo>/providers/<name>.py` — ツリー外の editable インストール向けの後方互換です

手順 2 と 3 は**エージェントの HOME ごと**に効きます。複数のエージェントを 1 プロセスで受け持つ場合（ローカルの Desktop がつながる多重化ゲートウェイや、`hermes serve` のバックエンド）、検索した時点で結び付いている `$HERMES_HOME` のプラグインが解決されるので、あるエージェントに入れたプラグインは別のエージェントからは見えません。使いたいエージェントすべてにインストールしてください（`hermes -p <profile> plugins install ...`）。

更新も、動いているプロセスに反映されます。`hermes plugins update`、ダッシュボードや Desktop からの更新、ゲートウェイが定期的に行う自動適用は、どれも最後にプラグインの強制的な再走査を行い、そのエージェントのプロバイダープラグインを調べ直します。ファイル構成が変わったプラグインは、パッケージもサブモジュールもまとめて破棄されてから読み込み直されるので、そのプラグインのプロファイルは新しいバージョンから登録し直されます。変わったかどうかは、`.hermes-catalog.json` に記録された一覧上の固定バージョンで判断し、それが無ければ Python ファイルとマニフェストの更新時刻で判断します。新しいリクエストには新しいバージョンが使われます。すでに作られたクライアントは手元のオブジェクトをそのまま使い続けますが、そのあとに読み込むものはすべて新しいパッケージから来るので、2 つのバージョンが混ざることはありません。

**同じ名前なら、利用者のプラグインが同梱のものを上書きします。** `register_provider()` は後から書いたほうが勝つからです。`$HERMES_HOME/plugins/model-providers/gmi/` というディレクトリを置けば、リポジトリを触らずに組み込みの GMI のプロファイルを置き換えられます。

## ディレクトリ構成 {#directory-structure}

```
plugins/model-providers/my-provider/
├── __init__.py       # Calls register_provider(profile) at module-level
├── plugin.yaml       # kind: model-provider + metadata (optional but recommended)
└── README.md         # Setup instructions (optional)
```

必須なのは `__init__.py` だけです。`plugin.yaml` は `hermes plugins` が中身を調べるときと、汎用の PluginManager がプラグインを適切なローダーへ振り分けるときに使われます。無い場合、汎用のローダーはソースの文面から推測して判断します。

## 型付きのモデル宣言 {#typed-model-declarations}

OpenAI 互換のエンドポイントやコマンドラインのプロバイダーには `ModelProvider` を使います。
この宣言は、`register_provider` と同じ検出と別名の規則で登録されます。
既存の `ProviderProfile` のプラグインを変更する必要はありません。

```python
from providers import ApiEndpoint, ExternalProcess, ModelProvider

ModelProvider(
    name="example-http",
    transport=ApiEndpoint("https://api.example.com/v1", env_vars=("EXAMPLE_API_KEY",)),
).register()

cli = ModelProvider(
    name="example-cli",
    transport=ExternalProcess(command="example", args=("--stdio",), login_args=("login",)),
)
cli.register()
```

エンドポイントのキーとコマンドの上書きは Hermes が解決します。既定のプロセストランスポートは、
`ACPClient` と、その既存のサブプロセス環境の方針を使います。別の通信規約を使う場合は、
`ExternalProcess` に `client=` を渡してください。隔離された検出で使えるのは、組み込みの ACP
トランスポートです。プラグインが用意したクライアントのファクトリーには、同じプロセス内での読み込みが必要です。

既定の ACP クライアントは、CLI 自身のログインを使います。アカウントをプールする場合は、選ばれたログインの
参照を適用する `client=` のファクトリーが必要です。Desktop からサインインできるようにするには、さらに
`login_dir_env_var`、`login_args`、`auth_handler` を宣言します。
このハンドラーの中で `cli.logins()` を呼ぶと、現在のプロファイルのアカウント一覧が開きます。`add()` は、
ログインの参照、ラベル、種類と、任意でディレクトリと優先度を受け取ります。`logins()` と `find()` は、
参照を含まないアカウントのメタデータを返します。`sign_out()` は行をローテーションから外し、
`reinstate()` は再び対象に戻します。プロファイルが変わったら、ハンドルを開き直してください。

## 最小の例 — API キーだけの単純なプロバイダー {#minimal-example--a-simple-api-key-provider}

```python
# plugins/model-providers/acme-inference/__init__.py
from providers import register_provider
from providers.base import ProviderProfile

acme = ProviderProfile(
    name="acme-inference",
    aliases=("acme",),
    display_name="Acme Inference",
    description="Acme — OpenAI-compatible direct API",
    signup_url="https://acme.example.com/keys",
    env_vars=("ACME_API_KEY", "ACME_BASE_URL"),
    base_url="https://api.acme.example.com/v1",
    auth_type="api_key",
    default_aux_model="acme-small-fast",
    fallback_models=(
        "acme-large-v3",
        "acme-medium-v3",
        "acme-small-fast",
    ),
)

register_provider(acme)
```

```yaml
# plugins/model-providers/acme-inference/plugin.yaml
name: acme-inference
kind: model-provider
version: 1.0.0
description: Acme Inference — OpenAI-compatible direct API
author: Your Name
```

これで終わりです。この 2 つのファイルを置くだけで、ほかに何も編集せずに次が**自動でつながります**。

| つながる先 | 場所 | 得られるもの |
|---|---|---|
| 資格情報の解決 | `hermes_cli/auth.py` | プロファイルから `PROVIDER_REGISTRY["acme-inference"]` が埋まります |
| `--provider` の CLI フラグ | `hermes_cli/main.py` | `acme-inference` を受け付けます |
| `/model --provider` とモデル選択画面での切り替え | `hermes_cli/providers.py::resolve_provider_full` | `acme-inference` と別名のすべてがプロファイルに解決されます（切り替え先は `name` なので、`acme` は `acme-inference` として保存されます）。利用者の `providers:` / `custom_providers:` のブロックは引き続き優先されます。`base_url` が空のプロファイル（実行時にエンドポイントを作る場合）も、最後の段で解決されます |
| `hermes model` の選択画面 | `hermes_cli/models.py` | `CANONICAL_PROVIDERS` に現れ、モデル一覧は `{base_url}/models` から取得されます |
| `hermes doctor` | `hermes_cli/doctor.py` | `ACME_API_KEY` の確認と `{base_url}/models` への疎通チェック |
| `hermes setup` | `hermes_cli/config.py` | `ACME_API_KEY` が `OPTIONAL_ENV_VARS` と初期設定ウィザードに現れます |
| URL からの逆引き | `agent/model_metadata.py` | ホスト名 → プロバイダー名の自動判定 |
| 補助モデル | `agent/auxiliary_client.py` | 圧縮や要約に `default_aux_model` を使います |
| 実行時の解決 | `hermes_cli/runtime_provider.py` | 正しい `base_url`、`api_key`、`api_mode` を返します |
| トランスポート | `agent/transports/chat_completions.py` | プロファイル経路が `prepare_messages` / `build_extra_body` / `build_api_kwargs_extras` を通して kwargs を組み立てます |

## ProviderProfile のフィールド {#providerprofile-fields}

完全な定義は `providers/base.py` にあります。よく使うものは次のとおりです。

| フィールド | 型 | 用途 |
|---|---|---|
| `name` | str | 正式な ID です。`config.yaml` の `model.provider` と `--provider` フラグに対応します |
| `aliases` | `tuple[str, ...]` | `get_provider_profile()` が解決する別名です（たとえば `grok` → `xai`） |
| `api_mode` | str | `chat_completions` \| `codex_responses` \| `anthropic_messages` \| `bedrock_converse` |
| `display_name` | str | `hermes model` の選択画面に出る表示名です |
| `description` | str | 選択画面での補足文です |
| `signup_url` | str | 初回設定のときに出ます（「API キーはここで取得」） |
| `hidden` | bool | 公開前の段階向けです。`listed()` が true になるまで、見つけるための画面（プロバイダーの選択画面、セットアップの一覧、ダッシュボードのアカウントのタブ）のどこにも出しません。既定では、利用者が名前を指定してサインインした時点（`hermes auth add <name>` がプールに行を書き込んだ時点）で true になります。名前での解決は一切制限されません |
| `env_vars` | `tuple[str, ...]` | API キーの環境変数を優先順に並べたものです。末尾の `*_BASE_URL` の項目は、利用者によるベース URL の上書きとして扱われます |
| `base_url` | str | 既定の推論エンドポイントです |
| `models_url` | str | モデル一覧の URL を明示します（無ければ `{base_url}/models` に戻ります） |
| `supports_streaming` | `bool \| None` | `None`（既定）は通信方式の既定の動きをそのまま使います。`True` にすると、ストリーミングに対応した `external_process` のクライアントがホスト側のストリーミングを使うようになります。`False` はプロバイダーのストリーミングを止めます。ACP の URL や、セッション単位でストリーミングを止める設定のほうが、引き続き優先されます。有効にするのは、選んだ API モードのストリーミングの約束事（取り消しと後始末を含む）をクライアントが実装している場合だけにしてください。 |
| `auth_type` | str | `api_key` \| `oauth_device_code` \| `oauth_external` \| `aws_sdk` \| `external_process` \| プラグインが定義した任意の値（その場合、ログインはプロバイダー自身が持ちます） |
| `auth_handler` | `Callable \| None` | プロバイダー自身が持つ `hermes auth add/status/logout/refresh <name>` の処理です。[プロバイダー自身が持つ認証](#provider-owned-auth-auth_handler-refresh_credential)を参照してください |
| `refresh_credential` | `Callable \| None` | プール内の OAuth の行を、プロバイダー自身が更新する処理です。同じ節を参照してください |
| `classify_api_error` | `Callable \| None` | そのプロバイダーに限ったエラー分類の上書きです。[復帰とエラーの分類](#recovery-and-error-classification)を参照してください |
| `fallback_models` | `tuple[str, ...]` | 一覧の取得に失敗したときに出す、選りすぐりの候補です。`/model` の選択画面だけでなく、初回の `hermes setup` / `hermes model` の API キー入力の流れでも使われます（どちらも同じやり方で一覧を解決します。`fetch_models()` の結果に、選りすぐりを先頭にして `fallback_models` を混ぜます。取得が `None` を返すか例外を投げた場合は `fallback_models` だけになります） |
| `supports_vision` | bool | そのプロバイダーの API が、**ツールの結果**メッセージの中に画像を含められることを宣言します（プロバイダー全体としての通信上の能力です）。モデルごとの、利用者が送る画像の扱いは、このフラグではなく `model_capabilities` や models.dev から決まります |
| `model_capabilities` | `dict[str, dict[str, Any]]` | `model_overrides` のスキーマで書く、モデルごとの能力の宣言です。[モデルの能力を宣言する](#declaring-model-capabilities)を参照してください |
| `default_headers` | `dict[str, str]` | すべてのリクエストに付きます（たとえば IDE のサブスクリプション型の API が求める `Editor-Version` ヘッダー）。既定の `fetch_models()` による一覧取得のリクエストにも付きます。読み込みの時点で計算すると重い値（リリース番号を含む User-Agent など）は、`providers.base.LazyHeaders({"User-Agent": lambda: hermes_user_agent("MyAgent")})` を使えば後回しにできます。これは、呼び出し可能な値が最初に読まれたときに実行される `dict` です（`hermes_user_agent` は `hermes_cli.version_info` にあります） |
| `fixed_temperature` | Any | `None` なら呼び出し側の値を使います。`OMIT_TEMPERATURE` という番兵を入れると temperature をまったく送りません（Kimi） |
| `default_max_tokens` | `int \| None` | プロバイダー単位の max_tokens の上限です（Nvidia は 16384） |
| `unsupported_response_formats` | `tuple` | API がはっきり拒否する `response_format` の種類です。補助的なリクエストは、確実に 400 を食らう代わりにこれらを省きます（DeepSeek は `("json_schema",)`） |
| `default_aux_model` | str | 補助的な作業（圧縮、画像認識、要約）に使う安いモデルです |

## モデルの能力を宣言する {#declaring-model-capabilities}

Hermes は、モデルごとの能力（`supports_reasoning`、`supports_vision`、
`supports_tools`、`context_window`）を models.dev の一覧から解決しますが、
そこにはツリー外のプロバイダーのモデルは載っていません。プロファイルに一度だけ
宣言してください。

```python
register_provider(ProviderProfile(
    name="acme",
    auth_type="api_key",
    env_vars=("ACME_API_KEY",),
    base_url="https://api.acme.example/v1",
    fallback_models=("acme-large-high", "acme-small"),
    model_capabilities={
        "acme-large-high": {
            "supports_reasoning": False,   # reasoning tier is fixed by the model id
            "supports_vision": True,
            "supports_tools": True,
            "context_window": 64000,
            "model_family": "acme",
        },
    },
))
```

キーはモデル ID そのものです。値は `config.yaml` の `model_overrides` と同じ
スキーマ（3 つの能力の真偽値、正の `context_window`、任意の `model_family`）を
使います。省いたフィールドは `False` ではなく「不明」のままになるので、一部だけ
書いた項目は、一覧のメタデータを消さずに上書きします。

1 回宣言すれば、`agent.models_dev` を通して一覧を読むすべての利用先に届きます。
`/model` の選択画面の `reasoning` バッジ、画像の振り分け（プロファイル全体の
`supports_vision` が未設定でも、`supports_vision: True` のモデルなら
`decide_image_input_mode` は `native` になります）、コンテキスト長の参照、
ダッシュボードの `/api/model/info` です。優先順位は、利用者が明示した
`model_overrides.<provider>.<model>` → プラグインの宣言 → 一覧 → 穴埋め用の
`_default` です。プラグインが宣言していないモデルは、これまでどおり一覧と推測の
経路をたどります。

対象外のものもあります。選択画面の `fast` バッジ（`hermes_cli/models.py::model_supports_fast_mode`
にあるモデル名からの推測）、推論の強度を表す語彙（`agent/reasoning_effort.py`）、
トランスポートのリクエストのフィールドです。宣言しても選択画面にモデルが増えるわけでは
ありません。そのためには `fallback_models` か `fetch_models` を使ってください。
この登録内容はプロセスごとに一度だけ読まれるので、書き換えたら Hermes を再起動してください。

## 上書きできるフック {#overridable-hooks}

一筋縄ではいかない癖に対応するには、`ProviderProfile` を継承してください。

```python
from typing import Any
from providers.base import ProviderProfile

class AcmeProfile(ProviderProfile):
    def prepare_messages(self, messages: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Provider-specific message preprocessing. Runs after codex
        sanitization, before developer-role swap. Default: pass-through."""
        # Example: Qwen normalizes plain-text content to a list-of-parts
        # array and injects cache_control; Kimi rewrites tool-call JSON
        return messages

    def build_extra_body(self, *, session_id=None, **context) -> dict:
        """Provider-specific extra_body fields merged into the API call.
        Context includes: session_id, provider_preferences, model, base_url,
        reasoning_config. Default: empty dict."""
        # Example: OpenRouter's provider-preferences block,
        # Gemini's thinking_config translation.
        return {}

    def build_api_kwargs_extras(self, *, reasoning_config=None, **context):
        """Returns (extra_body_additions, top_level_kwargs). Needed when some
        fields go top-level (Kimi's reasoning_effort, OpenRouter's verbosity for
        adaptive Anthropic models) and some go in extra_body (OpenRouter's
        reasoning dict). Default: ({}, {})."""
        return {}, {}

    def fetch_models(self, *, api_key=None, base_url=None, timeout=8.0) -> list[str] | None:
        """Live catalog fetch. Default hits {models_url or base_url}/models with
        Bearer auth. Override for: custom auth (Anthropic), no REST endpoint
        (Bedrock → None), or public/unauthenticated catalogs (OpenRouter)."""
        return super().fetch_models(api_key=api_key, base_url=base_url, timeout=timeout)

    def fetch_account_usage(self, *, api_key=None, base_url=None):
        """Return AccountUsageSnapshot for /usage, or None when unavailable.

        The hook runs only when the provider has no built-in usage fetcher.
        It may raise: core catches failures and keeps /usage empty for that turn.
        """
        return None

    def runtime_base_url(self, *, api_key, default, env_url):
        """Return a credential-derived endpoint, or None to defer to the bundled
        profile, then to env/default routing if the bundled profile also defers.

        default is the registry endpoint; env_url is the base-URL override, or
        an empty string. Credential-pool env
        seeding and turn-boundary refresh use this hook for selected bundled
        providers, not for every profile. Re-registering a bundled provider
        without overriding the hook retains its bundled routing.
        """
        return None

    def create_client(self, **client_kwargs):
        """Supply your own client object instead of the shared openai.OpenAI.
        Default returns None (= use the standard client). Override when the
        wire protocol is not OpenAI-over-HTTP — e.g. an ACP subprocess shim.
        client_kwargs is what the core would have passed to openai.OpenAI
        (api_key, base_url, command, args, timeouts, headers…); accept **kwargs
        and pick what you need. A raise is logged and falls back to the
        standard client."""
        return None
```

## ProviderProfile のフィールドとフック {#providerprofile-fields-and-hooks}

`providers/base.py` が宣言するすべてのフィールドとフックを、宣言順に並べます。名前が `()` で終わるものはサブクラスで上書きするメソッドで、
残りは dataclass のフィールドです（`picker_catalog` やデバイスログイン用のものなど、いくつかは呼び出し可能なオブジェクトを受け取ります）。
エンドポイントごとに働くフック（`client_headers`、`request_headers`、`max_tokens_param`）はリクエストの `base_url` を受け取り、
自分のものでないエンドポイントには `None` / `{}` を返します。`responses_*` と `message_carrier_*` のフィールド、および推論の再生にかかわるフックは、
プロファイルが `hostnames` に挙げたホストでだけ効きます。頻繁に呼ばれる経路のフックは、意味の欄に別の記載がないかぎり、
副作用がなく軽い（I/O をしない）ものにしてください。

| 名前 | 意味 | 既定値 |
|---|---|---|
| `name` | 正式なプロバイダー ID です（`model.provider`、`--provider`） | 必須 |
| `api_mode` | 固定の通信方式です。`api_mode_for_model()` を使うとモデルごとに変えられます | `"chat_completions"` |
| `aliases` | `get_provider_profile()` が解決する別名です | `()` |
| `display_name` | 選択画面に出る表示名です | `""` |
| `description` | 選択画面での補足文です | `""` |
| `signup_url` | 初期設定のときに出ます | `""` |
| `hidden` | 公開前の段階向けです。`listed()` が true になるまで、見つけるための画面に出しません。名前での解決はそのまま使えます | `False` |
| `env_vars` | API キーの環境変数を優先順に並べたものです。末尾の `*_BASE_URL` の項目はベース URL の上書きになります | `()` |
| `base_url` | 既定の推論エンドポイントです | `""` |
| `models_url` | モデル一覧のエンドポイントを明示します（無ければ `{base_url}/models`） | `""` |
| `auth_type` | `api_key` \| `oauth_device_code` \| `oauth_external` \| `external_process` \| `aws_sdk` \| プラグインが定義した値 | `"api_key"` |
| `supports_streaming` | `None` は通信方式の既定の動きを保ち、`True` はプロセス型のクライアントでストリーミングを使うようにし、`False` はストリーミングを止めます | `None` |
| `supports_health_check` | `False` にすると、`hermes doctor` は `/models` への疎通チェックを飛ばします | `True` |
| `supports_model_listing` | `False` にすると、`fetch_models()` は通信をせずに `None` を返します | `True` |
| `auth_handler` | プロバイダー自身が持つ `hermes auth add\|status\|logout\|refresh <name>` の処理です。真を返すと「処理した」の意味になります | `None` |
| `refresh_credential` | プール内の OAuth の行を更新し、更新後のフィールドを返します | `None` |
| `recheck_signed_out` | プールの行が CLI 側で保持しているログインを指す `external_process` のプロバイダー向けです。サインアウト済みの行が、再びサインインされた状態になっているかどうかを返します。すべてのログインがサインアウト済みのプールを Hermes が拒否する前に、1 行につき多くても 5 分に 1 回だけ問い合わせます。`True` ならその行をローテーションに戻し、`False` か例外なら外したままにします。ゲートウェイのイベントループ上での検索は結果を待ちません。その場では拒否し、次の検索に備えて確認をバックグラウンドのスレッドで実行します。確認処理には独自の制限時間を設けてください | `None` |
| `classify_api_error` | このプロバイダーの失敗についてのエラー分類です。組み込みの処理より先に走ります | `None` |
| `supports_vision` | API がツールの結果メッセージの中の画像を受け付けます | `False` |
| `supports_vision_tool_messages` | API がリスト形式（マルチパート）のツールメッセージの中身を受け付けます | `True` |
| `supports_prompt_cache_key` | Chat Completions のエンドポイントが `prompt_cache_key` を仕様として載せています | `False` |
| `prompt_cache_max_ttl` | そのルートが実際に保持する、最も長いプロンプトキャッシュの段階です（`"5m"`/`"1h"`）。Hermes はそれより長い段階を要求することも、それより長く保持されると見なすこともありません。キャッシュの時計も、送った段階をこの値までしか申告しません（`None` の場合、Anthropic 形式の通信を使うゲートウェイへの `1h` の要求は裏付けがないものとして扱われ、それを前提にキャッシュを温めたり圧縮したりすることはありません）。設定の `prompt_caching.route_ttl_ceilings` のほうが優先されます | `None` |
| `prompt_cache_spec` | キャッシュの目印をその経路自身のランタイムが置くため、Hermes のペイロードには目印が入らない経路の、キャッシュの仕様（`"anthropic_spec"`/`"openai_spec"`）です（外部プロセスの背後にある Claude Code など）。キャッシュの時計は、目印の無いこの経路のリクエストにこの仕様を適用し、ベース URL がローカルに見える場合（`process://<name>`）でも、その仕様の有効期限を経路に与えます。目印の無い Anthropic の経路で階層の証拠になるのは、返信の `usage.cache_creation` の内訳だけです。`None` の場合は、目印があれば Anthropic の仕様、無ければ OpenAI の仕様とみなし、ローカルの URL が時計の上で期限切れになることはありません | `None` |
| `native_reasoning_details_type` | このプロファイルだけが受け取る、名前空間付きの `<provider>.native_assistant` という推論の運び手です | `None` |
| `process_command` | 外部プロセスの既定のバイナリです | `""` |
| `process_args` | 外部プロセスの既定の引数の並びです | `()` |
| `process_command_env_vars` | バイナリを上書きする環境変数です（優先順） | `()` |
| `process_args_env_var` | 引数を上書きする環境変数です（shlex で分割されます） | `""` |
| `login_args` | 外部プロセスの CLI 自身のサインイン方法です。解決済みのバイナリのあとに続ける引数の並びとして書きます。サインインの案内に表示されます | `()` |
| `login_dir_env_var` | CLI が 1 つのログインを保存するディレクトリを指す環境変数の名前（例: `CLAUDE_CONFIG_DIR`）。Desktop からアカウントを追加できるようになります | `""` |
| `fallback_models` | 一覧の取得に失敗したときに選択画面に出す、選りすぐりの候補です | `()` |
| `model_aliases` | 短い名前 → モデル ID の対応です。`/model <alias>` はまずここで解決されます | `{}` |
| `hostname` | URL からプロバイダーを逆引きするための基本のホスト名です（空なら `base_url` から導きます） | `""` |
| `default_headers` | すべてのリクエストと、既定の一覧取得に付くヘッダーです | `{}` |
| `fixed_temperature` | `None` なら呼び出し側の値を使い、`OMIT_TEMPERATURE` なら temperature を決して送りません | `None` |
| `default_max_tokens` | プロバイダー単位の max_tokens の上限です | `None` |
| `unsupported_response_formats` | 補助的なリクエストが省く `response_format` の種類です | `()` |
| `default_aux_model` | 補助的な作業に使う安いモデルです。空ならメインのモデルを使います | `""` |
| `model_capabilities` | `model_overrides` のスキーマで書く、モデルごとのメタデータです | `{}` |
| `account_card` | アカウントのタブに出すカードの上書き `{name, flow, cli_command, docs_url}` です（デスクトップ／ダッシュボード） | `{}` |
| `account_status` | そのカードに出す現在の状態です。サブプロセスもネットワークも使いません | `None`（`auth.get_auth_status(name)`） |
| `start_device_login` | アプリ内でのデバイスコードによるサインインです。`{user_code, verification_url, expires_in, interval, state}` を返します | `None` |
| `poll_device_login` | そのログインの状態を 1 回問い合わせます。`{status, interval?, credential?, message?}` を返します | `None` |
| `save_device_login` | 承認された資格情報を保存します（中核はセッションのエージェントの範囲でこれを呼びます） | `None` |
| `model_setup_flow` | そのプロバイダー独自の `hermes model` の手順です（資格情報の入力、一覧、保存） | `None`（`auth_type` に応じた共通の流れ） |
| `setup_reasoning_efforts` | 初期設定の選択画面がモデルごとに示す推論の強度です。`()` なら推論の制御はありません | `None`（共通の段階） |
| `request_timeout_seconds` | `providers.<name>.request_timeout_seconds` の既定値です。利用者の設定が優先されます | `None` |
| `stale_timeout_seconds` | `providers.<name>.stale_timeout_seconds` の既定値です。利用者の設定が優先され、実行全体の時間の上限があれば、それを超えない値に抑えられます | `None` |
| `fetch_account_usage()` | 組み込みの利用状況の取得処理がそのプロバイダーを受け持っていないときに返す `/usage` のスナップショットです | `None` |
| `resolve_aux_model()` | 補助的な作業に使う安いモデルの ID を、その時点の情報から返します。結果はキャッシュされ、例外は投げません | `""`（`default_aux_model` を使う） |
| `get_hostname()` | URL からの判定に使うプロバイダーのホスト名です | `hostname`、無ければ `base_url` から |
| `prepare_messages()` | codex のサニタイズのあと、developer ロールの差し替えの前に行うメッセージの前処理です | そのまま通す |
| `build_extra_body()` | プロバイダー固有の `extra_body` のフィールドです | `{}` |
| `default_reasoning_config()` | `agent.reasoning_effort` が未設定のときに送る推論の設定です | `None` |
| `build_api_kwargs_extras()` | `(extra_body_additions, top_level_kwargs)` への振り分けです | `({}, {})` |
| `build_client_kwargs_extras()` | OpenAI クライアントの kwargs の既定値です（明示的な設定が優先されます。I/O はしません） | `{}` |
| `default_vision_model()` | そのプロバイダーの既定の画像認識モデルの ID です | `None` |
| `get_model_context_length()` | プロバイダーが根拠を持って示すコンテキストの上限です。利用者の明示的な上書きが優先されます | `None` |
| `get_usage_cost()` | 正規化された利用量から求める `hermes_sdk.models.UsageCost`（または `CostResult`）です（見積もりは決して `actual` にしません） | `None` |
| `get_max_tokens()` | 利用者が何も設定していないときの、モデルごとの max_tokens の上限です | `default_max_tokens` |
| `supported_reasoning_efforts()` | モデルの推論の強度の語彙です。`None` は不明、`()` はなし、タプルならその範囲に収めます。I/O はしません | `None` |
| `api_mode_for_model()` | このプロバイダーがそのモデルを提供する通信方式です。`api_key` は解決のときにだけ渡されます | `None`（固定の `api_mode`） |
| `client_headers()` | `base_url` 向けに作るクライアントの既定のヘッダーです（画像を含むリクエストでは `has_images` が渡されます） | `None`（固定の `default_headers`） |
| `request_headers()` | `base_url` 向けの、リクエストごとの `extra_headers` です。ターンの最初の呼び出しでは `user_initiated` が渡されます | `{}` |
| `max_tokens_param()` | `base_url` に対して `"max_completion_tokens"` と `"max_tokens"` のどちらを使うかです | `None`（中核の推測） |
| `listed()` | 見つけるための画面にそのプロバイダーを出してよいかどうかです | `hidden` でプールに行が無い場合を除き `True` |
| `create_client()` | プロバイダー固有のクライアントオブジェクトです（ACP の中継、ネイティブ SDK） | `None`（標準のクライアント） |
| `setup_status()` | 外部プロセスのログイン状態 `{available, logged_in, plan, detail, login_command}` です | `None` |
| `discover_models()` | 推論を行わずに得る、外部プロセスの選択画面の候補 `[{id, label, note}]` です | `None`（`fallback_models`） |
| `fetch_models()` | その時点のモデル ID の一覧です | `{models_url or base_url}/models` への GET |
| `hostnames` | この API を提供するホスト（とそのサブドメイン）です。そこを指す `custom` のエンドポイントや補助クライアントが、このプロバイダーとして認識されます | `()` |
| `metadata_hostnames` | モデルのメタデータのためだけにこの一覧を識別するホストです（資格情報は別） | `()` |
| `models_dev_id` | `name` と異なる場合の、models.dev でのプロバイダー ID です | `""` |
| `live_context_length()` | 資格情報を使って取得したその時点の一覧から得るコンテキスト長です。永続キャッシュのあとに参照されます | `None` |
| `normalize_model_id()` | モデルのプロバイダー固有の ID を返します（別名、一覧の修復） | `None`（共通の正規化） |
| `ambient_credentials` | 資格情報が環境にもともと備わっているものです。自動検出はされず、設定されていなければ補助のフォールバックでは飛ばされます | `False` |
| `resolve_api_key_secret()` | プロバイダー自身が決める `(runtime_api_key, source)` です | `None`（環境変数／プールの順での解決） |
| `runtime_base_url()` | 資格情報から導くベース URL です | `None`（同梱のプロファイル、その次に環境変数か既定値） |
| `prepare_pool_entry()` | 選ばれたプールの行の秘密情報を、実行時のキーに変えます | 秘密情報をそのまま使う |
| `seed_pool_credentials(suppressed_sources, explicitly_configured)` | プロバイダーが自分で用意するプールの行 `{source, access_token, base_url, label}` です。`suppressed_sources` にある出所は飛ばします（素の値なので、`plugins.isolation: host` のもとでも動きます）。上書きすると、環境変数からの共通の行の用意を置き換えます（用意するものが無ければ `[]` を返します） | 上書きしなければ環境変数からの共通の行の用意 |
| `remove_credential_source()` | `hermes auth remove` のための `(sources_to_suppress, hints)` です | `None`（共通の削除） |
| `refresh_runtime_credentials()` | `unauthorized` \| `stale` \| `auxiliary_unauthorized` のときに `(api_key, base_url)` を作り直します。エラーの経路でだけ使われます | `None` |
| `is_stale_credential_error()` | 認証以外のエラーが、実は資格情報が古くなったことを意味するかどうかを判定します（副作用なし） | `False` |
| `credential_refresh_notice()` | 実行時の更新に成功したあとに出す状態の行です | `""`（共通の文言） |
| `request_rejection_hint()` | エンドポイントがどの経路も完全に拒否したときに、利用者へ見せる行です | `()` |
| `external_auth_evidence()` | サブプロセスを使わずに得る、外部 CLI のログインの証拠 `(verified, source)` です | `None`（バイナリが見つかること） |
| `missing_credentials_hint()` | 「No usable credentials found」というメッセージ（実行時の解決、CLI とデスクトップの準備確認）のすべてに付け足す 1 文です。たとえばそのプロバイダーのサインイン用のコマンドです | `None` |
| `missing_command_hint()` | 外部プロセスのプロバイダー向け: `process_command` がどこにも見つからないときの次の手順（チャットの返信、`hermes model`）。例は CLI のインストールコマンド。副作用なし | `None`（「Install it」） |
| `login_env()` | 外部プロセスのプロバイダー向け: このプロファイルのログインのために、CLI 自身のサインインが必要とする環境変数の割り当て（例: 設定ディレクトリ）。サインインの案内ではバイナリの前に表示され、`hermes model` はこれを付けてログインを実行します。副作用なし | `{}` |
| `responses_replay_item_ids` | 再生する Responses の `message` の項目が、自分の `id` を保ちます | `True` |
| `responses_prompt_cache_key` | Responses の本文に `prompt_cache_key` を含めます | `True` |
| `responses_issuer_kind` | ここで作られた暗号化済みの推論に付けて保存する、発行元の印です | `""`（URL から導く） |
| `responses_trusts_completed_status` | `False` にすると、推論だけの `completed` の応答のあとも続けます | `True` |
| `responses_native_compaction` | `False` にすると、`context_management` を決して送りません | `True` |
| `responses_profile_reasoning` | `True` にすると、`reasoning` は `reasoning_payload()` に要約を加えたものになり、`include` は付けません | `False` |
| `message_carrier_opaque` | 中身を読めない推論のかたまりを入れる、アシスタントのトップレベルのキーです（ストリームで最後に届いたものが勝ちます） | `""` |
| `message_carrier_text` | 読める推論の文章を入れる、アシスタントのトップレベルのキーです（ストリームの断片はつなげられます） | `""` |
| `replays_tool_call_signatures` | ツール呼び出しが Gemini の `extra_content` の署名を保ちます | `False` |
| `reasoning_payload()` | モデルに対してそのまま送る `reasoning` オブジェクトです（一覧に合わせて範囲に収めます） | `None` |
| `replay_message_carriers()` | 再生するアシスタントのメッセージに戻す、取り込み済みの `message_carrier_*` の値です | `{}` |
| `replays_function_thought_signature()` | 再生するツール呼び出しが `function.thought_signature` を保ちます | `False` |
| `picker_catalog` | `(force_refresh) -> list`。そのプロバイダー独自のモデル選択画面の一覧で、共通の取得より先に試されます | `None` |
| `static_models` | 固定の一覧のうち、このプロバイダーの行として返す選りすぐりの ID です（エージェントの HOME ごとに参照され、共有の表には写されません） | `()` |
| `catalog_credential_files` | 更新時刻が、キャッシュされたすべての一覧の指紋に加わる資格情報ファイルです | `()` |
| `relay_aware_catalog` | `True` にすると、`model.base_url` が `base_url` と異なるとき（プロバイダー自身のプランや地域ごとのホスト）に、中核による中継先の問い合わせの代わりに一覧の取得元が動きます。このとき取得元は、そのエンドポイントが提供するものを一覧にします。プロバイダーが運営していないホストに対しては、資格情報をプロバイダー自身のホストへ送らずに、選りすぐりの一覧か `None` を返します | `False`（中核が設定された URL を問い合わせ、それ以外では選りすぐりの一覧を返します） |
| `probe_models()` | このプロバイダーが受け持つ `/models` の問い合わせの結果 `(ids or None, probed_url, resolved_base_url)` です | `None`（共通の HTTP の問い合わせ） |
| `invalidate_catalog_cache()` | プロセス内に覚えている一覧を捨てます（`/model --refresh`） | 何もしない |
| `picker_after` | プロバイダーの一覧で、この行の直前に来るプロバイダーのスラッグです | `""`（末尾に追加） |
| `picker_group` | `(group_id, label, description)`。対話的な選択画面で、同じグループの行をまとめます | `()` |
| `catalog_aliases` | `aliases` をモデルの一覧での正規化にも使います | `False` |
| `aggregator` | 一覧が多くのベンダーのモデルをまとめて提供します | `False` |
| `provider_overlay` | models.dev のキーで引く定義に対する HermesOverlay のフィールドです | `{}` |
| `overlay_aliases` | `provider_overlay` の定義に正規化される追加の名前です | `()` |
| `registry_auth_type` | 資格情報の解決が初期設定の流れと異なるときの、認証の登録簿の行の `auth_type` です | `""`（`auth_type`） |
| `base_url_env_var` | `env_vars` に無い場合に、登録簿の行の `base_url` を上書きする環境変数です | `""` |
| `registry_after` | 優先順の走査で、この行の直前に来る登録簿の ID です | `""`（末尾に追加） |

### `model_setup_flow` 向けの公開ヘルパー {#public-helpers-for-a-model_setup_flow}

プロバイダー独自の `hermes model` の手順では、中核の設定の規則を自分で実装し直す代わりに、次のヘルパーを呼んでください。

| ヘルパー | 役割 |
|---|---|
| `hermes_cli.model_setup.persist_model_selection(model, provider, *, base_url=None, api_mode=None)` | `model:` の節を書き込み（`provider` と、指定があればそのあとに `base_url` / `api_mode`）、エンドポイントに直接書かれた資格情報を取り除き、`config.yaml` を保存して、それまで有効だった OAuth プロバイダーを無効にします。保存した節を返します。 |
| `hermes_cli.model_setup.note_setup_failure(failure_class)` | モデルを選ばずに流れが終わった理由（`"auth"`、`"no_models"` など）を、利用者が同意した場合にだけ集めるプロバイダー設定の指標に記録します。追跡されている流れの外では何もしません。 |
| `agent.secret_scope.secret_source_label(name)` | 環境変数 `name` を供給した秘密情報の出所プラグインを示す、`" (from Bitwarden)"` のような接尾辞を返します。`.env` やシェルの値なら `""` です。 |

### ネイティブの Gemini の推論向けの公開ヘルパー {#public-helpers-for-native-gemini-reasoning}

ネイティブの Gemini の通信形式（`generateContent`）を使うプロバイダーは、次のヘルパーで推論の設定を対応付けます。こうすると、推論の強さが、組み込みの `gemini` プロバイダーと同じモデルごとの規則に従います。
リクエストのどのフィールドを使うかと、自分の出力の上限は、引き続きプロファイルが決めます。

| ヘルパー | 働き |
|---|---|
| `agent.reasoning_effort.gemini_thinking_config(model, reasoning_config)` | Hermes の推論の設定に対応する、ネイティブの camelCase の `thinkingConfig` を返します（`{"enabled": False}` では、思考を隠したうえで、そのモデルが許す最も低い段階になります。`xhigh` 以上は、それを受け付けるモデルでは `xhigh` になります）。Gemini 以外のモデルや、推論の設定がない場合は `None` です。 |
| `agent.reasoning_effort.clamp_effort(effort, supported, overrides=None)` | 推論の強さを、宣言された段階のタプルに収めます。対応していればそのまま、そうでなければ最も近い弱い段階にします（それより弱い段階がなければ、最も弱い段階）。 |
| `agent.reasoning_effort.bare_gemini_model_id(model)` | ネイティブの Gemini クライアントが送るモデル ID です（先頭の `gemini/` と `google/` を取り除きます）。`gemini_thinking_config` はこれをすでに適用しています。HTTP 関連のモジュールは読み込みません。 |

## アカウントの利用状況 {#account-usage}

モデルプロバイダーのプラグインは、`ProviderProfile.fetch_account_usage` を
上書きすることで、アカウントやプランの利用状況を `/usage` に出せます。
`hermes_sdk.models.AccountUsage` か、共通の
`agent.account_usage.AccountUsageSnapshot` を返してください（後者には、必要なら
`AccountUsageWindow` の項目も添えます）。表示の整形をプラグイン側でやってはいけません。
`None` を返すか例外を投げた場合は、利用状況を持たないプロバイダーと同じように
`/usage` は空のままになります。組み込みの取得処理が常に優先されるので、このフックで
組み込みプロバイダーの利用状況の挙動を置き換えることはできません。このフックは
どの画面でも共通の 10 秒の期限（`agent.account_usage.PLUGIN_USAGE_HOOK_DEADLINE_S`）の
もとで走ります。超過した場合は `/usage` を止めるのではなく、そのターンは何も
表示しません。自分の HTTP 呼び出しには、それより短いタイムアウトを設定してください。

同梱の `plugins/model-providers/opencode-zen/` のプロファイルは、OpenCode Go の
プランの期間表示のためにこのフックを実装しています。`/usage` を出すすべての場所
（CLI の `hermes usage` と `/usage`、メッセージングのゲートウェイ、TUI とデスクトップの
利用状況表示）が、同じ中核の整形処理を通してこの結果を描画します。

```python
from datetime import datetime, timezone

from agent.account_usage import AccountUsageSnapshot, AccountUsageWindow

def fetch_account_usage(self, *, api_key=None, base_url=None):
    return AccountUsageSnapshot(
        provider=self.name,
        source="my_provider_api",
        fetched_at=datetime.now(timezone.utc),
        windows=(AccountUsageWindow(label="Monthly", used_percent=25),),
    )
```

## 外部プロセス（ACP）のプロバイダー {#external-process-acp-providers}

標準入出力でやり取りするエージェント CLI は、HTTP のエンドポイントではありません。`auth_type="external_process"` を設定し、バイナリの起動方法を書き、`create_client` でクライアントを渡してください。中核部分に手を入れる必要はありません。`hermes -m <name>`、`/model`、資格情報の解決、実行時の解決、補助クライアント（圧縮や画像認識）はどれも、プロバイダー名ではなく `auth_type` を見て動くからです。ツリー外で実際に動く例として、[`github-copilot` の labs プラグイン](https://github.com/NousResearch/hermes-labs-plugins/tree/main/github-copilot)にある `copilot-acp` プロバイダーがあります（そのクライアントは、下で説明する公開の `ACPClient` を継承しています）。

| フィールド | 用途 |
|---|---|
| `process_command` | 既定のバイナリです。たとえば `"kimchi"` |
| `process_args` | 既定の引数の並びです。たとえば `("--mode", "acp")` |
| `process_command_env_vars` | バイナリを上書きする環境変数です。並べた順に確認されます |
| `process_args_env_var` | 引数を上書きする環境変数です（shlex で分割されます） |
| `process_runs_own_tools` | CLI が自分でツールを実行できるかどうかです。`True`（既定）の場合、次のプロンプトの提案、`ctx.side_question`、振り分け先を指定していないプラグインのセッションのフォークを拒否します。CLI が実行するツールを Hermes は止められないからです。`False` にするのは、CLI 自身のツールを無効にして起動し、すべてのツール呼び出しを Hermes が実行する場合だけにしてください。この条件は、`process_command_env_vars` で設定されたバイナリでも満たす必要があります。利用者が `process_args_env_var` で引数を上書きすると、Hermes はこの値を `True` として扱います。`acp://` と `acp+tcp://` のベース URL は、このフラグに関係なく拒否されます |
| `login_args` | バイナリのあとに続ける、CLI 自身のサインイン用の引数です。たとえば `("auth", "login")`。エラーの返信、cron の通知、Desktop のサインイン用のカードには、バイナリにこの引数を付けたものが表示されます。プラグインが `auth_handler` を用意している場合も同じです（その `hermes auth add` はプールに行を加えるだけで、CLI 自身のログインを更新するわけではないからです）。空のままなら `hermes model` が表示され、`auth_handler` がある場合は `hermes auth add` が表示されます。値は宣言からだけ読み取られ、CLI を実行して調べることはありません |
| `login_dir_env_var` | CLI が別のログインディレクトリとして読む環境変数。例: `"CLAUDE_CONFIG_DIR"`。宣言すると、Desktop の Accounts にあるプロバイダーの行に **Add another account** が加わります（後述） |

**Desktop からのサインイン。** `login_args` を宣言したプロファイルでは、Desktop のカードに **Sign in** ボタンが付きます。gateway は、自分のマシン（後でプロバイダーが動く場所）で `<binary> <login_args>` を実行します。環境変数には、プロファイルの不要なものを取り除いた環境に加えて、`login_env()` が定義されていればその割り当て（設定済みのログインディレクトリなど、CLI 自身のサインインに必要なもの）を使います。`BROWSER` には記録用のプログラムを設定するので、CLI がそのマシンでブラウザを開くことはありません。そして、CLI が表示した URL と、CLI が `BROWSER` に渡した URL をアプリへ中継します。アプリは、gateway が同じコンピューターなら後者を開き（ループバックのコールバックがサインインを自動で完了します）、そうでなければ前者を開いて、ユーザーが貼り付けたコードを CLI の標準入力に入力します。サインインの完了は CLI の終了ステータスで決まり、Hermes がそのトークンを読むことはありません。`login_dir_env_var` がある場合、**Add another account** は、新しい `<HERMES_HOME>/cli-logins/<provider>/account-N` ディレクトリに対して同じログインを実行し、その後、`args.api_key` にそのディレクトリを、`args.keep_profile_login = True` を設定して、プロファイルの `auth_handler("add", args)` を呼びます（プールの最初の行がプロファイル自身のログインを置き換えてしまうハンドラーでは、先にそのログインを行として追加してください）。そのため、できる行は `hermes auth add` が作るものと同じです。中核部分は、このディレクトリを `login_dir` として行に保存します（ターミナルから追加した行では、ハンドラーが自分で設定してもかまいません）。これを持つ行は Desktop から再びサインインでき、行を削除すると、`cli-logins/` の下にあるディレクトリが消去されます。

`process_command_env_vars` と `process_args_env_var` に書く名前は、何を実行するかを決める権限を持ちます。そのため Hermes の汎用の環境変数の書き込み処理（ダッシュボード、MCP やコネクターのインストール、`save_env_value`）はこれらを拒みます。`.env` かシェルで設定してください。

自分のプロンプトを自分でキャッシュする CLI（Claude Code のように、自前の `cache_control` の目印を置くもの）では、上流のキャッシュの取り決めに基づいて `prompt_cache_spec` を宣言し、返す使用量に返信の階層の内訳を含めてください。そうしないと、プロンプトキャッシュの時計は仕様を把握できず、その経路の有効期限を見積もれないうえ、時計に基づく履歴の退避も行いません。この項目が無い古い Hermes でもプラグインを読み込めるようにするには、構築した後に宣言してください（`profile.prompt_cache_spec = "anthropic_spec"`）。

`create_client` が返すクライアントは、`client_kwargs` で `command` と `args` を受け取ります。そのクライアントがすでに完成していて非同期でも安全なら、クラス属性として `HERMES_SKIP_TRANSPORT_WRAP = True` / `HERMES_SKIP_ASYNC_WRAP = True` を宣言してください。補助クライアントが HTTP の通信アダプターを通して呼び直さなくなります。

#### 公開の ACP クライアント: `agent.acp_client.ACPClient` {#the-public-acp-client-agentacp_clientacpclient}

標準入出力で [Agent Client Protocol](https://agentclientprotocol.com) を話すエージェント CLI には、自前の中継を書く代わりに、`create_client` から `ACPClient`（またはそのサブクラス）を返してください。これは OpenAI クライアントと同じ使い方ができる窓口（`client.chat.completions.create(...)`、ストリーミングも含む）です。リクエストごとに短命な ACP セッションを 1 つ開始し、要求されたモデルを ACP 越しに適用し（`session/set_config_option`、使えなければ `session/set_model`）、Hermes のツールをプロンプトの層での橋渡しとして転送し、セッションの cwd の中での `fs/read_text_file` / `fs/write_text_file` に Hermes のファイル安全の規則に従って応え、権限の要求は取り消し、`list_models(timeout_seconds=...)` でセッションのモデルを一覧にします。`HERMES_SKIP_*` の 2 つの属性はすでに宣言されています。

```python
from agent.acp_client import ACPClient

class MyAgentClient(ACPClient):
    default_command = "myagent"            # used only when the caller passes no command/args
    default_args = ("--acp",)
    command_env_vars = ("MYAGENT_ACP_COMMAND",)
    args_env_var = "MYAGENT_ACP_ARGS"
    marker_base_url = "acp://myagent"
    placeholder_model = "myagent-acp"      # "session default": never sent as a model selection
    label = "MyAgent ACP"                  # product name in errors and logs
    auth_required_hint = "Run `myagent login`, then retry."  # optional: added to ACP's auth-required error (-32000)

    def model_entry_disabled(self, entry):  # optional: vendor _meta marking a model unavailable
        return False

    def early_exit_error(self, stderr_text):  # optional: friendlier error for a known crash banner
        return None

class MyAgentProfile(ProviderProfile):
    def create_client(self, **client_kwargs):
        return MyAgentClient(**client_kwargs)
```

クラス属性は、プロファイルの `process_*` のフィールドと揃えておいてください。ほかの種類の `session/update` を描画するには、`_handle_server_message(msg, *, process, cwd, text_parts, reasoning_parts, allow_file_requests=True)` を上書きします（それ以外の種類については `super()` を呼んでください）。`hermes_cli.auth.resolve_external_process_provider_credentials(name)` は、`fetch_models()` での問い合わせに使えるよう、解決済みの `command`/`args`/`base_url` を返します。

### 1 つのエージェントで複数のログインを使う（資格情報のプール） {#several-logins-in-one-profile-credential-pool}

エージェント CLI は、ログインの情報を Hermes の外（設定ディレクトリ、キーチェーンの項目、長期間有効なトークン）に持っています。そのため既定では、1 つのエージェントにつきログインは 1 つです。利用者が自分の複数のログインを 1 つのエージェントにまとめられるようにするには、`add` の手順でログインごとに資格情報のプールの行を 1 つずつ保存する `auth_handler` を用意してください（`agent.credential_pool.load_pool(name).add_entry(PooledCredential(...))`）。行の `access_token` には、あなたの CLI に対してそのログインを指し示すものなら何でも入れられます。トークンでも、`my-cli-config-dir:/home/u/.my-cli-work` のような参照でもかまいません。あとは中核が、プール自身の仕組みを使って処理します。

| 場面 | 中核がすること |
|---|---|
| すべてのクライアント | メインのエージェント、ローテーションのあとに作り直されるそのクライアント、補助クライアント（タイトル付け、圧縮、画像認識）は、プールの行を渡して `create_client(api_key=<row>, command=..., args=...)` を呼びます。実行時の処理はプールの選択の仕組みで行を選びます（そのため `credential_pool_strategies` が効きます）。補助クライアントは、メインのエージェントの行がローテーションに入っているあいだはその行を使い、そうでなければプールが次に渡すはずの行を、プールを進めずに読み取って使います。プールが空のときは、`api_key` は仮の値（プロバイダー ID）になり、クライアントは既定のログインのまま動きます。一方、すべての行が休止中かサインアウト済みのプールは、代わりにリクエストを拒否します（`AuthError` で、コードは最も早い復帰時刻を示す `model_rate_limited`、またはサインインし直すよう促すメッセージ）。そのため、CLI が既定のログイン（別のアカウントか、ログインなし）に戻ってしまうことはありません。その場合、補助的な作業は自分の `fallback_chain` か、メインのフォールバック先のプロバイダーに移ります。`agent.credential_pool_plugin.external_process_pool_key(name)` は、中核が起動しないプロセス（設定時の問い合わせ、`/usage`）のために同じ行を返し、行が無ければ `None` を返します。プラグインは、これを読み込めるかどうかで、この仕組みを備えた Hermes かどうかを見分けることもできます。 |
| 利用上限 | `status_code = 429` のエラー（`body` に UNIX 秒の `resets_at` があれば、その時刻まで休止させます）はその行を休止させ、1 回再試行したあと、次のリクエストから次の行に切り替えます（拒否されたプランの期間の `anthropic-ratelimit-unified-*` ヘッダーを、エラーが `response.headers` として持っている場合は、すぐに切り替えます）。`status_code = 402` のときはすぐに切り替えます。既定の `fill_first` の方式は、休止になるまで最初の行を使い続けるので、1 つのアカウントでプロンプトキャッシュが温まったまま保たれます。`round_robin` と `least_used` は、実行時の解決のたびに次の行へ進みます（ターンごとではありません。セッションは休止になるまで同じ行を使い続け、1 回きりの実行では解決が複数回起きることもあります）。どの行を選んだかは認証ストアのロックのもとで保存されるので、同時に動いているほかのプロセスでも同じように次へ進みます。 |
| サインアウト | `status_code = 401` で `body = {"type": "invalid_token"}` のエラー（プールで終了扱いになる理由ならどれでも同じ）は、その行をローテーションから外します。`hermes auth list` は、`hermes auth reset <name> <row>` を実行するまで、その行をサインアウト済みとして表示します。 |

`hermes auth list/remove/reset/priority` は、引き続き中核が受け持ちます。行はエージェントごとに持ちます。名前付きのエージェントが、API キーのプールで使われるルートの `auth.json` へのフォールバックを通して、外部のエージェント CLI の行を読むことはありません（`hermes_cli.auth_plugin_providers.pool_is_per_profile`）。ローテーションはリクエストとリクエストのあいだで起きる（中核が新しいクライアントを作る）ので、1 つのクライアントは作られてから使い終わるまで、同じログインを使い続けます。

`agent.copilot_acp_client.CopilotACPClient` は、以前の GitHub Copilot 向けの起動の既定値を持つ、`ACPClient` の非推奨の別名です。このモジュールは、これに固定している一覧掲載のプラグインのために、以前に公開していたものをすべて残しています（`ACP_MARKER_BASE_URL`、以前の非公開のヘルパー、`Popen` を差し替えるための `subprocess`）。そのいずれかの名前に最初にアクセスすると、プロセスごとに 1 回だけ警告が出ます。代わりに `ACPClient` を継承してください（`placeholder_model` には自分の仮の ID を設定します）。この別名は、少なくとも 2 回のマイナーリリースのあいだ残ります。

### API キーを使わないプラグインを選択画面に出す {#picker-rows-for-non-api-key-plugins}

登録されたプロファイルはどれもスラッグで `CANONICAL_PROVIDERS` に加わるので（`bedrock` のように組み込みと同じスラッグを宣言し直したプラグインは重複が取り除かれ、二重には出ません）、外部プロセス型や OAuth 型のプラグインも、組み込みのプロバイダーと並んで `hermes model`、`/model`、デスクトップのモデル選択に現れます。出るかどうかを決めるのは `auth_type` ではなく資格情報です。

| `auth_type` | 行が出る／`authenticated` になる条件 | モデル一覧 |
|---|---|---|
| `external_process` | バイナリが見つかるとき（`process_command` か `process_command_env_vars` のどれかが `PATH` にある）、または `base_url` が `acp+tcp://…` のとき。`hermes auth status` が報告するのと同じ構造的な条件です。バイナリが見つかることは、デスクトップのモデル選択が明示的な項目だけを絞り込むときに使うサインイン済みの証拠（`auth_verified`）でもあるので、ほかのサインイン済みのプロバイダーと同じようにそこにも出ます | `fetch_models()`（自前のサブプロセスでの問い合わせ）。無ければ `fallback_models` |
| `oauth_external` / `oauth_device_code` | 資格情報のプールに、そのスラッグの行があり、トークンが有効（期限切れでない）なとき。`hermes auth status <name>` と `list_available_providers().authenticated` はどちらもプールを読みます。`refresh_token` と `refresh_credential` のフックを持つ期限切れの行は `needs_refresh` と報告されます | プール内のトークンを使った `fetch_models()`。無ければ `fallback_models`（最低 1 つは宣言してください） |

一覧のキャッシュは、プロファイルの `process_command_env_vars` / `process_args_env_var` の値をキーにしています。そのため `HERMES_<X>_COMMAND` を別のバイナリに向ければ、モデルを探し直します。実行ファイルが見つかることはログイン済みの確認ではありません。認証していない CLI でも一覧には出て、サブプロセスは最初に使われたときに失敗を報告します。

`hermes model`（および初期設定ウィザード）でその行を選ぶと、プロファイルの `auth_type` に応じた 1 本の共通の流れが走ります。外部プロセス型のプロファイルは起動できるかを確認し（`resolve_external_process_provider_credentials`）、OAuth 型のプロファイルはプールに有効な行が要ります（無ければ `hermes auth add <name>` と表示して止まります）。そのあと統合された一覧が提示され、プロファイルの `base_url` と `api_mode` とともに `config.model` が保存されます。中核部分に `_model_flow_*` の項目を足す必要はありません。

#### 外部プロセス向けの任意のフック {#optional-external-process-hooks}

外部プロセス型のプロファイルは、`{available, logged_in, plan, detail, login_command}` を返す `setup_status(**kwargs)` と、`[{id, label, note}]` を返す `discover_models(**kwargs)` を実装できます。共通の流れは `logged_in` を見て判断し（TTY ならその場で `login_command` を実行し、そうでなければ `detail` を表示します）、`discover_models()` が行を返した場合は `fallback_models` と混ぜて提示します。`note` は行ごとの薄い注記（`· usage credits`）として描画され、モデルを隠すことはありません。`fetch_models()` も同じ ID を返すようにして、`/model` とデスクトップの選択画面が初期設定と食い違わないようにしてください。どちらのフックも軽くしてください。そして推論を行ってはいけません。`fallback_models` に任せたい場合は `None` を返します。

HTTP 以外のリクエストを途中で止められるようにするには、クラスに `cancel(self)` メソッドを宣言してください。Hermes は、リクエスト用のクライアントを使用不能と印付けたあと、中断する側のスレッドからこれを呼びます。このメソッドはすぐに戻り、自分の通信を安全に止める必要があります。プロセスの起動と中断が競合する場合も同様です。リクエスト側のスレッドが持つファイルディスクリプタを閉じてはいけません。後片付けのための `close()` は、これまでどおりリクエストの持ち主が呼びます。このメソッドを持たないクライアントは、従来のソケットを落とす中断経路のままです。

models.dev が知らない一覧のために、`model_aliases`（`{"sonnet": "claude-sonnet-5[1m]"}`）を宣言できます。そうすると、素の `/model <alias>` と `/model <id-prefix>` はまずプロセス型のプロバイダーの中で解決され、`validate_requested_model` は `process://` を叩かずに宣言済みの ID を受け付けます。

外部プロセスへの明示的な委譲では、子のコマンドを解決するときも選んだプロバイダーとその通信方式が保たれます。実行ファイルを上書きしただけでは、外部プロセス型のプロバイダーが ACP に変わることはありません。

ネイティブのクライアントは、`<provider>.native_assistant` という名前空間付きの型を使って、非公開のアシスタントの再生情報を `reasoning_details` に残せます。まったく同じ文字列を `ProviderProfile.native_reasoning_details_type`（既定は `None`）に宣言してください。Chat Completions のリクエストのサニタイズ処理は、その運び手を宣言したプロファイルにだけ渡します。フォールバックやモデルの切り替えのあとでも同じです。ほかの非公開の運び手は、たとえ元のプラグインがもう入っていなくても取り除かれます。OpenRouter の `reasoning.encrypted` のような標準的な推論情報はそのままです。取り除くのはリクエストのときだけで、保存された履歴はそのまま残るので、元のプロバイダーに戻ることもできます。

プロバイダーは `get_model_context_length(model)` を上書きして、根拠のある正のトークン数の上限を返すか、従来の参照の連鎖に任せるために `None` を返せます。明示的な設定と、エンドポイント単位の上書きが優先されます。プロバイダーが返す上限は、汎用のキャッシュや HTTP での問い合わせよりも先に参照されます。一覧上の最大値を、そのアカウントで実際に使える上限と取り違えないでください。

料金の出し方が標準的でない場合、`get_usage_cost(model, usage)` が `hermes_sdk.models.UsageCost` か `agent.usage_pricing.CostResult` を返せます。通常の料金計算でよければ `None` を返します。`usage` は `CanonicalUsage` で、その `raw_usage` には可能なかぎり応答のメタデータが残ります。ネイティブの定価による合計は `estimated` に分類してください。`actual` や `included` にしてはいけません。請求の情報が無いことは、請求が発生していない証拠にはなりません。既定のフックは `None` を返すので、既存のプロバイダーの挙動は変わりません。

## フックの実装例 {#hook-reference-examples}

書き方の見本として、同梱の次のプラグインを見てください。

| プラグイン | 見どころ |
|---|---|
| `plugins/model-providers/openrouter/` | プロバイダーの優先設定を持つ集約型。モデル一覧が公開されています |
| `plugins/model-providers/vertex/` | Gemini の `thinking_config` の変換（OpenAI 互換の入れ子形式） |
| `plugins/model-providers/kimi-coding/` | `OMIT_TEMPERATURE`、`extra_body.thinking`、トップレベルの `reasoning_effort`、キーの接頭辞で決める `runtime_base_url` |
| `plugins/model-providers/zai/` | `runtime_base_url` で地域ごとのエンドポイントを探り、うまくいった結果をキャッシュできます |
| `plugins/model-providers/qwen-oauth/` | メッセージの正規化、`cache_control` の差し込み、VL の高解像度対応 |
| `plugins/model-providers/nous/` | 出所を示すタグ、「無効なときは推論を送らない」 |
| `plugins/model-providers/custom/` | Ollama の `num_ctx` と `think: false` の癖 |
| `plugins/model-providers/bedrock/` | `api_mode="bedrock_converse"`、`fetch_models` が None を返す（REST のエンドポイントが無いため） |

## 利用者による上書き — リポジトリを編集せずに組み込みを置き換える {#user-overrides--replace-a-built-in-without-editing-the-repo}

試験のために `gmi` を自分の非公開のステージング環境に向けたいとします。`~/.hermes/plugins/model-providers/gmi/__init__.py` を作ってください。

```python
from providers import register_provider
from providers.base import ProviderProfile

register_provider(ProviderProfile(
    name="gmi",
    aliases=("gmi-cloud", "gmicloud"),
    env_vars=("GMI_API_KEY",),
    base_url="https://gmi-staging.internal.example.com/v1",
    auth_type="api_key",
    default_aux_model="google/gemini-3.1-flash-lite-preview",
))
```

新しく立ち上げた Hermes のプロセスでは、`get_provider_profile("gmi").base_url` がステージングの URL を返します。リポジトリへのパッチも、ビルドし直す作業も要りません。利用者のプラグインは同梱のものより後に読まれるので、利用者側の `register_provider()` の呼び出しが勝ちます。

この上書きは実行時にも効きます。組み込みのプロバイダーは `hermes_cli.auth.PROVIDER_REGISTRY` に行を持っていて（`resolve_runtime_provider()` はこの表からエンドポイントと環境変数を読みます）、`$HERMES_HOME` のプラグインが同じ名前で登録し直すと、その行のプロファイル由来のフィールドが書き換わります。そのため推論は同梱の URL ではなくステージングの URL へ向かいます。

| プロファイルのフィールド | 登録表の行のフィールド | 条件 |
|---|---|---|
| `base_url` | `inference_base_url` | プロファイルが空でない `base_url` を設定している |
| `env_vars`（URL 以外の項目） | `api_key_env_vars` | API キーの行で、かつプロファイルが `env_vars` を設定している |
| `env_vars`（末尾の `*_BASE_URL` / `*_URL` の項目） | `base_url_env_var` | プロファイルがそれを宣言している。宣言していなければ組み込みの環境変数（たとえば `GMI_BASE_URL`）のまま |

これが起きるのは**利用者の**プラグイン（`$HERMES_HOME/plugins/model-providers/` か、インストールされた `kind: model-provider` のプラグイン）のときだけです。同梱のプロファイルが組み込みの行を書き換えることはありませんし、`kimi-coding`、`kimi-coding-cn`、`zai` は独自の資格情報の解決を保ちます。プロファイルが空のままにしたフィールドは、組み込みの値が残ります。`*_BASE_URL` の環境変数は、それでもどちらより優先されます。

## api_mode の選び方 {#api_mode-selection}

組み込みの値は 4 つ認識されます（`chat_completions`、`codex_responses`、`anthropic_messages`、`bedrock_converse`）。これに加えて、プラグインが自分で登録したモードも使えます。Hermes は次の順で決めます。

1. 利用者による明示的な上書き（`config.yaml` の `model.api_mode` が設定されている場合）
2. OpenCode のモデルごとの振り分け（Zen と Go 向けの `opencode_model_api_mode`）
3. URL からの自動判定 — 末尾が `/anthropic` なら `anthropic_messages`、`api.openai.com` なら `codex_responses`、`api.x.ai` なら `codex_responses`、Kimi のドメインで `/coding` なら `chat_completions`
4. URL からの判定で何も分からなかったときの拠り所としての、**プロファイルの `api_mode`**
5. 既定の `chat_completions`

`profile.api_mode` には、そのプロバイダーの既定に合う値を設定してください。これは手がかりとして働きます。利用者による URL の上書きは、それでも優先されます。

### 独自の通信方式を用意する {#shipping-your-own-wire-dialect}

組み込みのどのトランスポートも扱えない方式を話すプラグインは、それを登録してプロファイルで名前を指定します。

```python
from agent.transports import register_transport
from agent.transports.chat_completions import ChatCompletionsTransport

class MyDialectTransport(ChatCompletionsTransport):
    api_mode = "mydialect"
    # override convert_messages / build_kwargs / normalize_response as needed

register_transport("mydialect", MyDialectTransport)
register_provider(ProviderProfile(name="myprovider", api_mode="mydialect", ...))
```

`api_mode` を見るすべての箇所（`determine_api_mode`、実行時の解決、エージェントの生成、委譲）は、トランスポートの登録簿がそのモードを知っている場合にかぎり受け付けます。誰も登録していないモードを指定したプロファイルは、`chat_completions` に落ちます。

## 認証の種類 {#auth-types}

| `auth_type` | 意味 | 使っているところ |
|---|---|---|
| `api_key` | 1 つの環境変数が固定の API キーを持ちます | ほとんどのプロバイダー |
| `oauth_device_code` | デバイスコードによる OAuth の流れです | Nous Portal。ツリー外のプラグインは `auth_handler` 経由 |
| `oauth_external` | 利用者は別の場所でサインインし、トークンが `auth.json` に入ります | Anthropic OAuth、MiniMax OAuth、Nous Portal。Qwen Portal（従来の方式です。以前のバージョンの Qwen CLI が作った `~/.qwen/oauth_creds.json` を読みます） |
| *プラグインが定義した値* | それ以外の値です。ログインと更新はプロバイダー自身が持ちます（`auth_handler`、`refresh_credential`、後述の資格情報のフック）。認証の登録簿の行が異なる場合は、`registry_auth_type` でその行を指定します | たとえば [`github-copilot` の labs プラグイン](https://github.com/NousResearch/hermes-labs-plugins/tree/main/github-copilot)の `copilot` |
| `aws_sdk` | AWS SDK の資格情報の連鎖（IAM ロール、プロファイル、環境変数） | `bedrock` プラグインのみ |
| `external_process` | エージェントが起動するサブプロセスが認証を担います（[外部プロセスのプロバイダー](#external-process-acp-providers)を参照） | ツリー外の ACP プラグイン（たとえば `github-copilot` の labs プラグインの `copilot-acp`） |

どのプロファイルも、宣言した `auth_type` のもとで Hermes の認証の登録簿に写されます（例外は 2 つ。`env_vars` が空の `api_key` のプロファイルと、集約型・利用者指定のスラッグである `openrouter`/`custom`、それに独自の更新処理を持つ組み込みの `kimi-coding`/`kimi-coding-cn`/`zai` です）。そのため `hermes auth`、
`--provider <name>`、実行時の解決は、形がどうであれそれを受け付けます。違うのは、ログインを
誰が行うかです。`api_key` のプロファイルには組み込みのキー入力と環境変数の解決が付きます。それ以外の
`auth_type` は**プロバイダー自身が持つ**形で、プラグインが次の 2 つのフックを用意します。API キー以外の
プロファイルに `auth_handler` が無い場合、`hermes auth add <name>` は黙って何もするのではなく、
「auth_handler が無い」とはっきり分かるエラーで失敗します。

## プロバイダー自身が持つ認証（`auth_handler`、`refresh_credential`） {#provider-owned-auth-auth_handler-refresh_credential}

`auth_type` は、そのプロバイダーが*どんな種類の*資格情報を必要とするかを表します。`auth_handler` は、
プラグインがそれをどうやって**手に入れる**かです。既存の `hermes auth` コマンド群の中で、独自の
デバイスコード・OIDC・IdC の流れを走らせます（モデルプロバイダーのマニフェストは汎用のコマンド
プラグインのローダーからは飛ばされるので、`register(ctx)` はコマンドを足す方法にはなりません）。
`refresh_credential` は、プラグインが保存したプール内のトークンを、資格情報のプールがどう**回す**かです。

```python
import uuid
from providers import register_provider
from providers.base import ProviderProfile

def example_auth(action: str, args) -> bool:
    """action: "add" | "status" | "logout" | "refresh"; args: parsed CLI namespace."""
    if action == "add":
        from agent.credential_pool import AUTH_TYPE_OAUTH, PooledCredential, load_pool
        tokens = run_device_code_flow()                      # provider-specific
        load_pool("example-oauth").add_entry(PooledCredential(
            provider="example-oauth", id=uuid.uuid4().hex[:6], label=tokens["account"],
            auth_type=AUTH_TYPE_OAUTH, priority=0, source="manual:example_device",
            access_token=tokens["access_token"], refresh_token=tokens["refresh_token"],
            extra={"tenant": tokens["tenant"]}))             # any extra keys round-trip through auth.json
        print("Signed in to Example.")
        return True
    if action == "status":
        print("example-oauth: " + ("logged in" if load_pool("example-oauth").entries() else "logged out"))
        return True
    return False   # decline → this action stays with the built-in credential-pool handling

def example_refresh(entry):
    """Called by the credential pool with the pooled row; return the rotated values, None, or raise."""
    tokens = post_refresh(entry.refresh_token)          # the raw token-endpoint response is fine as-is
    return {"access_token": tokens["access_token"], "refresh_token": tokens["refresh_token"],
            "expires_at_ms": tokens["expires_at_ms"], "expires_in": tokens["expires_in"]}

register_provider(ProviderProfile(
    name="example-oauth", auth_type="oauth_external", base_url="https://api.example.com/v1",
    auth_handler=example_auth, refresh_credential=example_refresh))
```

| 取り決め | |
|---|---|
| `auth_handler(action, args)` | CLI からの操作では、`args` は `hermes auth` を解析した名前空間です。対話的な初期設定の選択画面からは `provider` だけを持つ最小限の名前空間が渡されるので、オプションは `getattr(args, name, None)` で読んでください。真を返すと「処理した」の意味になります（Hermes はそれ以上何も表示せず、終了コード 0 です）。偽を返すと、**その操作については**組み込みの経路に戻ります。例外は `SystemExit("<provider> auth handler failed for `&lt;action&gt;`: …")` になります。 |
| `refresh_credential(entry)` | `PooledCredential` を受け取り、更新後の値の対応表か `None` を返します。`PooledCredential` のフィールド名にあたるキー（`access_token`、`refresh_token`、`expires_at_ms` など）は、その行のフィールドを置き換えます。それ以外のキー（`expires_in`、`token_type`、`scope` といった、トークンのエンドポイントが返す生の形）は `entry.extra` に入り、`auth.json` を経由して往復します。`None` や空の対応表を返すのは、プラグインが更新できなかったという意味です。その行は、更新のリクエストが失敗したときとまったく同じように休ませます（更新済みとは報告されないので、死んだトークンが使い回されることはありません）。このフックがあること自体が、そのプロバイダーを*更新できる*ものにします。`hermes auth refresh <name>` とメインループの 401 からの復帰は、中核に名前の一覧を持たずにプール経由でこれを呼びます。補助クライアントの 401 からの復帰がここに届くのは、もともと復帰対象として扱っているプール内の行（API キーの行と組み込みの OAuth の経路）に限られます。 |
| 更新の失敗 | 許可そのものが死んでいるときは `hermes_cli.auth_constants.AuthError(..., relogin_required=True)` を投げてください（`code` に `invalid_grant` / `invalid_token` / `refresh_token_reused` を付けても構いません）。その行は **DEAD** になって回転から外れ、Hermes は `hermes auth add <name>` を案内する WARNING をログに出します。それ以外の例外（ネットワーク、429、5xx）は一時的なものとして扱われ、その行は 1 回分の冷却期間だけ休んでから再試行されます。 |
| 同時実行 | このフックは `auth.json` の共通ロックのもとで走ります。呼ぶ前にプールはその行を読み直し、別の Hermes のプロセス（ゲートウェイと CLI、2 つのエージェント）がすでに組を更新していれば、そちらを採用してフックは**呼びません**。1 回しか使えない更新用トークンでも安全です。フックが戻ると、更新された行は `auth.json` へ書き出されます。 |
| フックが無い場合 | `api_key` のプロファイルはこれまでどおりです。それ以外の `auth_type` で `auth_handler` が無い場合、`hermes auth add` ではっきり失敗します。 |

`hermes auth add|status|logout|refresh <provider>` は、組み込みの資格情報プールの流れより**先に**
ハンドラーを参照します。同じ名前を 2 回登録した場合は後から書いたほうが勝つので、利用者のプラグインが
同梱のプロバイダーの流れを差し替えられます。

Hermes が渡すのは解析済みの名前空間であって、プロバイダーが宣言したフラグではありません。プロバイダー
固有の値は対話的に尋ねるか、自分の設定や環境変数から読んでください。プラグインがプールに保存した行は
そのプラグインのものです。追加したキーは `load → save → load` を通っても残りますし、Hermes が
`refresh_credential` に渡す秘密情報は、そのプール内の行にあるものだけです。

### プラグイン向けの宣言的な OAuth（PKCE） {#declarative-oauth-pkce-for-plugins}

IdP が標準の OAuth 2.0 認可コード + PKCE を話すプロバイダーなら、上のフックを手で書く必要は
ありません。エンドポイントを `OAuthPKCEConfig` に宣言して、2 つのファクトリーに組み立てさせてください。

```python
from hermes_cli.auth_oauth_pkce_plugin import OAuthPKCEConfig, pkce_auth_handler, pkce_refresh_credential
from providers import register_provider
from providers.base import ProviderProfile

cfg = OAuthPKCEConfig(
    client_id="hermes-public-client",                       # public client — no secret, PKCE is the proof
    authorize_url="https://auth.example.com/oauth/authorize",
    token_url="https://auth.example.com/oauth/token",
    scopes=("inference", "offline_access"),
    redirect_port=0,                                        # 0 = OS-assigned; pin it if the IdP allowlists the URI
)

register_provider(ProviderProfile(
    name="example-pkce", auth_type="oauth_external", base_url="https://api.example.com/v1",
    auth_handler=pkce_auth_handler(cfg), refresh_credential=pkce_refresh_credential(cfg)))
```

あとは Hermes がすべての段取りを引き受けます。`hermes auth add example-pkce [--no-browser]` は
ブラウザーを開き（あるいは URL を表示し、遠隔のマシンでは SSH トンネルの案内も出します）、
`http://127.0.0.1:<port>/callback` で待ち受け、CSRF 対策の `state` を確認し、S256 の PKCE で
コードを交換して、その許可をプール内の `oauth` の資格情報として保存します（`source: manual:loopback_pkce`、
`expires_at_ms`、`refresh_token`）。`auth status` はログイン済みか期限切れかを報告し、`auth logout` は
その行を消します。`auth refresh` と 401 からの復帰の経路は `refresh_token` の許可で更新しますが、
その前に認証のロックのもとで `auth.json` を読み直すので、ほかのプロセスによる更新があればそれを採用し、
1 回しか使えない更新用トークンを二重に使うことはありません。

セキュリティ上の線引き（リクエストの前に、ログインでも更新でも同じように強制されます）。どちらの
エンドポイントも `https://` でなければなりません（素の `http://` は、ループバックのアドレスを直接
書いたホスト、つまりローカルの開発用 IdP のときだけ通ります）。`token_url` のホストは `authorize_url` と
同じホストか、そのサブドメインである必要があります（または `allowed_hosts` に列挙してください）。
待ち受けは `127.0.0.1` そのものに結び付きます。トークン、`state`、PKCE の検証子は決してログに出ません。
任意のフィールドは `audience`、`extra_authorize_params`、`extra_token_params`、`redirect_path`、
`timeout_seconds`、`label` です。

クライアントの秘密情報を自前の仲介サーバーの裏に置く機密クライアントでは、`token_url` の代わりに
`token_request` を設定します。Hermes はこれを付与のためのフィールド（`grant_type`、`code` / `refresh_token`、
`redirect_uri`、`code_verifier`）を渡して呼び出し、返ってきたトークンのエンドポイントの JSON をそのまま保存します。
応答に新しい `refresh_token` がなければ、古いものを残します。仲介サーバーが無効になったと伝えてきた付与については
`AuthError(..., relogin_required=True)` を発生させてください。プールの行は保存されている `expires_at_ms` より前に
入れ替えられるので、中身を読めない（JWT ではない）アクセストークンも期限どおりに更新されます。補助クライアント（圧縮やタイトル付け）も、同じプールの行を借りて使います。

## 復帰とエラーの分類 {#recovery-and-error-classification}

`kind: model-provider` のプラグインは、汎用のプラグインマネージャーでは**なく**プロバイダーの探索処理から
読み込まれます。そのため、2 つめのプラグイン部品を同梱しないかぎり、`transform_api_error_classification` の
プラグインフックには手が届きません。代わりに、プロファイル側が同じ役割の差し込み口を持っています。

```python
def classify(error, *, status_code, error_code, message, body, model):
    # A vendor-specific 403 that is a spent plan, not a bad credential.
    if status_code == 403 and error_code == "quota_exhausted":
        return {"reason": "billing", "retryable": False, "should_rotate_credential": True, "should_fallback": True}
    return None  # decline → built-in classification

register_provider(ProviderProfile(name="example-oauth", auth_type="oauth_external",
                                  base_url="https://api.example.com/v1",
                                  refresh_credential=example_refresh, classify_api_error=classify))
```

| 取り決め | |
|---|---|
| `classify_api_error(error, *, status_code, error_code, message, body, model)` | `agent.error_classifier.classify_api_error` が、**このプロバイダーだけ**の失敗について、汎用の `transform_api_error_classification` フックのあと、組み込みの処理の前に参照します。`message` は小文字化したエラー本文、`body` は解析済みの JSON 本文です（空のこともあります）。上書きするには `{"reason": <FailoverReason name>}` を返し、必要に応じて `retryable` / `should_compress` / `should_rotate_credential` / `should_fallback` / `error_context` を添えてください（課金、認証、model_not_found といった終端の理由では、明示しないかぎり `should_fallback: True` は `retryable: False` を意味します。フォールバックの連鎖は再試行しない判定のときにしか走らないからです。レート制限の理由は、組み込みの「再試行してからフォールバック」の形のままです）。`None`（または知らない理由）を返すと、組み込みの判定がそのまま使われます。例外は握りつぶされ、DEBUG でログに出ます。この判定は組み込みのときと同じ復帰処理を動かします。たとえば `billing` なら、一時的な 403 の冷却期間ではなく課金用の期間だけ、その資格情報を休ませます。 |
| プラグインの資格情報での 401 | 中核に手を入れずに、資格情報のプールが扱います。失敗した行は試行ごとに 1 回 `refresh_credential` を通して更新され（1 セッションあたり 1 行につき最大 2 回）、更新後のトークンでクライアントを作り直してリクエストを再試行します。`None` や空を返したり例外を投げたりすると、その行は休ませます。そのあとリクエストは別の行に回るか、汎用の「サインインし直してください: `hermes auth add <name>`」という案内に落ちます。組み込みプロバイダー向けの案内に落ちることはありません。 |
| 補助的な呼び出し | `create_client` を同梱した `oauth_external` / `oauth_device_code` のプラグインは、プールの自分の行で補助タスクを受け持ちます（期限が近い行は先に入れ替えます）。補助クライアントの 401 も、同じプールの更新（`try_refresh_current` → `refresh_credential`）を通ります。 |

中核に名前で書かれたままの復帰処理は、汎用の形に落とせない挙動です（プロバイダー固有のトークン保管庫の
同期し直し、プランの等級による制限の壁、1 回しか使えない更新用トークンの隔離など）。そうしたものが
必要なプラグインは、`refresh_credential` や `classify_api_error` の中で自分で面倒を見ます。

## 探索されるタイミング {#discovery-timing}

プロバイダーの探索は**遅延**で走ります。そのプロセスで最初に `get_provider_profile()` か `list_providers()` が呼ばれたときです。実際には起動の早い段階で起きます（`auth.py` の読み込み時に `PROVIDER_REGISTRY` が先回りして拡張されるためです）。プラグインが読み込まれたかを確かめたい場合は、次を実行してください。

```bash
hermes doctor
```

— うまくいった `auth_type="api_key"` のプロファイルは、Provider Connectivity の節に `/models` への疎通チェックとともに現れます。

プログラムから調べるには次のようにします。

```python
from providers import list_providers
for p in list_providers():
    print(p.name, p.base_url, p.api_mode)
```

## プラグインを試す {#testing-your-plugin}

本番の設定を汚さないように、`HERMES_HOME` を使い捨てのディレクトリに向けてください。そのうえで
`$HERMES_HOME/plugins/model-providers/my-provider/__init__.py` を書きます（エージェントなら
`write_file` を使います。これはディレクトリも作ってくれます）。

```bash
export HERMES_HOME=$HOME/hermes-plugin-test
```

このディレクトリは、`~/.hermes/cache/scratch` など、古くなると自動で消される一時ディレクトリの外に置いてください。
動いている Hermes は、Hermes のルートの下にある
`runtime/provider-plugins/` のコピーからプラグインを読み込みます（ルートは `$HERMES_HOME` そのもので、名前付きのエージェントなら `profiles/` の 1 つ上です）。
掃除の仕組みがこのコピーを消してしまうと、プロセスを再起動するまで、
そのプラグインのその後の読み込みが失敗します。

```python
from providers import register_provider
from providers.base import ProviderProfile
register_provider(ProviderProfile(
    name="my-provider",
    env_vars=("MY_API_KEY",),
    base_url="https://api.my-provider.example.com/v1",
    auth_type="api_key",
))
```

```bash
export MY_API_KEY=your-test-key
hermes -z "hello" --provider my-provider -m some-model
```

## 汎用の PluginManager との関係 {#general-pluginmanager-integration}

汎用の `PluginManager`（`hermes plugins` が操作する対象）は、モデルプロバイダーのプラグインを**見え**はしますが、読み込みはしません。その一生を管理しているのは `providers/__init__.py` です。マネージャーは中身を調べるためにマニフェストを記録し、`kind: model-provider` として分類します。種類を書いていない利用者のプラグインを `$HERMES_HOME/plugins/` に置いた場合でも、それが `ProviderProfile` を渡して `register_provider` を呼んでいれば、マネージャーはソースの文面から推測して `kind: model-provider` に自動で寄せます。つまり `plugin.yaml` が無くても、プラグインは正しく振り分けられます。

## pip で配布する {#distribute-via-pip}

モデルプロバイダーは pip のパッケージとして配布できます。`pyproject.toml` の
`hermes_agent.plugins` グループにエントリーポイントを公開してください。

```toml
[project.entry-points."hermes_agent.plugins"]
acme-inference = "acme_hermes_plugin:register"
```

指す先は、次のどちらでも構いません。

- **呼び出せるもの**（`module:func`）— 引数なしで呼ばれます。中で
  `register_provider(profile)` を呼んでください。
- **モジュールそのもの**（`module`）— モジュールの読み込み時に起きる
  `register_provider(...)` の副作用のために読み込まれます。ディレクトリ型の
  プラグインの `__init__.py` と同じ取り決めです。

これらのエントリーポイントを見つけるのは `providers/__init__.py` 自身です。汎用の
`PluginManager` は、pip パッケージに対してプロバイダーの登録を呼び出しません
（そちらのエントリーポイントの経路は `register(ctx)` 形式の汎用プラグインを対象にしていて、
`plugins.enabled` で制御されます）。そのためプロバイダーの登録簿は自分で走査します。
ここには 2 つの決まりがあります。

- **明示的に有効にする必要があります。** この走査も、`config.yaml` の同じ
  `plugins.enabled`（許可一覧）と `plugins.disabled`（拒否一覧）に従います。pip の
  パッケージは、入っているというだけで読み込まれることは決してありません。利用者が
  エントリーポイントの名前を `plugins.enabled` に足す必要があります。

  ```yaml
  plugins:
    enabled:
      - acme-inference
  ```

- **優先順位はいちばん低いです。** エントリーポイント型のプラグインは、ファイル
  システム上のプラグインより**先に**見つかります。`register_provider()` は後から
  書いたほうが勝つので、同じ名前の同梱プロファイルや `$HERMES_HOME` のプロファイルが
  必ず pip 版を上書きします。pip のパッケージはまったく新しいプロバイダーを足せますが、
  公式のプロバイダー名を黙って乗っ取ることはできません。

引数を必要とする先（汎用プラグインの `register(ctx)`）は、プロバイダーの走査では
飛ばされます。そちらは `PluginManager` の担当です。壊れたエントリーポイントは
切り離され、警告としてログに出して飛ばされるだけで、ほかのプロバイダーの探索を
止めることはありません。

エントリーポイントの設定の全体は[Hermes のプラグインを作る](/hermes/docs/developer-guide/plugins/#distribute-via-pip)を参照してください。

## 関連ページ {#related-pages}

- [プロバイダーの実行時解決](/hermes/docs/developer-guide/provider-runtime/) — 解決の優先順位と、どの層がプロファイルのどこを読むか
- [プロバイダーを追加する](/hermes/docs/developer-guide/adding-providers/) — 新しい推論バックエンドを足すときの一連の確認事項（手早いプラグイン経路と、CLI と認証まで含めた完全な組み込みの両方を扱います）
- [メモリプロバイダーのプラグイン](/hermes/docs/developer-guide/memory-provider-plugin/)
- [コンテキストエンジンのプラグイン](/hermes/docs/developer-guide/context-engine-plugin/)
- [Python プラグインを書く](/hermes/docs/developer-guide/plugins/sdk-guide/) — プラグイン作りの全般
