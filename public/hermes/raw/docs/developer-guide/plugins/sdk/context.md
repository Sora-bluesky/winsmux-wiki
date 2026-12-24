---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "コンテキストエンジン"
description: "Python プラグイン SDK のコンテキストエンジンです。"
upstream_path: developer-guide/plugins/sdk/context.md
upstream_blob: 8f3ff60c199a947af8ba70088ab7502a7588f6a0
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/context
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## MEMORY_CONTEXT_MAX_CHARS {#memory-context-max-chars}

`sanitize_memory_context` が全文のまま返すメモリーコンテキストの最大の長さです。これより長いテキストは中央部分が省かれます。

`from hermes_sdk.context import MEMORY_CONTEXT_MAX_CHARS`

```python
MEMORY_CONTEXT_MAX_CHARS = 6000
```

## CompactionEnded {#compaction-ended}

`started` に対して `compress()` が返した行を、ホストが `session_id` の履歴として採用したかどうかを示します。

`from hermes_sdk.context import CompactionEnded`

```python
CompactionEnded(started: CompactionStarted, committed: bool, session_id: str)
```

[`CompactionStarted`](/hermes/docs/developer-guide/plugins/sdk/context/#compaction-started) も参照してください。

## CompactionProgressText {#compaction-progress-text}

圧縮の進行中であることを、出力側が示すステータス行です（ライフサイクルとしてのステータスの種類は変わりません）。

`from hermes_sdk.context import CompactionProgressText`

```python
class CompactionProgressText(str): ...
```

## CompactionStarted {#compaction-started}

ホストが1回の圧縮の試行のために、`messages` を渡して `compress()` を呼び出す直前であることを示します。

`from hermes_sdk.context import CompactionStarted`

```python
CompactionStarted(
    attempt_id: str,
    owner: ContextOwner,
    trigger: str,
    messages: tuple[MessageView, ...],
    approx_tokens: int | None,
    focus_topic: str | None,
)
```

[`ContextOwner`](/hermes/docs/developer-guide/plugins/sdk/context/#context-owner)、[`MessageView`](/hermes/docs/developer-guide/plugins/sdk/context/#message-view) も参照してください。

## ContextOwner {#context-owner}

エンジンのインスタンスが担当するエージェントです。読み取った時点でホストから見えている内容を表します。

`from hermes_sdk.context import ContextOwner`

```python
ContextOwner(
    session_id: str,
    parent_session_id: str | None,
    role: OwnerRole,
    delegate_depth: int,
)
```

[`OwnerRole`](/hermes/docs/developer-guide/plugins/sdk/context/#owner-role) も参照してください。

## EngineHost {#engine-host}

ローカルのファクトリーと、分離された操作は、どちらか一方しか使えません。

`from hermes_sdk.context import EngineHost`

```python
@dataclass(frozen=True, slots=True)
class EngineHost: ...
```

### EngineHost.owner {#engine-host-owner}

このエンジンが現在担当しているエージェントを返します。

```python
EngineHost.owner() -> ContextOwner
```

[`ContextOwner`](/hermes/docs/developer-guide/plugins/sdk/context/#context-owner) も参照してください。

### EngineHost.stock_compressor {#engine-host-stock-compressor}

処理を任せられる、Hermes 組み込みの圧縮機能を返します。結び付いたものがない場合は `RuntimeError` を送出します。

```python
EngineHost.stock_compressor() -> ContextEngine
```

[`ContextEngine`](/hermes/docs/developer-guide/plugins/sdk/providers/#context-engine) も参照してください。

## MessageView {#message-view}

1件のメッセージの読み取り専用コピーです。

`from hermes_sdk.context import MessageView`

```python
MessageView: TypeAlias = Mapping[str, SnapshotValue]
```

[`SnapshotValue`](/hermes/docs/developer-guide/plugins/sdk/context/#snapshot-value) も参照してください。

## OwnerRole {#owner-role}

エンジンのインスタンスが担当するエージェントが、何をしているかを示します。

`from hermes_sdk.context import OwnerRole`

```python
class OwnerRole(StrEnum):
    PRIMARY = 'primary'
    SUBAGENT = 'subagent'
    BACKGROUND_REVIEW = 'background_review'
```

## SnapshotValue {#snapshot-value}

スナップショットに含まれる、読み取り専用の JSON 値です。

`from hermes_sdk.context import SnapshotValue`

```python
SnapshotValue: TypeAlias = str | int | float | bool | None | tuple['SnapshotValue', ...] | Mapping[str, 'SnapshotValue']
```

## TurnSnapshot {#turn-snapshot}

確定したターンです。メッセージ、使用量、終わり方を含みます。

`from hermes_sdk.context import TurnSnapshot`

```python
TurnSnapshot(
    messages: tuple[MessageView, ...],
    usage: MessageView | None,
    turn_id: str | None = None,
    task_id: str | None = None,
    api_call_count: int = 0,
    interrupted: bool = False,
    failed: bool = False,
    turn_exit_reason: str | None = None,
)
```

[`MessageView`](/hermes/docs/developer-guide/plugins/sdk/context/#message-view) も参照してください。

## sanitize_memory_context {#sanitize_memory_context}

プロバイダーのコンテキストを、コンテキストエンジンや LLM へ送り出せる形に整えます。

`from hermes_sdk.context import sanitize_memory_context`

```python
sanitize_memory_context(memory_context: str) -> str
```
