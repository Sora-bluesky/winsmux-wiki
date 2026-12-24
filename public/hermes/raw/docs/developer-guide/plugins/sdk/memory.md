---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "メモリプロバイダー"
description: "Python プラグイン SDK のメモリプロバイダーです。"
upstream_path: developer-guide/plugins/sdk/memory.md
upstream_blob: c4ec3080633979bbf88a6922878a8ad527daba04
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/memory
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## MemoryMessage {#memory-message}

セッション内の、ユーザーまたはアシスタントのメッセージ1件です。

`from hermes_sdk.memory import MemoryMessage`

```python
MemoryMessage(role: str, text: str)
```

## MemoryStore {#memory-store}

メモリプロバイダーが結び付いているセッションの、読み取り専用の履歴です。

`from hermes_sdk.memory import MemoryStore`

```python
class MemoryStore(Protocol): ...
```

### MemoryStore.recent {#memory-store-recent}

現在のセッションから、最近のユーザーとアシスタントのテキストを古い順に読み取ります。

```python
MemoryStore.recent(limit: int = 20) -> tuple[MemoryMessage, ...]
```

[`MemoryMessage`](/hermes/docs/developer-guide/plugins/sdk/memory/#memory-message) も参照してください。

## RecallStatus {#recall-status}

直前のプリフェッチで何が差し込まれたかを表します。決まった形で表示される想起インジケーター（`MemoryManager.describe_recall`）に使います。`count == 0` は、個別の件数を持たない内容（たとえば、振り返りで合成された回答）があることを意味し、汎用的な形で表示されます。

`from hermes_sdk.memory import RecallStatus`

```python
RecallStatus(provider_label: str, count: int, glyph: str = INDICATOR_GLYPH)
```

## is_trivial_prompt {#is_trivial_prompt}

空の入力、スラッシュコマンド、あいさつや相づちだけの入力なら True です（想起を省くことで往復が1回減り、一言の返事が古いコンテキストに引きずられて脱線するのも防げます）。

`from hermes_sdk.memory import is_trivial_prompt`

```python
is_trivial_prompt(text: Optional[str]) -> bool
```

## spawn_context_thread {#spawn_context_thread}

生成元の contextvars のもとで *target* を実行する、まだ開始していないスレッドです（`ctx_bound` を参照）。メモリプロバイダーのバックグラウンド処理（プリフェッチ、同期、書き込みループ）は、必ずこれを通す必要があります。

`from hermes_sdk.memory import spawn_context_thread`

```python
spawn_context_thread(target: Callable[..., Any], *, name: str, daemon: bool = True, args: tuple = (), kwargs: Optional[dict[str, Any]] = None) -> threading.Thread
```
