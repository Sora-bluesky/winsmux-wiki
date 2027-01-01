---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "スラッシュコマンド一覧"
description: "対話型 CLI とメッセージングで使えるスラッシュコマンドの完全な一覧"
upstream_path: reference/slash-commands.md
upstream_blob: bf01750a56712fdf6f07f3117858b7d46d41540a
sources:
  - https://hermes-agent.nousresearch.com/docs/reference/slash-commands
---

# スラッシュコマンド一覧 {#slash-commands-reference}

Hermes のスラッシュコマンドは 2 つの場所で使えます。どちらも `hermes_cli/commands.py` にある中央の `COMMAND_REGISTRY` で管理されています。

- **対話型 CLI のスラッシュコマンド**: `cli.py` が処理します。入力補完の候補はレジストリから出ます
- **メッセージングのスラッシュコマンド**: `gateway/run.py` が処理します。ヘルプ文とプラットフォームのメニューはレジストリから作られます

インストール済みのスキルも、両方の場所で動的なスラッシュコマンドとして使えます。（`/plan` も以前はそのひとつでしたが、今は組み込みコマンドです。下の「セッション」の表を参照してください。）組み込みコマンド（またはその別名）と同じ名前のスキルには、専用の `/<name>` は割り当てられません。組み込みコマンドが優先され、スキルは `/skill <name>` で読み込めます。`/skills list`、`/help skills`、コマンドパレットでは、そのようなスキルに `slash command /<name> unavailable — name taken by built-in; use /skill <name>` という表示が付きます。

## 権限と、管理者・一般ユーザーの区別 {#permissions-and-adminuser-split}

ユーザーごとの許可リストに対応しているメッセージングプラットフォーム（Telegram、Discord、Slack、Matrix、Mattermost、Signal など）では、スラッシュコマンドを 2 段階に分けることもできます。**管理者**は登録済みのすべてのコマンドを使えます。**一般ユーザー**が使えるのは、`user_allowed_commands` に書いたコマンドと、常に許可される `/help` と `/whoami` だけです。設定は `~/.hermes/config.yaml` の各プラットフォームの `extra:` ブロックに書きます。使うキーは `allow_admin_from` と `user_allowed_commands` で、グループ単位なら `group_allow_admin_from` / `group_user_allowed_commands` です。スキルとバンドルのコマンドも、この制限の対象です。一般ユーザーが実行できるようにするには、先頭のスラッシュを除いたコマンド名をリストに書きます（`/my-skill` なら `my-skill`）。1 つのメッセージで複数のスキルを重ねて使う場合は、そのすべてがリストに載っている必要があります。

別のコマンドに統合された一部の形式は、`user_allowed_commands` のキーが今も別になっています。そのため、親コマンドを許可しただけでは、次の形式は使えるようになりません: `goal-add`（`/goal add`、`/goal remove`、`/goal subgoals`）、`model-runtime`（`/model --runtime`）、`status-egress`（`/status` のエグレス欄）、`help-pages`（`/help <page>`）。旧コマンド名（`subgoal`、`codex-runtime`、`egress`、`commands`）が残ったリストでは、対応する新しいキーが許可されます。`topup` を書いた場合は `billing` が許可されます。`reload-mcp` と `reload-skills` は、今もそれぞれ `/reload mcp` と `/reload skills` だけを許可します。`reload` は両方を許可します。`/memory approval on|off` と `/skills approval on|off` はエージェントの設定を変えるコマンドです。そのため、`memory` や `skills` を許可すると、保留中の書き込みの確認はできるようになりますが、この切り替えはできません。切り替えも許可するには、`memory approval` や `skills approval` をリストに書きます。

設定例は各プラットフォームのドキュメントを参照してください。書き方はどのプラットフォームでも同じです:

- [Telegram](/hermes/docs/user-guide/messaging/telegram/#slash-command-access-control)
- [Discord](/hermes/docs/user-guide/messaging/discord/)
- [Slack](/hermes/docs/user-guide/messaging/slack/)
- [Matrix](/hermes/docs/user-guide/messaging/matrix/)
- [Mattermost](/hermes/docs/user-guide/messaging/mattermost/)
- [Signal](/hermes/docs/user-guide/messaging/signal/)

あるスコープで `allow_admin_from` を設定していない場合、そのスコープは以前と同じく制限なしで動きます。許可されたユーザーなら誰でも、すべてのコマンドを実行できます。ただし、ボットは例外です。ほかのボットがコマンドを使うには、必ずこれらのリストのどれかが必要です。[チャットにいるほかのボット](/hermes/docs/user-guide/messaging/#other-bots-in-a-chat)を参照してください。

## 対話型 CLI のスラッシュコマンド {#interactive-cli-slash-commands}

CLI で `/` を入力すると、入力補完のメニューが開きます。組み込みコマンドは大文字と小文字を区別しません。

### セッション {#session}

| コマンド | 説明 |
|---------|-------------|
| `/new [name]`（別名: `/reset`） | 新しいセッションを始めます（セッション ID と履歴が新しくなります）。`[name]` を付けると、最初からセッションにタイトルが付きます。たとえば `/new my-experiment` なら `my-experiment` というタイトルのセッションが開くので、あとで `/resume` で探しやすくなります。末尾に `now`、`--yes`、`-y` を付けると、確認画面を出さずに実行します（例: `/reset now`、`/new --yes my-experiment`）。 |
| `/clear` | 画面を消して、新しいセッションを始めます |
| `/history` | 会話の履歴を表示します（`/timestamps` の設定が反映されます） |
| `/save <json\|md\|html> [filename] [redact]` | 今のセッションを、JSON のスナップショット、Markdown の書き起こし、または単体で開ける HTML ページとして書き出します（`markdown` と `snapshot` という別名も使えます）。`redact` を付けると、書き出す前に API キー、トークン、認証情報を消します。このオプションは、省略可能なファイル名よりも後ろ、つまり常に最後に置きます: `/save md notes.md redact`。セッションがリモートのマシンで動いていても、ファイルは利用者のマシンに保存されます（そのマシンの Hermes が古く、`session.export` に対応していない場合は、そのマシン側のホストに、決まった名前の JSON しか保存できません）。CLI と TUI では、`filename` は今いるディレクトリを基準に解釈されます。指定しなければ、`~/.hermes/sessions/saved/` に自動で名前が付いて保存されます。Desktop では保存ダイアログが開きます（`filename` を指定すると、その名前が入った状態で開きます）。引数なしの `/save` は、従来の CLI では使い方を表示し、TUI と Desktop では JSON で保存します。 |
| `/prompt`（別名: `/compose`） | 次のプロンプトを、入力欄ではなく `$EDITOR`（Markdown）で書きます。長いプロンプト、複数行にわたるプロンプト、書式を丁寧に整えたいプロンプトに便利です。 |
| `/retry` | 最後のメッセージをやり直します（エージェントにもう一度送ります） |
| `/undo` | ユーザーとアシスタントの最後のやり取りを取り消します |
| `/rewind [N \| fork N]` | **さかのぼり**（従来の CLI 用）。入力欄が空で待機中のときに `Esc`、`Esc` と押しても開けます（1 回目で `esc again to edit previous message` と表示されます）。自分のプロンプトと返信を見返せる画面が開き、最新のプロンプトが反転表示で選ばれた状態になります。`←`/`→`（`h`/`l`）でプロンプトを選び、`↑`/`↓`（`k`/`j`）と `PgUp`/`PgDn` でスクロールします。`Enter` を押すと、そのプロンプトが入力欄に戻り、書き直せます。書き直して送信すると、セッションはそのプロンプトの直前まで巻き戻り（それ以降のメッセージは `/undo` と同じくアーカイブされます）、新しい内容が送られます。`Esc Esc`、`Ctrl+C`、または空のまま送信して取りやめた場合は、何も消えません。`f` を押すと、巻き戻す代わりに分岐します。そのプロンプトより前の履歴だけを持つ新しいセッションができ、プロンプトは入力済み（未送信）の状態になります。元のセッションはそのまま残ります。`Esc` か `q` で閉じます。`/rewind N` はプロンプト N をすぐ書き直す画面にし、`/rewind fork N` はその直前で分岐します。 |
| `/title` | 今のセッションにタイトルを付けます（使い方: /title My Session Name） |
| `/compress [here [N] \| focus topic \| --preview]` | 会話のコンテキストを手動で圧縮します（記憶を書き出してから要約します）。`/compress here [N]` は、直近 N 回のやり取り（デフォルトは 2）をそのまま残し、それ以外をすべて要約します。どこから圧縮するかを自分で決められます。トピックを指定すると、全体を要約するときに残す内容をそのトピックに絞れます。`/compress --preview`（または `--dry-run`）は、会話を変えずに、何が圧縮されるかを表示します。 |
| `/rollback` | ファイルシステムのチェックポイントを一覧表示したり、復元したりします（使い方: /rollback [number]） |
| `/diff [staged\|all\|session] [--stat] [path...]` | 作業ディレクトリの git の変更を表示します。デフォルトでは、ステージしていない変更と、まだ追跡していないファイルを表示します。`staged` はコミット用にステージした内容、`all` は HEAD 以降のすべて、`session` は Hermes がここで変更した内容すべての累積の差分を表示します（残っている最も古いチェックポイントを基準にするので、チェックポイントを有効にしておく必要があります。`/rollback diff <N>` を補う機能です）。`--stat` を付けると、変更されたファイルの概要だけを表示します。パスを指定すると、差分をその範囲に絞ります。 |
| `/backup` | **CLI 専用。** 状態のスナップショットと、エージェントのアーカイブをまとめて扱うコマンドです: `snapshot`、`export`、`import`（下記）。引数なしの `/backup` は、この 3 つを一覧表示します。Desktop では、`/backup export [profile]` と `/backup import` を Desktop 独自のファイルダイアログで実行します。Desktop で引数なしの `/backup` や `/backup snapshot` を使うと、この 2 つの形式が表示されます。 |
| `/backup snapshot [create\|restore <id>\|prune]` | **CLI 専用。** Hermes の設定と状態のスナップショットを作ったり、復元したりします。`create [label]` でスナップショットを保存、`restore <id>` でその時点に戻し、`prune [N]` で古いスナップショットを削除します。引数なしなら一覧を表示します。従来の `hermes chat` で復元すると、まず手元で読み込み中の処理を閉じ、手元のゲートウェイの処理を終わらせます。それからオフラインで復元し、復元した履歴でつなぎ直します（スナップショットが今のセッションより古い場合は、新しいセッションを作ります）。多重化している 2 つ目以降のエージェントの場合は、ほかのエージェントを再起動せずに、そのエージェントだけを止めてから動かし直します。起動時に使ったエージェントを復元する場合は、ゲートウェイ全体の処理を終わらせます。データベースの復元では、ほかの処理を締め出すメンテナンス用の仕組みと、SQLite のバックアップの安全チェックがそのまま働きます。データベースをつかんだまま止められないプロセスがあれば、復元はできません。 |
| `/stop` | 実行中のターンを中断し、このセッションが動かしているバックグラウンドプロセスと、バックグラウンドのサブエージェントを終了します。メッセージングの `/stop` は、そのチャットのセッションに同じことをします。[メッセージングのスラッシュコマンド](#messaging-slash-commands)を参照してください。 |
| `/pause [reason \| off]` | 全体の緊急停止です。[`hermes pause`](/hermes/docs/reference/cli-commands/) をセッション内から使う形で、新しい cron、kanban、ゲートウェイの作業（CLI、TUI、Desktop のターンも含みます）を `/pause off` まで止めておきます。すでに動いている作業は普段どおり最後まで進み、止めている間もスラッシュコマンドは使えます。効果も表示される文言も、メッセージングのチャットで使った場合と同じです。 |
| `/discard <admission_id>` | ゲートウェイの再起動で失われたターンを、実行し直さずに破棄します。これで次のプロンプトを実行できるようになります。失われたターンのために止まったとき、Hermes がこの ID を表示します。破棄したターンは「中断」として記録されます。 |
| `/queue <prompt>`（別名: `/q`） | 次のターンで送るプロンプトを予約します（今のエージェントの応答は中断しません）。CLI では、引数なしの `/queue` で予約中の一覧を表示します。送られる前のプロンプトは、`/queue list`、`/queue edit N <new prompt>`、`/queue rm N`、`/queue move A B`、`/queue clear` で確認・整理できます。管理用の単語で始まるプロンプトをそのまま予約したいときは、`/queue add <prompt>` を使います。ゲートウェイのセッションでは、実行中に予約したプロンプトは、そのセッション用にゲートウェイが共有しているキューに入ります。`list`/`rm`/`edit`/`clear` は、そこに入っているプロンプトすべて（ほかのウィンドウから予約したものも含みます）が対象です。ゲートウェイが持っているプロンプトは順番どおりに実行されるため、`move` では動かせません。予約したコマンドとプロンプトは、予約した順に実行されます。`/clear` などのコマンドの後に予約したプロンプトは、そのコマンドの実行が終わるまで、このターミナルで待機します。 |
| `/steer <prompt>` | 実行中のエージェントに、**次のツール呼び出しの後で**届くメモを差し込みます。中断も、新しいユーザーターンも起きません。今のツールが終わると、その結果にメモの文章が付け足されます。ツール呼び出しの流れを止めずに、エージェントへ新しい情報を渡せます。作業の途中で方向を少し修正したいときに使います（例: エージェントがテストを実行している最中に「auth モジュールに集中して」と伝える）。 |
| `/goal <text>` | Hermes が複数のターンにわたって取り組み続ける目標を設定します。Ralph ループを Hermes なりに取り入れたものです。各ターンの後に補助の判定モデルが目標を達成したかを判断し、まだなら Hermes が自動で作業を続けます。サブコマンド: `/goal status`、`/goal show`（完了条件の取り決めを表示）、`/goal pause`、`/goal resume [N]` / `/goal continue [N]`（一時停止の後に、N ターンの新しい回を開始します。数を省くと、その目標に設定されている上限をもう一度使います）、`/goal clear`。`/goal draft <text>` は、完了条件の取り決めを下書きして設定します。条件の追加: `/goal add <criterion>`、`/goal subgoals`（一覧）、`/goal remove <N>`、`/goal remove all`。`/goal gate add <cmd>` は、先に合格しなければならない品質チェックを追加します。`/goal wait <pid>` は、バックグラウンドのプロセスが終わるまでループを待機させ、`/goal unwait` で再開します。目標の文章が操作用の単語で始まる場合は、`/goal -- <text>` を使ってください。デフォルトの上限は 250 ターンです（`goals.max_turns`）。ユーザーが自分でメッセージを送ると、そちらが自動継続より優先されます。目標の状態は `/resume` の後も引き継がれます。詳しい手順は[継続的な目標](/hermes/docs/user-guide/features/goals/)を参照してください。 |
| `/loop [interval] <prompt> [--times N] [--forever] [--later] [--until <condition>]` | **このセッションで**、プロンプト（または別のスラッシュコマンド）を一定の間隔で繰り返し実行します。間隔は固定でも（`/loop 5m check the deploy`。`1.5h`、`10min`、`2hours`、`1d` のような書き方も使えます）、指定しなければエージェントが自分で間隔を決めることもできます。`--times N` で実行回数の上限を決めます（デフォルトの上限は 100 回で、`loops.max_ticks` で変えられます）。`--forever` を付けると上限がなくなります。`--later` を付けると、1 回目はすぐではなく 1 間隔後に実行します。`--until <condition>` を付けると、条件を満たしたと補助の判定モデルが判断した時点でループを止めます。`/loop 10m <prompt> --later --forever` は、以前の `/heartbeat every 10m <prompt>` にあたります。サブコマンド: `/loop status`、`/loop pause`、`/loop resume`、`/loop stop`（または `off`）。[ループ](/hermes/docs/user-guide/features/loops/)を参照してください。 |
| `/refine [focus]` | 記憶とスキルの自己改善のための見直しを、ターン後に自動で始まるのを待たずに、**今すぐ**バックグラウンドで実行します。重点を書き添えると、見直しの方向を指定できます（例: `/refine save the deploy workflow as a skill`）。会話のスナップショットを使って、別に分けたバックグラウンドの処理で動くため、今のセッションとプロンプトキャッシュには影響しません。終わると結果が報告されます。 |
| `/review [instructions]` | すべての権限を持つ、独立したレビュー役のサブエージェントを起動し、直前まで話していた作業を見直させます。対象は、直近 10 件のチャットメッセージで触れた PR、コード、ドキュメントなど、どんな成果物でもかまいません。サブエージェントはバックグラウンドで調べ（PR を開き、差分を読み、コードを実行します）、レビューの全文は「バックグラウンドのサブエージェントの完了」としてこのセッションに戻ってきます。メインのエージェントは、その内容をもとに対応できます。レビュー専用のモデルを使いたい場合は、config.yaml の `auxiliary.review` で指定します（デフォルトはメインのモデルです）。[サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/#the-review-command)を参照してください。 |
| `/moa <prompt>` | プロンプトを 1 つだけ、デフォルトの [Mixture of Agents](/hermes/docs/user-guide/features/mixture-of-agents/) プリセットで実行し、終わったら今のモデルに戻します。その 1 回だけなので、セッションのモデルは変わりません。 |
| `/resume [name\|id\|number]` | 以前の会話に戻るには、このコマンドを使います。引数なしの `/resume` は、最近のセッションを一覧表示します（従来の CLI では番号付きの表が出るので、番号を入力します。TUI ではセッションの切り替え画面が開きます）。`/resume <name, id or number>` で、そのセッションに切り替えます。TUI では、`/resume new` で別のセッションをすぐに始められます。従来の CLI では、ターンの実行中は使えません。CLI は 1 つのエージェントを複数のセッションで使い回しているので、途中で切り替えると、実行中のターンの残りが別のセッションに記録されてしまうためです。 |
| `/redraw` | 画面全体を描き直します（tmux のサイズ変更で表示がずれたときや、マウスで選択した跡が残ったときなどに使います） |
| `/status` | セッションの情報を表示します。モデル、プロバイダー、エージェント、セッション ID、作業ディレクトリ、タイトル、作成・更新日時、トークンの合計、エージェントが実行中かどうかに続けて、手元で作る**セッションのまとめ**欄が出ます。まとめには、最近のユーザーとアシスタントのターン数、ツール結果の数、よく使ったツール、最近触ったファイル、最新のユーザーのプロンプト、最新のアシスタントの返信が含まれます。まとめはメモリ上の会話から手元で計算するので、LLM は呼び出さず、プロンプトキャッシュにも影響しません。Docker のエグレスプロキシが有効、または設定済みの場合は、その状態欄も続けて出ます。状態欄には、有効・設定済み・実行中かどうか、認証情報の出どころ、トークンの対応付け、プロキシの対象外になっているプロバイダー、次に取るべき対処が表示されます。 |
| `/context [all]`（別名: `/ctx`） | コンテキストウィンドウの内訳を、図で見られるように表示します。CLI/TUI では、5×20 のマス目（1 マスがモデルのウィンドウの約 1%）と、項目ごとの推定値の表を、空き容量と並べて表示します。項目は、システムプロンプト、ツールの定義、ルール、スキルの索引、MCP、サブエージェント、記憶、会話です。メッセージングプラットフォームでは、使用量のゲージ、自動圧縮が始まるしきい値と残りの余裕、圧縮の統計、これまでの累積の処理量、同じ項目の表を、プレーンテキストで表示します。CLI、メッセージングプラットフォーム、計算用ホストで動く TUI/Desktop のセッションでは、最後にファイルごとの**コンテキストファイル**一覧（.hermes.md、つながった AGENTS.md、CLAUDE.md、.cursorrules と .cursor/rules/*.mdc、SOUL.md）が出ます。ファイルごとに、推定トークン数と次の状態がわかります: 読み込まれた、`context_file_max_chars` を超えたため切り詰められた、優先度の高い種類のコンテキストに隠れた、インジェクションの検査で止められた、空または読み取れない、プロジェクトの外（または保護されたファイル）を指しているため飛ばされた、インストール先のツリーを守る仕組みで除外された。「なぜ CLAUDE.md が無視されるのか」という疑問は、ここで解決できます。`/context all` を使うと、スキルごととツールセットごとのコストの一覧が加わります（スキルは索引に載せるコストと SKILL.md を読み込むコスト、ツールセットはスキーマのトークン数）。読み取りだけで、手元で計算するため、LLM は呼び出さず、プロンプトキャッシュにも影響しません。 |
| `/agents`（別名: `/tasks`） | 今のセッション全体で、動いているエージェントと実行中のタスクを表示します。 |
| `/bg <prompt>` | プロンプトを、別のバックグラウンドセッションで実行します。エージェントはそのプロンプトを独立して処理するので、今のセッションはほかの作業に使えます。タスクが終わると、結果がパネルに表示されます。[CLI のバックグラウンドセッション](/hermes/docs/user-guide/cli/#background-sessions)を参照してください。 |
| `/btw <question>` | **今の会話について**、会話を止めずにちょっとした質問をします。補助の LLM を 1 回だけ呼び出し、書き起こしの読み取り専用のスナップショットをもとに答えます。今のセッションの履歴とプロンプトキャッシュには影響せず、実行中のターンもそのまま続きます。まっさらなコンテキストで別の作業をさせたい場合は、`/bg` を使ってください。 |
| `/branch [--here] [name]`（別名: `/fork`） | 今のセッションから、独立したコピーを分岐させます（別の進め方を試せます）。Discord、Telegram、Slack、Matrix では、分岐は**隣に新しく作るスレッド**で開き、今のチャットは元のセッションのままです。`--here` を付けると、今のチャットのほうを分岐先に切り替えます（#66023 より前の動き方です）。CLI と、スレッドのないプラットフォームでは、常にその場で分岐します。従来の CLI では、`/handoff` と同じくターンの途中では使えません。今の応答が終わるのを待ってから、もう一度実行してください。 |
| `/worktree [new [--anyway] [name]\|list\|prune [--dry-run]]` | **CLI 専用。** セッションの途中で、作業を切り分けるための git の worktree を確認したり、作ったり、整理したりします（Copilot CLI の `/worktree new` を参考にしています）。引数なしの `/worktree` は、今使っている worktree を表示します。`/worktree list` は、リポジトリにある worktree を一覧表示します。`/worktree prune` は、消しても安全な（未コミットの変更が無く、マージ済みの）worktree と、完全にマージされたローカルブランチを削除します。このセッションが使っている worktree は決して削除しません。`--dry-run` を付けると、何が削除されるかを事前に確認できます。`/worktree new [name]` は、`.worktrees/` の下に worktree を作り（取得し直したリモートの最新の状態から分岐し、`worktree_sync` の設定に従います）、セッションのターミナルとファイル操作のツールがそこで動くように切り替えます。ディスクの空きがほとんど無いときは作成を拒否しますが（`worktree_min_free_gb` を参照）、`--anyway` を付ければそのまま作成します。名前を付けた場合はその名前（`hermes/<name>` ブランチ）を使い、付けなかった場合は `hermes-<id>` というランダムな名前になります。終了するときに、コミットしていない変更やプッシュしていないコミットが残っていると、残すか、アーカイブするか、削除するかを尋ねられます。`hermes -w` と同じ流れです。[Git の worktree](/hermes/docs/user-guide/git-worktrees/)を参照してください。 |
| `/handoff <platform>` | **CLI 専用。** 今のセッションを、メッセージングプラットフォーム（Telegram、Discord、Slack、WhatsApp、Signal、Matrix）に引き継ぎます。ゲートウェイがすぐに受け取り、スレッドがあるプラットフォーム（Telegram のトピック、Discord のテキストチャンネルのスレッド、Slack と Matrix のメッセージから始まるスレッド）では新しいスレッドを作ります。引き継ぎ先を CLI の session_id に結び付け直すので、誰の発言かを区別した書き起こしがすべて引き継がれます。さらに、エージェントが新しい場所で作業していると確かめられるよう、ユーザーのターンを擬似的に作って送ります。引き継ぎがうまくいくと、CLI は `/resume` の案内を表示して終了します。手元ではいつでも `/resume <title>` で再開できます。ターンの途中では使えません。ゲートウェイが動いていて、引き継ぎ先のプラットフォームにホームチャンネルが設定されている必要があります（引き継ぎ先のチャットで `/sethome` を実行します）。[プラットフォーム間の引き継ぎ](/hermes/docs/user-guide/sessions/#cross-platform-handoff)を参照してください。 |
| `/journey [list\|delete <id>\|edit <id>]`（別名: `/learning`、`/memory-graph`） | 身につけたスキルと記憶を、学習の歩みとして時系列で表示します。従来の CLI、TUI の重ね表示、デスクトップアプリ（Star Map パネル）で使えます。メッセージングプラットフォームでは使えません。[学習の歩み](/hermes/docs/user-guide/features/memory/#learning-journey-journey)を参照してください。 |

### 設定 {#configuration}

| コマンド | 説明 |
|---------|-------------|
| `/config` | 今の設定を表示します |
| `/model [model-name]` | 今のモデルを表示したり、変更したりします。使える形式: `/model claude-sonnet-4`、`/model provider:model`（プロバイダーを切り替え）、`/model custom:model`（カスタムエンドポイント）、`/model custom:name:model`（名前付きのカスタムプロバイダー）、`/model custom`（エンドポイントから自動で検出）、OpenRouter のアカウントのプリセット（`/model @preset/<slug>` または `/model <model>@preset/<slug>`。プリセットはアカウントごとのものなので、公開モデル一覧に載っているかの確認は行いません）、自分で決めた別名（`/model fav`、`/model grok`。[カスタムモデルの別名](#custom-model-aliases)を参照）。フラグ: `--global` は変更を config.yaml に保存します。`--session` はこのセッションだけに限ります。`--once` は次のターンだけに使います。`--refresh` はプロバイダーのモデル一覧を取り直します。`--provider <name>` はバックエンドを切り替えます（`--global` を付けなければ、このセッションだけです）。`--reasoning <level>` は、推論の強さ（`none`、`minimal` … `ultra`）を、モデルの選択と同時に、同じ範囲で設定します。`/model --runtime [auto\|codex_app_server\|on\|off]` は、オプションの [Codex app-server ランタイム](/hermes/docs/user-guide/features/codex-app-server-runtime/)を使うかを切り替えます。対象は OpenAI/Codex のモデルと、`~/.codex/config.toml` にも定義されている名前付きのカスタムプロバイダーです。`auto`（デフォルト）は Hermes 標準の chat completions を使います。`codex_app_server` は、対象になるターンを `codex app-server` のサブプロセスに任せ、ネイティブのシェル、apply_patch、ChatGPT のサブスクリプションでの認証、移行済みの Codex プラグインを使えるようにします。切り替えは次のセッションから有効になります。`/model reset`（フラグなし）は、このセッションで選んだモデルを取り消し、会話を残したまま `config.yaml` のモデルに戻します。`/model <name>` とだけ入力した場合は、`model.persist_switch_by_default: true` を設定していない限り、このセッションだけの変更です。ただし、`model.default`/`model.provider` がまだ設定されていない場合は、エージェントにちゃんとしたデフォルトができるよう、最初に選んだモデルが保存されます。デスクトップの入力欄にあるモデルの選択にも、同じルールが使われます。**対話型の選択画面:** 引数なしで `/model` を実行すると、プロバイダー→モデルの順に選ぶ画面が開きます。モデル一覧では、**文字を入力するとあいまい検索でモデルを絞り込めます**（例: `grok` と入力すると、合うモデルだけが残ります）。Backspace で絞り込みの文字を消し、Esc で絞り込みを解除します（絞り込んでいなければ画面を閉じます）。最後には必ず 1 つの具体的なモデルが選ばれます。絞り込みは一覧を狭めるだけで、勝手に推測して選ぶことはありません。モデルを選んだ後の 3 つ目の手順では、そのモデルの推論の強さを選べます（**Keep current effort** を選べば今のままです）。カタログ上、その経路で推論の強さを調整できない場合、この手順は飛ばされます。**注意:** `/model` で切り替えられるのは、すでに設定してあるプロバイダーの間だけです。新しいプロバイダーを追加するには、セッションを終えて、ターミナルから `hermes model` を実行してください。**料金についての注意:** 会話の途中でモデルを切り替えると、プロンプトキャッシュがリセットされます。キャッシュのキーにはモデルが含まれるため、次のターンでは会話全体を、約 75% 割引になるキャッシュの料金ではなく、通常の入力料金で読み直します。仕様どおりで避けられませんが、長いセッションでは覚えておくとよいでしょう。 |
| `/personality` | あらかじめ用意された性格を設定します。`/personality none`（または `default` / `neutral`）で設定を外し、基本の振る舞いに戻ります。 |
| `/verbose [off\|new\|all\|verbose]` | 「どこまで詳しく表示するか」をまとめて決めるコマンドです。引数なしの `/verbose` は、ツールの進み具合の表示を off → new → all → verbose の順に切り替えます。モード名を付けると、そのモードになります。`/verbose focus [on\|off\|status]` は、**フォーカス表示**のオン・オフを切り替えます。これは表示だけを減らすモードで、自分のプロンプトと最終的な応答だけが表示されます。オンにすると、ツールの進み具合の表示が `off` になり、それまでのモードが記録されます。`/verbose focus off` で元のモードに戻ります。フォーカス表示中は、各ターンの最後に薄い色で戻し方の案内（`⋯ 7 tool lines hidden · /verbose focus off to show`）が出て、ステータスバーには `◉ focus` のバッジが表示され続けます。モデルに送る内容は何も変わりません。詳細は隠すだけで、捨てるわけではありません。TUI では、`/verbose details [...]` と `/verbose density [...]` で、詳細表示と表示の密度のモードを設定できます。設定を変えれば、[メッセージングでも使えるようになります](#notes)。 |
| `/fast [normal\|fast\|auto\|cold\|ultrafast\|status] [--global]` | 高速モード（OpenAI Priority Processing / Anthropic Fast Mode）です。`fast` はすべてのリクエストに使います。`auto` は、各ターンの最初の `agent.fast_auto_seconds`（デフォルトは 60 秒）以内のリクエストだけに使います。`cold` は、同じ時間枠をセッションの最初のターンだけに使います。`ultrafast`（短縮形は `ultra`）は OpenAI Ultrafast で、対応している OpenAI のモデルでだけ選べます。デフォルトは `normal`（オフ）です。変更はそのセッションに適用されます。`config.yaml` に保存するには `--global` を付けます。[高速モード](/hermes/docs/user-guide/configuration/#fast-mode)を参照してください。 |
| `/reasoning [level\|show\|hide\|full\|clamp] [--global]` | 推論の強さと、推論の表示を管理します。強さには `none` / `minimal` / `low` / `medium` / `high` / `xhigh` / `max` / `ultra` があります。`show` / `hide`（または `on` / `off`）で推論を表示するかを切り替え、`full` と `clamp` で推論の見せ方を調整します。`--global` を付けると、強さを設定に保存します。 |
| `/skin` | 画面のスキン（テーマ）を表示したり、変更したりします |
| `/backup export [profile] [-o out.tar.gz]` | **CLI 専用。** エージェントを、人に渡しやすい `.tar.gz` にまとめます。中身は、スキル、記憶、ペルソナ、cron、プラグイン、設定、そして（デスクトップから実行した場合は）テーマとレイアウトです。認証情報（`auth.json`、`.env`）は取り除かれます。デフォルトでは、今使っているエージェントを、デフォルトの Hermes ホームの下の `profile-exports/<name>-<timestamp>.tar.gz` に書き出します。そこに書き出せないときの代わりのパスは、[エージェントの書き出し](/hermes/docs/reference/profile-commands/)を参照してください。`hermes profile export` と同じアーカイブです。バージョンを管理して、あとから更新もできる形で共有したい場合は、代わりに[エージェントの配布](/hermes/docs/user-guide/profile-distributions/)を使ってください。 |
| `/backup import <archive.tar.gz> [--name <name>]` | **CLI 専用。** エージェントのアーカイブを、新しいエージェントとしてインストールします。`--name` を指定しなければ、名前はアーカイブから決まります。既存のエージェントは上書きせず、`default` という名前で取り込むこともできません。その名前がまだ使われていなければ、シェル用のラッパーも作ります。[エージェントのファイルを書き出す・取り込む](/hermes/docs/user-guide/profile-distributions/#export-and-import-a-profile-file)を参照してください。 |
| `/statusbar`（別名: `/sb`） | コンテキストとモデルを表示するステータスバーの表示・非表示を切り替えます。`/statusbar battery [on\|off\|status]` は、色分けしたバッテリー残量を、ステータスバーの先頭に表示するかを切り替えます（デフォルトはオフです。バッテリーのない端末では何も起きません）。`/statusbar indicator [kaomoji\|emoji\|unicode\|ascii]`（CLI 専用）は、TUI で処理中に出る表示のスタイルを選びます。 |
| `/voice [on\|off\|tts\|status]` | CLI の音声モードと、応答の読み上げを切り替えます。録音には `voice.record_key`（デフォルト: `Ctrl+B`）を使います。 |
| `/yolo [on\|off]` | YOLO モードを切り替えます。オンにすると、危険なコマンドを実行する前の承認の確認がすべて出なくなります。 |
| `/approvals [manual\|smart\|off\|preapproved]` | 危険なコマンドをどう承認するかのモード（保存される設定）を表示したり、設定したりします。`preapproved` はこのチャットだけに適用されます。承認の確認はその場で拒否され、一覧に残ります（[事前承認済みのものだけを許すチャット](/hermes/docs/user-guide/security/#preapproved-only-chats-approvals-preapproved)を参照してください）。 |
| `/footer [on\|off\|status]` | 最終的な返信の下に、ゲートウェイの実行時の情報（モデル、コンテキストの使用率、cwd）を付けるかを切り替えます。 |
| `/busy [queue\|steer\|interrupt\|status]` | Hermes の作業中にメッセージを送ったときの扱いを決めます。新しいメッセージを予約するか、ターンの途中で方向修正として差し込むか、すぐに中断するかを選べます。CLI とメッセージングのゲートウェイで使えます。 |
| `/autoprune [on\|off\|later\|status]` | 終わった古いセッションを自動で削除するかを決めます（デフォルトはオフ）。`state.db` のあるディスクの空きが少なくなると、Hermes が一度だけ尋ねます。`on`/`off` は `sessions.auto_prune` に保存され、それ以降は尋ねられません。`later` を選ぶと、1 週間後にもう一度知らせます。CLI、TUI、Desktop、メッセージングのゲートウェイで使えます（Slack では `/hermes autoprune`）。 |
| `/timestamps [on\|off\|status]` | CLI 専用: メッセージと `/history` に `[HH:MM]` の時刻を表示するかを切り替えます。 |
| `/wake [on\|off\|status]` | CLI 専用: 「Hey Hermes」という呼びかけで起動する機能の待ち受けを切り替えます。 |

### ツールとスキル {#tools--skills}

| コマンド | 説明 |
|---------|-------------|
| `/tools [list\|disable\|enable] [name...]` | ツールを管理します。使えるツールを一覧表示したり、今のセッションで特定のツールを無効・有効にしたりできます。ツールを無効にすると、そのツールはエージェントのツールセットから外れ、セッションがリセットされます。 |
| `/mcp` | CLI 専用: MCP サーバーを対話形式で選べる画面を開きます。設定済みの MCP サーバーやプラグインの MCP サーバーを確認したり、個々のツールをその場でオン・オフしたり（つなぎ直しは一切発生しません）、つなぎ直したり、有効・無効を切り替えたり、OAuth サーバーの認証や認証解除をしたりできます。 |
| `/toolsets` | 使えるツールセットを一覧表示します |
| `/browser [connect\|disconnect\|status]` | 手元の Chromium 系ブラウザーとの CDP 接続を管理します。`connect` は、起動中の Chrome、Brave、Chromium、Edge にブラウザー操作のツールをつなぎます（デフォルト: `http://127.0.0.1:9222`）。`disconnect` は接続を切ります。`status` は今の接続状態を表示します。デバッガーが見つからない場合は、対応する Chromium 系ブラウザーを自動で起動します。 |
| `/skills` | オンラインのレジストリから、スキルを検索、インストール、確認、管理します。エージェントによるスキルの書き込みを承認制にしている場合は、ここで確認します: `/skills pending`、`/skills diff <id>`、`/skills approve <id>`、`/skills reject <id>`、`/skills approval on\|off`。[エージェントによるスキルの書き込みを承認制にする](/hermes/docs/user-guide/features/skills/#gating-agent-skill-writes-skillswrite_approval)を参照してください。 |
| `/memory [pending\|approve\|reject\|approval] [id\|all\|on\|off]` | 書き込みの承認制（`memory.write_approval`）で保留になっている記憶の書き込みを確認します。承認は `/memory approve <id\|all>`、却下は `/memory reject <id\|all>` で行い、承認制のオン・オフは `/memory approval on\|off` で切り替えます。[記憶の書き込みを管理する](/hermes/docs/user-guide/features/memory/#controlling-memory-writes-write_approval)を参照してください。 |
| `/bundles` | 設定済みのスキルバンドルを一覧表示します。スキルバンドルは、複数のスキルを一度に読み込む `/<name>` 形式のスラッシュコマンドの別名です。`~/.hermes/config.yaml` の `bundles:` で設定します。[スキルバンドル](/hermes/docs/user-guide/features/skills/#skill-bundles)を参照してください。 |
| `/learn <what to learn from>` | 指定したものから、繰り返し使えるスキルを作ります。ディレクトリ、URL、ついさっきエージェントに手順を見せたワークフロー、貼り付けたメモなど、何でもかまいません。決まった形はなく、エージェントが自分のツールで材料を集め、Hermes のスキル作成の基準に沿って `SKILL.md` を書きます。CLI、メッセージングのゲートウェイ、TUI、ダッシュボードの Skills ページで使えます。 |
| `/plan [task]` | 今のワークスペースの `.hermes/plans/` に、Markdown で実装計画を書き出します。計画を立てるだけで、実行はしません。引数がなければ、会話の内容から何をするかを判断します。（以前は同梱の `plan` スキルでしたが、Telegram/Discord のコマンドメニューの数の上限で外れてしまわないよう、組み込みになりました。） |
| `/init [notes]` | リポジトリを調べて、プロジェクト向けの指示書 `AGENTS.md` を作ったり、更新したりします（Codex の `/init` を移植したものです）。エージェントが読み取り専用のツールで、マニフェスト、ディレクトリ構成、ツールチェーンの設定を調べ、簡潔な `AGENTS.md` を書きます。すでにある場合は、あなたが書いた内容を残したまま更新します。メモを付けると、どこに重点を置くかを指定できます。CLI、メッセージングのゲートウェイ、TUI で使えます。 |
| `/cron` | 予定したタスクを管理します（一覧、追加・作成、編集、一時停止、再開、実行、削除） |
| `/suggestions [accept\|dismiss N\|catalog\|clear]`（別名: `/suggest`） | 自動化の提案を確認します。`/suggestions` で保留中の提案を一覧表示し、`/suggestions accept <id>` で提案された自動化を作ります。`/suggestions dismiss <id>` は提案を断り、`/suggestions catalog` は手始めに使える厳選の自動化を追加し、`/suggestions clear` は対応済みの提案の記録を消します。受け入れて作ったジョブの結果は、今使っている場所に届きます。 |
| `/blueprint [name] [slot=value ...]`（別名: `/bp`） | テンプレート（ブループリント）から自動化を設定します。引数なしの `/blueprint` はカタログを一覧表示します。`/blueprint <name>` は、次のエージェントのターンで、必要な項目を順に尋ねながら埋めていく流れを始めます。`/blueprint <name> slot=value ...` は、その場でジョブを作ります。 |
| `/curator` | バックグラウンドでスキルを手入れします: `status`、`run`、`pin`、`archive`。[Curator](/hermes/docs/user-guide/features/curator/)を参照してください。 |
| `/kanban <action>` | 複数のエージェントとプロジェクトで共同作業するためのボードを、チャットから離れずに操作します。`hermes kanban` の機能をすべて使えます: `/kanban list`、`/kanban show t_abc`、`/kanban create "title" --assignee X`、`/kanban comment t_abc "text"`、`/kanban unblock t_abc`、`/kanban dispatch` など。複数のボードにも対応しています: `/kanban boards list`、`/kanban boards create <slug>`、`/kanban boards switch <slug>`、`/kanban --board <slug> <action>`。[Kanban のスラッシュコマンド](/hermes/docs/user-guide/features/kanban/#kanban-slash-command)を参照してください。 |
| `/connectors` | TUI 専用。コネクターのアカウント一覧を開きます。1 アカウントにつき 1 行で、`app · name · status` の形で表示されます。キー操作: ↑/↓ で選択。`r` で名前を変更（その場で入力し、Enter で保存、Esc で取り消し）。`a` で別のアカウントを追加（アプリを選び、名前を入力してから、リンクを開きます）。`c` で選んだアカウントをつなぎ直し（失敗、期限切れ、取り消し、非アクティブなど、直す必要があるときだけ出ます）。`x` で削除（確認があります）。Tab で、使わなくなったアカウントの表示・非表示を切り替え。Esc か `q` で閉じます。[複数のコネクターアカウント](/hermes/docs/user-guide/features/tool-gateway/#multiple-connector-accounts)を参照してください。 |
| `/reload [mcp\|skills]` | 引数なしの `/reload` は、`.env` の変数を実行中のセッションに読み込み直します（再起動しなくても、新しい API キーが使えるようになります）。`/reload mcp` は、config.yaml から MCP サーバーを読み込み直し、どのツールが使えるかを確かめ直します（セッションの途中で用意した認証情報やデーモンが反映されます）。プロンプトキャッシュが無効になるため、実行前に確認があります（Approve Once / Always Approve / Cancel）。`/reload skills` は、`~/.hermes/skills/` を調べ直し、新しくインストールしたスキルや削除したスキルを反映します。 |
| `/plugins [update\|auto-update [on\|off]]` | インストール済みのプラグインと、その状態を一覧表示します。`update` は、更新のあるプラグインをすべて更新します。`auto-update` は、プラグインを自動で更新するかを表示・設定します |
| `/pet [toggle\|list\|scale <n>\|hatch <description>\|<slug>]` | [petdex](/hermes/docs/user-guide/features/pets/) のマスコットを表示したり、新しく迎えたりします。`/pet` はペインの表示・非表示を切り替え、`/pet list` はインストール済みのペットを表示し、`/pet <slug>` は指定したペットを迎えます。`/pet scale <n>` は、すべての画面でペットの大きさを変えます（`display.pet.scale` として保存されます）。`/pet hatch <description>` は、設定済みの画像生成のバックエンド（OpenRouter / Nous Portal）を使い、文章で書いた説明からまったく新しい petdex のペットを作ります。 |

### 情報 {#info}

| コマンド | 説明 |
|---------|-------------|
| `/help` | 使えるコマンドを、種類ごとに分けて表示します。デフォルトでは主なコマンドを表示し、スキルのコマンドは件数だけを 1 行で示します。`/help skills` でスキルのコマンドをすべて一覧表示し、`/help <text>` で、その文字を含むコマンド（と、合うスキル）に絞り込みます。 |
| `/palette` | あいまい検索ができるコマンドパレットを開きます（**Ctrl+P** でも開けます）。文字を入力するとコマンドとスキルをすべて対象に絞り込めます。↑/↓ で移動し、Enter で選んだコマンドを入力欄に入れ（自動で実行はしません）、Esc で取り消します。コマンド名が合うものほど上に並ぶので、短い入力でも狙ったコマンドを見つけやすくなっています。 |
| `/version` | Hermes Agent のバージョン、ビルド、環境の情報を表示します。 |
| `/whoami` | 自分がスラッシュコマンドをどこまで使えるか（admin / user）を表示します。 |
| `/usage [reset [--force]]` | トークンの使用量とセッションの経過時間を表示します。使っているプロバイダーが対応していれば、**アカウントの上限**欄も表示されます。この欄には、残りの利用枠、クレジット、プランの使用量が、プロバイダーの API からその場で取得して表示されます。`openai-codex` では、`/usage reset` で、ためてある ChatGPT の利用上限リセットを使えます。上限に達していないうちは Hermes が拒否しますが、`--force` を付ければ使えます。 |
| `/billing [topup\|upgrade]` | Nous の残高とプランを扱います。`/billing topup` は残高を表示し、ポータルで支払いを管理できるようにします。`/billing upgrade` は今のプランを表示し、ブラウザーで変更できるようにします。 |
| `/login` | Nous アカウントでサインインします。ターンとは別に処理されます。同意用のリンクとコードがセッションに届き、ブラウザーで承認するとサインインが完了します。 |
| `/insights` | 使用状況の分析を表示します（過去 30 日間） |
| `/update` | Hermes Agent を最新のバージョンに更新します。 |
| `/platforms [list\|pause <name>\|resume <name>]` | 引数なしの `/platforms`（または `list`）は、どこで実行してもメッセージングプラットフォームの状態を表示します。チャットでは、`pause <name>` で、すでに失敗しているアダプターのつなぎ直しを止め、`resume <name>` でつなぎ直しを再開させます。どちらも、接続できているアダプターには何もしません。CLI と TUI で `pause`/`resume` を使うと、メッセージングのチャットで使うよう案内されます。 |
| `/paste` | クリップボードの画像を添付します |
| `/copy [number]` | アシスタントの最後の応答をクリップボードにコピーします（番号を付けると、最後から N 番目の応答）。CLI 専用です。 |
| `/image <path>` | 手元の画像ファイルを、次のプロンプトに添付します。 |
| `/debug [upload\|nous upload\|local]` | デバッグ用のレポートを扱います。引数なしの `/debug` はプライバシーについての案内を表示するだけで、何もアップロードしません。`/debug upload` は公開の貼り付けサービスにアップロードし、共有用のリンクを返します。`/debug nous upload` は Nous 社内のストレージにアップロードします（従来の CLI 専用です。メッセージング、TUI、デスクトップアプリでは使えず、代わりに `hermes debug share --nous` か Desktop の Send diagnostics が案内されます）。`/debug local` は、アップロードせずにレポートを表示します。メッセージングでも使えます。 |
| `/update` | Hermes Agent を最新のバージョンに更新します。 |
| `/profile` | 今使っているエージェントの名前と、ホームディレクトリを表示します |

### 終了 {#exit}

| コマンド | 説明 |
|---------|-------------|
| `/quit` | CLI を終了します（`/exit` でも終了できます）。 |

### 動的な CLI スラッシュコマンド {#dynamic-cli-slash-commands}

| コマンド | 説明 |
|---------|-------------|
| `/<skill-name>` | インストール済みのスキルを、必要なときに呼び出せるコマンドとして読み込みます。例: `/youtube-content`、`/github`、`/pdf`。 |
| `/skills ...` | レジストリと、公式のオプションスキルのカタログから、スキルを検索、閲覧、確認、インストール、監査、公開、設定します。 |

### クイックコマンド {#quick-commands}

クイックコマンドを自分で定義すると、短いスラッシュコマンドに、シェルコマンドや別のスラッシュコマンドを割り当てられます。設定は `~/.hermes/config.yaml` に書きます:

```yaml
quick_commands:
  status:
    type: exec
    command: systemctl status hermes-agent
  deploy:
    type: exec
    command: scripts/deploy.sh
  inbox:
    type: alias
    target: /gmail unread
```

設定したら、CLI やメッセージングプラットフォームで `/status`、`/deploy`、`/inbox` と入力します。クイックコマンドは実行するときに解釈されるため、組み込みの入力補完やヘルプの表には出ない場合があります。

決まった文章を送るだけのプロンプトの短縮形は、クイックコマンドとしては作れません。長いプロンプトを繰り返し使いたい場合はスキルにするか、`type: alias` で既存のスラッシュコマンドを呼び出すようにしてください。

### カスタムモデルの別名 {#custom-model-aliases}

よく使うモデルに自分で短い名前を付けておくと、実行中のセッションでは `/model <alias>`、起動時には `hermes chat --model <alias>` で呼び出せます。メッセージングプラットフォームからも使えます。どの方法でも、このセッションだけの切り替え（デフォルト）でも `--global` での切り替えでも、別名は同じように働きます。

設定の書き方は 2 通りあります:

**完全な書き方**: モデル、プロバイダー、必要ならベース URL まで、正確に指定します。`~/.hermes/config.yaml` に書きます:

```yaml
model_aliases:
  fav:
    model: claude-sonnet-4.6
    provider: anthropic
  grok:
    model: grok-4
    provider: x-ai
  ollama-qwen:
    model: qwen3-coder:30b
    provider: custom
    base_url: http://localhost:11434/v1
  theta:
    model: theta-1
    provider: custom
    base_url: https://theta.example.com/v1
    key_env: THETA_API_KEY        # or: api_key: "${THETA_API_KEY}"
```

独自の `base_url` を持つ別名には、そのエンドポイント用の認証情報を、
`api_key`（値をそのまま書くか、`"${VAR}"` の形で参照）か `key_env`（環境変数の名前）で
持たせられます。両方を設定した場合は `api_key` が使われます。どちらも設定しない場合、キーは別名の**ホスト**をもとに
決まり、切り替える前に使っていたプロバイダーのキーが引き継がれることはありません。

**短い書き方**: `provider/model` を 1 つの文字列で書きます。YAML を編集しなくても、シェルから設定できます:

```bash
hermes config set model.aliases.fav anthropic/claude-opus-4.6
hermes config set model.aliases.grok x-ai/grok-4
```

設定したら、チャットで次のように使います:

```
/model fav            # session-only
/model grok --global  # also persists current-model change to config.yaml
```

自分で付けた別名は、組み込みの短い名前よりも優先されます。そのため、別名を `sonnet`、`kimi`、`opus` などにすると、組み込みの名前は使えなくなります。別名は大文字と小文字を区別しません。

### 別名の解釈 {#alias-resolution}

コマンドは、先頭の数文字だけでも入力できます。`/h` と入力すると `/help`、`/mod` と入力すると `/model` として扱われます。先頭の文字が複数のコマンドに当てはまる場合は、レジストリで先に並んでいるコマンドが使われます。コマンド名を最後まで入力した場合と、登録済みの別名を入力した場合は、先頭一致よりも常に優先されます。

## メッセージングのスラッシュコマンド {#messaging-slash-commands}

> **Slack のスレッドでのコマンド（先頭に `!`）:**
> Slack は、メッセージのスレッドの中ではネイティブのスラッシュコマンドを受け付けず（"/queue is not supported in threads. Sorry!" と表示されます）、Hermes にも届けません。Slack のスレッドの中では、代わりに先頭に `!` を付けて、`!stop`、`!new`、`!status` のように入力してください。ゲートウェイはスラッシュの形とまったく同じように処理します。`@Hermes !stop` や `@Hermes /stop` もスレッドの中で使えます。既知のコマンドかどうかを調べるのは最初の単語だけなので、`!nice work` のようなメッセージは、そのままエージェントに届きます。詳しくは[スレッドの中でコマンドを使う](/hermes/docs/user-guide/messaging/slack/#using-commands-inside-threads-the-cmd-prefix)を参照してください。

メッセージングのゲートウェイでは、Telegram、Discord、Slack、WhatsApp、Signal、Email、Home Assistant、Teams のチャットで、次の組み込みコマンドを使えます:

| コマンド | 説明 |
|---------|-------------|
| `/start` | プラットフォームの仕組み上のコマンドです。多くのチャットプラットフォーム（Telegram、Discord など）は、ユーザーが初めてボットとの会話を開いたときに、自動で `/start` を送ります。Hermes はこれを黙って受け取るだけで、エージェントは返信せず、セッションも消費しません。最初のあいさつのやり取りでターンを無駄にしないためです。ゲートウェイに届くかを確かめるために、自分で送ってもかまいません。 |
| `/new [name]`（別名: `/reset`） | 新しいセッションを始めます（セッション ID と履歴が新しくなります）。`[name]` を付けると、最初からセッションにタイトルが付きます。末尾に `now`、`--yes`、`-y` を付けると、確認画面を出さずに実行します（例: `/reset now`、`/new --yes my-experiment`）。 |
| `/status` | セッションの情報を表示し、続けて手元で作る**セッションのまとめ**欄（最近のターン数、よく使ったツール、触ったファイル、最新のプロンプトと返信）を表示します。Docker のエグレスプロキシが有効、または設定済みの場合は、その状態欄も続けて出ます。 |
| `/stop` | 実行中のエージェントと、そのバックグラウンドのサブエージェントを中断します。さらに、このチャットのセッションが起動したバックグラウンドプロセスを、以前のターンのものも含めてすべて終了します（ターンが実行中でなくても終了します）。ほかのチャットや、ほかのエージェントのプロセスは動き続けます。 |
| `/discard` | 再起動で Hermes が失ったターンを破棄し、このチャットで予約されていたメッセージがまた実行されるようにします。失われたターンは実行し直しません（もう一度送るべきかは、送った本人にしかわからないためです）。破棄したターンは「中断」として記録されます。失われたターンのために会話が止まったとき、Hermes がこのコマンドを案内します。Slack では `/hermes discard` を使います。 |
| `/pause [reason \| off]` | 全体の緊急停止です。[`hermes pause`](/hermes/docs/reference/cli-commands/) をチャットから使う形で、新しい cron、kanban、ゲートウェイの作業を `/pause off` まで止めておきます。すでに動いている作業は普段どおり最後まで進みます。止めている間もスラッシュコマンドは使えるので、メッセージングだけで運用している人でも、必ず解除できます。 |
| `/model [provider:model]` | モデルを表示したり、変更したりします。次の形式が使えます: プロバイダーの切り替え（`/model zai:glm-5`）、カスタムエンドポイント（`/model custom:model`）、名前付きのカスタムプロバイダー（`/model custom:local:qwen`）、自動検出（`/model custom`）、OpenRouter のアカウントのプリセット（`/model @preset/<slug>`。アカウントごとのものなので、公開モデル一覧に載っているかの確認は行いません）、自分で決めた別名（`/model fav`、`/model grok`。[カスタムモデルの別名](#custom-model-aliases)を参照）。`/model reset` は、このチャットでセッションに設定したモデル（メモリ上の値、保存した写し、`--once` で戻す予定の設定）を消し、会話は残したまま、`channel_overrides` / config.yaml の設定でモデルが決まる状態に戻します。`--global` を付けると、変更を config.yaml に保存します。`--global` でモデルを選ぶと（入力でも選択画面でも）、このチャットでセッションだけに設定していたモデルも消えるので、ゲートウェイを再起動した後は config.yaml だけでモデルが決まります。ただし、`channel_overrides` でモデルを指定しているチャットでは、その指定が残ります。残さないと、チャンネルの設定が config.yaml より優先されてしまうためです。CLI/TUI では、再開したときにそのチャットで使っていたモデルに戻れるよう、セッションごとの指定をあえて残します。**注意:** `/model` で切り替えられるのは、すでに設定してあるプロバイダーの間だけです。新しいプロバイダーを追加したり、API キーを設定したりするには、チャットのセッションの外で、ターミナルから `hermes model` を使ってください。**料金についての注意:** セッションの途中でモデルを切り替えると、プロンプトキャッシュがリセットされるため（キャッシュのキーにモデルが含まれます）、次のメッセージでは会話全体を通常の入力料金で読み直します。`/model --runtime [auto\|codex_app_server\|on\|off]` は、オプションの [Codex app-server ランタイム](/hermes/docs/user-guide/features/codex-app-server-runtime/)を使うかを切り替えます。設定は config.yaml の `model.openai_runtime` に保存されます。さらに、キャッシュしてあるエージェントが破棄されるので、新しいランタイムは次のメッセージから使われます（次のセッションから有効）。 |
| `/personality [name]` | セッションに性格を設定します。`/personality none`（または `default` / `neutral`）で設定を外します。 |
| `/fast [normal\|fast\|auto\|cold\|ultrafast\|status] [--global]` | 高速モード（OpenAI Priority Processing / Anthropic Fast Mode）です。`auto`/`cold` は、ターンごと／セッションごとに、決まった時間だけ高速モードを使います。`ultrafast`（`ultra`）は、対応しているモデルで OpenAI Ultrafast を使います。`--global` を付けると、モードを `config.yaml` に保存します。 |
| `/retry` | 最後のメッセージをやり直します。 |
| `/undo` | 最後のやり取りを取り消します。 |
| `/sethome` | 今のチャットを、そのプラットフォームでの通知や結果の届け先（ホームチャンネル）に設定します。 |
| `/compress [here [N] \| focus topic \| --preview]` | 会話のコンテキストを手動で圧縮します。`/compress here [N]` は、直近 N 回のやり取り（デフォルトは 2）をそのまま残し、残りを要約します。トピックを指定すると、全体を要約するときに残す内容をそのトピックに絞れます。`--preview`（または `--dry-run`）は、圧縮せずに、どうなるかを表示します。 |
| `/topic [off\|help\|session-id]` | **Telegram の DM 専用。** ユーザーが自分で管理する、複数セッション用のトピックモードを扱います。`/topic` でモードを有効にするか、今の状態を表示します。`/topic off` でモードを無効にし、セッションとの結び付きを消します。`/topic help` で使い方を表示します。トピックの中で `/topic <session-id>` を使うと、以前のセッションに戻れます。[複数セッションの DM モード](/hermes/docs/user-guide/messaging/telegram/#multi-session-dm-mode-topic)を参照してください。 |
| `/save <json\|md\|html> [filename] [redact]` | 今のセッションを JSON、Markdown、HTML のいずれかで書き出し、ファイルとしてチャットに送ります。引数なしの `/save` は使い方を表示します。`redact` を付けると、先に秘密情報を消します。 |
| `/title [name]` | セッションのタイトルを設定したり、表示したりします。 |
| `/resume [all] [full] [search <query> \| <number\|name\|id>]` | 引数なしの `/resume` は、このチャットの名前付きセッションを、最近使った順に一覧表示します。今使っているセッションには `(current)` が付きます。`/resume <number>` でその行のセッションを再開し（`all`/`full` も同じように付けられます）、`/resume <name or id>` で名前や ID を指定して直接再開します。`full` を付けると名前のないセッションも含めます。`search <query>`（別名 `find`）は、タイトルや ID に合うものだけに絞ります。`all` は、ほかのチャットなどで始めたものも含めて一覧表示します（管理者のみ。管理者以外が使うと案内が出て、このチャットの一覧が表示されます）。 |
| `/usage [reset [--force]]` | トークンの使用量、コンテキストウィンドウの状態、セッションの経過時間を表示します。使っているプロバイダーが対応していれば、**アカウントの上限**欄も表示されます。この欄には、残りの利用枠やクレジットが、プロバイダーの API からその場で取得して表示されます。`openai-codex` では、`/usage reset` で、ためてある利用上限リセットを使えます（`--force` を付けると、利用枠が残っていても使います）。 |
| `/billing [topup\|upgrade]` | Nous の残高を表示します。`/billing topup` も同じ表示です。`/billing upgrade` は、ポータルのプランのページへのリンクを示します（Slack: `/hermes billing`）。 |
| `/login` | Nous アカウントでサインインします。**ペアリング済みのダイレクトメッセージ専用**で、グループ、チャンネル、一斉配信のような形のプラットフォームでは、Hermes は受け付けません。Slack では `/hermes login` を使います。 |
| `/whoami` | 自分がスラッシュコマンドをどこまで使えるか（admin / user）を表示します。 |
| `/insights [days]` | 使用状況の分析を表示します。 |
| `/reasoning [level\|show\|hide\|full\|clamp] [--global]` | 推論の強さ（最大で `max` / `ultra`）を変えたり、推論の表示を切り替えたりします（`full` / `clamp` も使えます）。`--global` を付けると、設定に保存します。 |
| `/voice [on\|off\|tts\|join\|channel\|leave\|status]` | チャットでの音声による返信を設定します。`join`/`channel`/`leave` は、Discord のボイスチャンネルで使うモードを操作します。 |
| `/rollback [number]` | ファイルシステムのチェックポイントを一覧表示したり、復元したりします。 |
| `/diff [staged\|all\|session] [--stat]` | 作業ディレクトリの git の変更を表示します（コードブロックで囲み、プラットフォームのメッセージの長さの上限に合わせて切り詰めます）。`session` は Hermes が変更した内容すべての累積の差分を、`--stat` は概要だけを表示します。 |
| `/bg <prompt>` | プロンプトを、別のバックグラウンドセッションで実行します。タスクが終わると、結果は同じチャットに届きます。[メッセージングのバックグラウンドセッション](/hermes/docs/user-guide/messaging/#background-sessions)を参照してください。 |
| `/btw <question>` | 今の会話について、会話を止めずにちょっとした質問をします。書き起こしのスナップショットをもとに答え、答えができたらチャットに送られます。 |
| `/queue [<prompt>\|list\|edit N <prompt>\|rm N\|move A B\|clear]`（別名: `/q`） | 今のターンを中断せずに、次のターンで送るプロンプトを予約します。`list`、`edit N`、`rm N`、`clear` は、すでに予約したプロンプトを管理します。gateway が預かっているプロンプトは順番どおりに実行されるため、`move` は拒否されます。 |
| `/steer <prompt>` | 中断せずに、次のツール呼び出しの後でメッセージを差し込みます。モデルはこれを新しいターンとしてではなく、作業を続ける中で受け取ります。 |
| `/goal <text>` | Hermes が複数のターンにわたって取り組み続ける目標を設定します。Ralph ループを Hermes なりに取り入れたものです。各ターンの後に判定モデルが確認し、まだ達成していなければ、Hermes が自動で作業を続けます。続けるのは、目標を達成するか、ユーザーが一時停止・解除するか、ターンの上限（デフォルトは 250）に達するまでです。サブコマンド: `/goal status`、`/goal show`、`/goal pause`、`/goal resume [N]` / `/goal continue [N]`（N ターンの新しい回を開始します。数を省くと、その目標の上限をもう一度使います）、`/goal clear`、`/goal draft <text>`、`/goal add <criterion>`、`/goal subgoals`、`/goal remove <N\|all>`、`/goal gate add <cmd>`（gateway の管理者が設定されている必要があります）、`/goal wait <pid>`、`/goal unwait`。status/pause/clear はエージェントの実行中でも問題なく使えますが、新しい目標を設定するには、先に `/stop` が必要です。[継続的な目標](/hermes/docs/user-guide/features/goals/)を参照してください。 |
| `/loop [interval] <prompt> [--times N] [--forever] [--later] [--until <condition>]` | このセッションで、プロンプトを一定の間隔で繰り返し実行します（`--forever`: 実行回数の上限なし。`--later`: 1 回目は 1 間隔後に実行）。サブコマンド: `status`、`pause`、`resume`、`stop`（または `off`）。[ループ](/hermes/docs/user-guide/features/loops/)を参照してください。 |
| `/refine [focus]` | 記憶とスキルの自己改善のための見直しを、今すぐ実行します。重点を指示として書き添えることもできます。しばらく使っていないチャットでも使えます（先にメッセージを送る必要はありません）。保存されている会話を見直し、結果を同じチャットに投稿します。Slack では `/hermes refine …` を使います。 |
| `/review [instructions]` | 直前まで話していた作業（PR、コード、ドキュメント）を見直すため、独立したレビュー役のサブエージェントを起動します。終わると、レビューがこのチャットに戻ってきます。Slack では `/hermes review …` を使います。 |
| `/moa <prompt>` | プロンプトを 1 つ、デフォルトの [Mixture of Agents](/hermes/docs/user-guide/features/mixture-of-agents/) プリセットで実行し、終わったらセッションのモデルに戻します。 |
| `/branch [--here] [name]`（別名: `/fork`） | 今のセッションを分岐させます。スレッドがあるプラットフォーム（Discord、Telegram、Slack、Matrix）では、分岐は隣に新しく作るスレッドで開き、このチャットは元のセッションのままです。`--here` を付けると、このチャットのほうを分岐先に切り替えます。 |
| `/agents [--all]`（別名: `/tasks`） | このチャットで動いているエージェント、バックグラウンドプロセス、バックグラウンドで委任した作業を表示します。`/bg` で実行したものも含みます。`--all` を付けると、ゲートウェイが受け持つすべてのチャットと、その非同期ジョブを一覧表示します。これには管理者の設定（`allow_admin_from` / `group_allow_admin_from`）が必要で、設定がなければこのチャットの分だけを表示します。`multiplex_profiles` を使っている場合、`--all` が一覧表示するのは、コマンドを送ったボットを受け持つエージェントのチャットです。どのチャットのものか記録がないジョブの件数は、メインのエージェントの管理者にだけ表示されます。 |
| `/context [all]`（別名: `/ctx`） | コンテキストウィンドウの使用量のゲージと、項目ごとの内訳を表示します（メッセージングで読みやすいテキストの形です）。`/context all` を使うと、スキルごと／ツールセットごとのコストの詳細が加わります。プロンプトキャッシュの行には、キャッシュしたプロンプトがいつまで有効か（Hermes がどれくらい確かだと見ているかも、proven、declared、assumed で示します）、どれくらい前に期限が切れたか、または不明であることが表示されます。 |
| `/init [notes]` | リポジトリを調べて、`AGENTS.md` を作ったり、更新したりします。 |
| `/learn <what to learn from>` | 指定したものから、繰り返し使えるスキルを作ります。 |
| `/plan [task]` | `.hermes/plans/` に Markdown で実装計画を書き出します。実行はしません。 |
| `/bundles` | 設定済みのスキルバンドル（複数のスキルを読み込む `/<name>` 形式の別名）を一覧表示します。 |
| `/reload skills` | `~/.hermes/skills/` を調べ直し、新しくインストールしたスキルや削除したスキルを反映します。 |
| `/footer [on\|off\|status]` | 最終的な返信の下に、実行時の情報（モデル、コンテキストの使用率、cwd）を付けるかを切り替えます。 |
| `/mute [duration]` | このチャットのミュートを切り替えます。`/mute` でミュートし、もう一度 `/mute` で解除します。ミュート中、ゲートウェイは届いたメッセージを必ず捨てます（エージェントのターンは始まらず、トークンも使わず、返信も、入力中の表示も、リアクションもありません）。スラッシュコマンドは引き続き使え、そこから始まるターン（`/queue`、`/goal`）も実行されます。`/mute 30m`、`/mute 2h`、`/mute 1d` のように時間を付けると、その間だけミュートします（単位のない数字は分として扱われます）。メッセージは届いた時刻で判断されます。`/mute` の直前に送ったものは実行され、ミュート中に送ったものは捨てられたままです。すでに実行中のターンは最後まで続きます（止めたいときは `/stop` を使います）。その間に送ったメッセージはそのターンに届きません。ただし、そのターンが待っている質問への答え（確認の質問への返事や、コマンドの承認に対する `yes`/`no` だけの返事）は例外として届きます。ミュートはこのチャットでのこのボットに対する設定で、ゲートウェイを再起動しても解除されません。 |
| `/curator [status\|run\|pin\|archive]` | バックグラウンドでのスキルの手入れを操作します。 |
| `/suggestions [accept\|dismiss N\|catalog\|clear]` | 自動化の提案を、チャットの中で確認します。`/suggestions` で保留中の提案を一覧表示し、`catalog` で手始めに使える厳選の自動化を追加し、`clear` で対応済みの提案の記録を片付けます。受け入れた提案から作ったジョブの結果は、このチャット／スレッドに届きます。 |
| `/blueprint [name] [slot=value ...]` | cron のブループリントを見たり、必要な項目を順に尋ねながら埋めていく会話を始めたり、ブループリントのジョブをその場で作ったりします。その場で作ったジョブの結果は、今のチャット／スレッドに届きます。 |
| `/memory [pending\|approve\|reject\|approval] [id\|all\|on\|off]` | 書き込みの承認制（`memory.write_approval`）で保留になっている記憶の書き込みを確認し、チャットの中で、id を指定するか `all` でまとめて承認・却下できます。承認制のオン・オフは `/memory approval on\|off` で切り替えます。[記憶の書き込みを管理する](/hermes/docs/user-guide/features/memory/#controlling-memory-writes-write_approval)を参照してください。 |
| `/skills [pending\|approve\|reject\|diff\|approval]` | 書き込みの承認制（`skills.write_approval`）で保留になっている**スキル**の書き込みを確認します。保留中の書き込みごとに、要点を 1 行で表示します。`/skills diff <id>` はチャット向けに切り詰められるので、差分をすべて見るには CLI か `~/.hermes/pending/skills/<id>.json` を確認してください。承認制がオンのとき（または保留中の書き込みが残っているとき）だけ表示されます。検索とインストールは、これまでどおり CLI 専用です。 |
| `/kanban <action>` | 複数のエージェントとプロジェクトで共同作業するためのボードを、チャットから操作します。引数の書き方は CLI とまったく同じです。エージェントの実行中でもブロックされないので、`/kanban unblock t_abc`、`/kanban comment t_abc "…"`、`/kanban list --mine`、`/kanban boards switch <slug>` などは、ターンの途中でも使えます。`/kanban create …` を使うと、新しいタスクが完了や失敗などで終わったときの通知が、実行したチャットに自動で届くようになります。[Kanban のスラッシュコマンド](/hermes/docs/user-guide/features/kanban/#kanban-slash-command)を参照してください。 |
| `/platforms [list\|pause <name>\|resume <name>]` | すべてのアダプターの状態を表示します（引数なし、または `list`）。`pause <name>` は、すでに失敗しているアダプターのつなぎ直しを止め、`resume <name>` は止めていたアダプターのつなぎ直しを再開させます。接続できているアダプターは止められません。 |
| `/reload mcp` | 設定から MCP サーバーを読み込み直し、どのツールが使えるかを確かめ直します（プロンプトキャッシュが無効になるため、実行前に確認があります）。引数なしの `/reload` は、2 つのサブコマンドを一覧表示します。 |
| `/verbose [off\|new\|all\|verbose\|log]` | ツールの進み具合の表示を順に切り替えます。モード名を付けると、そのモードになります。**メッセージングではデフォルトでオフ**です。`config.yaml` で `display.tool_progress_command: true` を設定すると使えるようになります。 |
| `/yolo [on\|off]` | YOLO モードを切り替えます。オンにすると、危険なコマンドを実行する前の承認の確認がすべて出なくなります。オンにできるのは、DM か、ユーザーごとのセッションにいるゲートウェイの管理者だけです。共有のチャットやスレッドでは受け付けません。 |
| `/approve [N\|all] [session\|always]` | 保留中の危険なコマンドを承認して、実行します。`session` はこのセッションの間だけ承認し、`always` はずっと有効な許可リストに追加します。複数のコマンドが承認を待っているときは、`/approve` とだけ送ってもどれも承認されません。代わりに番号付きの一覧が返ってくるので、`/approve 2` や `/approve all` のように選んで承認します。 |
| `/deny [all] [reason]` | 保留中の危険なコマンドのうち、いちばん古いものを却下します。`/deny all` は、保留中のものをすべて却下します。1 行の理由を添えると、エージェントに伝えられます。 |
| `/update` | Hermes Agent を最新のバージョンに更新します。 |
| `/restart` | 実行中の処理が終わるのを待ってから、ゲートウェイを安全に再起動します。ゲートウェイが戻ってくると、依頼した人のチャット／スレッドに確認のメッセージが届きます。 |
| `/debug [upload\|local]` | 引数なしの `/debug` はプライバシーについての案内を表示するだけで、何もアップロードしません。`/debug local` は、メッセージングのチャットからは拒否されます。チャットではレポートを自分のマシンの中だけにとどめておけないためです。`/debug upload` は、送ってよい項目だけに絞った概要（バージョン、設定キーの名前、エラーの件数。ログやメッセージの本文は含みません）を公開の貼り付けサービスにアップロードし、共有用のリンクを返します。ログをすべて送りたい場合は、`hermes debug share --nous` を使います。送り先は非公開のストレージだけです。 |
| `/help [page]` | メッセージング用のヘルプを表示します。`/help <page>` で、すべてのコマンドとスキルをページごとに見られます |
| `/<skill-name>` | インストール済みのスキルを、名前で呼び出します。 |

## 補足 {#notes}

- `/skin`、`/backup`、引数なしの `/reload`（`.env`）、`/tools`、`/mcp`、`/toolsets`、`/browser`、`/config`、`/cron`、`/paste`、`/image`、`/statusbar`、`/plugins`、`/wake`、`/journey`、`/redraw`、`/clear`、`/history`、`/copy`、`/handoff`、`/prompt`、`/pet`、`/timestamps`、`/quit` は **CLI 専用**のコマンドです。
- `/skills` の**検索・閲覧・インストールは CLI 専用**です。書き込みの承認制を確認するためのサブコマンド（`pending`、`approve`、`reject`、`diff`、`approval`）は、`skills.write_approval` がオンならメッセージングプラットフォームでも使えます。`/memory` は**どちらでも**使えます。
- `/verbose` は**デフォルトでは CLI 専用**ですが、`config.yaml` で `display.tool_progress_command: true` を設定すると、メッセージングプラットフォームでも使えます。使えるようにすると、`display.tool_progress` のモードを順に切り替え、その結果を設定に保存します。
- `/verbose focus` と `/verbose` の各モードは、表示を減らす同じ設定（`display.tool_progress`）を使っているので、互いに食い違うことはありません。`/verbose focus on` はツールの進み具合の表示を `off` に固定し、それまでのモードを `display.focus_saved_tool_progress` に退避します。`/verbose focus off` で元のモードに戻ります。フォーカス表示がオンのときに `/verbose` でモードを切り替えると、モードの設定が戻り、フォーカスのバッジは消えます。フォーカス表示は見た目だけの機能です。会話の履歴、システムプロンプト、モデルに送る内容は一切変えないので、プロンプトキャッシュにはまったく影響しません。
- `/sethome`、`/restart`、`/approve`、`/deny`、`/topic`、`/mute`、`/start` は**メッセージング専用**のコマンドです。CLI で入力すると、別のコマンドを勧めるのではなく、メッセージングのチャットで使うコマンドだと案内します。TUI と Desktop にはこれらのコマンドは出てきません。ただし `/approve` と `/deny` は例外で、TUI と Desktop でも保留中の承認に答えるために使えます。
- `/discard` は、CLI（`/discard <admission_id>`）とメッセージングのチャット（引数なしの `/discard`）の両方で使えます。
- TUI と Desktop には、それぞれで実行できるコマンドだけが表示されます。TUI では、従来の CLI 専用の `/handoff`、`/worktree`、`/backup`、`/pet hatch`、`/palette` は候補に出ません。Desktop では、`/prompt`、`/statusbar battery`、`/verbose focus`、`/tools`、`/billing upgrade` は使えません（プランは Settings に表示されます）。
- `/status`、`/version`、`/whoami`、`/bg`、`/btw`、`/queue`、`/steer`、`/voice`、`/reload mcp`、`/reload skills`、`/rollback`、`/diff`、`/debug`、`/fast`、`/approvals`、`/busy`、`/footer`、`/curator`、`/kanban`、`/billing`、`/login`、`/suggestions`、`/blueprint`、`/learn`、`/init`、`/resume`、`/loop`、`/pause`、`/yolo` は、CLI とメッセージングのゲートウェイの**どちらでも**使えます。
- `/voice join`、`/voice channel`、`/voice leave` が意味を持つのは Discord だけです。
- `/connectors` は **TUI 専用**です。
- TUI では、引数なしの `/resume` でセッションの切り替え画面が開きます（この TUI のプロセスで動いているセッションと、保存済みのセッションが表示されます）。`hermes --tui --resume <id-or-title>` を使うと、起動と同時に保存済みの書き起こしを開けます。

## 取り消せない操作をするコマンドの確認 {#confirmation-prompts-for-destructive-commands}

保存していないセッションの状態が消えてしまうスラッシュコマンドは、CLI が実行前に確認します。今、確認の対象になっているのは次のコマンドです:

| コマンド | 消えるもの |
|---------|------------------|
| `/clear` | 画面を消して、新しいセッションを始めます。今のセッション ID と、メモリ上の履歴は消えます。 |
| `/new` / `/reset` | 新しいセッションを始めます（セッション ID が新しくなり、履歴は空になります）。 |
| `/undo` | ユーザーとアシスタントの最後のやり取りを、履歴から削除します。 |
| `/exit --delete` / `/quit --delete` | 終了する**とともに**、今のセッションの SQLite の履歴と、ディスク上の書き起こしを完全に削除します。 |

これらのコマンドを実行すると、CLI が 3 つの選択肢がある確認画面を開きます: **Approve Once**（今回だけ実行）、**Always Approve**（実行したうえで `approvals.destructive_slash_confirm: false` を保存し、以後はこの種のコマンドを確認なしで実行）、**Cancel**（取りやめ）。

**その場で確認を省く:** 末尾に `now`、`--yes`、`-y` を付けると、その 1 回だけ確認画面を出さずに実行できます（例: `/reset now`、`/new --yes my-session`、`/clear -y`、`/undo -y`）。お使いのターミナルで確認画面がうまく表示されない場合（ネイティブの Windows PowerShell については [issue #30768](https://github.com/NousResearch/hermes-agent/issues/30768) を参照）や、スクリプトから CLI を操作する場合に便利です。

確認をすべて出さないようにするには、`~/.hermes/config.yaml` で `approvals.destructive_slash_confirm: false` を設定します。また確認を出したくなったら、`true` に戻してください。背景については[セキュリティ — 取り消せない操作をするスラッシュコマンドの確認](/hermes/docs/user-guide/security/#dangerous-command-approval)を参照してください。

## 名前が変わったコマンド {#renamed-commands}

名前が変わったコマンドを旧名で入力しても、何も実行されません。新しい名前を案内する 1 行が返ってくるだけです。どのコマンド名でも `_` と `-` は同じ文字として扱われるので（`/set_home` は `/set-home` と同じです）、アンダースコアを使った書き方はここに載せていません。

| 旧 | 新 |
|---|---|
| `/set-home` | `/sethome` |
| `/platform` | `/platforms` |
| `/gateway` | `/platforms` |
| `/snapshot`, `/snap` | `/backup snapshot` |
| `/export` | `/backup export` |
| `/import` | `/backup import` |
| `/sessions`, `/session`, `/switch` | `/resume`（`/sessions all` → `/resume all`、`/sessions full` → `/resume full`、`/sessions search <q>` → `/resume search <q>`） |
| `/reload-mcp` | `/reload mcp` |
| `/reload-skills` | `/reload skills` |
| `/focus` | `/verbose focus` |
| `/battery` | `/statusbar battery` |
| `/indicator` | `/statusbar indicator` |
| `/egress` | `/status`（Docker のエグレスプロキシが有効、または設定済みの場合に、エグレス欄を表示します） |
| `/codex-runtime` | `/model --runtime` |
| `/hatch`, `/generate-pet` | `/pet hatch` |
| `/subgoal` | `/goal add`（`/subgoal` → `/goal subgoals`、`/subgoal remove <N>` → `/goal remove <N>`、`/subgoal clear` → `/goal remove all`） |
| `/commands` | `/help`（`/commands <page>` → `/help <page>`） |
| `/topup` | `/billing topup` |
| `/subscription`, `/upgrade` | `/billing upgrade` |
| `/details`, `/detail`（TUI） | `/verbose details` |
| `/density`（TUI） | `/verbose density` |
| `/heartbeat`, `/hb` | `/loop … --later --forever`（`/heartbeat every 10m <prompt>` → `/loop 10m <prompt> --later --forever`、`/heartbeat clear` → `/loop stop`） |
| `/proactive` | `/loop` |
