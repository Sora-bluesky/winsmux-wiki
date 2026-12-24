---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "コマンドと RPC"
description: "Python プラグイン SDK のコマンドと RPC です。"
upstream_path: developer-guide/plugins/sdk/commands.md
upstream_blob: ed2f4324d69ba8dea805ed06411e1885b90b655b
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/commands
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## CliArgument {#cli-argument}

宣言された位置引数、長いオプション、または1文字のオプションを1つ表します。

`--long-name` や `-y` はオプションで、それ以外の名前は位置引数です。ハンドラーは、先頭のダッシュを除いた名前で値を読みます。
`-h`、`-p`、`-c`、`-r` は Hermes 自身が読み取ります。
フラグは、指定されなければ `False` です。`negatable` のフラグは `--no-<name>` も受け付け、指定されなければ `None` になります。
`kind` は各値を変換します。
`choices` と `default` には変換後の値を使います。
`optional` は位置引数にだけ適用されます。
`repeat` は、オプションが指定されるたびにその値を集めてタプルにします。
デフォルトのない繰り返しオプションを省略すると `None` になります。デフォルトがタプルの場合は、指定した値がその後ろに追加されます（`argparse` の `append` と同じ動作です）。
`aliases` はオプションの別の書き方で、たとえば `("-y",)` を `--yes` の別名にできます。その場合も、ハンドラーは `name` の名前で値を読みます。
上記の4文字と、`--help`、`--profile`、`--continue`、`--resume` は別名にできません。
`hidden` を指定すると、そのオプションは `--help` に表示されません。

`from hermes_sdk import CliArgument` または `from hermes_sdk.commands import CliArgument`

```python
CliArgument(
    name: str,
    help: str = '',
    flag: bool = False,
    kind: type[str] | type[int] | type[float] = str,
    choices: tuple[CliScalar, ...] = (),
    default: CliValue = None,
    optional: bool = False,
    repeat: bool = False,
    negatable: bool = False,
    aliases: tuple[str, ...] = (),
    hidden: bool = False,
)
```

[`CliValue`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-value) も参照してください。

### CliArgument.is_option {#cli-argument-is-option}

名前が位置引数ではなくオプションを宣言しているかどうかを示します。

```python
CliArgument.is_option: bool
```

### CliArgument.dest {#cli-argument-dest}

ハンドラーがこの値を読むときのキーです。

```python
CliArgument.dest: str
```

## CliContext {#cli-context}

CLI からの呼び出しには、プロファイルはありますが、有効なチャットはありません。

`echo` と `wait` は、ハンドラー自身のスレッドから呼び出してください。
1回目の Ctrl-C で `wait` は `True` を返します。
2回目の Ctrl-C では、ハンドラーがまだ動いていても、コマンドはステータス 130 で終了します。

`from hermes_sdk import CliContext` または `from hermes_sdk.commands import CliContext`

```python
@dataclass(frozen=True, slots=True)
class CliContext:
    plugin_id: str
    services: Services
    ui: CliUI | None = field(default=None, kw_only=True)
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services)、[`CliUI`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-ui) も参照してください。

### CliContext.interactive {#cli-context-interactive}

このターミナルで人が応答できるかどうかを示します。`ui.interactive` と同じ情報です。

```python
CliContext.interactive: bool
```

### CliContext.echo {#cli-context-echo}

ハンドラーが戻る前に、ユーザーのターミナルへ1行をすぐに表示します。

`style` を指定すると、Hermes 自身の `info`、`success`、`warning`、`error`、`header` のいずれかの行として表示します。
`TestHost` と、`Platform` の `setup` では、スタイル付きの行もプレーンテキストで表示されます。

```python
CliContext.echo(text: str, *, style: CliStyle | None = None) -> None
```

[`CliStyle`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-style) も参照してください。

### CliContext.wait {#cli-context-wait}

最大 `seconds` 秒、`None` なら Ctrl-C が押されるまで待機します。ユーザーが中断したかどうかを返します。

```python
CliContext.wait(seconds: float | None = None) -> bool
```

## CliResult {#cli-result}

CLI の処理で表示するテキストと、プロセスの終了ステータスです。

`from hermes_sdk import CliResult` または `from hermes_sdk.commands import CliResult`

```python
CliResult(text: str = '', status: int = 0)
```

## CliUI {#cli-ui}

コマンドの実行中に使える、ユーザーのターミナルです。選択画面をキャンセルすると None を返します。

`interactive` は、人が応答できるとき、つまり Hermes 自身の標準入力と標準出力がどちらもターミナルであるときに `True` になります。
`sys.stdin.isatty()` はプラグインホストでは常に `False` になるため、代わりにこの値を読んでください。
`Platform` の `setup` にはこの情報がまだ渡されないため、値は `False` になります。

`from hermes_sdk import CliUI` または `from hermes_sdk.commands import CliUI`

```python
@dataclass(frozen=True, slots=True)
class CliUI:
    interactive: bool = field(default=False, kw_only=True)
```

### CliUI.choose {#cli-ui-choose}

選択肢を1つ選んでもらい、その値を返します。キャンセルされた場合や選択肢がない場合は `None` です。

`description` は一覧の上に表示され続けます。`searchable` を指定すると、`/` で一覧を絞り込めます。

```python
CliUI.choose(title: str, choices: Sequence[Choice], *, selected: str = '', description: str = '', searchable: bool = False) -> str | None
```

[`Choice`](/hermes/docs/developer-guide/plugins/sdk/services/#choice) も参照してください。

### CliUI.checklist {#cli-ui-checklist}

選択肢をいくつでも選んでもらい、それらの値を返します。キャンセルされた場合は `None` です。

```python
CliUI.checklist(title: str, choices: Sequence[Choice], *, selected: Sequence[str] = ()) -> tuple[str, ...] | None
```

[`Choice`](/hermes/docs/developer-guide/plugins/sdk/services/#choice) も参照してください。

### CliUI.ask {#cli-ui-ask}

テキストの入力を求めます。`secret=True` を指定すると、入力内容を隠します。

```python
CliUI.ask(prompt: str, *, default: str = '', secret: bool = False) -> str | None
```

### CliUI.confirm {#cli-ui-confirm}

「はい」か「いいえ」で答える質問をします。

```python
CliUI.confirm(prompt: str, *, default: bool = False) -> bool
```

### CliUI.prompt_model {#cli-ui-prompt-model}

渡された識別子の中から、モデルを1つ選んでもらいます。

`provider` にそのモデルを提供するプロバイダーの ID を指定すると、一覧に Hermes の価格情報が表示され、高額なモデルを選んだときに確認を求めます。

```python
CliUI.prompt_model(models: Sequence[str], *, current: str = '', title: str = 'Select model:', provider: str | None = None) -> str | None
```

### CliUI.read_input {#cli-ui-read-input}

パイプで渡された入力や、キーボードからの入力を最後まで読み取ります。ファイルの終わり、またはターミナルでの Ctrl-D が入力の終わりです。

`raw=True` を指定すると、POSIX のターミナルで長い貼り付けを受け付けます。指定しない場合、各行は約 4 KB（macOS では 1 KB）で切られます。
貼り付けた内容は表示されません。
パイプで渡された入力や Windows では、指定しても動作は変わりません。Windows では、Ctrl-Z に続けて Enter を押すと入力が終わります。
入力が UTF-8 で `max_bytes` を超えると `ValueError` を送出し、途中までの内容を返すことはありません。
`max_bytes` に指定できる最大値は、デフォルトの 1 MiB です。
Ctrl-C を押すと空の文字列を返します。ただし Windows では、パイプで渡された入力が先に終わる必要があります。

```python
CliUI.read_input(*, raw: bool = False, max_bytes: int = 1048576) -> str
```

### CliUI.open_browser {#cli-ui-open-browser}

`http` または `https` のページを、ユーザーのグラフィカルなブラウザーで開きます。開けたかどうかを返します。

それ以外のアドレスの場合や、ローカルのブラウザーを開けない環境（スクリプト、SSH やクラウド IDE のセッション、ディスプレイのない端末）では、エラーにはならず、必ず `False` を返します。
アドレスも併せて表示してください。

```python
CliUI.open_browser(url: str) -> bool
```

## CommandContext {#command-context}

スラッシュコマンドが送信された画面とセッションです。

`from hermes_sdk import CommandContext` または `from hermes_sdk.commands import CommandContext`

```python
@dataclass(frozen=True, slots=True)
class CommandContext:
    session_id: str
    session_key: str
    platform: str
    source: str
```

### CommandContext.services {#command-context-services}

処理中のプロファイルのサービスです。結び付いたサービスがない場合は `RuntimeError` を送出します。

```python
CommandContext.services: Services
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。

### CommandContext.session {#command-context-session}

この呼び出しの元になったチャットです。チャットがない場合は `RuntimeError` を送出します。

```python
CommandContext.session: SessionService
```

[`SessionService`](/hermes/docs/developer-guide/plugins/sdk/services/#session-service) も参照してください。

### CommandContext.ask_choice {#command-context-ask-choice}

コマンドを入力した人に選択肢を1つ選んでもらい、その値を返します。

キャンセルされた場合や、この画面では質問できない場合は `None` を返します。そのときは、コマンドの引数を入力して選ぶ方法を返信してください。
同期のハンドラーから呼び出します。

```python
CommandContext.ask_choice(title: str, choices: Sequence[Choice]) -> str | None
```

[`Choice`](/hermes/docs/developer-guide/plugins/sdk/services/#choice) も参照してください。

## CliStyle {#cli-style}

`CliContext.echo` が行をどう表示するかを表します。Hermes 自身の字下げまたは記号が付き、ターミナルが色に対応していればその色も付きます。

`from hermes_sdk.commands import CliStyle`

```python
CliStyle = Literal['info', 'success', 'warning', 'error', 'header']
```

## CliValue {#cli-value}

解析済みの CLI の値です。単一の値、繰り返しオプションならタプル、省略された場合は `None` になります。

`from hermes_sdk.commands import CliValue`

```python
CliValue = CliScalar | tuple[CliScalar, ...] | None
```

## RpcContext {#rpc-context}

クライアントが選んだセッションと、プラグインのプロファイルのサービスです。

`from hermes_sdk.commands import RpcContext`

```python
RpcContext(session_id: str, services: Services)
```

[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) も参照してください。
