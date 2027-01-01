---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Telegram"
description: "Hermes Agent を Telegram のボットとして設定する"
upstream_path: user-guide/messaging/telegram.md
upstream_blob: 997add9dc5a6644d9b98e27620f306b0fee9e293
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/telegram
---

# Telegram の設定 {#telegram-setup}

Hermes Agent は、機能をひととおり備えた会話ボットとして Telegram に組み込めます。つないでしまえば、どの端末からでもエージェントと話せますし、送ったボイスメモは自動で文字起こしされ、定期実行の結果も受け取れて、グループチャットでも使えます。この連携は [python-telegram-bot](https://python-telegram-bot.org/) の上に作られていて、テキスト、音声、画像、ファイルの添付に対応しています。

## すぐに設定する（ダッシュボードとデスクトップアプリ） {#quick-setup-dashboard-and-desktop-app}

[ダッシュボード](/hermes/docs/user-guide/features/web-dashboard/) と [デスクトップアプリ](/hermes/docs/user-guide/desktop/) の **Messaging → Telegram** のページには、**Create with QR** のボタンがあります。そのコードを Telegram で読み取る（またはリンクを開く）と、Hermes がボットを作り、あなたの Telegram のユーザー ID を検出し、`TELEGRAM_BOT_TOKEN` と `TELEGRAM_ALLOWED_USERS` をエージェントの `.env` に書き込んで、ゲートウェイを再起動します。自分でボットを作りたい場合は、下の手作業の手順に従ってください。

## Team Gateway を使う Hermes Cloud {#hermes-cloud-with-team-gateway}

Team Gateway を有効にした Hermes Cloud のインスタンスでは、Telegram（それに Discord と Slack）からのメッセージは、共有の Hermes ボットを通ってエージェントに届きます。そこでは自分専用のボットは動きません。使っていないときにインスタンスがスリープできるよう、ゲートウェイが起動のたびに直接接続をオフにするためです。Telegram のカードには、**Create with QR** の代わりに **Via Team Gateway** と表示されます。

エージェントに誰がアクセスできるかを Nous Portal が管理している場合（Portal で作ったエージェント）は、Portal からアカウントを紐付けてください。カードには紐付け済みのアカウントが一覧表示され、**Link accounts in Nous Portal** ボタンを押すと Portal でそのエージェントが開きます。紐付け用のコードは、エージェントの **Message platforms** から取得します。

それ以外の場合は、カード自体からアカウントを紐付けます。

1. **Link Telegram** をクリックします。Hermes が `/link AB12CD` のような一回限りのメッセージと、QR コード、**Open Telegram** ボタンを表示します。
2. スマートフォンで QR コードを読み取って（またはボタンをクリックして）共有ボットを開き、使いたい Telegram アカウントからそのメッセージを送ります。
3. ボットがメッセージを受け取ると、カードにそのアカウントが表示されます。以降は、共有ボットにメッセージを送ればエージェントと話せます。

ボタンを使うには、ゲートウェイが動いている必要があります。Team Gateway との接続を保っているのがゲートウェイだからです。共有ボットではなく、それと並べて自分のボットを動かしたい場合は、インスタンスの環境で `GATEWAY_RELAY_ALLOW_DIRECT_PLATFORMS=true` を設定してください。この場合は Telegram との接続が開いたままになるため、インスタンスはスリープしなくなります。

## 手順 1: BotFather でボットを作る {#step-1-create-a-bot-via-botfather}

Telegram のボットにはどれも、Telegram 公式のボット管理ツールである [@BotFather](https://t.me/BotFather) が発行する API トークンが必要です。

1. Telegram を開いて **@BotFather** を検索するか、[t.me/BotFather](https://t.me/BotFather) を開きます
2. `/newbot` を送ります
3. **表示名**（例: "Hermes Agent"）を決めます — これは何でも構いません
4. **ユーザー名**を決めます — これは重複してはならず、`bot` で終わる必要があります（例: `my_hermes_bot`）
5. BotFather が **API トークン**を返します。こんな見た目です。

```
123456789:ABCdefGHIjklMNOpqrSTUvwxYZ
```

:::warning
ボットのトークンは人目に触れないようにしてください。これを持っている人はボットを操作できます。漏れたら、BotFather の `/revoke` ですぐ失効させてください。
:::

## 手順 2: ボットを整える（任意） {#step-2-customize-your-bot-optional}

次の BotFather のコマンドで使い勝手が良くなります。@BotFather に送って使ってください。

| コマンド | 用途 |
|---------|---------|
| `/setdescription` | 利用者が会話を始める前に表示される「このボットは何ができる?」の文章 |
| `/setabouttext` | ボットのプロフィールページに出る短い文章 |
| `/setuserpic` | ボットのアイコンをアップロードする |
| `/setcommands` | コマンドのメニューを定義する（チャットの `/` のボタン） |
| `/setprivacy` | ボットがグループのすべてのメッセージを見られるかを制御する（手順 3 を参照） |

:::tip
`/setcommands` の出発点としては、次のあたりが使いやすいです。

```
help - Show help information
new - Start a new conversation
sethome - Set this chat as the home channel
```
:::

### オンライン / オフラインの表示（任意） {#onlineoffline-status-indicator-optional}

Telegram のボットには、本当の意味でのオンライン / オフラインを示す点がありません。あの緑の点は
*利用者アカウント*の機能で、Bot API がボット向けに出しているものではありません。いちばん近いのは、
ボットの**短い説明**（プロフィールで名前の下に出る行）です。

`status_indicator` を有効にすると、Hermes はゲートウェイの接続時にその短い説明を **Online** に、
きれいに停止したときに **Offline** に書き換えます。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        status_indicator: true
        # Optional custom strings (defaults: "Online" / "Offline"):
        status_online: "🟢 Online"
        status_offline: "🔴 Offline"
```

補足:

- 短い説明はボットの**全体**に対するもので（すべての利用者に見えます）、チャットごとではありません。
  利用者はボットのプロフィールページで目にするのであって、開いているチャットの中の生のバッジとして
  見るわけではありません。
- 「Offline」が書かれるのは、ゲートウェイが**きれいに**停止したとき（`/stop`、`disconnect`）だけです。
  ひどい落ち方をすると最後の状態が残ります。プロフィールの文章による表示に付きものの限界です。
- ボットの全体のプロフィールを書き換えるので、既定では無効です。
- Hermes は、初めて **Online** を書き込む前に、ボット本来の短い説明（@BotFather で設定したもの）を保存し、
  その控えを再起動や異常終了のあとも持ち続けます。`status_indicator` を無効にすると、次の接続時に
  あなたの文章が元に戻ります。ただし、そのあと @BotFather で新しい説明を設定していた場合は、そちらが残ります。
  ゲートウェイが止まっている間に説明を書き換えると、Hermes が保存するのはその新しい文章です。
  接続時に Hermes があなたの文章を読み取って保存できなかった場合、その回の実行では状態を書き込みません。

### 冷えた状態からの起動で溜まっていた更新（任意） {#cold-boot-pending-queue-optional}

ゲートウェイが止まっている間（夜に切ったデスクトップ、再起動、更新など）に送られたメッセージは、
Telegram の Bot API の待ち行列で最大 24 時間待っています。既定では、アダプターは冷えた状態からの
起動時にその待ち行列を残し、起動したら溜まった分に順番に答えます。再起動の前に Hermes がすでに
処理した更新は、保存された更新の受領記録によって飛ばされるので、二重に答えることはありません。

代わりに、起動時にその溜まった分を捨てたい場合は `drop_pending_on_cold_boot: true` を設定します
（再起動を「まっさらから始める」意味で使う、常時動いているサーバーなど）。

```yaml
platforms:
  telegram:
    extra:
      drop_pending_on_cold_boot: true
```

補足:

- 既定は `false` です。溜まった分には答えます。設定に値を明示した場合は、どちらの値でも
  その指定が尊重されます。
- 見張りによる再接続（プロセスは生きたままの短いネットワークの不調）では、この設定に関係なく
  待ち行列は必ず保たれます。
- 競合からの回復（別のポーリングがボットの `getUpdates` のセッションを握っている場合）でも、
  待ち行列は保たれます。409 の競合の間に送られたメッセージは、ポーリングが再開すると届きます。
- 異常終了のあとは、保たれた待ち行列が、落ちたインスタンスが途中まで処理した更新を再び届けることが
  あります。ふつうは Telegram のオフセットがこれを防ぎますが、長い停止の間に送られた時間に敏感な
  コマンドは、起動時に実行されます。

### 更新の並行処理 {#concurrent-update-handling}

異なるチャットからの更新は並行して処理されます。そのため、1 回の遅いやり取り
（プロバイダーの長い再試行や、大きなダウンロード）が、ほかのすべてのチャットを止めることはなくなりました。
同じチャットからの更新は、これまでどおり届いた順に 1 つずつ実行されます。
チャットをまたいだ同時実行の枠は既定で 32 です。不正な値を入れると警告をログに出し、
既定値を使います。

```yaml
platforms:
  telegram:
    extra:
      max_concurrent_updates: 32   # 1 restores fully sequential processing
```

### アルバム（任意） {#albums-optional}

Telegram は、アルバム（まとめて送った複数の写真やファイル）を、項目ごとに 1 つの更新として届けます。
Hermes は、届いたすべての項目のダウンロードが終わるまで待ってから、アルバム全体を 1 つのメッセージとして
エージェントへ送ります。遅いダウンロードを待つのは最大 8 秒で、それを過ぎると手元にある分を送ります。
最後の項目のあとも、遅れて送られてくる項目のために短い待ち時間（既定は 1.5 秒、最大 10 秒）を置きます。
スマートフォンがアルバムの項目を間を空けてアップロードする場合は、この待ち時間を延ばしてください。

```yaml
platforms:
  telegram:
    extra:
      media_group_wait_seconds: 3.0
```

短いテキストのすぐあとに写真を送った場合（質問を書いてから、その質問に関するスクリーンショットを送るなど）も、
1 つのメッセージとしてエージェントに届きます。テキストが送り出される前に写真が届き始めた場合、
テキストは写真のダウンロードを最大 8 秒待ってから、写真と一緒にまとめられます。

### 同じ受信の更新が繰り返されたとき {#repeated-inbound-updates}

Hermes は、メッセージのまとめ、コマンド / メディアの処理、観測したグループ履歴の書き込み、
プラグインの観測役よりも前に、繰り返された Telegram の `update_id` を抑えます。
この検査の範囲は、受け取ったアダプターと数値のボット ID です。本文や `message_id` では
重複を判定しません。新しい更新の ID を持つ本物の編集は、これまでどおり処理されます。

これは範囲の限られた保護であって、ちょうど 1 回の保証ではありません。

- アダプターは、ボットごとに直近 4096 件の受け入れ済みを覚えています。処理中の更新は、
  振り分けと、その予定された PTB の処理が終わるまで確保されたままです。ブロックしないネイティブの
  プラグインや、登録されたエラーのコールバックも含みます。
- 処理を終えた更新の ID は、ボットごとに Hermes のホームの下にも保存され、24 時間保たれます。これは
  Telegram が未配信の更新を持っていられる最長の期間です。そのため、再接続、アダプターの作り直し、
  ゲートウェイの再起動があっても、処理済みの更新に再び答えることはありません。冷えた状態からの起動の
  あとに答える溜まった分も同じです。24 時間より古い受領記録や、読めない受領記録のファイルでは、
  その更新はもう守られません。
- 準備が失敗したり取り消されたりした場合、何も引き渡していなければ確保を解きます。更新がいったん
  まとめ / 保留の待ち行列、ゲートウェイの振り分け、観測役、ネイティブのプラグインに入ったあとは、
  あとでエラーが起きても再び開かれることはありません。ネイティブのプラグインは自分の途中までの
  影響を自分で持つので、その更新や登録されたエラーのコールバックに入ることは、安全側に倒して
  引き渡しとみなします。PTB 自身の例外の記録は引き渡しではありません。キャッシュされていない
  静止ステッカーの画像の解析も引き渡しです。待ちを取り消しても、すでに送った補助のモデルへの
  要求は取り消せないからです。引き渡しより前に捕まえられた準備のエラーは再試行できますが、
  意図的な拒否は終端です。
- 確保を解くのは、あとの配信を許すことであって、Telegram に配信を求めることではありません。
  受信の確認は、エージェントの完了とは独立です。この検査は、失敗した返信を再試行するものでも、
  下流の部品が独自に作業を重複させるのを防ぐものでもありません。

遅れて再生されたと思われる場合は、両方の発生について、ボット / エージェント、チャット / トピック、
`update_id`、更新の種類、`message_id`、実際に受け取った時刻を見比べてください。編集は
`message_id` を使い回せますし、メッセージの送信時刻は受信時刻ではありません。

### コマンドメニューの優先度と上限（任意） {#command-menu-priority-and-cap-optional}

Hermes は、Telegram のゲートウェイの起動時にコマンドのメニューを自動で登録します。メニューは中央のスラッシュコマンドの登録簿と、条件を満たすプラグイン / スキルのコマンドから作られ、そのあと Telegram が確実に受け取れるよう上限がかけられます。既定の上限は 60 件で、組み込みのコマンドすべてに加えてよく使うスキルのコマンドが見える程度です。

Telegram の `/` の選択肢に残しておきたいスキル、プラグイン、組み込みのコマンドがある場合は、`~/.hermes/config.yaml` で優先度を付けてください。

```yaml
platforms:
  telegram:
    extra:
      command_menu:
        max_commands: 60
        priority_mode: prepend  # prepend | append | replace
        priority:
          - my_plugin_command
          - excalidraw       # skill commands work here too
```

`priority_mode` は、あなたの一覧が Hermes の組み込みの優先の一覧とどう組み合わさるかを決めます。

- `prepend`: あなたのコマンドを先に、そのあと Hermes の既定
- `append`: Hermes の既定を先に、そのあとあなたのコマンド
- `replace`: 優先の並びにあなたの一覧だけを使う

優先度は、上限をかける前の**まとまった**候補の一覧（中核のコマンド、プラグインのコマンド、スキルのコマンド）に対して適用されます。そのため、中核のコマンドだけでメニューが埋まる場合でも、優先されたスキルのコマンドには必ず枠が確保されます。以前はスキルが常に先にアルファベット順で削られていたので、`priority` にかかわらず名前が後ろのスキルは決して現れませんでした。

Telegram は BotCommands を 100 件まで許しますが、大きなコマンドの内容は失敗することがあります。Hermes は確実さのために既定を 60 にし、設定された値を `1..100` に収めます。すべてのコマンドの一覧を見るには `/help <page>`（たとえば `/help 2`）を使ってください。

### インラインのコマンド選択: すべてのコマンドを検索する（上限なし） {#inline-command-picker-search-every-command-no-cap}

`/` のメニューには上限がありますが、Telegram の**インラインモード**にはありません。有効にすると、どのチャットでも `@yourbotname` に続けて検索語を入力するだけで、**すべて**の Hermes のコマンドと導入済みのスキルを対象にした、その場で絞り込める選択肢が出ます。結果は打鍵ごとに計算されてページ送りされるので、何かが削られることはありません。

```
@yourbotname plan            → tap the /plan result to send it
@yourbotname plan migrate auth to OIDC   → sends /plan migrate auth to OIDC
@yourbotname pdf             → finds skills matching "pdf" by name or description
```

最初の語が一覧を絞り込み、それより後ろはすべて、送られるコマンドの引数として運ばれます。結果をタップすると、そのコマンドはあなたからのふつうのメッセージとして送られるので、標準のコマンドの経路で処理されます（コマンドで始まるメッセージは、プライバシーモードが有効でもボットに届きます）。

**最初に一度だけの設定:** インラインモードは、どの Telegram のボットでも既定では無効です。[@BotFather](https://t.me/BotFather) で `/setinline` を使って有効にしてください（自分のボットを選び、案内の文章を何か設定します。たとえば `Search commands and skills...`）。それまで Telegram はインラインの問い合わせを届けないので、選択肢は動きません。

結果が出るのは、あなたのゲートウェイの許可一覧を通る利用者に対してだけです。許可されていない利用者には空の一覧が返るので、導入済みのスキルの一覧が見知らぬ人に見えることはありません（インラインの問い合わせは、ボットがいないチャットも含めどこからでも送れます）。

### フォーラムのトピック {#forum-topics}

トピックを有効にした Telegram のスーパーグループでは、コマンドのメニューは全体の `AllGroupChats` の範囲から**引き継がれません**。フォーラムのスーパーグループごとに、そのチャットに限ったコマンドの登録が必要です。これは Hermes が自動で行います。フォーラムのスーパーグループに初めてメッセージが届いた時点で、ゲートウェイが上限をかけた同じメニューを、そのチャットに限った範囲（`BotCommandScopeChat`）で登録します。登録はゲートウェイを起動するたびに、フォーラムのチャットごとに 1 回だけ行われ、利用者が意識する必要はありません。設定をしなくても、ふつうのグループと同じようにフォーラムのトピックでも `/` のメニューが出ます。

## 手順 3: プライバシーモード（グループでは重要） {#step-3-privacy-mode-critical-for-groups}

Telegram のボットには**プライバシーモード**があり、**既定で有効**です。グループでボットを使うときの混乱の原因として、これが最も多いものです。

**プライバシーモードが ON のとき**、ボットが見られるのは次だけです。
- `/` のコマンドで始まるメッセージ
- ボット自身のメッセージへの直接の返信
- 案内のメッセージ（メンバーの参加 / 退出、ピン留めなど）
- ボットが管理者になっているチャンネルのメッセージ

**プライバシーモードが OFF のとき**、ボットはグループのすべてのメッセージを受け取ります。

### プライバシーモードを無効にする方法 {#how-to-disable-privacy-mode}

1. **@BotFather** にメッセージを送ります
2. `/mybots` を送ります
3. 自分のボットを選びます
4. **Bot Settings → Group Privacy → Turn off** と進みます

:::warning
プライバシーの設定を変えたら、**ボットをいったんグループから外して入れ直す必要があります**。Telegram はボットがグループに参加した時点のプライバシーの状態をキャッシュしていて、外して入れ直すまで更新されません。
:::

:::tip
プライバシーモードを無効にする代わりの方法として、ボットを**グループの管理者**に昇格させる手もあります。管理者のボットはプライバシーの設定に関係なく常にすべてのメッセージを受け取るので、全体のプライバシーモードを切り替えずに済みます。
:::

### 自動で返さずにグループの会話を見る {#observe-group-chatter-without-auto-replying}

OpenClaw や Yuanbao のようなグループでの振る舞いにしたい場合は、ボットがふつうのグループのメッセージを**見られる**一方で、直接呼ばれたときだけ**応答する**ように Telegram を設定します。

```yaml
telegram:
  allowed_chats:
    - "-1001234567890"
  group_allowed_chats:
    - "-1001234567890"
  require_mention: true
  observe_unmentioned_group_messages: true
```

このモードを有効にすると、明示的に許可したチャット / トピックからの、メンションのないグループのメッセージが、観測した文脈として共有のチャット / トピックのセッションの記録に書き足されますが、エージェントは動きません。`allowed_chats` はボットが応答する場所を決め、`group_allowed_chats` は観測した文脈に使う共有のグループのセッションを認可するので、このモードでは同じチャット ID を使ってください。同じ許可済みのチャット / トピックで、あとから `@botname` のメンション、ボットへの返信、設定したメンションの型が来れば、その観測した文脈を使えます。きっかけになったメッセージには `[nickname|user_id]` の印が付き、やり取りごとの安全のためのプロンプトも付くので、モデルはそれまでの観測した行を、ボットに向けられた指示ではなく文脈として扱います。そのチャット / トピックで送られたスラッシュコマンド（`/new`、`/model`、`/undo`、スキルのコマンド）は同じ共有のセッションに働きますが、管理者専用のコマンドは、これまでどおり送り手について確かめられます。

観測した文脈として残るのはテキストだけです。きっかけなしに送られた写真、動画、ファイルはキャッシュに保存され、観測した行にはその保存先のパスが書かれます。次にボットが呼ばれたやり取りでも、そのファイルがメッセージにそのまま添付されることはありません。あとのメッセージでそれについて聞かれたら、エージェントがキャッシュされたファイルを自分で開きます（画像なら `vision_analyze`、動画なら、任意で有効にする `video` のツールセットが有効なときは `video_analyze`、そうでなければファイルのツールを使います）。そのため、画像のトークンを使うのは誰かが尋ねたときだけです。

同じ意味の環境変数:

```bash
TELEGRAM_ALLOWED_CHATS=-1001234567890
TELEGRAM_GROUP_ALLOWED_CHATS=-1001234567890
TELEGRAM_OBSERVE_UNMENTIONED_GROUP_MESSAGES=true
```

これには、Telegram がふつうのグループのメッセージをゲートウェイへ届ける必要があるので、上で説明したように BotFather のプライバシーモードを無効にするか、ボットをグループの管理者に昇格させてください。

## 手順 4: 自分のユーザー ID を調べる {#step-4-find-your-user-id}

Hermes Agent は、アクセスの制御に Telegram の数値のユーザー ID を使います。ユーザー ID はユーザー名では**ありません**。`123456789` のような数字です。

**方法 1（推奨）:** [@userinfobot](https://t.me/userinfobot) にメッセージを送ると、すぐにユーザー ID を返してくれます。

**方法 2:** [@get_id_bot](https://t.me/get_id_bot) にメッセージを送ります。こちらも確実です。

この数字は控えておいてください。次の手順で使います。

## 手順 5: Hermes を設定する {#step-5-configure-hermes}

### 方法 A: 対話形式の設定（推奨） {#option-a-interactive-setup-recommended}

```bash
hermes gateway setup
```

尋ねられたら **Telegram** を選びます。案内がボットのトークンと許可するユーザー ID を聞いてきて、設定を書き込んでくれます。

### 方法 B: 手作業での設定 {#option-b-manual-configuration}

`~/.hermes/.env` に次を追加します。

```bash
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrSTUvwxYZ
TELEGRAM_ALLOWED_USERS=123456789    # Comma-separated for multiple users
```

### ゲートウェイを起動する {#start-the-gateway}

```bash
hermes gateway
```

数秒でボットがオンラインになります。Telegram でメッセージを送って確かめてください。

## Docker のターミナルで作ったファイルを送る {#sending-generated-files-from-docker-backed-terminals}

ターミナルのバックエンドが `docker` の場合、Telegram への添付はコンテナの中からではなく
**ゲートウェイのプロセス**が送る、という点に注意してください。つまり最後の `MEDIA:/...` の
パスは、ゲートウェイが動いているホスト側で読める必要があります。

よくある落とし穴:

- エージェントが Docker の中で `/workspace/report.txt` にファイルを書く
- モデルが `MEDIA:/workspace/report.txt` を出す
- `/workspace/report.txt` はコンテナの中にしかなくホストにはないので、Telegram への送信が失敗する

おすすめの形:

```yaml
terminal:
  backend: docker
  docker_volumes:
    - "/home/user/.hermes/cache/documents:/output"
```

そのうえで:

- Docker の中では `/output/...` にファイルを書く
- `MEDIA:` には**ホストから見える**パスを出す。たとえば
  `MEDIA:/home/user/.hermes/cache/documents/report.txt`

すでに `docker_volumes:` の節がある場合は、同じ一覧に新しいマウントを足してください。
YAML の重複したキーは、前のものを黙って上書きします。

### 対応している `MEDIA:` のファイル拡張子 {#supported-media-file-extensions}

ゲートウェイは、エージェントの返信から `MEDIA:/path/to/file` の印を取り出し、そのファイルをそのプラットフォームの添付として送ります。すべてのゲートウェイのプラットフォームで対応している拡張子は次のとおりです。

| 種別 | 拡張子 |
|---|---|
| 画像 | `png`、`jpg`、`jpeg`、`gif`、`webp`、`bmp`、`tiff`、`svg` |
| 音声 | `mp3`、`wav`、`ogg`、`m4a`、`opus`、`flac`、`aac` |
| 動画 | `mp4`、`mov`、`webm`、`mkv`、`avi` |
| **文書** | `pdf`、`txt`、`md`、`csv`、`json`、`xml`、`html`、`yaml`、`yml`、`log` |
| **オフィス文書** | `docx`、`xlsx`、`pptx`、`odt`、`ods`、`odp` |
| **書庫** | `zip`、`rar`、`7z`、`tar`、`gz`、`bz2` |
| **電子書籍 / パッケージ** | `epub`、`apk`、`ipa` |

この一覧にあるものは、対応しているプラットフォーム（Telegram、Discord、Signal、Slack、WhatsApp、Feishu、Matrix など）ではそのままの添付として届きます。対応していないプラットフォームでは、リンクか文字での案内になります。**太字**の種別は、ここ数回のリリースで加わったものです。モデルに `here is the file: /path/to/report.docx` と言わせて済ませていたなら、そのまま添付されるよう `MEDIA:/path/to/report.docx` に切り替えてください。

## Webhook モード {#webhook-mode}

既定では、Hermes は**ロングポーリング**で Telegram につなぎます。ゲートウェイが Telegram のサーバーへ外向きの要求を出して、新しい更新を取りに行く方式です。手元での利用や、常時動くサーバーではこれでうまくいきます。

**クラウドへの配置**（Fly.io、Railway、Render など）では、**Webhook モード**のほうが費用の面で有利です。これらのプラットフォームは、内向きの HTTP の通信で止まっている機械を起こせますが、外向きの接続では起こせません。ポーリングは外向きなので、ポーリングするボットは決して眠れません。Webhook モードは向きを逆にします。Telegram があなたのボットの HTTPS の URL へ更新を押し込むので、待っている間は眠る配置ができます。

| | ポーリング（既定） | Webhook |
|---|---|---|
| 向き | ゲートウェイ → Telegram（外向き） | Telegram → ゲートウェイ（内向き） |
| 向いている先 | 手元、常時動くサーバー | 自動で起きるクラウドのプラットフォーム |
| 設定 | 追加の設定は不要 | `TELEGRAM_WEBHOOK_URL` を設定 |
| 待機中の費用 | 機械を動かし続ける必要がある | メッセージの合間は機械を眠らせられる |

### 設定 {#configuration}

`~/.hermes/.env` に次を追加します。

```bash
TELEGRAM_WEBHOOK_URL=https://my-app.fly.dev/telegram
TELEGRAM_WEBHOOK_SECRET="$(openssl rand -hex 32)"  # required
# TELEGRAM_WEBHOOK_PORT=8443        # optional, default 8443
# TELEGRAM_WEBHOOK_HOST=::          # optional, bind host (e.g. IPv6-only)
```

| 変数 | 必須か | 説明 |
|----------|----------|-------------|
| `TELEGRAM_WEBHOOK_URL` | はい | Telegram が更新を送る公開の HTTPS の URL。URL のパスは自動で取り出されます（上の例なら `/telegram`）。 |
| `TELEGRAM_WEBHOOK_SECRET` | **はい**（`TELEGRAM_WEBHOOK_URL` を設定した場合） | 確認のために Telegram がすべての webhook の要求で返してくる秘密のトークン。これがないとゲートウェイは起動を拒みます — [GHSA-3vpc-7q5r-276h](https://github.com/NousResearch/hermes-agent/security/advisories/GHSA-3vpc-7q5r-276h) を参照してください。`openssl rand -hex 32` で作れます。 |
| `TELEGRAM_WEBHOOK_PORT` | いいえ | webhook のサーバーが待ち受けるローカルのポート（既定: `8443`）。 |
| `TELEGRAM_WEBHOOK_HOST` | いいえ | webhook のサーバーが待ち受けるローカルのホスト。既定: 未設定 → すべてのインターフェースで IPv4 と IPv6 の両方を待ち受けます（IPv4+IPv6）。IPv6 しか使えない配置（Fly.io の 6PN など）や、待ち受けを特定のインターフェースに固定したいときに設定します。`config.yaml` の `platforms.telegram.extra.webhook_host` でも設定できます。 |

`TELEGRAM_WEBHOOK_URL` が設定されていると、ゲートウェイはポーリングの代わりに HTTP の webhook のサーバーを起動します。設定されていなければポーリングのモードになり、以前の版から振る舞いは変わりません。

### クラウドへの配置の例（Fly.io） {#cloud-deployment-example-flyio}

1. Fly.io のアプリの secrets に環境変数を足します。

```bash
fly secrets set TELEGRAM_WEBHOOK_URL=https://my-app.fly.dev/telegram
fly secrets set TELEGRAM_WEBHOOK_SECRET=$(openssl rand -hex 32)
```

2. `fly.toml` で webhook のポートを公開します。

```toml
[[services]]
  internal_port = 8443
  protocol = "tcp"

  [[services.ports]]
    handlers = ["tls", "http"]
    port = 443
```

3. 配置します。

```bash
fly deploy
```

ゲートウェイのログに `[telegram] Connected to Telegram (webhook mode)` と出るはずです。

## プロキシへの対応 {#proxy-support}

Telegram の API が塞がれている場合や、通信をプロキシ経由にしたい場合は、Telegram 専用のプロキシの URL を設定します。これは汎用の `HTTPS_PROXY` / `HTTP_PROXY` の環境変数より優先されます。

**方法 1: config.yaml（推奨）**

```yaml
telegram:
  proxy_url: "socks5://127.0.0.1:1080"
```

**方法 2: 環境変数**

```bash
TELEGRAM_PROXY=socks5://127.0.0.1:1080
```

対応している形式: `http://`、`https://`、`socks5://`。

プロキシは、主の Telegram への接続にも、予備の IP への接続にも適用されます。Telegram 専用のプロキシが設定されていない場合、ゲートウェイは `HTTPS_PROXY` / `HTTP_PROXY` / `ALL_PROXY`（または macOS のシステムのプロキシの自動検出）に落ちます。

予備の IP を見つける経路がホストで不調な場合は、`HERMES_TELEGRAM_DISABLE_FALLBACK_IPS=true` を設定して、素の `api.telegram.org` の経路で初回の接続を行わせてください。DNS-over-HTTPS による予備の探索には `HERMES_TELEGRAM_FALLBACK_DISCOVERY_TIMEOUT` で秒数の上限も付けられます。既定は `5` です。

## ホームチャンネル {#home-channel}

任意の Telegram のチャット（DM でもグループでも）で `/sethome` のコマンドを使うと、そこを**ホームチャンネル**に指定できます。定期実行のタスク（cron のジョブ）は、結果をこのチャンネルへ届けます。

`~/.hermes/.env` で手作業で設定することもできます。

```bash
TELEGRAM_HOME_CHANNEL=-1001234567890
TELEGRAM_HOME_CHANNEL_NAME="My Notes"
```

:::tip
グループのチャット ID は負の数です（例: `-1001234567890`）。あなた個人の DM のチャット ID は、ユーザー ID と同じです。
`@username` が使えるのは、公開のチャンネルかスーパーグループだけです。個人のハンドルを指定すると Telegram は「Chat not found」と返すので、DM をホームにするときは数値の ID を使ってください。
:::

### トピックモードでの cron の配信 {#cron-deliveries-in-topic-mode}

ボットの DM でトピックモードを有効にしている場合、ルートのチャットへ届く cron のメッセージは、システム専用の待合いに入ります。そこで返信してもセッションは開かず、「main chat is reserved for system commands」という案内が出ます。専用のフォーラムのトピック（たとえば `Cron`）を作って、次を設定してください。

```bash
TELEGRAM_CRON_THREAD_ID=<topic_thread_id>
```

`TELEGRAM_CRON_THREAD_ID` は、cron の配信についてだけ `TELEGRAM_HOME_CHANNEL_THREAD_ID` を上書きします。そのトピックでの返信は、そのトピックの既存のセッションを続けます。

## 共有された連絡先と位置情報 {#shared-contacts-and-locations}

ボットに共有した連絡先のカードや位置情報のピンは、短いテキストのまとまり（連絡先なら名前、電話番号、vCard、位置情報なら座標と場所の名前）としてエージェントに届くので、エージェントはそれをもとに動けます。

**ライブ位置情報**は、共有を始めたときに一度だけエージェントに届きます。そのあと共有が続いている間、Telegram は数秒から 1 分ごとに位置を更新します。更新がエージェントへの新しいメッセージになるのは、最後にエージェントへ伝えた位置から約 75 m 動いたとき、または同じ場所に 15 分とどまったときだけです。立ち止まっている間の GPS の揺れで、やり取りが始まることはありません。静止したピン（または場所）は、同じ地点を 2 回送った場合でも必ずエージェントに届きます。

## ステッカー {#stickers}

静止したステッカーは、短いテキストの注記としてエージェントに届きます。中身は、その絵文字、パックの名前、そして画像解析のモデル（`auxiliary.vision`。既定はメインのモデル）が書いた 1〜2 文の説明です。説明はステッカーごとに（Telegram の `file_unique_id` をもとに）、エージェントの Hermes のホームの下の `sticker_cache.json` にキャッシュされるので、同じステッカーをもう一度送っても画像解析の呼び出しはかかりません。画像解析の呼び出しが失敗した場合、注記は絵文字だけになります。アニメーションと動画のステッカーは解析されず、エージェントには絵文字だけの注記が届きます。

## ボイスメッセージ {#voice-messages}

### 受信した音声（音声認識） {#incoming-voice-speech-to-text}

Telegram で送ったボイスメッセージは、Hermes に設定された音声認識のプロバイダーが自動で文字起こしし、テキストとして会話に差し込まれます。

- `local` は Hermes が動いている機械の上で文字起こしします — API キーは要りません
- `groq` は Groq Whisper を使い、`GROQ_API_KEY` が必要です
- `openai` は OpenAI Whisper を使い、`VOICE_TOOLS_OPENAI_KEY` が必要です

#### 音声認識を飛ばして、音声ファイルをそのままエージェントへ渡す {#skipping-stt-pass-the-raw-audio-file-to-the-agent}

話者の分離、独自の文字起こしのツール、あるいは録音の保管のために、音声を**エージェント自身**に扱わせたい場合は、`~/.hermes/config.yaml` で `stt.enabled: false` を設定します。

```yaml
stt:
  enabled: false
```

音声認識を無効にすると、ゲートウェイは音声 / 音のファイルを Hermes の音声のキャッシュへ取り込みはしますが、**文字起こしはしません**。エージェントは、次のような印の付いたメッセージを受け取ります。

```
[The user sent a voice message: /home/<user>/.hermes/cache/audio/<hash>.ogg]
```

あなたのツールやスキルは、そのパスを直接読めます（手元の話者分離の処理へ渡す、より高性能な文字起こしのモデルにかける、長期の保管場所へ送る、など）。拡張子は Telegram が届けた元の形式を表します（ボイスメモなら `.ogg`、音声の添付なら `.mp3`/`.m4a` など）。

これは、下の [ローカルの Bot API サーバー](#large-files-20mb-via-local-bot-api-server) の節と自然に組み合わさります。そちらは Telegram の getFile の 20MB の上限を 2GB まで引き上げるので、処理したい録音が数分を超えるときに役立ちます。

### 送信する音声（読み上げ） {#outgoing-voice-text-to-speech}

エージェントが読み上げで音声を作ると、Telegram のネイティブな**ボイスの吹き出し**として届きます。丸くて、その場で再生できるあれです。

- **OpenAI と ElevenLabs** は Opus をそのまま作るので、追加の準備は要りません
- **Edge TTS**（既定の無料のプロバイダー）は MP3 を出すので、Opus への変換に **ffmpeg** が必要です。

```bash
# Ubuntu/Debian
sudo apt install ffmpeg

# macOS
brew install ffmpeg
```

ffmpeg がないと、Edge TTS の音声はふつうの音声ファイルとして送られます（再生はできますが、ボイスの吹き出しではなく四角い再生器になります）。

MP3 と M4A のファイルは、Telegram の音声トラックとして送られます。その説明文には、ボイスメモと同じ markdown の整形が適用されます。ffmpeg を導入していれば、ファイル自体に入っているアーティスト名と曲名のタグ、埋め込まれたカバー画像も、Telegram の音楽プレーヤーの演奏者、曲名、アルバムアートに反映されます。

読み上げのプロバイダーは、`config.yaml` の `tts.provider` のキーで設定します。

## ローカルの Bot API サーバーによる大きなファイル（20MB 超） {#large-files-20mb-via-local-bot-api-server}

Telegram の**公開**の Bot API は `getFile` のダウンロードを **20 MB** で頭打ちにするので、それより大きいボイスメモ、音声ファイル、動画、文書は、Hermes が「too large」と返して黙って弾かれます。文書に書かれている回避策は、**ローカル**の [telegram-bot-api](https://github.com/tdlib/telegram-bot-api) の常駐プロセスを動かすことです。Telegram が使っているのと同じサーバーのソフトウェアを、自分のネットワークで動かします。ローカルのサーバーはファイルの上限を **2 GB** に引き上げ、Hermes は独自の `base_url` が設定されているのを見ると、自分の内部の上限も自動で引き上げます。

これで、こんな使い方ができるようになります。

- 長いボイスメモ（45 分の会議、ポッドキャスト）をボットへ送る
- 画像処理のツールにかける大きな動画をアップロードする
- 話者分離、音と文字の対応付け、学習データ作りといった、あとから動かす処理のために音声の原本を保管する

### 手順 1: Telegram の API の資格情報を用意する {#step-1-obtain-telegram-api-credentials}

ローカルのサーバーは（公開の Bot API ではなく）Telegram の MTProto の層と直接やり取りするので、**MTProto の資格情報**が要ります。

1. [my.telegram.org/apps](https://my.telegram.org/apps) を開き、Telegram のアカウントでサインインします。
2. 新しいアプリケーションを作ります（名前と短い説明は何でも構いません）。
3. `api_id` と `api_hash` を控えます。どちらも必要です。

### 手順 2: telegram-bot-api のサーバーを動かす {#step-2-run-the-telegram-bot-api-server}

有志が保守している [`aiogram/telegram-bot-api`](https://hub.docker.com/r/aiogram/telegram-bot-api) の Docker のイメージがいちばん簡単です。最小限の `docker-compose.yaml` は次のとおりです（上限を引き上げるには `--local` モードを使います）。

```yaml
services:
  tg-bot-api:
    image: aiogram/telegram-bot-api:latest
    container_name: tg-bot-api
    restart: unless-stopped
    ports:
      - "127.0.0.1:8081:8081"   # bind to loopback only; see security note
    environment:
      TELEGRAM_API_ID: "12345"           # your api_id from Step 1
      TELEGRAM_API_HASH: "abcdef..."     # your api_hash from Step 1
      TELEGRAM_LOCAL: "1"                # enable --local mode (raises 20MB → 2GB)
    volumes:
      - ./tg-bot-api-data:/var/lib/telegram-bot-api
```

立ち上げます。

```bash
docker compose up -d tg-bot-api
docker logs --tail 20 tg-bot-api
```

:::warning セキュリティ
ローカルの Bot API のサーバーは、ボットのトークンを URL のパス（たとえば `/bot<TOKEN>/getMe`）で受け取り、**追加の認証はありません**。そのポートに届く人は誰でもボットを完全に操作できます。ボットが見られるすべてのメッセージを読めますし、ボットとしてメッセージも送れます。コンテナは `127.0.0.1` に結び付けるか、私的なネットワークで逆プロキシの後ろに置いてください。**ポート 8081 を公開のインターネットに出してはいけません。**
:::

### 手順 3: ボットを公開の API からログアウトさせる（一度だけ） {#step-3-log-the-bot-out-of-the-public-api-one-time}

1 つのボットが同時に動けるのは **1 つ**の Bot API のサーバーだけです。ボットがすでに `api.telegram.org` に対して動いていたなら（ほぼ確実にそうです）、ローカルのサーバーが受け付ける前に、そちらから明示的にログアウトさせる必要があります。

```bash
curl "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/logOut"
# expected response: {"ok":true,"result":true}
```

これは一度きりの移行の手順で、再起動のたびに繰り返す必要はありません。`logOut` のあとに届いたメッセージは、Telegram が新しいサーバー経由で配信します。

ローカルのサーバーが、ボットの代わりに Telegram と話せることを確かめます。

```bash
curl "http://127.0.0.1:8081/bot<YOUR_BOT_TOKEN>/getMe"
# expected response: {"ok":true,"result":{"id":...,"is_bot":true,...}}
```

### 手順 4: Hermes をローカルのサーバーへ向ける {#step-4-point-hermes-at-the-local-server}

`~/.hermes/config.yaml` の `platforms.telegram.extra` の下に URL を足します。

```yaml
platforms:
  telegram:
    extra:
      base_url: "http://127.0.0.1:8081/bot"
      base_file_url: "http://127.0.0.1:8081/file/bot"
      local_mode: true        # see Step 5 below — only set this if the bot's data
                              # directory is readable by the Hermes process
```

:::caution `telegram.extra` ではなく `platforms.telegram.extra` を使ってください
いまのところ、プラットフォームの設定に深くマージされるのは `platforms.<name>.extra` の形だけです。トップレベルの `telegram.extra` のブロックに直接置いたキーは、黙って捨てられます。
:::

`base_url` が設定されていると、Hermes は次のようにします。

- python-telegram-bot のクライアントをローカルのサーバー向けに作ります。素のサーバーの URL（`http://127.0.0.1:8081`）には、Bot API の `/bot` のパス（`base_file_url` には `/file/bot`）が付け足されます。独自のパスを持つ URL（`…/bot`、逆プロキシの `/telegram/`）は、書いたとおりに使われます
- 内部の文書 / 音声のサイズの上限を 20 MB から 2 GB へ自動で引き上げます
- 「too large」のエラーの文言に有効な上限を出すので（`Maximum: 2048 MB.`）、どちらのモードなのかがすぐ分かります
- ゲートウェイの外からの送信も同じサーバーを通します。`hermes send`、`send_message` ツール、そして単独の送信役に切り替わる cron の配信です

ゲートウェイを再起動して、確認のログの行を探します。

```bash
hermes gateway restart
grep -E "Using custom Telegram base_url|Using Telegram local_mode" ~/.hermes/logs/gateway.log | tail
```

### 手順 5: `local_mode` — ディスク上のファイルへのアクセス {#step-5-local_mode--file-access-on-disk}

ローカルのサーバーがファイルを渡す方法は**2 つ**あります。

1. **`--local` なし**（既定）: 公開の Bot API と同じく、`/file/bot<TOKEN>/<path>` で HTTP 経由で配られます。20MB の上限はそのままです。ネットワークの問題を解くためだけに有用です（`api.telegram.org` に届かないが自前で立てられる場合など）。サイズの引き上げが目的なら、これは違います。
2. **`--local` あり**（上の `TELEGRAM_LOCAL=1` で設定）: ファイルはサーバーのファイルシステムに書かれ、`getFile` の応答は HTTP の URL ではなく**絶対パス**を返します。20MB の上限は外れます。このとき Hermes は、HTTP 経由ではなく**ディスクから**中身を読む必要があります。

このディスクから読む経路を働かせるには、上の設定で `local_mode: true` を設定し、**かつ** Hermes のプロセスがサーバーの返すパスを読めるようにしてください。2 つの場合があります。

- **同じ機械** — telegram-bot-api と Hermes が同じホストで動いている場合。データのボリュームを Hermes が読めるディレクトリ（たとえば `/var/lib/telegram-bot-api`）へバインドマウントし、ファイルの所有者が合っていることを確かめます。コンテナは内部の `telegram-bot-api` という利用者へ権限を落とします（uid はイメージによって違います）。いちばん簡単なのは、compose のサービスに `user: "<UID>:<GID>"` を足して、Hermes がすでに動いている uid がファイルの所有者になるようにすることです。
- **別の機械** — ボットのサーバーが 1 台（NAS や別の VM など）、Hermes が別の 1 台で動いている場合。サーバーのデータのディレクトリを、サーバーが伝えてくるのと**同じ絶対パス**（ふつうは `/var/lib/telegram-bot-api`）で Hermes 側の機械と共有する必要があります。NFS がよく合いますし、ファイルシステムの段階で uid の食い違いを扱いたくないなら、`uid=` のマウントの読み替えを使う CIFS/SMB のほうが楽です。

`local_mode: true` を設定していても Hermes が返されたファイルのパスを `stat` できない場合（権限、あるいはマウントの間違い）、python-telegram-bot は黙ってローカルのサーバーへの HTTP の `getFile` に落ちます。`--local` モードでは、これは `404 Not Found` を返します。症状は `gateway.log` にこう出ます。

```
[Telegram] Failed to cache voice: Not Found
telegram.error.InvalidToken: Not Found
```

これが出た場合、上限の引き上げは効いていて、ファイルの共有のほうが効いていません。Hermes 側のホストから、ゲートウェイが動いている利用者として `ls -la /var/lib/telegram-bot-api/<TOKEN>/voice/` を確かめ、どれか 1 つのファイルが権限のエラーなしに `cat` できることを確認してください。

**別のパスにマウントした保存場所。** Hermes が別のコンテナや別のホストで動いていて、サーバーのデータのディレクトリが別の場所（たとえば compose ファイルの `./tg-bot-api-data`）にマウントされている場合は、その場所を Hermes に教えます。

```yaml
platforms:
  telegram:
    extra:
      local_mode: true
      local_bot_api_root: "/home/me/tg-bot-api-data"   # the host path of the server's /var/lib/telegram-bot-api
```

サーバーは自分の側のパス（`/var/lib/telegram-bot-api/<TOKEN>/videos/file_7.MOV`。前に `base_file_url` が付いていることもあります）を返します。Hermes はトークンのディレクトリより後ろの部分を取り出して、`<local_bot_api_root>/<TOKEN>/videos/file_7.MOV` を読みます。トークンのディレクトリそのものをマウントした場合は `<local_bot_api_root>/videos/file_7.MOV` を読みます。確かめるのはファイル 2 つだけでディレクトリを走査することはなく、`..` を含むパスをたどることもありません。どちらのファイルもなければ、これまでどおりふつうのダウンロードが行われます。

### 手順 6: 試す {#step-6-test-it}

20 MB より大きいボイスメモか音声ファイルをボットへ送ります。ゲートウェイのログを追いかけます。

```bash
tail -f ~/.hermes/logs/gateway.log | grep -iE "telegram|cache"
```

`[Telegram] Cached user voice at /home/<user>/.hermes/cache/audio/...` の行が出て、「too large」の拒否が**出ない**はずです。上の `stt.enabled: false` と組み合わせれば、元の音声ファイルのパスがエージェントの受信メッセージに載り、その先の処理へ渡せます。

## グループチャットでの利用 {#group-chat-usage}

Hermes Agent は Telegram のグループチャットでも動きますが、いくつか考えることがあります。

- **プライバシーモード**が、ボットの見られるメッセージを決めます（[手順 3](#step-3-privacy-mode-critical-for-groups) を参照）
- `TELEGRAM_ALLOWED_USERS` はグループでも効きます。認可された利用者だけがボットを動かせます
- `telegram.require_mention: true` にすると、ふつうのグループの会話には反応しなくなります
- `telegram.require_mention: true` のとき、グループのメッセージが受け付けられるのは次の場合です。
  - ボットのメッセージへの返信
  - `@botusername` のメンション
  - `/command@botusername`（ボット名を含む、Telegram のボットのメニューのコマンドの形）
  - `telegram.mention_patterns` に設定した正規表現の合図に一致するもの
- 複数の Hermes のボットがいるグループでは、`telegram.exclusive_bot_mentions` が振り分けを決まった形に保ちます。メッセージが 1 つ以上の Telegram のボットのユーザー名に宛てられている場合、メンションされたボットのエージェントだけが処理し、他の Hermes のボットは、返信や合図の言葉による予備の判定より前に無視します（そして `Skipping message ... addressed to other bot(s)` の行を 1 つ記録します）。メッセージが別のボット宛てとみなされるのは、そのボットの名前で始まる場合だけです（`@OtherBot do this`、`@BotA @BotB: compare`、`/status@OtherBot`）。`the shop has its own bot now (@ShopBot)` のように文の途中に出てくる名前は、そのボットについて話しているだけなので、このボットを黙らせません。このボット自身の名前がどこかにあれば、冒頭のコマンド（このボットへの呼びかけのあとに置かれたものも含む）が明示的に別のボットを対象にしていない限り、このボットが応答します。既定で有効です。
- BotFather でボットの `@username` を変えると自動で反映されます。ゲートウェイを再起動しなくても、Hermes はメンションの振り分けで新しい名前を追います。`bot` で終わらない収集品（Fragment）のユーザー名にも対応しています。
- 特定の Telegram のフォーラムのトピックで Hermes を黙らせたい場合は `telegram.ignored_threads` を使ってください。そのグループが本来なら自由に応答したり、メンションで応答したりする設定でも黙ります
- フォーラムのトピックの許可一覧には `telegram.allowed_topics` を使ってください。設定すると、Hermes はそれ以外のグループ / フォーラムのトピックからのメッセージを無視し、チャット / トピックごとに最初に捨てた 1 件を INFO で記録します（DM が絞り込まれることはありません）。Telegram の General のトピックと、`message_thread_id` を持たないグループのメッセージは、トピック ID `1` として扱われます。許可一覧の判定は `ignored_threads` より先に行われます。
- `telegram.free_response_chats` / `telegram.free_response_topics` を使うと、チャット全体、または 1 つのフォーラムのトピックに限って `require_mention` を外せます。
- `telegram.require_mention` を設定しないか false にした場合、Hermes はこれまでどおりの開かれたグループの振る舞いになり、見られるふつうのグループのメッセージに応答します

### グループでボットが黙っていられるようにする {#letting-the-bot-stay-silent-in-a-group}

グループのすべてのメッセージを読むボットは、自分が応じなくてよいメッセージに対して、`[SILENT]`（またはほかの[沈黙のトークン](/hermes/docs/user-guide/messaging/#intentional-silence-tokens)）だけを返せます。その沈黙がそのまま通るかどうかは、メッセージが誰に向けられているかで決まります。

| グループのメッセージ | 沈黙のトークンだけを返したとき |
|---|---|
| ボットをメンションしている、ボットに返信している、`mention_patterns` に一致する、または `/command` である | 短い案内に置き換えられます。ボットへの質問が消えてしまうことはありません |
| ほかのメンバーへの返信である、または冒頭でほかの人を @メンションしている | 黙ったままになります |
| それ以外のメッセージで、`?` を含まない | 黙ったままになります |
| それ以外のメッセージで、`?` を含む（ボットへの質問かもしれないため） | 案内に置き換えられます |

ボット自身の素性がまだ分からない間や、送り手が分からないメッセージ、またはチャットとして投稿されたメッセージ（つながっているチャンネルの投稿、匿名の管理者）への返信にも、案内が出ます。説明文のないボイスメモ、ビデオメモ、音声ファイルにも案内が出ます。話した言葉がメッセージの本文に入っていないからです。フォーラムのトピックの最初のメッセージは、ほかのメンバーへの返信とはみなされません。

### 1 つのグループに複数の Hermes のボットがいる場合 {#multiple-hermes-bots-in-one-group}

同じ Telegram のグループで複数の Hermes のエージェントを動かす場合は、エージェントごとに Telegram のボットのトークンを作り、エージェントごとにゲートウェイを 1 つ起動してください。同じボットのトークンを、動いている複数のゲートウェイで使い回さないでください。Telegram は同じトークンでの同時のポーリングを拒否します。

グループでのおすすめの設定:

```yaml
telegram:
  require_mention: true
  exclusive_bot_mentions: true
  mention_patterns: []
```

この設定なら、`@research_bot @ops_bot summarize this` のようなグループのメッセージは `research_bot` と `ops_bot` だけが処理します。グループにいる他の Hermes のボットは、そのメッセージが自分の以前のメッセージへの返信であっても、共通の合図の言葉に一致しても、黙ったままです。

互いの引用返信に答え合う 2 つの Hermes のボットは、`TELEGRAM_ALLOW_BOTS=all` のままだと永遠にループすることがあります。ボットへの返信は、必ず `require_mention` の関門を通ってしまうからです。`telegram.bots_require_mention: true`（環境変数は `TELEGRAM_BOTS_REQUIRE_MENTION`）を設定すると、その経路が閉じます。他のボットからのメッセージは、このボットを明示的に `@mentions` したときだけ応答を起こし、人からの返信はこれまでどおり効きます。これは `free_response_chats` / `free_response_topics` でも同じです。そこでは*人*はメンションなしで Hermes を動かせますが、他のボットはやはり明示的に `@mention` する必要があります。

ボット同士のループの見張りは、ボットが書いたメッセージを受け付けているすべてのチャット（`TELEGRAM_ALLOW_BOTS` が `mentions` か `all`）でも働きます。5 分以内に 1 つのチャットへボットのメッセージが 20 件入ると、そのチャットでのそれ以降のボットのメッセージは 10 分間破棄され、警告が 1 回記録されます。人のメッセージは数えられませんし、破棄もされません。設定は `config.yaml` にあります。

```yaml
gateway:
  bot_loop_guard:
    enabled: true        # false turns the guard off
    max_events: 20       # bot messages per chat per window
    window_seconds: 300
    cooldown_seconds: 600
```

正当な用途で流量の多いボットが、5 分で 1 つのチャットに 20 件を超えて投稿する場合も見張りに引っかかります。そのゲートウェイでは `max_events` を上げてください。

同じブロックは、その上限に達するよりずっと前に、ボット同士のやり取りを打ち切る役目も持っています。あなたのメッセージが、ひと続きのやり取りの始まりです。そのあとはボットのメッセージ 1 件ごとに 1 ホップと数え、`max_hops`（既定は 4）を超えると、それ以降のボットのメッセージではエージェントが動かなくなります。1 つのやり取りの中で同じ文章を繰り返すボットは、1 回と数えます。`bot_replies_expect_reply: false`（既定）のとき、Hermes は、Hermes 自身の返信に答えているボットには応答しません。また Hermes は、実行中に出す案内をボットへ送ることもありません。処理中や中断を受け付けたという知らせ、進捗や状態の行、「not processed」や再試行の案内、モデルの切り替え（フォールバック）の知らせがそれにあたります。ボットが受け取るのは、モデルの返信だけです。

```yaml
gateway:
  bot_loop_guard:
    max_hops: 4
    bot_replies_expect_reply: false
```

グループの会話の本文とメディアの説明文は、メッセージが他の参加者も名指ししているとき、すべてのメンションを残します（`@research_bot , @ops_bot are you both listening?` は `research_bot` にそのまま届きます）。このボットだけが呼ばれている場合は、これまでどおり自分の名前は取り除かれるので、`@hermes_bot 2` のような短い答えも効きます。グループでのやり取りには、チャンネルごとの文脈にボット自身の Telegram のユーザー名も載るので、残されたメンションのどれが自分宛てなのかをモデルが判断できます。スラッシュコマンドは、これまでどおり通常のコマンドの整理を通ります。

`exclusive_bot_mentions: false` にするのは、明示的なメンションが返信や合図の言葉による起動を上書きしてほしくない、以前からのグループの場合だけにしてください。

複数のエージェントを動かすには、エージェントごとに専用のボットトークンを用意し、既定のエージェントからゲートウェイを 1 つ起動します。このゲートウェイが、ホスト上のすべてのエージェントを受け持ちます。エージェントごとの起動や停止のコマンドは、そのエージェントだけに作用します。

```bash
# the host gateway (all agents)
hermes gateway start
hermes gateway status

# one named agent on the host
hermes -p research gateway stop      # take research offline; the others keep running
hermes -p research gateway start     # bring it back
hermes -p research gateway status
```

詳しくは[多数のゲートウェイを同時に動かす](/hermes/docs/user-guide/multi-profile-gateways/#stopping-one-profile-without-stopping-the-host)をご覧ください。

### 困ったときは: DM では動くのにグループでは動かない {#troubleshooting-works-in-dms-but-not-groups}

ボットが個別のチャットでは応答するのにグループでは黙っている場合は、次の関門を順に
確かめてください。

1. **Telegram の配信:** BotFather のプライバシーモードを無効にするか、ボットを管理者へ
   昇格させるか、ボットを直接メンションします。Telegram がボットへ届けないグループの
   メッセージに、Hermes が応答することはできません。
2. **プライバシーを変えたら入れ直す:** BotFather のプライバシーの設定を変えたら、ボットを
   グループから外して入れ直してください。Telegram は既存の参加について、古い配信の
   振る舞いを保つことがあります。
3. **Hermes の認可:** 送り手が
   `TELEGRAM_ALLOWED_USERS` か `TELEGRAM_GROUP_ALLOWED_USERS` に入っていることを確かめるか、
   `TELEGRAM_GROUP_ALLOWED_CHATS` でそのグループのチャットを許可してください。
4. **メンションの絞り込み:** `telegram.require_mention: true` を設定している場合、
   ふつうのグループの会話は、スラッシュコマンド、ボットへの返信、`@botusername` の
   メンション、設定した `mention_patterns` への一致のいずれかでない限り無視されます。
5. **複数ボットの振り分け:** グループに複数のボットがいる場合、Hermes のエージェントごとに
   固有のボットのトークンを使い、以前からの共通の起動の振る舞いを意図して残すのでない限り
   `exclusive_bot_mentions` は有効のままにしてください。

負のチャット ID は、Telegram のグループやスーパーグループではふつうのことです。チャット単位の
認可を使う場合、それらの ID は送り手の利用者の許可一覧ではなく
`TELEGRAM_GROUP_ALLOWED_CHATS` に入れてください。

### グループでの起動の設定の例 {#example-group-trigger-configuration}

`~/.hermes/config.yaml` に次を追加します。

```yaml
telegram:
  require_mention: true
  exclusive_bot_mentions: true
  mention_patterns:
    - "^\\s*chompy\\b"
  ignored_threads:
    - 31
    - "42"
```

この例では、ふつうの直接の起動に加えて、`@mention` を使わなくても `chompy` で始まるメッセージが通ります。
Telegram のトピック `31` と `42` のメッセージは、メンションと自由応答の判定より前に必ず無視されます。

### `mention_patterns` についての補足 {#notes-on-mention_patterns}

- パターンには Python の正規表現を使います
- 大文字と小文字は区別しません
- パターンは、テキストのメッセージとメディアの説明文の両方に対して照合されます
- 説明文のないボイスメモにはテキストがないので、ボットを起こせるのは返信か @mention だけです。
  `voice_mention_patterns: true` を設定すると、そうしたグループのボイスメモをまず文字起こしし、話された内容に
  これらのパターンを照合します。有効にするとグループで宛先のないボイスメモがすべて音声認識（speech-to-text）の
  プロバイダーへ送られるため、既定では無効です。その回の応答はこの文字起こしを使い回します（STT の呼び出しは 1 回）
- 不正な正規表現は、ボットを落とすのではなく、ゲートウェイのログに警告を残して無視されます
- メッセージの先頭でだけ一致させたい場合は `^` で固定してください

## 個別チャットのトピック（Bot API 9.4） {#private-chat-topics-bot-api-94}

Telegram の Bot API 9.4（2026 年 2 月）で **個別チャットのトピック**が入りました。ボットは、スーパーグループを用意しなくても、1 対 1 の DM のチャットにフォーラムのようなトピックのスレッドを直接作れます。これにより、Hermes との既存の DM の中に、切り分けられた作業場所をいくつも持てます。

### 使いどころ {#use-case}

長く続くプロジェクトをいくつも抱えているなら、トピックが文脈を分けてくれます。

- **トピック「Website」** — 本番の Web サービスの作業
- **トピック「Research」** — 文献の調査と論文の探索
- **トピック「General」** — 雑多な作業と短い質問

トピックはそれぞれ自分の会話のセッション、履歴、文脈を持ち、互いから完全に切り離されます。

BotFather の **Threaded Mode** が有効だと、Telegram はふつうの DM のメッセージ（スレッドの中での返信や、質問ごとに新しいスレッドを開くクライアントからのメッセージ）にもスレッドの id を付けます。既定では、そうしたスレッドもそれぞれ別のセッションになります。1 つの DM が、頼んでもいないのに並行するセッションへ次々と分かれてしまう場合は、`platforms.telegram.extra.dm_threads: shared` を設定してください。DM 全体が 1 つのセッション（履歴は 1 つで、やり取りは一度に 1 つずつ）になり、返信はこれまでどおり各メッセージが来たスレッドへ返ります。`extra.dm_topics` で宣言したトピックと、`/topic` の複数セッションの枠は、どちらの設定でも切り離されたままです。既定の `per_thread` では、スレッドごとに 1 つのセッションを保ちます。それ以外の値を入れると警告を記録し、`per_thread` として扱います。

```yaml
platforms:
  telegram:
    extra:
      dm_threads: shared   # per_thread (default) | shared
```

### 設定 {#configuration}

:::caution 前提
設定にトピックを足す前に、ボットの持ち主が **@BotFather** でそのボットの **Threaded Mode** を有効にする必要があります。

1. BotFather の **Mini App** を開きます（Telegram で `botfather` を検索し、検索結果で **Open** をタップします。従来の `/mybots` の文字メニューにはこの設定が出てきません）
2. **My bots → 対象のボット → Bot Settings → Threads Settings** と進みます
3. **Threaded Mode** を有効にします

DM のチャット自体に「Topics」の切り替えはありません。ボットの DM はグループではないので、古い手引きに書かれているグループのフォーラムの切り替えはここには当てはまりません。Threaded Mode がないと、Hermes は起動時に `The chat is not a forum` と記録し、トピックの作成を見送ります。同じ手順をもう少し詳しく述べた [前提](#prerequisites) も参照してください。
:::

`~/.hermes/config.yaml` の `platforms.telegram.extra.dm_topics` の下にトピックを足します。

```yaml
platforms:
  telegram:
    extra:
      dm_topics:
      - chat_id: 123456789        # Your Telegram user ID
        topics:
        - name: General
          icon_color: 7322096
        - name: Website
          icon_color: 9367192
        - name: Research
          icon_color: 16766590
          skill: arxiv              # Auto-load a skill in this topic
```

**項目:**

| 項目 | 必須か | 説明 |
|-------|----------|-------------|
| `name` | はい | トピックの表示名 |
| `icon_color` | いいえ | Telegram のアイコンの色のコード（整数） |
| `icon_custom_emoji_id` | いいえ | トピックのアイコンに使うカスタム絵文字の ID |
| `skill` | いいえ | このトピックでの新しいセッションに自動で読み込むスキル |
| `thread_id` | いいえ | トピックの作成後に自動で入ります — 手で設定しないでください |

### 仕組み {#how-it-works}

1. ゲートウェイの起動時に、Hermes はまだ `thread_id` を持たないトピックごとに `createForumTopic` を呼びます
2. `thread_id` は自動で `config.yaml` へ書き戻されます。再起動、再接続、ネットワークの障害のあとのアダプターの作り直しでは、トピックを作り直さずにそれを使い回します
3. 各トピックは、切り分けられたセッションのキー `agent:main:telegram:dm:{chat_id}:{thread_id}` に対応します
4. 各トピックのメッセージは、それぞれ自分の会話の履歴、記憶の書き出し、文脈の窓を持ちます
5. `thread_id` を持つすべてのトピック（`dm_topics` と `group_topics` の両方）は `channel_directory.json` に載るので、最近のセッションがなくても `send_message` で名前を指定して送れます。複数のチャットで使われているトピック名は `<chat_id> / <name>` として載ります。ディレクトリの別の項目（同じ名前の DM やグループ）と同じ名前のトピックは `<chat_id>:<thread_id> / <name>` として載り、その項目のほうは `<its id> / <name>` として載るので、名前だけではどちらにも解決されません

:::caution 既読の状態の制限
Telegram の個別の DM のトピックには、Bot API の既読の状態に関する制限があります。Hermes は、利用者が作ったトピックからメッセージを受け取り、そのトピックへ返信を返せますが、ふつうのボットのアカウントには、受け取った利用者のメッセージのうちトピック側の写しを既読にする確かな API がありません。そのため Telegram では、ルートの「All Messages」のチャットとトピックとで、未読 / 既読の表示が食い違うことがあります。これは Telegram では想定どおりの振る舞いで、Hermes の処理が失敗しているとは限りません。
:::

### ルートの DM の扱い {#root-dm-handling}

既定では、（どのトピックにも属さない）ルートの DM へ送られたメッセージはふつうに処理されます。
`ignore_root_dm: true` を設定すると、ルートの DM を待合いに変えられます。DM のトピックを設定して
いる利用者について、ふつうのメッセージは黙って無視され、システムのコマンド（`/start`、`/help`、
`/status` など）は変わらず効きます。

```yaml
platforms:
  telegram:
    extra:
      ignore_root_dm: true
      dm_topics:
        - chat_id: 123456789
          topics:
            - name: General
```

この判定は**チャットごと**です。影響を受けるのは、`dm_topics` に項目が 1 つ以上ある利用者の
ルートの DM だけです。トピックを設定していない利用者には影響しません。

### スキルの結びつけ {#skill-binding}

`skill` の項目を持つトピックでは、そのトピックで新しいセッションが始まったときにそのスキルが自動で読み込まれます。これは会話の冒頭で `/skill-name` と入力するのとまったく同じ働きです。スキルの内容が最初のメッセージへ差し込まれ、以降のメッセージは会話の履歴の中でそれを見ます。

たとえば `skill: arxiv` のトピックでは、（明示的な `/new` や `/reset` のあとで）セッションが作り直されるたびに arxiv のスキルがあらかじめ読み込まれます。

:::tip
設定の外で作られたトピック（Telegram の API を手で呼んだ場合など）は、`forum_topic_created` の案内のメッセージが届いたときに自動で見つかります。ゲートウェイが動いている間に設定へトピックを足すこともできます。次にキャッシュに無いものが出たときに拾われます。
:::

## DM の複数セッションのモード（`/topic`） {#multi-session-dm-mode-topic}

ChatGPT のような、DM での複数セッションです。1 つのボットで、並行する会話をいくつも持てます。上の、運用者が用意する `extra.dm_topics` と違い、こちらは**利用者が動かす**モードです。設定も、あらかじめ決めたトピック名も要りません。利用者が `/topic` で有効にし、Telegram の **+** のボタンを押して好きなだけトピックを作ります。それぞれが完全に独立した Hermes のセッションです。

### `/topic` のサブコマンド {#topic-subcommands}

| 形 | 場面 | 効果 |
|------|---------|--------|
| `/topic` | ルートの DM、まだ有効でない | BotFather の能力を確かめ、複数セッションのモードを有効にする |
| `/topic` | ルートの DM、すでに有効 | 状態を表示する: 復元できる、結びついていないセッション |
| `/topic` | トピックの中 | いまのトピックのセッションの結びつきを表示する |
| `/topic help` | どこでも | その場での使い方 |
| `/topic off` | ルートの DM | 複数セッションのモードを無効にし、このチャットのトピックの結びつきをすべて消す |
| `/topic <session-id>` | トピックの中 | 以前の Telegram のセッションをいまのトピックへ復元する |

`/topic` を実行できるのは、認可された利用者（`TELEGRAM_ALLOWED_USERS` やプラットフォームの認証の設定による許可一覧）だけです。認可されていない送り手には、有効化ではなく拒否が返ります。

### DM のトピックと DM の複数セッションのモードの違い {#dm-topics-vs-multi-session-dm-mode}

| | `extra.dm_topics`（設定で決める） | `/topic`（利用者が動かす） |
|---|---|---|
| 誰が有効にするか | 運用者が `config.yaml` で | 利用者が `/topic` を送って |
| トピックの一覧 | 設定で宣言した決まった組 | 利用者が自由に作ったり消したりする |
| トピック名 | 運用者が決める | 利用者が決める。Hermes のセッションの題名に合わせて自動で改名される |
| ルートの DM の振る舞い | ふつうのチャット（`ignore_root_dm: true` なら待合い） | システムの待合いになる（コマンド以外のメッセージは拒否される） |
| 主な使いどころ | 任意のスキルを結び付けた常設の作業場所 | その場限りの並行するセッション |
| 保存先 | 設定の `extra.dm_topics` | SQLite の `telegram_dm_topic_mode` と `telegram_dm_topic_bindings` の表 |

どちらの機能も同じボットで共存できます。利用者の DM で `/topic` を動かしつつ、`extra.dm_topics` が他のチャットについて運用者の宣言したトピックを引き続き管理します。

### 前提 {#prerequisites}

**@BotFather** で対象のボットを開き、**Bot Settings → Threads Settings** と進みます。

1. **Threaded Mode** を有効にします（`has_topics_enabled` が立ちます）
2. 利用者がトピックを作れる設定を無効に**しない**でください（`allows_users_to_create_topics` を有効のままにします）

利用者が初めて `/topic` を実行したとき、Hermes は `getMe` を呼んで両方の印を確かめます。どちらかが無効なら、Hermes は BotFather の Threads Settings の画面の画像を送り、何を切り替えればよいかを説明します。前提が満たされるまで、有効化は行われません。

### 有効にする流れ {#activation-flow}

ルートの DM から次を送ります。

```
/topic
```

Hermes は次のようにします。

1. `getMe().has_topics_enabled` と `allows_users_to_create_topics` を確かめる
2. どちらも true なら、この DM で複数セッションのトピックのモードを有効にする
3. 利用者が復元できる、以前の結びついていない Telegram のセッションの一覧を返す

有効にしたあと、**ルートの DM は待合い**になります。ふつうの指示は拒否され、**All Messages** を指す案内が出ます。システムのコマンド（`/status`、`/resume`、`/usage`、`/help` など）は、ルートでも変わらず効きます。

### 新しいトピックを作る（利用者側の流れ） {#creating-a-new-topic-end-user-flow}

1. Telegram でボットの DM を開きます
2. ボットの画面の上部にある **All Messages** をタップして、何かメッセージを送ります
3. Telegram がそのメッセージのために新しいトピックを作ります
4. Hermes がそのトピックの中で応答します。そのトピックは、これで独立したセッションです

トピックはそれぞれ自分の会話の履歴、モデルの状態、ツールの実行、セッション ID を持ちます。切り分けのキーは `agent:main:telegram:dm:{chat_id}:{thread_id}` で、設定で決める DM のトピックの切り分けと同じです。

### ルートの DM に送ったメッセージ {#messages-sent-in-the-root-dm}

Telegram のクライアントによっては、ルートの DM（General / **All Messages**）で打ったメッセージを `message_thread_id` なしで届けるものがあります。既定では、Hermes はそうしたメッセージを続きとして扱い、**いちばん最近使っていたトピック**で答えます（待合いからの復帰）。

ルートの DM に送るメッセージごとに新しいセッションにしたい場合は、`dm_topic_auto_transfer` を有効にします。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        dm_topic_auto_transfer: true   # default: false
```

有効にすると、ルートの DM にふつうのメッセージを送ったとき、Hermes は新しいトピックを作り（自動の題名付けで改名されるまでは「Hermes Chat」という名前です）、そこで新しいセッションを始めて、そのトピックの中に返事を書きます。ルートの DM で打ったスラッシュコマンドは待合いのコマンドのままで、トピックを作ることはありません。トピックを作れなかった場合（たとえば BotFather で Threaded Mode をオフにしていた場合）、Hermes は既定の動きに戻り、いちばん最近使っていたトピックで答えます。この設定が意味を持つのは `/topic` のモードが有効なあいだだけです。最上位の `telegram.extra.dm_topic_auto_transfer` のキー（デスクトップの Settings に出るもの）でも同じように使えます。

### 自動で改名されるトピック {#auto-renamed-topics}

Hermes が（最初のやり取りのあと、自動の題名付けの処理で）トピックのセッションの題名を作ると、Telegram のトピック自体もそれに合わせて改名されます。たとえば「New Topic」が「Database migration plan」になります。改名はできる範囲で行われ、失敗しても記録に残るだけで、セッションは壊れません。

これを止めて、自分で付けたトピック名をそのままにしたい場合は次を設定します。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        disable_topic_auto_rename: true
```

この項目が有効なとき、Hermes は内部のセッションの題名（`hermes sessions` や TUI などで使われます）は作りますが、Telegram のトピック名を書き換えることはありません。BotFather の Threaded Mode でトピックを自分の手で整理していて、最初の返信のたびに題名が上書きされるのが嫌なときに便利です。

### トピックの中での `/new` {#new-inside-a-topic}

いまのトピックのセッションだけを作り直します（新しいセッション ID、まっさらな履歴）。他のトピックには触れません。Hermes は、並行して作業したいなら（**All Messages** から）もう 1 つトピックを作るほうがふつうは望みに近い、という案内を添えて返します。

### 以前のセッションを復元する {#restoring-a-previous-session}

トピックの中で次を送ります。

```
/topic <session-id>
```

これは、まっさらから始める代わりに、いまのトピックを既存の Hermes のセッションへ結び付けます。トピックのモードを有効にする前に始めた会話を続けたいときに便利です。制限は次のとおりです。

- 対象のセッションは、同じ Telegram の利用者のものである必要があります
- 対象のセッションが、すでに別のトピックへ結び付いていないこと

Hermes はセッションの題名で確認し、文脈のために最後のアシスタントのメッセージを出し直します。

セッションの ID を調べるには、ルートの DM で（引数なしの）`/topic` を送ってください。Hermes が、その利用者の結びついていない Telegram のセッションを並べます。

### トピックの中での `/topic`（引数なし） {#topic-inside-a-topic-no-argument}

いまのトピックの結びつきを表示します。セッションの題名、セッション ID、そして `/new` と別のトピックを作ることの使い分けの案内です。

### 内部の作り {#under-the-hood}

- 有効化は `state.db` の `telegram_dm_topic_mode(profile_name, chat_id, user_id, enabled, ...)` に保存されます。主キーは `(profile_name, chat_id)` なので、1 つの `state.db` を共有する多重化 / エージェントごとに振り分けられるボットどうしが、同じ Telegram の利用者が複数のボットに DM を送っても互いを潰すことはありません（個別チャットの `chat_id` は利用者の id で、どのボットでも同じです）。
- トピックごとの結びつきは、主キー `(profile_name, chat_id, thread_id)` と `session_id` への `ON DELETE CASCADE` を持つ `telegram_dm_topic_bindings(profile_name, chat_id, thread_id, session_id, ...)` に保存されます。セッションを刈り取ると、そのトピックの結びつきも自動で消えます
- トピックのモードの SQLite の移行は**必要になってから**行われます。ゲートウェイの起動時ではなく、最初の `/topic` の呼び出しで走ります。このエージェントで誰かが `/topic` を実行するまで、`state.db` は変わりません。スキーマの v3 で `profile_name` が加わり、以前の行は `default` の名前空間へだけ移ります
- 受信した DM のメッセージはそれぞれ、**振り分けられた**エージェント（プロセス全体で有効なエージェントではなく `source.profile`）を使って `(profile_name, chat_id, thread_id)` の結びつきを引きます。あれば、`SessionStore.switch_session()` を通してそのメッセージを結び付いたセッションへ流すので、セッションのキーとセッション ID の対応がディスク上で一貫します
- トピックの中での `/new` は、結びつきの行を新しいセッション ID へ向け直すので、次のメッセージは新しいセッションのままです
- `extra.dm_topics` で宣言したトピックは**決して自動で改名されません**。複数セッションのモードが有効でも、運用者が決めた名前が保たれます
- `extra.disable_topic_auto_rename: true` を設定すると、そのチャットの**すべて**のトピック（Threaded Mode でその場で作られたトピックも含む）で自動の改名が止まります
- フォーラムを有効にした DM の General（上部にピン留めされた）トピックは、Telegram がそのメッセージを `message_thread_id=1` で届けても thread_id なしで届けても、ルートの待合いとして扱われます
- ルートの待合いに届いたメッセージは、その利用者がいちばん最近結び付いたトピックへ回されます。`extra.dm_topic_auto_transfer: true` の場合は、代わりに `createForumTopic` で新しいトピックを開きます（その呼び出しに失敗したら、いちばん最近のトピックに戻ります）
- ルートの待合いの案内は、**（エージェント, チャット）**ごとに 30 秒に 1 通までに絞られます。トピックのモードが有効なのを忘れてルートに 10 個の指示を書いた利用者に 10 通が返ることはありませんし、1 つのチャット id を共有する 2 つの多重化されたエージェントが互いの案内を抑え合うこともありません
- BotFather の設定の画像は、**（エージェント, チャット）**ごとに 5 分に 1 回までです。Threads Settings が無効なまま `/topic` を繰り返しても、同じ画像が再送されることはありません
- トピックの中で始めた `/bg <prompt>` は、結果を同じトピックへ返します。裏で動くセッションが、持ち主のトピックの自動の改名を起こすことはありません
- `/topic` 自体も、ボットの利用者の認可の判定を通ります。認可されていない DM には、有効化ではなく拒否が返ります
- Telegram が `message thread not found` でトピックを拒んだ場合（トピックが消された、または Telegram のクライアントでトピックがオフにされた場合）、Hermes は同じトピックへ一度だけ再試行し、それでも駄目なら返信先の指定を外してルートのチャットへ返信を届け、そのトピックの結びつきを消します。返信先のメッセージが消されていた返信は、トピックはそのままで、返信先の指定だけを失います。Hermes が名前からいま作ったばかりのトピックへの送信は、ルートに落とさず失敗として扱うので、返信がルートに届くのではなくトピックが作り直されます。チャットの最後の結びつきを消すとトピックのモードがオフになり、ルートの DM はまたふつうのチャットとして使えます

### 複数セッションのモードを無効にする {#disabling-multi-session-mode}

ルートの DM で `/topic off` を送ります。Hermes は**このエージェントの**名前空間の行を無効にし、そのチャットについてそのエージェントの `(thread_id → session_id)` の結びつきを消すので、ルートの DM はふつうの Hermes のチャットへ戻ります。Telegram にある既存のトピックが消えることはありません。独立したセッションとして扱われなくなるだけです。あとで `/topic` をもう一度実行すれば、また有効にできます。

手作業で片付ける必要がある場合（多数のチャットをまとめて初期化するなど）は、`profile_name` で行を絞り込んでください（エージェントが 1 つだけの導入では `default` を使います）。

```bash
sqlite3 ~/.hermes/state.db \
  "UPDATE telegram_dm_topic_mode SET enabled = 0
     WHERE profile_name = 'default' AND chat_id = '<your_chat_id>';
   DELETE FROM telegram_dm_topic_bindings
     WHERE profile_name = 'default' AND chat_id = '<your_chat_id>';"
```

### Hermes を古い版へ戻す場合 {#downgrading-hermes}

`/topic` より前の版の Hermes へ戻すと、この機能は単に働かなくなります。`telegram_dm_topic_mode` と `telegram_dm_topic_bindings` の表は `state.db` に残りますが、古いコードは無視します。DM は、もともとのスレッドごとの切り分け（`build_session_key` により `message_thread_id` ごとにセッションが分かれる形）に戻るので、既存の Telegram のトピックは並行するセッションとしてそのまま使えます。ルートの DM はもう待合いではなく、そこへのメッセージは以前のようにエージェントへ届きます。もう一度新しい版にすれば、複数セッションのモードは中断したところからそのまま働きます。

## グループのフォーラムのトピックへのスキルの結びつけ {#group-forum-topic-skill-binding}

**Topics モード**（「フォーラムのトピック」とも呼ばれます）を有効にしたスーパーグループでは、すでにトピックごとにセッションが切り分けられています。`thread_id` ごとに別々の会話になります。とはいえ、DM のトピックでのスキルの結びつけと同じように、特定のグループのトピックにメッセージが来たら**スキルを自動で読み込みたい**こともあるでしょう。

### 使いどころ {#use-case}

作業の流れごとにフォーラムのトピックを分けている、チームのスーパーグループを考えます。

- **Engineering** のトピック → `software-development` のスキルを自動で読み込む
- **Research** のトピック → `arxiv` のスキルを自動で読み込む
- **General** のトピック → スキルなし、汎用の助手

### 設定 {#configuration}

`~/.hermes/config.yaml` の `platforms.telegram.extra.group_topics` の下にトピックの結びつきを足します。

```yaml
platforms:
  telegram:
    extra:
      group_topics:
      - chat_id: -1001234567890       # Supergroup ID
        topics:
        - name: Engineering
          thread_id: 5
          skill: software-development
        - name: Research
          thread_id: 12
          skill: arxiv
        - name: General
          thread_id: 1
          # No skill — general purpose
```

**項目:**

| 項目 | 必須か | 説明 |
|-------|----------|-------------|
| `chat_id` | はい | スーパーグループの数値の ID（`-100` で始まる負の数） |
| `name` | いいえ | そのトピックの人が読むための名前（情報として持つだけです） |
| `thread_id` | はい | Telegram のフォーラムのトピックの ID — `t.me/c/<group_id>/<thread_id>` のリンクで見えます |
| `skill` | いいえ | このトピックでの新しいセッションに自動で読み込むスキル |

### 仕組み {#how-it-works}

1. 対応付けられたグループのトピックにメッセージが来ると、Hermes は `group_topics` の設定でその `chat_id` と `thread_id` を引きます
2. 一致した項目に `skill` があれば、そのスキルがそのセッションに自動で読み込まれます。DM のトピックでのスキルの結びつけと同じです
3. `skill` のキーがないトピックは、セッションの切り分けだけが効きます（従来どおりで、変わりません）
4. 対応付けのない `thread_id` や `chat_id` は、黙って素通りします。エラーも出ませんし、スキルも読み込まれません

### DM のトピックとの違い {#differences-from-dm-topics}

| | DM のトピック | グループのトピック |
|---|---|---|
| 設定のキー | `extra.dm_topics` | `extra.group_topics` |
| トピックの作成 | `thread_id` がなければ Hermes が API で作る | 管理者が Telegram の画面で作る |
| `thread_id` | 作成後に自動で入る | 手で設定する必要がある |
| `icon_color` / `icon_custom_emoji_id` | 対応 | 当てはまらない（見た目は管理者が決める） |
| スキルの結びつけ | ✓ | ✓ |
| セッションの切り分け | ✓ | ✓（フォーラムのトピックでは元から備わっている） |

:::tip
トピックの `thread_id` を調べるには、Telegram の Web 版かデスクトップ版でそのトピックを開いて URL を見てください。`https://t.me/c/1234567890/5` の最後の数字（`5`）が `thread_id` です。スーパーグループの `chat_id` は、グループの ID に `-100` を付けたものです（たとえばグループ `1234567890` は `-1001234567890` になります）。
:::

## 最近の Bot API の機能 {#recent-bot-api-features}

- **Bot API 9.4（2026 年 2 月）:** 個別チャットのトピック — ボットは `createForumTopic` で 1 対 1 の DM にフォーラムのトピックを作れます。Hermes はこれを 2 つの別の機能に使っています。運用者が用意する [個別チャットのトピック](#private-chat-topics-bot-api-94)（設定で決める、決まったトピックの一覧）と、利用者が動かす [DM の複数セッションのモード](#multi-session-dm-mode-topic)（`/topic` で有効にする、利用者が好きなだけ作れるトピック）です。
- **プライバシーポリシー:** Telegram は、ボットにプライバシーポリシーを持つことを求めるようになりました。BotFather の `/setprivacy_policy` で設定してください。設定しないと Telegram が仮のものを自動で作ることがあります。誰でも使えるボットでは特に大切です。
- **Bot API 9.5（2026 年 3 月）: `sendMessageDraft` によるネイティブな逐次表示。** Hermes は、既定の `auto` の伝送路のもとで、個別チャットに Telegram のネイティブな下書きによる逐次表示の API を使います（グループとグループのフォーラムのトピックでは常に `editMessageText` の経路を使います。個別チャットのトピックでも下書きを試し、Telegram に拒まれたら編集の経路へ落ちます）。お使いの Telegram のクライアントで、下書きの表示がいったん畳まれて描き直されるのが目に見えてしまう場合は、`transport: edit` を設定してください（下記を参照）。

### 逐次表示の伝送路（`gateway.streaming.transport`） {#streaming-transport-gatewaystreamingtransport}

逐次表示が有効なとき（`gateway.streaming.enabled: true`）、Hermes は 4 つの伝送路から 1 つを選びます。

| 値 | 振る舞い |
|---|---|
| `auto`（既定） | 対応しているチャット（いまのところ Telegram の DM）ではネイティブな下書きによる逐次表示、それ以外では従来の編集による経路。下書きのやり取りが失敗しても、きれいに従来の経路へ落ちます。 |
| `draft` | ネイティブな下書きを強制します。チャットが下書きに対応していない場合（グループやグループのフォーラムのトピックなど）、降格を記録して編集の経路へ落ちます。 |
| `edit` | どのチャットの種類でも、従来の `editMessageText` を少しずつ呼ぶ経路。 |
| `off` | 逐次表示を完全に無効にします（最後の返信だけで、途中の更新はありません）。 |

`~/.hermes/config.yaml` では次のようにします。

```yaml
gateway:
  streaming:
    enabled: true
    transport: auto    # auto | draft | edit | off
```

**`auto`（既定）や `draft` での DM の見え方** — Telegram が、トークンごとに更新される動く下書きの表示を出します。返信が終わると、ふつうのメッセージとして届き、下書きの表示はクライアント側で自然に消えます。下書きにはメッセージの id がないので、チャットの履歴に残るのは最後の答えです。

**`edit` での DM の見え方** — ゲートウェイはふつうの下書き表示のメッセージを送り、`editMessageText` で少しずつ更新します。伸びていく途中で下書きの表示が畳まれたりちらついたりするクライアントなら、こちらを選んでください。

**グループ、スーパーグループ、グループのフォーラムのトピックでは?** Telegram は `sendMessageDraft` を個別チャット（DM）に限っています。ゲートウェイはそれらでは黙って編集の経路へ落とすので、使い勝手はこれまでと同じです。個別チャットの中のトピックは DM として扱われます。下書きを試し、Telegram に拒まれたら編集の経路へ落ちます。

**表示はどのくらいの頻度で更新される?** 多くても `streaming.edit_interval` ごとに 1 回です。その間に届いた差分はまとめられるので、ほとんど同じ内容の更新が立て続けに送られるのではなく、次の更新に最新のテキストが載ります。Telegram は下書きの更新と入力中の表示をチャットごとにまとめて数えていて（5 秒あたり 20 回、30 秒あたり 40 回。[Telegram の逐次表示についての説明](https://core.telegram.org/api/bots/ai)を参照）、Hermes は両方をその枠の中に収めます。そのため、`edit_interval` を小さくしても、Telegram が許す以上の更新が送られることはありません。

**下書きのやり取りが失敗したら?** Telegram の `RetryAfter`（流量の制御）を受けた場合は、待ち時間が終わるまで表示の更新を止め、そのあと最新のテキストで再開します。その応答はネイティブな下書きのままです。それ以外の失敗（一時的なネットワークのエラー、サーバー側の拒否、古い python-telegram-bot の導入）では、その応答の残りは編集の経路へ切り替わります。次の応答では、また新しく試されます。完全な答えは、どの場合もふつうの最後の送信で必ず届きます。

**表示のテキストをその場で伸ばす（`plain_drafts`）。** 既定では、下書きの表示は最後の返信と同じ MarkdownV2 の整形で描かれます。そのため、コードブロックや太字の範囲が閉じたときに、すでに画面に出ているテキストが描き直されることがあります。`telegram.extra.plain_drafts: true`（入れ子の形では `gateway.platforms.telegram.extra.plain_drafts`）を設定すると、代わりに表示を素のテキストのまま流します。このとき各更新は前の更新に文字を足すだけになるので、Telegram は新しいテキストだけを動かして見せます。どちらの場合も最後の返信はふつうの整形を保ちます。また、表示については `plain_drafts` が `rich_drafts` より優先されます。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        plain_drafts: true   # default false
```

## 表示: 表現の豊かなメッセージ、表、リンクのプレビュー {#rendering-rich-messages-tables-and-link-previews}

**表現の豊かなメッセージ（Bot API 10.1）。** 従来の MarkdownV2 の経路では崩れてしまう要素 — 表、チェックリスト、折りたためる `<details>`、ブロックの数式 — を含む最後の返信は、エージェントの**素の markdown** を使って Telegram のネイティブな [`sendRichMessage`](https://core.telegram.org/bots/api#sendrichmessage) で送られるので、クライアント側で平らにされることなくそのまま表示されます。DM では、既定の `rich_drafts: false` が逐次表示を素のままに保ち — Telegram の消える下書きの伝送路を従来の表示で使うので、表など豊かな表示でしか扱えない要素は下書きでは素の markdown のままです — そのうえで、できあがった応答を `sendRichMessage` で残します。`rich_drafts: true` にすると、実況の表示にも `sendRichMessageDraft` が使われます。編集による逐次表示では、`editMessageText` の `rich_message` の引数で、既存の表示をその場で仕上げられます。ふつうの返信（素の文章、太字 / 斜体、単純な箇条書き）は、クライアントをまたいで字の太さと間隔をそろえるために MarkdownV2 の経路のままです。

豊かな経路の対象になるメッセージが 32,768 文字という表現の豊かなテキストの上限より長い場合は、ブロックの境目で分けて、複数の豊かなメッセージとして送られます（`<details>` の節、表、コードブロックは、それ自体が上限を超えない限り途中で切られません。超える場合は、表なら次の分割で見出しを繰り返し、コードブロックなら次の分割で開き直します）。Telegram からの拒否（古い `python-telegram-bot` で窓口が未対応、解析のエラー、大きすぎるブロックや列）があれば、**黙って** MarkdownV2 の経路へ落ちるので、メッセージが失われることはありません。一時的なエラーやネットワークのエラーでは、黙って送り直すことは*しません*（最後のメッセージが二重になりません）。

**長い返信はファイルで届きます。** Telegram のメッセージが 8 通より多く必要になる返信（文章でおよそ 32,000 文字）は、Telegram の流量の制限に引っかかりかねないメッセージの連投ではなく、全文を収めた 1 つの `reply-<id>.md` の文書として、短い説明文を添えて送られます。長い返信を逐次表示している間は、上限に達した時点で Hermes は新しいメッセージを開くのをやめ、できあがった返信をファイルとしてアップロードし、それまでにその返信のために投稿していた途中のメッセージを削除します。アップロードに失敗した場合は何も削除されず、返信の残りはふつうのメッセージとして届くので、テキストが失われることはありません。Telegram がボットに削除を許さないメッセージ（48 時間より前のもの、または権限がない場合）は、そのまま残ります。`hermes send` と `send_message` ツールも、長すぎるメッセージに対して同じように動きます。Telegram の文書の上限である 50 MB を超える返信は、番号を振った複数のファイルに分けて送られます。

**MarkdownV2 での代替。** あるメッセージで豊かな経路が使えないとき、Hermes は markdown を MarkdownV2 に変換します。MarkdownV2 には表の書き方がないので、縦棒の表は形を整え直されます。

- **小さな表**は**行ごとのまとまりの箇条書き**へ平らにされます。各行が、列の見出しの下の読みやすい箇条書きになります。2〜4 列で、各セルが短いときに向いています。
- **大きい、あるいは横に広い表**は、列をそろえた**コードブロック**になるので、何も潰れません。

文章の中の LaTeX の記号マクロ（`\rightarrow`、`\leq`、`\alpha` など）は、その名前が表す記号（→、≤、α）として表示されます。また、MarkdownV2 では数式を組版できないので、行内の `$x \leq y$` は素のテキストになった時点でドル記号が外れます。コードの範囲、コードブロック、ファイルのパス、知らないマクロでは、バックスラッシュはそのまま残ります。豊かな経路でも同じ置き換えが行われますが、対象は数式の範囲の外だけです。数式の範囲は Telegram 自身が組版します。

表現の豊かなメッセージは**使いたい人が選ぶ**ものです。既定は従来の MarkdownV2 の経路のままです。いまの Telegram のクライアントでは、Bot API の豊かなメッセージを素のテキストとしてコピーしにくいことがあり、コマンドの断片や携帯への受け渡しでは特に困るからです。表 / チェックリスト / details / 数式をそのまま表示させたい場合は、次のようにします。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        rich_messages: true
        rich_drafts: false
        allow_cjk_rich_messages: false
```

この設定は、クライアントでの表示とコピーのしやすさのためのものです。Telegram が豊かな API の呼び出しを拒んだときは、Hermes がすでに自動で従来の経路へ落ちます。`rich_drafts` は、DM の逐次表示を豊かに*表示*するか（`sendRichMessageDraft`）を決めるもので、既定では無効です。Telegram のデスクトップ版 / macOS 版では、チャットが描き直されるまで豊かな下書きが重なって見えることがあるためです。無効なら、逐次表示は素のまま流れ、最後のものはネイティブな豊かなメッセージとして届きます。

同じ設定は、ゲートウェイのプロセスの外からの送信にも当てはまります。`hermes send`、`send_message` ツール、そして単独の送信役に切り替わる cron の配信は、同じ規則のもとで豊かな経路を通ります。長いメッセージにつく `(1/2)` の分割の印もエスケープし、HTML として扱うのは Telegram 自身の HTML のタグ（`<b>`、`<a>`、`<code>` など）だけです。そのため、`<details>` のブロックや山括弧で囲んだ仮置きの文字は、Markdown の整形を保ちます。Bot API がそれでも HTML として拒んだメッセージは、素のテキストに落とす前に MarkdownV2 で再試行されます。まとめて送った 2 枚以上の写真は、ネイティブなアルバム（`sendMediaGroup`、1 つのアルバムに 10 枚まで）として届きます。

CJK の文字（中国語、日本語、韓国語、それに稀な漢字の拡張）は、既定では従来の MarkdownV2 の経路のままです。影響を受ける Telegram のデスクトップ版 / macOS 版のクライアントで、Bot API の豊かなメッセージが CJK の字形を重ねて表示してしまうことがあったためです。影響のないクライアントを使っていて、CJK の内容でもネイティブな豊かな表 / チェックリスト / details / 数式のほうがよければ、`rich_messages: true` と併せて `allow_cjk_rich_messages: true` を設定して、そのクライアント側の危険を引き受けてください。

**リンクのプレビュー。** Telegram は、ボットのメッセージにある URL のプレビューを自動で作ります。それを抑えたい場合は（長い `/tools` の出力、10 個のリンクに触れるエージェントの返信など）次のようにします。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        disable_link_previews: true
```

有効にすると、Hermes はすべての送信メッセージに Telegram の `LinkPreviewOptions(is_disabled=True)` を付けます。逐次表示の途中の編集や、逐次表示した返信の最後の編集も対象です（承認のカードのように、ボタンでの問い合わせを片付ける編集には、まだ付きません）。古い `python-telegram-bot` では従来の `disable_web_page_preview` の引数へ落ちます。

**分割した返信の引用。** 既定の `reply_to_mode: first` では、返信の最初の分割が、答えている相手のメッセージを引用します。Telegram のデスクトップ版 / TDLib のクライアントの一部では、返信がいくつかの分割に分かれたとき、その最初の分割が対応していないメッセージとして表示されます。分割した返信を引用なしで送るには、次のように設定します（1 通に収まる返信は引用を保ちます。DM のトピックは引用をもとにトピックへ振り分けられるので、常に引用を保ちます）。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        anchor_multipart_replies: false   # default: true
```

これは、分割した MarkdownV2 の返信と、分割した表現の豊かなメッセージに効きます。逐次表示する返信（`transport: edit`）は、最終的な長さが分かる前、最初の表示を送った時点で引用先を決めます。また、Telegram では編集で引用を外せないため、あとから上限を超えた逐次表示の返信では、最初の分割に引用が残ります。

**長い返信と流量の制御。** Telegram の 4,096 文字の上限を超える返信は、番号を振った分割（`(1/3)`、`(2/3)` …）で送られます。分割の境目が太字、斜体、下線、取り消し線、ネタバレ隠しのテキストの途中に来た場合は、前の分割の終わりでその書式を閉じ、次の分割の始めで開き直すので、どちらの分割でも書式が保たれます。1 つのチャットへの送信は一度に 1 通ずつ届くので、定期実行の報告と DM の返答が同時に来ても、分割が混ざることはありませんし、テキストの 2 つの分割の間にファイルの送信が割り込むこともありません。Telegram の流量の制御が途中の分割を拒んだ場合、Hermes はすでに画面に出た分を送り直すのではなく、罰則の期間が明けてから拒まれた分割から再開します。また、そのチャットが分かっている罰則の期間にある間は、それ以降の送信は手元で閉じる側に倒れます（罰則を長引かせる余計な要求を出しません）。この期間はゲートウェイを再起動しても引き継がれます。ボットごとにエージェントのホーム（`telegram_flood_cooldown_<bot id>.json`）へ保存されるので、制限の最中に再起動しても、すぐにまた制限に引っかかることはありません。ゲートウェイのその場での待ちの上限を超える罰則は配信の台帳へ渡され、「一部はすでに上に届いているかもしれません」という注記とともに返信を送り直します。ファイルの添付（文書、写真、動画、ボイス）も同じ規則に従います。短い罰則なら待ってからアップロードを再試行し、長い罰則なら期間が明けたあとにネイティブな再アップロードを 1 回だけ予定します。「Couldn't deliver the file attachment」の案内が出るのは、その再アップロードも拒まれた場合だけです。Telegram まで届かなかったアップロード（接続やプールの失敗）や、Telegram 自身が 5xx のエラーを返したアップロードは、短い間隔を空けて最大 3 回まで再試行されます。3 回とも失敗すると「Couldn't deliver the file attachment」の案内が出ます。すでにチャットに届いているかもしれないアップロード（ファイルを送ったあとに接続が切れた、または時間切れになった）は、決して送り直されず、失敗の案内も出ません。確認の取れないものとして報告されるので、`send_message` ツールや cron の配信もそれを送り直しません。

## グループの許可一覧 {#group-allowlisting}

Telegram のグループとフォーラムのチャットには、互いに独立した 2 つの関門を設定できます。

- **送り手のユーザー ID**（`group_allow_from` / `TELEGRAM_GROUP_ALLOWED_USERS`） — グループ / フォーラムのメッセージにだけ効く、送り手を絞る許可一覧です。特定の利用者に、（DM へのアクセスも与えてしまう）`TELEGRAM_ALLOWED_USERS` に追加せずにグループでボットを呼べるようにしたいときに使います。
- **チャット ID**（`group_allowed_chats` / `TELEGRAM_GROUP_ALLOWED_CHATS`） — チャットを絞る許可一覧です。これらのグループ / フォーラムのメンバーなら誰でもボットとやり取りできます。グループにいること自体がアクセスの合図になる、チームやサポートのボットに向いています。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        # Global access (DMs + groups). Users here can always invoke the bot.
        allow_from:
          - "123456789"
        # Sender IDs allowed in groups/forums only. Does NOT grant DM access.
        group_allow_from:
          - "987654321"
        # Entire groups/forums — any member is authorized.
        group_allowed_chats:
          - "-1001234567890"
```

同じ意味の環境変数:

```bash
TELEGRAM_ALLOWED_USERS="123456789"
TELEGRAM_GROUP_ALLOWED_USERS="987654321"
TELEGRAM_GROUP_ALLOWED_CHATS="-1001234567890"
```

振る舞い:

- `TELEGRAM_ALLOWED_USERS` は、すべてのチャットの種類（DM、グループ、フォーラム）を対象にします。
- `TELEGRAM_GROUP_ALLOWED_USERS` は、挙げた送り手をグループ / フォーラムでだけ認可します。`TELEGRAM_ALLOWED_USERS` に入っていない限り、ボットへ DM はできません。
- `TELEGRAM_GROUP_ALLOWED_CHATS` にあるチャットは、送り手にかかわらずそのチャットのすべてのメンバーを認可します。
- どれでも `*` を使うと、任意の送り手 / チャットを許可できます。
- `config.yaml` でこれらの一覧を書き換えると、ゲートウェイを再起動しなくても次のメッセージから反映されます。一覧から外した利用者は、次のメッセージやボタンのタップから拒まれます。これは、多重化したゲートウェイ（`gateway.multiplex_profiles`）が受け持つすべてのエージェントで同じで、ゲートウェイを起動したときのホストのエージェントも含みます。`.env` や外部の秘密情報の保管元で設定した値は、引き続き `config.yaml` より優先されます。ゲートウェイのプロセスの環境から引き継いだだけの値は優先されません。
- これは既存のメンションや型による起動、そして `group_topics` + `ignored_threads` の上に重なって働きます。

### PR #17686 より前からの移行 {#migration-from-before-pr-17686}

この分離より前は `TELEGRAM_GROUP_ALLOWED_USERS` だけが項目で、利用者はそこに**チャット ID** を入れていました。互換のため、`TELEGRAM_GROUP_ALLOWED_USERS` にあるチャット ID の形をした値（`-` で始まるもの）はいまもチャット ID として扱われ、非推奨の警告が一度だけ記録されます。移行のしかたは次のとおりです。

```bash
# Old (still works, but deprecated)
TELEGRAM_GROUP_ALLOWED_USERS="-1001234567890"

# New
TELEGRAM_GROUP_ALLOWED_CHATS="-1001234567890"
```

### 客人の @mention による通し（`guest_mode`） {#guest-mention-bypass-guest_mode}

ふつうの構成では、`group_allowed_chats` は固い関門です。一覧にないグループからのメッセージは、メンバーが明示的にボットを @mention しても黙って捨てられます。サポートやチームのボットには、それが正しい既定です。

もっと気軽な使い方 — ボットに**ふだんは黙っていて**ほしいが、**はっきり呼ばれたときは応じて**ほしい友人のグループチャットなど — では `guest_mode` を有効にします。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        group_allowed_chats:
          - "-1001234567890"   # your main allowlisted group
        guest_mode: true       # non-allowlisted groups: allow on @mention only
```

同じ意味の環境変数:

```bash
TELEGRAM_GUEST_MODE=true
```

既定は `false` です。

`guest_mode: true` のとき、許可一覧にないグループからのメッセージは、ボットを明示的に @mention したときに**だけ**処理されます。メンションは毎回必要で、客人としてのやり取りにはセッションの粘りがありません。呼ばれていない友人のグループの会話に、ボットが勝手に加わることはありません。

DM と許可一覧にあるグループの振る舞いは、これまでとまったく同じです。

ブロードキャストの**チャンネル**の投稿には、グループと同じ `allowed_chats`、`require_mention`、トピックの関門がかかりますが、客人としての通しは決して適用されません。適用すると、チャンネルに投稿する権限を持つ人なら誰でも許可一覧を越えられてしまうからです。チャンネルの ID を `allowed_chats` に足し、投稿の中でボットを @mention して呼びかけてください。

## スラッシュコマンドのアクセス制御 {#slash-command-access-control}

既定では、許可されたすべての利用者がすべてのスラッシュコマンドを実行できます。許可一覧を、すべてのスラッシュコマンドを使える**管理者**と、明示的に有効にしたコマンドだけを使える**一般利用者**に分けるには、プラットフォームの `extra` のブロックに `allow_admin_from` と `user_allowed_commands` を追加します。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        # Existing allowlists (unchanged)
        allow_from:
          - "123456789"     # admin
          - "555555555"     # regular user
          - "777777777"     # regular user

        # NEW — admins get all slash commands (built-in + plugin)
        allow_admin_from:
          - "123456789"

        # NEW — non-admin allowed users can only run these slash commands.
        # /help and /whoami are always allowed so users can see their access.
        user_allowed_commands:
          - status
          - model
          - history

        # Optional: separate admin/command lists for groups
        group_allow_admin_from:
          - "123456789"
        group_user_allowed_commands:
          - status
```

**振る舞い:**

- ある範囲（DM またはグループ）の `allow_admin_from` に入っている利用者は、登録されている**すべて**のスラッシュコマンドを、組み込みのものもプラグインが登録したものも含めて、実行時の登録簿を通じて実行できます。
- `allow_from` にいるが `allow_admin_from` に**いない**利用者が実行できるのは、`user_allowed_commands` に挙げたコマンドと、常に許可されている最低限の `/help` と `/whoami` だけです。
- 別のコマンドにまとめられた形は、それぞれ自分のキーを持ち続けます。そのため、親のコマンドだけを許可しても、これらは許可されません。対象は `goal-add`（`/goal add`、`/goal remove`、`/goal subgoals`）、`model-runtime`（`/model --runtime`）、`status-egress`（`/status` の egress の部分）、`help-pages`（`/help <page>`）です。一覧に古いコマンド名（`subgoal`、`codex-runtime`、`egress`、`commands`）が残っている場合は、それに対応する新しいキーが許可されます。また、`topup` を書くと `billing` が許可されます。`reload-mcp` と `reload-skills` は、これまでどおりそれぞれ `/reload mcp` と `/reload skills` を許可します。`reload` は両方を許可します。`/memory approval on|off` と `/skills approval on|off` はエージェントの設定を変えるものです。そのため、`memory` や `skills` を許可すると、保留中の書き込みの確認はできるようになりますが、この切り替えはできません。切り替えも許可するには、`memory approval` や `skills approval` を一覧に書いてください。
- ふつうの会話（スラッシュでないメッセージ）は影響を受けません。管理者でない利用者もこれまでどおりエージェントと話せます。任意のコマンドを起動できないだけです。
- **以前との互換性:** ある範囲について `allow_admin_from` を設定していない場合、その範囲ではスラッシュコマンドの制御が無効になります。このキーのない既存の環境は、何も変えずに動き続けます。空の一覧（`allow_admin_from: []`）は、設定済みとして扱われます。この場合、その範囲は管理者が誰もいないまま制限されるので、全員が `/help`、`/whoami`、`user_allowed_commands` に挙げたコマンドだけを使えます。値を書いていないキーは、設定していないものとみなされます。
- ほかのボットは例外です。管理者一覧をまったく設定していない場合でも、ボットがコマンドを実行できるのは、これらの一覧のいずれかで許可されているときだけです。[チャットにいるほかのボット](/hermes/docs/user-guide/messaging/#other-bots-in-a-chat)を参照してください。
- DM の管理者であることは、グループでの管理者であることを意味しません。範囲ごとに別の管理者一覧を持ちます。
- `group_allow_admin_from` だけを設定した場合、DM の範囲は制限なし（以前との互換）のままです。

`/whoami` を使うと、いまの範囲、自分の区分（管理者 / 利用者 / 制限なし）、実行できるスラッシュコマンドが分かります。

## 対話形式のモデル選択 {#interactive-model-picker}

Telegram のチャットで引数なしの `/model` を送ると、Hermes はモデルを切り替えるための対話的なインラインキーボードを出します。

1. **プロバイダーの選択** — 利用できるプロバイダーをモデル数付きで示すボタン（たとえば「OpenAI (15)」、いま使っているプロバイダーなら「✓ Anthropic (12)」）。
2. **モデルの選択** — ページ送りのモデルの一覧。**Prev**/**Next** の移動、プロバイダーの一覧へ戻る **Back**、そして **Cancel** が付きます。

いまのモデルとプロバイダーは上部に表示されます。移動はすべて同じメッセージをその場で編集して行われます（チャットが散らかりません）。

:::tip
正確なモデル名が分かっているなら、`/model <name>` と直接入力して選択を飛ばせます。`/model <name> --global` と入力すると、その変更をセッションをまたいで残せます。
:::

## DNS-over-HTTPS の予備の IP {#dns-over-https-fallback-ips}

一部の制限のあるネットワークでは、`api.telegram.org` が届かない IP に解決されることがあります。Telegram のアダプターには**予備の IP** の仕組みがあり、正しい TLS のホスト名と SNI を保ったまま、別の IP への接続を黙って試し直します。

### 仕組み {#how-it-works}

1. `TELEGRAM_FALLBACK_IPS` が設定されていれば、その IP がそのまま使われます。
2. そうでなければ、アダプターは **Google DNS** と **Cloudflare DNS** に DNS-over-HTTPS（DoH）で問い合わせて、`api.telegram.org` の別の IP を自動で探します。
3. 分かっている Telegram の API の IPv4 のアドレスは、デュアルスタックの `api.telegram.org` というホスト名**より先に**試されます。どこにも届かない IPv6 の経路は、エラーにならないまま `connect()` に留まることがあり、以前はそれがイベントループを縛って、30 秒の初期化の期限が発火しないことがありました。
4. 埋め込みの IPv4 の種となる一覧（`149.154.166.110`、`149.154.167.220`）は、常に DoH の答えのあとに続きます（DoH は接続先を 1 つしか返さないことが多く、そのままではそれが唯一の予備になってしまうためです）。DoH が塞がれているか時間切れになった場合は、この一覧だけが使われます。ホスト名は最後の手段のままです。
5. いったん通った経路は「粘り」ます。以降の要求はそれを直接使います。ホスト名は、IPv6 しかないネットワークのための最後の手段として残されます。
6. 1 回の要求でこれらの経路を順にたどるときは、30 秒の送信の期限の半分にあたる 15 秒の接続の持ち時間を共有します。最初の経路は自分の接続の時間切れをまるごと使い、あとの経路は残りを分け合います。どの経路も応答しないまま止まった場合、送信は期限より前に接続の時間切れとして失敗します。メッセージはまだ送り出されていないので、ゲートウェイがその送信を再試行します。

ゲートウェイのプロセスの外からの送信（`hermes send`、`send_message` ツール、単独の cron の配信）も、設定した IP か種となる一覧を使って、同じ伝送の仕組みを通ります。1 回きりの送信を速く済ませるため、DoH による探索は飛ばします。また、ゲートウェイの `HERMES_TELEGRAM_HTTP_*` の時間切れの設定と、メディアのアップロードの時間の枠も使います。接続やプールの時間切れでは、要求がまだ出ていないので再試行します。それ以外の時間切れでは再試行しません。Telegram がすでにメッセージを届けているかもしれないからです。そのため `hermes send` は、送り直しを促す代わりに、警告の中でそのことを伝えます。

ディスク上のファイルからメディアをアップロードするとき（ゲートウェイからでも単独の送信でも）は、60 秒に、そのファイルを 128 KB/s で送るのにかかる時間を足した長さが、読み込みと書き込みの時間切れになります。ゲートウェイからのアップロードには、さらに 300 秒にその時間の 1.5 倍を足した実時間の上限（最大 1 時間）も付きます。`hermes send` と `send_message` ツールを縛るのは、これらの要求ごとの時間切れだけです。単独の cron の配信は `cron.standalone_send_timeout_seconds` の上限（既定は 60 秒）を保ちつつ、配信にファイルが含まれるときはアップロードの時間の 1.5 倍だけ広げます。動いているゲートウェイを通る cron の配信も、同じように `cron.media_send_timeout_seconds` を広げます。こうして、遅い上り回線で大きなファイルを送る場合や、ファイルを転送し終えてから初めて応答する自前の Bot API サーバーを通す場合でも、数分後に届くファイルを失敗と報告せず、Telegram の応答を待つようになります。

### 設定 {#configuration}

```bash
# Explicit fallback IPs (comma-separated)
TELEGRAM_FALLBACK_IPS=149.154.167.220,149.154.167.221
```

あるいは `~/.hermes/config.yaml` で次のようにします。

```yaml
platforms:
  telegram:
    extra:
      fallback_ips:
        - "149.154.167.220"
```

:::tip
ふつうはこれを手で設定する必要はありません。DoH による自動の探索が、制限のあるネットワークのたいていの場合を扱います。`TELEGRAM_FALLBACK_IPS` の環境変数が要るのは、DoH までネットワークで塞がれている場合だけです。ホストで IPv6 が壊れている場合は、`config.yaml` で `network.force_ipv4: true` を設定して、プロセス全体で AAAA の問い合わせを飛ばすこともできます。
:::

## プロキシへの対応 {#proxy-support}

ネットワークがインターネットへ出るのに HTTP のプロキシを必要とする場合（企業ではよくあります）、Telegram のアダプターは標準のプロキシの環境変数を自動で読み、すべての接続をプロキシ経由にします。

### 対応している変数 {#supported-variables}

アダプターは、次の環境変数を順に確かめ、最初に設定されているものを使います。

1. `HTTPS_PROXY`
2. `HTTP_PROXY`
3. `ALL_PROXY`
4. `https_proxy` / `http_proxy` / `all_proxy`（小文字の版）

### 設定 {#configuration}

ゲートウェイを起動する前に、環境にプロキシを設定します。

```bash
export HTTPS_PROXY=http://proxy.example.com:8080
hermes gateway
```

あるいは `~/.hermes/.env` に足します。

```bash
HTTPS_PROXY=http://proxy.example.com:8080
```

プロキシは、主の接続にも、すべての予備の IP への接続にも適用されます。Hermes 側で追加の設定は要りません。環境変数が設定されていれば自動で使われます。

:::note
これは、Hermes が Telegram への接続に使う独自の予備の伝送の層についての説明です。他のところで使われている標準の `httpx` のクライアントは、もともとプロキシの環境変数をそのまま尊重します。
:::

### OpenSSL 3.5 での TLS ハンドシェイクの失敗 {#tls-handshake-failures-with-openssl-35}

Telegram が空の `httpx.ConnectError` や `SSL: UNEXPECTED_EOF_WHILE_READING` で何度も接続し直すのに、同じプロキシを通した curl は動く場合は、ネットワークの経路が、OpenSSL 3.5 で大きくなった耐量子暗号の TLS の ClientHello を拒んでいる可能性があります。ただし、この症状だけでは断定できません。回避策を有効にする前に、既定のハンドシェイクと X25519 でのハンドシェイクを比べてください。

Telegram に限って従来の X25519 の鍵交換を使うには、`config.yaml` に次を追加してゲートウェイを再起動します。

```yaml
platforms:
  telegram:
    extra:
      tls_classic_key_exchange: true
```

これは Bot API の要求とロングポーリングの両方に効きます。プロキシや予備の IP を通る接続、`https://` のプロキシそのものとの TLS ハンドシェイク、DNS-over-HTTPS による予備の IP の探索、1 回きりの送信（cron、`send_message`）も対象です。TLS 1.3、ホスト名の確認、証明書の検証は有効なままで、プラットフォームの信頼ストアと `SSL_CERT_FILE` もこれまでどおり使われます。引き換えに、Telegram については耐量子暗号の鍵交換を使わないことになります。ほかのプラットフォームやモデルのプロバイダーのクライアントは、既存の TLS の設定のままです。既定は `false` です。OpenSSL の既定のグループに戻すには、この設定を消すか `false` にしてください。true/false 以外の値は無視され、ゲートウェイのログに警告が出ます。[関連する OpenSSL 3.5 の報告](https://github.com/NousResearch/hermes-agent/issues/106384)も参照してください。

## メッセージへのリアクション {#message-reactions}

ボットは、処理の様子を見せるためにメッセージへ絵文字のリアクションを付けられます。

- 👀 メッセージの処理を開始したとき
- 👍 応答を無事に送り終えたとき
- 👎 処理の途中でエラーが起きたとき

リアクションは**既定では無効**です。`config.yaml` で有効にします。

```yaml
telegram:
  reactions: true
```

環境変数でも設定できます。

```bash
TELEGRAM_REACTIONS=true
```

:::note
リアクションが積み重なる Discord と違い、Telegram の Bot API は 1 回の呼び出しでボットのリアクションをすべて置き換えます。👀 から 👍/👎 への変化は一度に起こるので、両方が同時に見えることはありません。
:::

:::tip
グループでリアクションを付ける権限がボットにない場合、リアクションの呼び出しは黙って失敗し、メッセージの処理はふつうに続きます。
:::

## 入力中の表示 {#typing-indicator}

やり取りが進んでいる間、ボットは数秒ごとに `sendChatAction` を呼んで「入力中…」を表示します。Telegram の
クライアントによっては、この表示が出ている間に画面が動くため、返信が届くまで自分の最後のメッセージが
チャットの上へ跳ねるように見えることがあります（[#40885](https://github.com/NousResearch/hermes-agent/issues/40885)）。
Telegram で入力中の表示をオフにするには、次のように設定します。

```yaml
gateway:
  platforms:
    telegram:
      extra:
        typing_indicator: false   # default true
```

オフにすると、ボットは `sendChatAction` をいっさい呼ばなくなります。返信、進捗のメッセージ、
リアクションはこれまでどおり動きます。

## チャンネルごとのプロンプト {#per-channel-prompts}

特定の Telegram のグループやフォーラムのトピックに、一時的なシステムプロンプトを割り当てられます。プロンプトはやり取りのたびに実行時に差し込まれ、記録として履歴に残らないので、変更はすぐ効きます。

```yaml
telegram:
  channel_prompts:
    "-1001234567890": |
      You are a research assistant. Focus on academic sources,
      citations, and concise synthesis.
    "42":  |
      This topic is for creative writing feedback. Be warm and
      constructive.
```

キーはチャット ID（グループ / スーパーグループ）かフォーラムのトピックの ID です。フォーラムのグループでは、トピックの単位のプロンプトがグループの単位のプロンプトより優先されます。

- グループ `-1001234567890` の中のトピック `42` のメッセージ → トピック `42` のプロンプトを使う
- トピック `99`（項目なし）のメッセージ → グループ `-1001234567890` のプロンプトに落ちる
- 項目のないグループのメッセージ → チャンネルのプロンプトは適用されない

YAML の数値のキーは、自動で文字列に直されます。

## 困ったときは {#troubleshooting}

| 症状 | 対処 |
|---------|----------|
| ボットがまったく応答しない | `TELEGRAM_BOT_TOKEN` が正しいか確かめてください。`hermes gateway` のログにエラーがないか見てください。 |
| ボットが「unauthorized」と返す | 自分のユーザー ID が `TELEGRAM_ALLOWED_USERS` に入っていません。@userinfobot で確かめ直してください。 |
| ボットがグループのメッセージを無視する | プライバシーモードが有効なはずです。無効にする（手順 3）か、ボットをグループの管理者にしてください。**プライバシーを変えたら、ボットを外して入れ直すのを忘れずに。** |
| ボイスメッセージが文字起こしされない | 音声認識が使える状態か確かめてください。`hermes tools` を実行し、Speech-to-Text を選んで手元での文字起こしを設定するか、`~/.hermes/.env` に `GROQ_API_KEY` / `VOICE_TOOLS_OPENAI_KEY` を設定します。 |
| 音声の返信が吹き出しでなくファイルになる | `ffmpeg` を導入してください（Edge TTS の Opus への変換に必要です）。 |
| ログに `Telegram polling conflict`（409）が出る | ボットの `getUpdates` のセッションを、別のポーリング役が握っています。たいていはゲートウェイ自身の前回のロングポーリングで、これは Telegram が自分で期限切れにします。アダプターは約 200 秒再試行し、そのあとゲートウェイが約 2 分後、5 分後、10 分後にもう一度つなぎ直します（多重化したゲートウェイでは、すべてのエージェントがこうします）。それでもトークンが使われたままなら、`hermes status` はそのプラットフォームを `token_in_use_elsewhere` 付きの `fatal`、要対応として表示し、ゲートウェイは再試行をやめます。もう一方のポーリング役（別のマシン、残っているプロセス、このトークンを使う別のボットのフレームワーク）を止めてから、`hermes gateway restart` を実行してください。同じトークンで設定した自分のエージェント 2 つがここまで進むことはありません。2 つ目は起動時に `duplicate_credential`（もう一方が別のローカルのゲートウェイなら `telegram-bot-token_lock`）で拒まれます。 |
| ボットのトークンが失効 / 無効 | BotFather で `/revoke` のあと `/newbot`、または `/token` で新しいトークンを作ってください。`.env` を更新します。 |
| webhook が更新を受け取らない | `TELEGRAM_WEBHOOK_URL` が外から届くか確かめてください（`curl` で試せます）。プラットフォームや逆プロキシが、その URL のポートに来た内向きの HTTPS の通信を、`TELEGRAM_WEBHOOK_PORT` で設定したローカルの待ち受けのポートへ流すようにしてください（同じ番号である必要はありません）。SSL/TLS が有効であることも確かめてください。Telegram は HTTPS の URL にしか送りません。ファイアウォールの設定も見てください。 |

## 実行の承認 {#exec-approval}

エージェントが危険かもしれないコマンドを実行しようとすると、チャットで承認を求めてきます。

> ⚠️ This command is potentially dangerous (recursive delete). Reply "yes" to approve.

承認するなら「yes」/「y」、拒否するなら「no」/「n」と返してください。

## 対話形式の問い合わせ（clarify） {#interactive-prompts-clarify}

エージェントが `clarify` ツールを呼んだとき — どの進め方がよいか尋ねる、作業後の感想を聞く、判断の前に確認する、といった場面で — Telegram では**インラインキーボードのボタン**として質問が表示されます。

> ❓ ダッシュボードにはどのフレームワークを使いましょうか？
>
> [1. Next.js] [2. Remix] [3. Astro]
> [✏️ その他（自由に入力）]

ボタンをタップして答えるか、**その他** をタップして自由に書いて答えます（次に送ったメッセージが答えになります）。選択肢のない自由形式の `clarify` では、ボタンは出ず、次のメッセージをそのまま受け取ります。

`clarify` がセッションのツールに入っているとき（cron のジョブや、それを無効にしたエージェントでは入りません）、Telegram のプラットフォーム向けのヒントが、選択肢の決まった小さな判断にはそれを使うようエージェントに伝えます。そのため、エージェントが番号付きの一覧やクリップボードへのコピーのボタンをその場で作ることはありません。それらでは答えが送り返されないからです。エージェントが作る常設の操作ボタンは、まだ Hermes の汎用の機能ではありません。

応答の制限時間は `~/.hermes/config.yaml` の `agent.clarify_timeout` で設定します（既定は `90` 秒）。制限時間内に答えないと、エージェントは `"outcome": "timed_out"` とともに待機を解き、止まったままにならずに進みます。質問を飛ばすには `skip` と返信します。

Telegram がボタンのカードを表示できない場合（Bot API が拒む、15 秒の受領の時間内に送信が終わらない）、Hermes は同じ質問を番号付きの一覧の素のメッセージとして聞き直し、あなたが打った返事（番号か選択肢の文章）を答えとして受け取ります。それすら届けられないときは、制限時間を待って沈黙をあなたの無回答と取り違えるのではなく、`[clarify prompt could not be delivered]` とともにエージェントをすぐ解放します。

## 通知の量 {#push-notification-volume}

Telegram は、ボットが送るすべてのメッセージで通知を出します。ツールの進捗の吹き出し、逐次の更新、状態の知らせを出す長いやり取りでは、すぐにうるさくなります。Telegram のアダプターには通知の方式が 2 つあります。

| 方式 | 振る舞い |
|------|----------|
| `important`（既定） | 鳴るのは**最後の応答**、**承認の問い合わせ**、**スラッシュコマンドの確認**だけです。ツールの進捗、逐次の断片、状態のメッセージは `disable_notification=true` で届けられます。 |
| `all` | 送信するすべてのメッセージで通知が鳴ります。従来の振る舞いで、ツールの呼び出しを本当にすべて知りたい場合に選んでください。 |

`~/.hermes/config.yaml` で設定します。

```yaml
display:
  platforms:
    telegram:
      notifications: important   # or "all"
```

環境変数での上書き（手早く比べたいときに便利です）:

```bash
HERMES_TELEGRAM_NOTIFICATIONS=all
```

分からない値は警告を記録して `important` に落ちます。

`hermes send`、`send_message` ツール、単独の cron の配信も同じ方式に従います。`important` のもとではそれらのメッセージは音なしで届きますが、cron の要約だけは例外で、既定で鳴ります（ゲートウェイの経路と同じく `cron.delivery.notify` で決まります）。

## 状態のメッセージはその場で書き換えられる {#status-messages-edited-in-place}

Telegram のアダプターは、繰り返し来るエージェントの状態の知らせ（「Compressing context…」「Calling tool…」など）を `send_or_update_status()` に通します。これは `{(chat_id, status_key) → message_id}` のキャッシュを持ち、次からは新しい吹き出しを足す代わりに**既存の吹き出しを書き換えます**。`status_key` が違えばそれぞれ別のメッセージになりますし、違うチャットどうしがぶつかることもありません。書き換えに失敗した場合（利用者がメッセージを消した、Telegram が書き換えを許す期間より古い、など）、キャッシュの項目は捨てられ、次のときに新しいメッセージを出して ID を覚え直します。設定は要りません。これが Telegram での既定の振る舞いです。`send_or_update_status` を実装していない他のアダプターは、これまでどおり素の `send()` に落ちます。

## エージェントのやり取りの間、受信メッセージをピン留めする {#pin-incoming-user-message-during-agent-turn}

利用者がエージェントのやり取りを起こすメッセージを送ると、Telegram のアダプターはそのやり取りの間だけその受信メッセージをピン留めし、応答が終わると外します。ボットがそのメッセージを無視しているのではなく、いま取り組んでいることを示す、軽い目印です。ピン留めには `disable_notification=true` を使うので、余計な通知は出ません。設定は要りません。

## セキュリティ {#security}

:::warning
ボットとやり取りできる人を絞るために、`TELEGRAM_ALLOWED_USERS` を必ず設定してください。設定がない場合、ゲートウェイは安全側に倒してすべての利用者を拒否します。
:::

ボットのトークンを人目に触れる場所に出さないでください。漏れた場合は、BotFather の `/revoke` のコマンドですぐ失効させてください。

詳しくは [セキュリティの文書](/hermes/docs/user-guide/security/) を参照してください。利用者の認可をもっと柔らかく扱う方法として、[DM のペアリング](/hermes/docs/user-guide/messaging/#dm-pairing-alternative-to-allowlists) も使えます。

## グループでのメンションとトピックの変数 {#group-mention-and-topic-variables}

環境変数を使う構成では、`TELEGRAM_REQUIRE_MENTION` と `TELEGRAM_MENTION_PATTERNS` で、メンションを必須にするかどうかと、呼び出しの合図になるパターンを決めます。`TELEGRAM_BOTS_REQUIRE_MENTION` は、ボットからのメッセージに適用されます。`TELEGRAM_EXCLUSIVE_BOT_MENTIONS` は、別のボットに宛てたメッセージへ返信するのを防ぎます。`TELEGRAM_OBSERVE_UNMENTIONED_GROUP_MESSAGES` は、自分宛てではないメッセージを文脈として残すかどうかを決めます。`TELEGRAM_ALLOWED_TOPICS` は、対象にするトピックを絞ります。`TELEGRAM_FREE_RESPONSE_TOPICS` は、該当するトピックでメンションを不要にしますが、アクセスの確認は省きません。
