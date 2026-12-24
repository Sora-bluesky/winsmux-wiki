---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "ゲートウェイのプラットフォーム"
description: "Python プラグイン SDK のゲートウェイのプラットフォームです。"
upstream_path: developer-guide/plugins/sdk/platform.md
upstream_blob: 4f93a365d6822231302f2f82f170a535a1d4b12e
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/platform
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## ApprovalCard {#approval-card}

描画する承認ボタンです。各アクションは `(label, choice, style)` です。

`from hermes_sdk.platform import ApprovalCard`

```python
ApprovalCard(session_key: str, request_id: str | None, actions: tuple[tuple[str, str, str], ...])
```

## Attachment {#attachment}

受信して、このマシンに保存したファイルです。

`from hermes_sdk.platform import Attachment`

```python
Attachment(path: str, mime_type: str, text_inlined: bool | None = None)
```

## Authorized {#authorized}

このプラットフォームの送信者を、ゲートウェイの許可リストとペアリングが受け入れるかどうかを問い合わせます。

`from hermes_sdk.platform import Authorized`

```python
class Authorized(Protocol): ...
```

### Authorized.__call__ {#authorized-call}

Hermes が判断できない場合や、接続が閉じている場合も `False` です。

```python
Authorized.__call__(user_id: str, chat_type: str = 'dm', chat_id: str | None = None) -> bool
```

## ButtonHandler {#button-handler}

認可済みのボタンのタップを処理します。返したテキストが、タップへの応答になります。

`from hermes_sdk.platform import ButtonHandler`

```python
ButtonHandler = Callable[[Services, 'ButtonPress'], str | None | Awaitable[str | None]]
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services)、[`ButtonPress`](/hermes/docs/developer-guide/plugins/sdk/platform/#button-press) も参照してください。

## ButtonPress {#button-press}

宣言した接頭辞で始まるデータを持つボタンへの、ゲートウェイが認可したタップです。

`from hermes_sdk.platform import ButtonPress`

```python
ButtonPress(
    platform: str,
    chat_id: str,
    user_id: str,
    payload: str,
    message_id: str | None = None,
    thread_id: str | None = None,
)
```

## CardAdapter {#card-adapter}

承認と確認のボタンを描画するトランスポート用の `PluginAdapter` です。

`from hermes_sdk.platform import CardAdapter`

```python
class CardAdapter(PluginAdapter):
    opus_voice = False
```

[`PluginAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#plugin-adapter) も参照してください。

### CardAdapter.connect {#card-adapter-connect}

トランスポートを接続し、プラットフォームを接続済みにします。

```python
CardAdapter.connect(*, is_reconnect: bool = False) -> bool
```

### CardAdapter.disconnect {#card-adapter-disconnect}

トランスポートを切断し、そのメッセージの受け付けを止めます。

```python
CardAdapter.disconnect() -> None
```

### CardAdapter.send {#card-adapter-send}

トランスポートを通じてテキストを送信します。

```python
CardAdapter.send(chat_id: str, content: str, reply_to: str | None = None, metadata: Mapping[str, object] | None = None) -> SendResult
```

### CardAdapter.send_image {#card-adapter-send-image}

URL を指定して画像を送信します。

```python
CardAdapter.send_image(chat_id: str, image_url: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None) -> SendResult
```

### CardAdapter.send_animation {#card-adapter-send-animation}

URL を指定してアニメーションを送信します。

```python
CardAdapter.send_animation(chat_id: str, animation_url: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None) -> SendResult
```

### CardAdapter.send_voice {#card-adapter-send-voice}

ローカルの音声ファイルをボイスメッセージとして送信します。

```python
CardAdapter.send_voice(chat_id: str, audio_path: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, is_voice: bool | None = None, **kwargs: object) -> SendResult
```

### CardAdapter.play_tts {#card-adapter-play-tts}

音声の返信を送信します。必ずボイスメッセージになります。

```python
CardAdapter.play_tts(chat_id: str, audio_path: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, **kwargs: object) -> SendResult
```

### CardAdapter.send_video {#card-adapter-send-video}

ローカルの動画を送信します。

```python
CardAdapter.send_video(chat_id: str, video_path: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, **kwargs: object) -> SendResult
```

### CardAdapter.send_document {#card-adapter-send-document}

ローカルのファイルを送信します。

```python
CardAdapter.send_document(chat_id: str, file_path: str, caption: str | None = None, file_name: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, **kwargs: object) -> SendResult
```

### CardAdapter.send_image_file {#card-adapter-send-image-file}

ローカルの画像を送信します。

```python
CardAdapter.send_image_file(chat_id: str, image_path: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, **kwargs: object) -> SendResult
```

### CardAdapter.get_chat_info {#card-adapter-get-chat-info}

トランスポートを通じてチャットの情報を調べます。

```python
CardAdapter.get_chat_info(chat_id: str) -> dict[str, str]
```

### CardAdapter.receive {#card-adapter-receive}

受信したメッセージを1件、ゲートウェイへ渡します。

```python
CardAdapter.receive(message: Inbound) -> None
```

[`Inbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#inbound) も参照してください。

### CardAdapter.send_clarify {#card-adapter-send-clarify}

確認の質問をカードとして送信します。選択肢がない場合はテキストとして送信します。

```python
CardAdapter.send_clarify(chat_id: str, question: str, choices: list[str] | None, clarify_id: str, session_key: str, metadata: dict[str, object] | None = None) -> SendResult
```

## ChatInfo {#chat-info}

チャットの表示名と種類です。

`from hermes_sdk.platform import ChatInfo`

```python
ChatInfo(name: str, kind: Literal['dm', 'group', 'channel', 'forum'])
```

## ClarifyCard {#clarify-card}

ボタンとして描画する、確認の質問の選択肢です。

`from hermes_sdk.platform import ClarifyCard`

```python
ClarifyCard(
    session_key: str,
    clarify_id: str,
    choices: tuple[str, ...],
    multi_select: bool,
)
```

## DeleteTransport {#delete-transport}

自分が送信したメッセージを削除します。`EditTransport` の有無は問いません。Hermes は、トランスポートにこのメソッドがあるかどうかを自動で見つけます。

`from hermes_sdk.platform import DeleteTransport`

```python
class DeleteTransport(PlatformAdapter, Protocol): ...
```

[`PlatformAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-adapter) も参照してください。

### DeleteTransport.connect {#delete-transport-connect}

接続を開き、待ち受けを開始します。成功したかどうかを返します。

```python
DeleteTransport.connect(dispatch: Dispatch, *, report_failure: ReportFailure, is_reconnect: bool) -> bool
```

[`Dispatch`](/hermes/docs/developer-guide/plugins/sdk/platform/#dispatch)、[`ReportFailure`](/hermes/docs/developer-guide/plugins/sdk/platform/#report-failure) も参照してください。

### DeleteTransport.disconnect {#delete-transport-disconnect}

待ち受けを止め、接続を閉じます。

```python
DeleteTransport.disconnect() -> None
```

### DeleteTransport.send {#delete-transport-send}

メッセージを1件届け、その送信結果を返します。

```python
DeleteTransport.send(message: Outbound) -> Receipt
```

[`Outbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#outbound)、[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt) も参照してください。

### DeleteTransport.get_chat_info {#delete-transport-get-chat-info}

チャットの名前と種類を調べます。

```python
DeleteTransport.get_chat_info(chat_id: str) -> ChatInfo
```

[`ChatInfo`](/hermes/docs/developer-guide/plugins/sdk/platform/#chat-info) も参照してください。

### DeleteTransport.delete {#delete-transport-delete}

メッセージを削除します。メッセージがなくなったかどうかを返します。

```python
DeleteTransport.delete(chat_id: str, message_id: str) -> bool
```

## Dispatch {#dispatch}

受信したメッセージを1件、ゲートウェイに渡します。接続が閉じたあとは `RuntimeError` を送出します。

`from hermes_sdk.platform import Dispatch`

```python
Dispatch = Callable[[Inbound], Awaitable[None]]
```

[`Inbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#inbound) も参照してください。

## EditTransport {#edit-transport}

自分が送信したメッセージを変更します。Hermes は、トランスポートにこのメソッドがあるかどうかを自動で見つけます。

`from hermes_sdk.platform import EditTransport`

```python
class EditTransport(PlatformAdapter, Protocol): ...
```

[`PlatformAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-adapter) も参照してください。

### EditTransport.connect {#edit-transport-connect}

接続を開き、待ち受けを開始します。成功したかどうかを返します。

```python
EditTransport.connect(dispatch: Dispatch, *, report_failure: ReportFailure, is_reconnect: bool) -> bool
```

[`Dispatch`](/hermes/docs/developer-guide/plugins/sdk/platform/#dispatch)、[`ReportFailure`](/hermes/docs/developer-guide/plugins/sdk/platform/#report-failure) も参照してください。

### EditTransport.disconnect {#edit-transport-disconnect}

待ち受けを止め、接続を閉じます。

```python
EditTransport.disconnect() -> None
```

### EditTransport.send {#edit-transport-send}

メッセージを1件届け、その送信結果を返します。

```python
EditTransport.send(message: Outbound) -> Receipt
```

[`Outbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#outbound)、[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt) も参照してください。

### EditTransport.get_chat_info {#edit-transport-get-chat-info}

チャットの名前と種類を調べます。

```python
EditTransport.get_chat_info(chat_id: str) -> ChatInfo
```

[`ChatInfo`](/hermes/docs/developer-guide/plugins/sdk/platform/#chat-info) も参照してください。

### EditTransport.edit {#edit-transport-edit}

メッセージのテキストを置き換えます。`final` は、ストリーミングの返信の最後の編集であることを示します。

```python
EditTransport.edit(chat_id: str, message_id: str, text: str, *, final: bool) -> Receipt
```

[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt) も参照してください。

## HomeChat {#home-chat}

Hermes がプラットフォームで自発的なメッセージを送る先のチャットです。

`from hermes_sdk.platform import HomeChat`

```python
HomeChat(chat_id: str, name: str = 'Home', thread_id: str | None = None)
```

## HttpMethod {#http-method}

プラグインのルートが対応できる HTTP メソッドです。

`from hermes_sdk.platform import HttpMethod`

```python
HttpMethod = Literal['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
```

## Inbound {#inbound}

トランスポートが受信したメッセージです。

`from hermes_sdk.platform import Inbound`

```python
Inbound(
    chat_id: str,
    user_id: str,
    text: str,
    message_id: str | None = None,
    thread_id: str | None = None,
    chat_type: Literal['dm', 'group', 'channel', 'forum'] = 'dm',
    chat_name: str | None = None,
    user_name: str | None = None,
    is_bot: bool = False,
    reply_to: str | None = None,
    media: tuple[Attachment, ...] = (),
    kind: Literal['text', 'command', 'photo', 'video', 'voice', 'audio', 'document', 'sticker', 'location'] = 'text',
    user_id_alt: str | None = None,
    allow_gateway_control: bool | None = None,
    reply_expected: bool | None = None,
    channel_prompt: str | None = None,
    reply_to_text: str | None = None,
    reply_to_author_id: str | None = None,
    is_own_message: bool = False,
    acl_chat_id: str | None = None,
)
```

[`Attachment`](/hermes/docs/developer-guide/plugins/sdk/platform/#attachment) も参照してください。

## IntakeAllowed {#intake-allowed}

トランスポートがメッセージのファイルをダウンロードする前に、`access_policy` がそのメッセージを通すかどうかを問い合わせます。

`from hermes_sdk.platform import IntakeAllowed`

```python
class IntakeAllowed(Protocol): ...
```

### IntakeAllowed.__call__ {#intake-allowed-call}

`chat_id` には、メッセージの `acl_chat_id` に入る値を指定します。その値がなければ、メッセージの `chat_id` を指定します。`access_policy` がない場合は `True`、接続が閉じたあとは `False` です。

```python
IntakeAllowed.__call__(user_id: str, chat_type: str = 'dm', chat_id: str | None = None) -> bool
```

## Media {#media}

送信するファイルまたは URL です。`kind` の末尾が `_url` でないかぎり、`source` はパスです。

`from hermes_sdk.platform import Media`

```python
Media(
    kind: Literal['image', 'image_url', 'voice', 'video', 'document', 'animation_url'],
    source: str,
    filename: str | None = None,
    is_voice: bool = False,
)
```

## Outbound {#outbound}

トランスポートが送信するメッセージです。

`from hermes_sdk.platform import Outbound`

```python
Outbound(
    chat_id: str,
    text: str,
    reply_to: str | None = None,
    thread_id: str | None = None,
    payload: Media | ApprovalCard | ClarifyCard | None = None,
    metadata: Mapping[str, object] | None = None,
    origin: str | None = None,
    interim: bool = False,
    plain_text: bool = False,
    origin_session_id: str | None = None,
    delegated: bool = False,
)
```

[`Media`](/hermes/docs/developer-guide/plugins/sdk/platform/#media)、[`ApprovalCard`](/hermes/docs/developer-guide/plugins/sdk/platform/#approval-card)、[`ClarifyCard`](/hermes/docs/developer-guide/plugins/sdk/platform/#clarify-card) も参照してください。

## Platform {#platform}

1つのプロファイルで使うゲートウェイのトランスポートを宣言します。

`available` は依存関係を確認します。引数なしか、プラグインのサービスを受け取る形で呼び出されます。
`create` は、ゲートウェイのアダプターごとに新しい `PlatformAdapter` を作ります。Hermes は接続のたびに
`dispatch` と `report_failure` を渡します。その接続が終わると、どちらも使えなくなります。
`send` が承認と確認のボタンを描画する場合は、`cards` を設定してください。

`available`、`create`、`configured`、`credential`、`standalone_send` は、必須の引数をもう1つ宣言するか、
引数に `PlatformSettings` の型注釈を付けると、そのプラットフォームの `PlatformSettings` も
受け取ります。

`configured` は、ユーザーがプラットフォームを設定済みかどうかを示します。`seed` は、環境変数から読み取った `extra` の設定を
返します。この設定は `config.yaml` より優先されます。`home_channel_env` には、自発的なメッセージの送り先チャットを
入れる変数の名前を指定します。`<NAME>_NAME` と `<NAME>_THREAD_ID` で情報を補えます。
`setup` は、`hermes gateway setup` で標準の質問の代わりに実行されます。

`allowed_users_env`、`allow_all_env`、`allow_bots_env`、`group_allowed_chats_env` には、
ゲートウェイ自身の許可リストに使う変数の名前を指定します。許可リストが空なら、全員が拒否されます。
`allowlist_suppresses_pairing` を使うと、許可リストが設定されている場合に、未知の送信者へペアリングコードを渡しません。

`access_policy` は、プラットフォームの `dm_policy`、`group_policy`、`allow_from`、`group_allow_from` の
設定で拒否される受信メッセージを、ゲートウェイ自身の許可リストの処理より前に
破棄します。ユーザーが省略した設定は、`dm_policy_env`、`group_policy_env`、
`allowed_users_env`、`group_allowed_chats_env` から取得します。ポリシーがない場合は `pairing` とみなします。
`open` のポリシーには `GATEWAY_ALLOW_ALL_USERS` か `allow_all_env`（デフォルトは
`<NAME>_ALLOW_ALL_USERS`）が必要です。どちらもなければ、ゲートウェイは起動を拒否します。`access_policy_case_insensitive` を
使うと、これらのリストで ID を探すときに大文字と小文字を区別しません。`access_policy_wildcard` を使うと、
リストの項目 `*` がすべての ID に一致します。
`streaming_voice` は、音声の返信を生成しながら再生します。この場合、`create` は
`VoiceTransport` を返さなければなりません。

`standalone_send` は、接続済みのトランスポートなしでメッセージを1件届けます。たとえば、
別のプロセスで動くスケジュール済みのジョブから使います。`send_policy` は、これを使う場面を広げます。`parse_target` は、
ユーザーが入力した宛先をチャット ID とスレッド ID に変換するか、`None` を返します。宛先の解釈は、この結果で
最終的に決まります。`target_ref_syntax` も同じ変換をしますが、ヒントとして扱われます。`None` を返した場合でも、Hermes は一般的な ID の
形式を続けて試し、スケジュール済みのジョブは宛先を書かれたとおりに渡します。

`credential` は、トランスポートがサインインに使うアカウントを返します。Hermes はそのハッシュだけを保持し、
2つ目のプロファイルが同じアカウントに接続するのを拒否します。

`required_env` には、プラットフォームに必要な変数の名前を指定します。変数はすべて `plugin.yaml` で宣言しておきます。セットアップでは
これらの値を質問し、Hermes は秘密の値を、エージェントが実行するコマンドには渡しません。マニフェストの `requires_env` には
プラグインのツール用のキーも並ぶことがあるため、Hermes はその内容をコピーしません。
`env_enable_credentials` には、そのうちプラットフォームを有効にする変数の名前を指定します。`env_value_rules` は、変数ごとに、
値の検査と、検査が値を拒否したときにダッシュボードが表示するメッセージを対応付けます。`shared_env_prefixes` には、
プラグインのツールも使う変数の接頭辞を並べます。これにより、プロファイルを複製しても、プラットフォームが有効でないかぎり
それらの変数は残ります。`install_hint` は、`available` の確認で足りなかったもののインストール方法をユーザーに伝えます。
`dashboard` は、ダッシュボードにあるプラットフォームのカードの内容を設定します。

`config_connected` は、ゲートウェイがプラットフォームを接続済みとして数えるかどうかを、設定だけから判断します。
保存済みのトークンがある場合も同じです。`binds_port` は、一部の設定でだけポートを開く場合に、渡された設定がポートを開くかどうかを
示します。Hermes が `binds_port` に渡す `PlatformSettings` では、`extra` だけに値が入ります。

`from hermes_sdk.platform import Platform`

```python
@dataclass(frozen=True, slots=True, kw_only=True, config=ConfigDict(strict=True, extra='forbid'))
class Platform:
    name: str
    label: str
    available: Callable[[], bool] | Callable[[Services], bool] | Callable[[Services, PlatformSettings], bool]
    create: Callable[[Services], PlatformAdapter] | Callable[[Services, PlatformSettings], PlatformAdapter]
    cards: bool = False
    access_policy: bool = False
    access_policy_case_insensitive: bool = False
    access_policy_wildcard: bool = False
    streaming_voice: bool = False
    configured: Callable[[], bool] | Callable[[Services], bool] | Callable[[Services, PlatformSettings], bool] | None = None
    seed: Callable[[Services], Mapping[str, object]] | None = None
    home_channel_env: str = ''
    allowed_users_env: str = ''
    allow_all_env: str = ''
    allow_bots_env: str = ''
    group_allowed_chats_env: str = ''
    dm_policy_env: str = ''
    group_policy_env: str = ''
    allowlist_suppresses_pairing: bool = False
    credential: Callable[[Services], str | None] | Callable[[Services, PlatformSettings], str | None] | None = None
    standalone_send: Callable[[Services, Outbound], Receipt | Awaitable[Receipt]] | Callable[[Services, Outbound, PlatformSettings], Receipt | Awaitable[Receipt]] | None = None
    send_policy: SendPolicy | None = None
    parse_target: Callable[[str], tuple[str, str | None] | None] | None = None
    target_ref_syntax: Callable[[str], tuple[str, str | None] | None] | None = None
    config_connected: Callable[[Services], bool] | Callable[[Services, PlatformSettings], bool] | None = None
    binds_port: Callable[[PlatformSettings], bool] | None = None
    required_env: tuple[str, ...] = ()
    env_enable_credentials: tuple[str, ...] = ()
    env_value_rules: Mapping[str, tuple[Callable[[str], bool], str]] = field(default_factory=dict, hash=False)
    shared_env_prefixes: tuple[str, ...] = ()
    install_hint: str = ''
    dashboard: PlatformDashboard | None = None
    setup: Callable[[CliContext], None] | None = None
    traits: PlatformTraits = PlatformTraits()
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services)、[`PlatformSettings`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-settings)、[`PlatformAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-adapter)、[`Outbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#outbound)、[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt)、[`SendPolicy`](/hermes/docs/developer-guide/plugins/sdk/platform/#send-policy)、[`PlatformDashboard`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-dashboard)、[`CliContext`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-context)、[`PlatformTraits`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-traits) も参照してください。

## PlatformAdapter {#platform-adapter}

メッセージングプラットフォームのプラグインが実装するトランスポートです。

`from hermes_sdk.platform import PlatformAdapter`

```python
class PlatformAdapter(Protocol): ...
```

### PlatformAdapter.connect {#platform-adapter-connect}

接続を開き、待ち受けを開始します。成功したかどうかを返します。

```python
PlatformAdapter.connect(dispatch: Dispatch, *, report_failure: ReportFailure, is_reconnect: bool) -> bool
```

[`Dispatch`](/hermes/docs/developer-guide/plugins/sdk/platform/#dispatch)、[`ReportFailure`](/hermes/docs/developer-guide/plugins/sdk/platform/#report-failure) も参照してください。

### PlatformAdapter.disconnect {#platform-adapter-disconnect}

待ち受けを止め、接続を閉じます。

```python
PlatformAdapter.disconnect() -> None
```

### PlatformAdapter.send {#platform-adapter-send}

メッセージを1件届け、その送信結果を返します。

```python
PlatformAdapter.send(message: Outbound) -> Receipt
```

[`Outbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#outbound)、[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt) も参照してください。

### PlatformAdapter.get_chat_info {#platform-adapter-get-chat-info}

チャットの名前と種類を調べます。

```python
PlatformAdapter.get_chat_info(chat_id: str) -> ChatInfo
```

[`ChatInfo`](/hermes/docs/developer-guide/plugins/sdk/platform/#chat-info) も参照してください。

## PlatformDashboard {#platform-dashboard}

ダッシュボードの Channels ページに表示される、プラットフォームのカードです。

`from hermes_sdk.platform import PlatformDashboard`

```python
PlatformDashboard(
    *,
    label: str = '',
    description: str = '',
    docs_url: str = '',
    env_vars: tuple[str, ...] = (),
)
```

## PlatformSettings {#platform-settings}

1つのプラットフォーム専用の `platforms.<name>` セクションに、環境変数の値を反映したものです。読み取り専用です。

`from hermes_sdk.platform import PlatformSettings`

```python
PlatformSettings(
    enabled: bool = False,
    token: str | None = None,
    api_key: str | None = None,
    home_channel: HomeChat | None = None,
    reply_to_mode: str = 'first',
    typing_indicator: bool = True,
    typing_status_text: str | None = None,
    extra: Mapping[str, object] = _empty(),
)
```

[`HomeChat`](/hermes/docs/developer-guide/plugins/sdk/platform/#home-chat) も参照してください。

## PlatformTraits {#platform-traits}

Hermes がメッセージの書式や送信の間隔を変える根拠になる、プラットフォームの特性です。

`from hermes_sdk.platform import PlatformTraits`

```python
PlatformTraits(
    *,
    max_message_length: int = 0,
    splits_long_messages: bool = False,
    supports_message_editing: bool = True,
    display_tier: Literal['', 'high', 'medium', 'low', 'minimal'] = '',
    platform_hint: str = '',
    emoji: str = '',
    command_prefix: str = '/',
    pii_safe: bool = False,
    thread_reply_anchor: bool = False,
    opus_voice: bool = False,
    listen_port: tuple[str, int] | None = None,
    supports_code_blocks: bool = False,
    serial_receive_loop: bool = False,
    serves_profile_prefix: bool = False,
)
```

## PluginAdapter {#plugin-adapter}

プラグインのトランスポートに対する、ゲートウェイ側の部分です。これは Hermes が作成し、プラグインは `PlatformAdapter` を実装します。

`from hermes_sdk.platform import PluginAdapter`

```python
PluginAdapter(config: PlatformConfig, platform: Platform, transport: PlatformAdapter, policy_env: PolicyEnv = PolicyEnv())
```

[`Platform`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform)、[`PlatformAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-adapter) も参照してください。

### PluginAdapter.opus_voice {#plugin-adapter-opus-voice}

```python
PluginAdapter.opus_voice = False
```

### PluginAdapter.connect {#plugin-adapter-connect}

トランスポートを接続し、プラットフォームを接続済みにします。

```python
PluginAdapter.connect(*, is_reconnect: bool = False) -> bool
```

### PluginAdapter.disconnect {#plugin-adapter-disconnect}

トランスポートを切断し、そのメッセージの受け付けを止めます。

```python
PluginAdapter.disconnect() -> None
```

### PluginAdapter.receive {#plugin-adapter-receive}

受信したメッセージを1件、ゲートウェイへ渡します。

```python
PluginAdapter.receive(message: Inbound) -> None
```

[`Inbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#inbound) も参照してください。

### PluginAdapter.get_chat_info {#plugin-adapter-get-chat-info}

トランスポートを通じてチャットの情報を調べます。

```python
PluginAdapter.get_chat_info(chat_id: str) -> dict[str, str]
```

### PluginAdapter.send {#plugin-adapter-send}

トランスポートを通じてテキストを送信します。

```python
PluginAdapter.send(chat_id: str, content: str, reply_to: str | None = None, metadata: Mapping[str, object] | None = None) -> SendResult
```

### PluginAdapter.send_image {#plugin-adapter-send-image}

URL を指定して画像を送信します。

```python
PluginAdapter.send_image(chat_id: str, image_url: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None) -> SendResult
```

### PluginAdapter.send_animation {#plugin-adapter-send-animation}

URL を指定してアニメーションを送信します。

```python
PluginAdapter.send_animation(chat_id: str, animation_url: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None) -> SendResult
```

### PluginAdapter.send_document {#plugin-adapter-send-document}

ローカルのファイルを送信します。

```python
PluginAdapter.send_document(chat_id: str, file_path: str, caption: str | None = None, file_name: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, **kwargs: object) -> SendResult
```

### PluginAdapter.send_image_file {#plugin-adapter-send-image-file}

ローカルの画像を送信します。

```python
PluginAdapter.send_image_file(chat_id: str, image_path: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, **kwargs: object) -> SendResult
```

### PluginAdapter.send_video {#plugin-adapter-send-video}

ローカルの動画を送信します。

```python
PluginAdapter.send_video(chat_id: str, video_path: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, **kwargs: object) -> SendResult
```

### PluginAdapter.send_voice {#plugin-adapter-send-voice}

ローカルの音声ファイルをボイスメッセージとして送信します。

```python
PluginAdapter.send_voice(chat_id: str, audio_path: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, is_voice: bool | None = None, **kwargs: object) -> SendResult
```

### PluginAdapter.play_tts {#plugin-adapter-play-tts}

音声の返信を送信します。必ずボイスメッセージになります。

```python
PluginAdapter.play_tts(chat_id: str, audio_path: str, caption: str | None = None, reply_to: str | None = None, metadata: Mapping[str, object] | None = None, **kwargs: object) -> SendResult
```

## ProcessingTransport {#processing-transport}

Hermes が処理しているメッセージに、リアクションなどで印を付けます。

`from hermes_sdk.platform import ProcessingTransport`

```python
class ProcessingTransport(PlatformAdapter, Protocol): ...
```

[`PlatformAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-adapter) も参照してください。

### ProcessingTransport.connect {#processing-transport-connect}

接続を開き、待ち受けを開始します。成功したかどうかを返します。

```python
ProcessingTransport.connect(dispatch: Dispatch, *, report_failure: ReportFailure, is_reconnect: bool) -> bool
```

[`Dispatch`](/hermes/docs/developer-guide/plugins/sdk/platform/#dispatch)、[`ReportFailure`](/hermes/docs/developer-guide/plugins/sdk/platform/#report-failure) も参照してください。

### ProcessingTransport.disconnect {#processing-transport-disconnect}

待ち受けを止め、接続を閉じます。

```python
ProcessingTransport.disconnect() -> None
```

### ProcessingTransport.send {#processing-transport-send}

メッセージを1件届け、その送信結果を返します。

```python
ProcessingTransport.send(message: Outbound) -> Receipt
```

[`Outbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#outbound)、[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt) も参照してください。

### ProcessingTransport.get_chat_info {#processing-transport-get-chat-info}

チャットの名前と種類を調べます。

```python
ProcessingTransport.get_chat_info(chat_id: str) -> ChatInfo
```

[`ChatInfo`](/hermes/docs/developer-guide/plugins/sdk/platform/#chat-info) も参照してください。

### ProcessingTransport.processing_started {#processing-transport-processing-started}

このメッセージに対するターンが始まりました。

```python
ProcessingTransport.processing_started(chat_id: str, message_id: str | None) -> None
```

### ProcessingTransport.processing_finished {#processing-transport-processing-finished}

ターンが終わりました。

```python
ProcessingTransport.processing_finished(chat_id: str, message_id: str | None, outcome: Literal['success', 'failure', 'cancelled']) -> None
```

## Receipt {#receipt}

成功は、添付ファイルやボタンも含めて、メッセージ全体が届いたことを意味します。

`from hermes_sdk.platform import Receipt`

```python
Receipt(
    success: bool,
    message_id: str | None = None,
    error: str | None = None,
    retry_after: float | None = None,
    delivered_ids: tuple[str, ...] = (),
    final: bool = True,
    uncertain: bool = False,
    never_sent: bool = False,
    link_fallback: bool = False,
    delivered_text: str | None = None,
    permanent: bool = False,
    resume_token: str | None = None,
)
```

## ReportFailure {#report-failure}

待ち受けが止まったことをゲートウェイに伝えます。

`from hermes_sdk.platform import ReportFailure`

```python
class ReportFailure(Protocol): ...
```

### ReportFailure.__call__ {#report-failure-call}

待ち受けが止まった理由を報告します。`retryable` を指定すると、ゲートウェイが再接続できます。

```python
ReportFailure.__call__(reason: str, *, retryable: bool) -> None
```

## ReportStatus {#report-status}

接続を終わらせずに、その状態を `hermes gateway status` に表示します。

`from hermes_sdk.platform import ReportStatus`

```python
class ReportStatus(Protocol): ...
```

### ReportStatus.__call__ {#report-status-call}

トランスポートが自力で再接続している間は `retrying` を、その後は `connected` を報告します。

```python
ReportStatus.__call__(status: Literal['connected', 'retrying'], reason: str | None = None) -> None
```

## ResumeTransport {#resume-transport}

一部しか送信されなかったメッセージの残りを送信します。Hermes は、トランスポートにこのメソッドがあるかどうかを自動で見つけます。

`from hermes_sdk.platform import ResumeTransport`

```python
class ResumeTransport(PlatformAdapter, Protocol): ...
```

[`PlatformAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-adapter) も参照してください。

### ResumeTransport.connect {#resume-transport-connect}

接続を開き、待ち受けを開始します。成功したかどうかを返します。

```python
ResumeTransport.connect(dispatch: Dispatch, *, report_failure: ReportFailure, is_reconnect: bool) -> bool
```

[`Dispatch`](/hermes/docs/developer-guide/plugins/sdk/platform/#dispatch)、[`ReportFailure`](/hermes/docs/developer-guide/plugins/sdk/platform/#report-failure) も参照してください。

### ResumeTransport.disconnect {#resume-transport-disconnect}

待ち受けを止め、接続を閉じます。

```python
ResumeTransport.disconnect() -> None
```

### ResumeTransport.send {#resume-transport-send}

メッセージを1件届け、その送信結果を返します。

```python
ResumeTransport.send(message: Outbound) -> Receipt
```

[`Outbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#outbound)、[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt) も参照してください。

### ResumeTransport.get_chat_info {#resume-transport-get-chat-info}

チャットの名前と種類を調べます。

```python
ResumeTransport.get_chat_info(chat_id: str) -> ChatInfo
```

[`ChatInfo`](/hermes/docs/developer-guide/plugins/sdk/platform/#chat-info) も参照してください。

### ResumeTransport.resume {#resume-transport-resume}

この `resume_token` を持つ、失敗した `Receipt` で送信されずに残った部分を送信します。

```python
ResumeTransport.resume(chat_id: str, token: str, *, reply_to: str | None) -> Receipt | None
```

[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt) も参照してください。

## RouteHandler {#route-handler}

認可済みの API ルートへのリクエストを処理します。同期でも非同期でもかまいません。

`from hermes_sdk.platform import RouteHandler`

```python
RouteHandler = Callable[[Services, 'RouteRequest'], 'RouteResponse | Awaitable[RouteResponse]']
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services)、[`RouteRequest`](/hermes/docs/developer-guide/plugins/sdk/platform/#route-request)、[`RouteResponse`](/hermes/docs/developer-guide/plugins/sdk/platform/#route-response) も参照してください。

## RouteRequest {#route-request}

サーバーのキー確認をすでに通過した、API サーバーへのリクエストです。

`from hermes_sdk.platform import RouteRequest`

```python
RouteRequest(
    method: str,
    path: str,
    params: dict[str, str],
    query: dict[str, str],
    body: bytes,
    content_type: str,
)
```

## RouteResponse {#route-response}

プラグインのルートが返す応答です。

`from hermes_sdk.platform import RouteResponse`

```python
RouteResponse(status: int = 200, body: str | bytes = '', content_type: str = 'text/plain')
```

## SendPolicy {#send-policy}

ゲートウェイが動いていても、Hermes が `Platform.standalone_send` を通じて送信する条件です。

ポリシーがない場合は、プロセス内にそのプラットフォームへ接続済みのゲートウェイがないときだけ、この方法で送信します。

`from hermes_sdk.platform import SendPolicy`

```python
SendPolicy(
    *,
    media: bool = False,
    captionable: bool = False,
    all_sends: bool = False,
    while_disabled: bool = False,
    max_length: int = 0,
    text_direct: bool = False,
)
```

## TypingTransport {#typing-transport}

Hermes が処理中であることを表示します。Hermes は、トランスポートにこのメソッドがあるかどうかを自動で見つけます。

`from hermes_sdk.platform import TypingTransport`

```python
class TypingTransport(PlatformAdapter, Protocol): ...
```

[`PlatformAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-adapter) も参照してください。

### TypingTransport.connect {#typing-transport-connect}

接続を開き、待ち受けを開始します。成功したかどうかを返します。

```python
TypingTransport.connect(dispatch: Dispatch, *, report_failure: ReportFailure, is_reconnect: bool) -> bool
```

[`Dispatch`](/hermes/docs/developer-guide/plugins/sdk/platform/#dispatch)、[`ReportFailure`](/hermes/docs/developer-guide/plugins/sdk/platform/#report-failure) も参照してください。

### TypingTransport.disconnect {#typing-transport-disconnect}

待ち受けを止め、接続を閉じます。

```python
TypingTransport.disconnect() -> None
```

### TypingTransport.send {#typing-transport-send}

メッセージを1件届け、その送信結果を返します。

```python
TypingTransport.send(message: Outbound) -> Receipt
```

[`Outbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#outbound)、[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt) も参照してください。

### TypingTransport.get_chat_info {#typing-transport-get-chat-info}

チャットの名前と種類を調べます。

```python
TypingTransport.get_chat_info(chat_id: str) -> ChatInfo
```

[`ChatInfo`](/hermes/docs/developer-guide/plugins/sdk/platform/#chat-info) も参照してください。

### TypingTransport.typing {#typing-transport-typing}

入力中の表示を出すか、消します。Hermes は `active=True` を数秒ごとに繰り返します。

```python
TypingTransport.typing(chat_id: str, active: bool, *, thread_id: str | None) -> None
```

## VoiceTransport {#voice-transport}

返信を生成しながら再生します。チャンクは符号付き16ビット、リトルエンディアンの PCM です。

`from hermes_sdk.platform import VoiceTransport`

```python
class VoiceTransport(PlatformAdapter, Protocol): ...
```

[`PlatformAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-adapter) も参照してください。

### VoiceTransport.connect {#voice-transport-connect}

接続を開き、待ち受けを開始します。成功したかどうかを返します。

```python
VoiceTransport.connect(dispatch: Dispatch, *, report_failure: ReportFailure, is_reconnect: bool) -> bool
```

[`Dispatch`](/hermes/docs/developer-guide/plugins/sdk/platform/#dispatch)、[`ReportFailure`](/hermes/docs/developer-guide/plugins/sdk/platform/#report-failure) も参照してください。

### VoiceTransport.disconnect {#voice-transport-disconnect}

待ち受けを止め、接続を閉じます。

```python
VoiceTransport.disconnect() -> None
```

### VoiceTransport.send {#voice-transport-send}

メッセージを1件届け、その送信結果を返します。

```python
VoiceTransport.send(message: Outbound) -> Receipt
```

[`Outbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#outbound)、[`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt) も参照してください。

### VoiceTransport.get_chat_info {#voice-transport-get-chat-info}

チャットの名前と種類を調べます。

```python
VoiceTransport.get_chat_info(chat_id: str) -> ChatInfo
```

[`ChatInfo`](/hermes/docs/developer-guide/plugins/sdk/platform/#chat-info) も参照してください。

### VoiceTransport.begin_voice {#voice-transport-begin-voice}

音声ストリームを開いて、その ID を返します。代わりに音声ファイルを受け取る場合は `None` を返します。

```python
VoiceTransport.begin_voice(chat_id: str, sample_rate: int, channels: int) -> str | None
```

### VoiceTransport.write_voice {#voice-transport-write-voice}

PCM 音声のチャンクを1つ再生します。

```python
VoiceTransport.write_voice(stream_id: str, chunk: bytes) -> None
```

### VoiceTransport.end_voice {#voice-transport-end-voice}

ストリームを閉じます。音声合成に失敗した場合は `error` が設定されます。

```python
VoiceTransport.end_voice(stream_id: str, *, interrupted: bool, error: str | None) -> None
```

## button_data {#button_data}

`plugin.button(prefix)` が受け取る、Telegram のインラインボタンのコールバックデータです。

データが Telegram の上限である64バイトを超えると `ValueError` を送出します。

`from hermes_sdk.platform import button_data`

```python
button_data(prefix: str, payload: str) -> str
```

## is_silent {#is_silent}

`NO_REPLY` のように、エージェントに送るものがないことだけを伝える返信かどうかを示します。

`autonomous` を指定すると、スケジュール済みのジョブや Webhook が書くような、短い補足の付いたマーカーも受け付けます。

`from hermes_sdk.platform import is_silent`

```python
is_silent(text: str, *, autonomous: bool = False) -> bool
```

## strip_silence_marker {#strip_silence_marker}

実際の返信の最終行にある無送信マーカーを取り除きます。マーカーだけの返信はそのまま残します。

`from hermes_sdk.platform import strip_silence_marker`

```python
strip_silence_marker(text: str) -> str
```
