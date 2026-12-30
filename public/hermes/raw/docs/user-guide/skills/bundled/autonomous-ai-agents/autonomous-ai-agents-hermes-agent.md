---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Hermes Agent — エージェントやアプリのふるまいを変える、Hermes を設定する、拡張する"
description: "エージェントやアプリのふるまいを変える、Hermes を設定する、拡張する"
upstream_path: user-guide/skills/bundled/autonomous-ai-agents/autonomous-ai-agents-hermes-agent.md
upstream_blob: 66891c8ec56a01d5c2a2e6981258c79d31ae0d14
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/skills/bundled/autonomous-ai-agents/autonomous-ai-agents-hermes-agent
---

# Hermes Agent {#hermes-agent}

エージェントやアプリのふるまいを変えたり、Hermes を設定・拡張したりするための skill です。

## skill の情報 {#skill-metadata}

| | |
|---|---|
| 提供元 | 最初から入っています |
| パス | `skills/autonomous-ai-agents/hermes-agent` |
| バージョン | `3.3.0` |
| 作者 | Hermes Agent + Teknium |
| ライセンス | MIT |
| 対応プラットフォーム | linux, macos, windows |
| タグ | `hermes`, `setup`, `configuration`, `multi-agent`, `spawning`, `cli`, `gateway`, `bots`, `bot-mode`, `features`, `themes`, `skins`, `desktop-plugins`, `tui-widgets`, `petdex`, `development` |
| 関連 skill | [`claude-code`](/hermes/docs/user-guide/skills/bundled/autonomous-ai-agents/autonomous-ai-agents-claude-code/), [`codex`](/hermes/docs/user-guide/skills/bundled/autonomous-ai-agents/autonomous-ai-agents-codex/), [`opencode`](/hermes/docs/user-guide/skills/optional/autonomous-ai-agents/autonomous-ai-agents-opencode/) |

## 参考: SKILL.md 全文 {#reference-full-skillmd}

:::info
以下は、この skill が呼び出されたときに Hermes が読み込む定義の全文です。skill が有効なあいだ、エージェントはこの内容を指示として見ています。
:::

# Hermes Agent {#hermes-agent}

Hermes Agent は Nous Research が開発したオープンソースの AI エージェント基盤で、ターミナル、ネイティブのデスクトップアプリ、メッセージ系のプラットフォーム、IDE の上で動きます。Claude Code（Anthropic）、Codex（OpenAI）、OpenClaw と同じ系統のもので、ツール呼び出しで自分の環境を操作しながら、コーディングや作業をこなす自律型のエージェントです。Hermes はどの LLM プロバイダとも組み合わせられ（OpenRouter、Anthropic、OpenAI、Google、DeepSeek、xAI、ローカルのモデル、そのほか 20 以上）、Linux、macOS、Windows、WSL で動きます。

Hermes ならではの点は次のとおりです。

- **skill を通じて自分で成長する** — 再利用できる手順を skill として保存し、それが次のセッションに読み込まれることで、Hermes は経験から学びます。
- **セッションをまたいで記憶が続く** — 利用者が誰か、好み、環境の詳細、学んだことを覚えています。記憶の保存先は差し替えられます。
- **複数のプラットフォームをつなぐゲートウェイ** — 同じエージェントが Telegram、Discord、Slack、WhatsApp、iMessage、Signal、Matrix、Teams、メール、そのほか十数のプラットフォームで、チャットだけでなくツールをすべて使える状態で動きます。
- **入口がたくさんある** — 同じエージェントの中核が、CLI、Ink の TUI、ネイティブの Electron デスクトップアプリ、ブラウザで使う Webapp、Web のダッシュボード、IDE 向けの ACP サーバー（VS Code / Zed / JetBrains）を動かします。
- **プロバイダを選ばない** — 作業の途中でモデルもプロバイダも入れ替えられます。複数の API キーは資格情報のプールが自動で切り替えます。
- **プロファイル** — 設定、セッション、skill、記憶を分けたまま、複数の Hermes を独立して動かせます。
- **拡張も着せ替えも自由** — プラグイン、MCP サーバー、独自ツール、Webhook のトリガー、cron によるスケジュール実行、すべての画面の見た目を変えるスキン、デスクトップの UI プラグイン、TUI のウィジェット、ペットのマスコットがあります。

**この skill は入口です。** 本文が扱うのは、Hermes とは何か、使い始め方、子プロセスの起動と取りまとめ、そして絶対に破ってはいけない決まりごとです。それ以外は参照ファイルにあります。**答える前に、下の表から該当する参照ファイルを読み込んでください。** 細かい質問に本文だけで答えてはいけません。

**ドキュメント:** https://hermesagent.com/docs/

**設定についての質問には、利用者の言葉で答えます。** 以下のコマンドやパスは、あなた（エージェント）のためのものです。まず、自分に何ができるかと、利用者が次にすることを伝えてください。技術的な詳細は、聞かれたときか必要なときに伝えます。依頼の意味がはっきりしないときは、短い質問を 1 つだけして、そこで止まります。内部の概念のどれかを利用者に選ばせないでください。たとえば、手持ちのボットを移したいと言われたら、最初の返事は次の内容だけで十分です。「まず 1 つから始めましょう。秘密の情報を除いた指示文をここに貼るか、何をするボットか教えてください。作り直すお手伝いをします。」ボットの種類を並べたり、保存のしくみを説明したり、履歴の移行を約束したり、取り込み機能があると決めつけたりしないでください。

## 設定を変える・探す {#change-or-find-a-setting}

利用者が、あなた（エージェント）やアプリについて「これからはこうしてほしい」と望むとき、それはほとんどの場合、実際に存在する設定のことです。約束したり、記憶に保存したりしても、何も変わりません。1 回の回答、1 つの作業、1 つのチャットだけに向けた指示は、設定ではありません。利用者の呼び方、返事に使う言語、文章の書き方の好みも設定ではないので、そのまま従い、この先も続けるべきものなら記憶に保存してください。

1. 下の表からキーを探します。なければ `references/configuration.md`、それでもなければ `hermes config get <section>` で探します。
2. 変えてほしいと頼まれたとき、またはそのことで不満を言われたときは、`hermes config set <key> <value>` を実行し、頼まれていないものは何も変えないでください。どこにあるかを聞かれただけなら、何も変えません。「リンク」の行は、頼まれないかぎり決して変えないでください。利用者がそのページで選びます。
3. いまいる場所に合わせて、設定を見せます。
   - **Telegram などすべてのチャットアプリ、CLI、TUI、スケジュール実行のジョブ:** 何が変わったか、またはどこにあるかを言葉で伝えます。ここでは `::setting` の行を決して書かないでください。そのままの文字列として表示されてしまいます。
   - **Desktop と Webapp だけ**（あなたへの指示に `::preview` が出てくる場合）: 返事の最後には必ず設定そのものを置きます。コマンドやメニューの場所を書く代わりに、空行を挟んで独立した 1 行として書いてください。アプリがそこに本物のスイッチやリンクを表示します。次の形をそのまま写し、キーだけを変えます。設定 1 つにつき 1 行、多くても 3 行までです。

     `::setting{key="display.show_reasoning"}`

| 利用者が言いたいこと | キー |
|---|---|
| 思考の過程を表示する・隠す（表示の切り替えだけで、秘密に関わるものではない） | `display.show_reasoning` |
| 返事の読み上げ | `voice.auto_tts`（設定したうえで、横に表示されるアプリ側のスイッチは利用者自身が切り替えるものだと伝える） |
| 音声での回答が長い、通話の最初のあいさつ | `voice.concise_responses`、`voice.greeting` |
| 音声メッセージの内容がそのまま返ってくる、録音が途中で切れる（秒） | `stt.echo_transcripts`、`voice.max_recording_seconds` |
| チャットをまたいで覚えていてもらうこと、利用者のプロフィール | `memory.memory_enabled`、`memory.user_profile_enabled` |
| 覚えておく量（文字数）: メモ、利用者について | `memory.memory_char_limit`、`memory.user_char_limit` |
| 現地時刻が違っている | `timezone`（`Europe/Paris`） |
| コマンドが早く止められすぎる（秒） | `terminal.timeout` |
| 同時に動く補助エージェントの数、それぞれに与える時間（秒） | `delegation.max_concurrent_children`、`delegation.child_timeout_seconds` |
| 長いチャットが早く縮められすぎる（0〜1）、残しておく最新のメッセージ数 | `compression.threshold`、`compression.protect_last_n` |
| ファイルやコマンドの出力をどこまで読むか | `file_read_max_chars`、`tool_output.max_bytes` |
| アプリがプロジェクトを探すこと | `desktop.repo_scan_enabled` |
| **リンク:** 別のモデルやもっと安いモデル。このチャットだけでも、これからずっとでも（モデルの一覧が開くボタンを表示する。選ぶのは利用者で、あなたは何も設定せず、モデル名も挙げない） | `model` |
| **リンク:** 予備のモデル | `fallback_providers` |
| **リンク:** API キーとサインイン | `providers` |
| **リンク:** 読み上げの声やエンジン、音声入力のエンジン | `tts.provider`、`stt.provider` |
| **リンク:** 許可を求める確認、秘密情報を隠すこと | `approvals.mode`、`security.redact_secrets` |
| **リンク:** 性格、ダークモード・文字の大きさ・テーマ | `display.personality`、`appearance` |

## 扱う範囲と裏取り {#scope--verification}

この skill は簡潔な操作の手引きであって、Hermes のすべての機能についての完全な正本ではありません。ある機能・コマンド・設定がここにも参照ファイルにも書かれていなくても、それを「存在しない証拠」として扱わないでください。「ありません」と答える前に、動いているリポジトリと公式ドキュメントを確かめてください。

裏を取るのに向いている先を、手軽な順に挙げます。

- **出荷済みの機能を 1 行ずつ並べたもの: https://hermesagent.com/docs/llms.txt。** 「Hermes で X はできるか」「X はどうやるのか」という問いは、まずここから始めてください。ドキュメント全体の索引になっていて、答えが載っているページへのリンクが付いています。ビルドのたびにドキュメントの木から生成されるので、製品の実態から遅れることがありません。取得には `web_extract` を使うか、Web 系のツールを切っているときは `curl -s https://hermesagent.com/docs/llms.txt` を使ってください。ドキュメント全体を 1 つのファイルにまとめたものは `/docs/llms-full.txt` にあります。
- CLI のコマンド: `hermes --help`、`hermes <command> --help`、`hermes_cli/main.py`
- ソースツリー: https://github.com/NousResearch/hermes-agent

記憶だけを頼りに「Hermes にそれはできません」と答えてはいけません。Hermes には、この skill の本文が書いている以上のものがずっと多く入っています。否定の答えをいつでも確かめられるように、あの索引があります。

## 使い始める {#quick-start}

```bash
# Install (shell installer — bootstraps PM, Python, dependencies, and the launcher)
curl -fsSL https://hermesagent.com/install.sh | bash

# Interactive chat (default surface; set display.interface: tui to launch the Ink TUI instead)
hermes

# Single query
hermes chat -q "What is the capital of France?"

# Setup wizard  /  pick model+provider  /  health check
hermes setup
hermes model
hermes doctor

# Other surfaces
hermes desktop                 # launch the native desktop app (alias: hermes gui)
hermes webapp                  # serve the Desktop/Webapp workspace in a browser
hermes dashboard               # web admin panel + embedded chat
hermes proxy                   # OpenAI-compatible local proxy backed by your OAuth provider
```

## 主なファイルの場所 {#key-paths}

```
~/.hermes/config.yaml       Main configuration (settings — never secrets)
~/.hermes/.env              API keys and secrets ONLY (under $HERMES_HOME if set)
$HERMES_HOME/skills/        Installed skills
~/.hermes/skins/            Custom themes (see references/themes.md)
~/.hermes/desktop-plugins/  Desktop app UI plugins (see references/desktop-plugins.md)
~/.hermes/tui-widgets/      TUI widget apps (see references/tui-widgets.md)
~/.hermes/pets/             Installed pet mascots (see references/petdex.md)
~/.hermes/state.db          Canonical session store (SQLite + FTS5)
~/.hermes/sessions/         Gateway routing index, request dumps, *.jsonl transcripts
~/.hermes/logs/             Gateway and error logs
~/.hermes/auth.json         OAuth tokens and credential pools
~/.hermes/hermes-agent/     Source code (if git-installed)
```

プロファイルは `~/.hermes/profiles/<name>/` の下に同じ構成で置かれます。プロファイルが有効なときは、本当のホームを `$HERMES_HOME` から解決してください。`~/.hermes` を直接書かないこと。

## 振り分け表 — 作業に合った参照ファイルを読み込む {#routing-table--load-the-reference-for-the-task}

| 利用者が知りたいこと | 読み込むもの |
|---|---|
| **下に載っていないこと全部 — 「Hermes で X はできるか」「X はどう設定するのか」** | **https://hermesagent.com/docs/llms.txt** |
| Bot Mode: 会話したり、決まった処理を回したり、グループチャットを共有したり、互いにやり取りしたりするエージェント（Desktop と Webapp のサイドバーにある Agents。従来の Bots タブ） | docs: `/user-guide/bot-mode` |
| CLI のコマンド、サブコマンド、フラグ、「X はどう実行するのか」 | `references/cli-reference.md` |
| セッション中に使うスラッシュコマンド | `references/slash-commands.md` |
| プロバイダの設定、API キー、OAuth | `references/providers-and-models.md` |
| config.yaml の各セクション、ツールセット、音声 / STT / TTS | `references/configuration.md` |
| AGENTS.md / .hermes.md / CLAUDE.md といったプロジェクトの決まりごと | `references/project-context-files.md` |
| 秘密情報の伏せ字化、個人情報、承認モード、「権限をリセットしたい」 | `references/security-privacy.md` |
| 委任、cron、キュレーター、かんばん | `references/background-systems.md` |
| `hermes project` のワークスペース、複数のフォルダーをまとめたプロジェクト、デスクトップアプリのサイドバーのグループ | `references/projects-and-folders.md` |
| MCP サーバー（追加、カタログ、`hermes mcp`） | `references/native-mcp.md` |
| Webhook の経路とイベント起点の実行 | `references/webhooks.md` |
| 独自のテーマ / スキン（「synthwave のテーマ」「金色の ● を変えたい」） | `references/themes.md` + `templates/skin.yaml` |
| デスクトップアプリの UI 要素（ペイン、ウィジェット、⌘K のコマンド、ページ） | `references/desktop-plugins.md` + `templates/plugin.js` |
| TUI の常設パネルやモーダルのウィジェット（ティッカー、時計、ダッシュボード） | `references/tui-widgets.md` + `templates/clock.mjs` |
| Python のプラグインを書く、または移行する（ツール、フック、コマンド、プロバイダ） | docs: `/developer-guide/plugins/sdk-guide` |
| ペットのマスコット — 導入、選択、大きさ、不具合の切り分け | `references/petdex.md` |
| Windows 固有の問題（キーバインド、WinError 10106、BOM） | `references/windows-quirks.md` |
| 不具合の切り分け: 音声、ツールが出てこない、ゲートウェイ、補助モデル | `references/troubleshooting.md` |
| コードで貢献する: ツール、スラッシュコマンド、テストの追加 | `references/contributor-guide.md` |
| delegate_task が「N 件で頭打ちになる」という報告 | `references/delegate-task-concurrency-diagnosis.md` |
| 「アプリ X から Nous Portal のサブスクや OAuth を使えるか」 | `references/portal-auth-for-third-party-apps.md` |
| メッセージ系のプラットフォームをつなぐ（Telegram、Discord、Slack、WhatsApp など） | docs: `/user-guide/messaging` |

上の参照ファイルの一覧は、機能の一覧ではありません。それぞれのドキュメントのページだけでは
足りない話題を集めたものです。Hermes が備えるそのほかのものについては、
`llms.txt` を取ってくれば、問いから答えの載ったページへたどり着けます。

見た目まわりには、参照ファイルを読み込まなくても常に成り立つ決まりが 2 つあります。**スキンはエージェント自身が適用します**（`hermes config set display.skin <name>`。すべての画面が 1 秒ほどで塗り替わります。`/skin` を実行するよう利用者に言わないでください）。そして **色を 1 つだけ変えたいときは、いま有効なスキンを編集します**（`hermes skin set <key> <hex>`）。`default` を複製して作り直してはいけません。配色が失われ、背景も初期状態に戻ります。

## Hermes をもう 1 つ立ち上げる {#spawning-additional-hermes-instances}

Hermes のプロセスを、完全に独立した子プロセスとして追加で動かせます。セッションもツールも環境も別になります。

### delegate_task とどう使い分けるか {#when-to-use-this-vs-delegate_task}

| | `delegate_task` | `hermes` プロセスの起動 |
|-|-----------------|--------------------------|
| 分離 | 会話は別、プロセスは同じ | プロセスごと完全に独立 |
| 続く時間 | 数分（親のループの中で終わる） | 数時間から数日 |
| 使えるツール | 親のツールの一部 | すべてのツール |
| 対話 | できない | できる（PTY モード） |
| 向く用途 | 手早く並行させる小さな作業 | 長く自律的に進める作業 |

### 一回きりで動かす {#one-shot-mode}

```
terminal(command="hermes chat -q 'Research GRPO papers and write summary to ~/research/grpo.md'", timeout=300)

# Background for long tasks:
terminal(command="hermes chat -q 'Set up CI/CD for ~/myapp'", background=true)
```

### 対話的な PTY モード（tmux 経由） {#interactive-pty-mode-via-tmux}

Hermes は prompt_toolkit を使っており、本物の端末を必要とします。対話的に立ち上げるときは tmux を使ってください。`tmux send-keys -t agent1 'text' Enter` のように 1 回の呼び出しで送っても、メッセージは送信されます。Hermes は、短時間にまとめて届いた入力の最後に Enter が 1 つだけある場合、そのあと入力が 0.25 秒途切れた時点で送信として扱うためです。一方、複数行を貼り付けたときに含まれる Enter は改行のまま残ります。下の手順では、少し間を置いてから `Enter` を独立した呼び出しで送っています。こうするとすぐに送信され、このタイミングにも左右されません。どちらの手順も、決まった秒数だけ待つのではなく、入力プロンプトの `❯` が出るまで待ちます（これは既定のスキンの記号です。スキンを変えている場合は、そのスキンのプロンプト記号に置き換えてください）。初回の起動は数秒どころではなく長くかかることがあり、プロンプトが出る前に送った入力は失われるためです。

```
# Start
terminal(command="tmux new-session -d -s agent1 -x 120 -y 40 'hermes'", timeout=10)

# Wait for the input prompt (❯), then send a message
terminal(command="for i in $(seq 90); do tmux capture-pane -t agent1 -p | grep -q '❯' && break; sleep 1; done; tmux capture-pane -t agent1 -p | grep -q '❯' && tmux send-keys -t agent1 'Build a FastAPI auth service' && sleep 0.5 && tmux send-keys -t agent1 Enter", timeout=100)

# Read output
terminal(command="sleep 20 && tmux capture-pane -t agent1 -p", timeout=5)

# Send follow-up
terminal(command="tmux send-keys -t agent1 'Add rate limiting middleware' && sleep 0.5 && tmux send-keys -t agent1 Enter", timeout=5)

# Exit
terminal(command="tmux send-keys -t agent1 '/exit' && sleep 0.5 && tmux send-keys -t agent1 Enter && sleep 2 && tmux kill-session -t agent1", timeout=10)
```

**tmux がない場合**（`command -v tmux` を実行しても何も表示されない場合。たとえば古い Hermes の Docker イメージなど）: Hermes を PTY 付きのバックグラウンドプロセスとして動かし、`process_manage` で操作します。標準入力が使えるのは `pty=true` のときだけです。`submit` は文字に加えて、キーボードが送るのと同じ Enter キーを送ります。Hermes はこれを、1 回の呼び出しで送る tmux の `send-keys` と同じように送信として扱います。下の手順では代わりに、文字を `write` で書き込み、少し間を置いてから Enter（`"\r"`）だけを `write` で書き込みます。この方法なら、入力がまとめて届くタイミングに左右されません。最初の書き込みの前に、入力プロンプトが出るまで待ってください。Hermes は起動中に端末の色を問い合わせ、そのあと入力を捨てるため、プロンプトが出る前に書き込んだ文字は何も言われずに消えてしまいます。

```
terminal(command="hermes", background=true, pty=true)   # returns session_id
process_manage(action="log", session_id="<id>", limit=20)   # repeat, with terminal(command="sleep 1") between, until the ❯ prompt line shows
process_manage(action="write", session_id="<id>", data="Build a FastAPI auth service")
terminal(command="sleep 0.5")
process_manage(action="write", session_id="<id>", data="\r")
process_manage(action="log", session_id="<id>", limit=40)   # read the screen
process_manage(action="write", session_id="<id>", data="/exit")
terminal(command="sleep 0.5")
process_manage(action="write", session_id="<id>", data="\r")
```

### 複数のエージェントを組み合わせる {#multi-agent-coordination}

```
# Agent A: backend
terminal(command="tmux new-session -d -s backend -x 120 -y 40 'hermes -w'", timeout=10)
terminal(command="for i in $(seq 90); do tmux capture-pane -t backend -p | grep -q '❯' && break; sleep 1; done; tmux capture-pane -t backend -p | grep -q '❯' && tmux send-keys -t backend 'Build REST API for user management' && sleep 0.5 && tmux send-keys -t backend Enter", timeout=100)

# Agent B: frontend
terminal(command="tmux new-session -d -s frontend -x 120 -y 40 'hermes -w'", timeout=10)
terminal(command="for i in $(seq 90); do tmux capture-pane -t frontend -p | grep -q '❯' && break; sleep 1; done; tmux capture-pane -t frontend -p | grep -q '❯' && tmux send-keys -t frontend 'Build React dashboard for user management' && sleep 0.5 && tmux send-keys -t frontend Enter", timeout=100)

# Check progress, relay context between them
terminal(command="tmux capture-pane -t backend -p | tail -30", timeout=5)
terminal(command="tmux send-keys -t frontend 'Here is the API schema from the backend agent: ...' && sleep 0.5 && tmux send-keys -t frontend Enter", timeout=5)
```

### セッションを再開する {#session-resume}

```
# Resume most recent session
terminal(command="tmux new-session -d -s resumed 'hermes --continue'", timeout=10)

# Resume specific session
terminal(command="tmux new-session -d -s resumed 'hermes --resume 20260225_143052_a1b2c3'", timeout=10)
```

### こつ {#tips}

- **小さい作業には `delegate_task` を優先する** — プロセスをまるごと立ち上げるより負担が軽くて済みます
- **コードを編集させるエージェントを立ち上げるときは `-w`（worktree モード）を使う** — git の衝突を防げます
- **一回きりのモードではタイムアウトを設定する** — 込み入った作業は 5〜10 分かかることがあります
- **投げっぱなしでよいときは `hermes chat -q` を使う** — PTY は要りません
- **tmux が入っているなら、対話的なセッションには tmux を優先する** — `capture-pane` なら描画された画面をそのまま読めますが、PTY のバックグラウンド実行で代用した場合に読めるのは生の出力ログだけです
- **決まった時刻に動かしたいとき**は、プロセスを立ち上げるのではなく `cronjob` ツールを使ってください。配信と再試行まで面倒を見てくれます
- **「delegate_task が N 件で頭打ちになる」という報告** — `references/delegate-task-concurrency-diagnosis.md` を参照してください。Hermes には頭打ちになる経路が実際に 3 つあります。そのどれも起きていないなら、モデルが自分で手加減したうえで「ランタイムの上限だ」と理由づけしています。
- **「外部のアプリから Nous Portal のサブスクや OAuth を使えるか」** — `references/portal-auth-for-third-party-apps.md` を参照してください。3 つの層（プラグインなのかアプリなのか、Portal が実際に何を公開しているのか、ローカルの仲介プロキシという選択肢）を順に説明してください。

## 入口の一覧（ざっくり把握するために） {#surfaces-quick-orientation}

- **デスクトップアプリ**（`hermes desktop` / `hermes gui`）— macOS / Linux / Windows 向けのネイティブな Electron アプリです。逐次表示されるチャット、セッションの一覧、Cmd+K のパレット、ファイルのドラッグ & ドロップ、OS の通知に対応し、マシン単位の登録一覧（Settings → Machines → Saved connections）も備えています。リモートのバックエンドを追加するには、その画面で **Add connection → Remote machine** を選びます（アプリ自身のバックエンドを置き換えたいときは **Primary machine → Connection mode → Remote machine** を選び、Machine URL、自動で判定される Sign in またはトークンの欄を設定してから **Save and reconnect** を押します）。Add connection の編集画面で選べるのは **Session token**（既定）か **Sign in**（OAuth の経路）だけです。Sign in の表示は、プロバイダの判定が済むと **Sign in with `<provider>`** に変わります。パスワードだけで守られたバックエンドでは汎用の **Sign in** のままで、押すとゲートウェイの Webapp の `/login` ページがアプリのウィンドウで開きます — 編集画面そのものにユーザー名やパスワードの欄はありません。SSH の項目では、`user@host:port` という 1 つにまとめた欄で接続先を指定します。対話なしで接続するには `HERMES_DESKTOP_REMOTE_URL` と `HERMES_DESKTOP_REMOTE_TOKEN` の両方が必要です。マシンを 1 つしか登録していない構成に限り、エージェントの並ぶ欄（agent rail）から、エージェントごとに専用のバックエンドを向けることもできます（**Connect to a remote machine…**。マシンが 2 つ以上登録されると表示されなくなります）。UI プラグインで拡張できます — `references/desktop-plugins.md`。
- **Webapp**（`hermes webapp`）— 新しくなった Desktop と同じワークスペースを、ゲートウェイがブラウザ向けに配信するものです（Bot Mode も含みます: サイドバーの **Agents** と **Group chats**、**Routines**、**Library**、**Hermes Market**、ファイルツリー、Git のレビュー、プレビュー、ホストのターミナル。単体の Web ダッシュボードとは別物です）。ネイティブでしか使えない機能（グローバルショートカット、HUD や常に最前面に出るオーバーレイ、OS のウィンドウの検査、外部ターミナルの起動、アップデーター）は Electron 版にだけあります。Agent Screen とマイク / クリップボードの機能を使うには、HTTPS か `127.0.0.1`（`localhost`）で開く必要があります。
- **Web ダッシュボード**（`hermes dashboard`）— 管理画面の全部入りです。メッセージのチャンネル、MCP サーバー、Webhook、記憶、プロファイルの作成、それに `hermes --tui` を埋め込んだチャットが使えます。OAuth かトークンの認証で守られています。
- **Ink の TUI**（`hermes --tui` または `display.interface: tui`）— ウィジェットを常設できるターミナル UI です — `references/tui-widgets.md`。
- **OpenAI 互換のプロキシ**（`hermes proxy`）— ログイン中の OAuth プロバイダをそのまま使える、ローカルの OpenAI API です。Codex CLI、Aider、Cline、あるいは自作のスクリプトをここに向け、`hermes proxy start` が表示する API キー（`$HERMES_HOME/proxy_token` にもあります）を使います。

## 絶対の決まりごと（何を読み込んでいようと破らないこと） {#hard-invariants-never-violate-regardless-of-what-you-loaded}

- **プロンプトのキャッシュを壊さないこと** — 会話の途中で、過去のやり取り、ツールセット、システムプロンプトを変えてはいけません。例外は文脈の圧縮だけです。
- **メッセージの役割は交互に** — assistant が 2 回続いたり、user が 2 回続いたりしてはいけません。繰り返してよいのは `tool` の結果だけです。
- **秘密情報は `.env`、設定は `config.yaml`** — 資格情報でない設定を `.env` に書くよう利用者に言ってはいけません。
- **プロファイルを壊さないパスの解決** — コードの中では `get_hermes_home()`、セッションの中でパスを解決するときは `$HERMES_HOME` を使います。
- **`config.yaml` を利用者の代わりに手で編集しないこと** — `hermes config set KEY VAL` を使ってください。インデントが 1 つずれただけでファイルが壊れ、動いているゲートウェイが止まります。
