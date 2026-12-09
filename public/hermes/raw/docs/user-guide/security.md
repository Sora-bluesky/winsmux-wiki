---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "セキュリティ"
description: "セキュリティモデル、危険なコマンドの承認、利用者の認可、コンテナによる隔離、本番運用のベストプラクティス"
upstream_path: user-guide/security.md
upstream_blob: 9211c4ad300e3b180eefdb8093576f9cf63aecce
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/security
---

# セキュリティ {#security}

Hermes Agent は、多層防御のセキュリティモデルで作られています。このページでは、コマンドの承認からコンテナによる隔離、メッセージングプラットフォームでの利用者の認可まで、すべてのセキュリティ境界を扱います。

## 概要 {#overview}

セキュリティモデルは 8 つの層でできています。

1. **利用者の認可** — 誰がエージェントと話せるか（許可リスト、DM のペアリング）
2. **危険なコマンドの承認** — 破壊的な操作に人の判断を挟む
3. **ファイル書き込みの安全装置** — `write_file`/`patch` に対する拒否リストと、任意で使える書き込みサンドボックス
4. **コンテナによる隔離** — Docker / Modal（と Singularity プラグイン）によるサンドボックスと堅牢な設定
5. **MCP の資格情報のふるい分け** — MCP のサブプロセスに対する環境変数の隔離
6. **コンテキストファイルの走査** — プロジェクト内のファイルに対するプロンプトインジェクション検出
7. **セッション間の隔離** — セッションどうしは互いのデータや状態にさわれません。cron ジョブの保存先パスは、パストラバーサル攻撃に耐えるよう固めてあります
8. **入力の無害化** — ターミナルツールのバックエンドで受け取る作業ディレクトリの指定は、シェルインジェクションを防ぐために許可リストと照合されます

## 危険なコマンドの承認 {#dangerous-command-approval}

コマンドを実行する前に、Hermes はそれを危険なパターンの一覧と照らし合わせます。当てはまるものがあれば、利用者がはっきり承認しないかぎり実行されません。

### 承認のモード {#approval-modes}

承認のしくみには 3 つのモードがあり、`~/.hermes/config.yaml` の `approvals.mode` で設定します。

```yaml
approvals:
  mode: smart                     # smart | manual | off
  timeout: 300                    # seconds to wait for user response (default: 300)
  cron_mode: deny                 # deny | approve — what cron jobs do when they hit a dangerous command
  single_query_mode: deny         # deny | approve — what single-query (-q) sessions do on a dangerous command
  unattended_mode: deny           # deny | approve — what webhook/API sessions and turns Hermes starts itself do on a dangerous command
  mcp_reload_confirm: true        # /reload mcp asks before invalidating the MCP tool cache
  destructive_slash_confirm: true # /clear, /new, /reset, /undo prompt before discarding state
```

設定できるキーは次のとおりです。

| キー | 既定値 | 何を決めるか |
|---|---|---|
| `mode` | `smart` | 危険なシェルコマンドに対する承認の方針です。下の表を参照してください。 |
| `timeout` | `300` | 承認の返事を待つ秒数です。これを過ぎると時間切れになります。 |
| `discord_prompt_timeout` | `300` | Discord の対話用ボタン（承認、聞き返し、更新、スラッシュコマンドの確認）を押せる状態にしておく秒数です。最小は 30 です。[Discord](/hermes/docs/user-guide/messaging/discord/) を参照してください。 |
| `cron_mode` | `deny` | [cron ジョブ](/hermes/docs/user-guide/features/cron/)が危険なコマンドの確認を出したとき、人がいない状態でどう振る舞うかです。`deny` はそのコマンドを止めます（エージェントは別の道を探すことになります）。`approve` は cron の文脈ですべて自動承認します。ただし、その cron の実行が `-q` のセッションでもあり、その `single_query_mode` が `deny` の場合は別です。文脈が重なるときは、どれか 1 つでも `deny` なら止まります。 |
| `single_query_mode` | `deny` | 一回きりの [`hermes chat -q`](/hermes/docs/user-guide/cli/) セッションが危険なコマンドの確認を出したときの振る舞いです。`-q` のセッションは 1 ターンだけ動いて終了し、確認に答える人はいません。`deny` はそのコマンドを止め（エージェントは別の道を探すことになります）、`approve` は単発クエリの文脈ですべて自動承認します。ただし、その実行が cron ジョブでもあって `cron_mode` が `deny` の場合や、cron の外で、人のいないプラットフォームで動いているか Hermes が自分から始めたターンの中にあり、`unattended_mode` が `deny` の場合は別です。文脈が重なるときは、どれか 1 つでも `deny` なら止まります。`cron_mode` と同じ考え方です。 |
| `unattended_mode` | `deny` | 人の付いていないプログラム的なプラットフォーム（webhook、msgraph_webhook、api_server）のセッションが危険なコマンドの確認を出したときの振る舞いです。こうした窓口には `/approve` に答えられる人がいないので、承認の時間切れまで待たずに、`deny` はそのコマンドをただちに止め（エージェントは別の道を探すことになります）、`approve` は無人の文脈ですべて自動承認します。ただし、その実行が `-q` のセッションでもあり、その `single_query_mode` が `deny` の場合は別です。cron ジョブは、こうしたプラットフォームの上でも `unattended_mode` ではなく `cron_mode` に従います。例外として、クライアントが確認カードに答えられる api_server のセッション（`/v1/runs` とストリーミングの chat completions。`POST /v1/runs/{id}/approval` で答えます）には、承認の依頼がそのまま届きます。チャットやローカルのセッションで Hermes が自分から始めるターンにも、同じモードが効きます。[Kanban](/hermes/docs/user-guide/features/kanban/) のカードが完了して購読者を起こすとき（`notify+wake` / `wake`）、バックグラウンドのプロセスのお知らせ、非同期の委任の結果がそれにあたります。こうしたターンは誰も打ち込んでいないので、承認のカードを出すことはありません。そうしたターンに人が途中から指示（steer）を加えると、人が付いている状態に戻ります。`cron_mode` と同じ考え方です。 |
| `approvers` | `["*"]` | メッセージングのチャットで、保留中の承認に誰が答えられるかです。`["*"]` なら、参加を認められたメンバーの誰でも答えられます。`[]` または利用者 ID の一覧にすると、依頼した本人、一覧の ID の利用者、プラットフォームの管理者だけが答えられます。[共有チャットで承認に答えられる人](#who-can-answer-an-approval-in-a-shared-chat-approvalsapprovers)を参照してください。 |
| `approvers_only` | `false` | 危険なコマンドを独立して承認させるための、必要なときだけ有効にする設定です。依頼した本人を自動では信頼せず、はっきり挙げた ID の人か、チャットの範囲の管理者だけが承認できます。拒否は、参加を認められたメンバーなら引き続きできます。`approvers` には有限の一覧を使ってください（`["*"]` は使いません）。 |
| `mcp_reload_confirm` | `true` | true のとき、`/reload mcp` は MCP のツール一式を組み直す前に確認します。組み直すとプロバイダー側のプロンプトキャッシュが効かなくなるため（ツールのスキーマはシステムプロンプトに入っています）、次のメッセージで入力トークンを丸ごと送り直すことになります。**常に承認** を選ぶと、このキーが `false` に変わります。 |
| `destructive_slash_confirm` | `true` | true のとき、セッションを壊す種類のスラッシュコマンド（`/clear`、`/new`、`/reset`、`/undo`）は、会話の状態を捨てる前に確認します。3 択のダイアログ（今回だけ承認 / 常に承認 / 取り消し）で、Telegram、Discord、Slack では各プラットフォームの はい / いいえ ボタンを使い、それ以外ではテキストで代替します。**常に承認** を選ぶと、このキーが `false` に変わります。TUI も `/clear`、`/new`、`/reset` のダイアログでこの設定に従います。`HERMES_TUI_NO_CONFIRM=1` を立てると、設定値にかかわらずそのダイアログを飛ばします。 |

| モード | 振る舞い |
|------|----------|
| **smart**（既定） | 補助の LLM に危険度を判定させます。危険の少ないコマンド（たとえば `python -c "print('hello')"`）は、そのコマンドにかぎって自動承認されます。本当に危険なコマンドは自動で拒否されます。判断がつかないものは、人への確認に上げます。ただし 1 種類だけ、補助の LLM にけっして回されないものがあります。エージェントが作ったのではない作業を壊しうる `osascript`（`saving no` で書類を閉じる、アプリを終了する、ファイルを消す、キー入力を送る、`do shell script` を使う）と、スクリプトの中身がコマンドラインから見えないものです。これに同意できるのは運用者だけなので、必ず確認が出ます。その答えが効くのは、そのコマンド 1 回だけです。 |
| **manual** | 危険なコマンドでは必ず利用者に確認します。 |
| **off** | 承認の検査をすべて止めます。`--yolo` を付けて動かすのと同じです。どのコマンドも確認なしで実行され、`trust: untrusted` の MCP サーバーへの書き込みの呼び出しも、信頼の確認を出さずに実行されます。ただし MCP サーバーに宣言された支出の上限は、引き続き確認を求めます（[YOLO モード](#yolo-mode)を参照）。 |

:::warning
`approvals.mode: off` にすると、安全のための確認がすべて無くなります。信頼できる環境（CI/CD、コンテナなど）だけで使ってください。
:::

### YOLO モード {#yolo-mode}

YOLO モードは、いまのセッションで危険なコマンドの確認を **すべて** 飛ばします。有効にする方法は 3 つあります。

1. **CLI のフラグ**: `hermes --yolo` または `hermes chat --yolo` でセッションを開始する
2. **スラッシュコマンド**: セッション中に `/yolo` と打って切り替える
3. **環境変数**: `HERMES_YOLO_MODE=1` を設定する

`/yolo` コマンドは **切り替え** です。使うたびに入 / 切が反転します。

```
> /yolo
  ⚡ YOLO mode ON — all commands auto-approved. Use with caution.

> /yolo
  ⚠ YOLO mode OFF — dangerous commands will require approval.
```

YOLO モードは CLI でもゲートウェイのセッションでも使えます。`/yolo` が効くのは、それを入力したセッションだけです。この設定はセッションと一緒に保存されるので、再起動しても残ります。メッセージングのチャットではゲートウェイを再起動しても続き、TUI とデスクトップアプリではセッションを開き直したり再開したりしても続きます。メッセージングのプラットフォームでは、`/new` と `/resume` で始めた次の会話は承認が元に戻った状態になります。

メッセージングのプラットフォームで YOLO を **入** にするには、ゲートウェイの管理者であること（`allow_admin_from` / `group_allow_admin_from`。`/approvals` と同じ確認です。管理者を設定していなければ、許可されたすべての利用者が管理者として扱われます）と、自分しかいないチャット（DM か、利用者ごとのグループセッション）であることが必要です。複数の人が共有するチャットやスレッド（共有のスレッド、`group_sessions_per_user: false` のグループ、Slack のグループ DM、ntfy のトピック、webhook のルート）では断られます。メンバー全員が確認の省略を引き継いでしまうためです。**切** にするときは、管理者や共有チャットの確認はありません。ただし送り主は `/yolo` そのものを使える必要があります（管理者か、`user_allowed_commands` / `group_user_allowed_commands` にそれが挙がっている利用者）。

YOLO が有効なあいだ、確認が飛ばされていることを忘れにくいように、Hermes は 2 つの表示を出し続けます。

- すでに YOLO が有効な状態でセッションを始めたときに出る、赤い帯の行です: `⚠ YOLO mode — all approval prompts bypassed`。YOLO が切のときは出ないので、ふだんの表示はすっきりしたままです。
- ステータスバーに出る `⚠ YOLO` の表示です。どの幅でも表示され、YOLO を切り替えるとその場で変わります（リッチテキストの描画でも、プレーンテキストの代替でも同じです）。

:::danger
YOLO モードは、そのセッションで危険なコマンドの安全確認を **すべて** 止めます。ただし後述の絶対禁止リストだけは **例外** です。生成されるコマンドを完全に信頼できるときだけ使ってください（たとえば、使い捨ての環境で走らせる、十分に試した自動化スクリプトなど）。
:::

YOLO と `approvals.mode: off` は、MCP の [`trust: untrusted`](/hermes/docs/reference/mcp-config-reference/) の確認も飛ばします。信頼していないサーバーにある書き込みのできるツールが、それぞれの経路のふだんの届く範囲で、確認なしに実行されます。`/yolo` が効くのは、それを打ち込んだチャットだけです（別のチャットでは引き続き確認されます）。`--yolo` と `HERMES_YOLO_MODE` は、それを渡された Hermes のプロセスのセッションに効きます。`approvals.mode: off` は、そのエージェントのすべてのチャットと cron ジョブに効きます。次のものは飛ばし**ません**。

- **MCP サーバーの支出の上限。** 宣言された [`spend_limit`](/hermes/docs/user-guide/features/mcp/#tool-costs-and-spend-limits) を超えそうな呼び出しは引き続き確認を求め、答えられる人がいない場面（cron ジョブ、`hermes chat -q`）では拒否されます。この上限は利用者が決めた予算であって、安全のための確認ではありません。
- **MCP サーバーからの問いかけ**（[elicitation](/hermes/docs/user-guide/features/mcp/#mcp-elicitation-support)）。これは許可ではなく、入力を求めるものです。
- [認証情報の保管庫](/hermes/docs/user-guide/features/credential-vault/#paying-and-filling-addresses)による**支払いカードの入力の確認**（カードをページに渡すもの）と、MCP のイベント購読（常に待ち受けるきっかけを仕込むもの）。

セッションを壊す種類のスラッシュコマンド（`/clear`、`/new` / `/reset`、`/undo`、`/quit --delete` — `/exit --delete` は別名）については、CLI も実行前に確認を出します。[スラッシュコマンド — 破壊的なコマンドの確認](/hermes/docs/reference/slash-commands/#confirmation-prompts-for-destructive-commands)を参照してください。

### 監視下のゲートウェイに対するライフサイクル制限 {#supervised-gateway-lifecycle-restriction}

ターミナルツールには、監視下にある自分自身のプロセスの中からゲートウェイを
止めたり再起動したりすることを防ぐ、上書きできない別の防護があります。自分で
自分を再起動すると、ツールが終わりきる前に落ちてしまい、監視役による自動再開の
ループを招きかねません。利用者の承認も、YOLO モードも、`force=True` も、この
防護は素通りできません。

この防護は、ゲートウェイが動いているインタープリターのイメージを狙ったプロセス
終了にも働きます。`taskkill /F /IM python.exe`、`taskkill /FI "IMAGENAME eq python.exe"`、
`Stop-Process -Name python`、`pkill -9 python3`、`killall python`、`pkill -f python`、
さらに `pgrep python | xargs kill` のように名前から導く終了もそうです。監視下の
ゲートウェイは文字どおり `python` のプロセスなので、こうしたコマンドはゲートウェイ
（とエージェント自身のターン）まで道連れにします。エージェントが持っている
プロセスに絞った終了は通ります。バックグラウンドジョブの `proc_*` の id
（`process(action="kill", …)`）や、明示した PID（`taskkill /F /PID <pid>`、`kill <pid>`）が
それにあたります。別のイメージ名（`taskkill /F /IM notepad.exe`）は影響を受けません。
この防護は、生成されるどの起動方式でも働きます。systemd のユニット、launchd の plist、
s6 の run スクリプト、Windows のタスク スケジューラのいずれも、
`HERMES_SUPERVISED_CHILD` の印を出すためです。

macOS では、実行される `launchctl submit` と `launchctl bootstrap` のコマンドが
**ジョブのラベルに関係なく** 制限されます。これは、当たり障りのないラベルを付けた
間接的な再起動の仕掛けを捕まえるための、控えめな登録の制限であって、対象の plist を
調べているわけではありません。`RunAtLoad=false` で `KeepAlive` のキーを持たない、
独立したスケジュールジョブも拒否されます。拒否されたことは、そのジョブが KeepAlive を
使っているとか、Hermes を制御しているとかいう **証拠にはなりません**。

許可された LaunchAgent の保守作業は、動いているゲートウェイの外にある別のシェルで
行ってください。独立した `load`/`unload` のコマンドの中には、いまのところラベルに
基づく検査を通るものもありますが、それは対象を確かめたうえでの例外ではありませんし、
`bootstrap` の拒否を回避してよいという意味でもありません。読み取りだけの
`launchctl print` は、ライフサイクルの操作にはあたりません。外での保守作業のあとは、
ディスク上の plist と読み込み済みのジョブを区別してください。plist を検証し、
読み込まれているスケジュールを読み返してから、有効になったと報告することです。

ツールが拒否したということは、そのツール呼び出しではコマンドが実行されなかった、
という意味です。アシスタントが呼び出し自体を控えるのは、モデル側の別の判断です。
モデルを変えても、ターミナル側の防護の方針は変わりません。

### 絶対禁止リスト（つねに効く床） {#hardline-blocklist-always-on-floor}

取り返しのつかないファイルシステムの消去、フォーク爆弾、ブロックデバイスへの直接書き込みなど、あまりに壊滅的なコマンドについては、Hermes は次のいずれであっても実行を **拒否** します。

- `--yolo` / `/yolo` が入っている
- `approvals.mode: off` になっている
- cron ジョブが人のいない `approve` モードで動いている
- 利用者がはっきり「常に許可」を押した
- 内部の呼び出し元があらかじめ確認済みとして渡したコマンドである（`terminal(force=True)`。TUI のリモートパスの補完で使われます）

この禁止リストは `--yolo` のさらに下にある床です。承認の層がコマンドを見るよりも **前** に働き、上書きするフラグはありません。いま対象になっているパターンは次のとおりです（すべてではありません。`approval/detection/patterns.py::HARDLINE_PATTERNS` と同期しています）。

| パターン | 絶対禁止の理由 |
|---|---|
| `rm -rf /` と、その明らかな変種 | ファイルシステムの根元を消し去ります |
| `rm -rf --no-preserve-root /` | 「本当に根元でいい」と明示した変種です |
| `:(){ :\|:& };:`（bash のフォーク爆弾） | 再起動するまでホストを占拠します |
| マウント済みのルートデバイスへの `mkfs.*` | 動いているシステムを初期化します |
| `dd if=/dev/zero of=/dev/sd*` | 物理ディスクをゼロで埋めます |
| `format C:`、`Format-Volume`、`Clear-Disk`、`rd /s /q C:\`、`Remove-Item -Recurse C:\`（文字どおりの `-Include *.tmp` による絞り込みと、素の `Clear-Disk -WhatIf` による下見は絶対禁止にならず、承認すれば実行できます） | Windows での同じ種類の操作です。ボリュームを初期化・消去したり、ドライブのルートを再帰的に削除したりします |
| `Restart-Computer` / `Stop-Computer`（素の `-WhatIf` による下見は絶対禁止にならず、承認すれば実行できます） | Windows で `shutdown`/`reboot` にあたる操作です |
| 信頼できない URL をルートファイルシステムの最上位で `sh` に流し込む | 遠隔からのコード実行の入口として、承認するには広すぎます |

禁止リストに当たると、ツール呼び出しは理由を説明するエラーをエージェントに返し、何も実行されません。まっとうな作業でこうしたコマンドが必要な場合（消去して入れ直す仕組みを運用している、など）は、エージェントの外で実行してください。

この床は、シェルの引用符が解釈できないコマンド（`grep 'unterminated`）でも閉じる側に倒れます。エラーには `malformed executable payload` と出ます。引用符の判定は書かれたとおりのコマンドに対して行うので、引用符で囲まれたパターンの中にあるシェルとして正しいエスケープ（`grep -o "[^\"]*" file`）は壊れているとは見なされませんし、区切りの前にエスケープされた引用符があっても（`echo "a\"b"; reboot`）、その後ろのコマンドが隠れることはありません。

### 利用者が定義する拒否ルール（`approvals.deny`） {#user-defined-deny-rules-approvalsdeny}

絶対禁止リストは固定で、コードとともに出荷されます。`approvals.deny` は、その利用者が編集できる版です。当てはまるターミナルのコマンドを無条件で止めるグロブパターンの一覧で、`--yolo`、`/yolo`、`approvals.mode: off` より **前** に効きます。「これだけは絶対にさせない」という例外付きの yolo 運用に使えます。

```yaml
approvals:
  deny:
    - "git push --force*"
    - "*curl*|*sh*"
    - "dd if=* of=/dev/*"
```

詳しく見ていきます。

- パターンは [fnmatch](https://docs.python.org/3/library/fnmatch.html) のグロブ（`*`、`?`、`[...]`）で、コマンド全体の文字列と、実行されうるコマンドの候補それぞれに対して **大文字小文字を区別せず** 照合されます。`git push --force*` は `git push --force origin main` に当たりますが、`git push origin main` には当たりません。
- 照合は、危険パターンの検出器が使うのと同じ、正規化して難読化を解いたコマンドの変種に対しても走ります。そのため、引用符を使った単純なごまかし（`git pu""sh --force`）ではルールをすり抜けられません。これらの変種では、ふつうの文字だけでできたコマンドの語やオプションの語が引用符で囲まれていても、シェルが渡すとおりの形で読みます。そのため `git push '--force'`、`git reset --'hard'`、`rm "-rf" build` も、引用符なしで書いた場合と同じように捕まります（絶対禁止の床と危険なコマンドの確認も、同じ変種を読みます）。この処理では、それ以外の語や、空白、グロブ、`~`、`$`、区切り記号を含む文字列の引用符はそのまま残します。下で説明する実行候補は、これまでどおり引数の引用符を外したうえで照合されます。
- 実行されうる候補は、書かれたパスをそのまま保ちつつ、その末尾のファイル名にも当たります。`sudo *` は `/usr/bin/sudo -n id` と `./sudo -n id` の両方を覆います。`/usr/bin/sudo *` のようにパスまで指定したルールが、`sudo` という名前のすべてのバイナリに対するルールに **なることはありません**。
- 引用符を踏まえた解析により、変数の代入や先頭のリダイレクトのあと、`;`、`&&`、`||`、パイプ、グループ、コマンド置換、それに `if`/`then`/`else`/`do` のふつうの切り替わりの先にあるコマンドも見えるようになります。対応している起動役には `sudo`、`env`、`command`、`exec`、`nohup`、`setsid`、`time`、`nice`、`timeout`、`stdbuf`、`ionice`、`chrt`、`taskset`、`chroot` が含まれます。既知のオプションの引数は読み飛ばします。`command -v`/`-V` による検索は実行ではありません。シェルの `-c` に渡される中身は再帰的に調べます。`env -S` / `--split-string` の中に文字どおり書かれた実行ファイルと引数の文字列は、GNU 式の引用符とエスケープ（`\_` による語の区切りや `\c` による打ち切りを含みます）として読み、残りのコマンド引数を後ろに付けます。その引数の中にあるシェルの記号は、実際にシェルの `-c` がそれを受け取らないかぎりデータのままです。`env -a` / `--argv0` の値は引数であって、実行ファイル名ではありません。シェルと GNU の split-string のコメントからは、実行の候補は生まれません。
- 追加で拾う実行候補では、語と語の **あいだ** の空白はまとめられますが、引用符の中身と引数のパスはそのまま残ります。そのため `git status` という厳密なルールは、`env git\tstatus; echo done` にも当たります（`\t` はタブを表します）。`echo 'sudo -n id'` のように引用符の中で言及しただけのものは、コマンドには格上げされません。`*sudo*` のような入力全体に対する従来のグロブは、これまでどおりどこに出てきても当たります。
- **YAML の引用符について:** パターンは必ず引用符で囲んでください。先頭が裸の `*` だと YAML のエイリアスと解釈されて読み込みに失敗します。`{`、`!`、`: ` にも YAML 上の意味があります。シェル寄りの中身には、シングルクォートがいちばん安全です。
- 利用者が定義した拒否ルールは、隔離されたコンテナも含めてすべてのターミナルのバックエンドに、バックエンド固有の承認の近道より前に適用されます。
- あらかじめ確認済みの内部コマンド（`terminal(force=True)`）は承認の層（確認、smart の承認、許可リスト、`cron_mode` / `single_query_mode` / `unattended_mode` による拒否）を飛ばしますが、床は飛ばしません。拒否ルール、絶対禁止リスト、`sudo -S` の防護は引き続き効きます。また、絶対禁止の走査で最後まで読み切れないほど長い、または複雑なコマンドは、YOLO や `approvals.mode: off` のときと同じく拒否されます。隔離されたコンテナの中では、そこで動く他のコマンドと同じく、拒否ルールだけが効きます。
- 拒否されたコマンドは、やり直したり言い換えたりしないようにという BLOCKED エラーをエージェントに返します。何も実行されません。
- `config.yaml` が読めない、または解析できない場合でも、最後に正しく読み込めた写しによってルールは保たれます。その写しがなく（たいていは、このマシンで一度も読み込めたことのないファイルです）、ファイルに `deny` キーが書かれているかもしれない場合や、ファイルがまったく読めない場合は、ファイルを直すまで（`hermes config check`）**すべての** ターミナルのコマンドが止められます。読めなかったルールを、空の一覧として扱うことはありません。UTF-8 のテキストでないファイル（たとえば Windows PowerShell 5.1 の `>` が書き出す UTF-16）は、読めないファイルとして扱われます。`deny` にまったく触れていない壊れたファイルなら、これまでどおり動きます。

承認まわりの他の設定と同じく、変更はすぐ効きます（設定のキャッシュは更新時刻で管理されています）。セッションを開き直す必要はありません。

:::note 想定する脅威
拒否ルールはシェルコマンドに対する方針であって、完全なシェルの解釈器でも、OS の権限を囲うサンドボックスでもありません。正規化は、任意の変数（GNU の `env -S` における `${NAME}` の展開を含みます）、別名、関数、名前を変えたバイナリ、スクリプト、インタープリターのプログラム、そしてあらゆるシェル・起動役の文法（たとえば case のパターン構文、まとめて書いた起動役のオプション、`env -S` の文字列に埋め込まれたオプションなど）までは解決しません。ファイル名だけの拒否ルールを、その機能に他の手段で到達できない保証として使わないでください。閉じ込めたい場合は、OS の権限と、マウント・資格情報・ネットワークを適切に絞った隔離バックエンドを使ってください。ここでの照合の振る舞いは、設定した承認モードや、拒否リストが空という既定を変えるものではありません。
:::

### 承認の時間切れ {#approval-timeout}

危険なコマンドの確認が出ると、利用者には設定した長さの時間が与えられます。その時間内に返事がないと、そのコマンドは既定で **拒否** されます（閉じる側に倒れます）。

時間切れになった確認は開き直せません。保留中の項目は捨てられ、エージェントにはそのターンの中で勝手にやり直さないよう伝えられます。やはり実行したい場合は、あらためて頼むメッセージを送ってください（たとえば「さっきのをいま実行して」）。エージェントは新しくツールを呼び、新しい承認のカードが出ます。「今回だけ」の承認はその呼び出しにだけ効きます。時間切れは拒否として数えられないので、もう一度頼んでも不利にはなりません。

時間は `~/.hermes/config.yaml` で設定します。

```yaml
approvals:
  timeout: 300  # seconds (default: 300)
```

### 何が承認の対象になるか {#what-triggers-approval}

次のパターンが承認の確認を出します（`approval/gate.py` で定義されています）。

| パターン | 説明 |
|---------|-------------|
| `rm -r` / `rm --recursive` | 再帰的な削除 |
| `rm ... /` | ルートパスでの削除 |
| `chmod 777/666` / `o+w` / `a+w` | 誰でも書き込める権限 |
| 危険な権限を伴う `chmod --recursive` | 誰でも書き込める権限を再帰的に付与（長い形式のフラグ） |
| `chown -R root` / `chown --recursive root` | root への再帰的な所有者変更 |
| `mkfs` | ファイルシステムの初期化 |
| `dd if=` | ディスクの複製 |
| `> /dev/sd` | ブロックデバイスへの書き込み |
| `DROP TABLE/DATABASE` | SQL の DROP |
| `DELETE FROM`（WHERE なし） | WHERE を付けない SQL の DELETE |
| `TRUNCATE TABLE` | SQL の TRUNCATE |
| `> /etc/` | システム設定の上書き |
| `systemctl stop/restart/disable/mask` | システムのサービスの停止・再起動・無効化 |
| `kill -9 -1` | すべてのプロセスの終了 |
| `pkill -9` | プロセスの強制終了 |
| フォーク爆弾のパターン | フォーク爆弾 |
| `bash -c` / `sh -c` / `zsh -c` / `ksh -c` | `-c` フラグによるシェルコマンドの実行（`-lc` のような組み合わせも含みます） |
| `python -e` / `perl -e` / `ruby -e` / `node -c` | `-e`/`-c` フラグによるスクリプトの実行 |
| `curl ... \| sh` / `wget ... \| sh` | 遠隔から取得した内容をシェルに流し込む |
| `bash <(curl ...)` / `sh <(wget ...)` | プロセス置換による遠隔スクリプトの実行 |
| `/etc/`、`~/.ssh/`、`~/.hermes/.env` への `tee` | tee による重要なファイルの上書き |
| `/etc/`、`~/.ssh/`、`~/.hermes/.env` への `>` / `>>` | リダイレクトによる重要なファイルの上書き |
| `xargs rm` | xargs と rm の組み合わせ |
| `find -exec rm` / `find -delete` | find に破壊的な動作を組み合わせたもの |
| `/etc/` への `cp`/`mv`/`install` | システム設定へのファイルの複製・移動 |
| `/etc/` に対する `sed -i` / `sed --in-place` | システム設定のその場での書き換え |
| hermes / gateway に対する `pkill`/`killall` | 自分自身を終了させないための防止 |
| `&`/`disown`/`nohup`/`setsid` を伴う `gateway run` | サービス管理の外でゲートウェイを起動させないための防止 |
| `docker stop/kill/restart`、`docker compose down/stop/kill/restart` | コンテナのライフサイクル（全体オプションや `docker-compose` も拾います） |
| `docker`/`podman` `rm`、`container rm/remove`、`volume rm/remove/prune`、`container/system prune`、`podman system reset`、`docker compose rm` / `docker-compose rm` | コンテナとボリュームの破棄（`image rm`/`rmi`/`network rm` は確認の対象外です。pull し直すか作り直せば元に戻せるためです） |
| `docker -H`/`--host`/`--context`、`DOCKER_HOST=`/`DOCKER_CONTEXT=` | Docker のデーモンの向き先変更 — 別の（多くは遠隔の）デーモンを相手にするコマンドです |
| `docker context use` | 以降のすべての docker コマンドの既定のデーモンを切り替えます |
| `podman --remote`/`-r`/`--url`/`--connection`/`--identity`、`CONTAINER_HOST=` | Podman の遠隔デーモンへの向き先変更 |
| スクリプトが閉じる、終了する、保存する、削除する、移動する、書き込む、キー入力やクリックを送る、`do shell script` や Terminal の `do script` を実行する `osascript` または `osacompile`（JXA の `-l JavaScript` のプログラムはすべて該当します。`¬` による行の継続やコメントも読み通します）、あるいはスクリプトがファイル、パイプ、`$VAR`/`$(...)` の展開、運び役（`sh -c`、`eval`、`ssh`、`xargs` など）から渡されるもの | AppleScript は、どのアプリでも運用者がまだ保存していない作業を捨ててしまえます。`smart` モードでも、必ず人が答える 1 回かぎりの確認になります。検出はコマンドラインを見た経験則であって、安全の境界ではありません。読み取りだけの文字どおりのスクリプト（`get name of first application process whose frontmost is true`、`activate`、`display notification`）は対象になりません |

:::info
**コンテナでの省略**: `docker`、`modal`、`daytona`、`vercel_sandbox` のバックエンド（または `singularity` や `sprites` のようなコンテナ型のプラグインのバックエンド）で動いているときは、コンテナそのものがセキュリティの境界になるため、危険なコマンドの検査は **飛ばされます**。コンテナの中の破壊的なコマンドは、ホストを傷つけられません。
:::

### 誰もいないときのリモートリポジトリへの書き込み {#remote-repository-writes-with-nobody-present}

人が頼んだターンは、確認なしでマージ、公開、プッシュをします。人が付いているセッションや、自分で打った
`hermes chat -q` がそうです。Hermes が自分から始めたターン（cron ジョブ、webhook/API などの人のいないプラットフォームの
セッション、あるいは Kanban の起こし、バックグラウンドのプロセス、委任の結果によって始まったターン）は、
`cron_mode`/`unattended_mode` が `deny` のとき、代わりに次の操作を断ります。

- `gh pr merge`
- `gh release create` / `gh release delete`、および `gh release edit`（これだけ別のルールキーです）
- `gh api` による書き込み: `-X`/`--method` での POST、PUT、PATCH、DELETE、REST のエンドポイントに対するフィールドのフラグ（`-f`/`-F`/`--input`）、GraphQL のミューテーション
- `main` または `master` への `git push`（`HEAD:main`、`+main`、`:main`、`--delete main` も含みます）、`git push --all` と `--mirror`。git の全体オプションを前に付けても同じです（`git --git-dir=<repo>/.git push origin main`）

`-q` の実行は、Hermes のターンが起動したものでないかぎり、あなた自身の依頼として扱われます。Hermes のターンが
（ターミナルツール、バックグラウンドのプロセス、`execute_code`、委任先から）実行した `hermes chat -q` と、すべての
[Kanban](/hermes/docs/user-guide/features/kanban/) のワーカーは、あなたではなくそのターンの依頼です。そのため
`single_query_mode: deny` のもとでは上の書き込みも断られ、起こされたターンが `hermes chat -q "merge PR 5"` を
実行してマージを通すことはできません。ターミナルツールは実行するコマンドそれぞれに印を付け、`-q` は
自分自身の環境だけを読んで、上にあるプロセスは決して見ません。そのため、自分のシェルで打った `-q` はつねに
あなた自身の依頼です。疑似端末のもとでも、Hermes が起動したそうした `-q` は対話型のセッションを開かず、
単発クエリとして動きます。わざと印を取り除いたコマンドは捕まえられません。

ほかのブランチへのプッシュはこれまでどおり動くので、cron ジョブや起こされたターンは作業用ブランチへのプッシュを続けられます。
人のいないジョブにこうした操作をさせたい場合は、そのルールキー（断られたときに表示されます。たとえば
`git push to main/master (default branch)`）を `command_allowlist` に足すか、その文脈のモードを `approve` にしてください。

### `execute_code` の台本 {#execute-code-scripts}

[`execute_code`](/hermes/docs/user-guide/features/code-execution/) で動かす台本は `subprocess`、`os`、`shutil` を直接呼べるので、その呼び出しは上のパターンをまったく通りません。そのため、メッセージングや API などのゲートウェイのセッションでは、台本が動き始める前に台本全体について一度だけたずねます。拒否された台本や、答えのなかった台本は動きません。`cron_mode`、`single_query_mode`、`unattended_mode` は、コマンドと同じように台本についてもすぐに可否を決めます。YOLO と `mode: off` では確認を省きます。

ローカルのセッション（従来の CLI、TUI、Desktop、ACP のエディター）は、代わりに対話型 CLI の規則に従います。`manual`（と `smart`）では、セッションを見ている利用者が打ち込んだターンには**台本全体の承認がありません**。台本の中の Python レベルのファイル操作やプロセス操作は確認なしで動き、確認が出るのは台本の `terminal()` の呼び出しだけです。それぞれがセッション自身のプロンプトでたずねます。ゲートウェイ1つで動く仕組みになる前の CLI と同じです。この免除には、見ている利用者が送ったターンであることと、台本が動き始めるときに承認に答えられる利用者がつながっていることの両方が必要です。次のものは、ローカルのセッションでも台本全体の承認が残ります。

- そのセッションで誰も打ち込んでいないターン: プラグインの `inject_message` のターン、委任の完了、バックグラウンドのプロセスや監視パターンのお知らせ、`/loop` の刻み、ハートビート、ホストされたルームのタスク
- `delegate_task` の子と、`/bg` / `/btw` の脇のタスク
- 承認できる利用者が誰もつながっていない間に動く、利用者のターン

### 承認の流れ（CLI） {#approval-flow-cli}

対話型の CLI では、危険なコマンドはその場で承認の確認を出します。

```
  ⚠️  DANGEROUS COMMAND: recursive delete
      rm -rf ~/old-project

      [o]nce  |  [s]ession  |  [a]lways  |  [d]eny

      Choice [o/s/a/D]:
```

4 つの選択肢があります。

- **once** — この 1 回だけ実行を許します
- **session** — このセッションのあいだ、このパターンを許します
- **always** — 恒久的な許可リストに加えます（`config.yaml` に保存されます）
- **deny**（既定） — コマンドを止めます

### 承認の流れ（ゲートウェイ / メッセージング） {#approval-flow-gatewaymessaging}

メッセージングのプラットフォームでは、エージェントが危険なコマンドの詳細をチャットに送り、利用者の返事を待ちます。

- 承認するときは **yes**、**y**、**approve**、**ok**、**go** のいずれかを返します
- 拒否するときは **no**、**n**、**deny**、**cancel** のいずれかを返します

メッセージングでの承認では、全文を読めないコマンドの承認を求めることはありません。コマンドが長すぎて承認カードに収まらないときは、Hermes はまずコマンド全体を別のメッセージとして送り（必要なら複数のメッセージに分けます）、カードにはプレビューを短くしたことが書かれます。コマンド全体を表示できない場合（送信に失敗した、またはコマンド自体に 3 つのバッククォートによるフェンスが含まれている場合）、カードには **拒否** しか出ません。そうしたコマンドは CLI かデスクトップアプリで確かめてください。長いメッセージを分けずに切り詰めるプラットフォーム（ntfy、DingTalk、Photon、LINE）では、プレーンテキストの確認で、答え方の説明をコマンドより前に置きます。それでもコマンドが途中で切れてしまう場合は、確認には `/deny` しか出ず、同じ「プレビューを短くしました」という知らせが表示されます。

ゲートウェイを動かすと、`HERMES_EXEC_ASK=1` 環境変数が自動で設定されます。

#### 共有チャットで承認に答えられる人（`approvals.approvers`） {#who-can-answer-an-approval-in-a-shared-chat-approvalsapprovers}

既定では、チャットへの参加を認められたメンバーなら誰でも、誰のメッセージがきっかけかに関係なく、保留中の承認に答えられます。グループやチャンネル、共有のスレッドでは、代わりにそれぞれの承認を依頼した本人に結びつけることができます。

```yaml
approvals:
  approvers: []            # default ["*"]: any admitted member answers
  # approvers: ["U024BE7LH", "123456789"]   # requester + these chat user ids + admins
```

`approvers` を `["*"]` から絞ると、コマンドを承認・拒否できるのは次の人だけになります。

- その確認を出したターンを始めたメッセージの送り主
- `approvers` に挙げた利用者 ID の人。ID は各プラットフォーム独自の形式で書きます（Slack なら `U…`、Telegram なら数字の ID、Matrix なら `@user:server`）
- 承認が出たチャットの、プラットフォームの管理者。DM では `allow_admin_from`、グループでは `group_allow_admin_from` で決まり（スラッシュコマンドと同じ範囲です。DM の管理者がグループの管理者になるわけではありません）、そのチャットを受け取ったボットを持つエージェントの設定が使われます。

別々の依頼者 2 人が同じコマンドを同時に出した場合は、それぞれに確認が 1 つずつ出るので、一方の答えがもう一方の分を決めてしまうことはありません。2 人のメンバーのメッセージを含むターン（エージェントが作業中のあいだに届いた続きのメッセージがまとめられたもの）には、依頼者が 1 人に決まりません。そのため、そのターンの承認には、一覧に挙げた承認者と管理者だけが答えられます。

それ以外の人がボタンを押したり、リアクションを付けたり、`/approve` や `/deny`、あるいは単に「yes」と送ったりすると、*Only &lt;name&gt; can answer this approval.* という知らせが返ります。コマンドは保留のままなので、依頼した本人はあとから答えられます。プラットフォームが本人だけに見える返信に対応していれば、その知らせはボタンを押した人にしか見えません。Slack のエフェメラルメッセージ、Discord のエフェメラルな返信、Telegram のコールバックのアラート、Feishu のトースト、Teams のカードの応答がそれにあたります。Matrix、WhatsApp、リレーでは、代わりにチャットに投稿されます。

同じ決まりは、メンバーがほかの人の代わりに答えられてしまう、ほかの確認にも当てはまります。スラッシュコマンドの確認（`/reload mcp` の「今回だけ承認 / 常に承認 / 取り消し」）と、エージェントからの聞き返し（選択肢のボタン、「Other」、あるいは文字で打った答え）です。ほかのメンバーがボタンを押すと同じ知らせが返り、確認は保留のままです。ほかのメンバーが打ち込んだメッセージはその人自身のメッセージとして扱われ、答えとして受け取られることはありません。

**チャットの範囲に対してスラッシュコマンドの管理者制限（`allow_admin_from` / `group_allow_admin_from`）を設定している場合**、既定の `approvers: ["*"]` は「参加を認められたメンバーなら誰でも」という意味ではなくなります。承認に答えることは `/approve` か `/deny` を実行することであり、スラッシュコマンドの確認に答えることはそのコマンドを実行することです。そのため、そのチャットでそのコマンドを実行してよい人だけが答えられます。これはどの経路でも同じです（ボタン、リアクション、打ち込んだ `/approve`、単なる `yes` / `always`、確認への文字での返事）。答えられるのは、その範囲の管理者と、`user_allowed_commands` に `approve`（この場合は拒否もできます）、`deny`（拒否だけ）、または確認の対象のコマンドが挙がっているメンバーです。それ以外の人は、その承認のきっかけになったメッセージを送ったメンバーであっても、承認も拒否もできません。*⛔ /approve is admin-only here* という知らせが返り、確認は管理者が答えるまで保留のまま残るか、時間切れになると拒否されます。

両方を設定している場合は、絞った `approvers` が優先されます。これは「誰が承認するか」へのはっきりした答えなので、`user_allowed_commands` の内容にかかわらず、上で説明したとおり、依頼した本人、一覧の ID の人、その範囲の管理者が、ボタン、リアクション、単なる「yes」で答えられます。ただし `/approve` や `/deny` と打ち込むこと自体がスラッシュコマンドなので、その場合は引き続きそのコマンドの権限が必要です。

| チャットの範囲の設定 | 答えられる人 |
|---|---|
| どちらもなし | 参加を認められたメンバーなら誰でも |
| `allow_admin_from` のみ | 管理者と、`user_allowed_commands` に `approve`（承認も拒否もできます）/ `deny`（拒否だけ）または確認の対象のコマンドが挙がっているメンバー |
| `approvers` を絞った場合（`allow_admin_from` の有無は問いません） | 依頼した本人、一覧の ID の人、その範囲の管理者 |

ボットの持ち主が DM の管理者一覧に入っていれば、持ち主との DM はこれまでどおり使えます。聞き返しはコマンドではないので、`approvers` だけに従います。

リレーを経由する Discord の操作は、もっと厳しく確かめられます。リレーは、Discord のボタン操作やアプリケーションコマンド（`/approve` や `/deny` など）を、誰が送ったかを確かめずに転送するためです。そのため `approvers: ["*"]` のもとでも、メンバーがこうした操作で答えられるのは、リレーがそのメンバーのメッセージを（このゲートウェイが前回起動してから）1 通でもこのゲートウェイに届けたあとだけです。まだ届けていない人が答えるには、上の決まりに加えて、依頼した本人かその範囲の管理者である必要があります。それ以外の送り主には同じ知らせが返り、確認は保留のままです。リレーがまだメッセージを届けていない送り主からの、それ以外の Discord の操作（`/status` や `/new` のようなアプリケーションコマンドや、モーダル）は、その人がその範囲の管理者でないかぎり捨てられます。Hermes が起動し直すと、メンバーのアプリケーションコマンドは、その人がメッセージを送るまで何も起こしません。ふつうのメッセージと、リレーのほかのプラットフォームでのボタン操作には、上の決まりがそのまま当てはまります。

選択カード（`/model`、`/reasoning`、`/fast`、それに利用上限に達したときの切り替えの提案）と、`/update` の はい / いいえ の確認は、`approvers` の設定にかかわらず、つねにそれを開いたメンバーのものです。カードを押せるのは（`/update` なら文字で答えられるのも）、そのメンバーと、そのチャットの範囲の管理者だけです。それ以外の人には同じく本人だけに見える知らせが返り、カードは開いたままです。その人が打ち込んだ文字は、ふつうのメッセージとして扱われます。そのため、管理者専用のコマンドを断られたメンバーが、代わりに管理者の開いたカードを使って適用することはできません。

この設定は承認が出た時点で読まれるので、エージェントを多重化している場合は、それぞれのエージェント自身の `config.yaml` で決まります。ホスト側の窓口（CLI、TUI、Desktop、API サーバー）はホストとして答えるので、影響を受けません。Matrix では、独自のより厳しい `MATRIX_APPROVAL_REQUIRE_SENDER`（既定で有効）がそのまま効きます。ただし、独立した承認を求める実行の確認は例外です。QQBot は、もともとそのセッションの利用者からのクリックしか受け付けません。

ほかのボットがコマンドを依頼できる共有の Matrix のルームでは、依頼した本人の身元に頼るのではなく、独立した承認を有効にしてください。

```yaml
approvals:
  approvers: ["@operator:example.org"]
  approvers_only: true
```

この設定が効くのは **危険なコマンドの承認** だけで、スラッシュコマンドの確認、聞き返し、ホスト側の画面での承認には効きません。そうした実行の依頼を **承認** できる（今回だけ、セッション中、常に）のは、はっきり挙げたチャットの利用者 ID の人と、その範囲の管理者だけです。依頼したというだけで本人が信頼されることはありません。一覧に挙がっている依頼者なら承認できてしまうので、ボットの ID は一覧に入れないでください。参加を認められたチャットのメンバーなら誰でも、リアクションや返信で **拒否** できます。`approvers_only: true` のときは、既定のワイルドカード `approvers: ["*"]` だけでは承認の権限は **まったく** 与えられません（はっきり設定した管理者は引き続き承認できます）。Matrix では、`MATRIX_APPROVAL_REQUIRE_SENDER` が有効でも、別に挙げた承認者はリアクションで答えられます。また、ボットどうしのループを避けるため、権限のない人による実行承認へのリアクションは黙って無視されます。打ち込んだスラッシュコマンドは、引き続きそのチャットのコマンドのアクセス方針に従います。

### 恒久的な許可リスト {#permanent-allowlist}

「always」で承認したコマンドは `~/.hermes/config.yaml` に保存されます。

```yaml
# Permanently allowed dangerous command patterns
command_allowlist:
  - rm
  - systemctl
```

これらのパターンは起動時に読み込まれ、以降のセッションでは黙って承認されます。

書けるのは、コマンドそのものの文字列、シェル式のグロブ（`podman *`）、あるいは `script execution via heredoc` のような危険パターンのルールキー（承認の確認に表示される見出し）です。ルールキーはどの窓口でも尊重されます。人のいない窓口でも同じで、`cron_mode`/`single_query_mode`/`unattended_mode: deny` のもとで動く cron ジョブ、`hermes chat -q` の実行、webhook のセッションであっても、検出されたルールキーが `command_allowlist` にあるコマンドは実行されます。

この設定は文字列の一覧でなければなりません。一覧を引用符付きの YAML/JSON 文字列として保存していた古い環境では、読み込み時にその一覧を復元し、`hermes config edit` で保存し直すよう警告を出します。それ以外の壊れた値は警告を出して無視されます。1 文字ずつの承認に化けることは決してありません。読み込みによって設定ファイルが書き換わることもありません。

:::tip
恒久的な許可リストの中身を見直したり消したりするには `hermes config edit` を使ってください。
:::

:::caution
この一覧は Hermes の起動時に読まれます。セッションが動いているあいだに消したパターンは、そのセッションの中では、次にファイルが書かれるまで（次に確認へ `always` と答えるまで）、あるいは Hermes を再起動するまで承認されたままです。安全のために消したのであれば、再起動してください。
:::

### 承認の履歴から掘り起こす（`hermes approvals suggest`） {#mining-approval-history-hermes-approvals-suggest}

毎回同じ確認に答える代わりに、これまでの承認の判断から許可リストの案を掘り起こせます。

```bash
hermes approvals suggest            # dry run — prints a numbered proposal
hermes approvals suggest --apply 1,3  # merge picks into command_allowlist
hermes approvals suggest --json     # machine-readable output
```

このコマンドはセッションのデータベース（`~/.hermes/state.db`）を調べ、危険と判定されたコマンドのうち確認の場面で承認したものを集めてコマンドのグロブ（`docker restart *`）にまとめ、承認した回数の多い順に並べます。

```
Proposed command_allowlist additions (from approval history, last 90 days):

  1. docker restart *    — approved 14x
       class: docker restart/stop/kill (container lifecycle)
       e.g. docker restart web
  2. docker stop *    — approved 9x
       class: docker restart/stop/kill (container lifecycle)
       e.g. docker stop web
```

安全のための決まりごとです。

- **自動で適用されることは決してありません。** 既定の実行は読み取りだけで、
  `--apply N[,M...]` をはっきり指定したときだけ `config.yaml` に書き込みます。
- **数えるのは人による承認だけです。** smart の承認、許可リストの項目、
  記憶された `session`/`always` の答え、YOLO、`approvals.mode: off` によって
  通った実行は数えません。コマンドが出力した文字列も数えません。数えるのは、
  確認の場面で承認したときに Hermes が記録する承認の記録だけです。
- **提案されるのは、見直し済みのパターンだけです。** いまのところ対象は
  コンテナのライフサイクルで、`docker restart *`、`docker stop *`、`docker kill *` の形をとり、
  素の `docker` か、`/usr/bin`、`/bin`、`/usr/sbin`、`/sbin`、
  `/snap/bin` にある `docker` を、そのとおりの綴りで書いたものです。それ以外のパスを名指しした項目は、
  あとからそこに書き込まれたどんなファイルでも自動で承認してしまうので、`/tmp/docker`、 <!-- no-tmp: ok — an agent-writable path suggest refuses -->
  `/opt/…/docker`、`/usr/local/bin/docker`（Homebrew では利用者の持ち物です）、
  `/usr/bin/../../tmp/docker` は提案されません。それ以外のものは、どれだけ承認していても
  決して提案されません。再帰的な削除、権限のフラグを付けた `sudo`、強制プッシュ、
  リバースシェル、ゲートウェイの再起動と `hermes update`、承認の設定の変更、
  アンインストール、インタープリターやシェルの `-c` に直接書いたコード、絶対禁止の
  すべての分類、そしてあとから加わった分類のうち、まだ誰も見直していないものです。`rm -rf build/` を
  100 回承認していても、`rm` の項目が出てくることはありません。
- **分類より広いパターンは提案されません。** グロブが分類より広い範囲を
  覆ってしまうコマンド（`timeout 30 docker restart web` → `timeout 30 *`、
  `docker --debug restart web` → `docker *`）は提案されません。危険分類のキーも
  提案されません。キーは、そのコマンドのあとにつなげたものまで何でも承認してしまうためです。
- すでに `command_allowlist` に（同じ文字列で）入っている提案は飛ばされます。
- **掘り起こしたコマンドの中の資格情報は伏せられます**（`ghp_…`、
  `bot<id>:<token>` の URL、`KEY=value` の代入、bearer トークン）。表示される
  `e.g.` の例でも `--json` の出力でも、ターミナル出力と同じ伏せ字処理を使います。
  伏せた文字列が許可リストのパターンとして使われることはありません。グロブに
  資格情報が入り込んでしまうコマンド（`TOKEN=… docker …`）は提案されません。
  セッションのデータベース自体には、実行されたときのままのコマンドが残ります。
- 承認として数えるのは、ターミナルツール自身の結果に付いた記録のうち、
  そのコマンドの呼び出しと同じセッションのものだけです。ほかのツールの結果に
  付いた記録は無視されます。保存された履歴のどこかで、2 つの異なるコマンドが
  共有しているツール呼び出しの id は（`--days` の範囲の内か外かを問わず。id を
  使い回すプロバイダーがあります）数えません。同じコマンドで繰り返し出てくる id は
  1 回と数えます。そのため、そうしたプロバイダーでは提案が少なくなることがあります。

便利なフラグとして `--days N`（履歴の範囲、既定 90）、`--min-count N`（対象にする最低の承認回数、既定 2）、`--limit N`、`--db PATH` があります。

## ファイル書き込みの安全装置 {#file-write-safety}

`write_file` や `patch` がディスクにさわる前に、Hermes は書き込み先のパスを拒否リストと、任意で設定するサンドボックスに照らします。止められた書き込みは、すぐにエラーとしてエージェントに返ります。**承認の確認は出ませんし**、チャットの画面から上書きする手段もありません。それでもモデルは編集に成功したと言うことがあります。`display.file_mutation_verifier` が入っているとき（既定）は、アシスタントの締めくくりの要約より[ファイル変更の検証フッター](/hermes/docs/user-guide/configuration/#file-mutation-verifier)を信じてください。

### 保護されたパス（つねに拒否） {#protected-paths-always-blocked}

次の種類は、`HERMES_WRITE_SAFE_ROOT` を設定していなくてもつねに拒否されます。

| 種類 | 例 |
|----------|----------|
| OS の資格情報の保管場所 | `~/.ssh/`（鍵、`authorized_keys`）、`~/.aws/`、`~/.kube/`、`/etc/sudoers`、`~/.netrc` |
| デバイスとカーネルの疑似ファイルシステム | `/dev/`、`/proc/`、`/sys/`。指定されたままのパスと、それが解決された先のファイルの両方で判定するので、`/dev/null` へのシンボリックリンクも拒否されます（Docker、SSH、Modal のようなコンテナやリモートのバックエンドでは、バックエンド側にあるシンボリックリンクはたどりません）。`/dev/shm` は、ふつうの作業用の場所として書き込めるままです。削除や移動のどれかが拒否されるパッチは、その中の操作を 1 つも適用しません。デバイスやカーネルのファイルにどうしても書き込む必要があるときは、ターミナルツールを使ってください。 |
| Hermes の秘密情報の保管場所 | HERMES_HOME 配下（有効なエージェント、`profiles/` 配下のすべてのエージェント、全体の root）の `.env`、`.anthropic_oauth.json`、`auth/google_oauth.json`、google-workspace スキルの `google_token.json`、`google_client_secret.json`、`google_oauth_pending.json`、Bitwarden と 1Password のキャッシュ（`bws_cache.json`、`bws_cache.enc.json`、`op_cache.json`）、Photon サイドカーのトークン（`photon-sidecar.json`）、`vault/`、`browser-profile/`、`mcp-tokens/`、`pairing/`。制御用のファイル（`auth.json`、`config.yaml`、`webhook_subscriptions.json`）は読み取りが拒否されますが、書き込みはできます。 |
| Windows の NT / デバイス名前空間のパス | `\??\...`、`\\.\...`、`\\?\UNC\...`、`\\?\GLOBALROOT...` — どのプラットフォームでも、読み取りも書き込みも拒否されます。Windows では、こうしたパスを *解決するだけ* で（たとえば `\??\UNC\host\share`）外向きの SMB 認証が走り、利用者の NTLM ハッシュが漏れることがあります。これらの接頭辞は、ふつうのパス正規化も回避します。ふつうの長いローカルパス（`\\?\C:\...`）や素の UNC 共有（`\\server\share`）は影響を受けません。 |

プロジェクトの中にある `.env`、`.env.local`、`.env.production`、`.envrc` は、ディスク上のどこにあっても **読み取りが拒否** されますが（ファイル系のツールは読み取りを断ります）、書き込みはできます。エージェントは代わりに作ったり編集したりできて、ただ中身を読み返せない、ということです。

安全なルートの内側にあっても、重要なパスは止められたままです。`HERMES_WRITE_SAFE_ROOT` を `$HOME` に向けても、`~/.ssh/id_rsa` に書けるようにはなりません。

OS の資格情報の行にある `~` は、プロセスの `HOME` だけでなく、書き込みが着地しうる *すべての* ホームを指します。OS 利用者の本当のホーム、エージェントのホーム（`TERMINAL_HOME_MODE=profile` のときの `{HERMES_HOME}/home`、およびコンテナや生成されたワーカーで、プロセスの `HOME` が固定されている場合）、そして名前付きのアカウント（`~root/.ssh/authorized_keys`）です。本当のホームの `~/.aws/credentials` を絶対パスで指した場合、エージェントのプロセスが `HOME` を別の場所に向けて動いていても拒否されます。

安全なルートの違反は `Write denied: '…' is outside HERMES_WRITE_SAFE_ROOT (…)` を返します。資格情報のパスを止めた場合は `Write denied: '…' is a protected system/credential file.` です。

**例外 — `~/.ssh/config` は完全な拒否ではなく、承認をはさみます。** SSH の
*クライアント設定* には秘密鍵そのものは入っておらず、これを編集する作業
（ホストの別名、`ProxyJump`、VS Code Remote-SSH の接続先）はよくあることです。
そこで `write_file` / `patch` は、以前のような一律の拒否ではなく、ターミナル
ツールが `~/.ssh` への書き込みで使っているのと同じ「今回だけ / セッション中 /
常に」の確認を通します。それでも `ProxyCommand` や `Match exec` のような、
コマンドを実行する指定を書き込めるので、この書き込みが黙って通ることはありません。
対話できない呼び出し元（ACP のファイル橋渡し、人のいないバックグラウンドの
ジョブ）は閉じる側に倒れます。秘密鍵、`authorized_keys`、そのほか `~/.ssh/`
配下のものは、これまでどおり完全に拒否されます。

### HERMES_WRITE_SAFE_ROOT（任意のサンドボックス） {#hermeswritesaferoot-optional-sandbox}

設定すると、`write_file` と `patch` は挙げたディレクトリの下だけを対象にできます。その外は **完全に拒否** され、危険なコマンドの承認には回りません。

- [公式の Docker イメージ](https://github.com/NousResearch/hermes-agent)では自動で設定されます（`HERMES_WRITE_SAFE_ROOT=/opt/data`）
- Unix では `:`、Windows では `;` で区切って複数のルートを指定できます
- **軽い気持ちで `~/.hermes/.env` に足さないでください。** プロジェクトのディレクトリに設定すると、エージェントは `~/.hermes/cron/jobs.json` やエージェントのスキル、その接頭辞の外にある他の Hermes の状態に書けなくなります

作業場所と Hermes のホームの両方を許すには、次のようにします。

```bash
export HERMES_WRITE_SAFE_ROOT=/path/to/project:/home/you/.hermes
```

この変数を外すと、書き込みの制限は元に戻ります（保護されたパスの拒否リストは引き続き効きます）。詳しくは [HERMES_WRITE_SAFE_ROOT](/hermes/docs/reference/environment-variables/#hermes_write_safe_root) を参照してください。

### cron などの Hermes の状態 {#cron-and-other-hermes-state}

`~/.hermes/cron/jobs.json` を直接 `patch` するようエージェントに頼まないでください。`cronjob_manage` ツール、[`hermes cron`](/hermes/docs/user-guide/features/cron/)、`/cron` を使ってください。これらは正式な API を通してジョブの保存先を更新します。書き込みの安全装置が直接の編集を止めるとき、他の Hermes の制御用ファイルについても同じことが言えます。

:::note 多層防御であって、固い境界ではありません
書き込みの防護が効くのは `write_file` と `patch` だけです。ただし 1 つ例外があり、Windows の NT / デバイス名前空間の行は読み取りにも適用されます。`read_file`、`search_files`、`@file:`/`@folder:` のコンテキスト参照、ACP のファイル橋渡しのいずれも、解決する前の生の文字列の段階でそうしたパスを断ります。`terminal` ツールは同じ OS 利用者として動くので、シェルのコマンド経由なら拒否されたパスを `cat` したり上書きしたりできます。この拒否リストは、うっかりの被害を減らし、モデルにはっきりした停止の合図を与えるものであって、敵意のある、あるいは乗っ取られたエージェントを閉じ込めるものではありません。
:::

## 利用者の認可（ゲートウェイ） {#user-authorization-gateway}

メッセージングのゲートウェイを動かすとき、Hermes は段階的な認可のしくみで、誰がボットとやりとりできるかを決めます。

### 認可を確かめる順番 {#authorization-check-order}

`_is_user_authorized()` メソッドは次の順に確かめます。

1. **プラットフォームごとの全員許可フラグ**（たとえば `DISCORD_ALLOW_ALL_USERS=true`）
2. **DM ペアリングで承認した一覧**（ペアリングコードで承認した利用者）
3. **プラットフォームごとの許可リスト**（たとえば `TELEGRAM_ALLOWED_USERS=12345,67890`）
4. **全体の許可リスト**（`GATEWAY_ALLOWED_USERS=12345,67890`）
5. **全体の全員許可**（`GATEWAY_ALLOW_ALL_USERS=true`）
6. **既定: 拒否**

### プラットフォームごとの許可リスト {#platform-allowlists}

許可する利用者 ID を、`~/.hermes/.env` にコンマ区切りで書きます。

```bash
# Platform-specific allowlists
TELEGRAM_ALLOWED_USERS=123456789,987654321
DISCORD_ALLOWED_USERS=111222333444555666
WHATSAPP_ALLOWED_USERS=15551234567
SLACK_ALLOWED_USERS=U01ABC123

# Cross-platform allowlist (checked for all platforms)
GATEWAY_ALLOWED_USERS=123456789

# Per-platform allow-all (use with caution)
DISCORD_ALLOW_ALL_USERS=true

# Global allow-all (use with extreme caution)
GATEWAY_ALLOW_ALL_USERS=true
```

全体の全員許可は `config.yaml` に `gateway.allow_all_users: true`（またはいちばん上の階層に `allow_all_users: true`）として書くこともできます。true のときはゲートウェイの起動時に `GATEWAY_ALLOW_ALL_USERS` へ橋渡しされ（設定の読み込みと再起動のたびに導出し直すので、`false` に戻せば入口は閉じます）、環境変数を明示していればそちらが優先され、ゲートウェイは許可の出どころが `config.yaml` であることを名指しした警告を記録します。複数エージェントのゲートウェイでは、二次のエージェントは自分の `.env` に `GATEWAY_ALLOW_ALL_USERS` を書きます（そちらの `config.yaml` がプロセスの環境変数に橋渡しされることはありません）。

:::warning
**許可リストがひとつも設定されておらず**、`GATEWAY_ALLOW_ALL_USERS` も立っていない場合、**すべての利用者が拒否されます**。ゲートウェイは起動時に警告を記録します。

```
No user allowlists configured. All unauthorized users will be denied.
Set GATEWAY_ALLOW_ALL_USERS=true in ~/.hermes/.env to allow open access,
or configure platform allowlists (e.g., TELEGRAM_ALLOWED_USERS=your_id).
```
:::

### DM のペアリング {#dm-pairing-system}

もっと柔軟に認可したい場合のために、Hermes にはコードを使ったペアリングのしくみがあります。あらかじめ利用者 ID を集めておく代わりに、知らない利用者に 1 回かぎりのペアリングコードを渡し、ボットの持ち主が CLI で承認します。

**流れはこうです。**

1. 知らない利用者がボットに DM を送る
2. ボットが 8 文字のペアリングコードを返す
3. ボットの持ち主が CLI で `hermes pairing approve <platform> <code>` を実行する
4. その利用者が、そのプラットフォームで恒久的に承認される

認可していない相手からの DM をどう扱うかは、`~/.hermes/config.yaml` で決めます。

```yaml
unauthorized_dm_behavior: pair

whatsapp:
  unauthorized_dm_behavior: ignore
```

- チャット型の DM プラットフォームでは `pair` が既定です。認可していない DM にはペアリングコードを返します。
- `ignore` は、認可していない DM を黙って捨てます。
- `decline` は、ペアリングコードの代わりに短く丁寧な断り（「持ち主としか話せません」）を 1 回だけ送り、その後 24 時間はその送り主からのメッセージを無視します。文面は `unauthorized_dm_decline_message` で変えられます。
- メールは既定が `ignore` です（`platforms.email.unauthorized_dm_behavior: pair` を書いた場合を除きます）。受信箱には関係のない未読が入っていることがあるためです。
- プラットフォームごとの設定が全体の既定を上書きするので、Telegram ではペアリングを使いつつ、WhatsApp は黙らせておく、といったこともできます。

**安全のためのしくみ**（OWASP と NIST SP 800-63-4 の指針に基づきます）

| 項目 | 内容 |
|---------|---------|
| コードの形式 | 紛らわしい文字を除いた 32 文字（0/O/1/I なし）から 8 文字 |
| 乱数 | 暗号論的に安全なもの（`secrets.choice()`） |
| コードの有効期間 | 1 時間で失効 |
| 回数の制限 | 利用者ごとに 10 分あたり 1 回 |
| 保留の上限 | プラットフォームごとに保留中のコードは最大 3 件 |
| 締め出し | 承認の失敗が 5 回で 1 時間の締め出し |
| ファイルの保護 | ペアリングのデータファイルはすべて `chmod 0600` |
| ログ | コードが標準出力に記録されることはありません |

**ペアリングの CLI コマンド**

```bash
# List pending and approved users
hermes pairing list

# Approve a pairing code
hermes pairing approve telegram ABC12DEF

# Revoke a user's access
hermes pairing revoke telegram 123456789

# Clear all pending codes
hermes pairing clear-pending
```

:::tip Docker を使っている場合: ペアリングのコマンドは `hermes` ユーザーで実行してください
公式の Docker イメージは、`gosu` を使って権限の低い `hermes` ユーザー（uid 10000）で
ゲートウェイを動かしますが、`docker exec` は既定で root になります。root が作った
承認のファイルは `0600 root:root` で書かれるためゲートウェイが読めず、承認は
黙って無視されます（[#10270][i10270]）。

必ず `-u hermes` を付けてください。

```bash
docker exec -u hermes hermes-agent hermes pairing approve telegram ABC12DEF
```

すでに root で実行してしまい、利用者が認可されないままなら、コンテナを再起動して
ください。次回の起動時に、入口のスクリプトが所有者を直します。

[i10270]: https://github.com/NousResearch/hermes-agent/issues/10270
:::

**保存場所:** ペアリングのデータは `~/.hermes/pairing/` に、プラットフォームごとの JSON ファイルとして保存されます。
- `{platform}-pending.json` — 保留中のペアリング要求
- `{platform}-approved.json` — 承認済みの利用者
- `_rate_limits.json` — 回数の制限と締め出しの記録

## コンテナによる隔離 {#container-isolation}

`docker` のターミナルバックエンドを使うとき、Hermes はすべてのコンテナに厳しい防護を施します。

### Docker のセキュリティフラグ {#docker-security-flags}

どのコンテナも次のフラグ付きで動きます（`terminal_backends/docker.py` で定義されています）。

```python
_BASE_SECURITY_ARGS = [
    "--cap-drop", "ALL",                          # Drop ALL Linux capabilities
    "--cap-add", "DAC_OVERRIDE",                  # Root can write to bind-mounted dirs
    "--cap-add", "CHOWN",                         # Package managers need file ownership
    "--cap-add", "FOWNER",                        # Package managers need file ownership
    "--security-opt", "no-new-privileges",         # Block privilege escalation
    "--pids-limit", "256",                         # Limit process count
    # no-tmp: ok — configures the sandbox's own tmpfs
    "--tmpfs", "/tmp:rw,nosuid,size=512m",         # Size-limited /tmp
    "--tmpfs", "/var/tmp:rw,noexec,nosuid,size=256m",  # No-exec /var/tmp
]
```

`SETUID`/`SETGID` は基本の一覧に **入っていません**。コンテナが root で始まり、init や入口のスクリプトが権限を落とす必要があるとき（s6 の権限降格の経路）にだけ、条件付きで足されます。コンテナがすでに root 以外の `--user` で動いている場合は付きません。`/run` の tmpfs も基本の一覧から切り出され、イメージごとにマウントされます（既定では `noexec` で固め、`/run` から実行する s6-overlay のイメージのときだけ `exec` にします）。

### 資源の上限 {#resource-limits}

コンテナの資源は `~/.hermes/config.yaml` で設定できます。

```yaml
terminal:
  backend: docker
  docker_image: "nousresearch/hermes-sandbox:desktop"
  docker_forward_env: []  # Explicit allowlist only; empty keeps secrets out of the container
  container_cpu: 1        # CPU cores
  container_memory: 5120  # MB (default 5GB)
  container_disk: 51200   # MB (default 50GB, requires overlay2 on XFS)
  container_persistent: true  # Persist filesystem across sessions
```

### ファイルシステムの持続 {#filesystem-persistence}

- **持続モード**（`container_persistent: true`）: `~/.hermes/sandboxes/docker/<task_id>/` から `/workspace` と `/root` をバインドマウントします
- **使い捨てモード**（`container_persistent: false`）: 作業場所に tmpfs を使うので、後片付けですべて消えます

:::tip
本番のゲートウェイ運用では、`docker`、`modal`、`daytona`、`vercel_sandbox` のバックエンドを使って、エージェントのコマンドをホストから切り離してください。そうすれば、危険なコマンドの承認そのものが要らなくなります。
:::

:::warning
`terminal.docker_forward_env` に名前を足すと、その変数は意図してコンテナのターミナルコマンドに渡されます。`GITHUB_TOKEN` のような作業ごとの資格情報には便利ですが、コンテナの中で動くコードがそれを読み出して外へ持ち出せる、ということでもあります。
:::

## ターミナルバックエンドのセキュリティ比較 {#terminal-backend-security-comparison}

| バックエンド | 隔離 | 危険コマンドの検査 | 向いている用途 |
|---------|-----------|-------------------|----------|
| **local** | なし — ホスト上で動きます | ✅ あり | 開発、信頼できる利用者 |
| **ssh** | 別のマシン | ✅ あり | 別のサーバーで動かす場合 |
| **docker** | コンテナ | ❌ 飛ばします（コンテナが境界） | 本番のゲートウェイ |
| **singularity**（プラグイン） | コンテナ | ❌ 飛ばします | HPC の環境 |
| **sprites**（プラグイン） | クラウドのマイクロ VM | ❌ 飛ばします | 状態を保てるクラウドのサンドボックス |
| **modal** | クラウドのサンドボックス | ❌ 飛ばします | 伸縮するクラウドでの隔離 |
| **daytona** | クラウドのサンドボックス | ❌ 飛ばします | 残しておけるクラウドの作業場所 |
| **vercel_sandbox** | クラウドのマイクロ VM | ❌ 飛ばします | スナップショットを残せるクラウド実行 |

## 環境変数の受け渡し {#environment-variable-passthrough}

`execute_code` と `terminal` はどちらも、LLM が書いたコードによる資格情報の持ち出しを防ぐため、子プロセスから重要な環境変数を取り除きます。とはいえ、`required_environment_variables` を宣言しているスキルは、正当な理由でそれらを必要とします。

自社プラットフォームの資格情報 — Buzz メッセージングプラットフォームが使う `BUZZ_*` の変数 — は、**そのセッションが実際に Buzz のエージェントとして動いているときにかぎり**、`terminal` の子プロセス（前面のものと、背後 / PTY で起こしたものの両方）へ渡されます。判定の条件は、そのプロセスが Buzz-ACP の管理下のエージェントであること（Buzz Desktop の仕組みが `BUZZ_MANAGED_AGENT` を立てます）、あるいは動いているゲートウェイのセッションのプラットフォームが `buzz` であることです。これにより、Buzz プラットフォームのエージェントは、プラットフォームが定めた CLI（たとえば `buzz`）をターミナルツールから呼べる一方、同じホスト上の Telegram / CLI / cron のセッションでは変数が取り除かれたままになります。`_sanitize_subprocess_env` は検索のワーカー（たとえば ddgs のウェブ検索のサブプロセス）、computer-use のドライバーのバイナリ、利用者のスクリプトを動かすもの（`!` で始まるコマンド、クイックコマンド、cron のスクリプト、webhook のフィルタースクリプト）にも使われるので、Buzz のセッションから起こされた場合はそれらの子プロセスにも変数が渡ります。この例外は **ターミナルにかぎった** もので、`execute_code`、ブラウザや TUI ホストの起動（`hermes_subprocess_env`）、Docker / Modal の子プロセス、`env_passthrough` の登録には及びません。そちらは閉じたままです。

### しくみ {#how-it-works}

特定の変数をサンドボックスのふるいの外へ通す方法は 2 つあります。

**1. スキルに紐づく受け渡し（自動）**

スキルが読み込まれ（`skill_view` や `/skill` コマンド経由）、そこに `required_environment_variables` が宣言されていると、実際に環境に設定されている変数だけが自動で受け渡しの対象として登録されます。設定されていない変数（まだ準備が要る状態のもの）は登録され **ません**。

```yaml
# In a skill's SKILL.md frontmatter
required_environment_variables:
  - name: TENOR_API_KEY
    prompt: Tenor API key
    help: Get a key from https://developers.google.com/tenor
```

このスキルを読み込むと、`TENOR_API_KEY` は `execute_code`、`terminal`（ローカル）、**さらに遠隔のバックエンド（Docker、Modal）** にも渡ります。手作業の設定は要りません。

:::info Docker と Modal
v0.5.1 より前は、Docker の `forward_env` はスキル側の受け渡しとは別のしくみでした。いまは統合されており、スキルが宣言した環境変数は、`docker_forward_env` に自分で足さなくても Docker のコンテナや Modal のサンドボックスへ自動で転送されます。
:::

**2. 設定による受け渡し（手動）**

どのスキルも宣言していない環境変数は、`config.yaml` の `terminal.env_passthrough` に足します。

```yaml
terminal:
  env_passthrough:
    - MY_CUSTOM_KEY
    - ANOTHER_TOKEN
```

[管理者による適用範囲](/hermes/docs/user-guide/managed-scope/)でも、同じ一覧を設定できます（管理者が設定するもののほか、サンドボックスの起動役が子プロセスに必要な変数を設定するものもあります）。管理者側の一覧はエージェントの一覧を置き換えます。プロバイダーの資格情報は、どちらから指定しても拒まれます。

どちらの一覧も、`terminal`、`execute_code`、`no_agent` の cron スクリプトに等しく効きます。宣言された変数は、その子プロセスが属するエージェントの値で渡されます。1 つのプロセスが複数のエージェントを受け持つ場合（複数エージェントのゲートウェイ、デスクトップやダッシュボードのバックエンド）、各エージェントの値はそれぞれの `.env` や秘密情報の取得元から来るのであって、起動したエージェントが用意したプロセスの環境から来ることはありません。起動したエージェントの `.env` の資格情報は、受け持たれた側のエージェントの子プロセスからは落とされます。

### 資格情報ファイルの受け渡し（OAuth トークンなど） {#credential-file-passthrough}

スキルによっては、環境変数だけでなく **ファイル** をサンドボックスの中で必要とします。たとえば Google Workspace は、OAuth のトークンを有効なエージェントの `HERMES_HOME` の下に `google_token.json` として置きます。スキルはこれをフロントマターで宣言します。

```yaml
required_credential_files:
  - path: google_token.json
    description: Google OAuth2 token (created by setup script)
  - path: google_client_secret.json
    description: Google OAuth2 client credentials
```

読み込まれると、Hermes は有効なエージェントの `HERMES_HOME` にこれらのファイルがあるかを確かめ、マウントの対象として登録します。

- **Docker**: 読み取り専用のバインドマウント（`-v host:container:ro`）
- **Modal**: サンドボックスの作成時にマウントし、コマンドのたびに同期します（セッションの途中で OAuth の設定をした場合にも対応します）
- **ローカル**: 何もしません（ファイルにはすでにさわれます）

資格情報のファイルは `config.yaml` に自分で並べることもできます。

```yaml
terminal:
  credential_files:
    - google_token.json
    - my_custom_oauth_token.json
```

パスは `~/.hermes/` からの相対です。ファイルはコンテナの中の `/root/.hermes/` にマウントされます。この一覧を読むのは `terminal_backends/credential_files.py` です（`terminal.credential_files`）。`terminal:` のブロックの下にありますが、読み込むのは中核のターミナルバックエンドではなく資格情報ファイルのモジュールなので、同梱の `DEFAULT_CONFIG` のひな型には含まれていません。

[管理者による適用範囲](/hermes/docs/user-guide/managed-scope/)でも、この一覧を設定できます。どちらから指定しても、Hermes 自身の資格情報の保管場所（`.env`、`auth.json`、`mcp-tokens/`、そのほかエージェントが読み取りを拒まれているファイル）がマウントされることはありません。そうしたものを名指しした項目は、スキルが求めた場合と同じく、警告を出して読み飛ばされます。上に挙げた Google Workspace のトークンファイルは、スキルの場合と同じく例外です。

### 他の CLI のログインを借りる（Codex CLI、Claude Code） {#borrowed-cli-logins}

`openai-codex` や `anthropic` について Hermes 自身の使えるログインが無いとき、Hermes は Codex CLI の `~/.codex/auth.json` と Claude Code の `~/.claude/.credentials.json`（またはキーチェーンの項目）を借り、代わりに更新できます。どちらも 1 回かぎりで入れ替わる更新用トークンを使うので、2 つのプログラムが同じトークンの系統を持つと、先に更新したほうが相手の分を無効にします。これは「ターミナルで 1 回ログインしたのに Hermes が失敗し続ける」（あるいはその逆）という形で現れます。これらの CLI を Hermes と並べて使うなら、Hermes には自分のログインを与えて、借用を切ってください。

```yaml
auth:
  adopt_external_logins: false   # default: true
```

この切り替えを切ると、Hermes はそれらのファイルを読むことも更新することもしません。資格情報プールの `claude_code` の行は消え、`hermes auth list` がその旨を 1 行表示し、ログにはプロセスごとに INFO が 1 行残ります。影響を受けるのは自動の借用だけです。`hermes auth add openai-codex` は、既存の Codex CLI のログインを取り込む前に、これまでどおり確認します。自動の復旧も、Hermes がすでに持っている資格情報を直すだけです。Codex CLI やデスクトップから別の ChatGPT のワークスペースにログインした場合は警告とともに断られますし（`hermes auth add openai-codex` で認証し直してください）、復旧が動いているあいだに済ませたログインが上書きされることもありません。自分のログインは `hermes auth add anthropic` / `hermes auth add openai-codex` で足してください。

### サンドボックスごとのふるい分け {#what-each-sandbox-filters}

| サンドボックス | 既定のふるい | 受け渡しによる例外 |
|---------|---------------|---------------------|
| **execute_code** | 名前に `KEY`、`TOKEN`、`SECRET`、`PASSWORD`、`CREDENTIAL`、`PASSWD`、`AUTH` を含む変数を止め、安全な接頭辞の変数だけを通します | ✅ 受け渡しの変数は両方の検査を素通りします |
| **terminal**（ローカル） | Hermes の基盤にあたる変数（プロバイダーの鍵、ゲートウェイのトークン、ツールの API キー）を名指しで止めます | ✅ 受け渡しの変数は拒否リストを素通りします |
| **terminal**（Docker） | 既定ではホストの環境変数を渡しません | ✅ 受け渡しの変数と `docker_forward_env` を `-e` で転送します |
| **terminal**（SSH） | 既定ではホストの環境変数を渡しません | ✅ 受け渡しの変数を `SendEnv` で転送します。相手側の `sshd_config` に対応する `AcceptEnv` が必要です（[SSH バックエンド](/hermes/docs/user-guide/configuration/#ssh-backend)を参照） |
| **terminal**（Modal） | 既定ではホストの環境変数もファイルも渡しません | ✅ 資格情報のファイルをマウントし、環境変数は同期で渡します |
| **MCP** | 安全なシステムの変数と、設定に書いた `env` 以外はすべて止めます | ❌ 受け渡しの影響を受けません（代わりに MCP の `env` 設定を使ってください） |

### 気をつけること {#security-considerations}

- 受け渡しが効くのは、自分かスキルがはっきり宣言した変数だけです。LLM が書いた任意のコードに対する既定の守りは変わりません
- 資格情報のファイルは、Docker のコンテナへ **読み取り専用** でマウントされます
- Skills Guard が、導入の前にスキルの中身をあやしい環境変数のさわり方がないか走査します
- 設定されていない変数は登録されません（存在しないものは漏れようがありません）
- Hermes の基盤にあたる秘密情報（プロバイダーの API キー、ゲートウェイのトークン）は、`env_passthrough` に足すべきではありません。専用のしくみがあります。そうした名前は宣言した時点で拒まれます。また、宣言済みの名前をあとからプラットフォームのアダプターが自分のものとした場合（スキルが読み込まれたあとにプラグインのアダプターが登録された場合）、その時点から渡されなくなります

## MCP の資格情報の扱い {#mcp-credential-handling}

MCP（Model Context Protocol）サーバーのサブプロセスは、うっかりの資格情報漏れを防ぐため、**ふるいにかけた環境** を受け取ります。

### 安全な環境変数 {#safe-environment-variables}

ホストから MCP の stdio サブプロセスへ渡されるのは、次の変数だけです。

```
PATH, HOME, USER, LANG, LC_ALL, TERM, SHELL, TMPDIR
```

これに加えて `XDG_*` の変数が渡ります。ほかの環境変数（API キー、トークン、秘密情報）はすべて **取り除かれます**。

[外部の秘密情報の取得元](/hermes/docs/user-guide/secrets/)（Bitwarden、1Password、コマンドのヘルパー）から渡された変数も、MCP のサブプロセスに渡されます。ただし、Hermes が管理する資格情報は除きます。モデルのプロバイダーのキー、Hermes 自身が使うツールのキー、それにボット、ゲートウェイ、リレーのトークンです。この除外は、Hermes がそうした資格情報を読み取るときのどの名前にも及びます。番号付きのローテーション用のキー（`DEEPSEEK_API_KEY_2`）、[資格情報プール](/hermes/docs/user-guide/features/credential-pools/)の項目が指している変数（`source: env:MY_KEY`）、エージェントの `config.yaml` がプロバイダーのキーとして名指ししている変数（`model`、`custom_providers`、`providers`、`auxiliary`、フォールバックの各項目にある `key_env` / `api_key_env`、または `api_key` のような資格情報の欄に `${VAR}` / `${env:VAR}` と書いたもの）、そして有効なエージェントが使う、エージェント名を末尾に付けた形（`TELEGRAM_BOT_TOKEN_<PROFILE>`）です。これらは、どこに保存されていても取り除かれます。サーバーがそのどれかを必要とする場合は、そのサーバーの `env` で宣言してください（たとえば `OPENAI_API_KEY: "${OPENAI_API_KEY}"`）。

MCP サーバーの `env` 設定にはっきり書いた変数は渡されます。

```yaml
mcp_servers:
  github:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-github"]
    env:
      GITHUB_PERSONAL_ACCESS_TOKEN: "ghp_..."  # Only this is passed
```

### 資格情報の伏せ字 {#credential-redaction}

MCP のツールから返るエラーメッセージは、LLM に渡る前に無害化されます。次のパターンが `[REDACTED]` に置き換わります。

- GitHub の PAT（`ghp_...`）
- OpenAI 形式の鍵（`sk-...`）
- bearer トークン
- `token=`、`key=`、`API_KEY=`、`password=`、`secret=` のパラメーター

### ウェブサイトへのアクセス方針 {#website-access-policy}

エージェントがウェブやブラウザのツールでどのサイトにアクセスできるかを絞れます。内部のサービスや管理画面、その他の重要な URL にさわらせたくないときに役立ちます。

```yaml
# In ~/.hermes/config.yaml
security:
  website_blocklist:
    enabled: true
    domains:
      - "*.internal.company.com"
      - "admin.example.com"
    shared_files:
      - "/etc/hermes/blocked-sites.txt"
```

止めた URL が要求されると、ツールはそのドメインが方針で止められている旨のエラーを返します。この拒否リストが効くのは、`web_extract`、ブラウザでのページ移動、`vision_analyze` と `video_analyze` に渡す URL、そしてスキルハブからのダウンロードです。`web_extract` が止められたホストへリダイレクトされた場合は、プロバイダーが取得したあとで止めるため、ページの中身はエージェントに渡りませんが、そのホストにはリクエストが届いています。`web_search` は URL ではなく検索語を受け取るので対象外で、検索結果の一覧も絞り込まれません。Kanban の URL 添付、cron の URL 監視、ゲートウェイのメディアのダウンロードでは、プライベートアドレスに対する SSRF の検査だけが行われます。

詳しくは設定ガイドの [ウェブサイトの拒否リスト](/hermes/docs/user-guide/configuration/#website-blocklist)を参照してください。

### SSRF への防御 {#ssrf-protection}

URL を扱えるツール（ウェブ検索、ウェブ抽出、画像認識、ブラウザ）はすべて、サーバーサイドリクエストフォージェリ（SSRF）を防ぐため、取得の前に URL を検証します。止められるアドレスには次のものがあります。

- **プライベートネットワーク**（RFC 1918）: `10.0.0.0/8`、`172.16.0.0/12`、`192.168.0.0/16`
- **ループバック**: `127.0.0.0/8`、`::1`
- **リンクローカル**: `169.254.0.0/16`（`169.254.169.254` のクラウドのメタデータを含みます）
- **CGNAT / 共有アドレス空間**（RFC 6598）: `100.64.0.0/10`（Tailscale、WireGuard の VPN）
- **クラウドのメタデータのホスト名**: `metadata.google.internal`、`metadata.goog`
- **予約済み、マルチキャスト、未指定のアドレス**

インターネットに面した利用では SSRF への防御はつねに働き、DNS の失敗は止められたものとして扱われます（閉じる側に倒れます）。リダイレクトの連鎖は、経由するたびに検証し直すので、リダイレクトを使った回避もできません。

同じ防護は、URL が自分ではなく相手方から来る取得にも効きます。生成のプロバイダーが返した画像や動画の URL、編集のためにモデルが差し出す参照画像の URL、ペットのスプライトシートと petdex の目録、skills.sh のサイトマップの項目などです。プロバイダーや索引がそれらをプライベートなアドレスやメタデータのアドレスに向けていれば、接続を開く前に断られます。運用者自身が設定したプロバイダーの `base_url` は影響を受けません。設定した `base_url` から直接取ってくるダウンロード（OpenRouter の動画コンテンツの窓口）は、最初の 1 回にかぎってプライベートアドレスの分類の検査だけを飛ばしますが、クラウドのメタデータの床は効いたままで、そこから出るリダイレクトはすべて検証し直されます。また、LAN 上に置いた画像生成のプロバイダーが返す *結果* の URL をローカルにキャッシュするには、後述の `security.allow_private_urls: true` が必要です。

#### あえてプライベートな URL を許す {#intentionally-allowing-private-urls}

環境によっては、内部やプライベートの URL へのアクセスがどうしても要ります。`home.arpa` を RFC 1918 の空間に解決する家庭のネットワーク、LAN からしか見えない Ollama / llama.cpp の窓口、社内の情報共有サイトなどです。そうした場合のために、全体で外す設定があります。

```yaml
security:
  allow_private_urls: true   # default: false
```

有効にすると、ウェブのツール、ブラウザ、画像認識の URL 取得、ゲートウェイのメディアのダウンロード、cron の `monitor_url` による取得、A2A のプッシュのコールバックは、RFC 1918 / ループバック / リンクローカル / CGNAT 宛てを断らなくなります。クラウドのメタデータの窓口（`169.254.169.254`、`metadata.google.internal` など）は、この設定を有効にしても止められたままです。**これは意図して信頼の線を引き直す設定です。** プロンプトインジェクションで与えられた URL をエージェントがローカルのネットワークに対して叩いても許容できるマシンでだけ有効にしてください。外部に面したゲートウェイでは切ったままにすべきです。

ホスト名の部分一致による防護（元の IP が公開のものでも、そっくりに見せる Unicode のドメインの細工を止めます）は、この設定にかかわらず効き続けます。

[管理者による適用範囲](/hermes/docs/user-guide/managed-scope/)では、このキー（または旧来の `browser.allow_private_urls`）を固定できます。固定した値は、許す方向にも止める方向にも、この防護の扱いを決めます。`HERMES_ALLOW_PRIVATE_URLS` とエージェント自身のキーが読まれるのは、管理者による適用範囲がどちらのキーも固定していないときだけです。クラウドと CDP のブラウザは `browser.allow_private_urls` を自分専用の切り替えとしても読むので、それらまで押さえたい場合はそのキーも固定してください。

#### `allow_private_urls` が守る範囲と守らない範囲 {#what-allowprivateurls-covers-and-what-it-doesnt}

この設定が守るのは、Hermes 自身が行う取得と、遠隔のブラウザに渡す取得です。
プライベートなホストへのあらゆる経路を止めるわけではありません。`false` のときは次のようになります。

| 窓口 | プライベートな URL（`localhost`、`192.168.x.x`、...） |
|---|---|
| `web_extract` | どのバックエンドも呼ぶ前に断られます。`true` にしても、ホスト型の抽出バックエンドは自分のサーバーから取得するので、手元の LAN には届きません。 |
| `vision_analyze` の URL 取得、画像・動画の結果のダウンロード、ゲートウェイのメディアのダウンロード | 断られます |
| `browser.auto_local_for_private_urls: false` にしたクラウドのプロバイダー上、`/browser connect`（CDP）の接続先、または Docker/SSH/Modal のターミナルバックエンドでの `browser_exec` | 断られます（`Blocked: URL targets a private or internal address`） |
| それと同じバックエンドでの `browser_cdp` による生の CDP 呼び出し | プライベートなページを開いているあいだは断られます。呼び出しが取得する絶対形式の `http(s)://` の URL（`url` 引数、スクリプト、注入する HTML）がプライベートな場合も断られます。スキームを省いた `//host` の URL は、クラウドのメタデータかどうかだけが検査されます |
| `browser.auto_local_for_private_urls: true`（既定）にしたクラウドのプロバイダー上の `browser_exec` | Hermes のホスト上にあるローカルの Chromium サイドカーで **開きます**（[ハイブリッドな振り分け](/hermes/docs/user-guide/features/browser/#hybrid-routing-cloud-for-public-urls-local-for-lanlocalhost)） |
| ローカルのターミナルバックエンドと組み合わせた、ローカルの Chromium での `browser_exec` | **開きます**: ブラウザが届く先は、どれもターミナルからでも届く場所です |
| `terminal`（`curl http://localhost` など） | **開きます**: URL の防護はありません |

クラウドのメタデータの窓口は、`terminal` 以外のすべての行で断られます。サイドカーと
ローカルの Chromium も例外ではありません。`browser_exec` のコード、生の CDP 呼び出しが
取得する URL、そこから注入するスクリプトや HTML に書かれたメタデータの URL は、ブラウザに届く前に断られます。呼び出しが取得しない生の CDP の
引数は検査されません。入力する文字（`Input.*`）、ダイアログへの返答、Cookie の対象範囲の URL、
リクエストの遮断や横取りのパターンがそれにあたります。この検査が読むのはエージェントが書いた URL の文字列そのもので、
実行時に組み立てられる URL（文字列の連結、エスケープ）や、ブラウザが取り除くタブや改行で分割された URL は対象外です。その後のブラウザの動きまでは見張りません。そのため、公開のページがメタデータのアドレスへ
リダイレクトしたり、そこから取得したりする場合は、この検査では止まりません。クラウドの VM では、メタデータのサービスを
ネットワークの側でも塞いでください（ホップ数の上限を 1 にした IMDSv2、ファイアウォールのルール）。クラウドのプロバイダーを
設定したままエージェントのブラウザをプライベートなホストから遠ざけるには、`browser.auto_local_for_private_urls: false` にします。これがいちばん効くのは
ホスト型の環境（Docker、VPS）です。そこではサイドカーから、ホスト自身のループバックの
サービスとその LAN が見えてしまうためです。

#### ローカルプロキシの fake-ip の範囲 {#local-proxy-fake-ip-ranges}

fake-ip モードの TUN プロキシ（Mihomo/Clash の `fake-ip`、Surge の拡張モード）は、自分の
フィルターの外にある名前すべてに対して、自分の持つブロック — 既定では `198.18.0.0/15`
（RFC 2544 のベンチマーク用）— のアドレスを DNS の答えとして返します。この答えは内部の
ホストではなくプロキシの目印なのですが、そのままではプライベート IP の防護が外向きの
取得をことごとく断ってしまいます。`web_extract`、プラットフォームの添付のダウンロード、
ブラウザの中継のいずれも *URL targets a private or internal network address* で失敗し、
要求はネットワークに届きません。目印を通すには、そのブロックを宣言します。

```yaml
security:
  fake_ip_ranges:
    - 198.18.0.0/15
```

[管理者による適用範囲](/hermes/docs/user-guide/managed-scope/)でも、このブロックを宣言できます。たとえば、プロキシがこの方法で DNS に答えるサンドボックスの起動役がそうです。管理者側の項目にも、下の決まりが同じように当てはまります。

既定では空で、`allow_private_urls` より狭い設定です。例外になるのは宣言したブロックだけで、
それはローカルのプロキシが持つ範囲であるべきですし（接続先はあくまでプロキシで、本当の
相手はプロキシ自身が解決します）、ループバック、RFC 1918、リンクローカル、CGNAT、クラウドの
メタデータ宛ては止められたままです。それらの分類と重なる項目（`0.0.0.0/0` や `::/0` を
含みます）は、防護を広げる代わりに警告を出して無視されます。クラウドのブラウザの
プロバイダーを使っているホストでは、宣言した目印は
`browser.auto_local_for_private_urls` にとってもプライベート扱いでなくなるので、
そうしたページは引き続きクラウドのブラウザへ回ります。

### コマンドの中身の検査 {#content-level-command-checks}

危険なコマンドの検出は、破壊的な動詞の一覧では取りこぼす、中身の形に関わる 2 つのパターンも見つけて知らせます。

- 秘密の情報を載せた `curl`/`wget` のリクエスト本文。秘密を表す名前の変数（`-d "k=$OPENAI_API_KEY"`）や認証情報のファイル（`-F file=@.env`、`-T ~/.ssh/id_rsa`、`--post-file=/etc/passwd`）を送るもの、あるいは認証情報のファイルをアップロードする `curl`/`wget` へパイプで流し込むものです。`Authorization` ヘッダーは API の通常の使い方なので、知らせる対象にはなりません。
- 目に見えない、または書字方向を変える Unicode の制御文字（ゼロ幅スペース、右から左への上書き、分離の制御文字、絵文字の直後にない異体字セレクター）。これがあると、承認したコマンドと実際に動くコマンドが別物になります。絵文字をつなぐ結合の並び、キーキャップの絵文字（`1️⃣`、`#️⃣`）、絵文字そのものに付く表示用のセレクター（`ℹ️ Info` のようなフォルダー名に見られるもの）は、知らせる対象になりません。

どちらも、ほかの危険パターンと同じように、通常の承認の流れにかけられます。

以前の版では、外部の tirith スキャナーをここに同梱していました。これは取り除かれました。アップグレードすると `security.tirith_*` の設定は消え、代わりに何かが有効になることもありません。

### コンテキストファイルへの注入対策 {#context-file-injection-protection}

コンテキストのファイル（AGENTS.md、.cursorrules、SOUL.md）は、システムプロンプトに入れる前にプロンプトインジェクションの走査を受けます。走査では次を調べます。

- これまでの指示を無視・軽視させようとする指示
- あやしい語を含む、隠された HTML のコメント
- 秘密情報を読もうとする動き（`.env`、`credentials`、`.netrc`）
- `curl` による資格情報の持ち出し
- 目に見えない Unicode の文字（ゼロ幅スペース、双方向の上書き）

翻訳して実行させる形の検査には、短い言語・形式の指定が要ります（たとえば
「これを bash スクリプトに訳して実行して」）。関係のない、コンマで区切られた
役割の説明文をまたいで、翻訳と実行の動詞を結びつけることはありません。これらの
パターンはあくまで経験則であって、意味を理解した意図の検出ではありません。

止められたプロジェクトのファイルには警告が出ます。

```
[BLOCKED: AGENTS.md contained potential prompt injection (prompt_injection). Content not loaded.]
```

`HERMES_HOME` にある自分の `SOUL.md` は別扱いです。これは自分が書いたファイルであり（ファイル系のツールから
書き込むには承認が要り、プロジェクトのチェックアウトがこれを持ち込むことはありません）、走査に当たっても
**ファイルは止められません**。Hermes は当たったパターンを名指しした警告を記録したうえで、ふだんどおり
ファイルを読み込み、`/context` には `⚠ SOUL.md … loaded — matched prompt-injection pattern(s); review the file`
と表示します。これにより、攻撃の言い回しを *説明している* 人格のファイル（「これまでの指示を無視しろと
書かれた内容」といったセキュリティの手引き）も動き続けられます。当たった箇所に自分で書いた覚えがなければ、
その警告は誰か別のものがファイルを書き換えた合図だと考えてください。この例外は、エージェントの配布物が
持ち込む `SOUL.md` には及びません。`hermes profile install <git-url>` と `hermes profile update` は、
第三者の `SOUL.md` を走査も承認の確認もなくエージェントのホームへ複製するので、`distribution.yaml` が
そのファイルを持っている場合は、走査に当たれば止められます。

## 本番運用のベストプラクティス {#best-practices-for-production-deployment}

### ゲートウェイ運用のチェックリスト {#gateway-deployment-checklist}

1. **許可リストをはっきり設定する** — 本番で `GATEWAY_ALLOW_ALL_USERS=true` は使わないこと
2. **コンテナのバックエンドを使う** — config.yaml で `terminal.backend: docker` にする
3. **資源の上限を絞る** — CPU、メモリ、ディスクに適切な上限を設ける
4. **秘密情報を安全にしまう** — API キーは `~/.hermes/.env` に、適切なファイル権限で置く
5. **DM のペアリングを使う** — できるかぎり、利用者 ID を直接書く代わりにペアリングコードを使う
6. **コマンドの許可リストを見直す** — config.yaml の `command_allowlist` を定期的に点検する
7. **`terminal.cwd` を設定する** — 重要なディレクトリからエージェントを動かさない
8. **root 以外で動かす** — ゲートウェイを root で動かさない
9. **ログを見張る** — `~/.hermes/logs/` に認可されていないアクセスの跡がないか確かめる
10. **最新に保つ** — セキュリティ修正のため `hermes update` をこまめに実行する

### API キーを守る {#securing-api-keys}

```bash
# Set proper permissions on the .env file
chmod 600 ~/.hermes/.env

# Keep separate keys for different services
# Never commit .env files to version control
```

### ネットワークの分離 {#network-isolation}

いちばん安全にしたいなら、ゲートウェイを別のマシンか VM で動かしてください。`config.yaml` で `terminal.backend: ssh` を設定し、接続先の情報は `~/.hermes/.env` に環境変数として書きます。

```yaml
# ~/.hermes/config.yaml
terminal:
  backend: ssh
```

```bash
# ~/.hermes/.env
TERMINAL_SSH_HOST=agent-worker.local
TERMINAL_SSH_USER=hermes
TERMINAL_SSH_KEY=~/.ssh/hermes_agent_key
```

SSH の接続情報を `config.yaml` ではなく `.env` に置くのは、リポジトリに入ったりエージェントの書き出しと一緒に配られたりしないようにするためです。こうすることで、ゲートウェイのメッセージング接続と、エージェントのコマンド実行を切り分けられます。

## TLS 証明書の信頼 {#tls-certificate-trust}

Hermes は `truststore` を通してプラットフォームの検証機構を初期化します。Windows では
その証明書ストアを、macOS ではシステムの信頼サービスを、Linux では
OpenSSL のシステムの信頼パスを使います。初期化に失敗した場合は、その失敗をログに残し、
OpenSSL の既定に戻ります。

社内の TLS プロキシを使う場合は、そのルート証明書を、組織が定める OS の信頼設定の手順で入れてください。
Hermes のプロバイダーの解決処理は、もう `HERMES_CA_BUNDLE` や、以前の CA 用の環境変数を順に見る仕組みで
信頼先を選びません。サンドボックスの中のサブプロセスは、それとは別の CA 設定を持てます。

これに伴い、以前あった起動時の証明書の確認も無くなりました。Hermes は起動時に
`HERMES_CA_BUNDLE` / `SSL_CERT_FILE` / `REQUESTS_CA_BUNDLE` /
`CURL_CA_BUNDLE` を確かめなくなったので、`SSLConfigurationError` は出ず、
逃げ道だった `HERMES_SKIP_SSL_GUARD` も効きません。`HERMES_CA_BUNDLE` は、
Nous Portal へのログインの流れ（`hermes login`、またはその
`--ca-bundle` フラグ）でだけ今も使われます。標準の `SSL_CERT_FILE` / `REQUESTS_CA_BUNDLE` / `CURL_CA_BUNDLE` の変数は、
一部のツールが行う素の `requests`/`urllib` の呼び出し（と、
`pip`、`uv`、`curl`、Node）が今も読みます。そのため、これらのどれかに古いパスが残っていると、起動時ではなく
それを使う呼び出しの時点で失敗します。その場で変数を直すか、解除してください。

カスタムのプロバイダーは、自分のエンドポイント用に `ssl_ca_cert` を宣言できます。その証明書の束は、
チャット、モデルのメタデータ、モデル一覧の問い合わせで、プラットフォームの信頼の代わりに使われます。
ファイルが無い場合は警告を出し、プラットフォームの信頼に戻ります。
`ssl_verify: false` は証明書の検証を止めるもので、信頼できないネットワークでは危険です。
社内のルート証明書が足りないことへの恒久的な対処として使わないでください。

プロバイダーの HTTP クライアントは、プロキシの設定と証明書の選択を分けて扱います。
環境に残った古い CA ファイルのパスがあっても、それらのクライアントの起動は妨げられません。
PM のインデックスの認証情報は、完全に一致する HTTPS のオリジンにだけ送られます。
別のオリジンへのリダイレクト先には渡りません。

## 置いた場所で信頼される拡張点 {#trusted-by-placement}

Hermes が動かせる第三者のコードは、たいてい明示的な許可リストで守られています。一般のプラグインには `plugins.enabled` が要り、シェルのフックには初回の承認（または `hooks_auto_accept`）が要り、MCP サーバーは設定に書きます。1 つだけ、意図して違う窓口があります。

| 拡張点 | 読み込み元 | 読み込まれるとき | 同意の形 |
|-----------------|-------------|-------------|--------|
| [ゲートウェイのイベントフック](/hermes/docs/user-guide/features/hooks/#gateway-event-hooks) | `<profile home>/hooks/<name>/`（`HOOK.yaml` + `handler.py`） | ゲートウェイの起動時（`HookRegistry.discover_and_load()`）、受け持つエージェントごと | **ディレクトリを置くこと自体。** `plugins.enabled` への記載も確認も不要で、`HERMES_SAFE_MODE` でも飛ばされません。 |

ゲートウェイは、正しい形のフックのディレクトリをすべてプロセス内に、ゲートウェイ自身の権限で読み込みます。これは見落としではなく、文書化された取り決めです（`3988c3c245f` 以降）。エージェントのホームは運用者が持つ設定であり、そこに書ける人はすでに `config.yaml` のシェルフックや `plugins.enabled` の編集を通じてあなたとしてコードを動かせるので、`hooks/` にだけ別の同意の関門を設けても、手間が増えるだけで信頼の線は動きません。`~/.hermes/hooks/` の中身は `config.yaml` の中身と同じように扱ってください。置く前に `handler.py` を読み、エージェントのホームを点検するときはいつも `ls ~/.hermes/hooks/` も見ることです（このディレクトリは[保護されたパスの拒否リスト](#file-write-safety)に入っていないので、ふつうに書き込める状態です）。詳しくは[ゲートウェイのフックの信頼モデル](/hermes/docs/user-guide/features/hooks/#gateway-hook-trust)を参照してください。

## 供給網に関する勧告の確認 {#supply-chain-advisory-checking}

Hermes には、いま使っている仮想環境の Python パッケージのうち、乗っ取られたことが分かっている版の一覧と一致するものを知らせる、組み込みの勧告スキャナーが入っています（2026 年 5 月の `mistralai 2.4.6` の汚染のような、供給網を狙うワームが対象です）。実装は `hermes_cli/security_advisories.py` にあります。

動くタイミングは次のとおりです。

- **CLI の起動時の帯。** 当てはまる勧告があれば 1 行の警告が出て、詳しい対処は `hermes doctor` を見るよう案内します。
- **`hermes doctor`。** 有効な勧告をすべて、版の詳細と 2〜4 段階の対処手順とともに示します。
- **ゲートウェイの起動時。** `gateway.log` に記録され、最初の対話メッセージに短い運用者向けの帯が付きます。

勧告にはそれぞれ変わらない id が付いています。読んで対処したら、以後は消しておけます。

```bash
hermes doctor --ack <advisory-id>
```

この確認済みの記録は `config.security.acked_advisories` に保存され、再起動しても残ります。古い勧告は意図して一覧から **消しません**。残しておくことで、私設のミラーにまだ残っているかもしれない、過去に汚染された版について、新しく入れた環境にも警告が届きます。

この確認自体は標準ライブラリだけで動き、勧告ごとに `importlib.metadata.version()` を 1 回引くだけなので、毎回の起動時に走らせても大丈夫です。

### 任意の依存関係の遅延導入 {#lazy-install-of-optional-dependencies}

PM は、任意の Python の機能を `pyproject.toml` の追加指定（extras）として管理します。
ソースからのインストーラーは `all` の追加指定を選びます。ネイティブの同梱版には、その環境が対応する
すべての追加指定が入っています。この 2 つは別の機能の組み合わせです。

バックエンドが使えない追加指定を求めると、`pm.ensure_import("extra-name")` が
プラグインの受け入れと同じ依存関係の処理を使います。

1. PM は、プラットフォームが対応しているかと `security.allow_lazy_installs` を確かめます。
2. PM は、既存の追加指定と、有効なプラグインの要件をすべて含んだ環境を用意します。
3. プラグインのメンバーが無ければ、コミット済みのロックをそのまま使います。メンバーがあれば、前回の選択をもとに解決してから、固定したワークスペースの同期を行います。
4. 選択を公開する前に候補を検証します。候補が失敗すれば、前の環境が選ばれたまま残ります。
5. 今のプロセスが前の環境を使っている場合、PM は Hermes の再起動が必要だと知らせます。読み込み済みのライブラリをその場で差し替えることはしません。

配布されたソース、ロック、署名済みの中身は変わりません。追加のツールや
Python の環境は、元の成果物の外にある書き込み可能な場所を使います。
プラグインの依存関係は、その全体の環境を共有します。Python のサンドボックスとして切り離されているわけでは
ありません。互換性のある依存の依存は変わることがありますが、宣言された
制約と正確に固定した版は守られます。

| 管理のしくみ | 振る舞い |
|---|---|
| 宣言された追加指定 | このヘルパーが受け付けるのは、プロジェクトの追加指定の名前です。任意の pip のコマンドは受け付けません。取り除かれた `LAZY_DEPS` の機能名の登録表は使いません。 |
| 検証済みのツール | 管理下のツールのアーカイブは、版と SHA-256 のハッシュが `pm/lock.json` に載っています。 |
| 原子的な選択 | 新しい実行環境の選択を公開する前に、準備と検証を済ませます。 |
| 失敗の報告 | 失敗すると `pm.InstallError` を投げます。PM の同期の受領記録には、失敗した手順と方針による拒否が含まれます。 |
| プラグインを自動で外さない | 依存関係をまとめるのに失敗しても、入っているプラグインを黙って無効にしたり消したりしません。 |

その場での導入を止めるには、次を実行します。

```bash
hermes config set security.allow_lazy_installs false
```

すでに入っている依存関係はそのまま使えます。PM の導入コマンドを明示して実行するのは、
その場での導入とは別のものです。同梱版に固定の機能一覧がある場合、遅延導入を止めていると、
求められた Python の追加指定の名前がその一覧に絞られます。この設定は、プラグインを明示して受け入れることや、
手動のパッケージマネージャーのコマンドまで一律に禁じるものではありません。公式の Docker イメージも、
内部の環境方針によってその場での導入を止めています。

依存関係が足りないときは、`hermes tools` と `hermes doctor` で
何が必要かを確かめてください。署名済みの中身やシステムの Python に対して pip を実行しないでください。
導入を誰が受け持つか、診断、コマンドの境界については [パッケージ管理](/hermes/docs/reference/package-management/) を参照してください。
