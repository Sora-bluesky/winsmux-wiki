---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "ターミナル環境"
description: "Python プラグイン SDK のターミナル環境です。"
upstream_path: developer-guide/plugins/sdk/terminal.md
upstream_blob: 679bf08ea2dc3650479868744829a3f0114b05b0
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk/terminal
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

このページは [Python プラグイン SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/)の一部です。

## TerminalEnvironmentProvider {#terminal-environment-provider}

差し替え可能な、端末の実行バックエンドの抽象基底クラスです。

`from hermes_sdk.providers import TerminalEnvironmentProvider` または `from hermes_sdk.terminal import TerminalEnvironmentProvider`

```python
class TerminalEnvironmentProvider(ProviderBase):
    is_remote: bool = True
    is_container: bool = True
    session_isolated_when_nonpersistent: bool = False
    supports_streams: bool = False
    serves_hosted_scopes: bool = False
```

### TerminalEnvironmentProvider.name {#terminal-environment-provider-name}

プロバイダーの設定キーの値として使う、変わらない短い識別子です。

サブクラスで必ず実装します。

```python
TerminalEnvironmentProvider.name: str
```

### TerminalEnvironmentProvider.display_name {#terminal-environment-provider-display-name}

`hermes tools` に表示される、人が読むためのラベルです。既定は `name` です。

```python
TerminalEnvironmentProvider.display_name: str
```

### TerminalEnvironmentProvider.get_setup_schema {#terminal-environment-provider-get-setup-schema}

`hermes tools` の選択画面に出す、プロバイダーの行です。

```python
TerminalEnvironmentProvider.get_setup_schema() -> dict[str, Any]
```

### TerminalEnvironmentProvider.description {#terminal-environment-provider-description}

バックエンドの選択画面に表示される、1行の説明です。

```python
TerminalEnvironmentProvider.description: str
```

### TerminalEnvironmentProvider.skip_container_guards {#terminal-environment-provider-skip-container-guards}

危険なコマンドの承認を省略してもよいほど、サンドボックスが使い捨てかどうかです。

```python
TerminalEnvironmentProvider.skip_container_guards: bool
```

### TerminalEnvironmentProvider.cache_path_base {#terminal-environment-provider-cache-path-base}

同期されたキャッシュファイルが、バックエンド内で置かれる場所です。ホストのパスをそのまま使う場合は `None` です。

```python
TerminalEnvironmentProvider.cache_path_base: str | None
```

### TerminalEnvironmentProvider.default_cwd {#terminal-environment-provider-default-cwd}

`terminal.cwd` が未設定のとき、コマンドが実行される最初の場所です。`None` は `/root` を意味します。

```python
TerminalEnvironmentProvider.default_cwd: str | None
```

### TerminalEnvironmentProvider.strip_env_keys {#terminal-environment-provider-strip-env-keys}

エージェントが起動するすべてのサブプロセスから取り除く、提供元の認証情報の変数です。

```python
TerminalEnvironmentProvider.strip_env_keys: frozenset[str]
```

### TerminalEnvironmentProvider.env_description {#terminal-environment-provider-env-description}

実際の環境を調べる処理が失敗したときに、プロンプトの組み立てで代わりに使う、コマンドの実行場所の説明です（例: `"a Daytona workspace (Linux)"`）。

```python
TerminalEnvironmentProvider.env_description: str
```

### TerminalEnvironmentProvider.is_available {#terminal-environment-provider-is-available}

このバックエンドがコマンドを処理できるなら True です。画面の描画中に実行されるため、軽い処理にし、ネットワーク呼び出しは決して行わないでください。

サブクラスで必ず実装します。

```python
TerminalEnvironmentProvider.is_available() -> bool
```

### TerminalEnvironmentProvider.check_requirements {#terminal-environment-provider-check-requirements}

統合済みのターミナル環境の設定を使って、必要な条件をすべて確認します。False を返す前に、対処方法が分かるエラーをログに残してください。

```python
TerminalEnvironmentProvider.check_requirements(config: dict[str, object]) -> bool
```

### TerminalEnvironmentProvider.probe {#terminal-environment-provider-probe}

ダッシュボードの選択画面に出す状態 `(status, detail)` です。status は `ready`/`needs_setup`/`unavailable` のいずれかです。例外は決して送出せず、&lt;~2s で終えてください。

```python
TerminalEnvironmentProvider.probe() -> tuple[str, str]
```

### TerminalEnvironmentProvider.setup_instructions {#terminal-environment-provider-setup-instructions}

選択後に `hermes setup` が表示する行です（`terminal.backend` は、セットアップ画面側が保存します）。

```python
TerminalEnvironmentProvider.setup_instructions() -> list[str]
```

### TerminalEnvironmentProvider.post_setup {#terminal-environment-provider-post-setup}

選択後に `hermes setup` が実行する、任意の対話型フックです（トークンの入力を求める、SDK をインストールするなど）。

```python
TerminalEnvironmentProvider.post_setup() -> None
```

### TerminalEnvironmentProvider.post_setup_with_ui {#terminal-environment-provider-post-setup-with-ui}

`hermes setup` が呼び出すメソッドです。`post_setup` を実行し、上書きした側が *ui* を引数に宣言していれば、それも渡します。

```python
TerminalEnvironmentProvider.post_setup_with_ui(ui: CliUI) -> None
```

[`CliUI`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-ui) も参照してください。

### TerminalEnvironmentProvider.doctor_checks {#terminal-environment-provider-doctor-checks}

`hermes doctor` に出す行 `(ok, label, detail)` です。既定では `is_available` の結果を反映します。

```python
TerminalEnvironmentProvider.doctor_checks() -> list[tuple[bool, str, str]]
```

### TerminalEnvironmentProvider.create_environment {#terminal-environment-provider-create-environment}

端末のセッションを作成します。古いプラグインを壊さずに生成側を発展させられるよう、必ず `**kwargs` を受け取り、未知のキーは無視してください。`task_id` は、再利用と永続化のキーになります。`is_container` のとき、`container_config` には `container_cpu/memory/disk/persistent` が入ります。ホスト型のスコープの中では（`serves_hosted_scopes` の場合だけ）、`scope` と `sandbox` も受け取ります。作成または再開するサンドボックスは、`sandbox` だけで決まります。

サブクラスで必ず実装します。

```python
TerminalEnvironmentProvider.create_environment(*, cwd: str, timeout: int, task_id: str = 'default', image: str | None = None, container_config: dict[str, object] | None = None, **kwargs: object) -> TerminalEnvironment
```

[`TerminalEnvironment`](/hermes/docs/developer-guide/plugins/sdk/terminal/#terminal-environment) も参照してください。

## DEFAULT_SANDBOX_IMAGE {#default-sandbox-image}

ユーザーが特定のイメージを固定していない場合に、コンテナ系のバックエンドが使うイメージです。

`from hermes_sdk.terminal import DEFAULT_SANDBOX_IMAGE`

```python
DEFAULT_SANDBOX_IMAGE: str
```

## SCRATCH_DIR_MARKER_ENV {#scratch-dir-marker-env}

Hermes がコマンドに渡す作業用ディレクトリを示す変数の名前です。

`from hermes_sdk.terminal import SCRATCH_DIR_MARKER_ENV`

```python
SCRATCH_DIR_MARKER_ENV: str
```

## SCRATCH_TMP_ENV_VARS {#scratch-tmp-env-vars}

Hermes がその作業用ディレクトリを指すように設定する、一時ディレクトリ用の変数です。

`from hermes_sdk.terminal import SCRATCH_TMP_ENV_VARS`

```python
SCRATCH_TMP_ENV_VARS: tuple[str, ...]
```

## EnvironmentConnectionError {#environment-connection-error}

バックエンドに接続できないことを示します。`create_environment` から送出すると、エージェントは `reason` と
`retry_hint` を機能が制限された状態の結果として受け取り、次のコマンドで環境が作り直されます。

`from hermes_sdk.terminal import EnvironmentConnectionError`

```python
EnvironmentConnectionError(reason: str, *, retry_hint: str = '')
```

## HostLaunch {#host-launch}

起動に関するメタデータだけを持ちます。引き渡しが有効な場合、プレフィックスは継承したディスクリプターを維持しなければなりません。

`from hermes_sdk.terminal import HostLaunch`

```python
HostLaunch(cwd: str, kind: Literal['login', 'command', 'service'], secret_handoff: bool)
```

## HostSandbox {#host-sandbox}

シェルやそのシークレットの受け渡し経路を引き受けることなく、ホストのプロセスを包みます。

`from hermes_sdk.terminal import HostSandbox`

```python
class HostSandbox(ShellPolicy, abc.ABC):
    supports_background: bool = True
    background_refusal: str = 'This sandbox ends with each command, so it cannot run background processes.'
```

[`ShellPolicy`](/hermes/docs/developer-guide/plugins/sdk/terminal/#shell-policy) も参照してください。

### HostSandbox.prepare {#host-sandbox-prepare}

コマンドの本体を変換します。本体は、シェルの状態を復元したあとに実行されます。

```python
HostSandbox.prepare(command: str, cwd: str) -> str
```

### HostSandbox.accept_cwd {#host-sandbox-accept-cwd}

検出したディレクトリを、次のコマンドの既定の場所にしてよいかどうかです。

```python
HostSandbox.accept_cwd(cwd: str) -> bool
```

### HostSandbox.close {#host-sandbox-close}

バックエンドのリソースを解放します。終了処理で繰り返し呼んでも安全です。

```python
HostSandbox.close() -> None
```

### HostSandbox.prefix {#host-sandbox-prefix}

argv の先頭に付ける、空でないプレフィックスです。サンドボックスがこの起動を実行できない場合は、例外を送出してください。

サブクラスで必ず実装します。

```python
HostSandbox.prefix(launch: HostLaunch) -> tuple[str, ...]
```

[`HostLaunch`](/hermes/docs/developer-guide/plugins/sdk/terminal/#host-launch) も参照してください。

### HostSandbox.open {#host-sandbox-open}

サンドボックスの内側と外側で同じパスに見える、既存の作業用ディレクトリを使います。`plugins.isolation: host` では、Hermes がシェルを実行し、プラグインホストにあるこのサンドボックスを呼び出します。

```python
HostSandbox.open(*, cwd: str, timeout: int, scratch: str, persistent: bool = True) -> TerminalEnvironment
```

[`TerminalEnvironment`](/hermes/docs/developer-guide/plugins/sdk/terminal/#terminal-environment) も参照してください。

## ProcessHandle {#process-handle}

実行中のスクリプトです。取り消しができ、出力を逐次受け取れます。

`from hermes_sdk.terminal import ProcessHandle`

```python
class ProcessHandle(Protocol): ...
```

### ProcessHandle.poll {#process-handle-poll}

終了ステータスを返します。スクリプトの実行中は `None` を返します。

```python
ProcessHandle.poll() -> int | None
```

### ProcessHandle.kill {#process-handle-kill}

スクリプトを止めます。

```python
ProcessHandle.kill() -> None
```

### ProcessHandle.wait {#process-handle-wait}

スクリプトの終了を待ち、そのステータスを返します。

```python
ProcessHandle.wait(timeout: float | None = None) -> int
```

### ProcessHandle.stdout {#process-handle-stdout}

スクリプトの出力ストリームです。取り込んでいる場合にだけあります。

```python
ProcessHandle.stdout: IO[str] | None
```

### ProcessHandle.returncode {#process-handle-returncode}

終了ステータスです。スクリプトの実行中は `None` です。

```python
ProcessHandle.returncode: int | None
```

## ScriptBackend {#script-backend}

別のファイルシステムで Bash を実行します。ホストのファイルやディスクリプターが、この境界を越えることはありません。

`from hermes_sdk.terminal import ScriptBackend`

```python
class ScriptBackend(ShellPolicy, abc.ABC): ...
```

[`ShellPolicy`](/hermes/docs/developer-guide/plugins/sdk/terminal/#shell-policy) も参照してください。

### ScriptBackend.prepare {#script-backend-prepare}

コマンドの本体を変換します。本体は、シェルの状態を復元したあとに実行されます。

```python
ScriptBackend.prepare(command: str, cwd: str) -> str
```

### ScriptBackend.accept_cwd {#script-backend-accept-cwd}

検出したディレクトリを、次のコマンドの既定の場所にしてよいかどうかです。

```python
ScriptBackend.accept_cwd(cwd: str) -> bool
```

### ScriptBackend.close {#script-backend-close}

バックエンドのリソースを解放します。終了処理で繰り返し呼んでも安全です。

```python
ScriptBackend.close() -> None
```

### ScriptBackend.start {#script-backend-start}

スクリプトを起動します。stderr は、テキストの stdout にまとめます。

サブクラスで必ず実装します。

```python
ScriptBackend.start(request: ShellScript) -> ProcessHandle
```

[`ShellScript`](/hermes/docs/developer-guide/plugins/sdk/terminal/#shell-script)、[`ProcessHandle`](/hermes/docs/developer-guide/plugins/sdk/terminal/#process-handle) も参照してください。

### ScriptBackend.open {#script-backend-open}

実行先にある作業用ディレクトリとその後片付けは、バックエンドが受け持ちます。同じプロセス内でだけ使えます。プロセスのハンドルはプラグインホストとの間で受け渡せないため、`plugins.isolation: host` では、スクリプトが1つも起動しないうちに拒否されます。

```python
ScriptBackend.open(*, cwd: str, timeout: int, scratch: str, persistent: bool = True) -> TerminalEnvironment
```

[`TerminalEnvironment`](/hermes/docs/developer-guide/plugins/sdk/terminal/#terminal-environment) も参照してください。

## ShellBackend {#shell-backend}

コンテナの `exec` のような、ローカルのコマンドを通じて接続するサンドボックスの中で Bash を実行します。

`from hermes_sdk.terminal import ShellBackend`

```python
class ShellBackend(ShellPolicy, abc.ABC):
    passwordless_sudo_probe: bool = False
```

[`ShellPolicy`](/hermes/docs/developer-guide/plugins/sdk/terminal/#shell-policy) も参照してください。

### ShellBackend.prepare {#shell-backend-prepare}

コマンドの本体を変換します。本体は、シェルの状態を復元したあとに実行されます。

```python
ShellBackend.prepare(command: str, cwd: str) -> str
```

### ShellBackend.accept_cwd {#shell-backend-accept-cwd}

検出したディレクトリを、次のコマンドの既定の場所にしてよいかどうかです。

```python
ShellBackend.accept_cwd(cwd: str) -> bool
```

### ShellBackend.close {#shell-backend-close}

バックエンドのリソースを解放します。終了処理で繰り返し呼んでも安全です。

```python
ShellBackend.close() -> None
```

### ShellBackend.exec_prefix {#shell-backend-exec-prefix}

後ろに続く部分をサンドボックスの中で実行する、ローカルの argv です。サンドボックスが動いていない間は `None` です。`interactive` を指定すると、stdin を開いたままにします。バックエンドがアカウントを切り替えられない場合は、`user` を無視してください。

サブクラスで必ず実装します。

```python
ShellBackend.exec_prefix(*, user: str | None = None, interactive: bool = True) -> tuple[str, ...] | None
```

### ShellBackend.open {#shell-backend-open}

`scratch` は、サンドボックスの中にある書き込み可能なディレクトリです。プラグインの分離モードのどちらでも動作します。Hermes がシェルを実行し、このバックエンドに argv を問い合わせます。

```python
ShellBackend.open(*, cwd: str, timeout: int, scratch: str, persistent: bool = True) -> TerminalEnvironment
```

[`TerminalEnvironment`](/hermes/docs/developer-guide/plugins/sdk/terminal/#terminal-environment) も参照してください。

## ShellPolicy {#shell-policy}

1つの環境の中で適用されるサンドボックスの規則です。最初のシェルにも適用されます。

`from hermes_sdk.terminal import ShellPolicy`

```python
class ShellPolicy: ...
```

### ShellPolicy.prepare {#shell-policy-prepare}

コマンドの本体を変換します。本体は、シェルの状態を復元したあとに実行されます。

```python
ShellPolicy.prepare(command: str, cwd: str) -> str
```

### ShellPolicy.accept_cwd {#shell-policy-accept-cwd}

検出したディレクトリを、次のコマンドの既定の場所にしてよいかどうかです。

```python
ShellPolicy.accept_cwd(cwd: str) -> bool
```

### ShellPolicy.close {#shell-policy-close}

バックエンドのリソースを解放します。終了処理で繰り返し呼んでも安全です。

```python
ShellPolicy.close() -> None
```

## ShellScript {#shell-script}

作業ディレクトリとシェルの状態がすでに書き込まれた、完全な Bash スクリプトです。

`from hermes_sdk.terminal import ShellScript`

```python
ShellScript(
    script: str,
    login: bool,
    timeout: int,
    stdin: str | None,
)
```

## TerminalEnvironment {#terminal-environment}

端末のセッション1つです。作業ディレクトリを明示して実行しても、セッションの cwd を変える必要はありません。

`from hermes_sdk.terminal import TerminalEnvironment`

```python
class TerminalEnvironment(Protocol): ...
```

### TerminalEnvironment.cwd {#terminal-environment-cwd}

セッションの現在の作業ディレクトリです。

```python
TerminalEnvironment.cwd: str
```

### TerminalEnvironment.execute {#terminal-environment-execute}

コマンドを1つ実行し、その結果を返します。

```python
TerminalEnvironment.execute(command: str, cwd: str = '', *, timeout: int | None = None, stdin_data: str | None = None, rewrite_compound_background: bool = True, bounded_capture: bool = False, yield_handler: Callable[[ProcessHandle, str, str], dict[str, object]] | None = None, allow_cwd_fallback: bool = False) -> dict[str, object]
```

[`ProcessHandle`](/hermes/docs/developer-guide/plugins/sdk/terminal/#process-handle) も参照してください。

### TerminalEnvironment.get_temp_dir {#terminal-environment-get-temp-dir}

環境の中にある一時ディレクトリを返します。

```python
TerminalEnvironment.get_temp_dir() -> str
```

### TerminalEnvironment.cleanup {#terminal-environment-cleanup}

環境のリソースを解放します。

```python
TerminalEnvironment.cleanup() -> None
```

## sanitize_task_id_for_path {#sanitize_task_id_for_path}

本体のバックエンドが、タスクのサンドボックスに使うディレクトリ名です。書き換えられた ID には、ほかと重ならないようにダイジェストが付きます。

`from hermes_sdk.terminal import sanitize_task_id_for_path`

```python
sanitize_task_id_for_path(task_id: str) -> str
```

## transform_output {#transform_output}

`terminal.transform_output` フックのターゲットです。取り込んだコマンドの出力を変えるには、`ReplaceOutput` を返します。

`from hermes_sdk.terminal import transform_output`

```python
transform_output = _hooks.transform_output
```
