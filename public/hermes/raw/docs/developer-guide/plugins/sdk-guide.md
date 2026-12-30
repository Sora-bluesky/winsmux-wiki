---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Python プラグインを書く"
description: "ツールと返信フックを作り、plugin.yaml を用意し、データを動かさずに register(ctx) プラグインを移行します。"
upstream_path: developer-guide/plugins/sdk-guide.md
upstream_blob: e2b3b20a0bbe6e774eebed6dc0877705493591fc
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk-guide
---

# Python プラグインを書く {#write-a-python-plugin}

:::caution カタログのプラグインは2027年1月31日までに SDK へ移行してください
2027年1月31日から、プラグインカタログの CI は、`hermes_sdk` を使っていない Python プラグインを拒否します。新規の登録申請だけでなく、すでにカタログにあるプラグインの更新も対象です。それまでは、CI は警告を出すだけです。

- **今すぐ移行してください。** [ネイティブプラグインを移行する](#migrate-a-native-plugin)から取りかかり、この日付より前に終えてください。
- **足りないものがありますか？** プラグインに必要な拡張ポイントが SDK にない場合は、早めに [issue を作成](https://github.com/NousResearch/hermes-agent/issues/new?template=feature_request.yml)し、[Discord](https://discord.gg/NousResearch) でも連絡してください。書くべき内容は[現在の SDK の対象外](#outside-the-current-sdk)に挙げています。
:::

Python SDK は Hermes Agent に同梱されています。プラグインを動かす予定のチェックアウト、またはインストール環境を使ってください。そのバージョンに作者向けコマンドが含まれているかは、`hermes plugins manifest --help` で分かります。このバージョンの Hermes Agent の API は [SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)で説明しています。[デスクトップ SDK](/hermes/docs/developer-guide/desktop-plugin-sdk/) は、これとは別の JavaScript API です。

Python プラグイン API のバージョンは `hermes_sdk.API_VERSION`（`"0.1.0-beta"`）で確認します。これは Hermes のリリースともプラグインのバージョンとも独立しています。

## パッケージにツールを1つ入れる {#put-one-tool-in-a-package}

`reply-note` という名前のディレクトリを作り、次の内容を `plugin.yaml` として保存します。

```yaml
name: reply-note
version: 1.0.0
description: Attach a short note to the next reply in this chat.
```

その隣に、次の内容を `__init__.py` として保存します。

```python
from hermes_sdk import Plugin, ToolCall

plugin = Plugin()
notes: dict[str, str] = {}

@plugin.tool
def attach_note(ctx: ToolCall, text: str) -> str:
    """Add text to the next reply in this chat."""
    notes[ctx.session_id] = text
    return "Note queued"
```

`text` はモデルが渡します。`ctx` は Hermes が渡すもので、モデルから `ctx` という名前の引数が来ると拒否します。セッションもサービスも要らないツールなら、`ctx` ごと省略できます。文字列はそのまま渡ります。構造化した出力を返すときは、JSON 互換のオブジェクトを返してください。

同じファイルに次のフックを追記します。

```python
from hermes_sdk import HookContext, ModelOutput, model

@plugin.on(model.output, hold_stream=True)
def append_note(ctx: HookContext, event: ModelOutput) -> str | None:
    note = notes.pop(event.session_id, None)
    if note:
        return f"{event.response_text} ({note})"
    return None
```

`attach_note` が `draft` を受け取り、アシスタントが `Ready` と返信すると、ユーザーには `Ready (draft)` と表示されます。その次の返信は変わりません。

`hold_stream=True` を付けると、変換が終わるまで配信を遅らせます。

- SDK のフックが保留を求めた場合、各変換は前の変換が編集した結果を受け取ります。
- 保留を求めたのが従来型のフックだけの場合、すべてのフックが元の返信を受け取り、最初に得られた空でない書き換えが採用されます。
- `hold_stream=True` で宣言した SDK の変換が失敗した場合、またはそれ以外の変換が失敗し、どのフックも書き換えを返さなかった場合、Hermes は保留中の返信を配信しません。

出力フックは配信の受領証ではありません。この例はセッションごとに1つのメモをメモリに保持し、再読み込みすると未使用のメモは失われます。

## パッケージを準備して検査する {#prepare-and-check-the-package}

次のコマンドは親ディレクトリで実行します。信頼できるコードに対してだけ実行してください。サブプロセスはトップレベルのコードも含めてパッケージをインポートしますが、`@plugin.setup` は呼び出しません。一時的なプロファイルはセキュリティ上のサンドボックスではありません。

```bash
hermes plugins manifest ./reply-note
hermes plugins manifest ./reply-note --check
hermes plugins validate ./reply-note --require-sdk
```

最初のコマンドは、エクスポートされた `plugin` をもとに `provides_tools`、`provides_hooks`、`provides_middleware` を更新します。この例では `attach_note` と `transform_llm_output` が公開されます。空のリストは省略できます。パッケージ名、バージョン、説明、依存関係、環境変数の宣言は YAML に残してください。差分を確認し、マニフェストを Python の変更と一緒にコミットします。`--check` も検証も、古くなったファイルを直してはくれません。

`--require-sdk` が受け付ける Hermes のインポートは、`hermes_sdk` とその[公開 SDK モジュール](/hermes/docs/developer-guide/plugins/sdk/)だけです。自分のファイルには相対インポートを使ってください。このルールは、ヘルパー、型だけのインポート、フォールバックの分岐にも適用されます。通常の `register(ctx)` の検証には、引き続き[従来のインポート一覧](/hermes/docs/developer-guide/plugins/public-api/)が適用されます。単独の `dashboard/plugin_api.py` は別に動きます。SDK パッケージがこのエントリーポイントをインポートする場合は、同じ SDK のルールに従う必要があります。共有の Python ヘルパーは常に対象です。

[プラグインの導入ガイド](/hermes/docs/user-guide/features/plugins/#managing-plugins)に従ってディレクトリをインストールします。Hermes に、`text` を `draft` にして `attach_note` を呼び出すよう頼んでください。`plugins.isolation` を `in_process` にした場合と `host` にした場合を、それぞれ別の使い捨てプロファイルで試します。検証に通っても、プロバイダーが接続できることや、フックがメッセージを配信できることの証明にはなりません。

## 必要に応じて機能を足す {#add-optional-capabilities}

- `@plugin.tool(available=check)` を使うと、ローカルの確認が成功するまで、ツールをモデルの一覧から外しておけます。`check()` は引数を取りません。`check(services)` と宣言した判定関数はプラグインのサービスを受け取るので、`services.secrets.get(name)` や設定を読めます。ログイン用のコマンドは登録したままにしてください。利用できることと、許可されていることは別です。
- 想定内の失敗には `ToolError("message", {"reason": "quota"})` を返します。モデルには `{"error": "message", "reason": "quota"}` が届きます。文字列以外のほかの値は JSON として送られます。
- 構造化した入力には、`ToolParams` のサブクラスを作り、そのインスタンス1つをツールの唯一のモデル入力にします。
  - Pydantic のフィールドエイリアスは公開パラメーター名になり、`ctx` は常に予約されています。デフォルト値はフィールドに宣言してください。単純な `default` はスキーマに現れますが、`default_factory` ならスキーマに出ません。
  - 既定では、Hermes は未知のキー、誤ったプリミティブ型、有限でない数値を拒否します。既存のツールが余分なキーを無視していた場合は、`class Inputs(ToolParams, extra="ignore")` でその動作を保てます。
  - 型付きのツールパラメーターは `bytes`、`bytearray`、`memoryview` を拒否します（入れ子のモデル、dataclass、`TypedDict`、`TypeAliasType` の中も含みます）。代わりに base64 でエンコードした `str` を渡してください。
  - Hermes は無効な引数をツールの実行前に拒否し、`{"error": ..., "error_type": "invalid_arguments"}` を返します。ここには、各フィールドの名前、制約、受け取った値、フィールドの `description` が示されます。`ValueError("...")` を送出する `field_validator` は、独自のメッセージを出せます。`int` の入力は `2.0` と書かれた整数値も受け付け、`2` として渡します。
- 保存済みの選択が引き続き使えるよう、既存のツールセット名は `@plugin.tool(toolset="warehouse")` で維持します。指定しない場合、ツールセットはプラグイン ID になります。`emoji` は表示用のアイコンを設定します。`requires_env=("PACKING_ZONE",)` は設定名を列挙するもので、シークレットへのアクセスを許可するものではありません。
- `plugin.include(group)` は宣言を順番どおりにコピーします。グループはそれぞれ明示的にインポートして include してください。依存するものを共有するには、普通の Python オブジェクト、束縛メソッド、クロージャを使います。setup を宣言できるのはルートのプラグインだけです。
- `@plugin.setup` では、リソースを取得したらすぐに `ctx.on_cleanup(client.close)` を呼びます（後始末の関数を返す方法もあります）。
  - `ctx.services.settings`、宣言済みの名前に対する `ctx.services.secrets.get(name)`、`ctx.services.redaction`、`ctx.services.llm`、`ctx.services.data_dir`、`ctx.services.media_dir("audio")` を使えます。メディアディレクトリのファイルは、返信に `MEDIA:<path>` が含まれているとユーザーに届きます。
  - setup のコンテキストにはチャットがありません。ツールやフックは `ctx.session.cwd` と `ctx.session.surface` を読めます。`ToolCall` の `ctx.task_id` は、チャット内の現在のタスクを示します（割り当てがなければ `None`）。
  - `plugin.auxiliary_task` で宣言したタスクを経由させるには、`services.llm.complete(messages, task="label_vision", purpose="read_label", temperature=0.25, timeout=30)` を使います。
- コマンド、skill、RPC メソッドは `plugin` に登録します。
  - `@plugin.command("voice-login")` は `(ctx, raw_args)` を受け取ります。
  - `@plugin.cli_command("voice-info", arguments=(CliArgument("user"),))` は `(ctx, args)` を受け取り、宣言した値だけが入ります。引数には、`kind=float`、`choices`、`default`、位置引数用の `optional=True`、オプション用の `repeat=True`（タプルで届きます）を宣言できます。0以外のステータスで終了するには `CliResult(text, status)` を返します。
  - `plugin.skill("listen", "guide/SKILL.md")` は、パッケージ内の相対パスのファイルを `reply-note:listen` として公開します。
  - `@plugin.rpc("voice.name")` は、RPC メソッドを `plugin.reply-note.voice.name` として提供します。

モデルからの呼び出しでは、スキーマが整数や配列を求めているのに文字列として渡された場合、Hermes がそれを直します。
その後も、フィールドの厳密な検証は行われます。
編集フックが変更なしを返した場合は、ツールの通常の拒否とステータスがそのまま残ります。
イベントは、入れ子が64段まで、値が1,000,000個までの有限な JSON データでなければなりません。
Hermes がイベントを組み立てられない場合、引数の編集フック、判断フック、`middleware.tool_request` はツールの呼び出しを拒否します。`tool.transform_result`、`terminal.transform_output`、`model.output` は、ツールの結果、コマンドの出力、返信を、プラグイン名を示す通知に置き換えます。`turn.before_start` はターンを止め、`middleware.llm_request` はリクエストを止めます。
差し止められた出力に対して、同じフックの後続の SDK 変換は実行されません。ただし、下流にある別のフック（`terminal.transform_output` の後の `tool.transform_result` など）は、その通知に対して実行されます。
`hold_stream=True` で保留された返信は、これではなく前述の保留のルールに従います。
ゲートウェイのフックと観測用のフックは、警告を1回出してスキップされます。
タイムアウト付きで動く同期フックの呼び出しでは、Hermes が時間内にイベントを届けられない場合も同じ扱いになります。`plugins.hook_callback_timeout` は、プラグインがイベントを受け取った時点から数えます。
ミドルウェアが返した置き換えが有効なイベントデータでない場合も、ツールの呼び出しやリクエストは拒否されます。

`@plugin.tool(summary="Search the web")` は、レジストリに表示する短いラベルを設定します。
モデルに見せる詳しい指示は、すべて関数の docstring に書いてください。
summary がない場合、レジストリには説明の全文が使われます。

`services.settings.get(key)` は、`plugins.entries.<id>.settings`、そのエントリの `config`、元の `plugins.<id>` セクションの順に読みます。
明示的に書かれた false と null は優先されます。
書き込み先は最初の場所だけです。
処理中のプロファイルにある従来のファイルを開き直すには `services.profile_home` を使います。
プラグインの新しいファイルは `services.data_dir` に置いてください。

## 処理中のプロファイルで作業する {#work-in-the-serving-profile}

プラグインに渡された `Services` オブジェクトを保持しておいてください。`services.profile` は、それがどのプロファイルのものかを示します。
`services.profiles` は名前の一覧であり、プロファイルを切り替える許可ではありません。
`services.process_role` は、コードがプラグインホストで動いている場合でも、親プロセスの役割を示します。

| やりたいこと | 使うもの | 制約 |
| --- | --- | --- |
| 会話の履歴を読む | `services.sessions` | このプロファイルのメッセージを一覧、検索、閲覧できます。使用中のセッションは削除できません。 |
| 進捗を投稿する | `ctx.session.post(text)` | 受領証を保持しておくと、同じチャットのそのメッセージを編集できます。編集の前に `ok` を確認してください。 |
| 選択肢から選んでもらう | スラッシュコマンド内の `ctx.ask_choice(title, choices)` | キャンセルされた場合や選択画面を出せない場合は `None` を返します。ローカルのコマンドでは `CliUI` を使います。 |
| ツールの呼び出し中に承認を求める | `register(ctx)` のコンテキストの `ctx.request_approval(action, reason, rule_key=...)` | `True` になるのは、人が許可した場合だけです。[ツールの実行中に承認を求める](/hermes/docs/developer-guide/plugins/#ask-for-approval-while-a-tool-runs)を参照してください。 |
| ツールを呼び出す | `services.tools.call(name, args)` | 実行中のツールの選択、承認、中断の状態が引き続き適用されます。 |
| MCP サーバーを呼び出す | `services.mcp.call(server, tool, args)` | 運用者がプラグインの `mcp_allowlist` でそのサーバーを許可している必要があります。 |
| 作業を予約する | `services.cron.create(schedule, prompt)` | 一覧、編集、一時停止、再開、削除ができるのは、このプラグインのジョブだけです。スケジューラーが失敗しても、ジョブが保存されたまま残ることがあります。再試行の前に一覧を確認してください。 |
| バックエンドを選ぶ | `services.models` と `services.backends` | 自分が登録したバックエンドには `update_config` を使います。プロファイルのファイルは編集しないでください。 |
| モデルが選べるサブエージェントの選択肢をユーザーにも示す | `services.backends.task_choices()` | 選択中のバックエンドがタスクごとに受け付けるフィールドと値を返します。バックエンドの設定は決して含まれません。選択肢がない場合や、バックエンドが読み込まれていない場合は空になります。 |
| データを取得する | `services.http.request` | 接続先の確認と、宣言済みの認証の適用はホストが行います。 |
| プラグインの状態を保存する | `services.state`（[`StateService`](/hermes/docs/developer-guide/plugins/sdk/services/#state-service)） | `data_dir` のファイルとは別の、JSON のキーバリューストアです。 |

`services.state` と `services.settings` では、`get()` のデフォルト値に `None` などの JSON 値を渡してください。host モードでは、番兵として使う `object()` の同一性は保たれません。
インストール済みの skill のフォルダーには `services.skills()` を、`display.language` や `terminal.backend` には `services.host_settings.get(key)` を使います。
`services.secrets.set` は、必須として宣言した名前だけを受け付け、管理者による固定を尊重します。これを使ってほかのプラグインの設定を書き込むことはできません。

テンプレートは、`plugin.blueprint` と、`hermes_sdk.services` の `BlueprintSlot` で宣言します。
パッケージ内の翻訳には `plugin.locale_dir` を使います。
`@plugin.idle_task` は Hermes が待機しているときに実行されます。
setup で `ctx.spawn(coro)` を呼ぶと、バックグラウンドの処理がその有効化に結び付きます。
Hermes はアンロード時に、終わっていない処理をキャンセルします。
有効化ごとの状態は、モジュールのトップレベルではなく setup に置いてください。

## 呼び出しを変更する場所を選ぶ {#choose-the-right-point-to-change-a-call}

| 目的 | 宣言 | 結果 |
| --- | --- | --- |
| 検証の前にツールのリクエストを置き換える | `@plugin.middleware(middleware.tool_request)` | 入力全体を持つ `middleware.ReplaceArgs`、または `None` |
| 個々の引数を変更する | `@plugin.on(tool.edit_args)` | 部分的なパッチを持つ `ModifyArgs` |
| 提案されたツール呼び出しを観測する | `@plugin.on(tool.observe_call)` | 戻り値はありません。表現できない入力はスキップされ、観測側が失敗しても呼び出しが拒否されることはありません。 |
| 続行するかを判断する | `@plugin.on(tool.before_call)` | 編集と検証の後に、`ToolBlock`、`RequestApproval`、または `None` |
| 検査済みのツールを包む | `@plugin.middleware(middleware.tool_execution)` | 1回だけ先へ渡すか、`middleware.Return` を返します。後から引数を変えた場合、承認は使い回せません。 |
| モデルへの入力を変更する | `@plugin.middleware(middleware.llm_request)` | 見えているフィールドをすべて持つ `middleware.ReplaceRequest` |
| モデルの試行を観測する | `@plugin.middleware(middleware.llm_execution)` | `next_call()` が返した `Forward` をそのまま返します。動作中のストリームとクライアントは Hermes 側に残ります。 |

`middleware` と `tool` は `hermes_sdk` から、判断の型は `hermes_sdk.hooks` からインポートします。リクエストのハンドラーは `(ctx, event)` を受け取ります。実行のハンドラーはさらに `next_call` を受け取りますが、これはハンドラーが戻ると無効になります。判断フックが `None` を返すのは「意見なし」という意味です。ブロックは承認の要求より優先されます。人に見せる承認画面には `plugin.approval_transport` を使います。承認画面は、秘匿処理済みのリクエストを受け取って `request.respond(choice)` を返します。リクエスト ID、ダイジェスト、期限、許可された選択肢は Hermes が確認します。

ミドルウェアも、ツールやフックと同じように、現在のプロファイルの `ctx.services` を受け取ります。
イベントのデータには、元から切り離された辞書とリストが使われます。
これらの値は、コピーしたり、編集したり、JSON に変換したりできます。
Hermes が下流に送る内容が変わるのは、編集した値を返したときだけです。
JSON でないツールの結果に対しては、`next_call()` が、`lossy=True` と、長さを制限したテキストのプレビューを `value` に持つ `Forward` を返します。
元の結果を保つには同じ `Forward` を返し、差し止めるには `middleware.Return` を使います。

モデルのリクエストでは、`logit_bias` のトークン ID は文字列です。Bedrock Converse の画像バイト列と、秘匿処理された推論内容は base64 の文字列になります。
残す場合も置き換える場合も、base64 のままにしてください。
Hermes は送信前にデコードし、置き換えた値が有効な base64 でなければリクエストを拒否します。
置き換えなければ、元のリクエストがそのまま送られます。

従来型の出力変換は、元の入力を受け取ります。
そのうち最初に得られた使える答えが SDK の変換に渡り、SDK の変換は登録順に実行されます。
ストリームを保留しているのが従来型のプラグインだけなら、これまでどおり、すべての購読者の中で最初の空でない返信が採用されます。

`middleware.llm_request` のコールバックは、`middleware.BlockRequest(message="Stopped locally")` を返して送信そのものを拒否できます。
`event.has_private_fields` は、編集できる範囲の外にあるフィールドをホストが保持していることを示します。
置き換えだけでは、それらのフィールドを取り除けません。

ローカルの経路では、プラグインは `ReplaceRequest` と `extra_headers` を通じて、自分の帰属情報を示す `X-<id>-Client`、`-Session`、`-Turn`、`-Request-ID` を置き換えられます。
値は `hermes` と、それぞれに対応する現在の ID でなければなりません。
`example-metadata` という名前のプラグインは、マニフェストに `telemetry_namespace: example` を設定すると、既存のヘッダー名を保てます。
ヘッダーの照合では大文字と小文字を区別しません。
ほかのプラグインの既存のヘッダーはそのまま残ります。

`event.route_locality` を読むと、LAN のアドレスを受け取らずに、HTTP の経路が `loopback`、`private`、`remote` のどれかを区別できます。
`None` は不明を意味します。
この分類は経路についての手がかりであり、非公開データの送信やヘッダーの追加を許可するものではありません。

通信のオプションを置き換えずにプロバイダーの推論を調整するには、`middleware.ReplaceRequest(event.request, reasoning=middleware.EffortEdit("high"))` を返します。
Hermes は `event.effort_carrier` に従い、それがなければ `reasoning_effort` を使います。
適応的な推論には `carrier="output_config"` を使います。入れ子の推論を有効にするには `carrier="extra_body.reasoning"` と `enabled=True` を使います。
`EffortEdit(None)` は effort のキーを取り除きます。
関係のないフィールドはプロバイダー側に残ります。
モデルの実行を包むミドルウェアは、取得できる場合、応答のテキスト、選択肢、ツールの呼び出し、対数確率、使用量の、サイズを制限したコピーを受け取ります。
その内容を見られない場合でも、元の `Forward` を返してください。

## プロバイダーとプラットフォーム {#providers-and-platforms}

診断用に `ctx.services.has_provider("transcription", "reader")` を呼ぶと、有効なプロファイルでそのスロットにプラグインが登録されているかをホストに問い合わせます。この問い合わせは、ホスト経由で動く CLI でも使えます。認証情報の確認やサービスへの接続は行いません。

プロバイダーの基底クラスは `hermes_sdk.providers` からインポートします。音声合成、文字起こし、画像や動画の生成、ブラウザ、ターミナル、ウェブ検索、委任、コンテキストエンジン、参照では、インスタンスを `plugin.provider(instance)` に渡します。モデルのパッケージは `kind: model-provider` を宣言し、`ModelProvider` か `ProviderProfile` のインスタンスを公開します。メモリーマネージャーごとに新しいインスタンスを渡すには、`plugin.memory(factory)` を使います。メモリーの選択と終了処理はメモリーマネージャーの担当です。パッケージに一般のプラグイン検出も必要な場合は、`kind: standalone` を明示的に宣言し、そのパッケージを有効にしてください。

`plugin.platform(Platform(name="relay", label="Relay", available=available, create=create))` は、ゲートウェイのトランスポートを登録します。
ゲートウェイはアダプターごとに `create(services)` を呼びます。
プラグインを再読み込みしても、コードが変わっていない接続中のアダプターは動き続け、その `services` も切断されるまで使えます。
`Outbound` のメッセージを送り、`Receipt` を返す `PlatformAdapter` を返してください。
その `connect` メソッドは `dispatch` と `report_failure` を受け取ります。
この2つは、その接続の間だけ保持してください。
受信したメッセージには `dispatch(Inbound(...))` を、リスナーが予期せず止まったときには `report_failure(reason, retryable=True)` を await します。
各レコードは `hermes_sdk.platform` からインポートします。
`cards=True` は、トランスポートが `ApprovalCard` と `ClarifyCard` の内容を描画できる場合にだけ設定してください。

Telegram では、`button_data(prefix, value)` を `@plugin.button(prefix)` と組み合わせて使います。
`@plugin.http_route(method, path)` は、API サーバーの `/plugins/<id>` の下に配置されます。
どちらのハンドラーも、呼び出す前にホストがアクセス権を確認します。
受信したファイルの保存には `services.media.save_inbound` を使います。
ダイレクトメッセージとグループメッセージのポリシーには `access_policy=True` を設定します。`streaming_voice=True` は、`VoiceTransport` を実装したトランスポートにだけ設定してください。

プロファイルのサービスが必要なプロバイダーでは、ファクトリーを `plugin.provider` に渡します。
Hermes は、有効化のときと、専用のローダーが新しいプロバイダーを求めたときに、`Services` を渡してこれを呼び出します。
プロファイルの値は、検証中ではなくプロバイダーのメソッドの中で読んでください。
宣言済みの `ComputerUseProvider` は `computer_use.backend` で選びます。ドライバーには `plugins.isolation: in_process` が必要です。
ドライバーは `input_target()` で入力先を報告できます。

`ExternalProcess(acp=AcpOptions(...), ...)` は、どちらのローダーでも組み込みの ACP クライアントを使います。
`keep_env` には、認証情報そのものではなく、宣言済みのプロファイルの値を指定してください。
独自のクライアントは、同期の補完用に `create` を、非同期の補完用に `acreate` を用意します。
そのモデルファクトリーは、プロファイルのファイルを開かずに `services.login_dir` と `services.owner_setting(key)` を読めます。

一覧を保存するモデルプロファイルには `plugin.model_provider(factory)` を使います。
ファクトリーは `ModelServices` を受け取り、`ModelProvider` か `ProviderProfile` を返します。
`hermes-cli/<version>` に入れるリリース番号には `services.version` を使います。
`ApiEndpoint` と `ExternalProcess` は `hermes_sdk.models` からインポートします。
独自のプロセスクライアントには、プールした CLI ログインを管理するものも含めて、`plugins.isolation: in_process` が必要です。
プロファイルを切り替えたときに正しいディレクトリが選ばれるよう、`services.data_dir` はプロバイダーの呼び出しのたびにその中で読んでください。
管理対象のプラグインの状態は、既存のハッシュ付きディレクトリ `plugin-data/agent-plugin-<slug>-<hash>` に置かれたままです（持ち運び可能な `agent-plugin-*` の `data_namespace` が設定されている場合は `plugin-data/<data_namespace>`）。一方、SDK の `services.data_dir` は専用の `sdk_data_dir` を使います（正規のネイティブパッケージ ID では `plugin-data/<id>`）。
`services.secrets.get(name)` は、プロファイルを組み立てるときではなく、メソッドの中で読んでください。
その名前は `requires_env` か `optional_env` で宣言します。
抽出用のプロセスは認証情報を受け取りません。
シークレットの値をプロファイルのフィールドに入れないでください。

登録後は、`services.settings.provider("image_gen", "paint", "model")` で、自分のプロバイダーの設定を1つ読めます。
対応する系統は `image_gen`、`video_gen`、`tts`、`transcription` です。
公開されているキーは `model`、`api`、`key_env` です。
環境変数名を設定で指定した場合も、マニフェストでの宣言は必要です。
`services.media.cache("image", url)` は、ホストがリダイレクトとダウンロードサイズを確認した後に、ローカルのパスを返します。
動画には `"video"` を使います。
`services.media.stream_pcm` は同期の受け取り関数を取ります。
次のチャンクを求めるには `True` を返してください。

`services.inventory()` は、このプロファイルに登録されているプラグインとツールを一覧にします。
`ctx.session.cron` は現在の cron 実行を示し、cron の外では `None` を返します。
従来の `plugins.<id>` エントリがない場合や、マッピングでない場合は、デフォルト値を使えます。

ターンのスナップショットと圧縮のイベントには `hermes_sdk.context` を、セッションに結び付いた履歴には `hermes_sdk.memory.MemoryStore` を使います。
ターミナルのプロバイダーは、どちらのモードでも `create_environment` から `HostSandbox.open(...)` を返せます。
これは `hermes_sdk.terminal` からインポートします。
`ScriptBackend` は動作中のプロセスのハンドルを所有するため、`in_process` が必要です。

`BrowserPageBackend` には、`in_process` と、同梱、検証済み、公式のいずれかのプラグインであることが必要です。
その `evaluate` メソッドは `PageValue` を返します。

## 現在の SDK の対象外 {#outside-the-current-sdk}

- **グローバル設定:** プラグインが読み書きできるのは自分の設定だけで、`config.yaml` の任意のキーは扱えません。モデルの選択とロールバックはホストが担当します。
- **環境ファイル:** プラグインは、宣言したシークレットを読み、ユーザーがどこで設定できるかを案内できます。SDK を通じて `.env` に任意の項目を書き込むことはできません。
- **保管庫と経路選択:** ブラウザ保管庫からの入力、プロバイダーの生の認証ヘッダー、認証情報ストア、内部の階層ルーティングはホストが担当します。ブラウザプロバイダーになっても、保管庫の操作はできません。宣言済みの OAuth クライアントには `services.oauth` を使ってください。

プラグインがこれらのどれか、または SDK にないほかの何かに依存している場合は、今のうちに拡張ポイントの追加を依頼してください。プラグイン名、必要なもの、現在使っている従来の API を書いて [issue を作成](https://github.com/NousResearch/hermes-agent/issues/new?template=feature_request.yml)し、[Discord](https://discord.gg/NousResearch) でも早めに連絡してください。2027年1月31日のカタログの期限より、十分に余裕を持って行ってください。

SDK のインポート検査は、代わりに Hermes の内部モジュールを使うことを認めません。

### モデルプロバイダーを別のプラグインに同梱する {#ship-a-model-provider-with-another-plugin}

親のマニフェストの `provides_model_providers: [route]` に、直下の子ディレクトリを列挙します。`route/plugin.yaml` には独自の `kind: model-provider` を書き、`route/__init__.py` で `ProviderProfile` を宣言します。Hermes はこれをその場所のまま読み込みます。親を無効にするか削除すると、そのプロファイルは新しい検索の対象から外れ、キャッシュ済みの抽出結果も削除されます。フォルダーを別のプラグインディレクトリにコピーしないでください。同梱したプラグインのデータディレクトリ、ログイン用フォルダー、`plugins.entries.<id>.settings` は、`route/plugin.yaml` の `name` ではなく、`<plugin folder>/route` に属します。

## CLI のサブコマンドを追加する {#add-a-cli-subcommand}

コマンド名に空白を入れると、その後ろがサブコマンドになります。`hermes notes watch --seconds 2` は次のハンドラーを実行します。ハンドラーのないグループでは、サブコマンドの指定が必須です。独自のハンドラーを持つグループはオプションも宣言でき、そのオプションはサブコマンドの前に書きます。

```python
from hermes_sdk import CliArgument, CliContext, Plugin

plugin = Plugin()

@plugin.cli_command("notes watch", arguments=(CliArgument("--seconds", kind=int, default=5),))
def watch(ctx: CliContext, args):
    ctx.echo("Watching notes. Press Ctrl-C to stop.")
    while not ctx.wait(args["seconds"]):
        ctx.echo("Still watching")
    return "Stopped"
```

`echo` と `wait` はハンドラーのスレッドで呼び出してください。1回目の Ctrl-C は、後始末のために `wait` を解除します。2回目でステータス 130 で終了します。ホスト経由で動くハンドラーは、ターミナルの標準入力を読めません。

## 宣言済みの OAuth クライアントを使う {#use-a-declared-oauth-client}

`plugin.yaml` に `oauth:` を宣言し、クライアント ID の設定を `optional_env` に列挙します。サインアウト中でもログイン用のコマンドを使えるようにしておいてください。対話型の CLI からは `ctx.services.oauth.sign_in("reader")` を使い、準備ができているかは `ctx.services.oauth.status("reader").signed_in` で確認します。`sign_out("reader")` は、このプロファイルの認可を消去します。

宣言済みの HTTPS ホストには `ctx.services.oauth.request("reader", "GET", "https://api.example.com/me")` を呼び出します。ホストは認証情報を付け、リダイレクトは決してたどらず、ロックを取って更新し、拒否された認可を1回だけ再試行します。取り消された認可には、改めてサインインが必要です。`OAuthError` を捕捉して `reason` を確認してください。応答の本文はログに残さないでください。OAuth を使わない通常の `services.http.request` による取得では、応答本文の上限は `10 MiB` です（超えると `HttpError(..., "refused")` を送出します。署名付きまたは OAuth のプロバイダーリクエストには、今のところこの上限は適用されません）。

既定の保存先はプラグインに属します。プロファイルにある平坦な OAuth レコードから移行する場合、`store: provider` を使うには、マニフェストのクライアント ID が組み込みプロバイダーではなくプラグイン自身の名前でなければなりません。フィンガープリントのないレコードでは、クライアント ID、発行者、API のオリジンが一致している必要があります。確認できない場合は、ユーザーにもう一度サインインしてもらってください。

## 音声プロバイダーをプロファイルに結び付ける {#bind-speech-providers-to-a-profile}

プロバイダーのクラスかファクトリーを `plugin.speech(Voice)` に渡します。これは有効化時の `Services` を受け取り、`TTSProvider` か `TranscriptionProvider` を返します。サービスが要らないプロバイダーには `plugin.provider(instance)` を使ってください。

## ホストのポリシーを確認する {#check-host-policy}

`ctx.services.policy` は、このプロファイルを所有するホストに問い合わせます。`version()` は基準となるリリースを返します。`is_managed("tts.provider")` は、そのキーへの書き込みが運用者による固定に影響するかを確認します。実際の値がデフォルトと同じでも判定できます。

ファイルを開く前に、その絶対パスを `services.policy.check_read(path)` か `check_write(path)` に渡してください。拒否された場合はメッセージが返ります。`None` は、ホストがそのパスを拒否しなかったという意味です。必要な承認は引き続き適用されます。

ローカルのブラウザでは、移動の前に `check_navigation(url)` を呼び出します。拒否された場合は処理を止め、判定結果の `error` を返してください。そうでなければ、正規化された `url` を使います。この検査の対象は、既知のシークレットのパターン、メタデータのエンドポイント、プロファイルのウェブサイトのブロックリストです。サーバーから URL を取得する許可や、次のリダイレクトの承認にはなりません。

`cache_path(path)` は、保存済みのキャッシュのパスを、使用中のターミナルバックエンド向けに変換します。`ctx.services.redaction.redact_registered(text)` は、このプロファイルに登録された値と完全に一致する箇所を伏せます。出力全般の秘匿処理には `ctx.services.redaction.redact(text)` を使ってください。

## プラグインをオフラインでテストする {#test-a-plugin-offline}

`TestHost` と `FakeServices` を使うと、ホームディレクトリやネットワークに触れずに、ツール、フック、コマンドをメモリ上で動かせます（[テスト用 API の一覧](/hermes/docs/developer-guide/plugins/sdk/testing/)を参照）。

```python
from hermes_sdk import Plugin, ToolCall
from hermes_sdk.testing import FakeServices, TestHost

plugin = Plugin()

@plugin.tool
def greet(ctx: ToolCall, name: str) -> str:
    return f"{ctx.services.settings.get('prefix', 'hi')} {name}"

with TestHost(plugin, services=FakeServices(settings={"prefix": "hello"})) as host:
    assert host.call_tool("greet", {"name": "world"}) == "hello world"
```

setup がバックグラウンドのタスクを起動する非同期テストでは、`async with TestHost(...)`（または `await host.aclose()`）を使ってください。偽のサービスが破棄される前に、タスクの後始末が終わります。

## ネイティブプラグインを移行する {#migrate-a-native-plugin}

関連するコールバックはまとめて移してください。別に `register(ctx)` があると、エクスポートした SDK オブジェクトよりそちらが引き続き優先されます。SDK の宣言がパッケージ全体をカバーしたら、従来のエントリーポイントを削除します。

```diff
-def register(ctx):
-    ctx.register_hook("transform_llm_output", add_suffix)
+from hermes_sdk import Plugin, model
+plugin = Plugin()

-def add_suffix(response_text, **kwargs):
-    return response_text + " (draft)"
+@plugin.on(model.output)
+def add_suffix(ctx, event):
+    return event.response_text + " (draft)"
```

SDK の購読者がいる場合、出力の編集結果は次の変換に渡されます（`model.output` のフックでユーザーに見せる返信を書き換える必要があるときは、`@plugin.on(model.output, hold_stream=True)` のように `hold_stream=True` を渡します）。ネイティブだけのリストでは、既存の集約ルールがそのまま使われます。中断されたターンも含めて、ターンごとの後始末には `turn.end` を、会話全体の解放には `session.close` を使ってください。2つのプラグインが返信を編集する場合は、両方の順序でテストし、次のターンで出力が繰り返されていないかも確認します。

プラグイン ID と保存場所の構成は変えないでください。マニフェストを手元で再生成し、変更の前後で実際の結果を比べます。古いインストール環境でプラグインが読み込まれないよう、`requires_hermes` には `hermes_sdk` を含む Hermes のバージョンを設定してください。

2027年1月31日から、カタログの CI は、SDK を使っていない Python プラグインの[カタログへの登録申請と更新](/hermes/docs/developer-guide/plugins/catalog-submission/)を拒否します。それまでは警告を出すだけです。これはカタログでの検査なので、インストール済みの従来型プラグインは引き続き読み込まれます。Hermes から従来の API を削除する時期や手順は、[非推奨ポリシー](/hermes/docs/developer-guide/plugins/#deprecation-policy)に従います。
