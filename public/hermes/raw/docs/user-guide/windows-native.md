---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Windows（ネイティブ）ガイド"
description: "Windows 10 / 11 で Hermes Agent をそのまま動かすためのガイド。インストール、機能の対応表、UTF-8 コンソール、Git Bash、タスクスケジューラでのゲートウェイ常駐、エディタの扱い、PATH、アンインストール、よくあるつまずきをまとめます"
upstream_path: user-guide/windows-native.md
upstream_blob: 5000d8053218f006878f2850f2bfeb9a92609811
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/windows-native
---

# Windows（ネイティブ）ガイド {#windows-native-guide}

Hermes は Windows 10 と Windows 11 でそのまま動きます。WSL も Cygwin も Docker も要りません。このページはその詳細です。何がそのまま動き、何が WSL でしか動かないのか、インストーラが実際に何をしているのか、そして Windows ならではの調整項目を扱います。

まずインストールしたいだけであれば、[トップページ](/hermes/docs/index/) や [インストールのページ](/hermes/docs/getting-started/installation/#windows-native) にある 1 行のコマンドで足ります。何か想定と違うことが起きたときに、このページへ戻ってきてください。

:::tip WSL のほうがよい場合は
`fork` の挙動や Linux 流のファイル監視のために POSIX 環境を使いたい場合は、**[Windows（WSL2）ガイド](/hermes/docs/user-guide/windows-wsl-quickstart/)** を参照してください。両者はきれいに共存します。ネイティブのデータは `%LOCALAPPDATA%\hermes` の下に、WSL のデータは `~/.hermes` の下に置かれます。
:::

## 手早くインストールする {#quick-install}

**PowerShell**（または Windows Terminal）を開いて、次を実行します。

```powershell
iex (irm https://raw.githubusercontent.com/NousResearch/hermes-agent/main/scripts/install.ps1)
```

管理者権限は要りません。インストーラは `%LOCALAPPDATA%\hermes\` に導入し、**ユーザーの PATH** に `hermes` を追加します。終わったら新しい端末を開いてください。

**インストーラのオプション**を渡すには、スクリプトブロックの形を使います。

```powershell
& ([scriptblock]::Create((irm https://hermesagent.com/install.ps1))) -NonInteractive -Channel main
```

| 引数 | 用途 |
|---|---|
| `-Channel stable\|main` | `stable`（既定）: 最新の公開リリースを入れます。`main`: すべてのコミットを追い、`hermes update --set-channel main` と同じように保存されます。`$env:HERMES_INSTALL_CHANNEL` を設定すると、ふつうの `irm \| iex` でもチャネルを指定できます。 |
| `-Branch NAME` | 取得するブランチを選びます。既定は `main` です。ほかのブランチを選ぶと、その先頭のコミットが入ります。 |
| `-Commit SHA` | ブランチを取得したあと、特定のコミットを選びます。 |
| `-HermesHome PATH` | データディレクトリを選びます。 |
| `-InstallDir PATH` | ソースのチェックアウトを置くディレクトリを選びます。 |
| `-NonInteractive` | 入力が必要な設定とゲートウェイの段階を省きます。 |
| `-IncludeDesktop` | デスクトップアプリをビルドし、ショートカットを作ります。 |
| `-ShowResolvedPaths` | インストールはせず、決まったパスを JSON で表示します。 |
| `-Verbose` | 手順ごとに 1 行の状況表示ではなく、子コマンドの出力をすべて流します。 |
| `-Manifest` / `-ProtocolVersion` | 画面付きの準備用インストーラが使う段階のやり取りの取り決めを確認します。 |
| `-Stage NAME -Json` | 1 つの段階だけを実行し、その結果を出力します。 |

現在のスクリプトは `-NoVenv` と `-Tag` を受け付けません。`-SkipSetup` は、古いインストール用のラッパーがそのまま動くように、`-NonInteractive` の非推奨の別名として今も受け付けます。
Windows のパスが思いがけず短い形になる原因を調べるときは、まず `-ShowResolvedPaths` を使ってください。

### MSIX / アプリ インストーラーと Microsoft Store {#msix--app-installer-and-microsoft-store}

同梱版のデスクトップアプリは、ソースから入れるスクリプトとは別物です。Microsoft Store のパッケージにも、
サイドロード用の `.appinstaller` の MSIX バンドル（x64 と ARM64）にも、
**Windows 11 22H2 以降（`10.0.22621.0`）**が必要です。ソースのスクリプトが Windows 10 に対応していても、
MSIX パッケージは対応していません。Windows 10 や 22H2 より前の Windows 11 では、
上の [Windows 用のソースインストーラー（`install.ps1`）](#quick-install) か
[WSL2](/hermes/docs/user-guide/windows-wsl-quickstart/) を使ってください。

Microsoft Store から入れるか、ダウンロードした `.appinstaller` ファイルを Windows のアプリ インストーラーで開きます。署名付きの
ユニバーサル バンドルがインストールされ、更新の取得元が記録されます。パッケージには
Python、Node、対応する依存関係、ビルド済みの画面が含まれます。初回起動時にチェックアウトを
クローンしたり、基本の実行環境をビルドしたりはしません。

MSIX の実行エイリアスとして、`hermes`、`hermes-agent`、`hermes-acp` が使えます。
別のインストールがエイリアスを覆い隠している場合は、`Get-Command hermes -All` で確認してください。
エイリアスは、Windows の設定 → アプリ → アプリの詳細設定 → アプリ実行エイリアス で
切り替えられます。

サイドロード版の更新は、アプリの「更新」操作と Windows のアプリ インストーラーで行います。
Hermes は終了処理の前に更新情報のファイルを手元にダウンロードし、自動で起動し直すよう登録します。
`ms-appinstaller:` の URL プロトコルは必要ありません。更新の確認結果が不明なときは、
パッケージが最新だという意味ではありません。パッケージの大きさと更新にかかる時間は、
[同梱デスクトップアプリの更新](/hermes/docs/getting-started/updating/#bundled-desktop-updates)
を参照してください。

Microsoft Store 版は、Partner Center で登録したパッケージ ID と Store の更新を使います。
サイドロード版の配信元は使いません。どちらの同梱版の実行環境でも、`hermes update` が
パッケージのファイルに対して Git を実行することはありません。

`Hermes-Setup.exe` はこれとは別の、準備用のインストーラです。スクリプトを通してソースの
チェックアウトを用意します。自己完結型の MSIX パッケージと混同しないでください。
[更新とアンインストール](/hermes/docs/getting-started/updating/) を参照してください。

### 依存関係の準備 {#dependency-bootstrap}

管理対象のツールは PM が受け持ちます。機能側のコードは、インストーラを実行し直すのではなく、
必要なパッケージを PM に求めます（`pm.ensure("<package>")`。たとえば Computer Use なら `cua-driver`）。
すでに入っているツールは PM が記録した状態から再利用され、足りない任意のツールは、
[`security.allow_lazy_installs`](/hermes/docs/reference/package-management/#lazy-install-policy)
が許可している場合にだけ、必要になった時点で取得されます。`install.ps1` に `-Ensure` の動作はありません。

```powershell
hermes pm doctor
hermes pm install
```

## ソースのインストーラが行うこと {#what-the-source-installer-does}

1. Git を探し、無ければ検証済みの版に固定した Git for Windows を用意します。
2. 選んだブランチでリポジトリをクローンし、指定があればコミットに固定します。
3. uv を準備し、最初の Python 環境を作ります。
4. PM を実行して、Python 3.14、必要なツール、Python の `all` 追加機能を用意します。
5. データの置き場所にある `bin` ディレクトリに CLI の起動用ファイルを作り、そこをユーザーの PATH に追加します。
6. 設定を用意し、省く指定がなければ、対話的な初期設定とゲートウェイの段階を呼び出します。
7. 求められていれば、デスクトップアプリをビルドし、スタートメニューとデスクトップのショートカットを作ります。
8. 準備が終わったことを示す印を書き込みます。

実行時の起動用ファイルは、PM が管理する Python を実行し、読み込みの前に依存関係の
環境を選びます。PM は、動いているプロセスがすでに読み込んだライブラリを置き換えずに、
書き込み可能な新しい環境を公開できます。段階的に pip へ切り替えて、入る機能を
黙って減らすような仕組みはありません。

:::tip Windows でのプロバイダ探しを省く
Windows では、ツールごとの API キーの設定（Firecrawl、FAL、Browser Use、OpenAI TTS）が、使えるエージェントを整えるうえで最も手間のかかるところです。[Nous Portal](/hermes/docs/user-guide/features/tool-gateway/) を契約すると、モデル**と**それらのツールがすべて 1 回の OAuth ログインでまかなえます。インストーラが終わったら `hermes setup --portal` を実行して、まとめて設定してください。
:::

## 機能の対応表 {#feature-matrix}

Windows での対応は、機能と CPU の種類ごとに異なります。基本の画面や操作はそのまま動きますが、
一部の任意の SDK は特定の環境で除外されています。

| 機能 | Windows ネイティブ | WSL2 |
|---|---|---|
| CLI（`hermes chat`、`hermes setup`、`hermes gateway` など） | ✓ | ✓ |
| 対話的な TUI（`hermes --tui`） | ✓ | ✓ |
| メッセージングのゲートウェイ（Telegram、Discord、Slack、WhatsApp ほか 15 以上） | ✓ | ✓ |
| cron のスケジューラ | ✓ | ✓ |
| ブラウザツール（Node 経由の Chromium） | ✓ | ✓ |
| MCP サーバー（stdio と HTTP） | ✓ | ✓ |
| 手元の Ollama / LM Studio / llama-server | ✓ | ✓（WSL のネットワーク経由） |
| Web のダッシュボード（セッション、ジョブ、指標、設定） | ✓ | ✓ |
| ダッシュボードの `/chat` に埋め込まれた端末のペイン | `pywinpty` を通した ConPTY | POSIX の PTY |
| ログイン時の自動起動 | ✓（schtasks） | ✓（systemd） |

ダッシュボードは、Windows では `pywinpty`/ConPTY の橋渡しを、POSIX では `ptyprocess`
を使います。ネイティブの依存関係が無かったり壊れていたりすると、端末が使えなくなることがあります。
WSL は代わりの手段の 1 つであって、現在の設計で必須というわけではありません。

### 任意の依存関係の制限 {#optional-dependency-limits}

- Windows ネイティブの ARM64 では、`google-chat` の SDK の追加機能と
  openWakeWord のエンジンが除外されます。Sherpa は Windows ネイティブの ARM64 に対応しており、
  その環境では呼びかけ語の検出に自動で使われる既定のエンジンです。
- 手元で動かす音声認識（TinyASR）は、Windows の ARM64 でもネイティブに動きます。任意で使える Whisper の
  モデルのうち、この環境で使えるのは `base` だけです。呼びかけ語のエンジンとしては Porcupine も引き続き選べます。

`pyproject.toml` のプラットフォーム指定が、パッケージに含まれる依存関係の組み合わせを決めます。
ゲートウェイや音声機能についての一般的な説明が、その指定より優先されることはありません。

## Hermes が Windows でシェルのコマンドを実行する仕組み {#how-hermes-runs-shell-commands-on-windows}

Hermes の端末ツールは、**Git Bash** を通してコマンドを実行します。Claude Code と同じやり方です。これにより、すべてのツールを書き直すことなく、POSIX と Windows の隔たりを回避できます。

Bash を探すのは `pm.shell()` の役目です。まず PM の記録にある Git のパッケージを確認し、
次に用意された `PATH` を確認します。PATH 上の候補が WindowsApps の
パッケージに属している場合は、通常の Git for Windows のインストールがあればそちらを優先します。

パッケージに含まれるツールは、汎用に使える端末上のインストールではありません。外部の Python の
プロセスが WindowsApps のパッケージ内の実行ファイルを起動しようとすると、`WinError 5` で失敗することがあります。
パッケージ自身の起動用ファイルを使うか、ソースのチェックアウトでは通常のツールを使ってください。
この境界を回避するために、Windows のセキュリティ機能を無効にしないでください。

現在のインストーラは `HERMES_GIT_BASH_PATH` を設定しません。MinGit は、Bash を含む
Git for Windows の代わりにはなりません。

## Windows での UTF-8 コンソール {#utf-8-console-on-windows}

Windows における Python の既定の標準入出力は、コンソールで有効なコードページ（たいていは cp1252 か cp437）を使います。Hermes の起動時の表示、スラッシュコマンドの一覧、ツールの実行状況、Rich のパネル、スキルの説明には、いずれも Unicode が含まれます。何も手を打たないと、それらは `UnicodeEncodeError: 'charmap' codec can't encode character…` で落ちてしまいます。

その対策が `hermes_cli/stdio.py::configure_windows_stdio()` で、すべての入口（`cli.py::main`、`hermes_cli/main.py::main`、`gateway/run.py::main`）の早い段階で呼ばれます。行うのは次のことです。

1. `kernel32.SetConsoleCP` と `SetConsoleOutputCP` を使って、コンソールのコードページを CP_UTF8（65001）に切り替えます。
2. `sys.stdout` / `sys.stderr` / `sys.stdin` を `errors='replace'` 付きの UTF-8 に設定し直します。
3. `PYTHONIOENCODING=utf-8` と `PYTHONUTF8=1` を設定し（`setdefault` を使うので、利用者が明示した値のほうが優先されます）、子プロセスの Python にも UTF-8 が引き継がれるようにします。
4. `EDITOR` と `VISUAL` のどちらも設定されていない場合は、`EDITOR=notepad` を設定します（後述のエディタの節を参照）。

何度呼んでも結果は同じです。Windows 以外では何もしません。

**やめたい場合:** 環境変数に `HERMES_DISABLE_WINDOWS_UTF8=1` を設定すると、従来の cp1252 の標準入出力に戻ります。文字コードの不具合を切り分けるときには役立ちますが、ふだんの運用で正しい設定になることはまずありません。

## プログラム名だけの指定では、現在のフォルダーを暗黙に探しません {#no-implicit-current-folder-search-for-bare-program-names}

Windows は、名前だけで指定されたプログラム（`git`、`rg`、`node`、`powershell`）を、**`PATH` より先に、親プロセスの現在のディレクトリ**で探します。`CreateProcess` も `cmd.exe` も同じです。Hermes の作業ディレクトリは作業中のリポジトリなので、そのリポジトリの直下に `git.exe` がコミットされていると、次の `git status` のときに、あなたの権限で実行されてしまいます。

Hermes の入口（CLI、ゲートウェイ、TUI、デスクトップアプリのバックエンド）は、最初に `hermes_bootstrap` を読み込みます。これがプロセスの環境に `NoDefaultCurrentDirectoryInExePath` を定義します。単独で動く更新の確認も、同じ変数を設定します（OS が見るのは変数があるかどうかだけで、値は見ません）。これでなくなるのは、現在のディレクトリを**暗黙に**探す動きだけです。明示したパス（`.\tools\foo.exe`）と、自分で `PATH` に入れた相対指定（`.`）は、これまでどおり使えます。Python 3.11 では、これらの入口から起動したプロセスで、プログラム名だけを実行ファイルとして探すとき、`shutil.which()` が暗黙の項目を飛ばします。変数が設定されているときの Python 3.12 以降と同じ動きです。単独で動く更新の確認が行うのは、変数の設定だけです。

この変数は、MCP の stdio サーバーも含めて、子プロセスに引き継がれます。bash（Hermes の端末ツール）は、もともと自分の検索で現在のフォルダーを探さないので、何も変わりません。npm/npx のライフサイクルスクリプトを含む `cmd.exe` の子プロセスの中では、現在のフォルダーにあるプログラムは、そのフォルダーが `PATH` に入っていなければ、`foo` ではなく `.\foo` と呼ぶ必要があります。npm が `node_modules\.bin` に置くツールは `PATH` に入っているので、そのまま動きます。

Hermes が自身の処理のために実行する Windows のツール（クリップボード用の PowerShell、`taskkill`、`icacls` など）のほとんどは、Windows のシステムフォルダーにある完全なパスを指定して起動されます。そのため、`PATH` 上の別の場所に同じ名前のプログラムがあっても、そちらが使われることはありません。ただし、ゲートウェイが自分のプロセスを一覧にしたり、タスクスケジューラのタスクを管理したりするときに使うものなど、一部のツールは今も名前で探されます。

## エディタ（`Ctrl-X Ctrl-E`、`/edit`） {#the-editor-ctrl-x-ctrl-e-edit}

#21561 より前は、Windows で `Ctrl-X Ctrl-E` を押しても `/edit` と打っても、何も起きませんでした。prompt_toolkit には POSIX の絶対パスを並べた予備の一覧（`/usr/bin/nano`、`/usr/bin/pico`、`/usr/bin/vi` など）が書き込まれていて、Windows ではどれも見つかりません。Git for Windows を丸ごと入れていても同じです。

現在、Hermes の Windows 向け標準入出力の調整は、既定として `EDITOR=notepad` を設定します。メモ帳はどの Windows にも入っていて、処理を待たせるエディタとして機能します。`subprocess.call(["notepad", file])` は、そのウィンドウが閉じるまで待ちます。

**利用者の設定は変わらず優先されます**（既定を入れる前に確認されます）。

| エディタ | PowerShell でのコマンド |
|---|---|
| VS Code | `$env:EDITOR = "code --wait"` |
| Notepad++ | `$env:EDITOR = "'C:\Program Files\Notepad++\notepad++.exe' -multiInst -nosession"` |
| Neovim | `$env:EDITOR = "nvim"` |
| Helix | `$env:EDITOR = "hx"` |

VS Code の `--wait` は欠かせません。これが無いとエディタはすぐに終了してしまい、Hermes には空の内容が返ってきます。

PowerShell のプロファイルに書けば、設定を残せます。

```powershell
# In $PROFILE
$env:EDITOR = "code --wait"
```

システム設定でユーザーの環境変数として設定しておけば、新しいシェルすべてに反映されます。

## CLI で改行を入れる `Ctrl+Enter` {#ctrlenter-for-newline-in-the-cli}

Windows Terminal は `Ctrl+Enter` を専用のキー列としてそのまま渡します。Hermes はこれを「改行を挿入する」動作に割り当てているので、`Esc` のあとに `Enter` を押す代わりに、CLI でそのまま複数行の指示を書けます。Windows Terminal、VS Code に組み込まれた端末、VT のエスケープ列を扱える最近の Windows のコンソールで動きます。

従来の `cmd.exe` のコンソールでは、`Ctrl+Enter` はただの `Enter` になってしまいます。その場合は `Esc Enter` を使うか、Windows Terminal に切り替えてください（無料で、Windows 11 には既定で入っています）。

## Windows のログイン時にゲートウェイを動かす {#running-the-gateway-at-windows-login}

Windows での `hermes gateway install` は、**タスクスケジューラ**を使い、うまくいかない場合はスタートアップフォルダに切り替えます。管理者権限は要りません。

### インストール {#install}

```powershell
hermes gateway install
```

裏側では次のことが起きます。

1. `schtasks /Create /TN Hermes_Gateway /XML <file>` — ログイン時に起動するタスクを登録します。XML に書かれた実行ユーザーの設定（`InteractiveToken`、`LeastPrivilege`）により、タスクはログイン時に昇格していない通常の権限で動きます。登録のときに UAC の確認が 1 回だけ出ます。
   ただし、組み込みの Administrator アカウントで管理者承認モードがオンになっている場合は、それでもタスクスケジューラがタスクに完全な管理者トークンを渡します。UAC で承認したインストールや `hermes gateway start`（または管理者として開いたプロンプトから実行したもの）で起動したゲートウェイも、このトークンを引き継ぎます。デスクトップが通常のトークンで動いているのに自分だけが昇格していると気づいたゲートウェイは、デスクトップと同じトークンで自分を起動し直します。これで Desktop アプリからも、通常のウィンドウのどれからでもゲートウェイに接続できます。そのアカウントで管理者承認モードがオフの場合は、すべてのウィンドウが昇格しているので、そのまま接続できます。昇格した状態で起動するたびに、その記録（`gateway.elevated_start`）とゲートウェイがとった対応が `logs/gateway-exit-diag.log` に残ります。
2. グループポリシーで schtasks が禁じられている場合は、小さな `Hermes_Gateway.vbs` という起動用のファイル（`wscript.exe` で画面に出さずに実行されます）を `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup` に書き出す方式に切り替えます。効果は同じで、作りが少し素朴なだけです。`cmd.exe` のショートカットではなく VBScript を使うのは、ログイン時に割り当てられたコンソールが閉じる合図を受け取ると、ゲートウェイが起動し終わる前に落ちてしまうことがあるからです。
   残るのは必ずどちらか一方だけです。タスクの登録に成功するとスタートアップフォルダーの項目（古い `Hermes_Gateway.cmd` も含みます）は取り除かれ、タスクが登録されたままの間は代わりの方式は使われません。両方が残っている古いインストールは、`hermes update` や `hermes doctor --fix` が片づけます。両方あると、ログイン時にゲートウェイが二重に起動してしまうためです。
3. ゲートウェイは `python.exe` ではなく **`pythonw.exe` で切り離して起動します**。`pythonw.exe` にはコンソールが結び付かないため、同じ立場のプロセスから飛んでくる `CTRL_C_EVENT` の影響を受けません（同じプロセスグループで何かを Ctrl+C したときにゲートウェイが落ちる、という実際に起きていた問題への対策です）。

起動時に使うフラグは `DETACHED_PROCESS | CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW | CREATE_BREAKAWAY_FROM_JOB` です。

端末で `hermes gateway install` を実行すると、2 つのことを聞かれます。ゲートウェイをいま起動するかと、ログイン時に自動で起動するかで、既定はどちらも「はい」です。前もって答えておくには、`--start-now` / `--no-start-now` と `--start-on-login` / `--no-start-on-login` を付けるか、`HERMES_GATEWAY_INSTALL_START_NOW` / `HERMES_GATEWAY_INSTALL_START_ON_LOGIN` を `1` か `0` に設定します。端末がない場合は既定の答えが使われます。`--start-on-login --no-start-now` は、ゲートウェイをいま起動せずに、ログイン時の起動だけを登録します。`--no-start-on-login` は何も登録せず、ゲートウェイを裏で起動するだけです（`--no-start-now` も付けると何もせず、`hermes gateway run` を案内します）。

### 管理 {#manage}

```powershell
hermes gateway status      # Merged view: schtasks + Startup folder + running PID
hermes gateway start       # Starts the gateway in the background (asks about login auto-start only on a TTY when nothing is installed)
hermes gateway stop        # Writes the planned-stop marker, waits for the gateway to drain (≤ agent.restart_drain_timeout, capped at 30 s), then force-kills only if it is still alive
hermes gateway restart     # Same drain-first stop, then a fresh start
hermes gateway uninstall   # Removes schtasks entry, Startup shortcut, pid file
```

`hermes gateway status` は何度実行しても同じ結果になります。千回続けて呼んでも、うっかりゲートウェイを止めてしまうことはありません。（PR #21561 より前は、C の層で `os.kill(pid, 0)` が `CTRL_C_EVENT` とぶつかり、実際に止めてしまっていました。経緯が気になる場合は後述の「プロセス管理の内部事情」を参照してください。）

ログイン時の自動起動が登録されるのは、はっきり求めたときだけです。つまり `hermes gateway install` を実行したとき、実際の端末で `Y` と答えたとき、または `HERMES_GATEWAY_INSTALL_START_ON_LOGIN=1` を設定したときです。スクリプトやパイプから `hermes gateway start` を実行した場合（TTY が無い、または `HERMES_NONINTERACTIVE=1`）は、タスクスケジューラにもスタートアップフォルダにも触れずにゲートウェイを起動します。端末でもこの確認を省きたい場合は、`HERMES_GATEWAY_INSTALL_START_ON_LOGIN=0` を設定してください。

### なぜ Windows サービスにしないのか {#why-not-a-windows-service}

サービスはインストールに管理者権限が要り、ゲートウェイの生存期間がユーザーのログインではなくマシンの起動に結び付いてしまいます。Hermes を使う人がふつうに望むのは「ログインすればゲートウェイが使える、ログアウトすれば消える」という形です。タスクスケジューラは、昇格なしでちょうどそれを実現します。どうしてもサービスにしたい場合は `nssm` や `sc create` を手作業で使えますが、おそらくその必要はありません。それでも作るなら、名前を `Hermes*` にするか、実行ファイルのパスを Hermes を入れた場所の中（`venv\Scripts\hermes.exe`、チェックアウトしたディレクトリ、`gateway-service\` のいずれか）に向けてください。`hermes update` は、サービス制御マネージャーを通して Hermes のものだと確かに言い切れるサービスだけを止めて動かし直し、タスクスケジューラから起動したゲートウェイは PID を見て一時停止します（タスクスケジューラそのものには手を触れません）。

## ダッシュボードのバックエンドをゲートウェイへ移す {#moving-a-dashboard-backend-to-the-gateway}

Hermes が `hermes dashboard` や `hermes serve` を自動で起動するよう設定することはありません。そのため、Windows でサインイン時に動いているダッシュボードは、利用者自身が作ったタスクスケジューラのタスクか、スタートアップフォルダーの項目です。これはゲートウェイとは別に動く、もう 1 つの Hermes です。そこで始めたチャットは、そのダッシュボード自身のプロセスで動きます。代わりに、ゲートウェイの Webapp がそのアドレスで応答できます。Windows では自動の移行は使えません。事前確認は終了コード 6 で終わり、何も変更せずに、見つけたバックエンド向けの手順を表示します。手順は 1 行に 1 つのコマンドで、どれも PowerShell でもコマンド プロンプトでも打ったとおりに使えます。代わりに終了コード 3 で終わった場合は、移行を妨げているものがあり、手順は表示されません。示された問題を直してから、もう一度実行してください。

```powershell
hermes gateway migrate --backends
```

表示された順に、1 つずつ実行してください。`#` で始まる行は実行するものではなく、代わりに何をすればよいかを示しています。`hermes` のコマンドにはどれもエージェントが指定されている（既定のエージェントなら `hermes -p default ...`）ので、`hermes profile use` で選んだエージェントに切り替わってしまうことはありません。標準以外の Hermes のルートを使っている場合は、`hermes` の各行でそのルートも設定され（`$env:HERMES_HOME='C:\Teams\hermes'; hermes -p work ...`）、手順は `# these lines set HERMES_HOME for this Hermes root: run them in PowerShell, not Command Prompt` から始まります。この場合の手順は PowerShell 専用です。既定のエージェントで `hermes dashboard --no-open --host 0.0.0.0 --port 9119` を実行する `Hermes Dashboard` という名前のタスクスケジューラのタスクなら、手順は次のようになります。

```powershell
hermes -p default webapp --build-only
hermes -p default config set webapp.enabled true
hermes -p default config set webapp.host 0.0.0.0
hermes -p default config set webapp.port 9119
schtasks /End /TN "Hermes Dashboard"
schtasks /Change /TN "Hermes Dashboard" /DISABLE
hermes -p default gateway status
# then by what it prints: 'Gateway is not running' (no service installed) -> hermes -p default gateway install; 'No gateway process detected' -> hermes -p default gateway start; 'Gateway process running' or 'Running manually' -> hermes -p default gateway restart
# the gateway takes a few seconds to serve the address: if the next line prints 'The gateway is not running', wait 5 seconds and run it again
hermes -p default webapp --status
```

スタートアップフォルダーのショートカットの場合は、2 行の `schtasks` が次の行に置き換わります（Windows はスタートアップフォルダーに残ったファイルを、名前を変えたものでも開こうとするため、ショートカットは代わりに Hermes のホームへ移されます）。

```powershell
taskkill /PID <pid> /T /F
# this Startup-folder entry starts the same command; if it is what starts this backend at sign-in, move it out of the Startup folder (Windows tries to open any file left there, even a renamed one):
mkdir "<home>\backend_migration"
# (an 'already exists' error from mkdir is fine)
move "<shortcut>.lnk" "<home>\backend_migration\<shortcut>.lnk"
# to undo later: move "<home>\backend_migration\<shortcut>.lnk" "<shortcut>.lnk"
```

実際に表示される手順には、本物の PID、Hermes のホーム、ショートカットの完全なパスが入ります。

ゲートウェイの行は、`hermes gateway status` の表示に応じて選びます。ゲートウェイのプロセスが動いていると表示されたら（'Gateway process running' または 'Running manually'）、タスクスケジューラのタスクやスタートアップの項目が登録されているかどうかにかかわらず、`hermes -p default gateway restart` を実行してください。`hermes gateway start` はすでに動いているゲートウェイを報告するだけです。また、動いているゲートウェイが `webapp.*` を読み込むのは再起動したときだけなので、古いバックエンドが空けたポートをいつまでも使えません。ゲートウェイのプロセスが無い場合に限り、'Gateway is not running'（サービスが未登録）なら `install`、'No gateway process detected'（タスクや項目はあるが停止中）なら `start` を選びます。`hermes webapp --status` でゲートウェイがそのアドレスで応答していると分かったら、ブラウザで以前のアドレス（公開用の `https://` のアドレスがあればそちら）を開き、サインインしてください。

- サインインの設定は引き継がれます。`config.yaml` のユーザー名とパスワード（`dashboard.basic_auth`）は Webapp にも適用されます。古いバックエンドがサインインの設定を自身の環境変数から得ていた場合、手順には Hermes の `.env` ファイルへ写すべき `HERMES_DASHBOARD_*` 変数の名前が示されます（値は示されません）。
- 公開用のアドレスは、写した場合にだけ引き継がれます。Webapp はサインインのコールバックを `webapp.public_url` をもとに組み立て、`HERMES_DASHBOARD_PUBLIC_URL` や `dashboard.public_url` は読みません。古いバックエンドは、次のうち `http://` または `https://` の URL になっている最初のものを使っていました（空の値や形式の崩れた値は飛ばされます）。まず Hermes の `.env` ファイルにある `HERMES_DASHBOARD_PUBLIC_URL`（環境変数より優先されます）、次にタスクやショートカットが渡した環境の `HERMES_DASHBOARD_PUBLIC_URL`、最後に `dashboard.public_url`（`hermes -p default config get dashboard.public_url`）です。そのいずれかが設定されていて `webapp.public_url` が未設定の場合、手順にはそれを写すよう指示する行が加わります。ゲートウェイの行より前に、`hermes -p default config edit` で `config.yaml` を開き、`webapp:` の下の `webapp.public_url` にそのアドレスを設定してください。PowerShell は二重引用符の中の `$` を展開してしまうため、手順がアドレスをコマンドラインに書くことはありません。
- 古いバックエンドでチャットのターンが実行中の場合、コマンドはその件数を知らせます。止めるとそれらは中断されるので、先に終わらせてください。
- 移行後も、タスクは再起動をまたいで無効のまま（またはショートカットは退避されたまま）です。後で同じアドレスで古い `hermes dashboard` を手動で起動すると、ポートが使用中だと分かり、そのメッセージでゲートウェイが使っていることが示されます。[移行後にクライアント側で気づくこと](/hermes/docs/user-guide/features/web-dashboard/#after-the-move) を参照してください。

## データの配置 {#data-layout}

| パス | 中身 |
|---|---|
| `%LOCALAPPDATA%\hermes\hermes-agent\` | スクリプトで入れた場合のソースのチェックアウト。MSIX だけで入れた場合はありません。 |
| `%LOCALAPPDATA%\hermes\tools\` | 書き込み可能な、管理対象ツールの置き場所。MSIX の基本ツールはパッケージの中に残ります。 |
| `%LOCALAPPDATA%\hermes\installs\` | インストールごとの実行環境の選択、記録、Python の世代。 |
| `%LOCALAPPDATA%\hermes\bin\` | ソースから入れた場合の CLI の起動用ファイル。MSIX では代わりに実行エイリアスが使われます。 |
| `%LOCALAPPDATA%\hermes\` | 利用者の設定、認証情報、セッション、プラグイン、スキル、ログ。 |

これらは既定のパスです。`HERMES_HOME` やインストーラのパスの引数で変えられます。
`%LOCALAPPDATA%\hermes` を丸ごと削除すると、利用者のデータも消え、同じ場所を共有している
ほかのインストールにも影響することがあります。アプリを直す目的でその最上位を削除せず、
アンインストールのコマンドか Windows のパッケージの削除を使ってください。

## ブラウザツール {#browser-tool}

ブラウザツール（`browser_exec`）は、Hermes の Python 実行環境の一部です。また、
自己完結型の MSIX には、その操作役となるドライバ（`browser-harness`）が中身に含まれています。
手元のブラウザを使う場合、Hermes は、PM が `%LOCALAPPDATA%\hermes\tools` にインストールする、
版を固定した Chromium を起動します。ソースのインストーラは、これをあらかじめダウンロードします。
MSIX では、ブラウザを初めて使うときにダウンロードされます（`security.allow_lazy_installs` で
許可されている場合に限ります）。`hermes pm install chromium` で前もってインストールしておくこともできます。
この Chromium はアプリの証明書で署名されているので、
スマート アプリ コントロールで許可されます。

リリースで使う Chromium の版に、署名付きのダウンロードがまだ用意されていない場合は、代わりに MSIX の
中身に、アプリとともに署名された Chromium が含まれます。この場合に MSIX を使わないと、PM は署名のない
ビルドをインストールするため、スマート アプリ コントロールにブロックされることがあります。

別の Chromium 系のバイナリを使うには `browser.executable_path` を設定します。クラウドの
ブラウザは `hermes tools` で選びます。

Windows の ARM64 では、版を固定した Chromium は x64 ビルドで、Windows の
x64 エミュレーションで動きます。これは ARM64 ネイティブの Python の実行環境とは異なります。
ブラウザの入手元については [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) を参照してください。

## Windows で Hermes を動かすときの実務的なメモ {#running-hermes-on-windows--practical-notes}

### インストール後の PATH {#path-after-install}

インストーラは `[Environment]::SetEnvironmentVariable` を使って、**ユーザーの PATH** に `%LOCALAPPDATA%\hermes\bin` を追加します。すでに開いている端末には反映されないので、インストール後に新しい PowerShell のウィンドウ（または Windows Terminal のタブ）を開いてください。よく分かっている場合を除き、手作業で `$env:PATH += …` とせず、いったん閉じて開き直すのが確実です。

確認方法は次のとおりです。

```powershell
Get-Command hermes        # should print C:\Users\<you>\AppData\Local\hermes\bin\hermes.exe
hermes --version
```

### 環境変数 {#environment-variables}

Hermes は `$env:X`（そのプロセスの範囲）と、ユーザーの環境変数（恒久的な設定。システムのプロパティ → 環境変数で設定）の両方を尊重します。API キーは `%LOCALAPPDATA%\hermes\.env`（つまり `HERMES_HOME`）に置くのがふつうのやり方で、Linux と同じです。

```
OPENROUTER_API_KEY=sk-or-...
TELEGRAM_BOT_TOKEN=...
```

秘密の値をユーザーの環境変数に置くのは、Windows のすべてのプロセスから見えてよいと考えている場合だけにしてください（ふつうは望むところではありません）。

### Windows 固有の環境変数 {#windows-specific-env-vars}

次の変数は、Windows ネイティブのインストールにだけ効きます。

| 変数 | 効果 |
|---|---|
| `HERMES_DISABLE_WINDOWS_UTF8` | `1` を設定すると UTF-8 の標準入出力の調整を無効にし、ロケールのコードページに戻します。文字コードの不具合を切り分けるときに役立ちます。 |
| `EDITOR` / `VISUAL` | `/edit` と `Ctrl-X Ctrl-E` で使うエディタです。どちらも未設定なら、Hermes は `notepad` を既定にします。 |

## アンインストール {#uninstall}

PowerShell から次を実行します。

```powershell
hermes uninstall
```

ソースから入れた場合、アンインストーラは Hermes が作った起動用ファイル、サービスの登録、
アプリのファイルを取り除きます。削除の前に `hermes uninstall --dry-run` で内容を確認してください。
`--full` はデータも削除し、`--data` はパッケージのコードを残したままデータだけを削除します。
MSIX や Store から入れた場合は、Windows の設定 →
アプリ → インストールされているアプリ から削除してください。CLI はパッケージが持つコードの削除を拒否します。

:::caution 利用者のデータの削除
データを削除する前に、選んだ `HERMES_HOME` を使っている Hermes のプロセスをすべて止め、バックアップを取ってください。
データを削除する方式を選ぶ前に、`hermes uninstall --dry-run` で内容を確認してください。
1 つのアプリやエージェントを直すために、既定のデータの最上位を丸ごと削除しないでください。
独自の `HERMES_HOME` は別の場所にあることがあり、パッケージを削除してもそのデータは消えません。
:::

CLI の `hermes uninstall` は、schtasks の登録が別のタスク名で行われている場合（古いインストール）にも対応します。タスク名を決め打ちにせず、インストール先のパスから探すためです。

## プロセス管理の内部事情 {#process-management-internals}

ここは背景の説明です。「勝手に自分を止めてしまう」ような不可解な動きを調べているのでなければ、読み飛ばして構いません。

Linux と macOS では、POSIX の慣用句である `os.kill(pid, 0)` は何もしない権限確認です。「この PID は生きていて、自分はシグナルを送れるか」を尋ねるだけです。ところが Windows では、Python の `os.kill` が `sig=0` を `CTRL_C_EVENT` に対応付けてしまいます（どちらも整数の 0 でぶつかります）。そして `GenerateConsoleCtrlEvent(0, pid)` を経由するため、対象の PID を含む**コンソールのプロセスグループ全体**に Ctrl+C が送られます。これが [bpo-14484](https://bugs.python.org/issue14484) で、2012 年から未解決のままです。現在の挙動に頼っているスクリプトが壊れてしまうため、修正されることはありません。

その結果、Windows で「この PID が生きているか確認する」ために `os.kill(pid, 0)` を使っていた処理は、気づかないうちに対象を止めていました。Hermes は該当する箇所すべて（11 ファイルにまたがる 14 か所）を `gateway.status._pid_exists()` に移しました。こちらは `psutil.pid_exists()` を使い、その中では Windows で `OpenProcess + GetExitCodeProcess` を呼ぶだけで、シグナルは使いません。プラグインや修正を書く場合は、`psutil.pid_exists()` を直接使うか `gateway.status._pid_exists()` を使ってください。`os.kill(pid, 0)` は決して使わないでください。

これは `scripts/check-windows-footguns.py` が CI で強制しています。新しく `os.kill(pid, 0)` の呼び出しを書くと、その行に `# windows-footgun: ok — <reason>` の印が付いていない限り、`Windows footguns (blocking)` の検査に失敗します。

## よくあるつまずき {#common-pitfalls}

**インストールした直後に `hermes: command not found` と出る。**
新しい PowerShell のウィンドウを開いてください。インストーラはユーザーの PATH に `%LOCALAPPDATA%\hermes\bin` を追加しましたが、すでに開いているシェルは開き直さないと反映されません。それまでの間は `& "$env:LOCALAPPDATA\hermes\bin\hermes.exe"` で実行できます。

**ツールの実行時に `WinError 193: %1 is not a valid Win32 application` と出る。**
`.cmd` のラッパーを通さずにシェバングのスクリプトを呼んでしまっています。Hermes は `shutil.which(cmd, path=local_bin)` でコマンドを解決し、PATHEXT によって `.CMD` が拾われるようにしています。決め打ちのパスでツールを呼んでいる場合は、`.cmd` の側に切り替えてください（たとえば `npx` ではなく `npx.cmd`）。

**`[scriptblock]::Create(...)` が `The assignment expression is not valid` で失敗する。**
ダウンロードした `install.ps1` に UTF-8 の BOM が混ざっています。`irm | iex` の形は BOM を自動で取り除きますが、`[scriptblock]::Create((irm ...))` は取り除きません。単純な `irm | iex` の形で実行し直すか、スクリプトを手作業でダウンロードし、`[IO.File]::WriteAllText($path, $text, (New-Object Text.UTF8Encoding $false))` で BOM なしとして保存してください。

**再起動後にゲートウェイが動き続けてくれない。**
`hermes gateway status` を確認してください。schtasks の登録、（使っていれば）スタートアップフォルダのショートカット、稼働中の PID をまとめて表示します。schtasks が登録されているのに動いていない場合、グループポリシーが `ONLOGON` の起動条件を禁じている可能性があります。`schtasks /Query /TN Hermes_Gateway /V /FO LIST`（名前を付けたエージェントの場合は `Hermes_Gateway_<profile>`）を実行すると、タスクが失敗した理由が分かります。スタートアップフォルダを使う方式に切り替わるのは、`schtasks` そのものがタスクの登録に失敗したときだけです。これを強制するための環境変数や指定はありません。

**`$env:EDITOR` を設定しても `/edit` が何もしない。**
いま動いているプロセスにだけ設定した状態です。シェルを閉じて開き直すか、システムのプロパティ → 環境変数でユーザーの範囲に設定してください。新しい PowerShell のウィンドウで `echo $env:EDITOR` を実行すると確認できます。

**ブラウザツールは起動するが、ツールの処理が時間切れになる。**
`hermes doctor` と `hermes pm doctor` を実行してください。選ばれているブラウザのプロバイダーは `hermes tools` で
確認できます。Chromium の初回起動が遅いときは、`browser.command_timeout`（起動タイムアウトの下限。秒単位）で
待ち時間を延ばせます。署名付きのアプリの中身に、無関係な版の Playwright を
インストールしないでください。

**CLI で中国語・日本語・アラビア語の文字が `?` になる。**
UTF-8 の標準入出力の調整が働いていません。`HERMES_DISABLE_WINDOWS_UTF8` が設定されていないことを確認してください（`Get-ChildItem env:HERMES_DISABLE_WINDOWS_UTF8`）。空なのに `?` のままなら、コンソール（とても古い `cmd.exe`）が UTF-8 にまったく対応していない可能性があります。Windows Terminal に切り替えてください。

**ゲートウェイが Telegram に写真を送れず「`BadRequest: payload contains invalid characters`」と出る。**
これは Windows とは関係ありませんが、Windows で先に表面化することがあります。たいていは、JSON の本文に含まれるファイルパスの円記号がエスケープされていないことが原因です。Telegram が受け取るべきなのは Hermes が整えたパスであって、Windows の生のパスではありません。独自のプラグインの中でこれが起きているなら、利用者の入力から作った `str(Path(...))` ではなく、Hermes が渡してくるパスを使っているか確かめてください。

**`git pull` のあと「別のマシンでは動くのに」という文字コードの不可解な動き。**
Windows で UTF-8 以外のエディタ（古い Windows のメモ帳や一部の中国語 IME）を使って Hermes の設定やスキルを編集した場合、ファイルが BOM 付きで保存されているかもしれません。Hermes は多くの設定の読み込みで `utf-8-sig` を許容しますが、折りたたんだ YAML の値（`description: >`）の中に BOM があると、YAML の解析が静かに壊れます。BOM なしの素の UTF-8 として保存し直してください。

## 次に読むもの {#where-to-go-next}

- **[インストール](/hermes/docs/getting-started/installation/)** — Linux / macOS / WSL2 を含む、インストールのページ全体です。
- **[Windows（WSL2）ガイド](/hermes/docs/user-guide/windows-wsl-quickstart/)** — POSIX の挙動や、ダッシュボードの端末ペインが必要な場合はこちらです。
- **[CLI コマンド一覧](/hermes/docs/reference/cli-commands/)** — `hermes` のすべてのサブコマンドです。
- **[FAQ](/hermes/docs/reference/faq/)** — Windows に限らない、よくある質問です。
- **[メッセージングのゲートウェイ](/hermes/docs/user-guide/messaging/)** — Windows で Telegram / Discord / Slack を動かす方法です。
