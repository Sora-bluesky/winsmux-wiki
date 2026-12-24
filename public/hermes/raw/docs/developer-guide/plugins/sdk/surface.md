---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "承認、プロンプト、セッションの設定"
description: "Python プラグイン SDK の承認、プロンプト、セッションの設定です。"
upstream_path: developer-guide/plugins/sdk/surface.md
upstream_blob: d17617ef08806f3f4af3066094015228539269e5
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/surface
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## ApprovalChoice {#approval-choice}

個々の依頼では、ホストが示す選択肢がこれより少ないことがあります。

`from hermes_sdk.surface import ApprovalChoice`

```python
ApprovalChoice: TypeAlias = Literal['once', 'session', 'always', 'deny']
```

## ApprovalDecision {#approval-decision}

人が見た依頼に結び付いた、1つの答えです。作成には `request.respond` を使います。

`from hermes_sdk.surface import ApprovalDecision`

```python
ApprovalDecision(request_id: str, request_digest: str, choice: ApprovalChoice)
```

[`ApprovalChoice`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-choice) も参照してください。

## ApprovalRequest {#approval-request}

機密を伏せた表示用のテキストと、この依頼について Hermes が認める範囲です。

`from hermes_sdk.surface import ApprovalRequest`

```python
ApprovalRequest(
    schema_version: int,
    request_id: str,
    digest: str,
    command: str,
    description: str,
    pattern_key: str,
    pattern_keys: tuple[str, ...],
    surface: str,
    timeout_seconds: float,
    allowed_choices: tuple[ApprovalChoice, ...],
)
```

[`ApprovalChoice`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-choice) も参照してください。

### ApprovalRequest.respond {#approval-request-respond}

人が選んだ答えを返します。範囲、期限、依頼との対応は Hermes が確認します。

```python
ApprovalRequest.respond(choice: ApprovalChoice) -> ApprovalDecision
```

[`ApprovalChoice`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-choice)、[`ApprovalDecision`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-decision) も参照してください。

## ApprovalTransport {#approval-transport}

人に承認を求める画面を提示する、任意で使う仕組みです。security.approval.transport に名前を指定して選びます。

`from hermes_sdk.surface import ApprovalTransport`

```python
ApprovalTransport(name: str, present: Presenter)
```

[`Presenter`](/hermes/docs/developer-guide/plugins/sdk/surface/#presenter) も参照してください。

## Presenter {#presenter}

機密を伏せた依頼を人に見せ、答えを返します。非同期で返すこともできます。

`from hermes_sdk.surface import Presenter`

```python
Presenter: TypeAlias = Callable[[ApprovalRequest], ApprovalDecision | Awaitable[ApprovalDecision]]
```

[`ApprovalRequest`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-request)、[`ApprovalDecision`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-decision) も参照してください。

## PromptContent {#prompt-content}

固定のテキスト、またはセッションごとのテキストを作る同期型の関数です。関数は `services` も受け取れます。

`from hermes_sdk.surface import PromptContent`

```python
PromptContent: TypeAlias = str | Callable[[PromptSession], str] | Callable[[PromptSession, Services], str]
```

[`PromptSession`](/hermes/docs/developer-guide/plugins/sdk/surface/#prompt-session)、[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。

## PromptSession {#prompt-session}

プロンプトを作成した時点でのセッションの情報です。得られない情報は空文字列になります。

`from hermes_sdk.surface import PromptSession`

```python
PromptSession(
    session_id: str = '',
    conversation_id: str = '',
    model: str = '',
    provider: str = '',
    platform: str = '',
    profile_name: str = '',
    cwd: str = '',
    client: str = '',
    client_version: str = '',
)
```

## RedactionPatterns {#redaction-patterns}

伏せる対象に追加するトークンの正規表現です。組み込みの伏せ字処理は、そのまま働きます。

`from hermes_sdk.surface import RedactionPatterns`

```python
RedactionPatterns(patterns: tuple[str, ...])
```

## Resolver {#resolver}

セッション ID 1つに対する、同期型の検索処理です。変数を追加しない場合は None を返します。

`from hermes_sdk.surface import Resolver`

```python
Resolver: TypeAlias = Callable[[str], Mapping[str, str | None] | None]
```

## SessionEnv {#session-env}

宣言済みのサブプロセス用の変数を、セッション ID から求めます。値が null なら、その変数を解除します。

`from hermes_sdk.surface import SessionEnv`

```python
SessionEnv(names: tuple[str, ...], resolver: Resolver)
```

[`Resolver`](/hermes/docs/developer-guide/plugins/sdk/surface/#resolver) も参照してください。

## Surface {#surface}

ローカルの宣言です。Plugin.include によって、順番どおりに複製されます。

`from hermes_sdk.surface import Surface`

```python
Surface: TypeAlias = ApprovalTransport | SystemPromptSection | RedactionPatterns | SessionEnv
```

[`ApprovalTransport`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-transport)、[`SystemPromptSection`](/hermes/docs/developer-guide/plugins/sdk/surface/#system-prompt-section)、[`RedactionPatterns`](/hermes/docs/developer-guide/plugins/sdk/surface/#redaction-patterns)、[`SessionEnv`](/hermes/docs/developer-guide/plugins/sdk/surface/#session-env) も参照してください。

## SystemPromptSection {#system-prompt-section}

長さに上限のあるテキストです。新しいセッションごとに1回だけ生成され、メモリの後に置かれます。

`from hermes_sdk.surface import SystemPromptSection`

```python
SystemPromptSection(id: str, content: PromptContent, max_chars: int | None)
```

[`PromptContent`](/hermes/docs/developer-guide/plugins/sdk/surface/#prompt-content) も参照してください。
