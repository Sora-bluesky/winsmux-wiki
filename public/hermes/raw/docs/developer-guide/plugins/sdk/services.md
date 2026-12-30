---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "プロファイルのサービスとメディア"
description: "Python プラグイン SDK の、プロファイルのサービスとメディアです。"
upstream_path: developer-guide/plugins/sdk/services.md
upstream_blob: fe0425be57c6c6b5663da6fa4af012cdca6a0233
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/services
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## BackendInfo {#backend-info}

ある系統で選べるバックエンド1つを表します。Hermes 自身のものか、有効なプラグインのものです。

`available` が False のときは、動かせない理由が `reason` に入ります（ユーザー向けの直し方です）。
`route_keys` は、委任バックエンド独自のルート項目のうち、エディターが書き込めるキーです。

`from hermes_sdk import BackendInfo` または `from hermes_sdk.services import BackendInfo`

```python
BackendInfo(
    name: str,
    label: str,
    summary: str = '',
    available: bool = True,
    reason: str = '',
    route_keys: tuple[str, ...] = (),
)
```

## Backends {#backends}

バックエンドの各系統で何が選ばれているかと、プラグイン自身のバックエンドの設定を扱います。

どの系統も、選択内容と各バックエンドの設定を config.yaml に保存します。

- `delegation`: `delegation.backend` と `delegation.backends.<name>`
- `tts`: `tts.provider` と `tts.<name>`
- `transcription`: `stt.provider` と `stt.<name>`
- `web`: `web.backend` と `web.<name>`
- `browser`: `browser.cloud_provider` と `browser.<name>`

`list`、`section`、`task_choices` が使えるのは `delegation` だけです。対応していない系統では `ValueError` を送出します。
書き込みはすべて、ロックを取った1回のトランザクションで、有効なプロファイルの config.yaml に対して行われます。パッケージマネージャーが管理するインストールでは `PermissionError` を送出します。
`delegation` 以外では、管理者が固定した値を変えようとしたときにも同じ例外を送出します。
Remote Config がロックしているキーが含まれると、書き込み全体が拒否されます。

`from hermes_sdk import Backends` または `from hermes_sdk.services import Backends`

```python
class Backends(Protocol): ...
```

### Backends.list {#backends-list}

最初に Hermes 自身のバックエンド（委任では `default`）、続いて有効なプラグインのバックエンドをすべて返します。使えないものも、理由を付けて含めます。

```python
Backends.list(family: str) -> tuple[BackendInfo, ...]
```

[`BackendInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#backend-info) も参照してください。

### Backends.selected {#backends-selected}

その系統で保存されている選択を返します。未設定の場合、`delegation` では `default`、ほかの系統では空になり、Hermes が自分で選びます。

```python
Backends.selected(family: str) -> str
```

### Backends.select {#backends-select}

*name* をその系統の選択として保存します。

実行中のセッションは作られたときの選択を使い続け、次のセッションから新しい選択に切り替わります。
`now`（実行中のコマンド）を渡すと、代わりにその会話のツールを次のターンで作り直します（プロンプトキャッシュが1回切れます。フォークやサブエージェントのツールは決して作り直しません）。
動かせないバックエンドを指定した場合は、何も書き込まないうちに `ValueError` を送出します。`now` が会話を指していない場合も同じです。

`delegation` 以外では、*name* はこのプラグインが登録したプロバイダーでなければなりません（Web プロバイダーは、キーなしの無料枠があれば動かせるものとして扱います）。
また、`now` を渡すと `ValueError` を送出します。Hermes がその名前を該当のプロバイダーとして解決しない場合（同じ名前のコマンドプロバイダーがある場合など）も同じです。
モデルのターンやツールの呼び出しの最中に呼び出すと、`PermissionError` を送出します。`plugins.isolation: host` では、バックグラウンドのスレッドやタスクからの呼び出しも同じです。選択を変えられるのは、ユーザー自身によるコマンド、CLI、ダッシュボード、初期設定の操作だけです。

```python
Backends.select(family: str, name: str, *, now: CommandContext | None = None) -> None
```

[`CommandContext`](/hermes/docs/developer-guide/plugins/sdk/commands/#command-context) も参照してください。

### Backends.section {#backends-section}

公開されているルーティングの既定値と、このプラグインが持つバックエンドの設定だけを返します。

```python
Backends.section(family: str) -> Mapping[str, Json]
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

### Backends.task_choices {#backends-task-choices}

新しいセッションの `delegate_task` がモデルに示す、タスクごとの選択肢を返します。プラグイン独自のフォームで使うためのものです。

どのプラグインがバックエンドを提供していても、処理中のプロファイルの現在の設定から読み取ります。バックエンドの設定内容を返すことは決してありません。
実行中のチャットは、ツールが作られたときの選択肢を使い続けます。
選ばれているバックエンドに選択肢がない場合（`default` には常にありません）、ここでは動かせない場合、応答に失敗した場合は空になります。

この呼び出しがプラグインを読み込むことはありません。ダッシュボードのプロセスでは、プロファイルのプラグインがまだ読み込まれていないことがあります。その場合、結果は空になり、`selected` が返す名前も `list` には含まれません。
この呼び出しに対応していない Hermes のリリースには、メソッド自体がありません。`hasattr(services.backends, "task_choices")` で確認してください。

```python
Backends.task_choices(family: str = 'delegation') -> tuple[TaskChoice, ...]
```

[`TaskChoice`](/hermes/docs/developer-guide/plugins/sdk/services/#task-choice) も参照してください。

### Backends.config {#backends-config}

このプラグインが登録したバックエンド *name* の設定ブロックを、現在の config.yaml にあるとおりに返します。未設定なら空です。

```python
Backends.config(name: str, *, family: str = 'delegation') -> Mapping[str, Json]
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

### Backends.update_config {#backends-update-config}

そのブロックを読み取り、変更して書き戻します。*change* がコピーを直接編集し、結果は1回のトランザクションで保存されます。
途中で config.yaml が変わった場合は、新しいブロックに対して *change* をもう一度実行します。
このプラグインが登録していないバックエンドでは `ValueError` を送出します。

`select=True` を渡すと、同じトランザクションで *name* をその系統の選択にもします。規則は `select` と同じです。

```python
Backends.update_config(name: str, change: Callable[[dict[str, Json]], None], *, family: str = 'delegation', select: bool = False) -> None
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

## Choice {#choice}

選択画面に出す回答の1つです。`value` が、呼び出しの戻り値になります。

`from hermes_sdk import Choice` または `from hermes_sdk.services import Choice`

```python
Choice(value: str, label: str, description: str = '')
```

## Completion {#completion}

構造化された回答1件です。`data` は、回答が JSON として読み取れればその値、そうでなければ None です。

`provider` と `model` は、回答したルートを示します。`cost` は、Hermes が計算したこの呼び出しの料金です。

`from hermes_sdk import Completion` または `from hermes_sdk.services import Completion`

```python
Completion(
    text: str,
    model: str,
    data: Json = None,
    provider: str = '',
    input_tokens: int = 0,
    output_tokens: int = 0,
    cost: UsageCost | None = None,
)
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json)、[`UsageCost`](/hermes/docs/developer-guide/plugins/sdk/models/#usage-cost) も参照してください。

## CronJob {#cron-job}

このプラグインが作った予約ジョブを、処理中のプロファイルに現在保存されているとおりに表します。

`schedule` は、Hermes が表示する形式です（`every 30m`、`0 9 * * *`）。
`state` は `scheduled`、`paused`、`completed`、`error` のどれかです。
時刻は、プロファイルのタイムゾーンでの ISO 8601 形式です。

`from hermes_sdk import CronJob` または `from hermes_sdk.services import CronJob`

```python
CronJob(
    id: str,
    name: str,
    prompt: str,
    schedule: str,
    skills: tuple[str, ...],
    deliver: str,
    state: str,
    next_run_at: str | None,
    last_run_at: str | None,
    last_status: str | None,
    timezone: str | None = None,
    output_dir: str = '',
    paused_reason: str | None = None,
)
```

## CronService {#cron-service}

処理中のプロファイルにある予約ジョブのうち、このプラグインが作ったものを扱います。

ジョブは `hermes cron` のジョブと同じように、プロファイルのスケジューラーで動きます。プロンプトの検査とスケジューラーへの登録も同じです。
ほかのプラグインやユーザーのジョブは存在しないものとして扱われ、変更しようとすると `LookupError` を送出します。
受け付けられない値では、何も保存しないうちに `ValueError` を送出します。

`from hermes_sdk import CronService` または `from hermes_sdk.services import CronService`

```python
class CronService(Protocol): ...
```

### CronService.list {#cron-service-list}

このプラグインのジョブを、作成した順に返します。一時停止中のものと終了したものも含みます。

```python
CronService.list() -> tuple[CronJob, ...]
```

[`CronJob`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-job) も参照してください。

### CronService.get {#cron-service-get}

このプラグインのジョブ1件を返します。それ以外の ID では `None` を返します。

```python
CronService.get(job_id: str) -> CronJob | None
```

[`CronJob`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-job) も参照してください。

### CronService.create {#cron-service-create}

ジョブを保存して予約します。`schedule` は、`30m`、`every 2h`、cron 式なら繰り返し、ISO 形式の時刻なら1回だけ実行します。
`deliver` の既定は呼び出し元のチャットで、なければ `local` です。`repeat` は実行回数を制限します。

`paused` を指定すると、ジョブを保存するだけで、`resume` するまで予約しません。`paused_reason` を使うには、この指定が必要です。
`timezone` は、プロファイルのタイムゾーンの代わりに、予定の解釈に使う IANA タイムゾーンです。
`enabled_toolsets` は、ジョブのエージェントが使えるツールセットを、挙げたものだけに制限します。`()` なら1つも使えません。プロファイルが無効にしているツールセットを有効にすることはできません。
有効な MCP サーバーは、ここで MCP サーバーのどれかか `no_mcp` を挙げない限り、自動で加わります。

予約された実行の中でジョブを作るには、`cron.allow_agent_scheduling` が必要です（ない場合は `PermissionError`）。
ジョブを保存できても外部のスケジューラーに登録できなかった場合は、`RuntimeError` を送出します。ジョブは一覧に残り、`update`、`pause`、`resume` のどれかを呼び出すと登録をやり直します。

```python
CronService.create(schedule: str, prompt: str, *, name: str | None = None, deliver: str | None = None, skills: Sequence[str] = (), repeat: int | None = None, paused: bool = False, paused_reason: str | None = None, timezone: str | None = None, enabled_toolsets: Sequence[str] | None = None) -> CronJob
```

[`CronJob`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-job) も参照してください。

### CronService.ensure_named {#cron-service-ensure-named}

このプラグインのジョブのうち、名前が `name` と完全に一致するものを返します。なければ、`create` と同じ規則で作成します。

一時停止中や終了したジョブも、Hermes が保持している間は対象になります。既存のジョブは保存されているとおりに返し、ほかの引数を渡しても内容は変わりません。
Hermes は、終了した1回限りのジョブを、実行から `cron.completed_retention_days` 日（既定は 7 日）たつと削除します。その後に呼び出すと、ジョブをもう一度作成して予約します。1回だけ実行したいプラグインは、実行済みであることを自分で記録しておく必要があります。
有効なジョブは、スケジューラーに改めて登録します。一致するジョブが複数ある場合は `CronAmbiguousError` を送出します。
同じ Hermes プロセス内のスレッドが、ジョブを二重に作ることはありません。別々のプロセスが同時に呼び出す可能性がある場合は、プロセス側で独自のロックが必要です。

```python
CronService.ensure_named(name: str, schedule: str, prompt: str, *, deliver: str | None = None, skills: Sequence[str] = (), repeat: int | None = None, enabled_toolsets: Sequence[str] | None = None) -> CronJob
```

[`CronJob`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-job) も参照してください。

### CronService.preview_next_run {#cron-service-preview-next-run}

この予約内容で今ジョブを作った場合に、最初に実行される時刻（ISO 8601）を返します。ジョブは保存しません。

すでに過ぎた時刻では `None` を返します。予約の書式やタイムゾーンが不正な場合は `ValueError` を送出します。

```python
CronService.preview_next_run(schedule: str, *, timezone: str | None = None) -> str | None
```

### CronService.delivery_platforms {#cron-service-delivery-platforms}

ジョブの出力を受け取るプラットフォームを、小文字の名前で返します。出力を保存するだけの場合は空です。

`job_id` を省くと、この呼び出しを実行している予約された実行について答え、その外では `None` を返します。
指定すると、作成者を問わず、プロファイルに保存されているそのジョブについて答え、ジョブがなければ `None` を返します。
返すのはプラットフォームの名前だけで、チャットの情報は決して返しません。

```python
CronService.delivery_platforms(job_id: str | None = None) -> tuple[str, ...] | None
```

### CronService.agent_scheduling_allowed {#cron-service-agent-scheduling-allowed}

予約された実行が、ここでジョブを作ってよいかどうかです（`cron.allow_agent_scheduling`）。

```python
CronService.agent_scheduling_allowed: bool
```

### CronService.update {#cron-service-update}

ジョブのうち、指定した項目を変更します。`None` の項目はそのまま残ります。

```python
CronService.update(job_id: str, *, name: str | None = None, schedule: str | None = None, prompt: str | None = None, deliver: str | None = None, skills: Sequence[str] | None = None, repeat: int | None = None) -> CronJob
```

[`CronJob`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-job) も参照してください。

### CronService.pause {#cron-service-pause}

`resume` するまで、以降の実行を止めます。終了したジョブでは `ValueError` を送出します。

```python
CronService.pause(job_id: str, *, reason: str | None = None) -> CronJob
```

[`CronJob`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-job) も参照してください。

### CronService.resume {#cron-service-resume}

一時停止中のジョブをもう一度予約します。停止中に逃した実行は、プロファイルの遅れを取り戻す方針に従って扱われます。

```python
CronService.resume(job_id: str) -> CronJob
```

[`CronJob`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-job) も参照してください。

### CronService.remove {#cron-service-remove}

ジョブと保存された出力を削除します。実行中の処理があれば止めます。

```python
CronService.remove(job_id: str) -> None
```

## HostSetting {#host-setting}

`HostSettings` から読み取った値です。

`from hermes_sdk import HostSetting` または `from hermes_sdk.services import HostSetting`

```python
HostSetting = str | int | float | bool | None
```

## HostSettings {#host-settings}

処理中のプロファイルでの Hermes 自身の設定を、読み取り専用で返します。読み取れる項目は、Hermes が管理する一覧で決まっています。

`from hermes_sdk import HostSettings` または `from hermes_sdk.services import HostSettings`

```python
class HostSettings(Protocol): ...
```

### HostSettings.get {#host-settings-get}

設定1つを、config.yaml にあるとおりの値か、Hermes の既定値で返します。未設定の場合や、スカラーでない場合は `None` です。

- `display.language`
- `terminal`: `backend`、`cwd`、`home_mode`
- `browser`: `cloud_provider`、`engine`、`headed`、`command_timeout`、`inactivity_timeout`、
  `allow_private_urls`、`auto_local_for_private_urls`、`use_real_profile`、`dialog_policy`、
  `dialog_timeout_s`、`restrict_evaluate`、`allow_unsafe_evaluate`、`snapshot_threshold`
- `web`: `backend`、`search_backend`、`extract_backend`、`extract_char_limit`、
  `keyless_fallback`、`keyless_rescue`、`cache_enabled`、`cache_ttl_minutes`
- `gateway`: `trust_env`、`max_inbound_media_bytes`
- `voice`: `silence_threshold`、`voice_chat_mode`
- `auxiliary.vision`: `provider`、`model`、`base_url`（認証情報は除きます）、`timeout`、
  `temperature`

プラグインは、自分の名前が付いたキーも読み取れます。`terminal.<plugin>_*`（ダッシュはアンダースコアに変わります）と `browser.<plugin>.*` です。
ただし、認証情報が入る名前と、インストール済みのほかのプラグインに属するキーは除きます。
それ以外のキーでは `ValueError` を送出します。

```python
HostSettings.get(key: str) -> HostSetting
```

[`HostSetting`](/hermes/docs/developer-guide/plugins/sdk/services/#host-setting) も参照してください。

## HttpError {#http-error}

Hermes が送らなかったリクエスト、または完了できなかったリクエストを表します。メッセージはユーザーに見せても安全です。

`from hermes_sdk import HttpError` または `from hermes_sdk.services import HttpError`

```python
HttpError(message: str, reason: HttpFailure = 'failed')
```

[`HttpFailure`](/hermes/docs/developer-guide/plugins/sdk/services/#http-failure) も参照してください。

## HttpFailure {#http-failure}

`refused` は、その URL、ホスト、認証情報が Hermes の方針で禁止されていることを示します。`failed` は、あとで再試行すればよいことを示します。

`from hermes_sdk import HttpFailure` または `from hermes_sdk.services import HttpFailure`

```python
HttpFailure = Literal['sign_in_required', 'refused', 'failed']
```

## HttpResponse {#http-response}

サーバーの応答です。Hermes が付けた認証情報は `[REDACTED]` に置き換えられます。

`from hermes_sdk import HttpResponse` または `from hermes_sdk.services import HttpResponse`

```python
HttpResponse(status: int, headers: Mapping[str, str], body: bytes)
```

### HttpResponse.text {#http-response-text}

UTF-8 としてデコードした本文です。不正なバイトは置き換えられます。

```python
HttpResponse.text: str
```

### HttpResponse.json {#http-response-json}

JSON として解析した本文です。

```python
HttpResponse.json() -> object
```

## HttpService {#http-service}

有効なプロファイルのネットワーク方針に従って、Hermes がこのプラグインの代わりに送るリクエストを扱います。

`from hermes_sdk import HttpService` または `from hermes_sdk.services import HttpService`

```python
class HttpService(Protocol): ...
```

### HttpService.request {#http-service-request}

リクエストを1件送り、応答を返します。リダイレクトは応答として返すだけで、決してたどりません。

`auth` を指定しない場合、URL は `PolicyService.check_fetch` を通る必要があり、接続時にホスト名から解決されるアドレスもすべて公開アドレスでなければなりません。
`auth` には、このプラグインの `oauth:` クライアントか、`requires_auth` に載せた Hermes のサインインを指定します。Hermes がその認証情報を付けるのは、クライアントやサインイン自身のホストに対してだけです。
`HttpError` を送出します。`oauth:` クライアントの場合は `OAuthError` を送出します。

```python
HttpService.request(method: str, url: str, *, headers: Mapping[str, str] | None = None, json: object = None, content: bytes | None = None, auth: str | None = None, timeout: float = 30.0) -> HttpResponse
```

[`HttpResponse`](/hermes/docs/developer-guide/plugins/sdk/services/#http-response) も参照してください。

## Image {#image}

モデルに渡す画像です。`("image/png", data)` のような `(mime type, bytes)` の形で表します。

`from hermes_sdk import Image` または `from hermes_sdk.services import Image`

```python
Image = tuple[str, bytes]
```

## LlmService {#llm-service}

ホストが管理する、有効なプロファイルのモデルでチャットの応答を生成します。

`task` は、このプラグインが登録した補助タスクを選びます。ルーティングの方針はホストが守らせます。
`purpose` は、使用量の報告のために呼び出しに付けるラベルです。
`images` は最後のユーザーメッセージのあとに送られます。画像を読み取れるモデルが必要です。

`from hermes_sdk import LlmService` または `from hermes_sdk.services import LlmService`

```python
class LlmService(Protocol): ...
```

### LlmService.complete {#llm-service-complete}

メッセージを送り、返答のテキストを返します。

```python
LlmService.complete(messages: Sequence[Mapping[str, object]], *, images: Sequence[Image] = (), max_tokens: int | None = None, task: str | None = None, purpose: str | None = None, temperature: float | None = None, timeout: float | None = None) -> str
```

[`Image`](/hermes/docs/developer-guide/plugins/sdk/services/#image) も参照してください。

### LlmService.acomplete {#llm-service-acomplete}

イベントループを止めずに `complete` を実行します。

```python
LlmService.acomplete(messages: Sequence[Mapping[str, object]], *, images: Sequence[Image] = (), max_tokens: int | None = None, task: str | None = None, purpose: str | None = None, temperature: float | None = None, timeout: float | None = None) -> str
```

[`Image`](/hermes/docs/developer-guide/plugins/sdk/services/#image) も参照してください。

### LlmService.structured {#llm-service-structured}

*inputs*（テキストと画像。1つ以上必要）について、JSON の値を1つ返すよう求めます。

JSON の *schema* を渡すと、答えをそのスキーマで検証し、合わなければ `ValueError` を
送出します。答えが JSON でない場合、`data` は None のままです。

```python
LlmService.structured(instructions: str, inputs: Sequence[str | Image], *, schema: Mapping[str, object] | None = None, system: str | None = None, max_tokens: int | None = None, task: str | None = None, purpose: str | None = None, temperature: float | None = None, timeout: float | None = None) -> Completion
```

[`Image`](/hermes/docs/developer-guide/plugins/sdk/services/#image)、[`Completion`](/hermes/docs/developer-guide/plugins/sdk/services/#completion) も参照してください。

### LlmService.astructured {#llm-service-astructured}

イベントループを止めずに `structured` を実行します。

```python
LlmService.astructured(instructions: str, inputs: Sequence[str | Image], *, schema: Mapping[str, object] | None = None, system: str | None = None, max_tokens: int | None = None, task: str | None = None, purpose: str | None = None, temperature: float | None = None, timeout: float | None = None) -> Completion
```

[`Image`](/hermes/docs/developer-guide/plugins/sdk/services/#image)、[`Completion`](/hermes/docs/developer-guide/plugins/sdk/services/#completion) も参照してください。

## McpResult {#mcp-result}

MCP ツールの答え1件です。`ok` が False のときは、Hermes またはサーバーが報告したエラーが入ります。

`structured` は、ツールが `structuredContent` を送ってきた場合のその内容です。`truncated` は、
テキストの答えが 100,000 文字で切り詰められたことを示します。JSON の答えが切り詰められることはありません。

`from hermes_sdk import McpResult` または `from hermes_sdk.services import McpResult`

```python
McpResult(
    ok: bool,
    result: Json = None,
    error: str | None = None,
    structured: Json = None,
    truncated: bool = False,
)
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

## McpService {#mcp-service}

ユーザーが `mcp_allowlist` 設定でこのプラグインに許可した MCP サーバーのツールです。

`from hermes_sdk import McpService` または `from hermes_sdk.services import McpService`

```python
class McpService(Protocol): ...
```

### McpService.call {#mcp-service-call}

Hermes 自身の接続、信頼性の確認、サーキットブレーカーを通して、*server* の *tool* を呼び出します。

`plugins.entries.<plugin>.mcp_allowlist` に *server* の名前がなければ `PermissionError` を送出します。
`timeout` は 1〜600 秒の範囲に収められます。

```python
McpService.call(server: str, tool: str, args: Mapping[str, object] | None = None, *, timeout: float = 30.0) -> McpResult
```

[`McpResult`](/hermes/docs/developer-guide/plugins/sdk/services/#mcp-result) も参照してください。

## MediaService {#media-service}

プロファイルで選ばれている経路と Hermes 本体のポリシーに従って、音声や生成メディアを扱います。

`from hermes_sdk import MediaService` または `from hermes_sdk.services import MediaService`

```python
class MediaService(Protocol): ...
```

### MediaService.settings {#media-service-settings}

実際に使われる音声の設定です。プロバイダーの認証情報は含みません。

```python
MediaService.settings() -> SpeechSettings
```

[`SpeechSettings`](/hermes/docs/developer-guide/plugins/sdk/services/#speech-settings) も参照してください。

### MediaService.transcribe {#media-service-transcribe}

プロファイルで選ばれているプロバイダーを使い、ホスト側のファイル確認とアップロード確認を通して文字起こしします。

```python
MediaService.transcribe(path: str, *, model: str | None = None) -> Transcript
```

[`Transcript`](/hermes/docs/developer-guide/plugins/sdk/services/#transcript) も参照してください。

### MediaService.transcribe_local {#media-service-transcribe-local}

インストール済みのローカルの音声認識だけを使います。新たにインストールしたり、録音をアップロードしたりすることはありません。

```python
MediaService.transcribe_local(path: str, *, model: str | None = None) -> Transcript
```

[`Transcript`](/hermes/docs/developer-guide/plugins/sdk/services/#transcript) も参照してください。

### MediaService.synthesize {#media-service-synthesize}

設定されているバックエンドで読み上げます。長い返答では、ファイルが複数できることがあります。

```python
MediaService.synthesize(text: str) -> SpeechAudio
```

[`SpeechAudio`](/hermes/docs/developer-guide/plugins/sdk/services/#speech-audio) も参照してください。

### MediaService.stream_pcm {#media-service-stream-pcm}

モノラルの符号付き PCM16 のチャンクとそのサンプルレートを、同期型の受け取り関数へ送ります。

受け取り関数が `True` 以外を返すと、そのチャンクで止まります。音声がまったく届かなかった場合、
結果は `False` です。

```python
MediaService.stream_pcm(text: str, receive: Callable[[bytes, int], bool]) -> bool
```

### MediaService.cache {#media-service-cache}

期限のあるプロバイダーの URL の内容を、ホスト側のリダイレクト確認とサイズ上限を適用してキャッシュします。

```python
MediaService.cache(kind: Literal['image', 'video'], url: str) -> str
```

### MediaService.save_inbound {#media-service-save-inbound}

受け取ったファイルを、`Inbound` メッセージで使えるよう、このプロファイルのメディアキャッシュに保存します。

Hermes は、組み込みのプラットフォームと同じく、名前と種類からファイルを分類します。`kind` が使われるのは、
それだけでは決まらない場合だけです。Hermes が読めない画像には `ValueError` を送出します。

```python
MediaService.save_inbound(data: bytes, *, filename: str = '', mime_type: str = '', kind: Literal['image', 'video', 'audio', 'document'] | None = None) -> Attachment
```

[`Attachment`](/hermes/docs/developer-guide/plugins/sdk/platform/#attachment) も参照してください。

### MediaService.max_inbound_bytes {#media-service-max-inbound-bytes}

受け取ったファイルのうち、Hermes がメモリに保持することをユーザーが許している最大サイズです。`0` は上限なしを意味します。

ファイルをダウンロードする前に、通知されたサイズをこの値と比べてください。

```python
MediaService.max_inbound_bytes() -> int
```

### MediaService.accepts_images {#media-service-accepts-images}

現在のモデルの経路が、ツールの結果に直接埋め込まれた画像を受け付けるかどうかです。

```python
MediaService.accepts_images() -> bool
```

### MediaService.native_image {#media-service-native-image}

画像認識の呼び出しを別に行わず、現在のモデルに渡す埋め込み画像を用意します。

```python
MediaService.native_image(source: str, question: str) -> NativeImage
```

[`NativeImage`](/hermes/docs/developer-guide/plugins/sdk/services/#native-image) も参照してください。

## ModelServices {#model-services}

保存領域、宣言済みのシークレット、ホストの情報を読み取ります。検出の段階ではなく、プロバイダーのメソッドの中で使ってください。

`from hermes_sdk import ModelServices` または `from hermes_sdk.services import ModelServices`

```python
@dataclass(frozen=True, slots=True)
class ModelServices:
    secrets: SecretsReader = field(repr=False)
    version: str
```

[`SecretsReader`](/hermes/docs/developer-guide/plugins/sdk/services/#secrets-reader) も参照してください。

### ModelServices.data_dir {#model-services-data-dir}

有効なプロファイルの下にある、このパッケージのデータディレクトリです。

```python
ModelServices.data_dir: Path
```

### ModelServices.login_dir {#model-services-login-dir}

このパッケージの CLI サインインを置く、処理中のプロファイルのフォルダー `<profile>/cli-logins/<package>` です。

フォルダーは作成しません。Hermes 自身のサインインは、この中のフォルダーにプール用のアカウントを追加します。

```python
ModelServices.login_dir: Path
```

### ModelServices.cli_prefix {#model-services-cli-prefix}

処理中のプロファイル向けのコマンドの書き出しです。ユーザーがコピーして使う手順に載せます。

既定のプロファイルなら `hermes`、名前付きのプロファイルなら `hermes -p <name>` です。別のプロファイルがユーザーの
有効なプロファイルになっている間は、`hermes` だけではそちらが開いてしまうため、`hermes -p default` になります。

```python
ModelServices.cli_prefix: str
```

### ModelServices.owner_setting {#model-services-owner-setting}

このパッケージの設定 *key* について、インストールの所有者が決めた値です。処理対象のプロファイルが外してはならない制限に使います。

この設定を持つ所有者側の設定ファイルごとに、値を1つずつ返します。対象は、この Hermes プロセスの起動時のプロファイルと、
インストールの既定のプロファイルで、この順に並びます。処理中のプロファイル自身の設定は数えません。所有者側の
設定ファイルを読めないときは `PermissionError` を送出するので、制限する側は処理を拒否できます。

```python
ModelServices.owner_setting(key: str) -> tuple[object, ...]
```

### ModelServices.process_env {#model-services-process-env}

このパッケージが起動するプロセス用の新しい環境変数一式です。Hermes のシークレットは取り除かれています。

処理中のプロファイル向けに Hermes が組み立てます。*keep* に挙げた名前には、そのプロファイル自身の値が入ります。
PATH や HOME など、実行に必要な基本の変数は Hermes が渡します。それ以外の名前を加えるには、
`requires_env` か `optional_env` での宣言が必要です。Hermes が子プロセスに決して渡さない名前には `ValueError` を送出します。

```python
ModelServices.process_env(keep: Sequence[str] = ()) -> dict[str, str]
```

## NavigationDecision {#navigation-decision}

正規化した移動先、または拒否の結果です。ブロックリストに該当した場合は、規則の詳細が付きます。

`from hermes_sdk import NavigationDecision` または `from hermes_sdk.services import NavigationDecision`

```python
class NavigationDecision(TypedDict):
    url: str | None
    error: str | None
    host: str | None
    rule: str | None
    source: str | None
```

## OAuthError {#oauth-error}

Hermes が完了できなかったサインイン関連の操作を表します。メッセージは、そのままユーザーに見せても安全です。

`from hermes_sdk import OAuthError` または `from hermes_sdk.services import OAuthError`

```python
class OAuthError(HttpError):
    reason: HttpFailure = reason
```

[`HttpError`](/hermes/docs/developer-guide/plugins/sdk/services/#http-error)、[`HttpFailure`](/hermes/docs/developer-guide/plugins/sdk/services/#http-failure) も参照してください。

## OAuthResponse {#oauth-response}

`OAuthService.request` の呼び出しに対する答えです。

`from hermes_sdk import OAuthResponse` または `from hermes_sdk.services import OAuthResponse`

```python
OAuthResponse = HttpResponse
```

[`HttpResponse`](/hermes/docs/developer-guide/plugins/sdk/services/#http-response) も参照してください。

## OAuthService {#oauth-service}

このプラグインが `plugin.yaml` の `oauth:` で宣言した OAuth クライアントのサインインを扱います。

Hermes がブラウザーでのサインインを実行し、得られた認可を有効なプロファイルに保存します。更新はロックをかけて行い、
宣言済みのホストへのリクエストにトークンを付けます。プラグインがトークンを受け取ることはありません。
どの呼び出しも、完了できないときは `OAuthError` を送出します。

`from hermes_sdk import OAuthService` または `from hermes_sdk.services import OAuthService`

```python
class OAuthService(Protocol): ...
```

### OAuthService.status {#oauth-service-status}

このクライアントについて保存されているサインインの状態を返します。

```python
OAuthService.status(client: str) -> OAuthStatus
```

[`OAuthStatus`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-status) も参照してください。

### OAuthService.request {#oauth-service-request}

トークンを付けて、宣言済みのホストへ送信します。リダイレクトは追わずに、そのまま返します。

`401` が返ると、Hermes は認可を1回だけ更新し、同じリクエストを送り直します。ただし、拒否されたトークンを
別のリクエストがすでに置き換えていた場合、更新は行いません。

```python
OAuthService.request(client: str, method: str, url: str, *, json: object = None, content: bytes | None = None, headers: Mapping[str, str] | None = None, timeout: float = 30.0) -> OAuthResponse
```

[`OAuthResponse`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-response) も参照してください。

### OAuthService.sign_in {#oauth-service-sign-in}

ユーザーの端末から、ブラウザーでのサインインを実行します。応答できる人がいない場所では拒否されます。

`redirect_uri` を渡すと、このサインインに限り、宣言済みの値の代わりに使われます。ユーザー自身の OAuth アプリに
別の値が登録されている場合に使います。`127.0.0.1` か `localhost` の、ポート付きの `http` または `https` でなければなりません。
`https` の場合、Hermes は一時的な自己署名証明書を使うため、ブラウザーに警告が出ます。
`scopes` では、宣言済みのスコープを減らして要求できます。宣言していないスコープは要求できません。

```python
OAuthService.sign_in(client: str, *, open_browser: bool = True, timeout: float | None = None, redirect_uri: str | None = None, scopes: Sequence[str] | None = None) -> OAuthStatus
```

[`OAuthStatus`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-status) も参照してください。

### OAuthService.sign_out {#oauth-service-sign-out}

保存済みの認可をこのプロファイルから削除します。もともとなかった場合は `False` を返します。

```python
OAuthService.sign_out(client: str) -> bool
```

## OAuthStatus {#oauth-status}

宣言済みのクライアント1つについて、保存されているサインインの情報です。トークンは一切含みません。

`from hermes_sdk import OAuthStatus` または `from hermes_sdk.services import OAuthStatus`

```python
OAuthStatus(
    client: str,
    state: OAuthState,
    expires_at: float | None = None,
    scopes: tuple[str, ...] = (),
    refreshable: bool = False,
    revoked_reason: str | None = None,
)
```

[`OAuthState`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-state) も参照してください。

### OAuthStatus.signed_in {#oauth-status-signed-in}

このクライアントに、使えるサインインがあるかどうかです。

```python
OAuthStatus.signed_in: bool
```

## PolicyService {#policy-service}

ホストの設定を直接読まずに、ポリシーをホストへ問い合わせます。

`from hermes_sdk import PolicyService` または `from hermes_sdk.services import PolicyService`

```python
class PolicyService(Protocol): ...
```

### PolicyService.version {#policy-service-version}

プラグインの互換性の確認に使う、ホストのリリースです。

```python
PolicyService.version() -> str
```

### PolicyService.is_managed {#policy-service-is-managed}

ドット区切りで指定したこの設定を置き換えると、運用者が固定した値に影響するかどうかを返します。

```python
PolicyService.is_managed(key: str) -> bool
```

### PolicyService.check_read {#policy-service-check-read}

ホストによる拒否の内容、または None を返します。ホスト以外にあるワークスペースには、絶対パスを渡してください。

```python
PolicyService.check_read(path: str | Path) -> str | None
```

### PolicyService.check_write {#policy-service-check-write}

書き込みの拒否の内容、または None を返します。この確認で承認が得られるわけではありません。

```python
PolicyService.check_write(path: str | Path) -> str | None
```

### PolicyService.check_fetch {#policy-service-check-fetch}

Hermes がこの URL をサーバー側で取得しない理由、または None を返します。

`Services.http` が送信前に行うのと同じ、URL 内のシークレット、サイトのブロックリスト、プライベートアドレスの確認を行います。
リダイレクト先は、別に確認する必要があります。

```python
PolicyService.check_fetch(url: str) -> str | None
```

### PolicyService.check_navigation {#policy-service-check-navigation}

ローカルでのブラウジングについて、トークンのパターン、メタデータのエンドポイント、サイトの規則を確認します。

この確認は、サーバー側での取得を許可するものではなく、リダイレクト先も確認しません。

```python
PolicyService.check_navigation(url: str) -> NavigationDecision
```

[`NavigationDecision`](/hermes/docs/developer-guide/plugins/sdk/services/#navigation-decision) も参照してください。

### PolicyService.cache_path {#policy-service-cache-path}

ホストにある既存のキャッシュのパスを、使用中の端末バックエンドでのパスに変換します。

```python
PolicyService.cache_path(path: str) -> str
```

### PolicyService.protected_paths {#policy-service-protected-paths}

`check_write` が拒否する、認証情報のファイルとディレクトリを並べ替えて返します。ディレクトリの末尾には区切り文字が付きます。

`home` で、一覧の対象にするユーザーのホームを選びます。既定では、Hermes が保護するすべてのホームが対象です。

```python
PolicyService.protected_paths(home: str | Path | None = None) -> tuple[str, ...]
```

### PolicyService.connected_platforms {#policy-service-connected-platforms}

このプロファイルで動作中のゲートウェイが接続済みと報告しているメッセージングプラットフォームを、並べ替えて返します。動作中のゲートウェイがなければ空です。

```python
PolicyService.connected_platforms() -> tuple[str, ...]
```

## PostedMessage {#posted-message}

このプラグインがセッションのチャットに投稿したメッセージです。投稿が拒否された場合、`ok` は False になり、`error` にコードが入ります。

`from hermes_sdk import PostedMessage` または `from hermes_sdk.services import PostedMessage`

```python
@dataclass(frozen=True, slots=True)
class PostedMessage:
    ok: bool
    message_id: str | None
    error: str | None
```

### PostedMessage.edit {#posted-message-edit}

投稿済みのテキストをその場で置き換えます。編集できないチャットでは、改めて投稿します。

Hermes が編集するのは、現在の呼び出しが対象とするセッションのチャットだけです。

```python
PostedMessage.edit(text: str) -> PostedMessage
```

## ProcessRole {#process-role}

Hermes の親プロセスが何として動いているかを表します。`serve` は、`hermes serve` または `hermes dashboard` のバックエンドです。

`from hermes_sdk import ProcessRole` または `from hermes_sdk.services import ProcessRole`

```python
ProcessRole = Literal['gateway', 'tui', 'cli', 'worker', 'serve']
```

## Profiles {#profiles}

このマシンにあるプロファイルの名前と、この有効化を担当しているプロファイルです。

`from hermes_sdk import Profiles` または `from hermes_sdk.services import Profiles`

```python
Profiles(names: tuple[str, ...], active: str)
```

## RedactionService {#redaction-service}

テキストを表示したり書き出したりする前に、機密の値を伏せます。

`from hermes_sdk import RedactionService` または `from hermes_sdk.services import RedactionService`

```python
class RedactionService(Protocol): ...
```

### RedactionService.redact {#redaction-service-redact}

テキストの中で、シークレットと認識したものを伏せます。

```python
RedactionService.redact(text: str) -> str
```

### RedactionService.redact_registered {#redaction-service-redact-registered}

このプロファイルで伏せる対象として登録された値と、完全に一致するものだけを伏せます。

```python
RedactionService.redact_registered(text: str) -> str
```

### RedactionService.redact_value {#redaction-service-redact-value}

JSON の値を複製し、文字列、キー、認証情報を表す名前のフィールドに含まれるシークレットを伏せます。

伏せた結果キーが同じになった場合は、`*** (2)` のように番号を付けるので、項目が失われることはありません。

タプルはリストになります。Hermes が検証できない構造は、代わりの文字列に置き換えて返します。JSON でない値や
大きすぎる値には、`TypeError` または `ValueError` を送出します。

```python
RedactionService.redact_value(value: object) -> Json
```

[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json) も参照してください。

### RedactionService.proxy_error {#redaction-service-proxy-error}

失敗したリクエストについて、プロキシの認証情報を含まない説明文を返します。

リクエストの宛先 URL を渡し、プラグインが選んだプロキシがあれば `proxy` で指定します。リクエストを
中継した可能性のあるプロキシに、認証情報、パス、クエリのいずれかが含まれる場合、返す文に入るのは
エラーの種類とプロキシのホストだけです。それ以外の場合は、エラーの文に `redact` を適用したものになります。

ログイン情報を含むプロキシの URL は、`urls` の中にあっても認識しますが、`@` のないものは認識しません。
明示的なポートがあり、パスに `@` を含む宛先は、こうしたプロキシと見なされることがあります。

```python
RedactionService.proxy_error(exc: BaseException | str, *urls: str, proxy: str | None = None) -> str
```

## SecretsReader {#secrets-reader}

使えるのは、requires_env または optional_env に挙げた名前だけです。

`from hermes_sdk import SecretsReader` または `from hermes_sdk.services import SecretsReader`

```python
class SecretsReader(Protocol): ...
```

### SecretsReader.get {#secrets-reader-get}

宣言済みのシークレットを返します。設定されていなければ `None` を返します。

```python
SecretsReader.get(name: str) -> str | None
```

### SecretsReader.location {#secrets-reader-location}

有効なプロファイルの環境変数ファイルを示す表示用の名前です。セットアップの案内だけに使います。

```python
SecretsReader.location() -> str
```

## SecretsService {#secrets-service}

有効なプロファイルの宣言済みシークレットです。読み取りと書き込みができます。

`from hermes_sdk import SecretsService` または `from hermes_sdk.services import SecretsService`

```python
class SecretsService(SecretsReader, Protocol): ...
```

[`SecretsReader`](/hermes/docs/developer-guide/plugins/sdk/services/#secrets-reader) も参照してください。

### SecretsService.get {#secrets-service-get}

宣言済みのシークレットを返します。設定されていなければ `None` を返します。

```python
SecretsService.get(name: str) -> str | None
```

### SecretsService.location {#secrets-service-location}

有効なプロファイルの環境変数ファイルを示す表示用の名前です。セットアップの案内だけに使います。

```python
SecretsService.location() -> str
```

### SecretsService.set {#secrets-service-set}

`requires_env` または `optional_env` の値を、有効なプロファイルの環境変数ファイルに保存します。

次の名前には `ValueError` を送出します。宣言していない名前、Hermes が読み取る名前、インストール済みの別のプラグインが
必須としている名前（`requires_env`、または `config_schema` の必須のシークレット）、管理者が固定している名前です。
どのプラグインも任意として挙げている名前は、それらのプラグインで共有します。

```python
SecretsService.set(name: str, value: str) -> None
```

### SecretsService.delete {#secrets-service-delete}

宣言済みの値を、同じ規則に従ってそのファイルから削除します。ファイルにない名前は無視するので、
シェルがエクスポートしている値は残ります。

```python
SecretsService.delete(name: str) -> None
```

## Services {#services}

プラグインが所有する保存領域と、ホストの操作です。特定の会話には依存しません。

`from hermes_sdk import Services` または `from hermes_sdk.services import Services`

```python
@dataclass(frozen=True, slots=True)
class Services:
    settings: SettingsService
    secrets: SecretsService
    llm: LlmService
    redaction: RedactionService
    policy: PolicyService
    oauth: OAuthService
    sessions: SessionReader
    backends: Backends
    http: HttpService
    models: ModelFacts
    tools: ToolsService
    cron: CronService
    mcp: McpService
    host_settings: HostSettings
    events: EventService = field(default_factory=_unavailable_events)
    state: StateService = field(default_factory=_unavailable_state, kw_only=True)
```

[`SettingsService`](/hermes/docs/developer-guide/plugins/sdk/services/#settings-service)、[`SecretsService`](/hermes/docs/developer-guide/plugins/sdk/services/#secrets-service)、[`LlmService`](/hermes/docs/developer-guide/plugins/sdk/services/#llm-service)、[`RedactionService`](/hermes/docs/developer-guide/plugins/sdk/services/#redaction-service)、[`PolicyService`](/hermes/docs/developer-guide/plugins/sdk/services/#policy-service)、[`OAuthService`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-service)、[`SessionReader`](/hermes/docs/developer-guide/plugins/sdk/services/#session-reader)、[`Backends`](/hermes/docs/developer-guide/plugins/sdk/services/#backends)、[`HttpService`](/hermes/docs/developer-guide/plugins/sdk/services/#http-service)、[`ModelFacts`](/hermes/docs/developer-guide/plugins/sdk/models/#model-facts)、[`ToolsService`](/hermes/docs/developer-guide/plugins/sdk/services/#tools-service)、[`CronService`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-service)、[`McpService`](/hermes/docs/developer-guide/plugins/sdk/services/#mcp-service)、[`HostSettings`](/hermes/docs/developer-guide/plugins/sdk/services/#host-settings)、[`EventService`](/hermes/docs/developer-guide/plugins/sdk/services/#event-service)、[`StateService`](/hermes/docs/developer-guide/plugins/sdk/services/#state-service) も参照してください。

### Services.media {#services-media}

処理中のプロファイルで使う、音声、キャッシュ済みメディア、埋め込み画像です。

```python
Services.media: MediaService
```

[`MediaService`](/hermes/docs/developer-guide/plugins/sdk/services/#media-service) も参照してください。

### Services.profile {#services-profile}

処理中のプロファイルの名前です。プロファイルを切り替える指定には使えません。

```python
Services.profile: str
```

### Services.profiles {#services-profiles}

このマシンにあるプロファイルの名前と、処理中のプロファイルです。

```python
Services.profiles: Profiles
```

[`Profiles`](/hermes/docs/developer-guide/plugins/sdk/services/#profiles) も参照してください。

### Services.process_role {#services-process-role}

Hermes の親プロセスの役割です。このプラグインが子プロセスで動いている場合も、親の役割を示します。

```python
Services.process_role: ProcessRole
```

[`ProcessRole`](/hermes/docs/developer-guide/plugins/sdk/services/#process-role) も参照してください。

### Services.cli_prefix {#services-cli-prefix}

処理中のプロファイル向けのコマンドの書き出しです。ユーザーがコピーして使う手順に載せます。

既定のプロファイルなら `hermes`、名前付きのプロファイルなら `hermes -p <name>` です。別のプロファイルがユーザーの
有効なプロファイルになっている間は、`hermes` だけではそちらが開いてしまうため、`hermes -p default` になります。

```python
Services.cli_prefix: str
```

### Services.skills {#services-skills}

処理中のプロファイルの skill フォルダーにある、読み込み可能なすべての skill です。無効にしたものも含みます。

```python
Services.skills() -> tuple[SkillInfo, ...]
```

[`SkillInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#skill-info) も参照してください。

### Services.inventory {#services-inventory}

このプロファイルに現在登録されているプラグイン、ツール、プラットフォームです。一覧に載っていても、ツールの呼び出しが許可されるわけではありません。

```python
Services.inventory() -> PluginInventory
```

[`PluginInventory`](/hermes/docs/developer-guide/plugins/sdk/services/#plugin-inventory) も参照してください。

### Services.has_provider {#services-has-provider}

このプロファイルに、プラグインのプロバイダー枠があるかどうかを確認します。認証情報や準備の状態は確認しません。

`register_<family>_provider` の family にあたる名前、たとえば `tts` や
`transcription` を使います。未知の family には `ValueError` を送出します。

```python
Services.has_provider(family: str, name: str) -> bool
```

### Services.data_dir {#services-data-dir}

プラグインがこれまでも使ってきた、プロファイルごとのデータのパスです。書き込む前に作成してください。

```python
Services.data_dir: Path
```

### Services.legacy_data_dir {#services-legacy-data-dir}

`ctx.state.data_dir` がこのプラグインのファイルを置いていた場所です。ファイルを `data_dir` へ移すときに使います。ディレクトリは作成しません。

```python
Services.legacy_data_dir: Path
```

### Services.curated_memory {#services-curated-memory}

処理中のプロファイルにある、整理済みメモリのファイルのテキストです。読み取り専用で、ファイルがないか読めない場合は空になります。

```python
Services.curated_memory(target: CuratedMemory) -> str
```

[`CuratedMemory`](/hermes/docs/developer-guide/plugins/sdk/services/#curated-memory) も参照してください。

### Services.profile_home {#services-profile-home}

data_dir の外にある既存のプラグインのファイルを扱うために、処理中のプロファイルの場所を求めます。

```python
Services.profile_home: Path
```

### Services.media_dir {#services-media-dir}

この種類の生成ファイルを置く、プロファイルのディレクトリです。必要に応じて作成します。

そこにあるファイルを届けるには、返答の中で `MEDIA:<path>` を単独の行に書きます。

```python
Services.media_dir(kind: MediaKind) -> Path
```

[`MediaKind`](/hermes/docs/developer-guide/plugins/sdk/services/#media-kind) も参照してください。

## SessionHit {#session-hit}

検索に一致したメッセージ1件です。一致した箇所の前後の短い抜粋が付きます。

`from hermes_sdk import SessionHit` または `from hermes_sdk.services import SessionHit`

```python
SessionHit(
    session_id: str,
    role: str,
    snippet: str,
    timestamp: float | None,
)
```

## SessionInfo {#session-info}

保存済みの会話1件を、一覧に表示される形で表したものです。時刻はエポック秒です。

`from hermes_sdk import SessionInfo` または `from hermes_sdk.services import SessionInfo`

```python
SessionInfo(
    session_id: str,
    source: str,
    title: str | None,
    model: str | None,
    started_at: float,
    last_active: float | None,
    message_count: int,
    tool_call_count: int = 0,
    transcript_revision: int = 0,
    parent_session_id: str | None = None,
    ended_at: float | None = None,
    preview: str | None = None,
)
```

## SessionMessage {#session-message}

会話の記録1行分です。役割とテキストを持ち、ツールの行には、その行を出力したツールも入ります。

`from hermes_sdk import SessionMessage` または `from hermes_sdk.services import SessionMessage`

```python
SessionMessage(
    role: str,
    text: str,
    timestamp: float,
    tool_name: str | None = None,
    message_id: str | None = None,
)
```

## SessionOrigin {#session-origin}

セッションが動いているメッセージングのチャットです。プラットフォーム自身の ID を持ちます。

`from hermes_sdk import SessionOrigin` または `from hermes_sdk.services import SessionOrigin`

```python
SessionOrigin(
    platform: str,
    chat_id: str,
    chat_type: str = '',
    thread_id: str = '',
    user_id: str = '',
    user_name: str = '',
)
```

## SessionReader {#session-reader}

処理中のプロファイルに保存されている会話です。

一覧と検索では、指定しない限り、バックグラウンドの実行元（`tool`、`oneshot`、`kanban`）を読み飛ばします。
未知のセッションや別のプロファイルに属するセッションは、空として読み取られます。それを理由に、読み取りが例外を送出することはありません。
保存領域そのものに障害があるときは、どの呼び出しも `SessionStoreError` を送出します。

`from hermes_sdk import SessionReader` または `from hermes_sdk.services import SessionReader`

```python
class SessionReader(Protocol): ...
```

### SessionReader.get {#session-reader-get}

ID が完全に一致するセッション1件を、実行元を問わず返します。未知のセッションなら `None` を返します。

```python
SessionReader.get(session_id: str) -> SessionInfo | None
```

[`SessionInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#session-info) も参照してください。

### SessionReader.lineage {#session-reader-lineage}

このセッションを含む、圧縮でつながる系列の ID を古い順に返します。未知のセッションなら空です。

一度も圧縮されていないセッションは、それ自身だけで1つの系列になります。2つの ID が同じ会話かどうかは、
`lineage(a)[0] == lineage(b)[0]` で判断できます。

```python
SessionReader.lineage(session_id: str) -> tuple[str, ...]
```

### SessionReader.list {#session-reader-list}

セッションを、最後に動きがあった時刻の新しい順に返します。先頭から `offset` 件を飛ばします。`limit` は 1〜100 です。

`sources` を渡すと、`("cron", "webhook")` のように挙げた実行元だけに絞り込み、`exclude_sources` を渡すと、挙げた実行元を除きます。
`include_internal` は、バックグラウンドの実行元も含めます。`sources` だけでは含まれません。
圧縮された `tool` の実行は、最初のセッションとして一覧に載ります。残りのセッションは `lineage` で調べられます。
委任先の子セッションが一覧に載ることはありません。`include_preview` を指定すると、`SessionInfo.preview` に値が入ります。

```python
SessionReader.list(*, limit: int = 20, offset: int = 0, sources: Sequence[str] | None = None, exclude_sources: Sequence[str] | None = None, include_archived: bool = False, include_hidden: bool = False, include_internal: bool = False, include_preview: bool = False) -> tuple[SessionInfo, ...]
```

[`SessionInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#session-info) も参照してください。

### SessionReader.transcript {#session-reader-transcript}

セッションの行を古い順に返します。`limit`（1〜100）を指定すると、新しいほうからその件数だけを返します。

`offset` は、先に新しいほうからその件数の行を飛ばします。`limit` の分ずつ増やしていくと、過去へさかのぼって読めます。

```python
SessionReader.transcript(session_id: str, *, limit: int | None = None, offset: int = 0, view: TranscriptView = 'display') -> tuple[SessionMessage, ...]
```

[`TranscriptView`](/hermes/docs/developer-guide/plugins/sdk/services/#transcript-view)、[`SessionMessage`](/hermes/docs/developer-guide/plugins/sdk/services/#session-message) も参照してください。

### SessionReader.last_messages {#session-reader-last-messages}

各セッションについて、チャットに表示される最新のメッセージを返します。1回の呼び出しで最大 100 セッションまで扱えます。

内部のプロンプト、圧縮時の要約、テキストのない返答は読み飛ばします。ターンの途中で送られたメッセージは、ユーザーが書いたとおりに読み取れます。
圧縮された直後で、セッションにほかのメッセージがない場合は、その前の区間のメッセージを返します。言葉を添えずに送られた画像では、`text` が空になります。

`roles` を渡すと、`("user", "assistant")` のように挙げた役割だけに絞り込みます。`None` の場合は、ツールの行が返ることもあります。
該当するメッセージがないセッションや、未知のセッションは、結果に含まれません。

```python
SessionReader.last_messages(session_ids: Sequence[str], *, roles: Sequence[str] | None = None) -> Mapping[str, SessionMessage]
```

[`SessionMessage`](/hermes/docs/developer-guide/plugins/sdk/services/#session-message) も参照してください。

### SessionReader.usage {#session-reader-usage}

セッション1件のトークン数と費用です。未知のセッションなら `None` を返します。

```python
SessionReader.usage(session_id: str) -> SessionUsage | None
```

[`SessionUsage`](/hermes/docs/developer-guide/plugins/sdk/services/#session-usage) も参照してください。

### SessionReader.search {#session-reader-search}

メッセージのテキストを全文検索し、よく一致したものから順に返します。`limit` は 1〜100 です。

```python
SessionReader.search(query: str, *, limit: int = 20) -> tuple[SessionHit, ...]
```

[`SessionHit`](/hermes/docs/developer-guide/plugins/sdk/services/#session-hit) も参照してください。

### SessionReader.delete {#session-reader-delete}

セッションを、圧縮でつながる系列と、委任先の子セッションごと削除し、削除した ID を返します。

ターンまたは圧縮の処理がセッションを使用している間、Hermes は `PermissionError` で拒否します。
削除のあとには、通常の後片付けと `hooks.session.deleted` の購読処理を実行します。

```python
SessionReader.delete(session_id: str) -> tuple[str, ...]
```

## SessionService {#session-service}

呼び出しが対象とするセッションです。識別情報、ワークスペース、チャットを扱います。

チャットの操作が及ぶのは、Hermes が現在の呼び出しに結び付けたこのセッションだけです。

`from hermes_sdk import SessionService` または `from hermes_sdk.services import SessionService`

```python
@dataclass(frozen=True, slots=True)
class SessionService:
    session_id: str
```

### SessionService.key {#session-service-key}

この会話に対するゲートウェイのルートキーです。ゲートウェイのセッションでなければ空になります。

```python
SessionService.key: str
```

### SessionService.origin {#session-service-origin}

メッセージングのチャットです。ローカルのクライアント、cron、セッション外からの呼び出しでは `None` になります。

```python
SessionService.origin: SessionOrigin | None
```

[`SessionOrigin`](/hermes/docs/developer-guide/plugins/sdk/services/#session-origin) も参照してください。

### SessionService.chat_type {#session-service-chat-type}

origin のチャットの種類です。メッセージングのチャットがなければ空になります。

```python
SessionService.chat_type: str
```

### SessionService.post {#session-service-post}

返答とは別に、*text* をこのセッションのチャットへすぐに表示します。拒否された場合は、それが結果として返ります。

```python
SessionService.post(text: str) -> PostedMessage
```

[`PostedMessage`](/hermes/docs/developer-guide/plugins/sdk/services/#posted-message) も参照してください。

### SessionService.ask {#session-service-ask}

選択肢から1つ選ぶよう相手に求め、その値を返します。

相手が取り消した場合や、ここで尋ねる手段がない場合は `None` を返します。尋ねられるのは、選択画面のある
クライアントで実行された、同期型のスラッシュコマンドだけです。

```python
SessionService.ask(question: str, choices: Sequence[Choice]) -> str | None
```

[`Choice`](/hermes/docs/developer-guide/plugins/sdk/services/#choice) も参照してください。

### SessionService.inject {#session-service-inject}

*text* を、このセッションの次のユーザーメッセージとしてキューに入れます。ホストが受け付けると `True` を返します。

メッセージングのチャットでは、このプラグインの設定欄に `allow_gateway_injection: true` が必要です。

```python
SessionService.inject(text: str) -> bool
```

### SessionService.cwd {#session-service-cwd}

ターンのワークスペースです。ローカルのターンでなければ、プロファイルの端末用ディレクトリになります。

```python
SessionService.cwd: str
```

### SessionService.surface {#session-service-surface}

呼び出し元のクライアントまたはメッセージングプラットフォームです。セッションの外では空になります。

```python
SessionService.surface: str
```

### SessionService.cron {#session-service-cron}

このプロファイルでこの呼び出しを実行している、スケジュールされたジョブの実行です。なければ `None` です。

委任先の子エージェントでは `None` になります。子エージェントは、スケジュールされた実行そのものではないためです。

```python
SessionService.cron: CronExecution | None
```

[`CronExecution`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-execution) も参照してください。

### SessionService.source {#session-service-source}

ローカルのセッションが作られたときに付いたラベルです。`cli`、`tui`、`gui`、`acp`、`tool`、`oneshot` のどれか、
または Hermes が自分で開始したセッションに付けるラベルです。メッセージングのチャット、cron、セッションの外では空になります。

```python
SessionService.source: str
```

### SessionService.platform {#session-service-platform}

セッションが結び付いているプラットフォームです。Hermes のクライアントで開いたゲートウェイのセッションなら `local`、
それ以外ならメッセージングプラットフォームです。セッションの外では空になります。クライアントの名前を示すのは `surface` のほうです。

```python
SessionService.platform: str
```

### SessionService.fork_origin {#session-service-fork-origin}

Hermes が会話からフォークしたエージェントでは、`background_review`、`side_question`、`plugin_fork:<plugin id>` の
どれかになります。それ以外では空です。

```python
SessionService.fork_origin: str
```

### SessionService.turn_origin {#session-service-turn-origin}

このターンを開始した Hermes 内部のきっかけです。`process_notification`、`delegation_result`、
`kanban_wake` のどれかになります。それ以外のターンではすべて `None` です。今後のリリースで値が増えることがあります。

```python
SessionService.turn_origin: str | None
```

### SessionService.turn_client {#session-service-turn-client}

このターンを送ったクライアントです。クライアントが何も名乗らなかった場合や、クライアントが送ったものでない場合は `None` です。

```python
SessionService.turn_client: ClientInfo | None
```

[`ClientInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#client-info) も参照してください。

### SessionService.viewers {#session-service-viewers}

このセッションを現在表示しているクライアントです。接続ごとに1件ずつ入ります。委任先の子エージェントでは空です。

```python
SessionService.viewers: tuple[ClientPresence, ...]
```

[`ClientPresence`](/hermes/docs/developer-guide/plugins/sdk/services/#client-presence) も参照してください。

### SessionService.webhook_delivery_platforms {#session-service-webhook-delivery-platforms}

webhook によるターンの返答が、すでに届けられることになっている先です。ログに記録するだけの場合は空です。
webhook が開始したものではないターンでは `None` になります。

```python
SessionService.webhook_delivery_platforms: tuple[str, ...] | None
```

### SessionService.in_delegated_child {#session-service-in-delegated-child}

この呼び出しが、`delegate_task` の子エージェントのために実行されているかどうかを返します。`include_subprocesses` を指定すると、
そうした子エージェントが起動したプロセスの中にいる場合も含めます。

```python
SessionService.in_delegated_child(*, include_subprocesses: bool = False) -> bool
```

### SessionService.kanban_task_id {#session-service-kanban-task-id}

このワーカーが担当している Kanban のタスクです。ワーカーの外や、ワーカーの委任先の子エージェントでは `None` になります。

```python
SessionService.kanban_task_id: str | None
```

## SessionUsage {#session-usage}

セッション1件について記録されたトークン数と費用です。

`from hermes_sdk import SessionUsage` または `from hermes_sdk.services import SessionUsage`

```python
SessionUsage(
    session_id: str,
    model: str | None,
    api_calls: int,
    input_tokens: int,
    output_tokens: int,
    cache_read_tokens: int,
    cache_write_tokens: int,
    reasoning_tokens: int,
    cost_usd: float | None,
)
```

## SettingsService {#settings-service}

このプラグインの設定を起点としたキーで、値を読み書きします。

`from hermes_sdk import SettingsService` または `from hermes_sdk.services import SettingsService`

```python
class SettingsService(Protocol): ...
```

### SettingsService.get {#settings-service-get}

設定の値を返します。設定がなければ `default` を返します。

```python
SettingsService.get(key: str, default: object = None) -> object
```

### SettingsService.set {#settings-service-set}

このプラグイン自身のセクションに設定を保存します。

```python
SettingsService.set(key: str, value: object) -> None
```

### SettingsService.provider {#settings-service-provider}

このプラグインが登録したメディアプロバイダーの公開設定を1つ読み取ります。

```python
SettingsService.provider(family: str, name: str, key: str, default: object = None) -> object
```

### SettingsService.platform {#settings-service-platform}

このプラグインが宣言したプラットフォームの `platforms.<name>` 設定です。毎回読み直します。

ほかのプラットフォームを指定すると `ValueError` を送出します。`@plugin.setup` の中でも同じです。
この処理は、Hermes がプラットフォームを登録する前に実行されるためです。

```python
SettingsService.platform(name: str) -> PlatformSettings
```

[`PlatformSettings`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-settings) も参照してください。

## SetupContext {#setup-context}

このプラグインが呼び出しを受ける前から使える、プロファイルのサービスです。

`from hermes_sdk import SetupContext` または `from hermes_sdk.services import SetupContext`

```python
@dataclass(frozen=True, slots=True)
class SetupContext:
    plugin_id: str
    services: Services
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。

### SetupContext.spawn {#setup-context-spawn}

コルーチンを、完了するか、この有効化が解除されるまで実行します。後片付けの際に、残っているタスクは取り消されます。

```python
SetupContext.spawn(coro: Coroutine[object, object, object], name: str | None = None) -> None
```

### SetupContext.on_cleanup {#setup-context-on-cleanup}

確保したリソースを解放します。セットアップの後の手順が失敗した場合も実行されます。

```python
SetupContext.on_cleanup(callback: Callable[[], None]) -> None
```

## SkillInfo {#skill-info}

処理中のプロファイルの skill フォルダーにある skill 1つです。`name` は、skill の読み込み処理が受け付ける名前です。

`enabled` が False なら、ユーザーがその skill を、すべてのプラットフォームまたは呼び出し元のプラットフォームで無効にしています。

`from hermes_sdk import SkillInfo` または `from hermes_sdk.services import SkillInfo`

```python
SkillInfo(
    name: str,
    description: str,
    category: str | None,
    enabled: bool,
    path: Path,
)
```

## StateService {#state-service}

このプラグインが所有する、永続的な JSON のキーと値の状態を読み書きし、削除します。

`from hermes_sdk import StateService` または `from hermes_sdk.services import StateService`

```python
class StateService(Protocol): ...
```

### StateService.get {#state-service-get}

保存済みの値を返します。キーがなければ `default` を返します。

```python
StateService.get(key: str, default: object = None) -> object
```

### StateService.set {#state-service-set}

このキーに JSON の値を保存します。

```python
StateService.set(key: str, value: object) -> None
```

### StateService.delete {#state-service-delete}

キーを削除します。

```python
StateService.delete(key: str) -> None
```

## TaskChoice {#task-choice}

`delegate_task` でタスクごとに指定する、決まった値から選ぶフィールド1つです。モデルに示されるとおりの内容を表します。

`parameter` は、`option` のような、設定するフィールドの名前です。`values` は、そのフィールドが受け付ける値で、バックエンドが定めた順に並びます。
`description` は、そのフィールドについてモデルが読む説明文です。

`from hermes_sdk import TaskChoice` または `from hermes_sdk.services import TaskChoice`

```python
TaskChoice(parameter: str, values: tuple[str, ...], description: str = '')
```

## ToolsService {#tools-service}

現在の呼び出しに与えられた許可と承認を使って、別のツールを呼び出します。

`from hermes_sdk import ToolsService` または `from hermes_sdk.services import ToolsService`

```python
class ToolsService(Protocol): ...
```

### ToolsService.call {#tools-service-call}

デコードしたツールの結果、または元のプレーンテキストを返します。ツールの実行中にだけ使えます。

```python
ToolsService.call(name: str, args: Mapping[str, object]) -> object
```

## CURATED_MEMORY_DELIMITER {#curated-memory-delimiter}

`Services.curated_memory` が返すテキストの中で、項目同士を区切る文字列です。

`from hermes_sdk.services import CURATED_MEMORY_DELIMITER`

```python
CURATED_MEMORY_DELIMITER = '\n§\n'
```

## BlueprintSlot {#blueprint-slot}

ブループリントにある、入力できるフィールド1つです。

`from hermes_sdk.services import BlueprintSlot`

```python
BlueprintSlot(
    name: str,
    type: str,
    label: str,
    default: Any = None,
    options: tuple = (),
    optional: bool = False,
    help: str = '',
    strict: bool = True,
)
```

## ClientInfo {#client-info}

Hermes のクライアントが自ら名乗った情報です。クライアント自身が付けたラベルにすぎないので、これを根拠に何かを許可しないでください。

`from hermes_sdk.services import ClientInfo`

```python
ClientInfo(name: str | None = None, version: str | None = None, kind: str | None = None)
```

## ClientPresence {#client-presence}

呼び出し元のセッションを表示しているクライアントの接続1つです。クライアントからの申告であり、検証はされていません。

`from hermes_sdk.services import ClientPresence`

```python
ClientPresence(
    name: str | None = None,
    kind: str | None = None,
    idle_seconds: float | None = None,
    basis: str | None = None,
    can_alert: bool | None = None,
    connection_id: str = '',
)
```

## CronAmbiguousError {#cron-ambiguous-error}

指定した名前のジョブが、このプラグインに複数あることを示します。ジョブは何も作成されていません。

`from hermes_sdk.services import CronAmbiguousError`

```python
class CronAmbiguousError(RuntimeError): ...
```

## CronExecution {#cron-execution}

cron ジョブの実行1回分です。予定外に開始した実行では、`scheduled_instant` が `None` になります。

`from hermes_sdk.services import CronExecution`

```python
CronExecution(
    job_id: str,
    job_name: str,
    execution_id: str,
    source: str,
    scheduled_instant: Optional[str],
    started_at: Optional[str],
    profile: str,
)
```

## CuratedMemory {#curated-memory}

`user` は、プロファイルの `USER.md` です。`memory` は、`MEMORY.md` にあるエージェント自身のメモです。

`from hermes_sdk.services import CuratedMemory`

```python
CuratedMemory = Literal['user', 'memory']
```

## DashboardBackend {#dashboard-backend}

`from hermes_sdk.services import DashboardBackend`

```python
class DashboardBackend(Protocol): ...
```

### DashboardBackend.build_router {#dashboard-backend-build-router}

```python
DashboardBackend.build_router(services: DashboardServices) -> APIRouter
```

[`DashboardServices`](/hermes/docs/developer-guide/plugins/sdk/services/#dashboard-services) も参照してください。

## DashboardServices {#dashboard-services}

`from hermes_sdk.services import DashboardServices`

```python
@dataclass(frozen=True, slots=True)
class DashboardServices:
    plugin_id: str
```

### DashboardServices.services {#dashboard-services-services}

現在のリクエストのプロファイルに対応する、このプラグイン自身の `Services` です。

```python
DashboardServices.services: Services
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。

### DashboardServices.reconcile_platforms {#dashboard-services-reconcile-platforms}

設定が変わったあとに、このプラグイン自身のゲートウェイプラットフォームを起動、再起動、または停止します。

```python
DashboardServices.reconcile_platforms() -> None
```

### DashboardServices.recent_sessions {#dashboard-services-recent-sessions}

表示対象のセッションを一覧にします。対象はリクエストのプロファイルで、ルーターを読み込んだプロファイルではありません。

```python
DashboardServices.recent_sessions(limit: int = 20) -> tuple[SessionSummary, ...]
```

## EventService {#event-service}

このプラグイン自身のイベントを、接続中の Hermes クライアントへ送ります。

`from hermes_sdk.services import EventService`

```python
class EventService(Protocol): ...
```

### EventService.emit {#event-service-emit}

`plugin.<plugin id>.<event>` を、JSON オブジェクトとともに、接続中のすべてのクライアントへ一斉に送ります。

`True` は、Hermes がイベントを受け付けたという意味で、クライアントが接続していたことを示すものではありません。
この形の名前を作れないイベント名やプラグイン ID には `ValueError` を、JSON でないペイロードには
`TypeError` を送出します。

```python
EventService.emit(event: str, payload: Mapping[str, object] | None = None) -> bool
```

## IdleTaskRun {#idle-task-run}

タスクの関数が受け取る値です。単純なデータなので、分離されたプラグインホストとの間でも受け渡せます（プラグインは、タスクを登録したクロージャを通して自身の `ctx` を利用します）。

`from hermes_sdk.services import IdleTaskRun`

```python
IdleTaskRun(
    name: str,
    idle_for_seconds: float,
    last_run_at: Optional[str],
    run_count: int,
)
```

## MediaKind {#media-kind}

プロファイルに専用のディレクトリがある、生成メディアの種類です。

`from hermes_sdk.services import MediaKind`

```python
MediaKind = Literal['audio', 'images', 'videos']
```

## NativeImage {#native-image}

モデルに渡す埋め込み画像です。代わりに使えるテキストの要約が付きます。

`from hermes_sdk.services import NativeImage`

```python
NativeImage(text: str, data_url: str, summary: str)
```

## OAuthFailure {#oauth-failure}

`refused` は、宣言していないクライアントやホスト、または応答できる人がいないサインインです。`failed` は、時間をおいて再試行してください。

`from hermes_sdk.services import OAuthFailure`

```python
OAuthFailure = HttpFailure
```

[`HttpFailure`](/hermes/docs/developer-guide/plugins/sdk/services/#http-failure) も参照してください。

## OAuthState {#oauth-state}

`sign_in_needed` は、ユーザーがサインインしたあとに、プラグインが `oauth:` の項目を変更したことを示します。

`from hermes_sdk.services import OAuthState`

```python
OAuthState = Literal['signed_in', 'signed_out', 'sign_in_needed', 'revoked']
```

## PluginInventory {#plugin-inventory}

ある時点での一覧です。ツールの呼び出しを許可するものではありません。

`from hermes_sdk.services import PluginInventory`

```python
PluginInventory(plugins: tuple[RegisteredPlugin, ...], tools: tuple[RegisteredTool, ...], platforms: tuple[RegisteredPlatform, ...] = ())
```

[`RegisteredPlugin`](/hermes/docs/developer-guide/plugins/sdk/services/#registered-plugin)、[`RegisteredTool`](/hermes/docs/developer-guide/plugins/sdk/services/#registered-tool)、[`RegisteredPlatform`](/hermes/docs/developer-guide/plugins/sdk/services/#registered-platform) も参照してください。

## RegisteredPlatform {#registered-platform}

ゲートウェイプラットフォーム1つと、それを登録したプラグインです。Hermes 自身のプラットフォームでは、プラグインの名前が空になります。

`from hermes_sdk.services import RegisteredPlatform`

```python
RegisteredPlatform(name: str, plugin_name: str = '')
```

## RegisteredPlugin {#registered-plugin}

検出されたプラグイン1つと、それが有効かどうかです。

`from hermes_sdk.services import RegisteredPlugin`

```python
RegisteredPlugin(
    key: str,
    name: str,
    version: str,
    kind: str,
    enabled: bool,
)
```

## RegisteredTool {#registered-tool}

登録済みのツール1つと、それが属するツールセットです。

`from hermes_sdk.services import RegisteredTool`

```python
RegisteredTool(name: str, toolset: str, description: str)
```

## SessionStoreError {#session-store-error}

プロファイルのセッションの保存領域を、読み取れなかったか更新できなかったことを示します。メッセージにパスは含まれません。

`from hermes_sdk.services import SessionStoreError`

```python
class SessionStoreError(RuntimeError): ...
```

## SpeechAudio {#speech-audio}

合成した音声のファイルです。長い返答では、複数できることがあります。

`from hermes_sdk.services import SpeechAudio`

```python
SpeechAudio(paths: tuple[str, ...], provider: str, voice_compatible: bool)
```

## SpeechSettings {#speech-settings}

プロファイルで実際に使われる音声の設定です。認証情報は含みません。

`from hermes_sdk.services import SpeechSettings`

```python
SpeechSettings(
    transcription_enabled: bool,
    transcription_provider: str,
    language: str | None,
    synthesis_provider: str,
    voice: str | None,
    wake_phrase: str,
    wake_surfaces: tuple[str, ...],
)
```

## Transcript {#transcript}

文字起こししたテキストと、それを行ったプロバイダーです。

`from hermes_sdk.services import Transcript`

```python
Transcript(text: str, provider: str)
```

## TranscriptView {#transcript-view}

`display` は、会話の保存済みの行です。圧縮によってアーカイブされた行も含みます。内部のプロンプトや圧縮時の要約など、
チャットには表示されない行も入っています。`active` は、モデルに今も渡される行です。圧縮で置き換えられた部分は、
その要約が代わりに入ります。

`from hermes_sdk.services import TranscriptView`

```python
TranscriptView = Literal['display', 'active']
```

## configure_sqlite {#configure_sqlite}

プラグイン自身のデータベースを、Hermes が使うジャーナルモードに設定し、そのモードを返します。

安全に使える場所では WAL、それ以外では `delete` になります。Hermes は、データベースを壊すおそれのある SQLite のビルドやファイルシステムでは WAL を避け、
有効なプロファイルの `database.journal_mode` に従います。すでに WAL になっているデータベースは、そのまま WAL を使います。
接続した直後、テーブルを作る前に呼び出してください。`label` は、Hermes のログに出るデータベースの名前です。
モードを設定できないときは `sqlite3.OperationalError` を送出します。この処理はプラグインと同じ場所で動くため、接続がそのプロセスの外に出ることはありません。

`from hermes_sdk.services import configure_sqlite`

```python
configure_sqlite(conn: sqlite3.Connection, *, label: str = 'plugin.db') -> str
```

## is_default_soul {#is_default_soul}

*text* が、Hermes 自身の書いた `SOUL.md`（現行版または旧版）のままで、誰も編集していないものかどうかです。

`from hermes_sdk.services import is_default_soul`

```python
is_default_soul(text: str) -> bool
```
