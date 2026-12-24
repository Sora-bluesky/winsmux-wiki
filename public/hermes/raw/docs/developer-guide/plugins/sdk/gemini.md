---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Gemini ヘルパー"
description: "Python プラグイン SDK の Gemini ヘルパーです。"
upstream_path: developer-guide/plugins/sdk/gemini.md
upstream_blob: 3efd0a0a3075f635b7ecbb50126e0cedaf6f5e62
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/gemini
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## DEFAULT_GEMINI_BASE_URL {#default-gemini-base-url}

`from hermes_sdk.gemini import DEFAULT_GEMINI_BASE_URL`

```python
DEFAULT_GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta'
```

## GEMINI_DEFAULT_MAX_OUTPUT_TOKENS {#gemini-default-max-output-tokens}

`from hermes_sdk.gemini import GEMINI_DEFAULT_MAX_OUTPUT_TOKENS`

```python
GEMINI_DEFAULT_MAX_OUTPUT_TOKENS = 65535
```

## OUTPUT_BUDGET_HOP_TOKENS {#output-budget-hop-tokens}

`from hermes_sdk.gemini import OUTPUT_BUDGET_HOP_TOKENS`

```python
OUTPUT_BUDGET_HOP_TOKENS = 32768
```

## VERTEX_EXPRESS_BASE_URL {#vertex-express-base-url}

`from hermes_sdk.gemini import VERTEX_EXPRESS_BASE_URL`

```python
VERTEX_EXPRESS_BASE_URL = 'https://aiplatform.googleapis.com/v1beta1/publishers/google'
```

## bare_gemini_model_id {#bare_gemini_model_id}

アグリゲーター形式のモデル ID から、Gemini 自身のプロバイダー接頭辞を取り除きます。ネイティブの Gemini クライアントはこの ID をリクエスト URL に入れるため、モデルごとの思考ルールも同じ ID を見る必要があります。HTTP スタックを読み込まない軽いインポートなので、アプリの HTTP クライアントより先に読み込まれるプロバイダープラグインでも使えます。

`from hermes_sdk.gemini import bare_gemini_model_id`

```python
bare_gemini_model_id(model: Optional[str]) -> str
```

## build_gemini_thinking_config {#build_gemini_thinking_config}

Hermes/OpenRouter 形式の推論設定を、Gemini の thinkingConfig に変換します。

`from hermes_sdk.gemini import build_gemini_thinking_config`

```python
build_gemini_thinking_config(model: str, reasoning_config: dict | None) -> dict | None
```

## effective_gemini_max_output_tokens {#effective_gemini_max_output_tokens}

ネイティブの `maxOutputTokens` を決めます。上限が省略されているか無効な場合は、公表されている最大値を使います（Gemini は内部の低いデフォルト値で出力を打ち切るためです）。上限が明示されていても、思考が有効なときは最大値まで引き上げ、思考にトークンを使い切って回答が出なくなるのを防ぎます。

`from hermes_sdk.gemini import effective_gemini_max_output_tokens`

```python
effective_gemini_max_output_tokens(max_tokens: Optional[int], thinking_config: Any) -> int
```

## gemini_accepts_parameters_json_schema {#gemini_accepts_parameters_json_schema}

`FunctionDeclaration.parametersJsonSchema` は、generativelanguage の `v1beta` にだけ存在します（`v1` / `v1alpha` の content.proto にはありません）。ほかのバージョンや未知のプロキシには、従来の `parameters` のサブセットを使います。

`from hermes_sdk.gemini import gemini_accepts_parameters_json_schema`

```python
gemini_accepts_parameters_json_schema(base_url: str) -> bool
```

## gemini_requires_tool_call_ids {#gemini_requires_tool_call_ids}

Gemini 3 以降では、並列のツール呼び出しを再送したときに応答と正しく対応させるため、functionCall/functionResponse に明示的な ID が必要です。2.x はこのフィールドを拒否します。

`from hermes_sdk.gemini import gemini_requires_tool_call_ids`

```python
gemini_requires_tool_call_ids(model: str) -> bool
```

## gemini_sampling_deprecated {#gemini_sampling_deprecated}

Gemini 3.6 以降（Gemini 4 Argon を含む）は `temperature`/`top_p`/`top_k` を無視し、Google はこれらを削除する予定です。それより古い系統（2.x、3.0〜3.5）では引き続き使えます。

`from hermes_sdk.gemini import gemini_sampling_deprecated`

```python
gemini_sampling_deprecated(model: str) -> bool
```

## gemini_thinking_config {#gemini_thinking_config}

Hermes の推論設定に対応する、ネイティブ Gemini の `thinkingConfig`（camelCase）です。モデルがこのフィールドを受け付けない場合や、推論設定がない場合は `None` になります。ネイティブの Gemini 形式で通信するプロバイダープラグイン向けに公開しています。共通の effort の対応付けに `xhigh` への引き上げを加えたもので、`bare_gemini_model_id`（ネイティブクライアントが送る ID）をもとに判定します。リクエストの形式は呼び出し側が選びます。

`from hermes_sdk.gemini import gemini_thinking_config`

```python
gemini_thinking_config(model: Optional[str], reasoning_config: object) -> Optional[dict]
```

## gemini_top_thinking_level {#gemini_top_thinking_level}

`high` を超える effort について、対応するモデルでは `xhigh` を設定した `thinking_config` です（Gemini 4 以降の共通の対応付けは `high` で止まります）。gemini と vertex のプロファイルは、どちらも送信形式を組み立てる前にこれを適用します。

`from hermes_sdk.gemini import gemini_top_thinking_level`

```python
gemini_top_thinking_level(model: Optional[str], reasoning_config: object, thinking_config: dict) -> dict
```

## gemini_uses_thinking_level {#gemini_uses_thinking_level}

Gemini 3 とそれ以降のすべての世代は、列挙値の `thinkingLevel` で思考を制御します（そこでは `thinkingBudget` は非推奨です）。`gemini-*-latest` のエイリアスも同じです。Google はこのエイリアスの中身を、各種類の最新リリースへ随時差し替えます。

`from hermes_sdk.gemini import gemini_uses_thinking_level`

```python
gemini_uses_thinking_level(model: str) -> bool
```

## gemini_version {#gemini_version}

Gemini のモデル ID を (メジャー, マイナー) で表します。`gemini-4-argon` や、`gemini-helium` のようにバージョン番号のない Gemini 4 以降の ID は (4, 0)、`google/gemini-3.8-flash` は (3, 8) になります。Gemini 以外のモデルと、バージョン番号のない従来の ID や指す先が変わる ID（`gemini-flash-latest`、`gemini-exp-1206`）は (0, 0) です。

`from hermes_sdk.gemini import gemini_version`

```python
gemini_version(model: str) -> tuple[int, int]
```

## is_gemini_openai_compat_base_url {#is_gemini_openai_compat_base_url}

Google AI Studio の OpenAI 互換サブパス `…/openai` であれば True です。

`from hermes_sdk.gemini import is_gemini_openai_compat_base_url`

```python
is_gemini_openai_compat_base_url(base_url: Any) -> bool
```

## is_gemini_studio_base_url {#is_gemini_studio_base_url}

Google AI Studio（generativelanguage）のホスト名と完全に一致する場合だけ True です。

`from hermes_sdk.gemini import is_gemini_studio_base_url`

```python
is_gemini_studio_base_url(base_url: Any) -> bool
```

## is_native_gemini_base_url {#is_native_gemini_base_url}

エンドポイントが（`/openai` ではなく）Gemini のネイティブ REST API を使う場合に True です。

`from hermes_sdk.gemini import is_native_gemini_base_url`

```python
is_native_gemini_base_url(base_url: str) -> bool
```

## is_vertex_express_base_url {#is_vertex_express_base_url}

API キーを使ってネイティブ API で通信する aiplatform のホストかどうかを示します。対象は、express のそのままの形か、`…/projects/{p}/locations/{l}` の形です。後者を使うと、`global` でだけ提供されるモデル（Gemini 4）に接続できます。OAuth を使う Vertex プロバイダーの `…/endpoints/openapi` は OpenAI 互換なので、ネイティブのアダプターに渡してはいけません。

`from hermes_sdk.gemini import is_vertex_express_base_url`

```python
is_vertex_express_base_url(base_url: str) -> bool
```

## normalize_gemini_base_url {#normalize_gemini_base_url}

API バージョンの部分が必ず含まれる、Gemini ネイティブのベース URL です。Google 自身のクライアントはベース URL をホストのルートとして扱い、バージョンを自分で付け足します。そのため、ユーザーは `GEMINI_BASE_URL`（または `http://localhost:4000/gemini` のようなプロキシのルート）をその形で設定します。一方、Hermes のリクエスト組み立て処理は `{base}/models/{model}:generateContent` を前提としているため、`/v1beta` がないと必ず 404 になります。末尾のスラッシュと `/openai` は取り除き、既存のバージョン部分（`v1`、`v1beta`、`v1alpha` など）は残します。入力が空なら `DEFAULT_GEMINI_BASE_URL` を返します。調べるのはパスの最後の部分だけなので、`.../v1beta/extra` にも `/v1beta` が付け足されます。この関数は経路を決めるものではありません（`is_native_gemini_base_url` を参照）。

`from hermes_sdk.gemini import normalize_gemini_base_url`

```python
normalize_gemini_base_url(base_url: Optional[str]) -> str
```

## normalize_gemini_thinking_config {#normalize_gemini_thinking_config}

camelCase または snake_case で書かれた Gemini の思考設定の辞書を、ネイティブの camelCase にそろえます。

`from hermes_sdk.gemini import normalize_gemini_thinking_config`

```python
normalize_gemini_thinking_config(config: Any) -> Optional[dict[str, Any]]
```

## output_budget_hops {#output_budget_hops}

`max_output_tokens` に対するホップ数の上限です。1回のリクエストに収まる場合は 1 になります。

`from hermes_sdk.gemini import output_budget_hops`

```python
output_budget_hops(max_output_tokens: Any) -> int
```

## output_budget_stale_multiplier {#output_budget_stale_multiplier}

`extra_body.max_output_tokens` を持つ非ストリーミングのリクエストで、無応答とみなすまでのタイムアウトに掛ける倍率です。

`from hermes_sdk.gemini import output_budget_stale_multiplier`

```python
output_budget_stale_multiplier(api_payload: Any) -> int
```

## snake_case_gemini_thinking_config {#snake_case_gemini_thinking_config}

Gemini の思考設定のキーを、OpenAI 互換のフィールド名に変換します。

`from hermes_sdk.gemini import snake_case_gemini_thinking_config`

```python
snake_case_gemini_thinking_config(config: dict | None) -> dict | None
```

## thinking_requests_output_headroom {#thinking_requests_output_headroom}

Gemini が思考に出力トークンを使う場合に True です。思考のトークンは `maxOutputTokens` から差し引かれるため、全体の上限が 4096 や 16384 だと、高い思考レベルだけで使い切ってしまうことがあります（`finishReason=MAX_TOKENS` となり、回答は出ません）。

`from hermes_sdk.gemini import thinking_requests_output_headroom`

```python
thinking_requests_output_headroom(thinking_config: Any) -> bool
```
