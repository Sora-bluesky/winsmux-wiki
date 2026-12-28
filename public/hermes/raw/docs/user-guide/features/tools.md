---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "ツールとツールセット"
description: "Hermes Agent のツールの全体像 — 何が使えるか、ツールセットの仕組み、ターミナルの実行先"
upstream_path: user-guide/features/tools.md
upstream_blob: 2cacffe8336a1b3a422e325b8c898f2e01349a49
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/tools
---

# ツールとツールセット {#tools--toolsets}

このページの Python の依存関係のコマンドは、
[PM で準備したソースのチェックアウト](/hermes/docs/reference/package-management/#developer-workflow)で実行する前提です。
依存関係を変えたら、チェックアウトを有効化し直して Hermes を再起動してください。

ツールは、エージェントにできることを広げる関数です。意味のまとまりごとに**ツールセット**へ整理されていて、サービスごとに使う・使わないを切り替えられます。

## 使えるツール {#available-tools}

Hermes には、Web の検索、ブラウザの自動操作、ターミナルでの実行、ファイルの編集、記憶、委任、予定した作業など、幅広い組み込みのツールの登録簿が付いています。プラグインを入れるとツールがさらに増えます。たとえば Home Assistant の機器の操作は、カタログにある `homeassistant` プラグインから提供されます。

:::note
**Honcho によるセッションをまたいだ記憶**は、組み込みのツールセットではなく、プラグインカタログにある記憶プロバイダのプラグイン（`hermes plugins install honcho` で入れます）として使えます。詳しくは[記憶プロバイダ](/hermes/docs/user-guide/features/memory-providers/#honcho)を参照してください。
:::

大きな分け方はこうです。

| 分類 | 例 | 説明 |
|----------|----------|-------------|
| **Web** | `web_search`、`web_extract` | Web を検索し、ページの中身を取り出します。 |
| **X の検索** | `x_search` | xAI の組み込みの `x_search` という Responses のツールを通して、X（Twitter）の投稿とスレッドを検索します — xAI の資格情報（SuperGrok の OAuth か `XAI_API_KEY`）が要ります。既定では切れていて、`hermes tools` → 🐦 X (Twitter) Search から入れます。 |
| **ターミナルとファイル** | `terminal`、`process_manage`、`read_file`、`patch` | コマンドを実行し、ファイルを扱います。 |
| **ブラウザ** | `browser_exec`、`browser_cdp`、`browser_dialog`、`browser_vault` | ブラウザの自動操作です。`browser_exec` は CDP を通じて Python で Chromium を動かします（スクリーンショットも撮れます）。Camofox のブラウザは、カタログにある別のプラグインです（`hermes plugins install camofox`）。 |
| **メディア** | `vision_analyze`、`image_generate`、`text_to_speech` | 複数の形式にまたがる分析と生成です。 |
| **エージェントの采配** | `todo_list`、`clarify`、`execute_code`、`delegate_task` | 計画立て、確認、コードの実行、子エージェントへの委任です。 |
| **記憶と思い出し** | `memory`、`session_search` | ずっと残る記憶と、セッションの検索です。 |
| **自動化** | `cronjob_manage` | 予定した作業です。作成 / 一覧 / 更新 / 一時停止 / 再開 / 実行 / 削除の操作があります。外へ送り出す部分は cron 自身の配送、`hermes send` の CLI、ゲートウェイの通知役が担っていて、エージェントが呼べるツールではありません。 |
| **接続** | `manage_connections` | Nous Portal を通してホスト型アプリのアカウントを接続したり、チャットから通常の MCP サーバーを追加、有効化、無効化、削除、認可したりします。変更のたびに、先に確認を求めます。 |
| **スマートフォン** | `mobile_location`、`mobile_calendar_events`、… | Hermes のモバイルアプリとペアリングしたスマートフォンのカレンダー、リマインダー、ヘルスケア、連絡先、位置情報、アラーム、タイマーを扱います。[Hermes Mobile を通したスマートフォンの利用](#phone-access-through-hermes-mobile)を参照してください。 |
| **連携** | MCP サーバーのツール、プラグインのツール | MCP やプラグインによる連携です。たとえば Home Assistant（`ha_*`。[カタログの `homeassistant` プラグイン](/hermes/docs/user-guide/messaging/homeassistant/)から提供されます）。 |

コードから起こした正本の登録簿は、[組み込みツール一覧](/hermes/docs/reference/tools-reference/)と[ツールセット一覧](/hermes/docs/reference/toolsets-reference/)を参照してください。

:::tip Nous Tool Gateway
[Nous Portal](https://portal.nousresearch.com) の有料の契約者は、Web の検索、画像の生成、TTS、ブラウザの自動操作を **[Tool Gateway](/hermes/docs/user-guide/features/tool-gateway/)** 経由で使えます — 別に API キーを用意する必要はありません。有効にするには `hermes model` を実行するか、`hermes tools` で個々のツールを設定してください。
:::

## Hermes Mobile を通したスマートフォンの利用 {#phone-access-through-hermes-mobile}

公式の **Hermes Mobile** プラグイン（`hermes-mobile-app-connector`）は、Hermes 0.23.6 以降に最初から入っています。Hermes Agent のモバイルアプリにプッシュ通知を送り、ペアリングしたスマートフォンに届く 16 個のツールをまとめた `mobile_device` ツールセットを追加します。ツールは `mobile_devices`、`mobile_request_result`、`mobile_calendar_events`、`mobile_calendar_create`、`mobile_reminders_list`、`mobile_reminder_create`、`mobile_reminder_complete`、`mobile_reminder_update`、`mobile_health_summary`、`mobile_health_log`、`mobile_location`、`mobile_contacts_search`、`mobile_alarms_list`、`mobile_alarm_create`、`mobile_timer_start`、`mobile_alarm_cancel` です。それぞれが何を返すかは、[ツール一覧](/hermes/docs/reference/tools-reference/#mobile_device-toolset-hermes-mobile-plugin)に載っています。

- **ペアリング。** モバイルアプリの通知の設定と Device Access の設定からペアリングします。アプリは、すでにサインインしているダッシュボードとの接続を使ってペアリングするので、コンピューター側で入力するものはありません。ペアリングしたスマートフォンがない場合、プラグインは何も知らせずに読み込まれ、ツールには届く相手がいない状態になります。
- **権限。** どのエージェントも、最初は端末へのアクセス権を持っていません。スマートフォン側で、機能ごとの許可（カレンダーの読み取りや書き込み、リマインダー、ヘルスケアの読み取りや記録、連絡先、位置情報、アラーム）をエージェント別に与え、共有するカレンダーとヘルスケアの項目を選びます。スマートフォン側の設定が常に優先されます。許可を取り消したり範囲を狭めたりすると、待機中のリクエストは取り消され、キャッシュされた結果もすぐに消えます。
- **非同期の結果。** 各リクエストを実行するのはエージェントではなくスマートフォンです。ツールは最大 20 秒スマートフォンを待ち、そのあとは保留中という状態を返します。エージェントは、あとから `mobile_request_result` で確認できます。リクエストは 5 分で期限切れになります。プッシュ通知を設定してあれば、Hermes がスマートフォンを起こします。また既定では、保留中のままのリクエストについて、結果が届いたときか期限が切れたときに、同じプロファイルで続きの返信が 1 回予定されます。
- **プライバシー。** カレンダーの予定、健康データ、連絡先、位置情報など、端末から得た結果は会話に入り、ほかのツールの結果と同じようにモデルの提供元へ送られます。リクエストの引数と結果は、24 時間後に Hermes のホストから削除されます。通知のプレビューはエンドツーエンドで暗号化されます。ライブアクティビティのスナップショットに含まれるのは件数、時刻、鍵付きの ID だけで、名前や本文は決して含まれません。
- **オフにする。** アプリで許可を取り消すかペアリングを解除します。または、コンピューターで `hermes plugins disable hermes-mobile-app-connector` を実行してプラグインを無効にします。

## ツールセットを使う {#using-toolsets}

```bash
# Use specific toolsets
hermes chat --toolsets "web,terminal"

# See all available tools
hermes tools

# Configure tools per platform (interactive)
hermes tools
```

よく使うツールセットには、`web`、`search`、`terminal`、`file`、`browser`、`vision`、`image_gen`、`skills`、`tts`、`todo`、`memory`、`session_search`、`cronjob`、`code_execution`、`delegation`、`clarify`、`connections`、`debugging`、`safe` があります。`discord` と `discord_admin` のツールセットは、自分で切り替えるものではありません。Discord のセッションに自動で追加されます。

`hermes-cli` や `hermes-telegram` といったサービス別のひとまとまりや、`mcp-<server>` のような動的な MCP のツールセットも含めた全体は、[ツールセット一覧](/hermes/docs/reference/toolsets-reference/)を参照してください。

## ツールの結果に付く注記 {#tool-result-annotations}

エージェントのやり取りの記録を読むとき、知っておくと役に立つツールのふるまいがいくつかあります。

- **シグナルによる終了には説明が付きます。** ターミナルのコマンドがシグナルで殺されたとき、結果には裸の数字ではなく人の読める注記が付きます — たとえば終了コード `-9`／`137` は「シグナル 9 で終了: SIGKILL — メモリを使い切ったときのカーネルの OOM killer か、明示的な kill -9 であることが多い」となります。segfault、abort、SIGTERM、パイプの切断、CPU やファイルサイズの上限も同じように名前が付きます。負の値（子プロセスの流儀）は言い切りで書かれ、シェルの `128+signum` の慣習のほうは「たいてい」と含みを持たせています。アプリケーションがその値でまっとうに終了することもあるからです。
- **番号付きのレコードへのパッチ。** `old_string` の中に、数字の欄で始まり、その直後にタブ、カンマ、パイプのいずれかが続く行があると、`patch` は類似度にもとづく推測を行いません。完全一致、書式の違いの吸収、`read_file` の出力から一緒にコピーされた行番号の補正は、これまでどおり働きます。一致しなかったときは、いまの行を読み直してから再試行してください。照合はあくまでテキストどうしの比較で、表を引くものではありません。同じテキストが繰り返し出てくる場合は、前後の行も含めて区別できるようにしてください。
- **UTF-16 のテキストファイルは、はねずに変換します。** `read_file` は UTF-16 を見分け（BOM か、バイトの並びからの推し量りで、どちらのバイト順にも対応。Windows のメモ帳のファイルや PowerShell の `>` によるリダイレクトでよくある形です）、バイナリだと印を付ける代わりに、表示のために UTF-8 へ変換します。結果には変換したことを伝える手がかりが含まれます。UTF-16 のバイト順マークで始まるファイルは、`patch` や `write_file` で編集しても UTF-16 のままです（マークと改行コードも変わりません）。BOM のない UTF-16 は推測で見分けているだけなので、編集すると UTF-8 で書き込まれます。デスクトップアプリ経由でつないだ自分のコンピューターと、Nous が管理する Modal では、`patch` は UTF-16 のファイルを編集できず、`write_file` はファイルを UTF-8 に変換します。10 MB を超えるファイルと、本当にバイナリのファイルは、これまでどおりバイナリとしてはねられます。

## ターミナルの実行先 {#terminal-backends}

ターミナルのツールは、いろいろな環境でコマンドを実行できます。

| 実行先 | 説明 | 使いどころ |
|---------|-------------|----------|
| `local` | 手元の機械で実行（既定） | 開発、信用できる作業 |
| `docker` | 切り離されたコンテナ | 安全性、再現性 |
| `ssh` | 離れたサーバー | 隔離、エージェントを自分のコードから遠ざける |
| `singularity`（プラグイン） | HPC 向けのコンテナ | クラスタでの計算、root なし |
| `sprites`（プラグイン） | 状態を保つ Fly.io のクラウドの砂場 | チェックポイントと復元ができる、消えずに残るクラウド環境 |
| `modal` | クラウドでの実行 | サーバーレス、規模を伸ばす |
| `daytona` | クラウドの砂場としての作業場 | 消えずに残る、離れた開発環境 |
| `vercel_sandbox` | Vercel Sandbox のクラウド上の microVM | スナップショットに支えられたファイルシステムが残るクラウドでの実行 |

### 設定 {#configuration}

```yaml
# In ~/.hermes/config.yaml
terminal:
  backend: local    # or: docker, ssh, modal, daytona, vercel_sandbox, or a plugin backend (singularity, sprites)
  cwd: "."          # Working directory
  timeout: 180      # Command timeout in seconds
```

### シェルの起動ファイルと、対話なしのコマンド {#shell-startup-files-and-non-interactive-commands}

エージェントのターミナルの呼び出しは、シェルを**対話なし**で走らせます — TTY もなければ、プロンプトの前に人もいません。普段のターミナルでは気にも留めない、重い初期化や対話を前提とした初期化が、エージェントの実行するすべてのコマンドを壊したり、ひどく遅くしたりすることがあります。

- **遅い初期化（`nvm`、バージョン管理の道具、ネットワークに触れるプロンプト）:** よくある `nvm.sh` の読み込みは、*どの*シェルの起動にも目に見える待ち時間を足します。しかもエージェントはたくさんのシェルを起動します。数秒かかる rc ファイルは、ちょっとした `git status` を打ち切りの危険にさらします。
- **TTY を当てにするかたまり:** `.bashrc`／`.zshrc` の中で、入力を求めたり、`tmux`／`screen` に繋ぎ直したり、`read` を呼んだり、選択肢を並べたりするものは、対話なしのシェルを固まらせます — コマンドは永遠に動いているように見えて、そのうち打ち切られます。
- **無条件の出力:** rc ファイルが `echo` で飾りを出すと、エージェントが読み解くべきすべてのコマンドの出力が汚れます。

直し方は、多くのディストリビューションが `.bashrc` の先頭にすでに入れている、標準の守りです — シェルが対話なしのときは早めに引き返し、重いものや対話するものはその下に置きます。

```bash
# ~/.bashrc — keep this guard near the top
case $- in
  *i*) ;;      # interactive: continue
  *) return;;  # non-interactive: stop here
esac

# heavy/interactive init goes BELOW the guard
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
```

Zsh を使っている場合は、ログインのときだけの用意を `.zprofile` に、対話のときだけの用意を `.zshrc` に置いてください。`.zshenv` は最小限に保ちます。対話なしのものも含めて、すべてのシェルで走るからです。rc ファイルでしか `PATH` に乗らない道具が、エージェントにもどうしても要るなら、`PATH` の変更を守りの*上*で export する（パスの export は軽いものです）か、その実行ファイルを `~/.local/bin` へシンボリックリンクしてください。

自分のターミナルでは動いていたのに、エージェントのターミナルのコマンドが固まったりすぐ打ち切られたりするなら、まず疑うのはシェルの初期化です。

### Docker を使う {#docker-backend}

```yaml
terminal:
  backend: docker
  docker_image: python:3.11-slim
```

**プロセス全体で共有する、ひとつの居続けるコンテナ。** Hermes は最初に使うときに、長生きするコンテナを1つだけ立ち上げ（`docker run -d ... sleep infinity`）、ターミナル、ファイル、`execute_code` のすべての呼び出しを `docker exec` でその同じコンテナへ通します。作業ディレクトリの移動、入れたパッケージ、環境の手直し、`/workspace` へ書いたファイルは、どれもツールの呼び出しから次の呼び出しへ引き継がれます。`/new`、`/reset`、`delegate_task` の子エージェントをまたいでも、Hermes のプロセスが生きているあいだはそのままです。コンテナは終了時に止められ、取り除かれます。

つまり Docker の実行先は、コマンドごとに新しいコンテナを作るのではなく、居続ける砂場の仮想機械のようにふるまいます。一度 `pip install foo` すれば、そのセッションのあいだずっと入ったままです。`cd /workspace/project` すれば、そのあとの `ls` はそのディレクトリを見ます。生き死にの詳しい話と、`/workspace` と `/root` が Hermes の再起動をまたいで残るかどうかを決める `container_persistent` の設定は、[設定 → Docker Backend](/hermes/docs/user-guide/configuration/#docker-backend) を参照してください。

### SSH を使う {#ssh-backend}

安全のために勧められる形です — エージェントが自分のコードを書き換えられません。

```yaml
terminal:
  backend: ssh
```
```bash
# Set credentials in ~/.hermes/.env
TERMINAL_SSH_HOST=my-server.example.com
TERMINAL_SSH_USER=myuser
TERMINAL_SSH_KEY=~/.ssh/id_rsa
```

### Singularity / Apptainer {#singularityapptainer}

公式プラグイン（[`singularity`](https://github.com/NousResearch/hermes-official-plugins/tree/main/singularity)）です。以前は本体に組み込まれていました。すでに使っているエージェントには、`hermes update` がこのプラグインを入れます。

```bash
hermes plugins install singularity

# Pre-build SIF for parallel workers
apptainer build ~/python.sif docker://python:3.11-slim

# Configure
hermes config set terminal.backend singularity
hermes config set terminal.singularity_image ~/python.sif
```

### Sprites {#sprites}

プラグイン（[`sprites`](https://github.com/NousResearch/hermes-plugin-sprites)）です。Fly.io 上の、状態を保つ [Sprite](https://fly.io/sprites) の中でコマンドを実行します。詳しくは [Sprites の実行先](/hermes/docs/user-guide/configuration/#sprites-backend)を参照してください。

```bash
hermes plugins install NousResearch/hermes-plugin-sprites --enable
hermes config set terminal.backend sprites
# Add SPRITES_TOKEN to ~/.hermes/.env
```

### Modal（サーバーレスのクラウド） {#modal-serverless-cloud}

```bash
python -c "import pm; pm.sync_venv(['modal'], explicit=True)"
modal setup
hermes config set terminal.backend modal
```

### Vercel Sandbox {#vercel-sandbox}

```bash
python -c "import pm; pm.sync_venv(['vercel'], explicit=True)"
hermes config set terminal.backend vercel_sandbox
hermes config set terminal.vercel_image vercel/sandbox/universal:latest
```

`VERCEL_TOKEN`、`VERCEL_PROJECT_ID`、`VERCEL_TEAM_ID` の3つすべてで認証します。このアクセストークンによる形が、Render、Railway、Docker などのホストで、配置や長く動かす普通の Hermes のプロセスに対して支えられている道筋です。新しいサンドボックスは `terminal.vercel_image` から立ち上がります（既定は `vercel/sandbox/universal:latest`。以前の `vercel_runtime` のプリセットは Vercel が非推奨にしています）。離れた側の作業場の根として Hermes は `/vercel/sandbox` を既定にします。

その場かぎりの手元での開発のために、Hermes は寿命の短い Vercel の OIDC トークンも受け付けます。

```bash
VERCEL_OIDC_TOKEN="$(vc project token <project-name>)" hermes chat
```

Vercel のプロジェクトに紐づいたディレクトリからなら、こうです。

```bash
VERCEL_OIDC_TOKEN="$(vc project token)" hermes chat
```

`container_persistent: true` のとき、Hermes は Vercel のスナップショットを使い、同じ作業のために砂場が作り直されてもファイルシステムの状態を保ちます。ここには、Hermes が同期した資格情報、skill、砂場の中のキャッシュのファイルが含まれることがあります。スナップショットは、動いているプロセス、PID の空間、砂場としての同一性までは保ちません。

裏で走らせるターミナルのコマンドは、Hermes の汎用の、手元ではないプロセスの流れを使います。砂場が生きているあいだは、起動、確認、待ち、記録、停止が普通のプロセスのツールを通して動きます。ただし、片付けや再起動のあとに Vercel の切り離されたプロセスを取り戻す独自の仕組みは、Hermes にはありません。

`container_disk` は設定しないままにするか、共通の既定である `51200` のままにしてください。Vercel Sandbox ではディスクの大きさを自分で決めることが支えられておらず、診断や実行先の作成が失敗します。

Vercel の砂場の大きさは `container_cpu` で決まります（vCPU 1 つにつきメモリ 2048 MB）。そのため `container_memory` が効くのは、`container_cpu` が `0` のときだけです。ひとつの Hermes のプロセスが複数のプロファイルを受け持つ場合（複数のプロファイルを扱うゲートウェイ）は、プロファイルごとにそれぞれの `VERCEL_TOKEN`、`VERCEL_PROJECT_ID`、`VERCEL_TEAM_ID` が要り、`VERCEL_OIDC_TOKEN` は使われません。[Vercel Sandbox の実行先](/hermes/docs/user-guide/configuration/#vercel-sandbox-backend)を参照してください。

### コンテナの資源 {#container-resources}

すべてのコンテナ系の実行先について、CPU、メモリ、ディスク、残るかどうかを設定できます。

```yaml
terminal:
  backend: docker  # or modal, daytona, vercel_sandbox, singularity (plugin)
  container_cpu: 1              # CPU cores (default: 1)
  container_memory: 5120        # Memory in MB (default: 5GB)
  container_disk: 51200         # Disk in MB (default: 50GB)
  container_persistent: true    # Persist filesystem across sessions (default: true)
```

`container_persistent: true` のときは、入れたパッケージ、ファイル、設定がセッションをまたいで残ります。

### コンテナの安全 {#container-security}

コンテナ系の実行先はすべて、安全を固めたうえで動きます。

- 読み取り専用の root ファイルシステム（Docker）
- Linux のケーパビリティをすべて外す
- 権限の昇格なし
- PID の上限（256 プロセス）
- 名前空間を完全に切り離す
- 作業場は書き込みできる root の層ではなく、ボリュームで残す

Docker には `terminal.docker_forward_env` で環境変数の受け渡しをはっきり許すこともできますが、渡した変数はコンテナの中のコマンドから見えるので、そのセッションに対しては露出しているものとして扱ってください。

## 裏で走るプロセスの管理 {#background-process-management}

プロセスを裏で走らせ、面倒を見ます。

```python
terminal(command="pytest -v tests/", background=true)
# Returns: {"session_id": "proc_abc123", "pid": 12345}

# Then manage with the process tool:
process(action="list")       # Show all running processes
process(action="poll", session_id="proc_abc123")   # Check status
process(action="wait", session_id="proc_abc123")   # Block until done
process(action="log", session_id="proc_abc123")    # Full output
process(action="kill", session_id="proc_abc123")   # Terminate
process(action="write", session_id="proc_abc123", data="y")  # Send input
```

PTY のモード（`pty=true`）を使うと、Codex や Claude Code のような対話的な CLI の道具が動きます。

前面で走らせるコマンドのうち、裏に回す仕掛けが末尾の `&` だけのもの（たとえば
`python3 -m http.server 8765 &` や `cd app && npm start > app.log 2>&1 &`）は、
`&` を取り除いたうえで `background=true` として実行され、結果には `session_id` を添えた
`auto_backgrounded` の注記が付きます。ほかの裏で走らせるコマンドと同じ承認チェックも通ります。
ほかのコマンドが混ざった形（`server & curl ...`、`a; b &`、複数行のスクリプト）、`nohup`/`disown`/`setsid`
で包んだもの、コマンド置換（`$(...)`、バッククォート、`<(...)`）、そして `&` を外すと承認の区分が
変わってしまうコマンドは、これまでどおり案内を添えて断られます。どの部分を走らせ続けるべきかを、
Hermes が安全に見分けられないからです。

### 静かなプロセスを何度も待つとき {#repeated-waits-on-a-quiet-process}

まだ走っていて新しい出力が何もないプロセスに対して、エージェントが `process(action="wait")` か `process(action="poll")` を
2回続けて呼ぶと、Hermes はそのプロセスの `notify_on_complete` を有効にし、結果の中でエージェントに確認をやめるよう伝えます。
終了（終了コードと最後の出力）は、あとから別のメッセージとして届きます。そのためエージェントは、変化のない確認のたびにモデルを
呼び出す代わりに、ほかの作業をしたりターンを終えたりできます。新しい出力が出る、プロセスが終わる、あるいはそのプロセスに対して
ほかの操作をすると、回数は数え直しになります。

これが効くのは、終了の知らせがエージェントに届く場所です。対話型の CLI（対話型の
`hermes chat -q` を含む）、TUI とデスクトップアプリ、メッセージアプリのチャット、1回きりの実行（対話しない
`hermes chat -q`、`hermes -z`）が該当します。1回きりの実行では、実行そのものが終了の知らせを届けます。自分で起動した
`notify_on_complete` のプロセスがまだ動いているうちにモデルが最終的な答えを出すと、ターンはそのプロセスを待ち
（上限は `terminal.oneshot_completion_wait_seconds` と `--run-budget` で決まります）、終了コードと出力をモデルに渡して
続きを進めます。そのため、実行が終わるときに結果が失われることはありません。この待ち時間は
ターン全体で1つの期限であり、モデルが答えを終えるたびに新しく待ち直すものではありません。また、1回きりの
実行では `heartbeat_seconds` の途中経過は送られません。定時実行のジョブ、Kanban の
ワーカー、状態を持たない API リクエスト、任された子エージェントは、あとから届く終了の知らせを受け取れないので、
これまでの動きのままです。`display.background_process_notifications: off`
にしているエージェントも同じです（そこでは終了の知らせがエージェントのターンを始めることがありません）。こうした場所では、
変化のない `poll` が2回続くと、代わりに終了まで待つ `wait` を使うよう促す注記が付きます。終了の知らせがほかの誰かに
届くプロセス（別のセッションのプロセスや、引き継がれていない子エージェントのプロセス）を確認する場合も、ふつうの問い合わせのままです。
管理者が決めた設定や `${VAR}` の値も考慮されます。
どこでもふつうの問い合わせのままにしたい場合は、次のように設定します。

```yaml
terminal:
  process_wait_auto_notify: false
```

`process_manage`（`write`、`submit`、`close`）で裏で走るプロセスへ送るテキストは、
行がひとつ完成するたびに、行末が書き込まれる前に、`terminal` のコマンドと同じようにチェックされます。
普通の入力（`y`、`print('hello')`）は、これまでどおり書き込まれます。
このチェックが何を読み、何を読まないかは、
[裏で走るプロセスへ送るテキスト](/hermes/docs/user-guide/security/#process-stdin)を参照してください。

裏で走らせて終わったコマンドは、その終了状態と拾った出力を、いま使っているエージェントの中に持ち続けます。そのコマンドを始めた会話（または、それが圧縮されて続いたもの）に戻ったうえで、元の `session_id` を使い、出力は `process(action="log")` で、終了状態は `process(action="poll")` で読んでください。関係のない会話や、持ち主となるセッションが結びついていない要求からは、たとえプロセスの手がかりがぴたりと分かっていても、残された控えは読めません。`process(action="list")` は、いまの作業や会話について残っている結果も一緒に並べます。

Hermes は新しいほうから **64 件の終わった結果**を、**終わってから最大7日間**、そのエージェントの Hermes ホームの `logs/process-results/` の下に置いておきます。ひとつの控えに入るのは、これまでどおり巻き取られた **20万文字までの出力の末尾**です。ターミナルの秘密を伏せる決まりはつねに効きます。動いている最中の出力の伏せ字を切っているときでも、です。控えは、そのあと結果を読んだり書いたりしたときに期限切れになります。取り戻す仕組みは、コマンドを走らせ直したり、完了の知らせを流し直したりはしません。これは親が生きているあいだに終わった仕事を残すためのもので、打ち切りや異常終了のあとに、終わっていない子を生かし続けるものではありません。

## sudo への対応 {#sudo-support}

対話のできる親のセッションでは、対応している sudo のコマンドは伏せ字のパスワード入力を使います（そのセッションのあいだ覚えておかれます）。ここには、そのまま書いた絶対パスや引用符で囲んだ実行ファイルのパス、それに普通のオプションや代入を伴う `env` の前置き — たとえば `env -u UNUSED /usr/bin/sudo id` — も含まれます。パスワードの要らない sudo なら、入力を求められません。エージェントの動く機械の、そのエージェントの `.env` ファイルに `SUDO_PASSWORD` を設定しておくこともできます。この値は、そのコマンドを実行するターミナルの実行先へ送られます。そのため、別の機械のパスワードではなく、その実行先の sudo のパスワード（SSH なら離れたホストのもの、Docker ならコンテナのユーザーのもの）を設定してください。コンテナ、クラウドの砂場、離れた実行先で動くプログラムは、そこでパスワードを読み取れます。ですから、その環境の中でしか通用しないパスワードを使うか、そのイメージでパスワードの要らない sudo を用意してください。手元以外の実行先へ初めて sudo のパスワードを送るとき、Hermes は一度だけ警告を記録に残します。

実行先の sudo が askpass の補助プログラム（`sudo -A`）に対応していて、その一時ディレクトリで小さな補助スクリプトを実行できる場合、パスワードはその補助プログラムを通して sudo の呼び出しごとに渡されます。そのため、同じコマンド行にあるほかのコマンドが、標準入力からパスワードを読むことはありません。そうでない場合や、コマンドがすでに自分で `-S` や `-A` を付けている場合は、パスワードは標準入力を通して sudo へ渡されます。

Hermes が sudo へ渡したパスワードは、そのエージェントのその後のツールの結果、やり取りの記録、ログの中で、どこに現れても、その値と完全に一致する部分が伏せ字になります。伏せ字にするには、前後の空白を取り除いたあとで 4 文字以上が必要です。それより短い sudo のパスワードも使うことはできますが、伏せ字にはなりません。また、短いパスワードがありふれた単語（`true`、`sudo`）の場合は、ほかの文章に出てくるその単語まで伏せ字になります。ツールの JSON の結果に含まれるフィールド名も例外ではありません。

`bash -c 'sudo id'` のようなシェルへの受け渡し、`env -S` で分かれる文字列、動的に決まる実行ファイルのパス、見覚えのない `env` のオプションは、パスワードを差し込む書き換えの対象にはなりません。対話の入力が必要なときは、sudo を直接呼んでください。この扱いは、承認の決まりや、エージェントが渡してきた sudo のパスワードに対する守りを変えるものではありません。

委任された子エージェントは、パスワードの入力を開けません。同時に走る仕事には、順番の決まった人間向けのパスワードの通り道がないからです。代わりに親のセッションでそのコマンドを走らせるか、手元に `SUDO_PASSWORD` を用意してください。メッセージ系や、人が見ていないセッションには、パスワードを安全に返す通り道がありません。チャットにパスワードを送らないでください。

:::warning
メッセージ系のサービスでは、sudo が失敗したときの出力に、`~/.hermes/.env` へ `SUDO_PASSWORD` を足すよう促す助言が付きます。
:::
