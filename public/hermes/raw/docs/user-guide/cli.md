---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "CLI 画面"
description: "Hermes Agent のターミナル画面を使いこなす — コマンド、キー操作、人格設定など"
upstream_path: user-guide/cli.mdx
upstream_blob: ed36b75da7aee0c2157e24624186dcb9791b3c86
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/cli
---

# CLI 画面 {#cli-interface}

Hermes Agent の CLI は、Web の画面ではなく、ターミナル上で完結する本格的な操作画面（TUI）です。複数行の編集、スラッシュコマンドの入力補完、会話履歴、実行中の割り込みと軌道修正、ツール出力のストリーミング表示を備えています。ターミナルで一日を過ごす人のために作られています。

:::tip 最初のセットアップ
`hermes setup --portal` というコマンドひとつで、`hermes chat` を始められる状態になります。[Nous Portal](/hermes/docs/integrations/nous-portal/) を参照してください。
:::

:::tip
Hermes には、モーダル表示・マウス選択・入力を待たせない設計を備えた新しい TUI も付いています。`hermes --tui` で起動できます。[TUI](/hermes/docs/user-guide/tui/) のガイドを参照してください。
:::

## CLI を起動する {#running-the-cli}

```bash
# Start an interactive session (default)
hermes

# Single query mode (non-interactive)
hermes chat -q "Hello"

# Single query from a file or stdin — nothing is shell-interpreted, so
# arbitrary text (quotes, $(...), backticks) arrives verbatim
hermes chat --query-file prompt.txt
hermes chat --query-file - < prompt.txt

# With a specific model
hermes chat --model "anthropic/claude-sonnet-4"

# With a specific provider
hermes chat --provider nous        # Use Nous Portal
hermes chat --provider openrouter  # Force OpenRouter

# With specific toolsets
hermes chat --toolsets "web,terminal,skills"

# Start with one or more skills preloaded (rendered once into the session's prompt)
hermes chat -s codebase-inspection,github

# Resume previous sessions
hermes --resume <session_id>  # Resume a specific session by ID (-r)
hermes --resume "my thread"   # Resume by title (latest "#N" continuation in the lineage)
hermes -c "my thread" --create-if-missing  # Resume that titled session, creating it if absent
hermes --continue             # Resume the most recent session (bare -c)
hermes --resume latest        # Same as bare -c
hermes --resume latest --in ./dir  # Resume ./dir's latest session, staying in ./dir

# Verbose mode (debug output)
hermes chat --verbose

# Isolated git worktree (for running multiple agents in parallel)
hermes -w                         # Interactive mode in worktree
hermes -w -z "Fix issue #123"     # Single query in worktree
```

### 作業ツリーの後片付け {#worktree-cleanup}

`hermes -w` のセッションは、`<repo>/.worktrees/` の下に使い捨ての作業ツリーを作ります。
`hermes --tui -w` では、ターミナルを閉じるとゲートウェイが持つセッションから切り離されます。
きれいな作業ツリーは、まだ何かが必要としていない限り、終了時にブランチごと削除されます。
次の場合は残ります。コミットしていない変更や push していないコミットがあるとき、
ゲートウェイがまだそこでターンを待ち行列に入れているか実行しているとき、
そこにあるセッションで `/loop`（または保存済みのハートビート）か `/goal` が動いているとき、
有効な cron ジョブがそこで実行されるか、そうしたセッションに結び付いているとき、
別の閲覧側（たとえばデスクトップのウィンドウ）がまだそのセッションを開いているときです。
セッションを再開すると、その作業ディレクトリを使います。終了時に作業ツリーが削除されていた場合、
`hermes --tui --resume <id>`、`hermes --tui -c`、従来の `hermes --resume`/`-c` は、
接続する前に同じパスへ作業ツリーを作り直します（そのブランチが残っていればそのブランチで、
なければリポジトリの現在の `HEAD` から同じ名前の新しいブランチを作って）。
作り直されるのは、`hermes --tui -w` 自身が作った作業ツリーだけです。
終了時の確認ではセッションの記録を読んでからツリーを削除します。その2つの間のわずかな瞬間に
閲覧側が接続して送信した場合は検知されないため、そのターンでは作業ディレクトリが消えていることがあります。
`hermes -w` の起動時と、cron のタイマーから6時間ごとに、掃除処理が自動で走ります。
使われていない、きれいで取り込み済みのツリーは削除され、使われていないツリーのうち
コミットしていない変更や push していないコミットを持つものは**退避してから削除**されます
（`hermes worktree restore <name>` で元に戻せます。
[古い作業ツリーの掃除](/hermes/docs/user-guide/git-worktrees/#stale-worktree-sweep-and-restore)を参照してください）。
次のコマンドで、自分の意思で回収したり中身を確かめたりできます。

```bash
hermes worktree list              # audit: age, size, verdict, reason per tree + archives
hermes worktree list --json       # machine-readable audit (trees, external trees, branches, archives)
hermes worktree prune             # run the sweep now + delete merged branches
hermes worktree prune --dry-run   # print every archive/remove/skip decision and why; changes nothing
hermes worktree restore <name>    # recreate an archived tree (add --path DIR to put it elsewhere)
hermes worktree prune --older-than 7   # only reap trees idle for 7+ days
hermes worktree prune --trees-only     # leave local branches alone
hermes worktree prune --branches-only  # leave worktrees alone
```

`.worktrees/` の**外**に登録された作業ツリー（手で作ったものや、別のツールが作ったもの）は、
`list` の出力に読み取り専用として表示されるだけで、消されることはありません。唯一の例外は
管理情報です。ディレクトリがもう存在しない登録は `git worktree prune` で取り除かれます
（ファイルには一切触りません）。`--older-than DAYS` は回収の対象を絞り込む方向にしか働きません。
その実行で古い作業ツリーの掃除が退避・削除する対象も同じで、使われていない期間が DAYS に
満たないツリーには決して触りません。

セッションの中では `/worktree prune [--dry-run]` が同じことをします（そのセッション自身が
動いているツリーには決して触りません）。

安全のための保証（どのモードでも、どれだけ古くても変わりません）:

- コミットしていない変更と**まだ push していない固有のコミット**は、元に戻せる退避
  （`refs/hermes/archive/<tree>`）を作らずに消されることはありません。
  `worktrees.archive_dirty: false` にすれば、一切消されません。上流で rebase や squash で
  取り込まれたコミットは `git cherry` のパッチ等価判定で検出され、取り込み済みとして
  扱われます。これがあるおかげで、いちばん多い「PR は取り込み済みなのにツリーが永久に
  残る」という無駄をようやく回収できます。
- **リモートを持たないリポジトリ**では、ローカルの本流（`main`/`master`、どちらも無ければ
  メインの作業ツリーでチェックアウトしているブランチ）を基準に判定します。その本流から
  たどれるコミット、またはパッチとして等価なコミットだけを持つツリーとブランチが回収されます。
  比べる本流が無い場合は、ツリーもブランチもすべて残します。
- **push 済みで PR が開いているレーンは、何も失わずにディスクだけ空けます**。きれいな
  ツリーのブランチ先端が `origin` の持つものと完全に一致していれば（掃除1回につき
  `git ls-remote` を1回だけ実行して確認します）、その作業コピーは重複です。ツリーは
  削除されますが**ブランチの参照は残る**ので、そのレーンは
  `git worktree add .worktrees/<name> <branch>` ひとつで元に戻せます。リモートに
  つながらない場合、ツリーはそのまま残されます。
- **使用中**のツリーには触りません。動作中の hermes セッションのロックがあるもの、または
  作業ディレクトリ（Linux では開いているファイルも）がツリーの中にある、動作中のプロセスが
  あるものが該当します。各ツリーは、退避や削除の直前と、退避を作り終えた直後にもう一度
  確認され、その間に変化したツリーは残されます。
- **追跡外のファイルだけの一時作業**（PR 本文の下書き、メモなど）は、ツリーを削除する前に
  `~/.hermes/archive/worktree-prune/` へ退避されます。捨てられることはありません。
- **作り直せないものを退避せずに消すことはありません**。ツリーの中に、埋め込まれた
  リポジトリ（gitignore されたものも含む）、作業ツリーごとの参照（`refs/worktree/*`、
  `refs/bisect/*`）からしかたどれないコミット、退避のサイズ上限を超える追跡外のファイルの
  いずれかがあれば、そのツリーは残されます。無視対象のファイル（`.env` のコピー、キャッシュ、
  ビルドの出力）は退避されず、ツリーと一緒に削除されます。ただし、無視対象のフォルダの中に
  入れ子の git リポジトリがあれば、ツリーは残されます。詳しくは
  [無視対象のファイル](/hermes/docs/user-guide/git-worktrees/#stale-worktree-sweep-and-restore)を参照してください。
- ブランチの削除は名前ではなく中身で判断します。コミットがすべて上流にあるローカル
  ブランチは削除しても安全です。固有の作業を持つブランチ、チェックアウト中のブランチ、
  `main`/`master`/`develop` は常に残ります。
  起動時の掃除で見つかる、作業ツリーを持たない `hermes/hermes-*` / `pr-*` ブランチも同じ
  規則に従います。さらに、重複しているだけのブランチでも、持ち主の都合を待ってから消します。
  作成したセッションがアーカイブされた時点で削除し（確認はそのセッション自身のプロファイルで
  行います）、セッションが動作中か照会できない間は残します。セッションが記録されていない
  場合は、24時間使われないまま置かれるまで残します。

同じ掃除処理は cron のスケジューラからも走ります（バックグラウンドで、エージェントごとに
最短でも6時間に1回まで）。対象は、そのエージェントが作業ツリーを作ったことのあるすべての
リポジトリです。おかげで、誰も何日も `hermes -w` を起動しないゲートウェイ専用のマシンでも、
CLI セッションの合間に一時ツリーが溜まらなくなりました。

`.worktrees/` が10ツリーまたは5GBを超えると、起動時にこれらのコマンドを案内する
1行のお知らせが出ます。

### プラグインの管理 {#plugin-management}

`hermes plugins` のコマンド群は、Hermes 標準のプラグインと、持ち運びできる Agent
Plugins v1 のパッケージを、どちらも同じ「明示的に有効化する」流れで管理します。

```bash
hermes plugins install owner/repository --no-enable
hermes plugins list
hermes plugins enable <plugin-name>
hermes plugins disable <plugin-name>
hermes plugins update <plugin-name>
hermes plugins remove <plugin-name>
```

持ち運びできるパッケージは、明示的に有効化するまで無効のままです。Hermes が現在
読み込むのは、持ち運びできる Agent Skills と stdio 方式の MCP エントリです。
対応している範囲と信頼の境界については
[プラグイン開発ガイド](/hermes/docs/developer-guide/plugins/#portable-agent-plugins-v1-packages)
を参照してください。

## 画面の構成 {#interface-layout}

:::info 従来の CLI はゲートウェイのクライアントです
`hermes chat`（と、`display.interface` が `cli` のときの引数なしの `hermes` の入力画面）は、もうターミナルのプロセスの中でエージェントを動かしません。エージェントのゲートウェイを見つけるか起動し（`hermes gateway ensure`）、そこでセッションを作成または再開して、ゲートウェイのローカル WebSocket 経由で接続します。デスクトップのウィンドウ、TUI、Telegram のトピックが同時に開けるのと同じセッションです。ターミナルを閉じると接続が切り離されるだけで（`Detached; accepted work continues at the gateway.`）、ターンは取り消されません。ターミナルが失われた場合（タブを閉じた、SSH や VS Code のリモート接続が切れた、SIGHUP/SIGTERM を受けた）は、接続が切れただけとして扱われます。セッションのバックグラウンドのサブエージェントは動き続け、その結果もセッションに届きます。`/exit`、`/quit`、`/new`、Ctrl+D はチャットを閉じ、サブエージェントも止めます。作業ディレクトリ、`--model`、`--provider`、`--reasoning`、`--toolsets`、`--max-turns`、`--skills`、`--checkpoints`、`--yolo`、`--accept-hooks`、`--pass-session-id`、`--ignore-rules`、`--base-url`/`--api-key`、`--safe-mode`/`--ignore-user-config` は、セッションの作成時に固定されます。`--resume` で同じ値をもう一度指定することはできますが、変えることはできません。`--resume <id-or-title>` と `-c <title>` はセッションを名指しします。ゲートウェイは、読めるセッションの中からタイトルを解決し（まず ID の完全一致、次に最新の `"<title> #N"` の続き、そこから現在の最新の位置までたどります）、見つからなければ `No session found matching '…'` を表示します（終了コード 1）。引数なしの `-c` と `--resume latest` は、この作業場所でいちばん新しい CLI セッションをゲートウェイ経由で再開します。`-c <title> --create-if-missing` は、そのタイトルのセッションがなければ作成し、あれば再開します。そのため、プログラムから呼び出す側（Agents 画面の `Bot Chat` のターン）は、毎回決まった会話の流れを得られます。プロセス内のエージェントでしか意味のないオプション（`--image`、`--worktree`/`-w`、`--no-restore-cwd`、`--run-budget`、`--verbose`/`-v`、`--compact`、`-c <name>` なしの `--create-if-missing`）は、最初の時点で拒否されます（`Unsupported gateway CLI options: …`、終了コード 2）。拒否のメッセージには、フラグごとに、その機能がいまどこにあるか（TUI のフラグ、`config.yaml` のキー、`hermes` のサブコマンド）が示され、ローカルのエージェントに切り替わることはありません。`--safe-mode` / `--ignore-user-config` で起動するとエージェントの既定モデルを読まないので、モデルを指定する必要があります。拒否のメッセージには `hermes chat --safe-mode --provider openrouter --model anthropic/claude-sonnet-4 -q "hello"` のような完全な例が表示されます。このモードで使えるスラッシュコマンドは `/stop`、`/approve <id> <choice>`、`/answer <id> <text>`、`/discard <admission_id>`、`/branch [title]`、`/model <model> [--provider name]`、`/compress [here [N] | <focus>] [--preview]`、`/yolo [on|off]`、`/help`、`/quit` です。ほかのスラッシュコマンドでは `Unsupported gateway CLI command; use /help.` と表示されます。すべてのスラッシュコマンドを使うには TUI（`hermes --tui`）を使ってください。
:::

終わりのある CLI のクエリが待ち行列に入っている間に、実行中のターンが所有者を失うと、CLI は
終了コード `3` で終了します。受け付けられた入力は待ち行列に残ります。表示されたセッションを
対話形式で再開し、状態の分からないターンを確かめ、`/discard <admission_id>` で確認済みにしてから
続けてください。待ち行列にある入力を送り直さないでください。

単発の実行（端末なしの `hermes chat -q`、`-Q`、`hermes -z`）でゲートウェイも自分で起動する必要がある場合は、
ダッシュボードと同じく、セッションだけを扱うゲートウェイを起動します。質問は実行しますが、エージェントの
メッセージングプラットフォームには接続せず、予約したジョブも動かしません。使われなくなると自動で終了します。
すでに動いているゲートウェイはそのまま使い、サービスとしてインストール済みのゲートウェイは通常の完全なゲートウェイとして起動します。
あとから完全なゲートウェイ（サービス、`hermes gateway run`、Hermes Desktop、`hermes webapp`）を起動すると、
セッションだけを扱うゲートウェイと入れ替わります。

![バナー、会話領域、固定された入力欄からなる Hermes CLI の画面構成を図案化したプレビュー。](https://hermes-agent.nousresearch.com/docs/img/docs/cli-layout.svg)
*Hermes CLI のバナー、会話の流れ、固定された入力欄を、崩れやすい文字絵ではなく、安定した図としてドキュメント用に描いたものです。*

### 表示レイアウト {#layout-styles}

`display.cli_layout` で、従来の CLI の描き方を選べます。既定の `modern` では、スクロールバックに残るものをすべて、1つの記号で始まる素の行として出力し、ターミナルの幅に左右されません。そのため、ウィンドウの大きさを変えても、それまでの出力が崩れません。

```
❯ add a multiply function and run the tests
∴ Thought for 3s · Planning the change
📖 Read calc.py
🔧 Patch  0.2s
│ calc.py
│ @@ -1,2 +1,6 @@
│ +def multiply(a, b):
│ +    return a * b
✗ $ pytest -q  0.4s [exit 1]
☤ Hermes
Added multiply; pytest isn't installed here, so I ran the tests directly: 2 passed.
─ 15.0s · edited 1 file +4 -0 · read 2 files · 8:27 AM
── ⠹ Running tests · 14s ─────────────────────────── Add multiply to calc.py ─
❯ type to redirect this turn · Tab queues it for after
──────────────────────────────────────────────────────────────────────────────
 gpt-5-mini · ctx [░░░░░░░░] 4% · ~/project (main)     enter interrupt · tab queue · ctrl+c stop
```

- 40桁の帯が、自分のメッセージと回答（強調色）、推論のまとまり（淡い色）の頭に付きます。推論は従来どおりその場で流れ、最後に `∴ Thought for 3s · <title>` の行で締めくくられます。`❯` は自分のメッセージ、絵文字で始まる行は終わったツール呼び出し（`📖 Read`、`💻 $`。失敗したときは赤い `✗` と終了コード。`skill_manage` の書き込みが拒否されたときは絵文字はそのままで理由を淡い色で表示します。エージェントが自分で再試行するためです）、`│` はその行の下に出る編集の差分、`☤` は回答、`─` はそのターンのまとめの行です。
- 入力欄の上の罫線には、左にいま進んでいる作業（スピナー、何を実行中か、経過時間、流れてきたトークン数）、右にセッションのタイトルが表示されます。スピナーの行がスクロールバックに出力されることはありません。
- ステータス行は入力欄の下にあります。左には従来のステータスバーと同じ項目（モデル、コンテキスト、キャッシュのヒット、待ち時間、トークン/秒、裏で動いている作業、ゴール、経過時間、YOLO…）と作業ディレクトリ（git のブランチ付き）、右にはいま押すと効くキーが並びます。
- 起動時のバナーは、どちらのレイアウトでも同じです。

推論と回答を枠で囲んだパネルと、入力欄の上のステータスバーを使い続けたいときは、`display.cli_layout: classic` を設定してください。

どちらのレイアウトでも、返答の文章はウィンドウの幅に合わせて単語の間で折り返されるので、端で単語が途中で切れることはありません。コードブロック、字下げしたコード、表、リンクは折り返さずに出力するため、マウスでコピーすると元の行がそのまま得られます。折り返された段落をコピーすると改行も含まれますが、`/copy` なら返答を書かれたとおりにコピーできます。（`display.final_response_markdown: render` のときと、クラシックレイアウトでストリーミングを切っているときの枠付きの返答では、Markdown の描画処理が自分で折り返すため、長いリンクが分割されることがあります。）すでに画面に出ている返答は、出力したときの折り返しのままです。ウィンドウを狭くすると、そうした古い行は端末側で改めて区切られます。`display.answer_wrap: terminal` を設定すると、返答の各行を折り返さずに出力し、折り返しを端末に任せます（マウスで行全体をコピーできますが、単語の途中で折り返されることがあります）。

起動時のバナーには、モデル、ターミナルのバックエンド、作業ディレクトリ、使えるツール、
導入済みのスキルが一目で分かる形で表示されます。

### ステータスバー {#status-bar}

`classic` レイアウトでは、入力欄の上に、常に表示され、リアルタイムで更新されるステータスバーがあります（`modern` レイアウトで入力欄の下に出るステータス行も同じデータを読みます。`display.status_bar.fields` の一覧を明示すると、その左側の項目もそれで決まります）。

```
 ☤ claude-sonnet-4-20250514 │ 12.4K/200K │ [██████░░░░] 6% │ 15m
```

| 項目 | 説明 |
|---------|-------------|
| モデル名 | 現在のモデル（26文字を超えると省略されます） |
| トークン数 | 使用中のコンテキストトークン数／コンテキスト上限。`~` は見積もりであることを表します |
| コンテキストバー | 色分けされたしきい値付きの、使用量を示すバー |
| 🗜️ N | **コンテキスト圧縮の回数** — 動作中のセッションが自動圧縮された回数です。最初の圧縮が起きた時点から表示されます。 |
| ▶ N | **動作中のバックグラウンドタスク** — 現在のセッションでまだ動いている `/bg` プロンプトの数です。ひとつでも動いていれば表示されます。 |
| 経過時間 | セッションの経過時間 |
| セッション名 | セッションに名前が付くと、右端に固定された金色のバッジとして表示されます。長い名前は、モデル名やコンテキストといった必須項目を押しのける前に省略されます。 |
| ⚠ YOLO | **YOLO モードの警告** — `HERMES_YOLO_MODE` が有効なとき（起動時の `hermes --yolo`、またはセッション途中で切り替えた `/yolo`）に表示されます。バナー行の警告と同じもので、自動承認モードにいることを忘れないようにするためのものです。 |

コンテキストの数値や割合の前に付く `~` は、その値に手元での見積もりが混ざっていることを表します。
これはゲートウェイの `/status` と `/context`、TUI、デスクトップのコンテキスト計にも当てはまります。
プロバイダー側の利用状況がそのまま変わっていない場合に `~` は付きませんが、プロバイダーの値を
起点にして、まだ値付けされていない新しいメッセージが乗っている場合には付きます。どちらの値を
使ったかは `/context` が知らせます。分類ごとの内訳、空き容量、スキル、ツールセットの内訳は、
全体の占有率がプロバイダーの利用状況から来ている場合でも、つねに手元での見積もりです。
これらの表示上の目印が、圧縮の判断を変えたり、プロバイダーへの問い合わせを増やしたりすることはありません。

このバーはターミナルの幅に合わせて形を変えます。76桁以上ならすべて、52〜75桁なら
コンパクト表示、52桁未満なら最小表示（モデルと経過時間、それに YOLO 有効時はバッジ）です。

**コンテキストの色分け:**

| 色 | しきい値 | 意味 |
|-------|-----------|---------|
| 緑 | 50% 未満 | まだ十分に余裕があります |
| 黄 | 50〜80% | 埋まってきています |
| 橙 | 80〜95% | 上限が近づいています |
| 赤 | 95% 以上 | あふれる寸前です — `/compress` を検討してください |

セッションのトークン数は `/usage` で確認できます。Hermes は金額の合計を表示しません。定額プランや、価格の分からない経路で実際にいくら請求されたかを知ることができないためです。正確な金額は、プロバイダーの請求ページで確認してください。

`openai-codex` プロバイダでは、`/usage` は ChatGPT アカウントに貯まっている利用上限の
リセット権も表示します（"You have N resets banked - use /usage reset to activate"）。
`/usage reset` は貯まったリセットを1つ使い、5時間ごとの上限と週ごとの上限を完全に
戻します。上限を使い切っていない状態では、Hermes は使用を拒みます（リセットは残量を
まるごと戻すので、早く使うほど損になります）。それでも使いたいときは
`/usage reset --force` を指定してください。

### セッション再開時の表示 {#session-resume-display}

前のセッションを再開すると（`hermes -c` や `hermes --resume <id>`）、バナーと入力欄の間に
「Previous Conversation」というパネルが現れ、それまでの会話の要約が短くまとめて表示されます。
詳細と設定は [セッション — 再開時の会話の振り返り](/hermes/docs/user-guide/sessions/#conversation-recap-on-resume)
を参照してください。

## キー操作 {#keybindings}

macOS では、`F6`/`F7` は物理的なファンクションキーのことで、最上段に表示されているメディアやシステムの操作のことではありません。ファンクションキーを押すときに **Fn**（新しいキーボードでは **地球儀** のキー）を押したままにするか、**システム設定 → キーボード → キーボードショートカット → ファンクションキー** で **F1、F2などのキーを標準のファンクションキーとして使用** を有効にしてください。ターミナルで確実に使える代わりのキーは、`F6` なら **Ctrl+T**、`F7` なら **Ctrl+R** です。

| キー | 動作 |
|-----|--------|
| `Enter` | メッセージを送信します |
| `Alt+Enter`、`Ctrl+J`、`Shift+Enter` | 改行します（複数行の入力）。`Shift+Enter` は、それを `Enter` と区別できるターミナルが必要です — 下記を参照してください。Windows Terminal では `Alt+Enter` がターミナル側に取られる（全画面の切り替え）ため、代わりに `Ctrl+Enter` か `Ctrl+J` を使ってください。 |
| `Alt+V` | ターミナルが対応していれば、クリップボードから画像を貼り付けます |
| `Ctrl+V` | テキストを貼り付け、可能ならクリップボードの画像も一緒に添付します |
| `Ctrl+B` | 音声モードが有効なとき、録音を開始・停止します（`voice.record_key`、既定は `ctrl+b`） |
| `Ctrl+G` | 現在の入力内容を `$EDITOR`（vim/nvim/nano/VS Code など）で開きます。保存して終了すると、編集したテキストがそのまま次のプロンプトとして送られます。長い、段落がいくつもあるプロンプトに向いています。 |
| `Ctrl+X Ctrl+E` | 外部エディタを開く Emacs 風の別割り当てです（`Ctrl+G` と同じ動作）。 |
| `Ctrl+S` | **書きかけを一時的にしまう。** いま書いている下書きをよけて入力欄を空にし、先に別のことを送れるようにします。空の入力欄でもう一度 `Ctrl+S` を押すと下書きが戻ります（カーソルは末尾、添付した画像も復元されます）。押すたびに上書きせず積み重なるので、前の下書きが黙って失われることはありません。2つ以上しまってある状態で `Ctrl+S` を押すと一覧パネルが開きます（`↑`/`↓` で移動、`Enter` で復元、`D` で破棄、`Esc` か `Ctrl+S` で閉じる）。ステータスバーの `📌 N` バッジが、しまってある下書きの数を示します。複数行の下書きも、空行を含めてそのまま往復します。しまった内容はそのセッションの間だけメモリ上にあり、ディスクには書かれません（下書きには秘密が含まれることが多いためです）。 |
| `Ctrl+C` | 入力中の下書きがあれば、まずそれを消します（エージェントの作業中でも同じです）。入力欄が空のときはエージェントを中断します（2秒以内に2回押すと強制終了） |
| `Esc`, `Esc` | **さかのぼり**（`/rewind` と同じです）。エージェントが待機中で入力欄が空のとき、1回目の `Esc` で `esc again to edit previous message` と表示されます（次のキーを待ちます。ほかのキーを押すと取り消され、そのキー本来の動作をします）。2回目で**会話の閲覧画面**が開きます。セッションのすべてのプロンプト（`›`）と返信（`•`）が画面の大きさに合わせたパネルに並び、最新のプロンプトが反転表示で選ばれた状態になります。`←`/`h` と `→`/`l` で古いプロンプト／新しいプロンプトを選び、`↑`/`↓`（`k`/`j`）で1行ずつ、`PgUp`/`PgDn` で1ページずつスクロールします。`Enter` を押すと、選んだプロンプトが編集できる状態で入力欄に戻ります。編集したものを送信すると、セッションがそのプロンプトの直前まで巻き戻されます（送信するまでは何も消えません。`Esc Esc`、`Ctrl+C`、または空のまま送信すれば取りやめられます）。`f` を押すと、そのプロンプトの直前から新しいセッションを分岐させ、そのプロンプトを入力済みの状態にします。元のセッションには手を付けません。`Esc` か `q` で閉じます。ほかのキーを押すと閲覧画面が閉じ、そのキーの文字がそのまま入力されます。下書きがあるときは、代わりに `Esc Esc` でその下書きを捨てます（上矢印キーで呼び戻せます）。 |
| `Ctrl+T` / `F6` | 入力欄の下書きを失わずに、いま動いている作業（サブエージェントと裏で走っているプロセス）を全画面で追う画面を開きます。実況用の枠はステータスバーの上に自動で現れます。矢印キーでワーカーやプロセスを選び、`Enter` で直近のログを表示、`s` でワーカーに指示を足し、`x` で確認を挟んだうえで停止を頼めます。[サブエージェントの様子を見る](/hermes/docs/user-guide/features/delegation/#monitoring-running-subagents-agents) を参照してください。 |
| `Ctrl+R` / `F7` | いま動いている作業の実況枠の表示を、複数行のプレビューと1行の要約の間で切り替えます。入力欄のカーソルは動きません。macOS がファンクションキーの列を占有しているときは、`Ctrl+R` が確実に使える代わりのキーです。実況枠には、サブエージェントと裏で走っているプロセスのほか、上の行に継続中の `/goal`（動作中、保留中、一時停止中のいずれかと、使ったターン数）、下の行に `/queue` で待っているプロンプトが表示されます。 |
| `Ctrl+D` | 終了します（プロンプトが空のとき。文字が入っているときは、カーソル位置の文字を消します）。ゲートウェイがターンを実行している間に押すと、ターンは動いたまま終了します。ゲートウェイがそのターンを最後まで進めてからセッションを終え、返答は `hermes --resume` で見られます。その間に質問を出すターン（承認や確認）は、時間切れになるか再開するまで待ちます。ターンを止めたいときは代わりに `Ctrl+C` を使います。 |
| `Ctrl+Z` | Hermes をバックグラウンドに退避します（Unix のみ）。シェルで `fg` を実行すると戻ります。 |
| `Tab` | 入力候補（薄い文字の提案）を確定するか、スラッシュコマンドを補完します。`modern` レイアウトでエージェントが作業している間は、入力したメッセージに `Tab` を押すと次のターンの待ち行列に入ります |
| 空のプロンプトで `Tab` / `→` | **提案された次のプロンプトを採用します。** ターンが終わると、空のプロンプトに、次のメッセージの予想が薄い文字で表示され、その後ろに `Tab` と出ることがあります。`Tab` か `→` を押すと、予想が編集できる下書きになります（自動で送信されることはなく、空のプロンプトで `Enter` を押しても送信されません）。文字を入力すると予想は消え、最初の `Esc` でも次のターンまで隠れます。予想には、セッションのモデル自身への追加のリクエストを1回使い、そのターンのプロンプトキャッシュを再利用します。キャッシュの読み取りを報告しないプロバイダー、ローカルサーバー（llama.cpp、Ollama、vLLM）のモデル、cron や委任による実行では表示されません。予想が20回続けて使われないと、一度採用するまでは10ターンに1回だけ予想します。OpenAI Responses API 経由の GPT-6 モデルでは、キャッシュを保てる唯一の方法で、低い推論の強さを指定します。ほかのモデルでは、そのターンの推論の強さをそのまま使います。無効にするには `hermes config set display.prompt_suggestions false` を実行します |
| `!<command>` | **シェルモード** — モデルのターンを消費せずに、自分でシェルコマンドを実行します（例: `!git status`、`!pytest -x`）。下記を参照してください。 |

**プロンプトの準備ができる前の入力。** `hermes chat` を起動したら、すぐに最初のメッセージを入力できます。1行を入力して Enter を1回押しておくと、プロンプトが表示された時点で送信されます。入力し終えたと Hermes が確信できないものは、入力欄に残り、あなたが Enter を押すのを待ちます。対象は、複数行の入力、修正した行や CLI の起動中にまだ入力していた行、`!` で始まるシェルコマンド、起動時の質問の前後や `-q` と一緒に入力した文字、約1,000文字を超える行（端末側で切れることがあるため）です。

**複数行の貼り付けプレビュー。** 複数行のかたまりを貼り付けると、CLI は中身をそのまま
画面に流し込む代わりに、1行の短いプレビュー（`[pasted: 47 lines, 1,842 chars — press Enter to send]`）
を表示します。送られるのはあくまで全文で、これは表示上の工夫です。

### `!` シェルモード {#shell-mode}

行頭に `!` を付けると、その行はエージェントに送られず、シェルコマンドとして実行されます。

```
> !git status
> !ls -la
> !pytest -x tests/hermes_cli
```

- **費用はゼロ。** モデルは一切呼ばれません。API 呼び出しも、トークンも、待ち時間もありません。
- **会話には何も入りません。** コマンドとその出力は履歴に追加されないので、コンテキストは
  きれいなままで、プロンプトキャッシュにも触れません。
- **利用者のマシンで、セッションの作業ディレクトリで動きます。** 既定のローカルのターミナル
  バックエンドであれば、`!pwd` はエージェントから見えるものと一致します。リモートや隔離された
  `terminal.backend`（`ssh`、`docker` など）は `!` のコマンドには**使われません**。常に Hermes 自身が
  動いているホスト上で実行されるので、`!hostname` は利用者のマシンの名前を返し、エージェントの
  `terminal` ツールはバックエンドの名前を返します。バックエンドの*内側*で何かを実行したいときは、
  エージェントに頼むか、対象のシェルを開いてください。一方、入力欄のパス補完は設定した
  バックエンドに従い、対象側のファイル一覧を表示します。
- **承認はそのまま働きます。** 危険なコマンド（`rm -rf`、`~/.hermes/config.yaml` への書き込みなど）は、
  エージェントの `terminal` ツールと同じ承認プロンプトを通ります。`!` は費用と待ち時間の
  近道であって、安全の抜け道ではありません。
- **異常終了は表示されます。** 失敗したコマンドは、出力のあとに `! exited <code>` と表示します。
- `!` だけを入力すると、使い方の短い案内が1行出ます。

シェルモードは CLI 専用です。ゲートウェイのプラットフォーム（Discord、Telegram、Slack）と
cron の実行では無視されます。そこにいる人はすでに自分のシェルを持っているからです。

**最終応答のマークダウン除去。** CLI は、エージェントの*最終*返信から、いちばん冗長な
マークダウンの囲みと `**bold**` / `*italic*` の記号を取り除き、生のソースではなく読みやすい
ターミナルの文章として表示します。コードブロックと箇条書きはそのまま残ります。これは
ゲートウェイのプラットフォームやツールの結果には影響しません。そちらはネイティブに
表示するためマークダウンのままです。

## スラッシュコマンド {#slash-commands}

`/` と入力すると補完のドロップダウンが出ます。Hermes は多数の CLI スラッシュコマンド、
スキルから動的に生えるコマンド、ユーザーが自分で定義したクイックコマンドに対応しています。

よく使う例:

| コマンド | 説明 |
|---------|-------------|
| `/help` | コマンドのヘルプを表示します |
| `/model` | 現在のモデルを表示、または変更します |
| `/tools` | いま使えるツールの一覧を表示します |
| `/skills browse` | スキルのハブと公式のオプションスキルを見て回ります |
| `/bg <prompt>` | 別のバックグラウンドセッションでプロンプトを実行します |
| `/btw <question>` | いまの会話を中断せずに、その会話についての小さな質問をします |
| `/skin` | 現在の CLI の見た目を表示、または切り替えます |
| `/voice on` | CLI の音声モードを有効にします（`Ctrl+B` で録音） |
| `/voice tts` | Hermes の返信の読み上げを切り替えます |
| `/reasoning high` | 推論の深さを上げます |
| `/title My Session` | 現在のセッションに名前を付けます |
| `/status` | セッションの情報（モデル／エージェント／トークン／経過時間）に続けて、ローカルで作った **Session recap** のブロック（最近のターン数、よく使ったツール、触れたファイル、直近のユーザー入力とアシスタントの返信）を表示します。すべて手元での計算で、LLM は呼びません。 |
| `/context [all]` | コンテキストの使用状況を目で見て分かる形で分解します — 記号のブロックの並びと、分類ごとのトークン表（システムプロンプト／ツール／スキル／メモリ／会話／空き）。`/context all` を付けると、スキルごと・ツールセットごとの内訳も加わります。 |
| `/resume` | 従来の CLI で最近のセッションを一覧表示します。番号を入力する（または `/resume <number, title or id>` と打つ）と、そのセッションを再開できます。 |

CLI とメッセージング向けの組み込みコマンドの全一覧は
[スラッシュコマンド早見表](/hermes/docs/reference/slash-commands/) を参照してください。

セットアップ、プロバイダ、無音の調整、メッセージングや Discord での音声の使い方は
[音声モード](/hermes/docs/user-guide/features/voice-mode/) を参照してください。

:::tip
コマンドは大文字と小文字を区別しません — `/HELP` は `/help` と同じように動きます。導入したスキルも、自動的にスラッシュコマンドになります。
:::

## クイックコマンド {#quick-commands}

LLM を呼ばずに、その場でシェルコマンドを実行する独自のコマンドを定義できます。これは
CLI でも、メッセージングのプラットフォーム（Telegram、Discord など）でも動きます。

```yaml
# ~/.hermes/config.yaml
quick_commands:
  svc:
    type: exec
    command: systemctl status hermes-agent
  gpu:
    type: exec
    command: nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader
  plat:
    type: alias
    target: /platforms list
```

あとはどのチャットでも `/svc`、`/gpu`、`/plat` と入力するだけです。CLI は、同じ名前のクイックコマンドより組み込みコマンドを先に実行するので、クイックコマンドには `/status` や `/restart` のような組み込みコマンドと重ならない名前を付けてください。ほかの例は [設定ガイド](/hermes/docs/user-guide/configuration/#quick-commands) を参照してください。

## 起動時にスキルを読み込む {#preloading-skills-at-launch}

そのセッションで使いたいスキルが最初から決まっているなら、起動時に指定できます。

```bash
hermes -s codebase-inspection,github
hermes chat -s github -s codebase-inspection
```

Hermes は、最初のターンの前に、指定された各スキルをセッションのプロンプトへ読み込みます。
このフラグは、対話モードでも単発クエリモードでも同じように使えます。

### 設定でいつも自動読み込みする {#persistent-auto-load-via-config}

同じスキルを **すべての** 新しいセッション（CLI、TUI、ゲートウェイ、cron、API のセッションのどれでも）の最初から有効にしておくには、`config.yaml` に `skills.auto_load` を書きます。

```yaml
skills:
  auto_load:
    - hermes-agent-dev
    - github
```

各項目はスキル名です。この一覧は、セッションのシステムプロンプトを最初に組み立てるときに一度だけ解決され、組み立てた内容は会話が続くあいだ（モデルの切り替えや圧縮をはさんでも）使い回されるので、プロンプトのキャッシュは崩れません。設定を書き換えた場合は、次のセッションから反映されます。見つからないスキルや無効にしたスキルは、警告をログに出して飛ばします。`-s` で指定した名前が一覧と重なっていても、読み込みは一度だけです。

`--ignore-rules`（`HERMES_IGNORE_RULES=1` と同じ）を付けると、AGENTS.md、SOUL.md、`.cursorrules`、メモリの注入と一緒に自動読み込みも行いません。ただし、`-s` で明示したスキルは読み込まれます。この設定はエージェントごとで、各エージェントの `config.yaml` がそれぞれの一覧を決めます。

## スキルのスラッシュコマンド {#skill-slash-commands}

`~/.hermes/skills/` に導入されたスキルは、すべて自動的にスラッシュコマンドとして
登録されます。スキル名がそのままコマンドになります。

```
/excalidraw sketch the request flow for our API
/axolotl help me fine-tune Llama 3 on my dataset
/github create a PR for the auth refactor

# Just the skill name loads it and lets the agent ask what you need:
/excalidraw
```

## 人格設定 {#personalities}

あらかじめ用意された人格を指定すると、エージェントの口調が変わります。

```
/personality pirate
/personality kawaii
/personality concise
```

組み込みの人格には次のものがあります: `helpful`、`concise`、`technical`、`creative`、
`teacher`、`kawaii`、`catgirl`、`pirate`、`shakespeare`、`surfer`、`noir`、`uwu`、
`philosopher`、`hype`。

既定の状態（上書きなし）に戻すには `/personality none` を使います。`default` と
`neutral` でも同じです。

`~/.hermes/config.yaml` で独自の人格を定義することもできます。

```yaml
personalities:
  helpful: "You are a helpful, friendly AI assistant."
  kawaii: "You are a kawaii assistant! Use cute expressions..."
  pirate: "Arrr! Ye be talkin' to Captain Hermes..."
  # Add your own!
```

## 複数行の入力 {#multi-line-input}

複数行のメッセージを入力する方法は2つあります。

1. **`Alt+Enter`、`Ctrl+J`、`Shift+Enter`** — 改行を入れます
2. **バックスラッシュによる継続** — 行末に `\` を置くと次の行へ続きます:

```
❯ Write a function that:\
  1. Takes a list of numbers\
  2. Returns the sum
```

`Ctrl+J` とバックスラッシュによる継続は既定で有効で、Claude Code / Codex / OpenCode の
複数行入力の操作に合わせてあります。iTerm2 のような対応ターミナルでは、Hermes は
拡張キー通知も要求するので、`Shift+Enter` が独立した改行キーとして届きます。もし
ターミナルが素の `Enter` に対して LF を送っていて、従来の「`Ctrl+J` で送信」の動作が
必要なら、次の設定で外せます。

```yaml
# ~/.hermes/config.yaml
display:
  cli_multiline_shortcuts: false
```

:::info
複数行テキストの貼り付けにも対応しています — 上記の改行キーのいずれかを使うか、そのまま内容を貼り付けてください。貼り付けた内容は、50行または10,000文字に達するまでは、編集できる普通のテキストのまま残ります。それより大きいものはファイルに保存されてプレースホルダーとして表示されますが、送信されるのはこれまでどおり全文です。Enter を押すとコマンドとして実行される貼り付け（`/` か `!` で始まるもの、TUI では `{!…}` を含むものも）は、5行または2,000文字からプレースホルダーになります。これらの上限は [`paste_collapse_threshold` と `paste_collapse_char_threshold`](/hermes/docs/reference/advanced-settings/) で変更できます。

Kitty のキーボードプロトコルを使うターミナルでは、テンキーの `Alt+Enter` でも改行が入ります。折りたたまれた貼り付けの隣でも同じです。修飾キーを伴うテンキーの移動キーは、テンキーでない同じキーの動きに従います。
:::

### Shift+Enter の対応状況 {#shiftenter-compatibility}

ほとんどのターミナルは、既定では `Enter` と `Shift+Enter` に同じバイト列を送るため、
アプリケーション側では区別できません。Hermes が `Shift+Enter` を認識するのは、
ターミナルが [Kitty キーボードプロトコル](https://sw.kovidgoyal.net/kitty/keyboard-protocol/)
または xterm の `modifyOtherKeys` モードで別のバイト列を送る場合だけです。

| ターミナル | 状況 |
|---|---|
| Kitty、foot、WezTerm、Ghostty | `Shift+Enter` の区別が既定で有効です |
| iTerm2（最近の版）、Alacritty、VS Code のターミナル、Warp | 設定で Kitty プロトコルを有効にすれば対応します |
| Windows Terminal Preview 1.25 以降 | 設定で Kitty プロトコルを有効にすれば対応します |
| macOS の Terminal.app、通常版の Windows Terminal（安定版） | 非対応 — `Shift+Enter` を `Enter` と区別できません |

ターミナルが区別できない場合でも、`Alt+Enter` と `Ctrl+J` は既定のまま使えます。
**とくに Windows Terminal では `Alt+Enter` がターミナルに取られてしまい（全画面の切り替え）、
Hermes には届きません。改行には `Ctrl+Enter`（`Ctrl+J` として届きます）か、`Ctrl+J` を
直接使ってください。**

## 実行中のエージェントの軌道修正 {#redirecting-the-agent-mid-turn}

エージェントが作業している最中でも、新しいターンを始めずに訂正を送れます。

- **新しいメッセージを入力して Enter** — その訂正で、動作中のターンの向きを変えます
- **`Ctrl+C`** — 現在の処理を中断します（2秒以内に2回押すと強制終了）。入力欄に下書きがある場合は、1回目で下書きが消え、ターンはそのまま続きます
- 完了済みのツールの作業と、すでに表示された推論はコンテキストに残ります
- 実行中のツールは、安全な区切りまで進んでから訂正が適用されます

### 入力が重なったときの動作 {#busy-input-mode}

`display.busy_input_mode` の設定キーは、エージェントが作業している最中に Enter を押した
ときの動作を決めます。

| モード | 動作 |
|------|----------|
| `"interrupt"`（既定） | メッセージが動作中のターンの向きを変えます。表示済みの推論と完了した作業を残したまま、モデルの生成をやり直します。前面で動いているターミナルのコマンドは背面へ回され（強制終了はされず、終わったときに通知が届きます）、メッセージがすぐ読まれるようになります。ほかの実行中のツールは先に終わります |
| `"queue"` | メッセージは待ち行列に入り、エージェントが終わったあと、次のターンとして送られます。待ち行列はゲートウェイ上にあり（クラッシュしても消えず、接続しているすべてのクライアントから見えます）。 |
| `"steer"` | メッセージは `/steer` を通じて現在の実行に差し込まれ、次のツール呼び出しのあとでエージェントに届きます — 中断も、新しいターンもありません |

```yaml
# ~/.hermes/config.yaml
display:
  busy_input_mode: "steer"   # or "queue" or "interrupt" (default)
```

`"queue"` モードは、別の後続ターンを用意します。`"steer"` は必ず次のツール結果の区切りを
待ちます。既定の `"interrupt"` モードは、実行中のツールを打ち切らずに、モデルの生成中に
より早く反応します。前面で長く動いている `terminal` のコマンド（ビルドや監視など）は背面へ
回されるので、コマンドが終わるのを待たずに、エージェントがすぐメッセージを受け取ります。
ターンとその前面の作業ごと取り消したいときは `/stop` を使ってください。
知らない値が入っていた場合は `"interrupt"` に戻ります。

`"steer"` には自動的な代替が2つあります。エージェントがまだ動き出していないとき、または
画像が添付されているときは、何も失わないよう `"queue"` の動作に切り替わります。

どのモードでも、`/queue <prompt>` を使えば、次のターンをはっきり順番待ちに入れられます。`/queue list`、`/queue rm N`、`/queue edit N …`、`/queue move A B` は、実行中であってもすぐに待ち行列へ作用します。何が待っているかは、実況枠に一覧で表示されます。

CLI がゲートウェイのセッション上で動いているとき（ローカルでの既定の構成）、ターンの実行中に `/queue` や queue モードの Enter で順番待ちにした入力は、そのセッション用のゲートウェイ自身の待ち行列に入ります。ゲートウェイを再起動しても残り、入力した順に一度ずつ実行されます。画像付きの後続の入力は、これまでどおり CLI 側で待ちます。この待ち行列は共有です。`/queue list`、`rm`、`edit`、`clear` は、別のウィンドウや自動処理が入れたものも含め、そのセッションで待っているすべての入力を表示・変更します。ゲートウェイは待ち行列を順に実行し、並べ替えはできないため、`/queue move` はゲートウェイが持っている入力を動かそうとすると拒否します。自分の `/queue` の入力のあと、実行中に打ったスラッシュコマンドは、その入力のターンが始まってから実行されます。待つのは長くても数秒なので、待ち行列が止まっていても入力が妨げられることはありません。

CLI の中から変更することもできます。

```text
/busy queue
/busy steer
/busy interrupt
/busy status
```

:::tip 最初の一度だけのヒント
Hermes が作業している最中に初めて Enter を押すと、Hermes は `/busy` という設定について1行の案内を表示します。これはインストールごとに一度だけです。表示したことは `config.yaml` の `onboarding.seen.busy_input_prompt` に記録されます。このキーを消すと、もう一度ヒントが出ます。
:::

### バックグラウンドへの退避 {#suspending-to-background}

Unix 系の環境では、**`Ctrl+Z`** を押すと Hermes をバックグラウンドへ退避できます。
ほかのターミナルのプロセスとまったく同じです。シェルには確認が表示されます。

```
Hermes Agent has been suspended. Run `fg` to bring Hermes Agent back.
```

シェルで `fg` と入力すると、離れたところからそのままセッションが再開します。Windows では
対応していません。

シェルを介さずに Hermes を起動した場合（`tmux new-session hermes`、`ssh -t host hermes`、`hermes` を直接実行するターミナルのプロファイルなど）は、`fg` で呼び戻す元のシェルがありません。そのため Ctrl+Z を押してもセッションは動いたままで、退避できないことを知らせる表示が出ます。Ctrl+Z を使いたいときは、シェルのプロンプトから Hermes を起動してください。

## ツールの進行表示 {#tool-progress-display}

CLI は、エージェントが作業している様子をアニメーションで見せます。

**考え中のアニメーション**（API 呼び出し中）:
```
  ◜ (｡•́︿•̀｡) pondering... (1.2s)
  ◠ (⊙_⊙) contemplating... (2.4s)
  ✧٩(ˊᗜˋ*)و✧ got it! (3.1s)
```

**ツール実行の流れ:**
```
  ┊ 💻 terminal `ls -la` (0.3s)
  ┊ 🔍 web_search (1.2s)
  ┊ 📄 web_extract (2.1s)
```

表示モードは `/verbose` で切り替わります: `off → new → all → verbose`。このコマンドは
メッセージングのプラットフォームでも有効にできます —
[設定](/hermes/docs/user-guide/configuration/#display-settings) を参照してください。

### ツールのプレビューの長さ {#tool-preview-length}

`display.tool_preview_length` の設定キーは、ツール呼び出しのプレビュー行（ファイルパスや
ターミナルのコマンドなど）に表示する最大文字数を決めます。既定は `0` で、制限なしを
意味します — パスもコマンドも省略されずに表示されます。

```yaml
# ~/.hermes/config.yaml
display:
  tool_preview_length: 80   # Truncate tool previews to 80 chars (0 = no limit)
```

これは幅の狭いターミナルや、ツールの引数に非常に長いファイルパスが入る場面で役に立ちます。

### 画像のその場表示 {#inline-images}

画像は会話の流れの中にそのまま表示されます。自分で添付した画像（`/paste`、`/image`、ドラッグ＆ドロップ）は自分のメッセージの下に、成功したツール呼び出しが作った、または見たローカルの画像（`vision_analyze`、`image_generate`、ブラウザやコンピューター操作のスクリーンショット）はそのツールの行の下に出ます。`read_file` は画像を読めないので、画像は表示されません。同じ設定が [TUI](/hermes/docs/user-guide/tui/) の表示も決めます。

```yaml
# ~/.hermes/config.yaml
display:
  inline_images: auto   # auto | kitty | iterm | unicode | off
```

- **`auto`** は、kitty と Ghostty では元の解像度のまま画像を描きます（kitty のグラフィックスプロトコルと Unicode のプレースホルダーを使います）。従来の CLI では、iTerm2、WezTerm、Konsole でも元の解像度で描きます（iTerm2 のインライン画像プロトコルで、あらかじめ確保した行の上に描きます）。VS Code のターミナルでは、従来の CLI が起動時に画像表示が有効かどうかをターミナルに問い合わせ（`terminal.integrated.enableImages`。返事には10ミリ秒ほどかかります）、有効なら元の解像度で描き、無効ならときどき有効にするよう勧めるヒントを出します。それ以外の環境（tmux、GNU screen、VS Code への SSH 接続、kitty/Ghostty 以外での TUI など）では、フルカラーの半ブロック文字で描きます。
- **`kitty`** は kitty のプロトコルを強制します。たとえば、`set -g allow-passthrough on` を設定した tmux の中で従来の CLI を使う場合です。
- **`iterm`** は、従来の CLI で iTerm2 のプロトコルを強制します（TUI ではこの値は `auto` として扱われます）。
- **`unicode`** は常に半ブロック文字を使います。
- **`off`** は、これまでどおりファイルのパスだけを表示します。

描かれるのはローカルのファイルだけで、リモートの画像 URL は取りに行きません。Sixel 対応のターミナルでは半ブロック文字で描きます。

ターミナルの大きさを変えると、CLI は会話の流れを描き直します。kitty と半ブロック文字の画像は描き直しのあとも表示されますが、iTerm2 のプロトコルで描いた画像（iTerm2、WezTerm、Konsole）は、描き直した画面では空白の行になり、その上のスクロールバックにだけ残ります。

## セッションの管理 {#session-management}

### セッションを再開する {#resuming-sessions}

CLI のセッションを終了すると、再開用のコマンドが表示されます。

```
Resume this session with:
  hermes --resume 20260225_143052_a1b2c3

Session:        20260225_143052_a1b2c3
Duration:       12m 34s
Messages:       28 (5 user, 18 tool calls)
```

再開の選択肢:

```bash
hermes --continue                          # Resume the most recent CLI session
hermes -c                                  # Short form
hermes -c "my project"                     # Resume a named session (latest in lineage)
hermes -c "my project" --create-if-missing # Same, creating the titled session if none exists
hermes --resume 20260225_143052_a1b2c3     # Resume a specific session by ID
hermes --resume "refactoring auth"         # Resume by title
hermes --resume latest                     # Resume the most recent session (same as -c)
hermes --resume latest --in ./my-project   # Latest session for ./my-project's workspace
hermes -r 20260225_143052_a1b2c3           # Short form
```

再開すると、SQLite から会話の履歴がすべて復元されます。エージェントは、それまでの
メッセージ、ツール呼び出し、応答をすべて見ることができます。まるで席を立たなかったかの
ようにです。

チャットの中で `/title My Session Name` を使うと現在のセッションに名前が付きます。
コマンドラインからは `hermes sessions rename <id> <title>` でも同じです。過去の
セッションを見て回るには `hermes sessions list` を使います。

### セッションの保存先 {#session-storage}

CLI のセッションは、Hermes の SQLite 状態データベース `~/.hermes/state.db` に保存されます。
このデータベースが持っているものは次のとおりです。

- セッションのメタデータ（ID、タイトル、日時、トークンの計数）
- メッセージの履歴
- 圧縮・再開をまたいだ系譜
- `session_search` が使う全文検索の索引

メッセージング用のアダプタの中には、データベースとは別にプラットフォームごとの記録
ファイルを持つものもありますが、CLI 自体は SQLite のセッション置き場から再開します。

### コンテキストの圧縮 {#context-compression}

長い会話は、コンテキストの上限に近づくと自動的に要約されます。

```yaml
# In ~/.hermes/config.yaml
compression:
  enabled: true
  threshold: 0.50    # Compress at 50% of context limit by default

# Summarization model configured under auxiliary:
auxiliary:
  compression:
    model: ""  # Leave empty to use the main chat model (default). Or pin a cheap fast model, e.g. "google/gemini-3-flash-preview".
```

圧縮が起きると、途中のターンが要約されます。最初の3ターンと最後の20ターンは常に
そのまま残ります。

## バックグラウンドのセッション {#background-sessions}

CLI で別の作業を続けながら、切り離したバックグラウンドのセッションでプロンプトを
実行できます。

```
/bg Analyze the logs in /var/log and summarize any errors from today
```

Hermes はすぐに受け付けを知らせ、入力欄をあなたに返します。

```
🔄 Background task #1 started: "Analyze the logs in /var/log and summarize..."
   Task ID: bg_143022_a1b2c3
```

### 仕組み {#how-it-works}

`/bg` のプロンプトはそれぞれ、デーモンスレッド上に**完全に独立したエージェントの
セッション**を起こします。

- **会話は切り離されています** — バックグラウンドのエージェントは、いまのセッションの
  履歴を何も知りません。受け取るのは、あなたが渡したプロンプトだけです。
- **設定は同じです** — バックグラウンドのエージェントは、いまのセッションのモデル、
  プロバイダ、ツールセット、推論の設定、代替モデルを引き継ぎます。
- **待たされません** — 前面のセッションは完全に対話できるままです。会話も、コマンドの
  実行も、さらに別のバックグラウンドタスクの開始もできます。
- **複数のタスク** — バックグラウンドタスクは同時にいくつも動かせます。それぞれに
  番号付きの ID が付きます。

### 結果 {#results}

バックグラウンドタスクが終わると、結果がターミナルにパネルとして現れます。

```
╭─ ☤ Hermes (background #1) ──────────────────────────────────╮
│ Found 3 errors in syslog from today:                         │
│ 1. OOM killer invoked at 03:22 — killed process nginx        │
│ 2. Disk I/O error on /dev/sda1 at 07:15                      │
│ 3. Failed SSH login attempts from 192.168.1.50 at 14:30      │
╰──────────────────────────────────────────────────────────────╯
```

タスクが失敗した場合は、代わりにエラーの通知が出ます。設定で
`display.bell_on_complete` を有効にしていれば、タスクが終わったときにターミナルの
ベルが鳴ります。

### 使いどころ {#use-cases}

- **時間のかかる調べもの** — コードを書いている間に「/bg research the latest developments in quantum error correction」
- **ファイルの処理** — 会話を続けながら「/bg analyze all Python files in this repo and list any security issues」
- **並行した調査** — 複数のバックグラウンドタスクを走らせ、いくつもの角度から同時に探る

:::info
バックグラウンドのセッションは、メインの会話履歴には現れません。独立したセッションとして、それぞれのタスク ID（例: `bg_143022_a1b2c3`）を持ちます。
:::

## 静かなモード {#quiet-mode}

CLI は既定で静かなモードで動きます。このモードでは:
- ツールからの冗長なログを抑えます
- かわいい見た目のアニメーション表示を有効にします
- 出力をきれいで扱いやすい状態に保ちます

デバッグ出力を見たいときは:
```bash
hermes chat --verbose
```
