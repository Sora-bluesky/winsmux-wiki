---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "ミドルウェア"
description: "Python プラグイン SDK のミドルウェアです。"
upstream_path: developer-guide/plugins/sdk/middleware.md
upstream_blob: 273add9c7be1a444fc95dbd6286b2e7d3270cb68
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/middleware
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

リクエストの書き換えと実行のラッパーを、登録順に同期的に処理します。

リクエストのハンドラーは (ctx, event) を受け取ります。実行のハンドラーは、1回だけ使える
next_call も受け取ります。プロバイダーが所有するストリームもそのまま保つには、next_call が返した Forward そのものを返してください。

`ModelOutput` を除くすべてのイベントには、`present` と `empty_ids` もあります。[`Event`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#event) も参照してください。

## BlockRequest {#block-request}

このモデルリクエストを、フォールバックも含め、プロバイダーへの試行が始まる前に拒否します。

`from hermes_sdk.middleware import BlockRequest`

```python
BlockRequest(message: str)
```

## DownstreamFailed {#downstream-failed}

実行が失敗しました。Hermes が保持するのは元の例外であり、通信用のコピーではありません。

`from hermes_sdk.middleware import DownstreamFailed`

```python
class DownstreamFailed(Exception): ...
```

## Effort {#effort}

リクエストで指定できる推論レベルです。

`from hermes_sdk.middleware import Effort`

```python
Effort = Literal['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']
```

## EffortCarrier {#effort-carrier}

推論レベルを保持するリクエストのフィールドです。

`from hermes_sdk.middleware import EffortCarrier`

```python
EffortCarrier = Literal['reasoning_effort', 'reasoning', 'output_config', 'extra_body.reasoning_effort', 'extra_body.reasoning']
```

## EffortEdit {#effort-edit}

推論レベルを保持するフィールド1つについて、effort を設定または削除します。None を指定すると effort のキーを削除します。

現在のリクエストに合わせるには、carrier を省略します。enabled に対応しているのは、入れ子の reasoning だけです。

`from hermes_sdk.middleware import EffortEdit`

```python
EffortEdit(effort: Effort | None, carrier: EffortCarrier | None = None, enabled: bool | None = None)
```

[`Effort`](/hermes/docs/developer-guide/plugins/sdk/middleware/#effort)、[`EffortCarrier`](/hermes/docs/developer-guide/plugins/sdk/middleware/#effort-carrier) も参照してください。

## Forward {#forward}

元のオブジェクトから切り離された、結果のビューです。元のオブジェクトをそのまま渡すには、このインスタンスを返します。

`from hermes_sdk.middleware import Forward`

```python
Forward(value: Json | Unavailable, lossy: bool = False)
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json)、[`Unavailable`](/hermes/docs/developer-guide/plugins/sdk/middleware/#unavailable) も参照してください。

## Middleware {#middleware}

Plugin.middleware に渡す、型付きの登録先です。

`from hermes_sdk.middleware import Middleware`

```python
Middleware(name: str, event: type[ToolRequest | ModelRequest], execution: bool)
```

[`ToolRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#tool-request)、[`ModelRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#model-request) も参照してください。

## MiddlewareContext {#middleware-context}

この呼び出しを受け取るプラグインと、呼び出し元のセッションです。

`from hermes_sdk.middleware import MiddlewareContext`

```python
MiddlewareContext(plugin_id: str, session: SessionService, services: Services)
```

[`SessionService`](/hermes/docs/developer-guide/plugins/sdk/services/#session-service)、[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。

## ModelExecution {#model-execution}

実際に行われるモデルへの試行1回分です。リクエストの書き換えの記録も含みます。

`from hermes_sdk.middleware import ModelExecution`

```python
ModelExecution(
    *,
    request: Arguments,
    original_request: Arguments,
    has_private_fields: bool = False,
    route_locality: Literal['loopback', 'private', 'remote'] | None = None,
    effort_carrier: EffortCarrier | None = None,
    effort: str | None = None,
    reasoning_enabled: bool | None = None,
    base_url: str | None = None,
    task_id: TaskId | None = None,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    api_request_id: ApiRequestId | None = None,
    platform: str | None = None,
    model: str | None = None,
    provider: str | None = None,
    api_mode: str | None = None,
    api_call_count: int | None = None,
    middleware_trace: list[Arguments] | None = None,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`EffortCarrier`](/hermes/docs/developer-guide/plugins/sdk/middleware/#effort-carrier)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id) も参照してください。

## ModelRequest {#model-request}

編集できるモデルのフィールドだけを含みます。トランスポートのオプションとクライアントは Hermes の中にとどまります。

`base_url` は、ローカルのモデルルートを示します。認証情報、クエリ、フラグメントは含みません。
リモートのルートでは、URL は見えません。

`from hermes_sdk.middleware import ModelRequest`

```python
ModelRequest(
    *,
    request: Arguments,
    original_request: Arguments,
    has_private_fields: bool = False,
    route_locality: Literal['loopback', 'private', 'remote'] | None = None,
    effort_carrier: EffortCarrier | None = None,
    effort: str | None = None,
    reasoning_enabled: bool | None = None,
    base_url: str | None = None,
    task_id: TaskId | None = None,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    api_request_id: ApiRequestId | None = None,
    platform: str | None = None,
    model: str | None = None,
    provider: str | None = None,
    api_mode: str | None = None,
    api_call_count: int | None = None,
    middleware_trace: list[Arguments] | None = None,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`EffortCarrier`](/hermes/docs/developer-guide/plugins/sdk/middleware/#effort-carrier)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id) も参照してください。

## Next {#next}

この呼び出しの残りの処理を1回だけ実行します。必要に応じて、見えている入力を置き換えられます。

`from hermes_sdk.middleware import Next`

```python
class Next(Protocol): ...
```

### Next.__call__ {#next-call}

呼び出しを続行します。`None` なら現在の入力をそのまま使い、マッピングを渡すと、見えているすべてのフィールドを置き換えます。

```python
Next.__call__(replacement: Mapping[str, InputJson] | None = None, /) -> Forward
```

[`InputJson`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#input-json)、[`Forward`](/hermes/docs/developer-guide/plugins/sdk/middleware/#forward) も参照してください。

## ReplaceArgs {#replace-args}

検証と承認の前に、ツールの引数オブジェクト全体を置き換えます。

`from hermes_sdk.middleware import ReplaceArgs`

```python
ReplaceArgs(
    args: Mapping[str, InputJson],
    *,
    source: str | None = None,
    reason: str | None = None,
    name: str | None = None,
)
```

[`InputJson`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#input-json) も参照してください。

## ReplaceRequest {#replace-request}

非公開のトランスポートのオプションを保ったまま、見えているモデルのフィールドを置き換えます。

ローカルのモデルルートでは、`extra_headers` で `x-initiator`（`user` または `agent`）、
`x-hermes-request-id`（この API リクエストの ID）、`x-<router>-client`（`hermes`）、
`x-<router>-session-id`（このセッションの ID）を追加できます。プラグイン自身の `x-<namespace>-client`、
`-session`、`-turn`、`-request-id` のタグは、新しい値が Hermes の現在の帰属情報と一致する場合に、
古い値を置き換えられます。それ以外の既存のヘッダーは、既存の値が優先されます。

`from hermes_sdk.middleware import ReplaceRequest`

```python
ReplaceRequest(
    request: Mapping[str, InputJson],
    reasoning: EffortEdit | None = None,
    *,
    source: str | None = None,
    reason: str | None = None,
    name: str | None = None,
)
```

[`InputJson`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#input-json)、[`EffortEdit`](/hermes/docs/developer-guide/plugins/sdk/middleware/#effort-edit) も参照してください。

## Return {#return}

ツールの結果を差し替えます。先にツールを実行してもしなくてもかまいません。

`from hermes_sdk.middleware import Return`

```python
Return(value: InputJson)
```

[`InputJson`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#input-json) も参照してください。

## ToolExecution {#tool-execution}

ツールの認可と実行の連鎖を通る、1回のディスパッチです。

`from hermes_sdk.middleware import ToolExecution`

```python
ToolExecution(
    *,
    tool_name: str,
    args: Arguments,
    task_id: TaskId | None = None,
    session_id: SessionId | None = None,
    tool_call_id: ToolCallId | None = None,
    turn_id: TurnId | None = None,
    api_request_id: ApiRequestId | None = None,
    conversation_id: ConversationId | None = None,
    middleware_trace: list[Arguments] | None = None,
    original_args: Arguments,
    route: str | None = None,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id) も参照してください。

## ToolRequest {#tool-request}

チェック前の実際に使われる引数です。モデルが出した元の引数も併せて持ちます。

`from hermes_sdk.middleware import ToolRequest`

```python
ToolRequest(
    *,
    tool_name: str,
    args: Arguments,
    task_id: TaskId | None = None,
    session_id: SessionId | None = None,
    tool_call_id: ToolCallId | None = None,
    turn_id: TurnId | None = None,
    api_request_id: ApiRequestId | None = None,
    conversation_id: ConversationId | None = None,
    middleware_trace: list[Arguments] | None = None,
    original_args: Arguments,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id) も参照してください。

## Unavailable {#unavailable}

中身の見えない結果です。そのまま渡すことはできますが、内容を調べることはできません。

`from hermes_sdk.middleware import Unavailable`

```python
Unavailable()
```

## llm_execution {#llm_execution}

モデルへの試行をラップし、プロバイダーが所有する応答を変更せずに渡します。

`from hermes_sdk.middleware import llm_execution`

`@plugin.middleware(llm_execution)` で登録します。

```python
llm_execution: Middleware[Callable[[MiddlewareContext, ModelExecution, Next], Forward]] = Middleware('llm_execution', ModelExecution, True)
```

[`Middleware`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware)、[`MiddlewareContext`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware-context)、[`ModelExecution`](/hermes/docs/developer-guide/plugins/sdk/middleware/#model-execution)、[`Next`](/hermes/docs/developer-guide/plugins/sdk/middleware/#next)、[`Forward`](/hermes/docs/developer-guide/plugins/sdk/middleware/#forward) も参照してください。

## llm_request {#llm_request}

見えているモデルの入力を書き換えるか、リクエストをブロックします。何もしない場合は None を返します。

`from hermes_sdk.middleware import llm_request`

`@plugin.middleware(llm_request)` で登録します。

```python
llm_request: Middleware[Callable[[MiddlewareContext, ModelRequest], BlockRequest | ReplaceRequest | None]] = Middleware('llm_request', ModelRequest, False)
```

[`Middleware`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware)、[`MiddlewareContext`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware-context)、[`ModelRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#model-request)、[`BlockRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#block-request)、[`ReplaceRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#replace-request) も参照してください。

## tool_execution {#tool_execution}

ツールのディスパッチをラップするか、差し替えます。

`from hermes_sdk.middleware import tool_execution`

`@plugin.middleware(tool_execution)` で登録します。

```python
tool_execution: Middleware[Callable[[MiddlewareContext, ToolExecution, Next], Forward | Return]] = Middleware('tool_execution', ToolExecution, True)
```

[`Middleware`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware)、[`MiddlewareContext`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware-context)、[`ToolExecution`](/hermes/docs/developer-guide/plugins/sdk/middleware/#tool-execution)、[`Next`](/hermes/docs/developer-guide/plugins/sdk/middleware/#next)、[`Forward`](/hermes/docs/developer-guide/plugins/sdk/middleware/#forward)、[`Return`](/hermes/docs/developer-guide/plugins/sdk/middleware/#return) も参照してください。

## tool_request {#tool_request}

ポリシーのチェック前に引数を書き換えます。何もしない場合は None を返します。

`from hermes_sdk.middleware import tool_request`

`@plugin.middleware(tool_request)` で登録します。

```python
tool_request: Middleware[Callable[[MiddlewareContext, ToolRequest], ReplaceArgs | None]] = Middleware('tool_request', ToolRequest, False)
```

[`Middleware`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware)、[`MiddlewareContext`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware-context)、[`ToolRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#tool-request)、[`ReplaceArgs`](/hermes/docs/developer-guide/plugins/sdk/middleware/#replace-args) も参照してください。
