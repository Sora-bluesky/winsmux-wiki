---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "フックのイベントと結果"
description: "Python プラグイン SDK のフックのイベントと結果です。"
upstream_path: developer-guide/plugins/sdk/hook-types.md
upstream_blob: c4db89dbed37e34ecbd242074d1124eef8101a89
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/hook-types
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

`ModelOutput` 以外のすべてのイベントには、`present` と `empty_ids` もあります。[`Event`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#event) も参照してください。

## ModelOutput {#model-output}

Hermes がそのターンの返信として保存する前の、アシスタントの返信です。

`from hermes_sdk import ModelOutput` または `from hermes_sdk.hooks import ModelOutput`

```python
ModelOutput(
    response_text: str,
    session_id: str,
    model: str,
    platform: str,
    turn_id: str | None,
)
```

## AddContext {#add-context}

このターンのユーザーメッセージの末尾に `text` を追加します。システムプロンプトは変わりません。

`from hermes_sdk.hooks import AddContext`

```python
AddContext(text: str)
```

## Admitted {#admitted}

認可済みで、これからエージェントのターンを開始するメッセージです。

`from hermes_sdk.hooks import Admitted`

```python
Admitted(
    *,
    session_key: SessionKey,
    platform: str,
    source_view: Arguments,
    message_id: str | int | None = None,
    text: str,
)
```

[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## Allow {#allow}

受信したメッセージを通し、通常の認可チェックへ進めます。

`from hermes_sdk.hooks import Allow`

```python
Allow()
```

## ApiFailed {#api-failed}

失敗したモデルの試行です。エラーと再試行の状態を含みます。

`from hermes_sdk.hooks import ApiFailed`

```python
ApiFailed(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    base_url: str | None = None,
    api_request_id: ApiRequestId | None = None,
    provider: str,
    api_mode: str | None = None,
    api_call_count: int,
    started_at: int | float,
    ended_at: int | float,
    api_duration: int | float,
    status_code: int | None = None,
    retry_count: int | None = None,
    max_retries: int | None = None,
    retryable: bool | None = None,
    reason: str | None = None,
    error: Arguments,
    request_preview: Arguments | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## ApiReceived {#api-received}

モデルの応答です。所要時間、使用量、費用を含みます。

`from hermes_sdk.hooks import ApiReceived`

```python
ApiReceived(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    base_url: str | None = None,
    api_request_id: ApiRequestId | None = None,
    provider: str,
    api_mode: str | None = None,
    api_call_count: int,
    started_at: int | float,
    ended_at: int | float,
    first_chunk_at: int | float | None = None,
    api_duration: int | float,
    finish_reason: str | None = None,
    message_count: int,
    response_model: str | None = None,
    response_preview: Arguments | None = None,
    usage: Arguments | None = None,
    cost: UsageCost | None = None,
    context_length: int | None = None,
    assistant_message: Arguments,
    assistant_content_chars: int,
    assistant_tool_call_count: int,
    moa_references: Json = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`UsageCost`](/hermes/docs/developer-guide/plugins/sdk/models/#usage-cost)、[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

## ApiRequestId {#api-request-id}

ターン内の1回のモデルリクエストを識別します。

`from hermes_sdk.hooks import ApiRequestId`

```python
ApiRequestId = NewType('ApiRequestId', str)
```

## ApiSending {#api-sending}

これから送信されるモデルリクエストです。生のメッセージより、無害化済みの `request_preview` を使うことをおすすめします。

`from hermes_sdk.hooks import ApiSending`

```python
ApiSending(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    base_url: str | None = None,
    api_request_id: ApiRequestId | None = None,
    provider: str,
    api_mode: str | None = None,
    api_call_count: int,
    started_at: int | float,
    user_message: Json,
    conversation_history: list[Json],
    retry_count: int,
    request_messages: list[Json],
    system_prompt: Json = None,
    message_count: int,
    tool_count: int,
    approx_input_tokens: int,
    request_char_count: int,
    max_tokens: int | None = None,
    middleware_trace: list[Arguments] | None = None,
    request_preview: Arguments | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## Approval {#approval}

承認のイベントに共通するフィールドです。

`from hermes_sdk.hooks import Approval`

```python
Approval(
    *,
    session_key: SessionKey | None = None,
    surface: str,
    command: str,
    description: str | None = None,
    pattern_key: str | None = None,
    pattern_keys: list[str] | None = None,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    tool_call_id: ToolCallId | None = None,
    tool_name: str | None = None,
    coalesced: bool | None = None,
    request_id: RequestId | None = None,
)
```

[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`RequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-id) も参照してください。

## ApprovalReported {#approval-reported}

承認がどう終わったかを示します。`choice` には、判断の結果か、`timeout` などの失敗が入ります。

`from hermes_sdk.hooks import ApprovalReported`

```python
ApprovalReported(
    *,
    session_key: SessionKey | None = None,
    surface: str,
    command: str,
    description: str | None = None,
    pattern_key: str | None = None,
    pattern_keys: list[str] | None = None,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    tool_call_id: ToolCallId | None = None,
    tool_name: str | None = None,
    coalesced: bool | None = None,
    request_id: RequestId | None = None,
    choice: str,
    decided_by: str | None = None,
    cancelled: Json = None,
)
```

[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`RequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-id)、[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

## ApprovalRequested {#approval-requested}

Hermes がこれから求める承認です。

`from hermes_sdk.hooks import ApprovalRequested`

```python
ApprovalRequested(
    *,
    session_key: SessionKey | None = None,
    surface: str,
    command: str,
    description: str | None = None,
    pattern_key: str | None = None,
    pattern_keys: list[str] | None = None,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    tool_call_id: ToolCallId | None = None,
    tool_name: str | None = None,
    coalesced: bool | None = None,
    request_id: RequestId | None = None,
)
```

[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`RequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-id) も参照してください。

## Arguments {#arguments}

ツールの引数などを表す JSON オブジェクトです。

`from hermes_sdk.hooks import Arguments`

```python
Arguments: TypeAlias = dict[str, Json]
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

## Attempt {#attempt}

モデルの試行です。ベース URL が公開されるのはローカルのモデル経路だけで、クエリとフラグメントは含まれません。

`from hermes_sdk.hooks import Attempt`

```python
Attempt(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    base_url: str | None = None,
    api_request_id: ApiRequestId | None = None,
    provider: str,
    api_mode: str | None = None,
    api_call_count: int,
    started_at: int | float,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id) も参照してください。

## Aux {#aux}

補助モデルのイベントに共通するフィールドです。`aux_task` は、どの付随タスクかを示します。

`from hermes_sdk.hooks import Aux`

```python
Aux(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    base_url: str | None = None,
    api_request_id: ApiRequestId | None = None,
    provider: str,
    api_mode: str | None = None,
    api_call_count: int,
    started_at: int | float,
    aux_task: str,
    retry_count: int,
    streaming: bool,
    message_count: int,
    plugin_id: PluginId | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`PluginId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#plugin-id) も参照してください。

## AuxFinished {#aux-finished}

応答を返したか、例外を送出した補助モデルの試行です。

`from hermes_sdk.hooks import AuxFinished`

```python
AuxFinished(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    base_url: str | None = None,
    api_request_id: ApiRequestId | None = None,
    provider: str,
    api_mode: str | None = None,
    api_call_count: int,
    started_at: int | float,
    aux_task: str,
    retry_count: int,
    streaming: bool,
    message_count: int,
    plugin_id: PluginId | None = None,
    ended_at: int | float,
    api_duration: int | float,
    error: str | None = None,
    error_type: str | None = None,
    finish_reason: str | None = None,
    response_model: str | None = None,
    usage: Arguments | None = None,
    cost: UsageCost | None = None,
    response_preview: Arguments | None = None,
    assistant_content_chars: int,
    assistant_tool_call_count: int,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`PluginId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#plugin-id)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`UsageCost`](/hermes/docs/developer-guide/plugins/sdk/models/#usage-cost) も参照してください。

## AuxSending {#aux-sending}

これから送信される補助モデルのリクエストです。

`from hermes_sdk.hooks import AuxSending`

```python
AuxSending(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    base_url: str | None = None,
    api_request_id: ApiRequestId | None = None,
    provider: str,
    api_mode: str | None = None,
    api_call_count: int,
    started_at: int | float,
    aux_task: str,
    retry_count: int,
    streaming: bool,
    message_count: int,
    plugin_id: PluginId | None = None,
    request_messages: list[Json],
    system_prompt: Json = None,
    tool_count: int,
    approx_input_tokens: int,
    request_char_count: int,
    max_tokens: int | None = None,
    request_preview: Arguments | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`PluginId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#plugin-id)、[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## BackgroundReview {#background-review}

これから実行される自動レビューです。レビュー自身のモデルと、親のモデルを含みます。

`from hermes_sdk.hooks import BackgroundReview`

```python
BackgroundReview(
    *,
    model: str | None,
    provider: str | None,
    routed: bool,
    parent_model: str | None,
    parent_provider: str | None,
    review_memory: bool,
    session_id: SessionId | None = None,
    platform: str | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id) も参照してください。

## BlockTurn {#block-turn}

モデルへリクエストを送る前にターンを終わらせ、`message` を返信として表示します。

`from hermes_sdk.hooks import BlockTurn`

```python
BlockTurn(message: str)
```

## Call {#call}

ツール呼び出しのイベントに共通するフィールドです。

`from hermes_sdk.hooks import Call`

```python
Call(
    *,
    tool_name: str,
    args: Arguments,
    task_id: TaskId | None = None,
    session_id: SessionId | None = None,
    tool_call_id: ToolCallId | None = None,
    turn_id: TurnId | None = None,
    api_request_id: ApiRequestId | None = None,
    conversation_id: ConversationId | None = None,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id) も参照してください。

## Child {#child}

サブエージェントのイベントに共通するフィールドです。

`from hermes_sdk.hooks import Child`

```python
Child(
    *,
    parent_session_id: SessionId | None = None,
    parent_turn_id: TurnId | None = None,
    child_session_id: SessionId | None = None,
    child_role: str | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id) も参照してください。

## ChildFinished {#child-finished}

終了した子エージェントの要約、状態、ツール呼び出しです。

`from hermes_sdk.hooks import ChildFinished`

```python
ChildFinished(
    *,
    parent_session_id: SessionId | None = None,
    parent_turn_id: TurnId | None = None,
    child_session_id: SessionId | None = None,
    child_role: str | None = None,
    child_summary: Json = None,
    child_status: str | None = None,
    tool_call_history: list[Arguments],
    duration_ms: int | float,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## ChildRequested {#child-requested}

これから目標に取りかかる子エージェントです。

`from hermes_sdk.hooks import ChildRequested`

```python
ChildRequested(
    *,
    parent_session_id: SessionId | None = None,
    parent_turn_id: TurnId | None = None,
    child_session_id: SessionId | None = None,
    child_role: str | None = None,
    parent_subagent_id: SubagentId | None = None,
    child_subagent_id: SubagentId,
    child_goal: str,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`SubagentId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#subagent-id) も参照してください。

## ClarifyQuestion {#clarify-question}

確認プロンプトに含まれる質問1つを、相手に見えるとおりに表したものです。秘密の値は伏せられます。

`from hermes_sdk.hooks import ClarifyQuestion`

```python
class ClarifyQuestion(TypedDict):
    id: str
    question: str
    choices: list[str]
    multi_select: bool
```

## Classification {#classification}

失敗したモデル呼び出しの処理を引き受け、Hermes の回復方法を上書きします。`None` にしたフィールドは既定のままです。

`from hermes_sdk.hooks import Classification`

```python
Classification(
    reason: FailoverReason,
    retryable: bool | None = None,
    should_compress: bool | None = None,
    should_rotate_credential: bool | None = None,
    should_fallback: bool | None = None,
    message: str | None = None,
    error_context: Mapping[str, InputJson] | None = None,
)
```

[`FailoverReason`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#failover-reason)、[`InputJson`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#input-json) も参照してください。

## ClassifyFailure {#classify-failure}

失敗したモデル呼び出しのエラーを解析したものです。メッセージと本文には、プロバイダーのデータが伏せられないまま含まれることがあります。

`from hermes_sdk.hooks import ClassifyFailure`

```python
ClassifyFailure(
    *,
    provider: str,
    model: str,
    status_code: int | None = None,
    error_type: str,
    error_code: str,
    message: str,
    body_preview: Arguments,
    approx_tokens: int,
    context_length: int,
    num_messages: int,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## CloseReason {#close-reason}

セッションが閉じた理由です。ホストプロセスが終了する、ユーザーが新しいセッションを開始した、
ホストが使われていないセッションを回収した、それ以外の理由で閉じた（閲覧側が閉じた、
通信が切れた、再開したセッションに置き換わった）のいずれかです。

`from hermes_sdk.hooks import CloseReason`

```python
CloseReason: TypeAlias = Literal['shutdown', 'new_session', 'expired', 'closed']
```

## CommandSeen {#command-seen}

認識されたスラッシュコマンドと、加工前の引数です。

`from hermes_sdk.hooks import CommandSeen`

```python
CommandSeen(
    *,
    surface: str,
    command: str,
    alias_used: str,
    args_raw: str,
    session_key: SessionKey | None = None,
    platform: str | None = None,
)
```

[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key) も参照してください。

## Compacted {#compacted}

確定した圧縮です。分かる場合はトークン数も含みます。

`from hermes_sdk.hooks import Compacted`

```python
Compacted(
    *,
    session_id: SessionId,
    old_session_id: SessionId | None = None,
    kind: str | None = None,
    reason: str | None = None,
    before_tokens: int | None = None,
    after_tokens: int | None = None,
    messages_removed: int | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id) も参照してください。

## ContinueTurn {#continue-turn}

`message` を次の指示として、ターンを続けます。

`from hermes_sdk.hooks import ContinueTurn`

```python
ContinueTurn(message: str)
```

## ConversationId {#conversation-id}

会話の最初のセッション ID です。圧縮されても変わらず、委任先の子エージェントとも共有されます。

`from hermes_sdk.hooks import ConversationId`

```python
ConversationId = NewType('ConversationId', str)
```

## CuratorFinished {#curator-finished}

完了したキュレーターの処理1回分です。

`from hermes_sdk.hooks import CuratorFinished`

```python
CuratorFinished(*, dry_run: bool)
```

## DispatchTick {#dispatch-tick}

ディスパッチャーの処理1回分です。`outcome` は `ok`、`idle`、`skipped_locked` のいずれかです。

`from hermes_sdk.hooks import DispatchTick`

```python
DispatchTick(
    *,
    profile_name: str,
    board: str | None = None,
    dry_run: bool,
    outcome: str,
    result: Arguments,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## Event {#event}

`ModelOutput` 以外のフックイベントの基底です。

`present` には、ホストが渡したフィールドの名前が入ります。そのため、省略されたフィールドと null のフィールドを区別できます。
`empty_ids` には、空文字列で届き、`None` として読み取られる ID フィールドの名前が入ります。

`from hermes_sdk.hooks import Event`

```python
Event(*, present: frozenset[str] = frozenset(), empty_ids: frozenset[str] = frozenset())
```

## FailoverReason {#failover-reason}

モデル呼び出しが失敗した理由です。Hermes はこれをもとに、再試行、圧縮、ローテーション、フォールバックのどれを行うかを選びます。

`from hermes_sdk.hooks import FailoverReason`

```python
class FailoverReason(StrEnum):
    auth = 'auth'
    auth_permanent = 'auth_permanent'
    billing = 'billing'
    rate_limit = 'rate_limit'
    upstream_rate_limit = 'upstream_rate_limit'
    upstream_blocked = 'upstream_blocked'
    region_blocked = 'region_blocked'
    overloaded = 'overloaded'
    server_error = 'server_error'
    timeout = 'timeout'
    ssl_cert_verification = 'ssl_cert_verification'
    context_overflow = 'context_overflow'
    payload_too_large = 'payload_too_large'
    image_too_large = 'image_too_large'
    image_corrupt = 'image_corrupt'
    too_many_images = 'too_many_images'
    model_not_found = 'model_not_found'
    provider_policy_blocked = 'provider_policy_blocked'
    data_policy_denied = 'data_policy_denied'
    content_policy_blocked = 'content_policy_blocked'
    guardrail_blocked = 'guardrail_blocked'
    model_entitlement = 'model_entitlement'
    incomplete_response = 'incomplete_response'
    format_error = 'format_error'
    role_alternation = 'role_alternation'
    invalid_encrypted_content = 'invalid_encrypted_content'
    multimodal_tool_content_unsupported = 'multimodal_tool_content_unsupported'
    reasoning_mandatory = 'reasoning_mandatory'
    reasoning_configuration = 'reasoning_configuration'
    thinking_signature = 'thinking_signature'
    long_context_tier = 'long_context_tier'
    oauth_long_context_beta_forbidden = 'oauth_long_context_beta_forbidden'
    llama_cpp_grammar_pattern = 'llama_cpp_grammar_pattern'
    unknown = 'unknown'
```

## GatewayAction {#gateway-action}

`gateway.before_dispatch` が受け付ける応答です。

`from hermes_sdk.hooks import GatewayAction`

```python
GatewayAction: TypeAlias = Skip | RewriteText | Allow
```

[`Skip`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#skip)、[`RewriteText`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#rewrite-text)、[`Allow`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#allow) も参照してください。

## Handled {#handled}

エージェントのターンを実行せずに、メッセージを処理済みにします。`reply` が空でなければ送信されます。

`from hermes_sdk.hooks import Handled`

```python
Handled(reply: str | None = None)
```

## Hook {#hook}

型付きの購読ターゲットです。ネイティブのフック名は、公開するマニフェストに書きます。

`from hermes_sdk.hooks import Hook`

```python
Hook(
    name: str,
    event: type[_E_co],
    actions: tuple[type, ...] = (),
    phase: Literal['observe', 'transform', 'edit', 'decide'] = 'observe',
)
```

### Hook.snapshot {#hook-snapshot}

ホストのネイティブなフックのペイロードから、型付きのイベントを組み立てます。

```python
Hook.snapshot(payload: dict[str, object]) -> _E_co
```

### Hook.restore {#hook-restore}

切り離されたイベントを、転送後に組み立て直します。フィールドの欠落と空の ID はそのまま保たれます。

```python
Hook.restore(data: dict[str, object]) -> _E_co
```

## HumanWaitEnded {#human-wait-ended}

終了した待機と、その `outcome` です。相手が入力した内容は決して含みません。

`from hermes_sdk.hooks import HumanWaitEnded`

```python
HumanWaitEnded(
    *,
    request_id: RequestId,
    kind: str,
    session_id: SessionId | None = None,
    session_key: SessionKey | None = None,
    platform: str | None = None,
    prompt: str,
    questions: list[ClarifyQuestion] | None = None,
    outcome: str,
)
```

[`RequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key)、[`ClarifyQuestion`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#clarify-question) も参照してください。

## HumanWaitStarted {#human-wait-started}

これから始まる、人の応答を待つ処理です。

`from hermes_sdk.hooks import HumanWaitStarted`

```python
HumanWaitStarted(
    *,
    request_id: RequestId,
    kind: str,
    session_id: SessionId | None = None,
    session_key: SessionKey | None = None,
    platform: str | None = None,
    prompt: str,
    questions: list[ClarifyQuestion] | None = None,
)
```

[`RequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key)、[`ClarifyQuestion`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#clarify-question) も参照してください。

## Inbound {#inbound}

ゲートウェイに届いた、受け入れ前のメッセージです。

`from hermes_sdk.hooks import Inbound`

```python
Inbound(
    *,
    ingress_variant: Literal['messaging', 'producer', 'unknown'],
    source_view: Arguments,
    message_id: str | int | None = None,
    text: str,
    kind: str | None = None,
    media_descriptors: list[str] | None = None,
    reply_ref: str | int | None = None,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## InputJson {#input-json}

プラグインが返せる JSON の値です。タプルと読み取り専用のマッピングも使えます。

`from hermes_sdk.hooks import InputJson`

```python
InputJson: TypeAlias = bool | int | float | str | None | list['InputJson'] | tuple['InputJson', ...] | Mapping[str, 'InputJson']
```

## InterimMessage {#interim-message}

最終的な返信の前に表示される、アシスタントのテキストです。

`from hermes_sdk.hooks import InterimMessage`

```python
InterimMessage(
    *,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    iteration: int,
    model: str | None = None,
    provider: str | None = None,
    surface: str | None = None,
    text: str,
    already_streamed: bool,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id) も参照してください。

## InterruptedCleanup {#interrupted-cleanup}

中断による終了で、ターン ID も終了理由も渡されなかった `TurnEnded` です。

`from hermes_sdk.hooks import InterruptedCleanup`

```python
InterruptedCleanup(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    completed: bool | None = None,
    failed: bool | None = None,
    interrupted: bool | None = None,
    turn_exit_reason: str | None = None,
    reason: str | None = None,
    failure_class: str | None = None,
    failure_retryable: bool | None = None,
    failure_resets_at: int | float | None = None,
    failure_attempts: int | None = None,
    conversation_id: ConversationId | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id) も参照してください。

## InvalidResult {#invalid-result}

SDK の結果が無効であることを示します。渡された値を診断情報に含めてはいけません。

`from hermes_sdk.hooks import InvalidResult`

```python
class InvalidResult(TypeError): ...
```

## Job {#job}

カンバンのタスクイベントに共通するフィールドです。

`from hermes_sdk.hooks import Job`

```python
Job(
    *,
    profile_name: str,
    board: str | None = None,
    task_id: TaskId,
    assignee: str | None = None,
    run_id: int | None = None,
)
```

[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id) も参照してください。

## Json {#json}

Python の標準的なコンテナで表した JSON の値です。

`from hermes_sdk.hooks import Json`

```python
Json: TypeAlias = bool | int | float | str | None | list['Json'] | dict[str, 'Json']
```

## LoopStopped {#loop-stopped}

実行中に中断されたターンです。

`from hermes_sdk.hooks import LoopStopped`

```python
LoopStopped(
    *,
    session_key: SessionKey,
    platform: str,
    reason: str,
    invalidation_reason: str,
)
```

[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key) も参照してください。

## MemberId {#member-id}

グループチャットのルームにいるメンバー1人を識別します。

`from hermes_sdk.hooks import MemberId`

```python
MemberId = NewType('MemberId', str)
```

## ModifyArgs {#modify-args}

`patch` をツールの引数にマージします。

`from hermes_sdk.hooks import ModifyArgs`

```python
ModifyArgs(patch: Mapping[str, InputJson])
```

[`InputJson`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#input-json) も参照してください。

## Notice {#notice}

セッションが閉じるときに、`text` をユーザーに表示します。モデルのターンになることはありません。

`from hermes_sdk.hooks import Notice`

```python
Notice(text: str)
```

## OutputHook {#output-hook}

空でない返信を返すと、次の購読者が受け取るテキストがその内容に置き換わります。

`from hermes_sdk.hooks import OutputHook`

```python
OutputHook(
    name: str,
    event: type[_E_co],
    actions: tuple[type, ...] = (),
    phase: Literal['observe', 'transform', 'edit', 'decide'] = 'observe',
)
```

### OutputHook.snapshot {#output-hook-snapshot}

ホストのネイティブなフックのペイロードから、型付きのイベントを組み立てます。

```python
OutputHook.snapshot(payload: dict[str, object]) -> _E_co
```

### OutputHook.restore {#output-hook-restore}

切り離されたイベントを、転送後に組み立て直します。フィールドの欠落と空の ID はそのまま保たれます。

```python
OutputHook.restore(data: dict[str, object]) -> _E_co
```

## PlatformEvent {#platform-event}

メッセージ以外のプラットフォームイベントを、正規化した形で表したものです。

`from hermes_sdk.hooks import PlatformEvent`

```python
PlatformEvent(
    *,
    platform: str,
    event_type: str,
    payload_view: Arguments,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## PluginId {#plugin-id}

インストール済みのプラグインを識別します。

`from hermes_sdk.hooks import PluginId`

```python
PluginId = NewType('PluginId', str)
```

## Prompt {#prompt}

セッションのプロンプトイベントに共通するフィールドです。`prompt_id` は、そのプロンプトに回答するための ID です。

`from hermes_sdk.hooks import Prompt`

```python
Prompt(
    *,
    session_id: SessionId,
    kind: str,
    prompt_id: str | int,
    execution_generation: str | int | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id) も参照してください。

## PromptOpened {#prompt-opened}

セッションの閲覧者に表示されるプロンプトです。秘密の値は伏せられます。

`from hermes_sdk.hooks import PromptOpened`

```python
PromptOpened(
    *,
    session_id: SessionId,
    kind: str,
    prompt_id: str | int,
    execution_generation: str | int | None = None,
    redacted_params: Arguments,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## PromptSettled {#prompt-settled}

すでに閉じたプロンプトと、その理由です。

`from hermes_sdk.hooks import PromptSettled`

```python
PromptSettled(
    *,
    session_id: SessionId,
    kind: str,
    prompt_id: str | int,
    execution_generation: str | int | None = None,
    reason: str,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id) も参照してください。

## ReplaceOutput {#replace-output}

取得したターミナル出力を置き換えます。

`from hermes_sdk.hooks import ReplaceOutput`

```python
ReplaceOutput(text: str)
```

## ReplaceResult {#replace-result}

モデルが受け取るツールの結果を置き換えます。

`from hermes_sdk.hooks import ReplaceResult`

```python
ReplaceResult(text: str)
```

## RequestApproval {#request-approval}

ツール呼び出しの承認をユーザーに求めます。`rule_key` は、「常に許可」と答えたときにどこまでを対象にするかを決めます。

`from hermes_sdk.hooks import RequestApproval`

```python
RequestApproval(message: str | None = None, rule_key: str | None = None)
```

## RequestId {#request-id}

承認または入力のリクエストを、その結果と対応付けます。

`from hermes_sdk.hooks import RequestId`

```python
RequestId = NewType('RequestId', str)
```

## RewriteText {#rewrite-text}

受信したメッセージのテキストを置き換えて、処理を続けます。

`from hermes_sdk.hooks import RewriteText`

```python
RewriteText(text: str)
```

## RoomActivity {#room-activity}

グループチャットのメンバーのターンで起きた、実行時イベント1件です。

`from hermes_sdk.hooks import RoomActivity`

```python
RoomActivity(
    *,
    room_id: RoomId,
    thread_id: ThreadId,
    member_id: MemberId,
    turn_id: TurnId | None = None,
    task_id: TaskId | None = None,
    execution_generation: str | int | None = None,
    kind: str,
    seq: int | None = None,
    payload_view: Arguments,
)
```

[`RoomId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#room-id)、[`ThreadId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#thread-id)、[`MemberId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#member-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## RoomId {#room-id}

グループチャットのルームを識別します。

`from hermes_sdk.hooks import RoomId`

```python
RoomId = NewType('RoomId', str)
```

## SenderId {#sender-id}

メッセージを送ったユーザーを識別します。値はプラットフォームが報告したものです。

`from hermes_sdk.hooks import SenderId`

```python
SenderId = NewType('SenderId', str)
```

## SessionClosing {#session-closing}

終了処理中の会話と、その理由です。

`from hermes_sdk.hooks import SessionClosing`

```python
SessionClosing(
    *,
    session_id: SessionId | None = None,
    platform: str = '',
    reason: CloseReason | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`CloseReason`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#close-reason) も参照してください。

## SessionId {#session-id}

保存されたセッション1つを識別します。圧縮によって別の ID に置き換わることがあります。

`from hermes_sdk.hooks import SessionId`

```python
SessionId = NewType('SessionId', str)
```

## SessionKey {#session-key}

セッションの割り当て先となるチャットまたはクライアントを識別します。

`from hermes_sdk.hooks import SessionKey`

```python
SessionKey = NewType('SessionKey', str)
```

## SessionOpened {#session-opened}

クライアントが作成または再開したセッションです。

`from hermes_sdk.hooks import SessionOpened`

```python
SessionOpened(
    *,
    session_id: SessionId,
    platform: str,
    reason: Literal['create', 'resume'],
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id) も参照してください。

## SessionReset {#session-reset}

リセットされたチャットの、古いセッション ID と新しいセッション ID です。

`from hermes_sdk.hooks import SessionReset`

```python
SessionReset(
    *,
    session_id: SessionId | None = None,
    platform: str = '',
    reason: CloseReason | None = None,
    old_session_id: SessionId | None = None,
    new_session_id: SessionId | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`CloseReason`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#close-reason) も参照してください。

## SessionStarted {#session-started}

新しいセッションの最初のターンです。

`from hermes_sdk.hooks import SessionStarted`

```python
SessionStarted(
    *,
    session_id: SessionId | None = None,
    model: str,
    platform: str,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id) も参照してください。

## SessionsDeleted {#sessions-deleted}

削除またはアーカイブされたセッションと、一緒に取り除かれた ID です。

`from hermes_sdk.hooks import SessionsDeleted`

```python
SessionsDeleted(
    *,
    session_id: SessionId,
    reason: str,
    profile: str | None = None,
    deleted_ids: list[str] | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id) も参照してください。

## SkillChanged {#skill-changed}

記録された、skill 1つの使用状況の変化です。

`from hermes_sdk.hooks import SkillChanged`

```python
SkillChanged(
    *,
    action: str,
    skill_name: str,
    provenance: Json,
    task_id: TaskId | None = None,
    session_id: SessionId | None = None,
    use_count: int | None = None,
    reused: bool | None = None,
    reuse_after_patch: bool | None = None,
)
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id) も参照してください。

## Skip {#skip}

受信したメッセージを破棄します。返信もターンの実行も行いません。

`from hermes_sdk.hooks import Skip`

```python
Skip(reason: str | None = None)
```

## SkipSkills {#skip-skills}

skill の自動レビューを省きます。メモリのレビューは止まりません。

`from hermes_sdk.hooks import SkipSkills`

```python
SkipSkills()
```

## StaleClaim {#stale-claim}

担当の確保が期限切れになり、回収されたタスクです。

`from hermes_sdk.hooks import StaleClaim`

```python
StaleClaim(
    *,
    profile_name: str,
    board: str | None = None,
    task_id: TaskId,
    assignee: str | None = None,
    run_id: int | None = None,
    worker_pid: int | None = None,
    heartbeat_stale: bool,
    retry_status: str | None = None,
)
```

[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id) も参照してください。

## SteerDrained {#steer-drained}

実行中のターンがユーザーの行として取り込んだばかりの、steer のテキストです。取り込まれるのは、次のモデルリクエストの前
（`before_request`）か、ツールのまとまりを実行した直後（`after_tools`）です。

`from hermes_sdk.hooks import SteerDrained`

```python
SteerDrained(
    *,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    platform: str | None = None,
    text: str,
    stage: Literal['before_request', 'after_tools'],
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id) も参照してください。

## Stream {#stream}

ストリーミングのイベントに共通するフィールドです。

`from hermes_sdk.hooks import Stream`

```python
Stream(
    *,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    iteration: int,
    model: str | None = None,
    provider: str | None = None,
    surface: str | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id) も参照してください。

## StreamDelta {#stream-delta}

ストリーミングされたテキストまたは思考の断片1つです。

`from hermes_sdk.hooks import StreamDelta`

```python
StreamDelta(
    *,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    iteration: int,
    model: str | None = None,
    provider: str | None = None,
    surface: str | None = None,
    kind: Literal['text', 'reasoning'],
    delta: str,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id) も参照してください。

## StreamEnded {#stream-ended}

ストリーミングされた応答の全文、または応答を終わらせたエラーです。

`from hermes_sdk.hooks import StreamEnded`

```python
StreamEnded(
    *,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    iteration: int,
    model: str | None = None,
    provider: str | None = None,
    surface: str | None = None,
    final_text: str,
    finished: bool,
    error: str | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id) も参照してください。

## StreamStarted {#stream-started}

モデルの応答のストリーミングが始まったことを示します。

`from hermes_sdk.hooks import StreamStarted`

```python
StreamStarted(
    *,
    session_id: SessionId | None = None,
    turn_id: TurnId | None = None,
    iteration: int,
    model: str | None = None,
    provider: str | None = None,
    surface: str | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id) も参照してください。

## SubagentId {#subagent-id}

委任先の子エージェント1つを識別します。

`from hermes_sdk.hooks import SubagentId`

```python
SubagentId = NewType('SubagentId', str)
```

## TaskBlocked {#task-blocked}

ブロックされたタスクと、その理由です。

`from hermes_sdk.hooks import TaskBlocked`

```python
TaskBlocked(
    *,
    profile_name: str,
    board: str | None = None,
    task_id: TaskId,
    assignee: str | None = None,
    run_id: int | None = None,
    reason: str | None = None,
)
```

[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id) も参照してください。

## TaskClaimed {#task-claimed}

ディスパッチャーが確保したタスクです。

`from hermes_sdk.hooks import TaskClaimed`

```python
TaskClaimed(
    *,
    profile_name: str,
    board: str | None = None,
    task_id: TaskId,
    assignee: str | None = None,
    run_id: int | None = None,
)
```

[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id) も参照してください。

## TaskCompleted {#task-completed}

完了したタスクと、その要約です。

`from hermes_sdk.hooks import TaskCompleted`

```python
TaskCompleted(
    *,
    profile_name: str,
    board: str | None = None,
    task_id: TaskId,
    assignee: str | None = None,
    run_id: int | None = None,
    summary: str | None = None,
)
```

[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id) も参照してください。

## TaskId {#task-id}

作業の単位を識別します。ツールのタスク、ルームのタスク、カンバンのタスクのいずれかです。

`from hermes_sdk.hooks import TaskId`

```python
TaskId = NewType('TaskId', str)
```

## TaskUpdated {#task-updated}

変更されたタスクです。`changed_fields` に入るのは名前だけです。

`from hermes_sdk.hooks import TaskUpdated`

```python
TaskUpdated(
    *,
    profile_name: str,
    board: str | None = None,
    task_id: TaskId,
    assignee: str | None = None,
    run_id: int | None = None,
    changed_fields: list[str],
)
```

[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id) も参照してください。

## TerminalOutput {#terminal-output}

取得したコマンドの出力です。バックグラウンドのプロセスがまだ動いている間、`returncode` は `None` です。

`from hermes_sdk.hooks import TerminalOutput`

```python
TerminalOutput(
    *,
    command: str,
    output: str,
    returncode: int | None = None,
    env_type: str | None = None,
    task_id: TaskId | None = None,
    tool_call_id: ToolCallId | None = None,
)
```

[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id) も参照してください。

## ThreadId {#thread-id}

グループチャットのルーム内のスレッドを識別します。

`from hermes_sdk.hooks import ThreadId`

```python
ThreadId = NewType('ThreadId', str)
```

## ToolBlock {#tool-block}

ツール呼び出しを拒否します。モデルは `message` を受け取ります。

`from hermes_sdk.hooks import ToolBlock`

```python
ToolBlock(message: str)
```

## ToolCallId {#tool-call-id}

モデルからのツール呼び出し1件を識別します。

`from hermes_sdk.hooks import ToolCallId`

```python
ToolCallId = NewType('ToolCallId', str)
```

## ToolDecision {#tool-decision}

`tool.before_call` が受け付ける応答です。

`from hermes_sdk.hooks import ToolDecision`

```python
ToolDecision: TypeAlias = ToolBlock | RequestApproval
```

[`ToolBlock`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-block)、[`RequestApproval`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-approval) も参照してください。

## ToolFinished {#tool-finished}

完了、失敗、またはブロックされたツール呼び出しと、その結果です。

`from hermes_sdk.hooks import ToolFinished`

```python
ToolFinished(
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
    result: Json,
    duration_ms: int | float | None = None,
    status: str | None = None,
    error_type: str | None = None,
    error_message: str | None = None,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id)、[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

## ToolProposed {#tool-proposed}

モデルが求めた、実行前のツール呼び出しです。

`from hermes_sdk.hooks import ToolProposed`

```python
ToolProposed(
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
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id) も参照してください。

## ToolResultReady {#tool-result-ready}

会話に加わる前のツールの結果です。

`from hermes_sdk.hooks import ToolResultReady`

```python
ToolResultReady(
    *,
    tool_name: str,
    args: Arguments,
    task_id: TaskId | None = None,
    session_id: SessionId | None = None,
    tool_call_id: ToolCallId | None = None,
    turn_id: TurnId | None = None,
    api_request_id: ApiRequestId | None = None,
    conversation_id: ConversationId | None = None,
    result: Json,
    duration_ms: int | float | None = None,
    status: str | None = None,
    error_type: str | None = None,
    error_message: str | None = None,
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id)、[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

## ToolStarted {#tool-started}

チェックを通過し、これから実行されるツール呼び出しです。

`from hermes_sdk.hooks import ToolStarted`

```python
ToolStarted(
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
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id) も参照してください。

## TracedCall {#traced-call}

ツール呼び出しと、それに適用されたミドルウェアの編集です。

`from hermes_sdk.hooks import TracedCall`

```python
TracedCall(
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
)
```

[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id) も参照してください。

## Transcribing {#transcribing}

これから実行される音声文字起こしのリクエストです。

`from hermes_sdk.hooks import Transcribing`

```python
Transcribing(
    *,
    provider: str,
    model: str | None = None,
    language: str | None = None,
    prompt: str | None = None,
    source: str | None = None,
)
```

## TranscriptionOverrides {#transcription-overrides}

文字起こし1回分のモデル、言語、プロンプトを変更します。`None` なら現在の値のままです。

`from hermes_sdk.hooks import TranscriptionOverrides`

```python
TranscriptionOverrides(model: str | None = None, language: str | None = None, prompt: str | None = None)
```

## Turn {#turn}

ターンのイベントに共通するフィールドです。

`from hermes_sdk.hooks import Turn`

```python
Turn(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id) も参照してください。

## TurnAction {#turn-action}

`turn.before_start` が受け付ける応答です。

`from hermes_sdk.hooks import TurnAction`

```python
TurnAction: TypeAlias = BlockTurn | AddContext
```

[`BlockTurn`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#block-turn)、[`AddContext`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#add-context) も参照してください。

## TurnEnded {#turn-ended}

ターンがどう終わったかを示します。完了、失敗、中断のいずれかです。

`from hermes_sdk.hooks import TurnEnded`

```python
TurnEnded(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    completed: bool | None = None,
    failed: bool | None = None,
    interrupted: bool | None = None,
    turn_exit_reason: str | None = None,
    reason: str | None = None,
    failure_class: str | None = None,
    failure_retryable: bool | None = None,
    failure_resets_at: int | float | None = None,
    failure_attempts: int | None = None,
    conversation_id: ConversationId | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id) も参照してください。

## TurnId {#turn-id}

セッション内のターン1つを識別します。

`from hermes_sdk.hooks import TurnId`

```python
TurnId = NewType('TurnId', str)
```

## TurnInput {#turn-input}

ターン開始時点の、ユーザーのメッセージと履歴です。

`from hermes_sdk.hooks import TurnInput`

```python
TurnInput(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    user_message: Json,
    conversation_history: list[Json],
    is_first_turn: bool,
    parent_session_id: SessionId | None = None,
    sender_id: SenderId | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json)、[`SenderId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#sender-id) も参照してください。

## TurnReply {#turn-reply}

ユーザーのメッセージと、アシスタントの最終的な返信です。

`from hermes_sdk.hooks import TurnReply`

```python
TurnReply(
    *,
    session_id: SessionId | None = None,
    task_id: TaskId | None = None,
    turn_id: TurnId | None = None,
    model: str | None = None,
    platform: str | None = None,
    user_message: Json,
    assistant_response: str,
    conversation_history: list[Json],
    review_signals: Arguments | None = None,
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id)、[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id)、[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json)、[`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments) も参照してください。

## VerifyStop {#verify-stop}

ファイルを編集し、これから終わろうとしているターンです。`attempt` は、それまでにターンを続けさせた回数です。

`from hermes_sdk.hooks import VerifyStop`

```python
VerifyStop(
    *,
    session_id: SessionId | None = None,
    platform: str | None = None,
    model: str | None = None,
    coding: bool,
    attempt: int,
    final_response: str,
    changed_paths: list[str],
)
```

[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id) も参照してください。

## Wait {#wait}

人の入力に関するイベントに共通するフィールドです。`kind` は `sudo`、`clarify`、`approval` のいずれかです。
扱わない種類は無視してください。

`from hermes_sdk.hooks import Wait`

```python
Wait(
    *,
    request_id: RequestId,
    kind: str,
    session_id: SessionId | None = None,
    session_key: SessionKey | None = None,
    platform: str | None = None,
    prompt: str,
    questions: list[ClarifyQuestion] | None = None,
)
```

[`RequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-id)、[`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id)、[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key)、[`ClarifyQuestion`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#clarify-question) も参照してください。

## WorkerExited {#worker-exited}

プロセスがなくなったワーカーと、そのタスクの扱いです。

`from hermes_sdk.hooks import WorkerExited`

```python
WorkerExited(
    *,
    profile_name: str,
    board: str | None = None,
    task_id: TaskId,
    assignee: str | None = None,
    run_id: int | None = None,
    worker_pid: int | None = None,
    exit_kind: str,
    exit_code: int | None = None,
    outcome: str,
    retry_status: str | None = None,
)
```

[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id) も参照してください。

## WorkerSpawned {#worker-spawned}

タスクに着手したワーカーです。

`from hermes_sdk.hooks import WorkerSpawned`

```python
WorkerSpawned(
    *,
    profile_name: str,
    board: str | None = None,
    task_id: TaskId,
    assignee: str | None = None,
    run_id: int | None = None,
    worker_pid: int | None = None,
)
```

[`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id) も参照してください。
