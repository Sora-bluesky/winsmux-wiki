---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "フックのターゲット"
description: "Python プラグイン SDK のフックのターゲットです。"
upstream_path: developer-guide/plugins/sdk/hooks.md
upstream_blob: 020fe81a424ba3fede148800eb2c82c835a15da4
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/hooks
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

`Hook` または `OutputHook` の最初の引数は、`provides_hooks` に書く名前です。ハンドラーのシグネチャには、受け取るイベントと返せる結果が示されています。`None` は変更なしを意味します。

## approval {#approval}

承認のプロンプトと、その結果です。

`from hermes_sdk import approval` または `from hermes_sdk.hooks import approval`

### approval.requested {#approval-requested}

Hermes が承認の判断を求める前に発火します。人を介さずに行われるスマート判定も対象です。

`@plugin.on(approval.requested)` で購読します。

```python
approval.requested: Hook[ApprovalRequested, None] = Hook('pre_approval_request', ApprovalRequested)
handler(ctx: HookContext, event: ApprovalRequested) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ApprovalRequested`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#approval-requested)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### approval.resolved {#approval-resolved}

承認が決まったとき、時間切れになったとき、取り下げられたとき、または届けられなかったときに、その後で発火します。

`@plugin.on(approval.resolved)` で購読します。

```python
approval.resolved: Hook[ApprovalReported, None] = Hook('post_approval_response', ApprovalReported)
handler(ctx: HookContext, event: ApprovalReported) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ApprovalReported`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#approval-reported)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## command {#command}

スラッシュコマンドです。

`from hermes_sdk import command` または `from hermes_sdk.hooks import command`

### command.before_dispatch {#command-before_dispatch}

認識されたスラッシュコマンドのハンドラーが動く前に発火します。`/stop` のように、ゲートウェイで実行中の
ターンに作用するコマンドは通知されません。

`@plugin.on(command.before_dispatch)` で購読します。

```python
command.before_dispatch: Hook[CommandSeen, None] = Hook('pre_command', CommandSeen)
handler(ctx: HookContext, event: CommandSeen) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`CommandSeen`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#command-seen)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## curator {#curator}

skill のキュレーターの実行です。

`from hermes_sdk import curator` または `from hermes_sdk.hooks import curator`

### curator.finished {#curator-finished}

キュレーターの処理がレポートを書き出した後に発火します。

`@plugin.on(curator.finished)` で購読します。

```python
curator.finished: Hook[CuratorFinished, None] = Hook('post_curator_run', CuratorFinished)
handler(ctx: HookContext, event: CuratorFinished) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`CuratorFinished`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#curator-finished)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## gateway {#gateway}

メッセージングプラットフォームから届くメッセージとイベントです。

`from hermes_sdk import gateway` または `from hermes_sdk.hooks import gateway`

### gateway.admitted {#gateway-admitted}

認可済みのメッセージごとに、エージェントのターンの前に1回発火します。`Handled` を返すと、そのターンを省けます。

`@plugin.on(gateway.admitted)` で購読します。

```python
gateway.admitted: Hook[Admitted, Handled | None] = Hook('post_gateway_admission', Admitted, (Handled,))
handler(ctx: HookContext, event: Admitted) -> Handled | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`Admitted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#admitted)、[`Handled`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#handled)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### gateway.before_dispatch {#gateway-before_dispatch}

受信したメッセージごとに、受け入れの前に1回発火します。`Skip`、`RewriteText`、`Allow` のいずれかを返します。

`@plugin.on(gateway.before_dispatch)` で購読します。

```python
gateway.before_dispatch: Hook[Inbound, GatewayAction | None] = Hook('pre_gateway_dispatch', Inbound, (Skip, RewriteText, Allow))
handler(ctx: HookContext, event: Inbound) -> Skip | RewriteText | Allow | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`Inbound`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#inbound)、[`GatewayAction`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#gateway-action)、[`Skip`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#skip)、[`RewriteText`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#rewrite-text)、[`Allow`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#allow)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### gateway.platform_event {#gateway-platform_event}

リアクションや編集など、メッセージ以外の認可済みプラットフォームイベントで発火します。

`@plugin.on(gateway.platform_event)` で購読します。

```python
gateway.platform_event: Hook[PlatformEvent, None] = Hook('gateway_platform_event', PlatformEvent)
handler(ctx: HookContext, event: PlatformEvent) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`PlatformEvent`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#platform-event)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### gateway.room.member_activity {#gateway-room-member_activity}

グループチャットのメンバーのターンが動いている間、ツール、承認、テキスト、エラーの動きがあるたびに発火します。

`@plugin.on(gateway.room.member_activity)` で購読します。

```python
gateway.room.member_activity: Hook[RoomActivity, None] = Hook('on_room_member_activity', RoomActivity)
handler(ctx: HookContext, event: RoomActivity) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`RoomActivity`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#room-activity)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## input {#input}

人が何かを入力または選択するのを待つ処理です。

`from hermes_sdk import input` または `from hermes_sdk.hooks import input`

### input.requested {#input-requested}

Hermes が人の応答待ちで止まる前に発火します。対象は、sudo のパスワード、確認の質問、承認です。

`@plugin.on(input.requested)` で購読します。

```python
input.requested: Hook[HumanWaitStarted, None] = Hook('on_human_input_request', HumanWaitStarted)
handler(ctx: HookContext, event: HumanWaitStarted) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`HumanWaitStarted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#human-wait-started)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### input.resolved {#input-resolved}

その待機が終わったときに1回発火します。同じ `request_id` と、待機の `outcome` を含みます。

`@plugin.on(input.resolved)` で購読します。

```python
input.resolved: Hook[HumanWaitEnded, None] = Hook('on_human_input_resolved', HumanWaitEnded)
handler(ctx: HookContext, event: HumanWaitEnded) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`HumanWaitEnded`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#human-wait-ended)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## kanban {#kanban}

カンバンのディスパッチ、タスク、ワーカーです。

`from hermes_sdk import kanban` または `from hermes_sdk.hooks import kanban`

### kanban.dispatch.tick {#kanban-dispatch-tick}

ディスパッチャーの tick ごとに、ディスパッチのロックが解放された後に1回発火します。何もしなかった tick も対象です。

`@plugin.on(kanban.dispatch.tick)` で購読します。

```python
kanban.dispatch.tick: Hook[DispatchTick, None] = Hook('on_kanban_dispatch_tick', DispatchTick)
handler(ctx: HookContext, event: DispatchTick) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`DispatchTick`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#dispatch-tick)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### kanban.task.blocked {#kanban-task-blocked}

タスクがブロック状態として確定した後に発火します。

`@plugin.on(kanban.task.blocked)` で購読します。

```python
kanban.task.blocked: Hook[TaskBlocked, None] = Hook('kanban_task_blocked', TaskBlocked)
handler(ctx: HookContext, event: TaskBlocked) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`TaskBlocked`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-blocked)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### kanban.task.claimed {#kanban-task-claimed}

タスクの確保が確定した後、ワーカーが起動する前に、ディスパッチャー内で発火します。

`@plugin.on(kanban.task.claimed)` で購読します。

```python
kanban.task.claimed: Hook[TaskClaimed, None] = Hook('kanban_task_claimed', TaskClaimed)
handler(ctx: HookContext, event: TaskClaimed) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`TaskClaimed`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-claimed)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### kanban.task.completed {#kanban-task-completed}

タスクが完了した後に発火します。通常はワーカーのプロセス内です。

`@plugin.on(kanban.task.completed)` で購読します。

```python
kanban.task.completed: Hook[TaskCompleted, None] = Hook('kanban_task_completed', TaskCompleted)
handler(ctx: HookContext, event: TaskCompleted) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`TaskCompleted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-completed)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### kanban.task.updated {#kanban-task-updated}

確保、完了、ブロック以外でタスクのフィールドが変わった後に発火します。含まれるのはフィールドの名前で、値は含まれません。

`@plugin.on(kanban.task.updated)` で購読します。

```python
kanban.task.updated: Hook[TaskUpdated, None] = Hook('on_kanban_task_updated', TaskUpdated)
handler(ctx: HookContext, event: TaskUpdated) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`TaskUpdated`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-updated)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### kanban.worker.claim_reclaimed {#kanban-worker-claim_reclaimed}

担当の確保が期限切れになったタスクを、ディスパッチャーが回収した後に発火します。

`@plugin.on(kanban.worker.claim_reclaimed)` で購読します。

```python
kanban.worker.claim_reclaimed: Hook[StaleClaim, None] = Hook('on_kanban_worker_stale_claim', StaleClaim)
handler(ctx: HookContext, event: StaleClaim) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`StaleClaim`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#stale-claim)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### kanban.worker.exited {#kanban-worker-exited}

ワーカーのプロセスがなくなったタスクを、ディスパッチャーが回収した後に発火します。

`@plugin.on(kanban.worker.exited)` で購読します。

```python
kanban.worker.exited: Hook[WorkerExited, None] = Hook('on_kanban_worker_exited', WorkerExited)
handler(ctx: HookContext, event: WorkerExited) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`WorkerExited`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#worker-exited)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### kanban.worker.spawned {#kanban-worker-spawned}

ワーカーが起動し、そのプロセス ID が保存された後に発火します。ディスパッチのロックを保持したまま動くので、
ハンドラーの処理は短く済ませてください。

`@plugin.on(kanban.worker.spawned)` で購読します。

```python
kanban.worker.spawned: Hook[WorkerSpawned, None] = Hook('on_kanban_worker_spawned', WorkerSpawned)
handler(ctx: HookContext, event: WorkerSpawned) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`WorkerSpawned`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#worker-spawned)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## model {#model}

モデルのリクエスト、エラー、返信です。

`from hermes_sdk import model` または `from hermes_sdk.hooks import model`

### model.classify_error {#model-classify_error}

失敗したモデル呼び出しごとに、Hermes が分類する前に1回発火します。最初に返された有効な `Classification` が採用されます。

`@plugin.on(model.classify_error)` で購読します。

```python
model.classify_error: Hook[ClassifyFailure, Classification | None] = Hook('transform_api_error_classification', ClassifyFailure, (Classification,))
handler(ctx: HookContext, event: ClassifyFailure) -> Classification | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ClassifyFailure`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#classify-failure)、[`Classification`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#classification)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### model.output {#model-output}

ターンごとに、Hermes が最終的な返信を保存する前に、その返信を渡して1回発火します。テキストを返すと返信が置き換わります。
配信前に書き換えるには `hold_stream=True` を渡します。

`@plugin.on(model.output)` で購読します。

```python
model.output = OutputHook('transform_llm_output', ModelOutput, (str,), 'transform')
handler(ctx: HookContext, event: ModelOutput) -> str | None
```

[`OutputHook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#output-hook)、[`ModelOutput`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#model-output)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### model.auxiliary.finished {#model-auxiliary-finished}

補助モデルの試行が応答を返すか、例外を送出したときに発火します。

`@plugin.on(model.auxiliary.finished)` で購読します。

```python
model.auxiliary.finished: Hook[AuxFinished, None] = Hook('post_auxiliary_call', AuxFinished)
handler(ctx: HookContext, event: AuxFinished) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`AuxFinished`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#aux-finished)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### model.auxiliary.started {#model-auxiliary-started}

タイトル付け、圧縮、画像認識などの付随タスクでモデルを呼び出すとき、試行のたびにその前に発火します。

`@plugin.on(model.auxiliary.started)` で購読します。

```python
model.auxiliary.started: Hook[AuxSending, None] = Hook('pre_auxiliary_call', AuxSending)
handler(ctx: HookContext, event: AuxSending) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`AuxSending`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#aux-sending)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### model.request.failed {#model-request-failed}

メインのターンで、プロバイダーへの試行が失敗したときに発火します。

`@plugin.on(model.request.failed)` で購読します。

```python
model.request.failed: Hook[ApiFailed, None] = Hook('api_request_error', ApiFailed)
handler(ctx: HookContext, event: ApiFailed) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ApiFailed`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-failed)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### model.request.finished {#model-request-finished}

メインのターンで、プロバイダーの応答を受信して正規化した後に発火します。

`@plugin.on(model.request.finished)` で購読します。

```python
model.request.finished: Hook[ApiReceived, None] = Hook('post_api_request', ApiReceived)
handler(ctx: HookContext, event: ApiReceived) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ApiReceived`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-received)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### model.request.started {#model-request-started}

メインのターンで、プロバイダーへの試行のたびにその前に発火します。ツールを呼び出すターンでは複数回になります。

`@plugin.on(model.request.started)` で購読します。

```python
model.request.started: Hook[ApiSending, None] = Hook('pre_api_request', ApiSending)
handler(ctx: HookContext, event: ApiSending) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ApiSending`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-sending)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## review {#review}

メモリと skill の自動レビューです。

`from hermes_sdk import review` または `from hermes_sdk.hooks import review`

### review.before_start {#review-before_start}

バックグラウンドの自動レビューが最初のリクエストを送る前に発火します。`SkipSkills` を返すと、
skill に関する作業を省けます。

`@plugin.on(review.before_start)` で購読します。

```python
review.before_start: Hook[BackgroundReview, SkipSkills | None] = Hook('pre_background_review', BackgroundReview, (SkipSkills,))
handler(ctx: HookContext, event: BackgroundReview) -> SkipSkills | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`BackgroundReview`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#background-review)、[`SkipSkills`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#skip-skills)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## session {#session}

会話のライフサイクルです。

`from hermes_sdk import session` または `from hermes_sdk.hooks import session`

### session.close {#session-close}

Hermes が会話全体の終了処理を行うときに発火します。`Notice` を返すと、ユーザーにメッセージを表示できます。

`@plugin.on(session.close)` で購読します。

```python
session.close: Hook[SessionClosing, Notice | None] = Hook('on_session_finalize', SessionClosing, (Notice,))
handler(ctx: HookContext, event: SessionClosing) -> Notice | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`SessionClosing`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-closing)、[`Notice`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#notice)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### session.compacted {#session-compacted}

圧縮が確定するたびに、その後で1回発火します。

`@plugin.on(session.compacted)` で購読します。

```python
session.compacted: Hook[Compacted, None] = Hook('post_compaction', Compacted)
handler(ctx: HookContext, event: Compacted) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`Compacted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#compacted)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### session.deleted {#session-deleted}

セッションが削除されるか、意図してアーカイブされた後に発火します。

`@plugin.on(session.deleted)` で購読します。

```python
session.deleted: Hook[SessionsDeleted, None] = Hook('on_session_delete', SessionsDeleted)
handler(ctx: HookContext, event: SessionsDeleted) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`SessionsDeleted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#sessions-deleted)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### session.opened {#session-opened}

クライアントがローカルのセッションを作成するか、保存済みのセッションを開き直したときに、どのターンよりも前に発火します。

`@plugin.on(session.opened)` で購読します。

```python
session.opened: Hook[SessionOpened, None] = Hook('on_session_open', SessionOpened)
handler(ctx: HookContext, event: SessionOpened) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`SessionOpened`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-opened)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### session.reset {#session-reset}

`/new` の後など、チャットが新しいセッションに切り替わったときに発火します。

`@plugin.on(session.reset)` で購読します。

```python
session.reset: Hook[SessionReset, None] = Hook('on_session_reset', SessionReset)
handler(ctx: HookContext, event: SessionReset) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`SessionReset`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-reset)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### session.started {#session-started}

新しいセッションの最初のターンの間に発火します。セッションを開き直したときには発火しません。

`@plugin.on(session.started)` で購読します。

```python
session.started: Hook[SessionStarted, None] = Hook('on_session_start', SessionStarted)
handler(ctx: HookContext, event: SessionStarted) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`SessionStarted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-started)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### session.prompt.opened {#session-prompt-opened}

セッションが閲覧者に向けてプロンプトを開いたときに発火します。そのプロンプトに回答するための ID を含みます。

`@plugin.on(session.prompt.opened)` で購読します。

```python
session.prompt.opened: Hook[PromptOpened, None] = Hook('on_session_prompt', PromptOpened)
handler(ctx: HookContext, event: PromptOpened) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`PromptOpened`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#prompt-opened)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### session.prompt.settled {#session-prompt-settled}

そのプロンプトが回答されたとき、時間切れになったとき、または取り下げられたときに1回発火します。回答の内容は決して含みません。

`@plugin.on(session.prompt.settled)` で購読します。

```python
session.prompt.settled: Hook[PromptSettled, None] = Hook('on_session_prompt_settled', PromptSettled)
handler(ctx: HookContext, event: PromptSettled) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`PromptSettled`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#prompt-settled)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## skill {#skill}

skill の使用状況です。

`from hermes_sdk import skill` または `from hermes_sdk.hooks import skill`

### skill.lifecycle {#skill-lifecycle}

Hermes が skill の使用状態の変化を記録した後に発火します。

`@plugin.on(skill.lifecycle)` で購読します。

```python
skill.lifecycle: Hook[SkillChanged, None] = Hook('on_skill_lifecycle', SkillChanged)
handler(ctx: HookContext, event: SkillChanged) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`SkillChanged`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#skill-changed)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## stream {#stream}

モデル出力のストリーミングです。ハンドラーが遅い場合は、ストリームを遅らせる代わりに、そのハンドラー宛ての最も古いイベントから失われます。

`from hermes_sdk import stream` または `from hermes_sdk.hooks import stream`

### stream.delta {#stream-delta}

ストリーミングされたテキストの断片ごとに発火します。思考の断片を受け取るには `plugins.stream_reasoning_deltas` が必要です。

`@plugin.on(stream.delta)` で購読します。

```python
stream.delta: Hook[StreamDelta, None] = Hook('on_stream_delta', StreamDelta)
handler(ctx: HookContext, event: StreamDelta) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`StreamDelta`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#stream-delta)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### stream.ended {#stream-ended}

ストリーミングされた応答が完了または失敗したときに発火します。応答の全文を含みます。

`@plugin.on(stream.ended)` で購読します。

```python
stream.ended: Hook[StreamEnded, None] = Hook('on_stream_end', StreamEnded)
handler(ctx: HookContext, event: StreamEnded) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`StreamEnded`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#stream-ended)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### stream.started {#stream-started}

応答のストリーミングが始まったときに発火します。

`@plugin.on(stream.started)` で購読します。

```python
stream.started: Hook[StreamStarted, None] = Hook('on_stream_start', StreamStarted)
handler(ctx: HookContext, event: StreamStarted) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`StreamStarted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#stream-started)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## subagent {#subagent}

委任先の子エージェントです。

`from hermes_sdk import subagent` または `from hermes_sdk.hooks import subagent`

### subagent.started {#subagent-started}

子エージェントごとに、作成された後、実行される前に1回発火します。

`@plugin.on(subagent.started)` で購読します。

```python
subagent.started: Hook[ChildRequested, None] = Hook('subagent_start', ChildRequested)
handler(ctx: HookContext, event: ChildRequested) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ChildRequested`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#child-requested)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### subagent.stopped {#subagent-stopped}

子エージェントごとに、終了した後に1回発火します。要約と状態を含みます。

`@plugin.on(subagent.stopped)` で購読します。

```python
subagent.stopped: Hook[ChildFinished, None] = Hook('subagent_stop', ChildFinished)
handler(ctx: HookContext, event: ChildFinished) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ChildFinished`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#child-finished)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## tool {#tool}

提案から結果までの、ツール呼び出しです。

`from hermes_sdk import tool` または `from hermes_sdk.hooks import tool`

### tool.observe_call {#tool-observe_call}

提案されたツール呼び出しごとに発火します。観察するだけで、呼び出しを拒否することはありません。

`@plugin.on(tool.observe_call)` で購読します。

```python
tool.observe_call: Hook[ToolProposed, None] = Hook('pre_tool_call', ToolProposed)
handler(ctx: HookContext, event: ToolProposed) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ToolProposed`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-proposed)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### tool.before_call {#tool-before_call}

引数の編集と検証の後に発火します。`ToolBlock` を返すと呼び出しを止められ、`RequestApproval` を返すと承認待ちにできます。

`@plugin.on(tool.before_call)` で購読します。

```python
tool.before_call: Hook[ToolProposed, ToolDecision | None] = Hook('pre_tool_call', ToolProposed, (ToolBlock, RequestApproval), 'decide')
handler(ctx: HookContext, event: ToolProposed) -> ToolBlock | RequestApproval | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ToolProposed`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-proposed)、[`ToolDecision`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-decision)、[`ToolBlock`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-block)、[`RequestApproval`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-approval)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### tool.edit_args {#tool-edit_args}

検証の前に発火します。`ModifyArgs` を返すと、個々の引数を書き換えられます。

`@plugin.on(tool.edit_args)` で購読します。

```python
tool.edit_args: Hook[ToolProposed, ModifyArgs | None] = Hook('pre_tool_call', ToolProposed, (ModifyArgs,), 'edit')
handler(ctx: HookContext, event: ToolProposed) -> ModifyArgs | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ToolProposed`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-proposed)、[`ModifyArgs`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#modify-args)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### tool.finished {#tool-finished}

ツール呼び出しが結果を返すか、失敗するか、ブロックされた後に発火します。

`@plugin.on(tool.finished)` で購読します。

```python
tool.finished: Hook[ToolFinished, None] = Hook('post_tool_call', ToolFinished)
handler(ctx: HookContext, event: ToolFinished) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ToolFinished`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-finished)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### tool.started {#tool-started}

チェックと承認を通過した後、ツールが実行される直前に発火します。

`@plugin.on(tool.started)` で購読します。

```python
tool.started: Hook[ToolStarted, None] = Hook('on_tool_start', ToolStarted)
handler(ctx: HookContext, event: ToolStarted) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ToolStarted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-started)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### tool.transform_result {#tool-transform_result}

ツールの結果が会話に加わる前に発火します。`ReplaceResult` を返すと、結果を変更できます。

`@plugin.on(tool.transform_result)` で購読します。

```python
tool.transform_result: Hook[ToolResultReady, ReplaceResult | None] = Hook('transform_tool_result', ToolResultReady, (ReplaceResult,), 'transform')
handler(ctx: HookContext, event: ToolResultReady) -> ReplaceResult | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`ToolResultReady`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-result-ready)、[`ReplaceResult`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#replace-result)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## transcription {#transcription}

音声文字起こしのリクエストです。

`from hermes_sdk import transcription` または `from hermes_sdk.hooks import transcription`

### transcription.before_start {#transcription-before_start}

音声プロバイダーが選ばれた後、実行される前に発火します。`TranscriptionOverrides` を返すと、
リクエストを調整できます。

`@plugin.on(transcription.before_start)` で購読します。

```python
transcription.before_start: Hook[Transcribing, TranscriptionOverrides | None] = Hook('pre_transcription', Transcribing, (TranscriptionOverrides,))
handler(ctx: HookContext, event: Transcribing) -> TranscriptionOverrides | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`Transcribing`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#transcribing)、[`TranscriptionOverrides`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#transcription-overrides)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## turn {#turn}

ユーザーのメッセージ1件と、それに対するエージェントの作業です。

`from hermes_sdk import turn` または `from hermes_sdk.hooks import turn`

### turn.before_start {#turn-before_start}

ターンごとに、最初のモデルリクエストの前に1回発火します。`AddContext` または `BlockTurn` を返します。

`@plugin.on(turn.before_start)` で購読します。

```python
turn.before_start: Hook[TurnInput, TurnAction | None] = Hook('pre_llm_call', TurnInput, (BlockTurn, AddContext))
handler(ctx: HookContext, event: TurnInput) -> BlockTurn | AddContext | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`TurnInput`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-input)、[`TurnAction`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-action)、[`BlockTurn`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#block-turn)、[`AddContext`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#add-context)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### turn.before_verify {#turn-before_verify}

コードを編集したターンが終わろうとするときに発火します。`ContinueTurn` を返すと、作業を続けさせることができます。

`@plugin.on(turn.before_verify)` で購読します。

```python
turn.before_verify: Hook[VerifyStop, ContinueTurn | None] = Hook('pre_verify', VerifyStop, (ContinueTurn,))
handler(ctx: HookContext, event: VerifyStop) -> ContinueTurn | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`VerifyStop`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#verify-stop)、[`ContinueTurn`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#continue-turn)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### turn.end {#turn-end}

結果にかかわらず、ターンが終わったときに発火します。ターンごとの後片付けに使ってください。

`@plugin.on(turn.end)` で購読します。

```python
turn.end: Hook[TurnEnded, None] = Hook('on_session_end', TurnEnded)
handler(ctx: HookContext, event: TurnEnded) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`TurnEnded`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-ended)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### turn.interim_message {#turn-interim_message}

最終的な返信の前に、アシスタントがターンの途中でテキストを表示したときに発火します。

`@plugin.on(turn.interim_message)` で購読します。

```python
turn.interim_message: Hook[InterimMessage, None] = Hook('on_interim_message', InterimMessage)
handler(ctx: HookContext, event: InterimMessage) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`InterimMessage`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#interim-message)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### turn.interrupted {#turn-interrupted}

実行中のターンが、`/stop`、`/new`、またはクライアントの停止ボタンで中断されたときに発火します。

`@plugin.on(turn.interrupted)` で購読します。

```python
turn.interrupted: Hook[LoopStopped, None] = Hook('agent_loop_stopped', LoopStopped)
handler(ctx: HookContext, event: LoopStopped) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`LoopStopped`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#loop-stopped)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### turn.reply_ready {#turn-reply_ready}

成功したターンの最終的な返信がそろった後に発火します。

`@plugin.on(turn.reply_ready)` で購読します。

```python
turn.reply_ready: Hook[TurnReply, None] = Hook('post_llm_call', TurnReply)
handler(ctx: HookContext, event: TurnReply) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`TurnReply`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-reply)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

### turn.steer_drained {#turn-steer_drained}

実行中のターンが、キューに入っていた `/steer` のテキストを取り込んだときに発火します。

`@plugin.on(turn.steer_drained)` で購読します。

```python
turn.steer_drained: Hook[SteerDrained, None] = Hook('on_steer_drained', SteerDrained)
handler(ctx: HookContext, event: SteerDrained) -> None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`SteerDrained`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#steer-drained)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。

## terminal {#terminal}

ターミナルの出力です。

`from hermes_sdk.hooks import terminal`

### terminal.transform_output {#terminal-transform_output}

取得したコマンド出力に対して、シークレットの墨消しと最終的なサイズ制限の前に発火します。
出力を変えるには `ReplaceOutput` を返します。

`@plugin.on(terminal.transform_output)` で購読します。

```python
terminal.transform_output: Hook[TerminalOutput, ReplaceOutput | None] = Hook('transform_terminal_output', TerminalOutput, (ReplaceOutput,), 'transform')
handler(ctx: HookContext, event: TerminalOutput) -> ReplaceOutput | None
```

[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook)、[`TerminalOutput`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#terminal-output)、[`ReplaceOutput`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#replace-output)、[`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context) も参照してください。
