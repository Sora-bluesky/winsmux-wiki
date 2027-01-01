---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "定期実行タスク（cron）"
description: "自然な言葉で自動タスクを予約し、ひとつの cron ツールで管理して、1 つ以上のスキルをひも付けます"
upstream_path: user-guide/features/cron.md
upstream_blob: 66f6b470eaa03e659c0cfd3def4eb676fdcb387e
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/cron
---

# 定期実行タスク（cron） {#scheduled-tasks-cron}

自然な言葉や cron 式で、タスクを自動的に実行するよう予約できます。Hermes は、schedule / list / remove と別々に分かれたツールではなく、アクション形式の操作をそなえた単一の `cronjob_manage` ツールで cron の管理を提供します。

## cron でいまできること {#what-cron-can-do-now}

cron ジョブでできることは次のとおりです。

- 一度きり、または繰り返しのタスクを予約する
- ジョブを一時停止する、再開する、編集する、手で発火させる、削除する
- ジョブの予定には手を付けずに、すでに走っている実行を止める
- ジョブにスキルを 0 個・1 個・複数ひも付ける
- 結果を、作成元のチャット、ローカルのファイル、設定済みのプラットフォーム宛先へ届ける
- 通常の静的なツール一覧を持つ、新しいエージェントセッションで実行する
- **no-agent モード**で実行する — スクリプトを予定どおり走らせ、その標準出力をそのまま届けます。LLM は一切関与しません（下の [no-agent モード](#no-agent-mode-script-only-jobs)の節を参照）
- **外部イベント**で発火する — `cron_job` を設定した webhook ルートは、次の予定時刻を待たずに、何かが起きた瞬間（PR にフィードバックが付いた、サービスがアラートを投げた）にジョブを発火させます。[イベント起動の cron ジョブ](/hermes/docs/user-guide/messaging/webhooks/#event-triggered-cron-jobs)を参照してください。

これらはすべて `cronjob_manage` ツールを通じて Hermes 自身からも使えます。つまり、普通の言葉で頼むだけでジョブの作成・一時停止・編集・削除ができ、CLI は要りません。

### Hermes が代わりに予約するジョブ {#jobs-hermes-schedules-for-you}

Hermes はジョブについて自分から動きます。期限のあることや、あなた自身のために見張っておく価値のあること（予定、旅行、締め切り、習慣、まだ返していない返信、あとで見直したい価格やページ）を話に出すと、役に立ちそうなジョブを作り、何を予約したかを 1 行で伝えます。たいていは一度きりか、数回だけ動くジョブです。事前にどこまで確認するかは、そのジョブに何ができるかで変わります。判断のもとになるのは、実際に保存される形のジョブ（配信先、スクリプトの有無、ツールセット）と、依頼がどこから来たかであって、モデル自身の申告が使われることはありません。

| 区分 | どんなジョブか | どうなるか |
|---|---|---|
| あなたが頼んだもの | このターンのあなた自身のメッセージで頼んだもので、ジョブにできるのがあなたへのメッセージ送信だけの場合（宛先は自分のチャット、Inbox、ホームチャンネルのいずれか。スクリプトなし、読み取り専用のツールセット、モデルの固定なし） | 承認用のモデル（`auxiliary.approval`）が、あなたのメッセージとジョブを手早く照らし合わせます。承認されると確認カードなしで保存され、Hermes はジョブの名前と取り消しのコマンド（`/cron remove <id>`）を 1 行で返します。Desktop アプリでは、コマンドの代わりに返信の下へ Undo ボタンが表示されます。これを使うと、ジョブが無くなったことが、あなたの次のメッセージのときに Hermes へ伝わります。それ以外の判定、エラー、承認用のモデルが無い場合は、代わりにカードが表示されます。黙って保存されることはありません。Hermes がそのメッセージに取り組んでいる最中に方向を変えたり訂正したりした場合も、気が変わった可能性があるので、カードが表示されます。 |
| Hermes が提案したもの | Hermes のほうから提案したもので、あなたにメッセージを送るだけの場合 | Hermes が作業している間は何も保存されません。返信が終わると、そのターンで提案したすべてのジョブが、何ステップかかったかにかかわらず 1 枚のカードに並びます（複数あるときの見出しは **Schedule these jobs?**）。CLI、TUI、Desktop ではジョブごとにチェックボックスが付き、メッセージングのプラットフォームでは、ボタンでカード全体を許可するか拒否します。CLI、TUI、Desktop ではそのあと、保存したジョブ、外したジョブ、保存できなかったジョブが 1 行で示されます。あなたの答えは、次のメッセージのときに Hermes へ伝わります。途中で止めたターンや失敗したターンではカードは表示されません。提案は破棄され、そのことが Hermes に伝わります。 |
| 外へ働きかけるもの | 自分のチャット以外の場所へ投稿できる、スクリプトを走らせる（コードが表示されます）、または書き込み・コードの実行・アプリへの接続ができるツールセットを使う場合 | 毎回、確認する理由を添えた専用のカードが表示されます。**Always allow new jobs** の対象になることはありません。 |

Hermes がツールセットを指定せずに作り、あなたにメッセージを送るだけのジョブは、読み取り専用のツールセット `web`、`search`、`x_search`、`vision`、`session_search` のうち、`cron` プラットフォームで有効にしているものだけで動きます（MCP サーバーは使わず、有効なものがひとつも無ければツールなしになります）。そのため、区分は実際に動くジョブの内容と食い違いません。あとから `cron` プラットフォームのツールセットを絞ると、これらのジョブも絞られます。逆に広げても、あなたが承認した範囲を超えて増えることはありません。ジョブのツールセットを自分で変えたあとは、その一覧のとおりに動きます。それ以上のもの（ターミナル、ファイル、ブラウザ、MCP サーバー）が必要なジョブは、そのツールセットを名指しする必要があり、その場合は外へ働きかけるものとして扱われます。どのカードにも、表示された理由（あなたの発言を引用します）、ジョブがいつ動いていつ止まるか（`1 run only`、`3 runs, last ...`、`runs until you stop it`）、使うモデル、結果を誰が見るかが書かれています。

**Deny** を選ぶと何も保存されません。**Always allow new jobs** はずっと有効です。`config.yaml` の `command_allowlist` に `cron_create` として保存され、その項目を消すまで、以後のすべてのセッションで効き続けます（**Allow for this chat** が効くのはそのセッションの間だけです）。これで出なくなるのは*Hermes が提案したもの*のカードです。該当するジョブはすぐに保存され、Hermes は何を保存したかを 1 行で伝えます。外へ働きかけるジョブと、すべての編集については、引き続き確認します。**Change this job?** のカードは、既存のジョブのプロンプト、予定、実行回数、配信先、監視、スクリプト、ツールセット、作業ディレクトリ、モデルの変更を、それぞれ「変更前 → 変更後」の形で並べます。あなたが一時停止したジョブを Hermes が再開する前にも確認します。一時停止、実行、削除で確認することはありません。カードに示された実行時刻が過ぎてから答えても、何も保存されません。その実行がカード自体の期限より先に来る場合は、カードに *Answer before …* と表示されます。

#### いま済ませた作業を繰り返す {#repeating-a-task-you-just-had-done}

CLI、TUI、Desktop アプリでは、Hermes が終えたばかりの作業を、これからも繰り返すかどうか持ちかけてくることもあります。朝のニュースのまとめ、週次のレポート、受信トレイの要約、価格や状況の確認といった作業です。この提案は、返信の下に同じカードで表示されます。予定と指示はあらかじめ入力されていて、理由には *you just had this done once* と書かれています。あなたが許可しないかぎり、何も保存されません。その作業でファイル、ターミナル、アプリを使っていた場合は、ジョブもそれらを使えることがカードに書かれます。

この機能はまず試験的に提供しています。対象は、[メトリクスを共有している](/hermes/docs/developer-guide/relay-shared-metrics/)新規インストールの半数で、あなたの端末の上で無作為に選ばれます。それ以外の人への提供は、その結果を待ってからになります。

提案は、ひとつの作業につき 1 回だけです。カードを拒否するか、答えずに次のメッセージを送ると、Hermes がその作業をもう一度提案することは、そのチャットでも以後のチャットでもありません。ひとつのチャットに表示される提案は、多くても 1 回です。次の場合、提案は出ません。一度きりの作業（文章を書く、翻訳する、何かを直す、事実を調べる）、すでにあなたのジョブのどれかが受け持っている作業、予約実行・サブエージェント・`hermes chat -q`・メッセージングアプリの中、**Always allow new jobs** を選んだあと、ローカルのサーバーで動くモデルを使っているときです。

提案するかどうかを決めるために、Hermes は返信のあと、チャットで使っているモデルに短い質問を 1 つ追加で送ります。送るのは作業でツールを使ったときだけで、ひとつのチャットにつき多くても 3 回です。この質問はチャットのプロンプトキャッシュを再利用し、セッションの使用量には `routine_offer` として表示されます。

#### 承認の扱いと、提案を止める方法 {#approvals-and-turning-it-off}

カードは `approvals.mode` に従いません。承認を off や yolo にしていても、新しいジョブと編集については確認します。カードに答えられる人がいない場所（予約が許可された cron の実行、`hermes chat -q`、kanban のワーカー、API サーバー、そのほかの無人のプラットフォーム）では、これまでどおりジョブはすぐに保存され、Hermes に提案を促す指示も出ません。CLI、ダッシュボード、Desktop の Scheduled Jobs ページから自分で作るジョブでは、確認は出ません。一時停止中のジョブは、どの一覧（チャットの `/cron list`、`hermes cron list`、ダッシュボード）にも、一時停止中の印付きで表示されます。

Hermes が作るジョブを、自分が頼んだものだけにするには、次のように設定します。

```yaml
cron:
  proactive: false   # default: true
```

こうすると、次のセッションから、ジョブを提案するようにという指示が Hermes に渡されなくなります。リマインダーを頼むことはこれまでどおりでき、上の区分に従って処理されます。終えた作業を繰り返すかどうかの提案は、すぐに止まります。

また、新しい自動化の提案（`/suggestions`）がひとりでに追加されることもなくなります。たとえば、インストールしたスキルが予定を持ちかけてくる場合や、プラグインが予定を提案する場合です。この設定は、提案の保存先となるプロファイルから、保存するその時点で読み取られます。そのため、別のプロファイルで出た提案が、切り替えたあとに追加されることはありません。オンかオフか Hermes が読み取れない値（`proactive: maybe`）は、直すまでオフとして扱われます。`/suggestions catalog` を使えば、頼んだひな形はこれまでどおり追加され、保留中の提案も一覧に残ります。

:::tip
**cron ジョブはどのモデルで動くのか。** 発火時の解決順は、ジョブごとの固定 → `config.yaml` の `cron.model` → `hermes model` のメインエージェントのモデル、です。

- **ジョブごとの固定** — そのジョブ自身がモデルを持っている状態です。特定のモデルを指定するには、ダッシュボード、`hermes cron create/edit --model … --provider …`、あるいは `~/.hermes/cron/jobs.json` の編集を使います。**いま使っているメインのモデルをそのまま固定する**なら `hermes cron create/edit --pin` です（エージェントの `cronjob_manage` ツールでも `pinned=true` で同じことができますが、あなたが頼んだときだけです）。`--unpin`（`pinned=false`）で固定を外せます。エージェントがジョブを*別の*モデルへ向けることはできません。推論の固定は利用者が持つものです。
- **`cron.model` / `cron.model_provider`** — cron 群ぜんたいの既定です。固定されていないジョブはすべてこのモデルで動き、チャット用のモデルとは切り離されます。いちど設定しておけば（`hermes config set cron.model <name>`）、`hermes model` や `/model` でチャットのモデルを切り替えても cron 群には触れません。
- **メインエージェントのモデル** — 上のどちらも設定されていないとき、ジョブは**発火したその時点**で `hermes model` / `/model` に設定されているモデルで動きます。メインのモデルを変えれば、固定していないジョブは次の実行からそれに従います。

どのプロバイダーに解決される場合でも、そのプロバイダー固有のリクエスト設定（カスタムプロバイダー向けの `extra_body`/`extra_headers` といった `request_overrides` など）は、対話セッションと同じように予約実行にも引き継がれます。

`hermes setup --portal` は OAuth の更新が自動なので、無人の実行では最も手間の少ない選択肢です。[Nous Portal](/hermes/docs/integrations/nous-portal/)を参照してください。
:::

:::tip
**ジョブごとの推論エフォート。** ジョブは、モデルの固定とは別に、自分の思考レベルを固定できます。`none`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max`、`ultra` のいずれかです。設定すると、そのジョブの実行についてはグローバルの `agent.reasoning_effort` と、モデルごとの `agent.reasoning_overrides` の両方を上書きします（`none` は思考を無効にします）。設定は `hermes cron create/edit --reasoning-effort high` で行い、編集時に空文字を渡すと固定を外して再び設定ファイルに従います。（エージェントの `cronjob_manage` ツールには意図的に出していません。モデルの設定は利用者が決めることだからです。）モデルが対応していないレベルは、リクエストの時点でプロバイダーが丸めるか省きます。上限が `high` のモデルに `xhigh` を固定すると `high` で動きます。この固定は `no_agent` のジョブには効きません（調整すべき LLM 呼び出しがないためです）。重い定期分析は `high` で、安い繰り返しジョブは `minimal` で、というように、グローバル既定に触れずに使い分けられます。
:::

:::warning
cron から実行されたセッションは、さらに cron ジョブを作ることができません。Hermes は、予約が暴走して連鎖するのを防ぐため、cron の実行中は cron 管理ツールを無効にします。
:::

## 受け付けた実行の復旧 {#admission-recovery}

エージェントを使う実行は、出力と、消えずに残る配信への引き渡しが記録されるまで、発火したときの識別子を持ち続けます。
スケジューラーは tick のたびに、持ち主が再起動したあとも含めて、終わっていない受付記録を突き合わせます。
最終結果がわかっているものは、エージェントをもう一度動かさずに配信の待ち行列へ引き渡されます。引き渡しや記録が重複しても、
元の発火の識別子が使われます。送信を確保したあとに中断された配信は、結果不明のまま残り、
自動で再送されることはありません。

中断された実行や、準備済みなのに見つからない発火は、運用者が確認するまで一時停止のまま残ります。
復旧の処理がそれに対して新しい受付を作ることはありません。一時停止したジョブは、完了した結果が復旧できた場合でも
自動では再開されません。`hermes cron run` は、同期実行が失敗したとわかっている場合に 0 以外の終了コードを返します。
バックグラウンドでの発送は、成功か失敗かの最終判定ではありません。

## 実行をまたいで位置を覚えておく {#remember-a-cursor-between-runs}

最後に処理した issue の ID のような小さな状態は、ジョブのメモ帳に残せます。指定するのは表示名ではなく、`hermes cron list` に出る**ジョブ ID** です。

```bash
hermes cron notepad JOB_ID set cursor 42
hermes cron notepad JOB_ID get cursor
hermes cron notepad JOB_ID list
hermes cron notepad JOB_ID delete cursor
```

予定で動くエージェントのプロンプトには、空でないメモが載ります。秘密の情報は保存しないでください。位置を進めるのは、処理が成功してからにします。1 つの値には UTF-8 の文字列を 16 KiB まで、ジョブごとの合計ではキーも含めて 64 KiB まで入ります。ジョブを削除すると、そのメモも消えます。

`cron/output/JOB_ID/` の下にある Markdown のファイルは、メモや実行の履歴とは別のものです。Hermes は既定で、ジョブごとに新しいほうから 50 個を残します。`cron.output_retention` を 0 以下の数にするのは、片づけを自分で管理する場合だけにしてください。

一度きりのジョブをもう一度予約するには、`hermes cron resume JOB_ID --at 2030-01-01T09:00:00Z` の日時を希望する未来の日時に変えて実行するか、**または** `hermes cron resume JOB_ID --run-now` を使います。手で試しに発火させる場合と違い、これは予定された実行そのものを変えます。

## 予約タスクを作る {#creating-scheduled-tasks}

### チャットで `/cron` を使う {#in-chat-with-cron}

```bash
/cron add "in 30m" "Remind me to check the build"
/cron add "every 2h" "Check server status"
/cron add "every 1h" "Summarize new feed items" --skill blogwatcher
/cron add "every 1h" "Use both skills and combine the result" --skill blogwatcher --skill maps
```

### 単体の CLI から {#from-the-standalone-cli}

```bash
hermes cron create "every 2h" "Check server status"
hermes cron create "every 1h" "Summarize new feed items" --skill blogwatcher
hermes cron create "every 1h" "Use both skills and combine the result" \
  --skill blogwatcher \
  --skill maps \
  --name "Skill combo"
```

### 自然な会話で {#through-natural-conversation}

Hermes に普通に頼みます。

```text
Every morning at 9am, check Hacker News for AI news and send me a summary on Telegram.
```

Hermes は内部で、統合された `cronjob_manage` ツールを使います。

## 発送前の設定検証 {#pre-dispatch-configuration-validation}

予約実行のためのエージェント機構を組み立てる前に、スケジューラーはそのジョブの設定が
実際に実行を成功させられるかどうかを検証します。

- プロバイダーの API キーが解決できること（固定していないジョブで `fallback_providers` の連鎖が
  設定されているときは省きます。主キーが欠けていてもフォールバック経路が救うことがあるためです。
  固定したジョブはその連鎖を使わないので、常に検査します）、
- ひも付いたスキルが使える状態であること（必要な環境変数・コマンド・認証情報ファイルが
  欠けていないこと）、
- 配信先のプラットフォーム宛先が分かっていて、ゲートウェイの認証情報が設定されていること
  （`local`/`origin` の宛先は検査しません）、
- そのジョブが自分の `enabled_toolsets` で名指しした MCP サーバーがすべて、このエージェント
  向けに少なくとも 1 つのツールを返せること。このゲートウェイで一度つながったことがあり、
  ネットワークの一時的な途切れ（ルーターの再起動、DNS の失敗）のあとでつなぎ直しているだけの
  サーバーは、実行を**止めません**。ジョブは解決できたツールで走り、どのサーバーを飛ばしたかは
  ゲートウェイの記録に残ります（途切れ 1 回につき 1 度）。このエージェントでは一度もつながって
  いないサーバー（URL や認証情報が違う、あるいは多重化の下で別のエージェントが持っている
  サーバー）や、認証情報の取り消しのような恒久的なエラーで止まっているサーバーは、実行を
  止めます。

検証に失敗すると、そのジョブの `last_status` は `blocked_config` になり、アラートは 1 回だけ
届き（毎回の tick では繰り返しません）、**LLM の呼び出しは行われません**。設定を誤った
ジョブがトークンを使うことはありません。次に正常な実行ができるとブロック状態は解除され、
以後にまた設定が壊れたときはアラートが出ます。

認証情報が見つからないという判定には、スケジューラーが読んだエージェント名と `HERMES_HOME` が
併記されます。たとえば `provider credential missing: No Codex credentials stored … [profile 'default', HERMES_HOME /opt/data]`
のように出ます。「同じ」認証情報を使っているはずの対話セッションでは動く、という場合は、そこに
出たパスとシェル側の `HERMES_HOME` を見比べてください。シェルの環境を引き継がずに起動した
ゲートウェイ（Docker の `HOME` と `HERMES_HOME` の取り違え、サービスのユニットなど）や、多重化
された衛星エージェントは、シェルが読むものとは別の `auth.json` と `.env` を読んでいます。

検証を無効にして、以前の挙動（実行が進み、途中で失敗する）に戻すには次のようにします。

```yaml
cron:
  preflight: false
```

あるいは `hermes config set cron.preflight false` を実行します。

## 固定していないジョブを新しいグローバル既定へ移す {#moving-unpinned-jobs-to-a-new-global-default}

固定していないジョブはメインエージェントのモデルに従うので、`hermes model` を変えると cron 群も
いっしょに動きます。あるジョブだけを*そのまま*にしておきたいときは、次のようにします。

```bash
hermes cron edit <job_id> --pin                                   # lock the current main model onto one job
hermes cron edit <job_id> --provider <provider> --model <model>   # pin an explicit model
hermes cron edit <job_id> --unpin                                 # follow the main model again
hermes config set cron.model <model>                              # every unpinned job, without touching chat
```

`hermes cron list` と `cronjob_manage` ツールは、ジョブごとに `pinned` を表示します。

## スキル付きの cron ジョブ {#skill-backed-cron-jobs}

cron ジョブは、プロンプトを実行する前に 1 つ以上のスキルを読み込めます。各スキルは、チャットで `/skill-name` と打ったときとまったく同じように読み込まれ、`config.yaml` から解決した `metadata.hermes.config` の値を含む `[Skill config ...]` ブロックも付きます。

### スキルがひとつのとき {#single-skill}

```python
cronjob_manage(
    action="create",
    skills=["blogwatcher"],
    prompt="Check the configured feeds and summarize anything new.",
    schedule="0 9 * * *",
    name="Morning feeds",
)
```

### スキルが複数のとき {#multiple-skills}

スキルは並べた順に読み込まれます。プロンプトは、それらのスキルの上に重ねる作業指示になります。

```python
cronjob_manage(
    action="create",
    skills=["blogwatcher", "maps"],
    prompt="Look for new local events and interesting nearby places, then combine them into one short brief.",
    schedule="every 6h",
    name="Local brief",
)
```

これは、スキルの本文をまるごと cron のプロンプトに詰め込まずに、使い回せる手順を予約エージェントへ引き継がせたいときに便利です。

## プロジェクトのディレクトリでジョブを動かす {#running-a-job-inside-a-project-directory}

cron ジョブは、既定ではどのリポジトリからも切り離して動きます。`AGENTS.md`、`CLAUDE.md`、`.cursorrules` は読み込まれず、terminal / file / code-exec のツールは、ゲートウェイが起動したときの作業ディレクトリで動きます。これを変えるには、`--workdir`（CLI）または `workdir=`（ツール呼び出し）を渡します。

```bash
# Standalone CLI (schedule and prompt are positional)
hermes cron create "0 9 * * *" \
  "Audit open PRs, summarize CI health, and post to #eng" \
  --workdir /home/me/projects/acme
```

```python
# From a chat, via the cronjob tool
cronjob_manage(
    action="create",
    schedule="0 9 * * *",
    workdir="/home/me/projects/acme",
    prompt="Audit open PRs, summarize CI health, and post to #eng",
)
```

`workdir` を設定すると、こうなります。

- そのディレクトリの `AGENTS.md`、`CLAUDE.md`、`.cursorrules` がシステムプロンプトへ差し込まれます（探し方の順番は対話版の CLI と同じです）
- `terminal`、`read_file`、`write_file`、`patch`、`search_files`、`execute_code` は、すべてそのディレクトリを作業ディレクトリとして使います
- 指定するパスは、実在する絶対パスのディレクトリでなければなりません。相対パスや存在しないディレクトリは、作成時・更新時に拒否されます
- 編集のときに `--workdir ""`（ツールなら `workdir=""`）を渡すと解除され、元の挙動に戻ります

:::note 分離
エージェントの実行は、それぞれ自分の `workdir` をその実行に固有のタスク識別子へひも付けます。そのため workdir 付きのジョブは、プロセス全体の端末の状態を書き換えたり、同時に走る実行どうしでパスを漏らしたりせずに、通常の並列プールを使います。cron ぜんたいの同時実行数を絞りたいときは `cron.max_parallel_jobs` を設定してください。
:::

## ジョブごとのタイムゾーン {#per-job-timezone}

既定では、ジョブの cron 式はエージェントのタイムゾーン（`config.yaml` の `timezone:`）で読まれます。代わりにジョブごとに自分のタイムゾーンを固定することもできるので、ひとつのエージェントで複数の市場を受け持てます。

```bash
hermes cron create "0 9 * * 1-5" --timezone Asia/Hong_Kong "HK market open brief"
hermes cron create "0 9 * * 1-5" --timezone America/New_York "US market open brief"
```

- 式は、固定したタイムゾーンの**現地の時計の時刻**として読まれます。`0 9 * * *` はそのタイムゾーンの 09:00 に発火し、そのタイムゾーンで夏時間が切り替わっても 09:00 のままです。
- 指定を省くと（編集のときは `--timezone ""` を渡すと）、エージェントのタイムゾーンを引き継ぎます。この項目を持たないジョブは、これまでとまったく同じように動きます。
- オフセットの付いていない一度きりの時刻（`2026-06-01T09:00:00`）も、ジョブのタイムゾーンで読まれます。自分でオフセットを持っている時刻は、それだけですでに特定の時点を指しています。
- タイムゾーンを変えると `next_run_at` がすぐに計算し直されるので、次の発火は新しいタイムゾーンの現地時刻で行われます。
- `interval` のジョブは決まった長さの間隔で動き、現地の時計の時刻を持たないので、固定しても何も変わりません。
- ジョブのプロンプトに添えられる実行時刻の行（`[CURRENT RUN TIME: ...]`）も固定したタイムゾーンで書かれます。そのため、ニューヨークの 09:00 のジョブには、エージェントの現地時刻ではなく 09:00 EST と伝わります。`hermes cron list`、`/cron list`、`cronjob_manage(action="list")` は、予定の横に固定したタイムゾーンを表示します。

### 配布するエージェントでの、タイムゾーンを固定したジョブと現地時刻のジョブ {#pinned-and-local-time-jobs-in-a-shipped-profile}

[エージェントの配布物](/hermes/docs/user-guide/profile-distributions/)では、両方の種類のジョブをひとつの `cron/jobs.json` に入れて配れます。`timezone` を固定したジョブは、誰がインストールしても、そのタイムゾーンの現地時刻で発火します。固定していないジョブは、各利用者が自分の `config.yaml` に書いた `timezone:` に従います。利用者にそれぞれのタイムゾーンを使い続けてもらいたいなら、配布する `config.yaml` には `timezone:` を入れないでください。`hermes profile update` は、既定では利用者の `config.yaml` をそのまま残します。

```json
{
  "jobs": [
    {"id": "premarket0001", "name": "pre-market", "prompt": "US pre-market update before the 09:30 NYSE open.",
     "schedule": "0 9 * * 1-5", "timezone": "America/New_York", "deliver": "origin"},
    {"id": "morningbrf01", "name": "morning-brief", "prompt": "My personal morning brief.",
     "schedule": "0 7 * * *", "deliver": "origin"}
  ]
}
```

このファイルの場合、ロンドンの利用者には取引開始前の更新が 14:00 に届きます（英国が夏時間を終え、米国はまだ終えていない間の 1 週間は 13:00 です）。香港の利用者には 21:00 か 22:00、ロサンゼルスの利用者には 06:00 に届きます。朝のブリーフは、3 人とも自分の現地時刻の 07:00 に届きます。インストールと更新では、`timezone` が IANA のタイムゾーンになっていない配布ジョブを、そのジョブの名前を挙げて拒否します。そのため、書き間違いが知らないうちに各利用者の現地時刻扱いになることはありません。ジョブは、配布物を作るエージェントで `hermes cron create ... --timezone America/New_York` を使って作り、できあがった `cron/jobs.json` をコミットします。手で書いてもかまいません。その場合、`schedule` には `hermes cron create` が受け付けるのと同じ文字列を使え、`next_run_at` と実行時の項目はスケジューラーが埋めます。更新は ID でジョブを突き合わせるので、配布するジョブにはすべて、変わらない `id` を付けてください。

## 埋め合わせの猶予 {#catch-up-window}

取りこぼした cron の回が遅れて実行されるのは、埋め合わせの猶予の内側に限られます。猶予はジョブの周期の半分で、2 分から 2 時間の範囲に収められます。`--grace-minutes` を使うと、これをジョブごとに上書きできます（0〜1440）。

```bash
hermes cron edit market-open --grace-minutes 0    # never catch up: skip a missed occurrence
hermes cron edit market-open --grace-minutes 180  # run up to 3h late
```

`0` は埋め合わせをまったくしないという意味で、`--grace-minutes ""` を渡すと計算で決まる猶予に戻ります。これが効くのは cron 式だけです。`once` と `interval` の予定には取りこぼす現地の時計の時刻がないので、埋め合わせるものもありません。

## 開始時刻をずらす（ジッター） {#jitter}

同じ cron の予定を持つジョブは、すべて同じ秒に始まるため、プロバイダーのレート制限に掛かることがあります。`--jitter-seconds N`（0〜3600）を使うと、そのジョブの予定された実行は毎回、本来の時刻から 0〜N 秒の決まった時間だけ遅れて始まります。

```bash
hermes cron edit nightly-digest --jitter-seconds 300   # start somewhere in the first 5 minutes
hermes cron edit nightly-digest --jitter-seconds 0     # back to starting on time
```

早まることはなく、予定そのものが動くこともありません。09:00 の回は 09:00 の回のままで、次の回もいつもの時刻です。同じ回に対する各ジョブの遅れは、ゲートウェイを再起動しても変わりません（ジョブ、その回の時刻、プロファイルごとに一度だけ保存される乱数の値から決まります）。遅れはジョブの埋め合わせの猶予より短く抑えられるので、遅らせた回が取りこぼしと数えられることはありません。遅れの時間が過ぎるまで、ジョブはまだ実行の時刻になっていないだけです。そのため `hermes cron cancel` で止めるものはなく、`hermes cron pause` は通常どおり効きます。

エージェントは、`cronjob` ツールの `jitter_seconds` の項目で同じ設定をします。ずらすのは cron 式の予定だけです。一度きりのリマインダーと `every` の間隔指定は時刻どおりに動き、手動の実行（`hermes cron run`、Run now）はすぐに始まります。外部のスケジューラーのプロバイダーが発火させたジョブを、さらに遅らせることもありません。

## ジョブを編集する {#editing-jobs}

内容を変えたいだけなら、ジョブを消して作り直す必要はありません。

:::tip ジョブの指定
以下（および[ライフサイクルの操作](#lifecycle-actions)）の `<job_id>` のところには、ジョブの名前も書けます（大文字小文字は区別しません）。`morning-digest` は覚えていても 16 進数の ID は覚えていない、というときに便利です。ジョブ ID の完全一致は、名前の一致より優先されます。ID ではない指定で名前が複数のジョブに当たった場合、コマンドは実行を断り、候補の ID を並べて表示するので、そこから選び直せます。
:::

### チャット {#chat}

```bash
/cron edit <job_id> --schedule "every 4h"
/cron edit <job_id> --prompt "Use the revised task"
/cron edit <job_id> --skill blogwatcher --skill maps
/cron edit <job_id> --remove-skill blogwatcher
/cron edit <job_id> --clear-skills
```

### 単体の CLI {#standalone-cli}

```bash
hermes cron edit <job_id> --schedule "every 4h"
hermes cron edit <job_id> --prompt "Use the revised task"
hermes cron edit <job_id> --skill blogwatcher --skill maps
hermes cron edit <job_id> --add-skill maps
hermes cron edit <job_id> --remove-skill blogwatcher
hermes cron edit <job_id> --clear-skills
```

補足です。

- `--skill` を繰り返すと、そのジョブにひも付いたスキルの一覧を置き換えます
- `--add-skill` は、既存の一覧を置き換えずに追加します
- `--remove-skill` は、指定したスキルだけを外します
- `--clear-skills` は、ひも付いたスキルをすべて外します

## ライフサイクルの操作 {#lifecycle-actions}

cron ジョブには、作成と削除だけではない、もっと厚いライフサイクルがあります。

### チャット {#chat}

```bash
/cron list
/cron pause <job_id>
/cron resume <job_id>
/cron run <job_id>
/cron remove <job_id>
```

### 単体の CLI {#standalone-cli}

```bash
hermes cron list
hermes cron pause <job_id_or_name>
hermes cron resume <job_id_or_name>
hermes cron run <job_id_or_name>
hermes cron cancel <job_id_or_name>
hermes cron remove <job_id_or_name>
hermes cron edit <job_id_or_name> [...flags]
hermes cron status
hermes cron tick
```

それぞれの働きは次のとおりです。

- `pause` — ジョブは残したまま、予約するのをやめます
- `resume` — ジョブをふたたび有効にします。一時停止している間に実行時刻が来ていた繰り返しジョブは、その枠を実行待ちのまま保つので、次の tick で埋め合わせの実行が 1 回だけ走ります（`cron.catch_up_missed: false` のときは飛ばした記録を残します）。黙って次の実行時刻へ進んでしまうことはありません。それ以外の場合は、次の実行時刻を計算します
- `run` — 手動の実行を**いますぐ**要求します。お試しの空実行ではありません。ローカルのスクリプトなら、ゲートウェイが動いていなくても、CLI が戻る前に終わることがあります。要求は転送されたり、順番待ちになったり、飛ばされたりすることもあるので、やり直す前に報告された結果を確かめてください。手で実行した分は追加の発火として扱われます。予定どおりの実行はそのまま行われ、`repeat` の回数も減りません。そのため、`in 30m` のリマインダーを試しに発火させても、本来のリマインダーはなくなりません（すでに実行時刻を迎えている枠で手動実行した場合は、それが予定どおりの実行そのものになります）
- `cancel` — ジョブの**いま走っている**実行を止めます（[走っている実行を止める](#stopping-a-run-in-flight-hermes-cron-cancel)を参照）
- `remove` — まるごと削除します
- `edit` — 予定・プロンプト・配信などを変えます
- `tick` — スケジューラーの処理を 1 回だけ回して終了します（システムの crontab やほかの外部スケジューラー向けです）。
  **ゲートウェイが動いている必要があります。** エージェントのジョブはゲートウェイの中で実行され、tick がゲートウェイを起動することはありません。
  ゲートウェイが動いていなければ、エージェントのジョブは理由をログに残して飛ばされ（`hermes cron list` で見られます）、
  `hermes gateway start` のあとの次の tick で発火します。予定が先へ進められたり、罰則が付いたりすることはありません。
  `no_agent` のスクリプトジョブは、ゲートウェイなしの tick でも動きます。

**名前での指定。** 変更をともなう動詞（`pause`、`resume`、`run`、`cancel`、`remove`、`edit`）と、エージェントの `cronjob_manage` ツールは、16 進数の ID の代わりにジョブの**名前**も受け付けるようになりました（大文字小文字は区別しません）。エージェントも CLI も、ID の完全一致があればそちらを優先します。名前があいまいな場合（同じ名前のジョブが複数ある場合）は、候補の ID をすべて示して断るので、明示的に選び直せます。名前は一意ではないので、この防護は効いています。同じ名前のジョブが 2 つあるときに、黙って別のジョブを書き換えてしまうのを防ぎます。

### すべてを止める: `hermes pause` {#pausing-everything-hermes-pause}

`hermes pause [--reason ...]` は、ぜんたいの緊急停止です（`hermes resume` で解除します）。有効な間は、どの入り口から来た予約発火も始まりません。内蔵の ticker は発送を飛ばし、マネージド cron（ホスト型のスケジューラー）の発火 webhook は `Retry-After: 60` を付けた `503` を返すので、再開したあとにスケジューラーが配り直します。[取りこぼしの追い付き](#misfire-catch-up)の掃き取りも、止められていた分を無理に発火させず静かにしています。すでに走っている実行が殺されることはなく、失われるものもありません。溜まった仕事は、`hermes resume` のあと最初の tick か掃き取りで追い付きます。手による明示的な実行（`hermes cron run`、ダッシュボードの Trigger ボタン）は運用者の上書きなので、停止中でも実行されます。

### 走っている実行を止める: `hermes cron cancel` {#stopping-a-run-in-flight-hermes-cron-cancel}

`pause` が止めるのは、これから先の発火だけです。すでに実行中の回は、終わるかタイムアウトに
達するまで走り続けます。実行が詰まってしまったとき（ネットワークの I/O で止まったままのスクリプト、
いつまでも終わらないエージェントのターン）は、その実行だけを止めます。

```bash
hermes cron cancel <job_id_or_name>
hermes cron cancel <job_id_or_name> --reason "wedged on the staging API"
```

予定には手を付けません。ジョブは有効なままで、次の発火も予定どおり行われます。変わるのは、
いま走っている実行だけです。

- **スクリプトのジョブ**（`--script`。[no-agent モード](#no-agent-mode-script-only-jobs)も含みます）は、
  プロセスの木ごと終了させられます。スクリプトのプロセスグループへ `SIGTERM` を送り、猶予を過ぎたら
  `SIGKILL` に切り替え、バックグラウンドに回った孫プロセスも対象になります。これはスクリプトの
  タイムアウトがすでに行っているのと同じ後始末なので、ジョブの裏で新たに何かが動き続けることはありません。
- **エージェントのジョブ**は、走っているターンが次のチェックポイントで中断されます。

キャンセルは*依頼*であって、強制終了ではありません。その実行の execution id に対して記録され、
その実行が次にキャンセルを確かめたときに拾われます（スクリプトなら 1 秒もかかりません）。そのあと
実行は理由を添えた `cancelled` の行を記録するので、`hermes cron runs <job_id>` には、説明のない
タイムアウトやただの失敗ではなく、止まった理由が出ます。キャンセルされた実行は失敗の通知を送らず、
ジョブの連続失敗にも数えられません。同じ停止は、`POST /api/cron/jobs/{id}/cancel`、エージェントの
`cronjob_manage` の `cancel` アクション、そして Desktop からも行えます。Desktop では、実行中のジョブの
ヘッダーに **Stop** が表示されます（実行が `cancelled` の行を記録するまでは **Stopping…** と表示され、
そのあと *Run cancelled* のトーストで完了を確かめられます）。

**ジョブを削除すると、走っている実行も止まります。** `hermes cron remove`（およびダッシュボード /
Desktop での削除や、エージェントの `remove` アクション）は、走っている途中の実行をキャンセルし、
"job removed while running" という理由で `cancelled` として記録します。誰も受け取らない結果のために
トークンを使い続けさせることはありません。

何も走っていないジョブをキャンセルしても害はなく、何も走っていないことをそのまま伝えます。実行が
すでに終わったあとに届いたキャンセルも、何も変えません。実行がすでに起こした副作用は、キャンセルでは
取り消せません。キャンセルは実行を止めるだけで、巻き戻すわけではありません。

### 一時停止した状態で作る（安全なカナリア） {#creating-a-job-paused-safe-canary}

作ってから止めるまでの予約の競合なしに、カナリアを用意できます。

```bash
hermes cron create "every 1h" "Post the digest" --paused --paused-reason "Awaiting review"
hermes cron resume <job_id>
```

`--paused` は、トリガーを登録しないまま、最初のロック付き書き込みで `enabled: false`、
`state: paused`、`next_run_at: null`、一時停止の時刻、そして監査できる理由を保存します。
理由を省くと "Created paused; awaiting operator approval." が保存されます。`--paused` を
付けなければ、これまでどおり有効な状態で作成されます。`--paused-reason` には `--paused` が
必要で、不正な値は保存する前に拒否されます。

同じ `paused` の真偽値と、任意の `paused_reason` の文字列は、`cron.jobs.create_job`、
cron 管理ツールの `create` アクション、ゲートウェイの `POST /api/jobs`、ダッシュボードの
`POST /api/cron/jobs` でも受け付けます。resume すると次の実行が予約されます。

デスクトップアプリでは、**Save paused** を選ぶと、**Resume** を押す前にルーティンの内容を
見直せます。Desktop は `GET /api/cron/jobs/paused/{draft_id}` を読み、選んだエージェントの
実体であるマシンとプロファイルを特定します。リモートの別名を選んでいる場合も同じです。そのうえで、
`expected_install` と `expected_profile` で宛先を確かめながら、同じルートへ `paused: true` を
1 回の POST で送ります。宛先が変わっていた場合や、古いサーバーにこのルートが無い場合、Desktop は
そこで止まります。有効な状態のルーティンを作ったり、下書きを別のエージェントへ送ったりはしません。

応答が失われたときは、同じマシンの同じシートで **Save paused** をもう一度押してください。
Enter キーを押した場合も、一時停止のまま再試行します。内容を変えずに再試行すると、元のルーティンが開きます。
サーバーが保存したあとに下書きを変えていた場合は、**Routines** で保存済みのルーティンを開いて
編集してください。シートを閉じて新しいルーティンを作ると別の下書きになるので、先に一覧を
確かめてください。削除されたルーティンや期限切れのルーティンは、再試行しても元に戻りません。
プロファイルには、下書きのキーのハッシュを名前にした空の目印が残ります。ルーティンの名前、指示、
スケジュールは使われません。

文章を入力してルーティンを作るには、**Routines** を開き、いちばん上の欄に、何をいつ行うかを
書きます。たとえば `every weekday at 8, summarize my unread mail` のように書きます。
Enter キーを押すと、いま使っているエージェントとの新しいチャットが開き、依頼が送られます。Hermes は
足りない内容を質問するか、候補を提案し、そのあと名前、時刻、初回の実行を示したカードを表示します。
Enter キーか **Allow** でルーティンが保存され、**Routines** に表示されます。モデルやマシンが
接続されていないときは何も送られず、入力した文章は欄に残ります。**New routine** を選ぶとフォームが開きます。

フォームではなく言葉でルーティンを変えるには、**Routines** でそのルーティンを開き、
**Ask agent to edit** を選びます。Desktop は、そのルーティンがあるマシンで、ルーティン自身の
エージェントとの新しいチャットを開き、ルーティンの名前とジョブ ID を記した未送信の依頼を入力欄に
用意します。そのため、別のエージェントにある同じ名前のルーティンが変更されることはありません。
文の続きを書き、準備ができたら送信してください。この依頼には、ジョブがもう存在しない場合は、
新しいルーティンを作らずにそのことを伝えるように、というエージェントへの指示も含まれています。

一時停止が止めるのは自動の発火であって、運用者の上書きではありません。これまでの明示的な
**Run now** や強制実行はそのまま使え、ジョブを再開して実行できます。ジョブを実行できる
運用者に対するセキュリティの境界ではありません。

## エージェントによる予約管理（cron ジョブが cron ジョブを管理する） {#agent-managed-scheduling-cron-jobs-that-manage-cron-jobs}

既定では、スケジューラー*から*起動されたエージェントは `cronjob_manage` ツールを使えません。
予約ジョブが別のジョブを作ったり、編集したり、削除したりはできません。`config.yaml` で
明示的に有効にします。

```yaml
cron:
  allow_agent_scheduling: true   # default: false
```

cron は、プロファイルに `config.yaml` が無くても、管理された設定を適用します。
例外は `cron.allow_agent_scheduling` です。このファイルができるまで、エージェントによる後続の予約は
無効のままです。空のマッピング（`{}`）を書いておくだけで、管理された値が使われます。

有効にすると、予約エージェントはチャットのセッションと同じように cron の表を扱えます。
予約作業の中から後続の一度きりジョブを組んだり、自分の間隔を調整したり、表ぜんたいを整理する
「cron 司書」のようなジョブを走らせたり（一覧を取り、必要に応じて更新・削除・作成する）できます。
これを破綻させない性質が 2 つあります。

- **平らで、利用者が持つ 1 つの表。** cron の実行から作られたジョブも、ほかのジョブと同じ
  `jobs.json` に、特別な所有権なしで入ります。自分で作ったものとまったく同じように、
  一覧・編集・削除ができます。
- **宙に浮いた配信先を作らない。** cron の実行は一時的なものなので、その中の `deliver: origin` は
  **作成の時点で**、作成元ジョブ自身の具体的な宛先（`platform:chat_id[:thread_id]`、作成元の
  ジョブがどこにも配信しないなら `local`）へ解決されます。予約エージェントが作ったジョブが、
  もう存在しないセッションへ出力を向けることはありません。明示的な宛先
  （`local`、`all`、`telegram:<chat_id>`）は、書かれたとおりに尊重されます。
- **ジョブは自分を消してから報告できる。** 「X を見張って、1 回だけ知らせたら止まる」という形
  — 実行中に `cronjob_manage(action="remove", job_id=<its own id>)` を呼んでから答える繰り返しジョブ —
  は、その最後の応答を配信し、実行を `completed` として記録します。そのあとジョブの記録と
  `cron/output/<job_id>/` ディレクトリは無くなり、最後の実行結果はそこへ書かれません。実行の*外*から
  記録を消した場合（別のプロセス、あるいは同じ ID を使い回す差し替えのジョブ）は、これまでどおり
  古い実行の出力を捨てます。

毎回あたらしいジョブを作るものより、既存のジョブを更新するプロンプト（まず一覧を取り、ID で
更新する）を選んでください。

## 仕組み {#how-it-works}

**cron の実行は、ゲートウェイのデーモンが担当します。** ゲートウェイは 60 秒ごとにスケジューラーを tick させ、時刻になったジョブを独立したエージェントセッションで走らせます。

```bash
hermes gateway install     # Install as a user service
sudo hermes gateway install --system   # Linux: boot-time system service for servers
hermes gateway             # Or run in foreground

hermes cron list
hermes cron status
```

`hermes cron status` は、スケジューラーが生きているかどうか（ゲートウェイのプロセス、ticker のハートビート、最後に成功した tick）と、有効なジョブのうちいちばん早い実行予定を報告します。ジョブごとに UTC のオフセットが違っていても、実際の時刻の順に並びます。`next_run_at` がすでに 15 分以上過去になっている場合、それが次の「Next run」として表示されることはありません。`cron status` は `⚠ Next run <time> is OVERDUE — passed 7h ago but the job has not fired` と出し、`cron list` とチャット内の `/cron list` はその行に `Overdue:` と付け、ダッシュボードと Desktop の cron パネル（Bot のルーティンのカードを含む）は `Overdue since` と表示します。スケジューラーが tick を止めているときは、`status`（ゲートウェイが落ちている場合）とダッシュボードの Cron ページが、最後に tick した時刻も知らせます。これはスケジューラーが止まったときの特徴です。ゲートウェイを再起動して（`hermes gateway restart`）次の tick で遅れているジョブを拾わせるか、`hermes cron run <id>` ですぐに走らせてください。

既定エージェントのマルチプレクサーが受け持つ名前付きエージェントでは、`hermes cron status` がそのスケジューラーのホストを示し、名前付きエージェント自身のハートビートの健康状態を報告します。ハートビートが無い、または古いときは `hermes --profile default gateway restart` が手がかりになります。`cron list` と `cron create` も、そのハートビートが無い・古いときに警告します。`cron status` はさらに、最後に成功した tick を確認して tick のエラーを報告します。

#### cron のストアに書き込めないとき（ディスクの空き不足、読み取り専用のマウント、権限） {#cron-store-not-writable-full-disk-read-only-mount-permissions}

cron のストア（`~/.hermes/cron/`、またはエージェント自身の `cron/` ディレクトリ）に書き込めないとき、たとえばディスクがいっぱいのとき（`ENOSPC`）、マウントが読み取り専用のとき（`EROFS`）、権限が合っていないとき（`EACCES`）、スケジューラーは実行を記録できないジョブを走らせません。これで、復旧したあとに同じジョブが二重に発火するのを防ぎます。ticker 自体は動き続けます。失敗すると分かっている書き込みを試すのをやめ、ストアをおよそ 1 分ごとに確かめ直します。この障害は次の 4 か所に現れます。

- `hermes cron status` はストアを自分で調べ、先頭に `⚠ Cron store is NOT writable — scheduled jobs are being skipped` と表示します。その下に、ストアのパス、OS のエラー、最後に書き込めた時刻、時刻になったのに発火していない実行の数を示します。`hermes cron list` は 1 行の告知を表示します。
- `hermes doctor` は、ストアに書き込めないとき、またはそのファイルシステムの空きが 100 MB を下回ったときに警告します。
- ゲートウェイは、ストアが書き込めなくなったときに 1 回、書き込める状態が 1 時間続いたときに 1 回、エージェントのホームチャンネルへ知らせを送ります（その 1 時間のうちにまた失敗したストアは、それ以上は何も送らないので、最後の知らせは常にストアの状態と一致します）。どちらも `display.suppress_warning_notifications` に従い、エージェントの `display.language` で書かれます。
- 監視向けには `hermes.cron.store.writable`（このゲートウェイが受け持つどれかのエージェントのストアに書き込めない間は 0、それ以外は 1）と `hermes.cron.store.skipped_runs`（それらのストアの合計）を出力します。

直すには、ストアがあるファイルシステムの空きを増やすか、読み書きできるようにマウントし直すか、ゲートウェイを動かすユーザーが書き込めるようにストアのディレクトリの所有者と権限を直してください。何も再起動する必要はありません。書き込める次の tick で、時刻を過ぎたままだったジョブは、取りこぼした tick の数だけではなく、通常の[取りこぼしの追い付き](#misfire-catch-up)の規則に従って**1 回だけ**発火します。障害の間に時刻を迎えた単発のジョブは、期限切れにならずに 1 回発火します（ストアに書き込めない間にゲートウェイが再起動した場合を除きます）。

### ゲートウェイのスケジューラーの挙動 {#gateway-scheduler-behavior}

tick のたびに、Hermes は次のことをします。

1. `~/.hermes/cron/jobs.json` からジョブを読み込む
2. `next_run_at` を現在時刻と突き合わせる
3. 時刻になったジョブごとに、新しい `AIAgent` のセッションを起こす
4. 必要なら、ひも付いたスキルをその新しいセッションへ差し込む
5. プロンプトを最後まで実行する
6. 最終の応答を配信する
7. 実行のメタデータと、次の予定時刻を更新する

`~/.hermes/cron/.tick.lock` のファイルロックが、スケジューラーの tick が重なって同じジョブの束を二重に実行するのを防ぎます。

### systemd での再起動に強いワーカー {#restart-safe-workers-under-systemd}

ゲートウェイを systemd のサービスとして動かしている場合、時刻になったジョブは、一時的なユーザースコープ（`systemd-run --user --scope`）で起動する外部のワーカープロセスへ渡されます。そのため、ジョブの途中でゲートウェイを再起動してもジョブは死にません。このスコープを作るにはユーザーの systemd セッションが必要で、それが無いホスト（コンテナ、最小構成の LXC、linger を有効にしていないサービスユーザー）では用意できません。

既定では、そのとき cron は**機能を落として動きます**。ジョブは同じ受け渡しで別の外部プロセスとして走りますが、cgroup による分離が無いので、実行中にゲートウェイを再起動するとジョブは死にます（そのことは実行の台帳に記録されます）。警告はゲートウェイのプロセスごとに 1 回だけ記録されます。代わりに失敗側へ倒して、ジョブを飛ばしてジョブの行にエラーを記録したい場合は、次を設定します。

```yaml
cron:
  require_restart_safe_scope: true
```

根本の対処は、ゲートウェイを動かすユーザーにユーザーセッションを用意することです。`sudo loginctl enable-linger <gateway-user>` を実行し（システム全体へ入れている場合は、ユニットに `XDG_RUNTIME_DIR` と `DBUS_SESSION_BUS_ADDRESS` も）、ゲートウェイを再起動します。Kanban のワーカーは、管理されたゲートウェイのもとでは、この設定にかかわらず常にスコープを必要とします。ホストがスコープを付けられなかった起動は、そのカードにインフラ側の失敗として記録され、あとで再試行されます。カードの責任として数えられることはありません（[Kanban のドキュメント](/hermes/docs/user-guide/features/kanban/#workers-and-systemd-cgroups)を参照してください）。

ワーカーは、ゲートウェイ自身のインタープリタが `python -m cron.scheduler` を走らせたものです。ゲートウェイのチェックアウトがその `PYTHONPATH` に固定されており（ゲートウェイ自身が起動時に持っていた項目も加わります）、ゲートウェイが動かしているのと同じ Hermes の木を読み込みます。venv の editable install の対応付けや、ユニットの `WorkingDirectory`、その端末の `PYTHONSAFEPATH` がどうなっていても変わりません。引き継ぎを受け取ったと伝える前に落ちたワーカーは、自分の標準エラーの末尾をそのジョブの最後のエラーと実行の台帳に書き残すので、素の終了コードではなく、失敗した import（あるいは何が落としたのか）が名前で分かります。

その場での `hermes update` をまたいで動き続けるワーカー（またはゲートウェイ）は、起動したときのコードを使い続けます。ジョブが終わったあとに走る記録まわりの処理一式（ステータス、次の実行、実行の台帳、インシデント、失敗の通知）は、cron パッケージを import した時点で読み込まれます。何分もあとで初めて使うときに、その間に先へ進んでしまった木から読み込まれることはありません。配信先も、ジョブの本体より前に一度だけ解決されます（エージェントのジョブは事前チェックで、スクリプトだけのジョブはスクリプトの直前で）。そのため `deliver: telegram:<chat>` などのプラットフォームの宛先が、実行のあとで初めてプラグインや送信のコードを import することはありません。こうして、終わった実行は必ず、それを始めた世代のコードで記録され、配信も引き渡されます。再起動に強いワーカーからの場合、プラットフォームへの送信そのものは、配信待ち行列を通してゲートウェイが行います。

### 実行の履歴 {#execution-history}

Hermes は、実行役やプロバイダーへ発送する前に、確保した cron の試行をエージェントごとの
`~/.hermes/cron/executions.db` へ記録します。試行は `claimed`、`running` を経て、変えられない
終端の状態（`completed`、`failed`、`unknown`）のどれか 1 つへ進みます。再起動のあと、そして手動の
`hermes cron run` / `/cron run` を実行するたびに（スケジューラーが動いていない単発の呼び出しでも
台帳が手当てされます）、Hermes が放置された試行を `unknown` にするのは、元の PID とプロセス起動の
指紋から、その持ち主がもういないと証明できたとき、または生きている持ち主が、導き出された古さの上限
（`max(3 × HERMES_CRON_TIMEOUT, script timeout, 2 h)`）より長く**黙っている**ときだけです。エージェントが
まだツールを呼んでいたりストリーミングしていたりする間は、実行の監視役が試行に `progress_at` を刻み続けるので、
健全な数時間がかりのジョブが実行の途中で取り上げられることはありません。一方、ロックで行き詰まったワーカーは
刻むのをやめるので、上限を過ぎたところで解放されます。unknown の試行は監査のための記録で、
自動で再実行されることはありません。

直近の試行は `hermes cron runs [job-id] --limit 20`（別名は `history`）で見られます。各行には、
その実行のステータスと、メッセージがどうなったか（`delivery=delivered`、`NOT delivered`、
`nothing sent` など）が表示されます。終端に達した
履歴には上限があります。残るのは、全ジョブを通じて新しいほうから 1,000 件の実行と、それに加えて、
繰り返しジョブごとに少なくとも新しいほうから 30 件です。そのため、頻繁に動くジョブが週 1 回の
ジョブの履歴を押し出すことはありません。削除したジョブと一度きりのジョブには、この追加の枠は
ありません。進行中の試行が刈られることはありません。この台帳は簡易バックアップに
含まれます。

予約された試行は、確保された時刻とは別に、予定されていた正確な時点も記録します。古い `jobs.json`
のスナップショットが、台帳では完了済みとして残っている回をまた組み直した場合、Hermes はその
やり直しを飛ばし、繰り返しジョブの基準を取り直します。これは、スナップショットが発送の刻印より
古い場合や、元の実行が遅れて始まった場合でも働きます。手による明示的な実行が、予約された回の
identity を消費することはありません。

これは、副作用がちょうど 1 回であることの保証ではありません。identity を持たない古い行、刈られた
履歴、参照できない台帳、中断された試行は、完了を証明できません。台帳そのものを古いバックアップへ
戻した場合も、その証拠は失われます。外部からの発火コールバックが指すのは、いま受け付けている
ストアの claim であって、コールバックに含まれない上流の予約枠ではありません。

### 失敗が続いたときの見直しの促し {#repeated-failure-review-nudge}

ジョブはそれぞれ `failure_streak`（続けて失敗した実行の回数。配信の失敗は数えません）を
持ちます。エージェントにたどり着く前に失敗した実行 — 更新が中途半端に当たったあとの import 失敗、
組み立てられないプロバイダークライアントなど — も、エージェント自身が失敗した場合と同じように
数えられ、同じようにアラートを出します。*繰り返し*ジョブの連続失敗がしきい値に届くと、
チャットへ届く失敗のメッセージに見直しの促しが加わり、そのジョブが N 回続けて失敗していること、
そして直すか、止めるか（`hermes cron pause <job>`）、消すかを勧める文が付きます。1 回でも成功すれば
連続失敗はリセットされ、`hermes cron list` は失敗しているジョブの最終実行の横に連続回数を出します。
一度きりのジョブが促すことはありません。

```yaml
cron:
  failure_nudge_threshold: 3   # default; 0 disables the nudge
```

### モデルに届かなかったときの自動の再実行 {#automatic-re-runs-when-the-model-was-unreachable}

モデルを 1 回も呼ぶ前に、一時的なネットワークや DNS のエラーで失敗した繰り返しジョブ —
よくあるのは、コンピューターが復帰した直後、VPN や Wi-Fi がまだ再接続している最中の発火です —
は、その周期をまるごと休むことはありません。スケジューラーが **5 分後、15 分後、30 分後**に
自動で走らせ直し（Claude Cowork の予約タスクの再実行に着想を得ています）、そのあとは通常の
予定に戻ります。API の呼び出しが 1 回も起きていないので、この再実行は費用に影響せず、
副作用が重複することもありません。再実行は、ジョブの `repeat` の上限にも数えられません。走らせ直す元の回は、すでに 1 回として数えられているからです。

最初の応答が返る前にプロバイダー側で障害が起きた場合も、同じ段階で走らせ直します。モデルのサーバーが
どの試行にも 5xx エラー、過負荷（529/503）、タイムアウトのいずれかを返し、モデルの呼び出しが 1 回も
完了しないままエージェント自身の再試行が尽きると、その実行を同じ間隔で走らせ直します。レート制限と
利用上限は、下で説明する利用枠の預かりが受け持ちます。認証、請求、ポリシーを理由に断られた場合は、
走らせ直すことはありません。

同じ守りは、もっと範囲の狭いストレージの障害にも効きます。セッションのストアがロックされたままで、
**そのターンでツールがひとつも走る前に**ターンが安全側に倒れて失敗した場合は、
**1 分後と 5 分後**に走らせ直します。ツールが走ったかもしれないあとでロックのために失敗した場合は、
自動で走らせ直すことはありません。繰り返すと、そのツールの効果が重複するおそれがあるためです。

事前に走らせる `script` を持つジョブは、この形で走らせ直すことはありません。スクリプトは失敗の前に
すでに走っていて、きっかけを使い切っているかもしれない（たとえば準備完了を示すファイルを消した）ため、
走らせ直すと `wakeAgent: false` を受け取り、何の仕事もしていないのに黙って成功と報告しかねないからです。
監視のジョブ（`monitor_script` / `monitor_url`）も同じです。これらはエージェントが走る前に変化した出力を
記録するので、走らせ直すと「変化なし」と見なして黙ってしまいます。手動ですぐに実行したもの（`cronjob run`、
ダッシュボードの Run）も同様で、その一度きりのプロンプトは失敗した実行で使い切られ、控えている予定の枠は
そのまま残しておく必要があります。これらの失敗は、いつもどおりアラートを出します。

再実行が控えている間、途中の失敗の通知は抑えられます。再実行が成功すれば本当の結果が届き、
段階を使い切れば通常の失敗アラートが届きます。一時的な障害の関門を越えた実行は、成功でも失敗でも、この段階を
リセットします。一度きりのジョブは対象外です。発送の勘定が「多くても 1 回」で、いちど使われた
発送がよみがえることはないためです。再試行が、予定そのものの次の回より後ろへはみ出すことも
ありません（次の回のほうが早ければ、そちらが先です）。

```yaml
cron:
  retry_unreachable: false   # default true; disables the automatic re-runs
```

### プロバイダーの利用枠が閉じている間、ジョブを預かる {#holding-a-job-through-a-closed-provider-usage-window}

こちらは鏡写しの場合です。プロバイダー自身が、あとどれくらい閉じているかをはっきり教えてくれます。
スケジューラーがサブスクリプション型のプロバイダー（今のところ OpenAI Codex の利用状況プローブ）を
解決したときに、プロバイダーが利用上限を使い切ったと答え、`retry after <N>s` という手がかり（多くは
何時間も先）を返し、そのうえフォールバックの連鎖もすべて使えない、という状況です。ここへ 1 時間
より短い間隔のジョブを撃ち直しても、どの tick でも同じように失敗することが確定していて、そのたびに
アラートが出ます。実行の途中でモデル API が返す 429 は、こういう預かり方はせず、通常の間隔で
再試行されます。

そこでスケジューラーは**ジョブを預かります**。失敗のアラートは 1 回だけで、枠が閉じていることと、
ジョブを預かったことを伝えます。**間隔のまばらな** cron ジョブで、次の本来の予定よりずっと前
（スケジュールの周期の半分以上早く）にプロバイダーの枠が開き直した場合は、止められていた予定の実行が
その回復の時点で 1 回だけ再試行されます。そこでもう一度枠の不足で失敗したら、本来の予定を待ちます。
間隔の詰まったスケジュール、手動の実行、一定間隔のジョブは、本来の次の実行時刻をそのまま保ちます。
それ以外の場合は、逃した予定の回がひとつにまとめられ、
`next_run_at` は枠が明けたあとの最初の予定時刻へ動きます。預かりの解ける時刻は
`quota_hold_until` として保存され、それまでは何も起動せず、アラートも出ません。モデルまで届いた実行が
あれば、預かりは解除されます。一度きりのジョブは預かりません。

### 失敗のインシデント: 1 度だけ知らせ、間をあけて念押しし、了解済みにする {#failure-incidents-alert-once-remind-on-a-cooldown-acknowledge}

*同じ*エラーで失敗し続ける繰り返しジョブが知らせてくるのは、実行のたびではなく**1 度だけ**です。
それぞれの失敗は、実行履歴と同じエージェントごとの台帳データベースに、ジョブとエラー文を正規化
した署名（大文字小文字・空白、`idle for 603s` のような計測された時間の違いは無視されます）を鍵とする消えない**インシデント**として記録されます。ある署名の最初の失敗は必ず配信され、
そのあとインシデントが `alerted` の間は、繰り返しの通知が抑えられます（実行そのものは記録されて
いるので、`hermes cron runs` にも連続失敗の数にも現れます。抑えられるのは通知だけです）。

```yaml
cron:
  failure_repeat_alert_hours: 6   # still broken after this long → one reminder ping,
                                  # then silent again; 0 = alert on every failing run
```

状況が変わることが起きれば、すぐに知らせが届きます。*違う*エラーはそれ自身のインシデントを作って
その場で通知しますし、実行がひとつ成功すると署名の構えが戻るので、正常な実行のあとに同じエラーが
出ればまた知らせが届きます。インシデントの台帳が読めないときは、通知は握りつぶされずに配信されます。

```bash
hermes cron incidents                 # list incidents (newest activity first)
hermes cron incidents --state alerted # filter: detected | alerted | resolved | closed
hermes cron incidents ack <id>        # acknowledge — silence this signature for good
```

インシデントを了解済みにすると、その署名にぴたりと一致する失敗の通知だけが、念押しも含めて出なく
なります。ほかは何も変わりません。実行の履歴はすべての失敗を記録し続け、連続失敗の数も数え続け、
ジョブが*違う*エラーで失敗し始めた瞬間に、新しいインシデントが作られてまたアラートが飛びます。

実行がひとつ成功すると、そのジョブの開いているインシデントはすべて `resolved` になるので、一覧は
そのジョブが過去に出したすべての失敗ではなく、いまの健康状態を映します。あとで*同じ*エラーで
失敗すると、解決済みのインシデントが `detected` として開き直り、また知らせが届きます。了解済み
（`closed`）のインシデントだけは例外で、成功しても手を付けられず、再発しても静かなままです。

インシデントの流れは、`detected`（失敗を記録）→ `alerted`（失敗の通知が少なくとも 1 回は配信
された。`alerted_at` はその最新の時刻で、ここから念押しまでの間隔が始まります）→ `resolved`
（そのあとジョブが正常に実行された。再発すると開き直る）または `closed`（了解済み。その署名に
ついてはこれで終わり）です。保存されるエラー文は、書き込む前に秘密情報を伏せ、長さを切り詰めます。

### 群ぜんたいの健康診断: `hermes cron doctor` {#fleet-health-check-hermes-cron-doctor}

`hermes cron doctor` は、有効なすべてのジョブに対する読み取り専用の健康診断です。ジョブごとの問題をまとめて表示し、見つかったものが残っている間は `1` で終了します。過去に遅れた発送や埋め合わせの発送があった場合も含みます（見つかったものが残っていなければ `0`）。

埋め合わせが成功しても、遅れの警告は消えません。消えるのは、次に時刻どおりに発送できたときです。そのため `hermes cron doctor || alert` のような監視は、ホストが目を覚ましたあと、埋め合わせが成功していても、予定の間隔まるまる分は警報を出し続けることがあります。

```bash
hermes cron doctor
```

有効なジョブごとに見るのは次の点です。

- 直近の実行が失敗している（`last_status` が ok でない。記録されたエラーも出ます）。プロバイダーへのログインや API キーが無いために実行前の検査で止められた実行は、もう一度確かめられます。その認証情報がいまは使える場合、doctor は、問題が解消したこと、ジョブが次にいつ動くか、`hermes cron run <id>` ですぐに実行できることを伝えます（スキル、配信、MCP が理由で止められたものは、記録されたエラーのままです）、
- 直近の配信が失敗している（出力は作られたのに、手元へ届かなかった）、
- 直近の発送が遅れた、あるいは予定を逃したあとの埋め合わせだった（`last_dispatch`）。この警告は、次に時刻どおり発火したときに消えます、
- 予定の発火が実行役へ届かなかった（`last_fire_error`）。記録された時刻と短くした理由も出ます。この警告は、実行がひとつ成功すると消えます、
- `next_run_at` が無い、あるいは 15 分の ticker の猶予を越えて過去に取り残されている
  — 「ジョブが黙って発火していない」の信号です（スケジューラーが死んでいる、
  ゲートウェイが落ちている、発火の claim が詰まっている）、
- スクリプトが無い、ファイルでない、`HERMES_HOME/scripts` の外に解決される、
- スクリプトの無い `no_agent` のジョブ、
- 設定した `workdir` がもう存在しない。

doctor がジョブや状態を書き換えることはありません。報告するだけです。引っかかったジョブを
掘るときは、`hermes cron incidents`（消えない失敗の記録）と `hermes cron runs`（試行の台帳）を
併せて使ってください。

## 配信先の選び方 {#delivery-options}

ジョブを予約するときに、出力の届け先を指定します。

| 選択肢 | 説明 | 例 |
|--------|-------------|---------|
| `"origin"` | ジョブを作った場所へ返します | メッセージングでの既定 |
| `"local"` | ローカルのファイルにだけ保存します（`~/.hermes/cron/output/`） | CLI での既定 |
| `"telegram"` | Telegram のホームチャンネル | `TELEGRAM_HOME_CHANNEL` を使います |
| `"telegram:123456"` | ID で指定した Telegram のチャット | 直接届けます。宛先がジョブの作成元のチャットそのものなら、ジョブを作ったトピックへ届けます（Telegram と Slack のみ） |
| `"telegram:-100123:17585"` | 指定した Telegram のトピック | `chat_id:thread_id` の形式 |
| `"telegram:-100123:1"` | フォーラムの General トピック | ジョブをトピックの中で作った場合でも、トピックの外（チャットの最上位）へ投稿します |
| `"discord"` | Discord のホームチャンネル | `DISCORD_HOME_CHANNEL` を使います |
| `"discord:#engineering"` | 指定した Discord のチャンネル | チャンネル名で指定 |
| `"slack"` | Slack のホームチャンネル | |
| `"whatsapp"` | WhatsApp のホーム | |
| `"signal"` | Signal | |
| `"matrix"` | Matrix のホームルーム | |
| `"mattermost"` | Mattermost のホームチャンネル | |
| `"email"` | メール | |
| `"sms"` | Twilio 経由の SMS | |
| `"homeassistant"` | Home Assistant（プラグイン） | `HASS_HOME_CHANNEL` を使います。[`homeassistant` プラグイン](/hermes/docs/user-guide/messaging/homeassistant/)が必要です |
| `"dingtalk"` | DingTalk | |
| `"feishu"` | Feishu / Lark | |
| `"wecom"` | WeCom | |
| `"weixin"` | Weixin（WeChat） | |
| `"bluebubbles"` | BlueBubbles（iMessage） | |
| `"qqbot"` | QQ Bot（Tencent QQ）（プラグイン） | `QQBOT_HOME_CHANNEL` を使います。[`qqbot` プラグイン](/hermes/docs/user-guide/messaging/qqbot/)が必要です |
| `"inbox"` | Desktop / Web の Inbox。その実行自身のセッションが未読として届き、続きを話せます | Desktop / Web のチャット（Bot Chat 以外）で作ったジョブの既定 |
| `"bot-chat"` | このエージェント本来の Bot Chat。ボットが出力を読んで応答します | 同じマシンの中 |
| `"bot-chat:research"` | 同じマシンの別エージェントの Bot Chat | 作成時に検証します |
| `"all"` | つながっているすべてのホームチャンネルへ配ります | 発火のときに解決します |
| `"telegram,discord"` | 指定した複数のチャンネルへ配ります | カンマ区切りの並び |
| `"origin,all"` | 作成元に**加えて**、つながっているほかのすべてのチャンネルへ届けます | どの語も組み合わせられます |

エージェントの最終の応答は、設定した `deliver:` の宛先へ自動的に届きます。エージェント自身がメッセージを送るわけではないので、cron のプロンプトの中で呼ぶものは何もありません。

届く出力は、送り出される途中で秘密情報が伏せられます。これはどの経路でも同じで、プラットフォームの
メッセージ、セッションの控え（本文と、その前後に差し込まれるジョブ名）、`bot-chat` のやり取りの
いずれもです。資格情報の形をしたもの（ベンダー名で始まる API キー、トークン、`KEY=value` の代入）は、
`security.redact_secrets: false` にしていても伏せられます。この設定が決めるのは自分の手元のログで
あって、マシンの外へ出ていくものではありません。伏せる処理が失敗したときは、そのまま送るのではなく
本文を置き換えます。資格情報のような名前の付いた URL のクエリパラメータは取り除きません（マジック
リンクや署名済みの URL は、cron の出力として真っ当なものだからです）。また、利用者が自分で決めた、
それと分かる形を持たない秘密は検出できません。`cron/output/<job_id>/` の下にある実行の記録には、
エージェントの応答が書かれたまま残ります。

### 配信の失敗は別のステータス {#delivery-failures-are-a-distinct-status}

実行と配信は別々に追われます。エージェントの実行は成功したのに出力が宛先へ届かなかったとき
（プラットフォームの 5xx、レート制限、古くなったセッション、アダプターが送信できた証拠を返さない）、
ジョブは `last_status: delivery_failed` を記録します。ただの `ok` にはなりません。理由は
`last_delivery_error` に入ります。`hermes cron list` は黄色で `delivery_failed: <reason>` と表示し、
`hermes cron doctor` は配信の問題として報告し、手で実行した `cronjob run` は配信のエラーとともに
`success: false` を返します。配信の失敗は、そのジョブの `failure_streak` には数えません
（エージェントは仕事をしたためです）。次に完全に成功した実行で、ステータスは `ok` に戻ります。

失敗した配信は、そのあとの実行を経ても見えるまま残ります。

- **インシデントと、ほかに送り先があるときの知らせ。** 送信が失敗するたびに、ジョブと宛先の組ごとに
  `delivery_failed` のインシデントが 1 件開かれ（すでにあれば更新され）、`hermes cron incidents` に
  並びます。`ran, but delivering its
  result failed: <reason>` という知らせが 1 通、ジョブに
  `failure_deliver` が設定されていればそこへ届きます。設定が無ければ、断ったプラットフォームの
  ホームチャンネルへ届きますが、それはそのホームが別の宛先である場合に限ります。断った宛先へ
  もう一度送ることはありません。どちらも無ければ何も送られず、失敗は `hermes cron runs` と
  `hermes cron incidents` に残ります。この知らせは失敗の通知と同じ間引きに従います。毎回断る宛先に
  ついては知らせを 1 通送り、そのあとは `cron.failure_repeat_alert_hours` が過ぎてから念押しを送る
  だけです。インシデントを了解済みにすると知らせは止まり、次に問題なく送れたときに解決します。
  知らせそのものが失敗しても、さらに知らせが送られることはありません。知らせの送り先がまだ無い
  ときに起きた拒否は、送り先を設定したあとの次の拒否のときに知らされます。ゲートウェイの終了で
  途中で切れた送信は届いているかもしれないので、その知らせは代わりに、結果が
  `may not have been delivered` と伝えます。
- **`last_delivery_error` は静かな実行のあとも残ります。** `[SILENT]` や `no_change` の tick は
  何も送らないので、前の送信のエラーをそのまま保ちます。消えるのは、あとで送信が行われたときだけです。
- **`hermes cron runs` は、実行ごとの配信の結果を表示します。** `delivered`、`NOT delivered`、
  `unknown (may have arrived)`（送信が途中で切れたもの。再送されることはありません）、
  `delivery pending`、`not delivered: no target`、`nothing sent`（静かな実行）、`notice withheld`
  のいずれかです。配信待ちのファイルがあるのに読めないときは、失敗した送信が
  `failed or cut off (queue unreadable)` と表示され、ログの警告にそのファイルの名前が出ます。
- **継続は、利用者が前回の出力を見ていないときにそう伝えます。** `continuity=true` のとき、前の実行の
  メッセージが断られた、宛先が無かった、あるいは届いたと確認できなかった場合は、差し込まれる
  「前の出力」のブロックにその旨が書かれます。そのため次の実行は、それをすでに報告済みとは扱いません。
  送信が途中で切れた場合は、メッセージがすでに届いているかもしれないこと、確認が取れないというだけでは
  再送の理由にならないことが、ブロックに書かれます。

### Inbox への配信（`inbox`） {#inbox-delivery-inbox}

`inbox` は、実行ごとのセッション（その発火のためにスケジューラーがもともと書いている記録）を、エージェントの **Inbox** に収めます。Inbox は Desktop アプリと Web アプリのサイドバーにある項目で、未読のバッジが付き、新しい結果が届くと通知が出ます。何かを複製するわけではありません。Inbox の項目は実行のセッションそのもので、既読かどうかはバックエンド上のセッションのふだんの未読の目印で決まるので、どのクライアントからも同じ未読の項目が見えます。

**圧縮した実行は、いま生きている最新の位置で収められます。** 圧縮による切り替えで会話には続きの子セッションができ、Inbox の印もそちらへ引き継がれます。そのため、開いた項目はプレビューを生んだ記録そのもので、発火が始まったときの切り詰められた区切りではありません。一覧は、印の付いた生きているセッションのうち新しいものを、上限を設けたうえで印の索引を通して読むので、かかる手間はエージェントの履歴全体ではなく、表示する 1 ページ分で済みます。

**既定。** 本来の Bot Chat ではない Desktop や Web のチャットから作ったジョブは、`deliver` を省くか `origin` にしていると、`inbox` へ届きます。これまでは、そうしたジョブは作成元のチャットへ結果をメモとして書き込んでいました。Bot Chat で作ったジョブは Bot Chat への配信のまま、CLI / TUI のジョブはローカルのチャットへのメモのままです。スクリプトだけのジョブ（`no_agent`）は実行のセッションを書かないので従来の既定のままで、そうしたジョブで `inbox` を明示的に宛先にすると、ジョブの作成や更新のときに断られます。実行のセッションができる前に失敗した発火には収めるものが無いので、その通知は、`origin` のときと同じく、ジョブを作ったチャットへ届きます。

**続きを話す。** 項目を開いて、Desktop か Web アプリから返信します。終わった実行は、返信した側の画面でふつうのチャットになります。その最初のメッセージのときに、セッションに固定されていた cron の方針が、そのクライアントの新しいチャットとして一度だけ組み直され（Desktop では、`desktop_ui` を含むいつものツールセットと、Desktop のプラットフォーム向けの案内が付きます）、実行時に保存されたシステムプロンプトもそれに合わせて作り直されます。その 1 ターンだけはプロンプトの前半部分をキャッシュなしで送り直しますが、そのあとはほかのチャットと同じようにキャッシュされます。まだ実行中のものは終わるまで読み取り専用のままで、CLI や TUI から返信した場合も、その実行は読み取り専用のままです。

### ジョブのチャットで返信する {#replying-in-a-jobs-chat}

ジョブのチャットで動くのは、そのジョブだけです。Inbox の項目ではないジョブのチャットにメッセージを
入力すると、会話は新しいふつうのチャットで続きます。そこへジョブの記録が複製され、あなたのメッセージは
その次のターンとして、いつものモデルとツールで実行されます。ジョブに `workdir` があれば、そのディレクトリで
動きます。ジョブのチャットには、そのことを伝えるメモが残ります。ジョブがもう一度実行されることはありません。
ジョブのチャットから送ったメッセージは、1 通ごとに別の新しいチャットを始め、Desktop アプリではそのチャットが
自動で開きます。CLI や TUI からの返信は、新しいチャットへ移って続けることができないので、その実行は
読み取り専用のままです。ゲートウェイの再起動より前に送られ、ジョブが終わるのをまだ待っていたメッセージの
場合も同じです。添付のあるメッセージは断られ、新しいチャットを始めるように促すカードが表示されます。
`hermes chat -q` の実行のように、人が入力したものではないメッセージも同じように断られます。

### Bot Chat への配信（`bot-chat`） {#bot-chat-delivery-bot-chat}

`bot-chat` は、出力を**あるエージェント本来の「Bot Chat」セッションへ、実際のメッセージとして**届けます。受け手がチャンネルを読む人間である他のすべての宛先と違って、ここでの受け手はボット自身です。ボットは出力を受信メッセージとして受け取り、対処が要ることに対処し、自分のチャットで応答します。予約実行の出力を、ただ投稿するのではなく*処理*させたいときに使います。

- `bot-chat`（そのまま）は、そのジョブ自身のエージェントを指します。
- `bot-chat:<profile>` は、**同じマシン上の**別のエージェントを指します。名前は、ジョブを作るときに `hermes profile list` と突き合わせて検証されます。別のゲートウェイやマシンのエージェントは決して指定できないので、マシンをまたいで同じ名前のエージェントがあっても曖昧になりません。
- 配信 1 回につき、受け側のボットのエージェントのターンをまるごと 1 回使います。実行の間隔には気をつけてください。
- ほかの宛先と組み合わせられますが（`bot-chat,telegram`）、`all` に含まれることは決してありません。
- 本来のチャットが、メールボックスに対応した Desktop / TUI のバックエンドで開かれている場合、配信は、ボットが空いていても取り込み中でも**すぐに確実にキューへ入ります**。受信のターンを走らせるのはその生きた持ち主だけで、cron が競合する CLI の書き手を起こすことはありません。まだ Bot Chat がないエージェントでは、最初の配信のときに作られます。宛先エージェントのゲートウェイが動いていない場合や、ゲートウェイが自分の状態を理由に配信を断った場合（再起動や更新のための片付け中、圧縮で手が離せない、キューがいっぱい）は、何も引き渡されていません。出力はレシート ID のもとで `cron/bot_chat_pending/` に預けられ、あとの tick がゲートウェイへ 1 回だけ渡します（預けた出力は古いものから順に渡されます）。その間、実行は `delivery_queued` と表示されます。cron が自分で Bot Chat のターンを始めることはありません。配信そのものについての拒否（たとえば権限のエラー）は、理由とともに `delivery_failed` として記録され、再試行されません。
- **キューに入った＝完了ではありません。** cron はレシート ID と `queued`/`claimed` のステータスを `last_delivery_queued` に記録し、配信の結果は `queued`（届いてもいないし、失敗でもない）になります。成功したジョブは `delivery_queued` と表示されます。ほかの宛先での本当のエラーは、引き続き配信の失敗として優先されます。ボットはあとから終えるかもしれません。ターンそのものについての正本は、宛先エージェントの `runtime/bot_live_delivery/<receipt-id>.json` にある消えないレシートです。エージェントのジョブでは送信がゲートウェイの配信待ち行列を通り、ゲートウェイがボットへ渡し終えた時点で、その実行は `ok`（受け付けられた、であって返答済みではありません）に確定し、`last_delivery_queued` にはレシートが残ります。引き渡しが断られた場合は `delivery_failed` に確定します。スクリプトだけ（`no_agent`）の Bot Chat への配信は `delivery_queued` のままです。あとでボットのターンが終わっても、cron がその履歴を書き換えることはありません。
- 同じ実行をもう一度確かめると、持ち主が消えていても既存のレシートを見にいきます。受け入れたあとに別の書き手へ戻ることはありません。`failed`、`cancelled`、`ambiguous` のレシートが自動でやり直されることはありません。意図して新しい仕事を始める前に、チャットとレシートを確かめてください。cron の実行ごとに、配信の ID は別のものになります。

### 配り方の意図（`all`） {#routing-intent-all}

`all` を使うと、設定済みのすべてのメッセージングチャンネルへ、名前をひとつずつ並べずに cron ジョブをひとつ届けられます。これは**発火のときに解決される**ので、Telegram をつなぐ前に作ったジョブでも、`TELEGRAM_HOME_CHANNEL` を設定すれば次の tick から Telegram を拾います。

意味はこうです。`all` は、ホームチャンネルを設定したすべてのプラットフォームへ広がります。0 件でも構いません。その場合ジョブは配信先を持たず、上流では配信の失敗として記録されます。

`config.yaml` にホームチャンネルを保存していても、そのプラットフォームのプラグインがそのエージェントで読み込まれていない場合（インストールされていない、無効にしている、あるいはコアから外へ移ったプラットフォーム）は、`all` からも、作成元が無いときの `origin` のフォールバックからも届けられません。その実行はこれを `last_delivery_error` に報告し、プラットフォーム名と、直すためのコマンドを示した警告を 1 回だけログに残します。黙って飛ばすことはしません。

`all` は明示的な宛先と組み合わせられます。`origin,all` は、作成元のチャット*に加えて*つながっているほかのすべてのホームチャンネルへ届け、`(platform, chat_id, thread_id)` で重複を取り除きます。

### Telegram の cron トピック（`TELEGRAM_CRON_THREAD_ID`） {#telegram-cron-topic-telegram_cron_thread_id}

Telegram のトピックモードを有効にしていると、DM のルートはシステムのロビーとして取っておかれます。そこへ送った返信はロビーの案内で押し返され、`reply_to_message_id` は落とされるので、メインのチャットに届いた cron のメッセージには返信できません。

代わりに、cron を専用のフォーラムトピックへ向けます。

1. Telegram でボットの DM を開き、たとえば `Cron` という名前のトピックを作ります。トピックのヘッダーを長押しして **Copy link** を選ぶと、末尾の整数がそのトピックの `message_thread_id` です。
2. `.env` に `TELEGRAM_CRON_THREAD_ID=<that id>` を設定します。

これが効くのは cron の配信だけです。`TELEGRAM_HOME_CHANNEL_THREAD_ID`（再起動の通知など、ほかの用途で使うもの）はそのままです。明示的な `deliver="telegram:chat_id:thread_id"` の宛先は、引き続き環境変数より優先されます。cron のメッセージへの返信は、そのトピックのセッションに届くようになったので、そのまま対応できます。

### 応答の包み方 {#response-wrapping}

既定では、届く cron の出力はヘッダーとフッターで包まれ、受け取った人が予約タスクからのものだと分かるようになっています。

```
Cronjob Response: Morning feeds
(job_id: <id>)
-------------

<agent output here>

To stop or manage this job, send me a new message (e.g. "stop reminder Morning feeds").
```

包まれた配信に返信すると、エージェントは引用された報告を、参考のための過去の予約配信という印付きで
受け取ります。そのため、報告の中の対応事項は、返信で頼まないかぎり新しい依頼としては扱われません。
長い配信が複数のメッセージに分けて送られた場合は、最初の 1 通だけでなく、すべての部分に印が付きます。
包まない配信（`wrap_response: false`）には印が付かず、ほかのメッセージと同じように引用されます。

包まずに生のエージェントの出力を届けたいときは、`cron.wrap_response` を `false` にします。

```yaml
# ~/.hermes/config.yaml
cron:
  wrap_response: false
```

#### ジョブごとの上書き {#per-job-override}

ジョブ単位でグローバルの設定を上書きできます。たとえば、ほかのジョブはすべてヘッダー付きのまま、ひとつのブリーフィングだけを包まずに届けたい、といった場合です。ジョブに設定した上書きは常に優先され、上書きを持たないジョブは `cron.wrap_response` に従います。

CLI からは次のようにします。

```bash
hermes cron create "0 8 * * *" "Morning briefing" --no-wrap-response   # deliver raw
hermes cron edit <job_id> --wrap-response                               # force the wrapper on
hermes cron edit <job_id> --inherit-wrap-response                       # follow the global setting again
```

`cronjob_manage` ツールからは、`wrap_response` を `on`、`off`、`inherit` のいずれかに設定します。指定を省くとジョブのいまの設定がそのまま残り、新しいジョブはグローバルの設定を引き継ぎます。ダッシュボードの API は `true`、`false`、`null`（引き継ぎ）を受け付けます。それ以外の値は、文字列の `"false"` も含めて、保存されずに拒否されます。

### プッシュ通知（`cron.delivery.notify`） {#push-notifications-crondeliverynotify}

cron の出力は途中経過ではなく*最終*の配信なので、既定ではプラットフォームの通知フラグを立てて
送られます。Telegram では、アダプターの通知モードが `important` のときでも
（そのモードは本来 `disable_notification=true` で送るため、利用者から「静かなブリーフは
まったく届かない」と報告されます）ブリーフでプッシュが鳴る、ということです。静かな配信に戻すには
次のようにします。

```yaml
# ~/.hermes/config.yaml
cron:
  delivery:
    notify: false   # default: true
```

このフラグはテキストの送信にも、メディアの添付にも同じように乗るので、片方だけ鳴ってもう片方は
静か、ということは起きません。

### 配信の確認と `UNVERIFIED` の状態 {#delivery-confirmation-and-the-unverified-state}

生きたアダプターへの配信が「届いた」と記録されるのは、アダプターから確かな証拠が返ったときだけです。
フィルタによる取り下げ（`delivered: false`）ではない明示的な `success` と、`message_id` か
`raw_response` のどちらかがあること、です。`success` はあるがどちらの証拠も無い結果 — Slack、
Matrix、Mattermost のアダプターが返す形 — も受け入れられますが（失敗の証拠ではないためです）、
その実行はジョブに `last_delivery_unverified` として記録され、`hermes cron list` に次のように
現れます。

```
⚠ Delivery UNVERIFIED: adapter acked slack:C0123456 without message_id/raw_response
```

`hermes cron doctor` では `last delivery unverified (...)` と出ます。この印は、次に証拠付きで
配信できた実行で消えます。中身が空のペイロード（テキストもメディアも無いもの）はアダプターへ
渡されません。失敗側へ倒れ、届いたとは記録されずに `last_delivery_error` に理由が入ります。

### 続きを話せるジョブ（cron の配信に返信する） {#continuable-jobs-reply-to-a-cron-delivery}

既定では、cron の配信は送りっぱなしです。メッセージは送られますが、そのチャットの会話履歴には
残らないので、返信してもエージェントは自分が何を言ったか覚えていません。ジョブを**続きを話せる**
設定にすると、届いたブリーフがそのまま返信できる会話になります。エージェントはブリーフを文脈として
持っているので、「タスク #2 とは何ですか」と聞き返すことがありません。

自分で有効にする方式で、**既定は無効**です。設定ファイルで全体を有効にするか、`cronjob_manage` ツールの
`attach_to_session`（そのジョブについてはグローバルの設定を上書きします）でジョブごとに有効にします。

```yaml
# ~/.hermes/config.yaml
cron:
  mirror_delivery: false   # set true to make cron deliveries continuable
```

挙動は**スレッド優先**で、そのジョブ自身の会話に限られます。

- **スレッドを持てるプラットフォーム**（Telegram のトピック、Discord / Slack / Matrix のスレッド）では、
  配信ごとに専用のスレッドが開かれ、ブリーフがそのスレッドのセッションへ差し込まれます。スレッドの
  中で返信すれば、文脈をすべて持ったまま続けられます。繰り返しのジョブ（毎日のブリーフなど）は
  実行ごとに新しいスレッドを開くので、配信ごとのやりとりが混ざりません。
  ただし、Telegram のトピック（またはほかのスレッド）の*中で*作ったジョブは、作成元がそのトピックに
  固定されているので、新しいスレッドではなくそのトピックへ届け続けます。こうしたジョブにも実行ごとに
  新しいスレッドを開かせたいときは、`platforms.telegram.extra.cron_fresh_thread_per_run: true` を設定します
  （Telegram のフォーラムトピックが対象です。Discord はジョブのスレッドの中にスレッドを作れないので、
  スレッドの中で作った Discord のジョブはそこへ届け続けます）。この設定が効くのはジョブ自身のトピックへ
  戻す配信だけで、明示的な `chat_id:thread_id` の宛先が上書きされることはありません。
- **DM しかないプラットフォーム**（WhatsApp、Signal、SMS）にはスレッドが無いので、ブリーフは宛先の
  DM のセッションへ写されます（作成元の DM、フォールバックやプラットフォーム名だけのジョブなら
  ホームの DM）。DM そのものが、続きを話す場所になります。

触れられるのは、そのジョブ**自身の会話**だけです。

- ジョブが作られた**作成元のチャット**、
- `deliver: origin` が作成元を捕まえられなかったときの**ホームチャンネルへの受け皿**（スクリプト
  から作られたジョブや、配信を受け取れない要求・応答型の `api_server` プラットフォーム上の
  セッションから作られたジョブ）。利用者の主な会話が、作成元の代わりを務めます、
- ジョブの**ひとつだけの明示的な `platform:chat` 宛先**。ただし、そのジョブ自身が
  `attach_to_session: true` で有効にしたときに限ります。ジョブの作者が、その宛先を会話だと
  宣言した、という意味です。グローバルな `mirror_delivery` のフラグだけでは、明示的に宛先を
  書いたチャットが続きを話せるようになることはありません。

一斉配信への展開（`all`）が、続きを話せるようになることはありません。利用者が書いた
プラットフォーム名だけの指定（`deliver: slack`）は、そのプラットフォームのホームチャンネルを
意図して指したものなので、上のホームチャンネルの受け皿と同じ規則に従います。更新したあと、
`cron.mirror_delivery: true` を設定した既存の `deliver: <platform>` のジョブは、スレッドを持てる
プラットフォームで実行ごとに新しいスレッドを開くことがあります。この「実行ごとにスレッド」を
やめたいジョブには `attach_to_session: false` を設定してください。

写しは、ラベルの付いた利用者のターン（`[Cron delivery: <task name>]`）として書かれます。これにより、
どのモデルプロバイダーでも会話履歴の交互の並びが崩れません。

#### チャンネルに平らに続ける（Slack） {#flat-in-channel-continuation-slack}

上のスレッド優先の挙動は、配信のたびに専用のスレッドを作ります。続きを話せるジョブを
**チャンネルのタイムラインへ平らに**置きたい（スレッドを作りたくない）ときは、Slack の
**続きを話す場所**を `in_channel` にします。

```yaml
# ~/.hermes/config.yaml
slack:
  cron_continuable_surface: in_channel   # default: thread
  reply_in_thread: false                 # required pairing (see below)
  require_mention: false                 # so a plain reply continues the job
```

`in_channel` のモードでは、ブリーフは普通のトップレベルのチャンネルメッセージとして届き
（スレッドは開かれません）、返信するとチャンネル共通のセッションでジョブが続きます。
3 つの設定が組み合わさって働きます。

- **`cron_continuable_surface: in_channel`** — 配信のときにスレッドを作らなくなります。
- **`reply_in_thread: false`**（必須） — ボットが返信に*平らに*チャンネルで答え、ブリーフが
  差し込まれたのと同じチャンネル全体のセッションへひも付けます。これが無いと、続き自体は働きますが
  スレッドで届きます（スレッド方式の継続へ安全に戻るだけで、返信が落ちることはありません。
  食い違いに気づけるよう、ゲートウェイは起動時に警告を出します）。
- **`require_mention: false`**（または、そのチャンネルを `free_response_channels` に加える）
  — 普通のメッセージで返信できるようになります。そうしないと、返信のたびに `@` で呼びかけないと
  ボットは起きません。

続きが**チャンネル全体**のセッションになるので、それは共有されます。チャンネルの中のほかの雑談も、
2 つ目の続きを話せる in_channel のジョブも、同じ流れの会話に合流します。これは「チャンネルに
平らに」であることの必然で、`reply_in_thread: false` を使う人がすでに受け入れているのと同じ
引き換えです。配信ごとのやりとりを分けたいときは、既定の `thread` を使ってください。

これはいまのところ Slack の機能です。ほかのプラットフォームもこのキーを受け付けますが、`thread` へ
戻ります（継続の仕組みが違うためです）。選択はプラットフォームごとで、それぞれの設定の下に
書きます。ゲートウェイ側の設定フラグなので、`/restart` で読み込まれます。Slack アプリの入れ直しは
要りません。

:::note 1 対 1 の DM
`cron_continuable_surface` は**チャンネル**の設定です。1 対 1 の DM には、スレッドとタイムラインの
どちらかを選ぶという区別が無い（DM はもともと平らです）ので、このキーはそこでは効きません。
DM の cron 配信が続きを話せるかどうかを決めるのは、以前からある別のつまみ
**`slack.dm_top_level_threads_as_sessions`** です。

- **`false`** — トップレベルの DM はすべてひとつの流れの DM セッションを共有するので、続きを話せる
  cron のブリーフと返信が**同じ**セッションに入り、ジョブは文脈を保ったまま続きます。DM で続きを
  話せる cron にしたいなら、これです。
- **`true`**（既定） — トップレベルの DM のメッセージはそれぞれ独立したセッションになるので、届いた
  ブリーフへの返信は、そのブリーフを知らない*新しい*セッションを始めてしまいます。このモードでは
  継続は働きません（cron でも、ほかの平らな配信でも）。

つまり、1 対 1 の DM へ届ける、続きを話せる cron ジョブには
`slack.dm_top_level_threads_as_sessions: false` を設定します。DM では `cron_continuable_surface` は
不要で、無視されます。
:::

### 静かに抑える {#silent-suppression}

実行が成功したときに配信を抑えるには、`[SILENT]` だけを返します。この角かっこ付きの目印は、応答の先頭や、最後の行に単独で書いた場合にも働きます。`Expected [SILENT] but found an error` のように文の中に紛れているだけなら、知らせは**止まりません**。出力は監査のためにローカル（`~/.hermes/cron/output/`）へ保存されますが、配信先へメッセージは送られません。

これは、異常があったときだけ報告してほしい監視のジョブに便利です。

```text
Check if nginx is running. If everything is healthy, respond with only [SILENT].
Otherwise, report the issue.
```

返答の全体が崩れた印になっている場合も黙ります。1 文字の欠け・余分・入れ替わり・誤り（`[SLENT]`、`[SLIENT]`）、閉じ括弧の欠け、括弧の内側の空白や見えない文字、コードの書式（`` `[SILENT]` ``）、印の途中で切れた返答（`[`、`[SIL`）がこれに当たります。ほかの語を含む返答（`[SLENT] extra words`）や、括弧の中が別の語の返答（`[URGENT]`、`[SILVER]`）は配信されます。

失敗したジョブは `[SILENT]` の印にかかわらず必ず配信されます。静かにできるのは成功した実行だけです。静かな監視のジョブにしたいときは、報告することが無ければ `[SILENT]` だけを返すようにエージェントへ指示してください。

Hermes はエージェントに対して、失敗した確認や最後まで終わらなかった確認があれば、黙っていないで報告するようにとも指示します。ただし、ジョブが失敗時の規則を自分で定めている場合は除きます。小さめのモデルではそれでも見落とすことがあるので、大事な場合はプロンプトにも書いてください（`Tell me if any check fails`）。アラートを減らしたいときは、自分の規則をプロンプトに書きます。たとえば `Alert me only after 3 failures in a row` や `Ignore the staging site when it is unreachable` のように書きます。

### 実行を失敗と宣言する {#declaring-a-failed-run}

実行時の失敗（例外、タイムアウト、モデルに届かない）があると、実行は失敗と記録されます。エージェント自身は
ターンを終えたのに仕事が片付かなかったとき — たとえば、任せたサブエージェントや、走らせたスクリプトが失敗した
とき — は、応答の**1 行目**に `[CRON_FAILURE]` だけを置き、そのあとに説明を続けることで、その実行を失敗だと
宣言できます。

```text
[CRON_FAILURE]
The nightly export subagent exited with "disk full"; no report was produced.
```

すると実行は失敗として記録され（`last_status`、連続失敗、`hermes cron runs`、`hermes cron incidents` の
すべてに反映されます）、失敗の通知はほかの失敗した実行と同じように届きます。応答の全文は切り分けのために
`~/.hermes/cron/output/` の下へ保存されます。この印の判定は厳密です。報告のほかの場所で `[CRON_FAILURE]` に
触れたり引用したりしても、実行は成功のままです。スクリプトだけの（`no_agent`）ジョブはこれを無視します。
スクリプトは 0 以外の終了コードで失敗を伝えます。

すべてのツール呼び出しが、走る前に断られた実行（プラグインの `pre_tool_call` によるブロック、ガードレールや
スコープ、承認ポリシーやターミナルのガードが断ったターミナルのコマンド）は、自動で失敗として記録されます。
少なくとも 1 つのツールが走った実行や、テキストだけの実行は変わりません。実行のミドルウェアがツールを走らせずに
答えた呼び出しも同じで、それが本当の結果かもしれないからです。引数が正しい JSON でなかった呼び出しも、
断られたうちには入りません。失敗した実行の `cron/usage_audit.jsonl` の行には、モデルが使ったトークンが引き続き記録されます。

## スクリプトのタイムアウト {#script-timeout}

事前に走らせるスクリプト（`script` パラメーターでひも付けるもの）の既定のタイムアウトは 3600 秒（1 時間）です。これが縛るのは**スクリプトだけ**で、スキルや LLM で動くジョブは別の無操作の予算で動き、この値では制限されません。スクリプトに別の上限が要るなら、変えられます。

```yaml
# ~/.hermes/config.yaml
cron:
  script_timeout_seconds: 1800   # 30 minutes
```

あるいは `HERMES_CRON_SCRIPT_TIMEOUT` の環境変数を設定します。解決の順番は、環境変数 → config.yaml → 既定の 3600 秒です。

cron は、実行のあとのセッションとエージェントの資源の後片付けにも上限を掛けます。これは LLM のターンが返ったあとに起きるので、無操作のタイムアウトとは別ものです。既定は後片付けの操作ごとに 10 秒です。ストレージやクライアントの終了処理が返ってこなくなった場合、スケジューラーはエラーを記録し、そのジョブの実行中の印を外して、そのジョブを永久に飛ばすのではなく、以後の実行を発送できるようにします。

```yaml
# ~/.hermes/config.yaml
cron:
  cleanup_timeout_seconds: 10
```

`cleanup_timeout_seconds: 0` は、上限の無い従来の後片付けに戻したいときだけ設定してください。

## メディア送信のタイムアウト {#media-send-timeout}

cron の配信にメディアの添付（生成した PDF、TTS の音声、書き出したレポート）が含まれ、それを生きたゲートウェイのアダプター経由で送る場合、添付ごとのアップロードにタイムアウトが掛かります。既定は 300 秒です。回線の遅いところで大きなファイルを送るときは、もっと必要になることがあります。

```yaml
# ~/.hermes/config.yaml
cron:
  media_send_timeout_seconds: 600   # 10 minutes per attachment
```

あるいは `HERMES_CRON_MEDIA_SEND_TIMEOUT` の環境変数を設定します。解決の順番は、環境変数 → config.yaml → 既定の 300 秒です。そのうえで、添付ごとのタイムアウトには、そのファイルを 128 KB/s でアップロードしたときにかかる時間の 1.5 倍が上乗せされます（上乗せは最大 1 時間）。プラットフォームがアップロードに応答するのは、ファイル全体が届いてからだからです。タイムアウトした添付は、ジョブの実行ステータスに部分的な配信の失敗として記録されます（テキストは届きます）。

## Bot Chat 配信の完了 {#bot-chat-delivery-completion}

`bot-chat` への配信は、宛先エージェントで動いているゲートウェイに受け付けられ、そこでエージェントのターンをまるごと 1 回使って実行されます。ジョブの実行結果には、宛先の消えないレシートが確定するまで、受付のレシート（`delivery_outcome=queued`）が記録されます。同じ実行をやり直しても同じレシートが使われ、二重に受け付けられることはありません。宛先エージェントのゲートウェイが動いていない場合や、一時的に配信を断った場合、配信は預けられ、あとの tick が同じレシートのまま受け付けさせます。手元で代わりのターンを走らせることはありません。

## 単独送信のタイムアウト {#standalone-send-timeout}

生きているゲートウェイのアダプターが配信できないとき（あるいはゲートウェイが動いていないとき）、宛先にはそのプラットフォームの単独の送信経路が使われます。この送信には実時間のタイムアウトがあり、既定は 60 秒です。再接続の途中の通信路が、ジョブの実行（とその後ろで待っている再起動後の掃き出し）をいつまでも縛ってしまわないようにするためです。

```yaml
# ~/.hermes/config.yaml
cron:
  standalone_send_timeout_seconds: 120
```

添付を含む配信では、このタイムアウトに、ファイルを 128 KB/s でアップロードしたときにかかる時間の 1.5 倍が上乗せされます（上乗せは最大 1 時間）。これで、遅い回線で大きなファイルを送っているとき、アップロードの途中なのに失敗と報告されることがなくなります。テキストだけの送信には、設定した値がそのまま使われます。

タイムアウトした送信は `last_delivery_error` に `standalone send to <target> timed out after Ns` として記録されます。アダプターがすでに受け取っていた場合は、メッセージが届くこともあります。

## no-agent モード（スクリプトだけのジョブ） {#no-agent-mode-script-only-jobs}

LLM の推論が要らない繰り返しのジョブ — 昔ながらの見張り、ディスクやメモリの警告、死活の確認、CI への ping — には、作成のときに `no_agent=True` を渡します。スケジューラーは予定どおりスクリプトを走らせ、その標準出力をそのまま届け、エージェントをまるごと飛ばします。

```bash
hermes cron create "every 5m" \
  --no-agent \
  --script memory-watchdog.sh \
  --deliver telegram \
  --name "memory-watchdog"
```

意味は次のとおりです。

- スクリプトの標準出力（前後の空白を落としたもの）は、そのままメッセージとして届きます。
- **標準出力が空なら静かな tick**で、配信はありません。「異常があるときだけ言う」という見張りの型です。
- 0 以外の終了、またはタイムアウトなら、エラーのアラートが届くので、壊れた見張りが黙って死ぬことはありません。
- 最後の行の `{"wakeAgent": false}` は、静かな tick になります（LLM のジョブと同じ関門です）。
- トークンも、モデルも、プロバイダーのフォールバックもありません。このジョブが推論の層に触れることはありません。

`.sh` / `.bash` のファイルは、`PATH` に `bash` があればそれで、無ければ `/bin/bash` で動きます（Windows の Git Bash では大事な点です）。それ以外は、いまの Python インタープリター（`sys.executable`）で動きます。`script` は常に**ファイル**であって、コマンドラインではありません。`--script "echo hi"` は作成時に拒否されます（そのコマンドを `~/.hermes/scripts/hi.sh` に書き、`hi.sh` を渡してください）。スクリプトは `$HERMES_HOME/scripts/` の中に解決されなければなりません。相対名、絶対パス、`~` で始まるパスは、解決した先がそのディレクトリに収まるなら受け付けられ、外へ出るパスは拒否されます。Python の `script` や `monitor_script` は、作成時や編集時に `--interpreter ~/venvs/.../bin/python` を渡すと、自分で管理している venv に固定することもできます（Hermes のランタイムに入っていないパッケージを使いたいときに便利です）。詳しくは [自分の Python 環境を使う](/hermes/docs/guides/cron-script-only/#using-your-own-python-environment) を見てください。Hermes が管理する venv は Hermes のものであり続け、何かが自動でインストールされたり元に戻されたりすることはありません。サブプロセスの環境変数は掃除される（`_sanitize_subprocess_env`）ので、プロバイダーの API 認証情報や、Hermes が管理するほかの秘密情報は、cron のスクリプトへ**引き継がれません**。

#### スクリプトへ資格情報を渡す {#giving-a-script-a-credential}

外部のサービスへ認証しなければならないスクリプト（API のトークン、サービスアカウントの鍵）は、端末や `execute_code` の子プロセスと同じやり方で受け取ります。持ち主のエージェントの `config.yaml` で変数名を宣言し、そのエージェントの `.env`（または外部の[秘密情報の取得元](/hermes/docs/user-guide/secrets/)）で値を定義します。

```yaml
terminal:
  env_passthrough:
    - MY_SERVICE_TOKEN
```

この変数は、**持ち主のエージェントの**値としてスクリプトの環境へ渡されます。複数エージェントのゲートウェイや Desktop・ダッシュボードのバックエンドが受け持つエージェントに属するジョブでは、値はそのエージェントの秘密情報のスコープから解決され、起動したエージェントのプロセス環境から取られることはありません。そのエージェント自身の `.env` の資格情報が、ほかのエージェントのスクリプトへ届くこともありません。Hermes が管理するプロバイダーの資格情報（`OPENAI_API_KEY`、ゲートウェイのトークンなど）は宣言できません。掃除の仕組みが拒否します。エージェントがひとつだけの導入では、これまでどおり、ゲートウェイの `.env` がプロセス環境へ入れたものをスクリプトが引き継ぎます。ログに出すのは有無（`set`／`MISSING`）だけにして、値は出さないでください。スクリプトの出力はそのまま届きます。

### エージェントが用意してくれます {#the-agent-sets-these-up-for-you}

`cronjob_manage` ツールのスキーマは `no_agent` を Hermes 自身へ見せているので、チャットで見張りの内容を伝えるだけで、エージェントに組み立てさせられます。

```text
Ping me on Telegram if RAM is over 85%, every 5 minutes.
```

Hermes は `write_file` で確認用のスクリプトを `~/.hermes/scripts/` へ書き、それから次を呼びます。

```python
cronjob_manage(action="create", schedule="every 5m",
        script="memory-watchdog.sh", no_agent=True,
        deliver="telegram", name="memory-watchdog")
```

メッセージの中身がスクリプトだけで決まる場合（見張り、しきい値の警告、死活の確認）は、自動で `no_agent=True` を選びます。同じツールで一時停止・再開・編集・削除もできるので、CLI に誰も触れないまま、ライフサイクルぜんたいをチャットから動かせます。

作った例は[スクリプトだけの cron ジョブのガイド](/hermes/docs/guides/cron-script-only/)を参照してください。

## `context_from` でジョブをつなぐ {#chaining-jobs-with-context_from}

cron のジョブは、前の実行を覚えていない独立したセッションで動きます。とはいえ、あるジョブの出力が、次のジョブに必要なものそのもの、ということもあります。`context_from` のパラメーターは、そのつながりを自動で配線します。ジョブ B のプロンプトの先頭に、実行時にジョブ A の直近の出力が文脈として付きます。

```python
# Job 1: Collect raw data
cronjob_manage(
    action="create",
    prompt="Fetch the top 10 AI/ML stories from Hacker News. Save them to ~/.hermes/data/briefs/raw.md in markdown format with title, URL, and score.",
    schedule="0 7 * * *",
    name="AI News Collector",
)

# Job 2: Triage — receives Job 1's output as context
# Get Job 1's ID from: cronjob_manage(action="list")
cronjob_manage(
    action="create",
    prompt="Read ~/.hermes/data/briefs/raw.md. Score each story 1–10 for engagement potential and novelty. Output the top 5 to ~/.hermes/data/briefs/ranked.md.",
    schedule="30 7 * * *",
    context_from="<job1_id>",
    name="AI News Triage",
)

# Job 3: Ship — receives Job 2's output as context
cronjob_manage(
    action="create",
    prompt="Read ~/.hermes/data/briefs/ranked.md. Write 3 tweet drafts (hook + body + hashtags). Deliver to telegram:7976161601.",
    schedule="0 8 * * *",
    context_from="<job2_id>",
    name="AI News Brief",
)
```

**仕組み:**

- ジョブ 2 が発火すると、Hermes はジョブ 1 の直近の出力を `~/.hermes/cron/output/{job1_id}/*.md` から読みます
- その出力が、ジョブ 2 のプロンプトの先頭へ自動で付きます
- ジョブ 2 は「このファイルを読め」と書いておく必要がありません。中身を文脈として受け取ります
- 鎖の長さは自由です。ジョブ 1 → ジョブ 2 → ジョブ 3 → …

**`context_from` が受け付ける形:**

| 形式 | 例 |
|--------|---------|
| ジョブ ID をひとつ（文字列） | `context_from="a1b2c3d4"` |
| 複数のジョブ ID（リスト） | `context_from=["job_a", "job_b"]` |

出力は、並べた順につながります。

**継続: 前の実行の出力を引き継ぐ**

`continuity=true` にすると、そのジョブは*自分自身*の直近の出力を毎回の実行へ差し込みます。繰り返しのジョブは普通、毎回まっさらな記憶で始まります。ニュースの収集は同じ話題を何度も報告し、監視は同じ状態で何度も警告します。継続を有効にすると、ジョブは前回なにを報告したかを見た状態で目を覚ますので、重複を取り除いて、続きから進められます。

```python
cronjob_manage(
    action="create",
    prompt="Scan HN and arXiv for new agent-tooling papers. Report only items NOT already covered in your previous run's output.",
    schedule="every 6h",
    continuity=True,
    name="Agent Tooling Scout",
)
```

最初の実行には前の出力が無いので、プロンプトはそのまま走ります。文脈を選ぶときには、静かな監視の tick（`no_change`）、空の出力、`wakeAgent=false` の監査記録は飛ばされるので、静かな時期があっても、直近の中身のある出力が残ります。監査のファイルはディスクに残ります。エラーの記録は、次の実行へ復旧の文脈を渡すため、引き続き対象になります。成功だけを残す履歴の絞り込みではありません。2 回目以降の実行では、前の出力が継続の枠組み（「すでに報告したことを繰り返さないように」）とともに先頭へ付きます。上流のジョブとも自由に組み合わせられ（`context_from=["<other_job_id>"]` と `continuity=true` の併用）、更新のときに `continuity=false` にすると、ほかの `context_from` の項目を残したまま継続だけを切れます。内部では、このフラグは `context_from` の予約済みの項目 `self` として保存されます。

**長いテキスト:** つなぎ元のジョブの出力、事前チェックのスクリプトの出力、監視の変更ブロックは、100,000 文字までならそのままプロンプトに入ります（`context_from` のつなぎ元が複数ある場合は、この上限を分け合い、それぞれに少なくとも 8,000 文字が割り当てられます）。それを超えると、プロンプトにはテキストの一部だけが残り、全文が入っているファイルの名前が示されます。ジョブに `file` と `terminal` のどちらのツールセットも無い場合、スクリプトの出力は省略されずに全文が入ります。

CLI からは `hermes cron create "every 6h" "Scan for news" --continuity`、既存のジョブで切り替えるには `hermes cron edit <job_id> --continuity` / `--no-continuity` です。同じ切り替えは、ダッシュボードの cron 編集画面と、デスクトップの Agents ペインにあるルーチンのダイアログにもあります。

**使いどころ:**

- 多段のパイプライン（収集 → 絞り込み → 整形 → 配信）
- N 段目の仕事が N−1 段目の出力に依存する、依存関係のあるタスク
- ひとつのジョブが複数のジョブの結果をまとめる、広げて集める型
- 自分の前回の報告と突き合わせて重複を取り除きたい、繰り返しの収集や監視（`continuity=true`）

## プロバイダーの復旧 {#provider-recovery}

主となる API キーがレート制限に掛かったり、プロバイダーがエラーを返したりしたとき、cron のエージェントは次のことができます。

- 同じプロバイダーの[認証情報プール](/hermes/docs/user-guide/configuration/#credential-pool-strategies)にある**次の認証情報へ回す**。これは固定の有無にかかわらず、すべてのジョブに当てはまります。
- `config.yaml` の `fallback_providers`（または旧来の `fallback_model`）にある**別のプロバイダーへ切り替える**。ただし**固定していないジョブだけ**です。実行が始まる前の認証情報の解決に失敗した場合と、実行の途中でプロバイダーがエラーを返した場合の両方が対象です。

自分の `provider`・`model`・`base_url` を持つジョブ（`--provider` / `--model`、`--pin`、ダッシュボード、`jobs.json` で設定したもの）は、グローバルの連鎖へ切り替わることはありません。固定は、そのジョブがどの経路で動くかを示すものです。フォールバックの項目は別のプロバイダーで、たいていは別のモデルでもあります。そのため、固定した経路が失敗すれば実行は失敗し、失敗の通知にもそう書かれます。これは[サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/)が、固定した子に当てはめているのと同じ規則です。あるジョブでフォールバックを使い続けたいなら、固定しないでおきます。そうすれば `cron.model` / `cron.model_provider`（またはメインのモデル）に従い、ほかの固定していないジョブと同じように連鎖をたどります。

この規則ができる前は、プロバイダーが失敗した固定ジョブが、代わりに `fallback_providers` のうち最初に動く項目で実行されることがあり、出力に 1 行の通知が残るだけでした。その動きを頼りにしていた場合は、ジョブの固定を外し（`hermes cron edit <job_id> --unpin`）、代わりに `cron.model` でモデルを設定してください。

つまり、同じプロバイダーの別の認証情報があれば、キーひとつがレート制限に掛かっても実行は失敗しません。また、連鎖を設定していれば、固定していないジョブはプロバイダーの障害が起きても動き続けます。

## 実行の失敗（`last_error`） {#run-failures-last_error}

エージェントの実行が失敗すると、短い `last_error` が記録され、ジョブの一覧や `/cron list` で見られます。
認証情報のパターンと、URL に埋め込まれた認証情報は伏せられます（以前に保存されたエラーも同じです）。
これは `last_fire_error`（スケジューラーからの受け渡し）や `last_delivery_error`（配信）とは別ものです。
エージェント自身が失敗したとき、それらのフィールドが空なのは正しい状態です。

スクリプトや監視の取得元が失敗した場合、`last_error` に入るのは、そのスクリプト自身の出力を取り込んだものです。CLI、
Desktop、API では、保存されている内容がそのまま表示されます。エージェントの `cronjob_manage` ツールと、エージェントが
始めた手動実行の結果に出るのは、`Script exited with code 1` のような短い 1 行と、`hermes cron runs <job_id>` を
見るようにという案内だけです。エージェントが読んだ内容は、チャットの返信に出てしまうことがあるためです。

接続の失敗については、いまの Hermes ホームの `cron/output/<job_id>/` にある実行の記録を見てください。
その `## Error` の節には、認証情報のパターンと URL に埋め込まれた認証情報を伏せたうえで、連なった
トレースバックが入ります。このファイルには、これまでと同じ非公開の出力ファイルの権限が付き、
トレースバックのローカル変数は記録されません。配信の通知と `last_error` には、全文のトレースバック
ではなく短いエラーが残ります。共有する前に中身を確かめてください。伏せ字は、アプリケーションの
任意のデータが機微でないことを保証するものではありません。

## 予約した発火の取りこぼし（`last_fire_error`） {#missed-scheduled-fires-last_fire_error}

ホスト型（マネージド cron）の構成では、予約された発火はプラットフォームのスケジューラーからダッシュボードを経て、ゲートウェイの内部 API サーバーへ届きます。その最後の受け渡しが失敗すると — ゲートウェイのプロセスが落ちている、あるいは API サーバーの待ち受けがそもそも始まっていない — 実行は始まらないので、実行の記録も、確かめられる `last_status` もありません。見分け方は、手で発火させれば毎回動くのに、自動では一度も発火しない、という形です。

この取りこぼしは `last_fire_error`（時刻と理由）としてジョブの記録に刻まれ、次の場所に現れます。

- `cronjob_manage` ツールの `action: "list"` — `last_fire_error` のフィールド
- `hermes cron list`: ジョブの下に、赤い取りこぼしの警告
- `hermes cron doctor`: ジョブごとの取りこぼしの指摘。これがあると、コマンドは `1` で終了します
- ダッシュボードのジョブの画面

この刻印は、常に**いまの**自動発火の健康状態を映します。新しい取りこぼしで上書きされ、次に実行が成功すると自動で消えます。これが見えている場合、ジョブとその予定自体は問題ありません。手当てが要るのは、発火の経路のゲートウェイ側です（多いのは、エージェントの環境をまるごと読み直させるために、監督プロセス経由でゲートウェイを再起動することです: `hermes gateway restart`）。

### ローカルでの取りこぼしの方針 {#local-missed-run-policy}

繰り返しのジョブの予定時刻が過ぎたときにゲートウェイが落ちていた（あるいは再起動中だった）場合、
スケジューラーが戻ってきたときにそのジョブは**1 回だけ追い付きます**。再起動の隙間に取りこぼした枠は
ちょうど 1 回だけ発火し、再起動より前にすでに実行された枠が二度と実行されることはなく、長い停止も、
枠の数だけ実行するのではなく 1 回にまとめられます。一時停止中のジョブは追い付きません。追い付きは
`hermes cron list` に `⚠ late` / `⚠ catch-up after missed fire` として出ます。

計画的にゲートウェイを止めたあと、この追い付きの負荷を避けたいときは、次を設定します。

```yaml
cron:
  catch_up_missed: false   # default: true
```

あるいは `hermes config set cron.catch_up_missed false` を実行します。これを外すと、既存の猶予の窓
（周期の半分を 120 秒〜2 時間に収めたもの）より遅れた繰り返しのジョブは、いま発火せずに次の回へ
基準を取り直します。飛ばしたことはログに残ります。猶予の中にあるジョブと、手による明示的な発火は
これまでどおり動きます。次の回を計算できない場合は、これまでの「1 回だけ実行する」受け皿が
そのまま残ります。これは、resume の挙動や、下にあるホスト型プロバイダーの掃き取りを変えるものでは
ありません。

**ジョブごとの指定。** ジョブは `catch_up` で既定を上書きできます。

```bash
hermes cron create "0 7 * * 1-5" "Morning brief" --catch-up off   # a stale brief is useless: skip
hermes cron edit <job> --catch-up on                                # always run once on return
```

（`cronjob_manage` は `catch_up: true|false` を受け付けます。Desktop のジョブ編集画面にも、**Missed runs** として
同じ選択肢があります。*Use the default*、*Run once when back*、*Skip them* です。）指定が無い場合、繰り返しの
ジョブは、明示的な `--grace-minutes` を過ぎた取りこぼしを飛ばし、それ以外は `cron.catch_up_missed` に従います。
一度きりのジョブは 120 秒の猶予を保ち、それより長く取りこぼしたリマインダーは捨てられます。
`--catch-up on` を付けた一度きりのジョブは、そうならずに、スケジューラーが戻ってきたときに遅れて 1 回だけ
発火します。`--catch-up on` は `--grace-minutes` よりも優先されます。猶予が決めるのは、どの時点から実行が
取りこぼし扱いになるかで、取りこぼしになってもジョブはその分を 1 回実行します。

**取りこぼした実行は記録に残ります。** スケジューラーが通り過ぎた枠は、実行の台帳に 1 行の `missed ×N`
としてまとめて記録されます。飛ばした場合は `missed ×3 (skipped, catch-up off; next run …)`、3 つの枠を
まとめて 1 回で追い付いた場合は、その実行の横に `missed ×2 (collapsed into one catch-up run)` が付きます。
これらの行は `hermes cron runs <job>` と、ダッシュボード / Desktop の実行履歴に表示されます。

### 取りこぼしの追い付き {#misfire-catch-up}

外部のスケジューラーのプロバイダーが動いているとき（ホスト型構成のマネージド cron）、ゲートウェイは追い付きの掃き取りも走らせます。予定の時刻が過ぎても発火が届かず、猶予の窓も過ぎたジョブは、ローカルで確保して実行されます。そのため、発火の受け渡しが止まっても、失うのは 1 日分ではなく数分で済みます。この掃き取りは、通常の発火と同じストアの claim によって、遅れて届くスケジューラーの再送と重ならないようになっています。

プロファイルが外部のスケジューラーを使う設定になっている場合、Desktop の **Routines** ページでは、有効なルーティンが **Scheduled** ではなく **External scheduler** の下に並びます。これは警告ではありません。そのスケジューラーが次の実行を控えているかどうかの記録を、Hermes が手元に持っていないというだけです。プロファイルが 2 つ以上あるホストでは内蔵のスケジューラーがジョブを動かすので、ルーティンは **Scheduled** の下に残ります。

直近の実行が失敗したルーティンや、結果が配信されなかったルーティンは、そのページの **Needs attention** の下に並びます。あとで実行が成功すると、この表示は消えます。もう一度実行するつもりがなければ、**Dismiss**（その行の × か、ルーティンのページにあるボタン）を選んでください。このコンピューターではアラートが消え、ルーティンとその予定、実行履歴はそのまま残ります。次に実行が失敗すると、また表示されます。予定の時刻を過ぎても実行されていないルーティンと、もう予約できなくなったルーティンは、Dismiss で消せません。

```yaml
cron:
  misfire_grace_minutes: 10   # wait this long for the scheduler's own retries
                              # before catching up locally; 0 disables catch-up
```

ローカル（内蔵の ticker）の構成に、これは要りません。ticker は次の tick で、期限の過ぎたジョブをすでに拾います。

## 予定の書き方 {#schedule-formats}

エージェントの最終の応答は、ジョブの `deliver:` の宛先へ自動的に届きます。エージェントが自分でメッセージを送ることはもう無いので、利用者に見せたい内容はそのまま最終の応答に書けば済みます。**追加の、あるいは別の**宛先へ届けたいときは、エージェントに送らせるのではなく、cron のジョブに `deliver:` の宛先を複数並べます（カンマ区切り、たとえば `deliver: "telegram,discord"`）。

### 相対的な遅れ（一度きり） {#relative-delays-one-shot}

```text
in 30m  → Run once in 30 minutes
in 2h   → Run once in 2 hours
in 1d   → Run once in 1 day
```

### 間隔（繰り返し） {#intervals-recurring}

```text
30m          → Every 30 minutes (bare durations are recurring)
every 30m    → Every 30 minutes
every 2h     → Every 2 hours
every 1d     → Every day
every hour   → Every hour (bare unit = 1)
```

### 自然な曜日・時刻の指定（繰り返し） {#natural-daytime-schedules-recurring}

```text
every monday 9am         → Weekly, Mondays at 9:00 AM
every day at 9am         → Daily at 9:00 AM
weekdays at 9am          → Weekdays at 9:00 AM
weekends at 10am         → Saturdays and Sundays at 10:00 AM
daily at 7am             → Daily at 7:00 AM
monday, wednesday at 9am → Mondays and Wednesdays at 9:00 AM
```

時刻は `9am`、`9:30pm`、`14:00`、24 時間制の数字だけのもの（`at 7`）、`noon`、`midnight` を受け付けます。これらの書き方は、内部で cron 式へ変換されます（`croniter` のパッケージが必要で、既定で入っています）。

### cron 式 {#cron-expressions}

```text
0 9 * * *       → Daily at 9:00 AM
0 9 * * 1-5     → Weekdays at 9:00 AM
0 9 * * MON-FRI → Weekdays at 9:00 AM (named weekdays/months accepted)
0 */6 * * *     → Every 6 hours
30 8 1 * *      → First of every month at 8:30 AM
0 0 * * 0       → Every Sunday at midnight
```

### ISO のタイムスタンプ {#iso-timestamps}

```text
2026-03-15T09:00:00    → One-time at March 15, 2026 9:00 AM
```

## 繰り返しの挙動 {#repeat-behavior}

| 予定の種類 | 既定の繰り返し | 挙動 |
|--------------|----------------|----------|
| 一度きり（`in 30m`、タイムスタンプ） | 1 | 1 回だけ実行します |
| 間隔（`every 2h`） | 無期限 | 消すまで実行します |
| cron 式 | 無期限 | 消すまで実行します |

上書きもできます。

```python
cronjob_manage(
    action="create",
    prompt="...",
    schedule="every 2h",
    repeat=5,
)
```

## プログラムからジョブを管理する {#managing-jobs-programmatically}

エージェントは `cronjob_manage` を使います。次の例が示しているのはツールの引数で、Python の import ではありません。古いセッションでは、別名の `cronjob` を使うことがあります。

```python
cronjob_manage(action="create", ...)
cronjob_manage(action="list")
cronjob_manage(action="update", job_id="...")
cronjob_manage(action="pause", job_id="...")
cronjob_manage(action="resume", job_id="...")
cronjob_manage(action="run", job_id="...")
cronjob_manage(action="cancel", job_id="...")
cronjob_manage(action="remove", job_id="...")
```

`update` では、`skills=[]` を渡すと、ひも付いたスキルをすべて外せます。

### 手で発火させると非同期になります {#manual-runs-are-asynchronous}

非同期の返信に対応したチャットでは、`cronjob_manage(action="run")` は、ジョブを**バックグラウンドで**すぐに発火させます（`delegate_task` と
同じです）。ツールの呼び出しはハンドルを返してすぐ戻り、実行が終わると、その結果 — 成功か失敗か、
配信先、次の予定 — が新しいメッセージとして会話に入ってきます。出力の抜粋が付くのは、
`deliver: local` のジョブと、すべての宛先で配信に失敗した実行だけです。チャットへ配信したジョブは
すでにそこへ出力を投稿しているので、実行を指示した会話（別のトピックかもしれません）へ抜粋を写すことはしません。その間もエージェント
（とあなた）は作業を続けられますし、すでに走っているジョブは、二重に発火させずに
「already running」と断られます。

`action="run"` に `prompt` を添えて、その回だけの文脈を注ぐこともできます。

```python
cronjob_manage(action="run", job_id="...", prompt="CONTEXT: focus on the EU region today")
```

その文脈は、その 1 回の発火に限り、`## Run Context` という見出しの下でジョブの保存済みプロンプトへ
足されます。ジョブの定義へ残ることはなく、保存済みのプロンプトと同じプロンプトインジェクションの
検査を通ります。

切り離された結果を受け取れない実行環境（一度きりの `hermes -z`、CLI からの `hermes cron run`、
cron の子セッション、Kanban のワーカー）は、自動的に同期の実行へ切り替わります。

## cron ジョブが使えるツールセット {#toolsets-available-to-cron-jobs}

cron は、チャットのプラットフォームがひも付いていない新しいエージェントセッションで、ジョブをひとつずつ動かします。既定では、cron のエージェントは **`hermes tools` で `cron` のプラットフォーム向けに設定したツールセット**を受け取ります。CLI の既定でもなければ、ありったけでもありません。例外は、Hermes が自分で作った、あなたにメッセージを送るだけのジョブです。ツールセットを名指ししていないかぎり、その中の[読み取り専用のツールセット](#jobs-hermes-schedules-for-you)だけを付けて保存されます。

```bash
hermes tools
# → pick the "cron" platform in the curses UI
# → toggle toolsets on/off just like you would for Telegram/Discord/etc.
```

ジョブごとのもっと細かい制御は、`cronjob.create` の `enabled_toolsets` のフィールド（既存のジョブなら `cronjob.update`）で行えます。

```text
cronjob_manage(action="create", name="weekly-news-summary",
        schedule="every sunday 9am",
        enabled_toolsets=["web", "file", "no_mcp"],  # just web + file, no terminal/browser/MCP
        prompt="Summarize this week's AI news: ...")
```

空でない一覧を指定すると、有効な MCP サーバーもすべて付いてきます。ただし、特定のサーバーを名指しした場合はそのサーバーだけになり、`no_mcp` を含めた場合はひとつも付きません。空の一覧（`[]`）は、ツールをまったく使わないという意味です。

ジョブに `enabled_toolsets` が設定されていればそれが勝ち、無ければ `hermes tools` の cron プラットフォームの設定が勝ち、それも無ければ Hermes は組み込みの既定へ戻ります。cron プラットフォームのツールセットの設定がまったく読めない場合（たとえば `config.yaml` の `platform_toolsets` のブロックが壊れている場合）、実行は、すべてのツールを抱えたまま黙って走るのではなく、エラーを記録して失敗します。`hermes cron list` / `hermes cron doctor` を確かめてください。これは費用の管理に効きます。小さな「ニュースを取ってくる」ジョブのたびに `browser` や `delegation` を持ち歩くと、LLM の呼び出しのたびにツールスキーマのプロンプトが膨らみます。

ログインが要るサイトをジョブが操作する場合、そのログインは実行の前に済ませておく必要があります。予約された tick には、問いに答える人がいません。その用意については[予約実行と無人の実行](/hermes/docs/user-guide/features/browser/#scheduled-and-unattended-runs)で説明しています。

### エージェントをまるごと飛ばす: `wakeAgent` {#skipping-the-agent-entirely-wakeagent}

cron のジョブに事前チェックのスクリプト（`script=` でひも付けたもの）がある場合、そのスクリプトが実行時に、Hermes がそもそもエージェントを呼ぶべきかどうかを決められます。標準出力の最後の行として、次の形を出します。

```text
{"wakeAgent": false}
```

…すると cron は、この tick のエージェントの実行をまるごと飛ばします。状態が本当に変わったときだけ LLM を起こしたい、頻繁な監視（1〜5 分ごと）に便利です。そうしないと、中身の無いエージェントのターンに何度も費用を払うことになります。

```python
# pre-check script
import json, sys
latest = fetch_latest_issue_count()
prev = read_state("issue_count")
if latest == prev:
    print(json.dumps({"wakeAgent": False}))   # skip this tick
    sys.exit(0)
write_state("issue_count", latest)
print(json.dumps({"wakeAgent": True, "context": {"new_issues": latest - prev}}))
```

`wakeAgent` を省いたときの既定は `true`（いつもどおりエージェントを起こす）です。

#### レシピ: 安上がりな事前の関門 {#recipes-cheap-pre-run-gates}

`wakeAgent` の関門を使うと、予約したジョブに LLM のトークンを使わせるかどうかを 0 円で決められます。3 つの型で、たいていの用途はまかなえます。

**ファイル変更の関門** — 前回うまくいった tick 以降に、見張っているファイルへ新しい中身が入ったときだけ実行します。スケジューラーは各ジョブの `last_run_at` を記録しているので、それをファイルの mtime と比べます。

```bash
#!/usr/bin/env bash
# ~/.hermes/scripts/feed-changed.sh
FEED="$HOME/data/feed.json"
STATE="$HOME/.hermes/scripts/.feed-changed.last"
test -f "$FEED" || { echo '{"wakeAgent": false}'; exit 0; }
mtime=$(stat -c %Y "$FEED")
last=$(cat "$STATE" 2>/dev/null || echo 0)
if [ "$mtime" -le "$last" ]; then
  echo '{"wakeAgent": false}'
else
  echo "$mtime" > "$STATE"
  echo '{"wakeAgent": true}'
fi
```

```text
cronjob_manage(action="create", name="process-feed",
        schedule="every 30m",
        script="feed-changed.sh",
        prompt="A new ~/data/feed.json has landed. Summarize what changed.")
```

**外部フラグの関門** — ほかのプロセスが「準備できた」と合図したときだけ実行します（デプロイのフックがファイルを置く、CI のジョブが状態ストアへ値を書く、など）。

```bash
#!/usr/bin/env bash
# ~/.hermes/scripts/flag-ready.sh
if test -f ~/.hermes/cache/scratch/new-data-ready; then
  rm -f ~/.hermes/cache/scratch/new-data-ready
  echo '{"wakeAgent": true}'
else
  echo '{"wakeAgent": false}'
fi
```

```text
cronjob_manage(action="create", name="nightly-analysis",
        schedule="0 9 * * *",
        script="flag-ready.sh",
        prompt="Run the nightly analysis over today's batch.")
```

**SQL の件数の関門** — 自分のデータベースに処理すべき新しい行があるときだけ実行します。スクリプトは `context` で件数をエージェントへ渡せるので、エージェントは問い合わせ直さなくても、どれくらいの量を見ているのか分かります。

```python
#!/usr/bin/env python
# ~/.hermes/scripts/new-rows.py
import json, sqlite3
conn = sqlite3.connect("/home/me/data/app.db")
n = conn.execute(
    "SELECT COUNT(*) FROM messages WHERE ts > strftime('%s','now','-2 hours')"
).fetchone()[0]
if n < 1:
    print(json.dumps({"wakeAgent": False}))
else:
    print(json.dumps({"wakeAgent": True, "context": {"new_rows": n}}))
```

```text
cronjob_manage(action="create", name="summarize-new-msgs",
        schedule="every 2h",
        script="new-rows.py",
        prompt="Summarize the new messages from the last 2 hours.")
```

同じ型は、スクリプトから問い合わせられるどんなデータ源にも使えます。Postgres でも、HTTP の API でも、自分の状態ストアでも。cron の仕組みに SQL の評価器を組み込む必要はありません。

:::tip
Hermes 自身の `~/.hermes/state.db` は内部のスキーマで、リリースごとに変わります。事前の関門から問い合わせないでください。自分のデータベースやフィードを見るようにしてください。
:::

謝辞: このレシピ集は、@iankar8 さんが [#2654](https://github.com/NousResearch/hermes-agent/pull/2654) で試した探索がきっかけです。そこでは sql / file / command のトリガーを別の仕組みとして足すことが提案されていました。`script` と `wakeAgent` の関門が 3 つとも 0 円でまかなえていたので、この作業はドキュメントとして着地しました。

### ジョブをつなぐ: `context_from` {#chaining-jobs-context_from}

cron のジョブは、ほかの 1 つ以上のジョブの直近の成功した出力を、`context_from` に名前（または ID）を並べることで取り込めます。

```text
cronjob_manage(action="create", name="daily-digest",
        schedule="every day 7am",
        context_from=["ai-news-fetch", "github-prs-fetch"],
        prompt="Write the daily digest using the outputs above.")
```

挙げたジョブの直近の完了した出力が、この実行のプロンプトの上に文脈として差し込まれます。上流の項目は、それぞれ有効なジョブ ID か名前でなければなりません（`cronjob action="list"` を参照）。注意: つなぎ込みが読むのは*直近の完了した*出力です。同じ tick で走っている上流のジョブを待つことはありません。

## ジョブの保存先 {#job-storage}

ジョブは `~/.hermes/cron/jobs.json` に保存されます。実行の出力は `~/.hermes/cron/output/{job_id}/{timestamp}.md` へ保存されます。

ジョブの定義は、ディスク上のただの JSON です。`hermes update`、ゲートウェイの再起動、マシンの再起動を越えて残ります。再起動のときに実行中だったジョブは、実行の台帳で `unknown` と記録されます。自動で再試行はされませんが、そのジョブの次の予定の tick は普通に発火します。詳しくは[実行の履歴](#execution-history)を参照してください。

:::tip
ジョブの管理は、`jobs.json` を直接いじるのではなく、`cronjob_manage` ツール、`hermes cron edit`、`/cron` を通じてエージェントに頼んでください。直接の編集は、[ファイル書き込みの安全装置](/hermes/docs/user-guide/security/#file-write-safety)がそのパスを止めたとき（`HERMES_WRITE_SAFE_ROOT` を設定している場合など）に黙って失敗することがあります。
:::

手で編集した結果 `jobs.json` の形が崩れても、スケジューラーは止まらず、次に読み込むときに修復します。`jobs` のリストのうち JSON オブジェクトでない項目は取り除かれ、`repeat.completed` が 0 以上の整数でなければ正しい回数に戻されます（読み取れないときは 0）。修復のたびに警告がログに残ります（記録されるのは値の型だけで、中身は残りません）。

ジョブは `model` と `provider` を `null` として保存することがあります。これらが省かれている場合、Hermes は実行のときにグローバルな設定から解決します。ジョブの記録に現れるのは、ジョブごとの上書きが設定されているときだけです。

ジョブごとの `base_url` の上書きには、明示的な `provider` が必要です。キーが保存されているプロバイダー（名前付きのカスタムプロバイダーや組み込みのプロバイダー）では、上書きはそのプロバイダーに設定したエンドポイントと同じオリジン、つまり同じスキーム・ホスト・ポートでなければなりません。スキーム・ポート・サブドメインが違うものは拒まれるので、保存したキーは設定した送り先にしか送られません。ただの `provider: custom` なら、どの保存済みキーとも結びつかない `base_url` を何でも受け付けます。URL のホスト名に合う保存済みキーがある場合（たとえば `api.deepseek.com` に対する `DEEPSEEK_API_KEY`）も同じ規則が当てはまり、`base_url` は、設定したエンドポイントか組み込みのプロバイダーのオリジンでなければなりません。

保存には原子的なファイル書き込みを使うので、書き込みが中断されても、途中まで書かれたジョブのファイルが残ることはありません。

## 自己完結したプロンプトは、いまも大事です {#self-contained-prompts-still-matter}

:::warning 重要
cron のジョブは、まったく新しいエージェントセッションで動きます。ひも付けたスキルが渡してくれないものは、すべてプロンプトに書いてください。
:::

**悪い例:** `"Check on that server issue"`

**良い例:** `"SSH into server 192.168.1.100 as user 'deploy', check if nginx is running with 'systemctl status nginx', and verify https://example.com returns HTTP 200."`

## セキュリティ {#security}

予約タスクのプロンプトは、作成のときと更新のときに、プロンプトインジェクションと認証情報の持ち出しのパターンについて検査されます。見えない Unicode の細工、SSH のバックドアを仕込もうとするもの、あからさまな秘密情報の持ち出しを含むプロンプトはブロックされます。

秘密の変数から組み立てた `Authorization` ヘッダーを送る `curl` は、`api.github.com` も含め、どのホスト宛てでもブロックされます。予約ジョブから GitHub API を呼ぶときは、プロンプトで `gh api ...` を使わせてください（`gh` CLI は自分で保存したログイン情報を使います。コンテナやエージェント用の `HOME` を使っている場合は、そのホームの下でログインしておきます）。あるいは、リクエストを `~/.hermes/scripts/` の下の[スクリプト](#no-agent-mode-script-only-jobs)に書き、自分で決めた名前（例: `MY_GITHUB_PAT`）で [`terminal.env_passthrough`](#giving-a-script-a-credential) を通してトークンを渡します。`GITHUB_TOKEN` と `GH_TOKEN` は Hermes が管理する認証情報なので、スクリプトへ渡されることはありません。`--skill` でひも付けたスキルの本文には、組み立て後のプロンプトに対するゆるめの検査が使われるので、同梱の GitHub スキルにある認証付きの `curl` の例はこれまでどおり読み込まれます。
