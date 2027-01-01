---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "エージェント: 複数のエージェントを動かす"
description: ""
upstream_path: user-guide/profiles.md
upstream_blob: e2624c701363d647494e57fece131e64fff8aaca
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/profiles
---

# エージェント: 複数のエージェントを動かす {#profiles-running-multiple-agents}

同じマシンの上で、独立した Hermes エージェントを何体でも動かせます。設定も API キーも記憶もセッションもスキルもゲートウェイの状態も、エージェントごとに別々に持ちます。

## エージェントとは {#what-are-profiles}

エージェントとは、独立した Hermes ホームディレクトリのことです。エージェントごとに専用のディレクトリが用意され、その中に `config.yaml`、`.env`、`SOUL.md`、記憶、セッション、スキル、cron ジョブ、状態データベースが収まります。Hermes が `~/.hermes/profiles/` の下のディレクトリをエージェントとみなすのは、いま挙げた目印のファイル（`config.yaml`、`.env`、`SOUL.md`、`profile.yaml`、`auth.json`、`state.db`）のどれかを持っているときだけです。ログ出力や cron が置いていっただけの空のディレクトリは、`profile list` からもゲートウェイからも `-p` からも無視されます。エージェントを使えば、コーディング補助・個人向けボット・調査エージェントというように目的の違うアシスタントを、Hermes の状態を混ぜることなく別々に運用できます。

:::caution 動かすエージェントごとに専用のホームを与えてください
2 つのエージェントプロセスを同じ Hermes ホームに向けてはいけません。どちらも記憶を自動で書き込み、セッション開始時に相手の書き込みを自分のシステムプロンプトへ読み込みます。1 つのホームに書き手が 2 人いると互いの状態が積み重なり、やがて設定したはずの姿から離れていきます。エージェントはまさにこれを防ぐための仕組みです。記憶を共有したいエージェントには、代わりに[外部の記憶プロバイダ](/hermes/docs/user-guide/features/memory-providers/)を使ってください。
:::

エージェントを作ると、それ自体が 1 つのコマンドになります。`coder` という名前のエージェントを作れば、その場から `coder chat`、`coder setup`、`coder gateway start` などが使えます。

### エージェント・動作中のエージェント・ボット {#profiles-agents-and-bots}

これらの言葉は、Hermes の別々の部分を指します。

- **エージェント**は、ひとりのアシスタントの設定とデータを置いておく住まいです。
  会話をまたいでも、起動し直しても、同じ状態が残ります。エージェントは以前は
  プロファイルと呼ばれていたため、CLI では `hermes profile` で管理します。

- **動作中のエージェント**は、その設定と状態を使って実際に動いている Hermes のアシスタントのプロセスです。
  「Hermes Agent」は製品そのものの名前でもあります。

- **一覧のエージェント**は、デスクトップアプリと Web アプリの [Agents](/hermes/docs/user-guide/bot-mode/) の一覧に、
  アイコン付きの名前と消えないエージェントチャットを持つ形で並んだエージェントです。
  同じエージェントには CLI からも変わらずアクセスできます。Agents ペインが一覧での見せ方
  （名前、アイコン、区分、隠すかどうか）をそのエージェントの付随情報に保存し、
  正規のエージェントチャットを固定した時点で、そのエージェントは一覧に加わります。CLI や Docker、
  ゲートウェイからだけ動かし、一覧に加えないエージェントは、一覧に載らないままです。

- **メッセージングのボット**は、Telegram、Discord、Slack といったサービス側のアカウントで、
  ゲートウェイを通して Hermes とつながっています。
  [ボットトークン](#different-bot-tokens)が、そのサービス上のアカウントを指し示します。

- **サブエージェント**は、[`delegate_task`](/hermes/docs/user-guide/features/delegation/) が
  仕事ごとに立ち上げる子のアシスタントで、会話は新しく始まります。
  会話が別であることと、エージェントが別であることは、同じではありません。

## クイックスタート {#quick-start}

```bash
hermes profile create coder       # creates profile + "coder" command alias
coder chat                        # start chatting (keys and model come from the current profile)
```

これだけです。`coder` は独自の設定・記憶・状態を持つ、独立した Hermes エージェントになりました。

## エージェントを作る {#creating-a-profile}

:::tip
いちばん手早いのは、新しいエージェントの中で `hermes setup --portal` を実行することです。モデルとツールをまとめて設定できます。[Nous Portal](/hermes/docs/integrations/nous-portal/) を参照してください。
:::

### まっさらなエージェント {#blank-profile}

```bash
hermes profile create mybot
```

同梱スキルを入れた新しいエージェントができます。API キー（ボットのトークンと許可リストは除きます）とモデルはいま使っているエージェントから受け継ぎ、ログイン情報は既定のエージェントのものを共有します。Desktop の **New agent** ダイアログで既定になっている「Share keys & accounts」と同じ動きです。ゲートウェイのトークンは `mybot setup` を実行して設定してください。

複製したエージェントが自分のモデルを選んでいない場合は、プロバイダのモデル一覧を問い合わせずに、いま使っているエージェントのモデルを作成時に受け継ぎます。プロバイダとモデルは複製元で選んでいたものに固定されますが、URL と資格情報の参照先には新しいエージェントの環境が使われます。複製元のモデル単位のキー、キーの参照先、コンテキスト長の設定はコピーされません。モデルをはっきり指定した場合は、これまでどおりその指定が検証されます。

- `--isolated-auth` を付けると、ログイン情報（`auth.json`）を共有せずに一度だけコピーします。名前付きのエージェントをもとに作った場合は、常にそのエージェントのログイン情報のコピーが渡されます。ただし、サブスクリプションのログイン（使い捨ての OAuth）はコピーできないため、そのプロバイダについては新しいエージェントが既定のエージェントのログインを読みます。どのプロバイダが当てはまるかは `profile create` が表示します。例外は、コピーされたログイン情報（`auth.json`）に別の資格情報（保存済みの API キー、Nous ならエージェントキー）が残っているプロバイダです。この場合、新しいエージェントはそちらを使います。
- `--no-credentials` を付けると、キーもログイン情報もモデルもコピーしません。作成後に `mybot setup` を実行してください。

いま使っているエージェントでゲートウェイが動いている場合、`profile create` はそのゲートウェイにエージェントの作成を頼みます。そのため、CLI でもダッシュボードでも Desktop アプリでも、作成は同じ動作中のプロセスを通して行われます。`HERMES_TUI_GATEWAY_URL` を設定しているときは、そのゲートウェイがあるマシンの上にエージェントが作られます。そのゲートウェイにつながらなければコマンドは失敗し、手元には何も作られません。ゲートウェイが動いていないときは、これまでどおりターミナル自身のプロセスでエージェントが作られます。

このエージェントをカンバンのワーカーとして使うつもりなら（あるいはカンバンのオーケストレーターから仕事を割り振ってほしいなら）、作成時に `--description "<role>"` を付けて、何が得意なのかをオーケストレーターに伝えておきます。

```bash
hermes profile create researcher --description "Reads source code and external docs, writes findings."
```

説明はあとから `hermes profile describe` で設定することも、自動生成させることもできます。割り振りの仕組み全体は[カンバンのガイド](/hermes/docs/user-guide/features/kanban/#auto-vs-manual-orchestration)を参照してください。

### 設定だけを複製する（`--clone`） {#clone-config-only---clone}

```bash
hermes profile create work --clone
```

いま使っているエージェントの `config.yaml`、`.env`、`SOUL.md`、スキル、そして整理された記憶のファイル `memories/MEMORY.md` と `memories/USER.md` を新しいエージェントへコピーします。記憶は `SOUL.md` と同じく、エージェントの人となりの一部として扱われます。`config.yaml` で外部の記憶プロバイダー（`memory.provider`）を選んでいる場合は、そのプロバイダー自身の設定も一緒にコピーされます。エージェントのホームの下にある `<provider>/` ディレクトリか `<provider>.json`（たとえば `hindsight/config.json`）のことで、これにより複製先でも記憶が知らないうちに無効になることなく使えます。ただし、`local_embedded` の hindsight 設定を複製した場合は、複製先に専用の hindsight の `profile`/`bank_id` を与えるまで、複製元の組み込みデーモンと記憶のバンクを共有したままです（[#81815](https://github.com/NousResearch/hermes-agent/issues/81815)）。インストール済みのプラグインも一緒にコピーされます。`plugins/`（カタログ・Git・手作業で入れたプラグインと、そのインストール記録）が複製されるので、プラグインカタログから入れた記憶プロバイダーも複製先で同じリビジョンのまま動き、カタログのインストール記録も引き継がれます。プラグインの Python 依存パッケージは共有の環境に入っているため、入れ直されません。セッション、`state.db`、cron ジョブをはじめ、ほかのものはすべて空から始まります。記憶も白紙にしたいときは、`--clone` を付けずにエージェントを作るか、あとからこの 2 つのファイルを削除してください。ファイルがなくても、エージェントが別のエージェントの記憶を代わりに読むことはありません。API キーを変えたいときは `~/.hermes/profiles/work/.env` を、人格を変えたいときは `~/.hermes/profiles/work/SOUL.md` を編集してください。

#### 複製先でも、取り込んだエージェントの設定を同期し続ける（`--sync-imports`） {#keep-a-clones-imported-agent-setups-synced---sync-imports}

複製元のエージェントで [`hermes import-agent`](/hermes/docs/user-guide/import-from-other-agents/)（`agent-importers` プラグイン）を実行していた場合、その `import-sync.json` に、どの Claude Code / Codex / Cursor の外部ディレクトリを取り込んだかが記録されています。`--clone` はこの記録を複製しないので、複製先はそのスキルと記憶を一度コピーしただけで終わります。記録ごと引き継ぐには `--sync-imports` を付けます。

```bash
hermes profile create work --clone --sync-imports
hermes -p work import-agent --sync        # pulls changes from the same ~/.claude / ~/.codex / ~/.cursor
```

これは明示的に指定したときだけ働く一方向の仕組みで、複製先を**外部エージェントのディレクトリだけ**に結び付けます。複製元のエージェントとは結び付きません。2 つのエージェントは独立したままで、あとから複製元の `config.yaml`、`SOUL.md`、スキルを編集しても複製先には届きません。`--clone-all` は、まるごとのコピーの一部としてこの記録もコピーします。

### まるごと複製する（`--clone-all`） {#clone-everything---clone-all}

```bash
hermes profile create backup --clone-all
```

設定・API キー・人格・すべての記憶・スキル・プラグインまで、**まるごと**コピーします。動く状態のスナップショットです。エージェントごとの履歴（セッション履歴、`state.db`、`backups/`、`state-snapshots/`、`checkpoints/`）は対象外です。これらは元のエージェントに属するもので、数十 GB に達することもあります。既定のエージェントから複製するときは、ローカルモデル用の実行環境のディレクトリ（`models/`、`runtimes/`、`node/`。ダウンロードした重みと管理下のバイナリで、必要になれば取り直されます）も、`hermes backup` と同じく対象外になります。あわせて、`~/.hermes` の直下にあるホスト側の `portal-recovery/` と `lost+found/`（Hermes Cloud の復旧用スナップショットと、ボリュームの `lost+found/` です。エージェントからは読めないこともよくあります）も外されます。スキルや名前付きのエージェントの中にある同じ名前のフォルダは、これまでどおりコピーされます。**cron ジョブも複製されません**。cron ジョブは元のエージェントとその配信チャンネルに結びついた予定作業なので、複製先がそれを引き継ぐと同じジョブが二重に走ってしまいます（ゲートウェイが 2 つ、ジョブ ID は同じ）。新しいエージェントの `cron/` は空の状態から始まります。履歴と cron ジョブまで含めた完全なバックアップが必要なら、`hermes profile export` か `hermes backup` を使ってください。

:::note OAuth ログインはコピーせず共有します
Anthropic（Claude Pro/Max）、OpenAI Codex、xAI の OAuth、Nous Portal のログインは**使い捨てのリフレッシュトークン**を使います。コピーしても 2 つ目の資格情報にはならず、1 つの資格情報を 2 人で持っている状態になり、どれかのエージェントが先に更新した時点で、ほかのコピーはすべて失効します。そのため `--clone-all`（および `--isolated-auth` や名前付きのエージェントから作ったときのログイン情報のコピー）は、コピー先から OAuth の行を落とします。新しいエージェントは、ルートの `~/.hermes/auth.json` からログイン情報を読み続けます。ただし、コピーされたログイン情報（`auth.json`）にそのプロバイダの別の資格情報（保存済みの API キー、Nous ならエージェントキー）が残っている場合は、そちらを使います。エージェントの `.env` にあるキーが、ルートのログインを隠すことはありません。どのエージェントの中でトークンを更新しても、その結果はルートに書き戻されるので、すべてのエージェントがログインしたままになります。静的な API キーは従来どおりコピーされます。あるエージェントに独自の OAuth ログインを持たせたいときは、そのエージェントで `hermes -p <name> auth add <provider>` を実行してください。このログインはエージェント自身の `auth.json` に保存されます。ルートにまだそのプロバイダのログインがない場合も同じです。以後、そのエージェントはルートのログインではなくこちらを使います。ルートの `auth.json` は変更されません。エージェントがまだルートのログインを使っている間は、`hermes -p <name> auth list` と `hermes -p <name> auth status <provider>` が `inherited from the default profile` と表示します。共有をやめるには [`auth.inherit_default_logins: false`](#own-logins-only) を設定します。ログインを保存できなかったときは、`Added` と表示せずにエラーで終わります。
:::

### エージェントに自分のログインだけを使わせる {#own-logins-only}

名前付きのエージェントは、自分のログインもキーも持っていないプロバイダについては、既定のエージェントのログインと保存済みの API キーを使います。そのため、そうしたリクエストは既定のエージェントのアカウントで実行され、料金もそちらに請求されます。あるエージェントだけこれを止めたいときは、そのエージェントの設定で `auth.inherit_default_logins` を `false`（既定は `true`）にし、そのエージェント自身でログインします。

```bash
hermes -p work config set auth.inherit_default_logins false
hermes -p work auth add openai-codex
```

- そのエージェントがログインもキーも持っていないプロバイダは、以後ログアウト状態として扱われます。エージェント自身の `.env` にあるキーは、引き続き使えます。
- エージェント同士で共有している Nous Portal のログインは、このエージェントには提示されません。このエージェントで Nous にログインしたりログアウトしたりしても、共有のログインには影響しません。設定をオフにする前にこのエージェント自身が共有したログインも同じで、`hermes -p work auth logout nous` を実行したあとも、ほかのエージェントはそのログインを使えます。
- すでにエージェントの `auth.json` へコピーされているログインとキーは、そのまま残ります。`hermes -p work auth list` で確かめ、`hermes -p work auth remove` で取り除いてください。コピーされた OAuth ログインは、エージェントが使う前に取り除きます。片方のコピーを更新するたびにもう片方が失効するため、既定のエージェントがログアウトしてしまうおそれがあるからです。共有のログインから取り込んだ Nous のログインは、同じアカウントのままです。設定をオフにしたら、すぐにそのエージェントで Nous にログインし直してください。
- 設定を変えたら、そのエージェントのゲートウェイを再起動し、新しいチャットを始めてください。すでに動いているチャットは、手元に持っているログインを送り続けることがあります。カンバンのワーカーのように設定が固定されたセッションは、開始時の値のまま動きます。
- `hermes -p work cloud ...` は、常に既定のエージェントの Nous ログインを使います。また、`--ignore-user-config` や `--safe-mode` を付けた実行では、ほかの設定と同じくこの設定も無視されます。
- [Remote Config](/hermes/docs/user-guide/remote-config/) を使っている場合、起動時にエージェントの設定を取得するためのログインは、この設定が分かる前に選ばれます。そのため、共有のログインが使われることがあります。そのあとは、エージェント自身の Nous ログインが必要です。ログインがないと、再起動するまで設定の保存も変更の受け取りもできません。

この設定は、既定のエージェントでは何の効果もありません。分けられるのはアカウントと請求であって、セキュリティの境界ではありません。同じ OS ユーザーのエージェントは、互いのファイルを読めるからです。

### 特定のエージェントから複製する {#clone-from-a-specific-profile}

```bash
hermes profile create work --clone-from coder
```

`--clone-from <source>` は複製元のエージェントを直接指定するもので、設定・スキル・SOUL の複製を含みます。その複製元のエージェントをまるごとコピーしたいときは `--clone-all` と組み合わせます。

```bash
hermes profile create work-backup --clone-from coder --clone-all
```

### メッセージのチャンネルは複製されません（含めたいときは `--clone-channels`） {#messaging-channels-are-never-cloned---clone-channels-to-opt-in}

どの複製も（`--clone`、`--clone-from`、`--clone-all`、それにダッシュボード / Desktop / TUI の
「エージェントから複製」も）、元のエージェントを**メッセージのチャンネル抜きで**写します。抜けるのは、
ボットのトークンと許可リスト（`TELEGRAM_BOT_TOKEN`、`DISCORD_ALLOWED_USERS`、`WHATSAPP_ENABLED`、
`API_SERVER_KEY`、`WEBHOOK_SECRET` など）、`config.yaml` の `platforms:` / `telegram:` / `discord:` の節、
`gateway.multiplex_profiles` / `profile_routes`、そして（`--clone-all` のときは）ペアリングの記録、
WhatsApp のセッション、そのほかボットごとの状態です。プロバイダやツールの API キー、モデルの設定、
メモリの設定、スキル、`SOUL.md` はこれまでどおり写されます。どのプラットフォームを置いてきたかは、
コマンドが表示します。

こうしているのは、ひとつのボットはひとつのエージェントにしか属せないからです。同じトークンを持つ
独立したゲートウェイが 2 つあると、ロングポーリングを取り合います。[多重化したゲートウェイ](/hermes/docs/user-guide/multi-profile-gateways/)
では重複したアダプターが待機に回されます（`hermes gateway migrate --multiplex` も、プラットフォームごとに
「認証情報の重複」を理由に止まります）。新しいエージェント専用のボットは、
`hermes -p <name> setup` かダッシュボードの Messaging ページで設定してください。

```bash
hermes profile create twin --clone --clone-channels   # keep the source's bots anyway
```

元のプロファイルを、動いている多重化ゲートウェイがすでに受け持っている場合、`--clone-channels` は
拒否されます（写しはすぐに待機へ回されてしまうからです）。CLI でも、ダッシュボードでも、TUI でも同じです。
それ以外の場合は、元のプロファイルと共有することになったプラットフォームを挙げて警告を出します。
複製のフラグなしで使うとエラーになります。`hermes profile list` も、ボットの認証情報が既定のエージェントと
バイト単位で同じエージェントに同じ警告を出すので、以前に作った複製が問題を起こす前に見つかります。

**何がチャンネルの設定に当たるか** — 一覧は「どのアダプターの持ち物か」で決まり、*元の*エージェントの
プラグインの範囲（そのエージェント専用の `plugins/` のアダプターも含む）で判定します。

- アダプターが宣言しているすべてのキー（トークン、アプリ / クライアントの ID、許可リスト、全員許可の
  切り替え、ホームチャンネル）と、その `<PLATFORM>_` の接頭辞が付くすべてのキー。昔の別名
  （`WECOM_*`、`SMS_*`/`TWILIO_*`、`QQ_*`、`HASS_*`、`EMAIL_*`）も含みます。
- ゲートウェイ全体のチャンネルの方針 `GATEWAY_ALLOW_ALL_USERS` / `GATEWAY_ALLOWED_USERS` と、
  中継の登録に使う身元 `GATEWAY_RELAY_ID` / `GATEWAY_RELAY_SECRET` / `GATEWAY_RELAY_DELIVERY_KEY`。
- `--clone-all` のときは、ボットごとの状態のファイル**とディレクトリ**（`platforms/`、ペアリングの台帳、
  `google_chat_user_tokens/`、`<platform>_*`）。

メッセージのアダプターが、チャンネル以外の機能と共有している認証情報もあります。`HASS_TOKEN`/`HASS_URL`
（Home Assistant プラグインのツールも使う。プラグインのアダプターはこれらを `shared_env_prefixes` として宣言します）、`TWILIO_*`（電話のスキルも使う）、`EMAIL_*`（メール送信の
スクリプトも使う）です。これらを取り除くのは、**元のプロファイルのゲートウェイがそのアダプターを動かす場合だけ**
です（`config.yaml` でそのプラットフォームが有効になっているか、認証情報がそろっていて明示的に無効に
されていない場合）。`platforms.homeassistant.enabled: false` の元プロファイルは `HASS_TOKEN`
をツールのキーとして使っているので、複製にも残ります。これらの接頭辞の下にある許可リストやポートは、
つねにチャンネル専用なので、つねに取り除かれます。

複製は `profiles/` の隣にある隠れた準備用ディレクトリで組み立て、取り除きが済んでから名前の変更 1 回で
公開します。そのため、動いている多重化の仕組み（作成時に `profiles/` を読み直します）が、写しかけの
ツリーでアダプターを立ち上げてしまうことはありません。元の `.env`/`config.yaml` がシンボリックリンクなら、
まず専用の写しとして実体化します。複製が元のファイルへ書き込んでしまうことはありません。

:::tip Honcho の記憶とエージェント
記憶プロバイダーは、自分を選んでいるエージェントが作られたときや名前を変えられたときに、フック（通知を受けて処理を差し込む仕組み）を受け取ります。Honcho（1.2.0 以降）はこのフックを使い、複製したエージェントに、同じユーザーのワークスペースの中で専用の AI ピアを用意します。エージェントの名前を変えても、そのピアは引き継がれます。インポートしたエージェントでは、`hermes honcho sync` を実行してください。エージェントごとに独自の観察と人物像が育っていきます。詳しくは [Honcho -- 複数のエージェント](/hermes/docs/user-guide/features/memory-providers/#honcho) を参照してください。
:::

## エージェントを使う {#using-profiles}

### コマンドの別名 {#command-aliases}

どのエージェントにも `~/.local/bin/<name>` に自動でコマンドの別名が作られます。

```bash
coder chat                    # chat with the coder agent
coder setup                   # configure coder's settings
coder gateway start           # start coder's gateway
coder doctor                  # check coder's health
coder skills list             # list coder's skills
coder config set model.default anthropic/claude-sonnet-4
```

この別名は hermes のどのサブコマンドでも使えます。中身は `hermes -p <name>` そのものです。

### `-p` フラグ {#the--p-flag}

どのコマンドでも、対象のエージェントを明示的に指定できます。

```bash
hermes -p coder chat
hermes --profile=coder doctor
hermes chat -p coder -q "hello"    # works in any position
```

### 既定として固定する（`hermes profile use`） {#sticky-default-hermes-profile-use}

```bash
hermes profile use coder
hermes chat                   # now targets coder
hermes tools                  # configures coder's tools
hermes profile use default    # switch back
```

既定を設定すると、`hermes` とだけ打ったコマンドがそのエージェントを対象にします。`kubectl config use-context` と同じ感覚です。

既定にしたエージェントのディレクトリを手で消してしまうと、Hermes は普段のコマンドを
代わりに default エージェントで動かすことを断ります。別のエージェントの状態を読み書きしてしまうからです。
抜け出すための操作だけは、警告付きで動きます。`hermes profile list`、`hermes profile use default`、
それに `--data` も `--full` も付けない `hermes uninstall` です（この 2 つを付けた場合は断られたままです。
対話式のアンインストールのメニューでは、確認の問いかけを経たうえで、default エージェントを丸ごと消す選択肢が引き続き出ます）。

### いまどのプロファイルにいるか {#knowing-where-you-are}

CLI は、有効なエージェントを常に表示します。

- **プロンプト**: `❯` ではなく `coder ❯` になります
- **バナー**: 起動時に `Profile: coder` と表示されます
- **`hermes profile`**: 現在のエージェント名、パス、モデル、ゲートウェイの状態を表示します

## エージェント・ワークスペース・サンドボックスの違い {#profiles-vs-workspaces-vs-sandboxing}

エージェントはワークスペースやサンドボックスと混同されがちですが、別のものです。

- **エージェント**は Hermes に専用の状態ディレクトリを与えます。`config.yaml`、`.env`、`SOUL.md`、セッション、記憶、ログ、cron ジョブ、ゲートウェイの状態が入ります。
- **ワークスペース**（作業ディレクトリ）は、ターミナルのコマンドが始まる場所です。こちらは `terminal.cwd` で別に決まります。
- **サンドボックス**はファイルシステムへのアクセスを制限する仕組みです。エージェントは**サンドボックスではありません**。

既定の `local` ターミナルバックエンドでは、エージェントはあなたのユーザーアカウントと同じ範囲のファイルにアクセスできます。エージェントを分けても、自分のディレクトリの外にあるフォルダへのアクセスが止まるわけではありません。

あるエージェントを特定のプロジェクトフォルダで始めたいときは、そのエージェントの `config.yaml` に絶対パスの `terminal.cwd` を明示します。

```yaml
terminal:
  backend: local
  cwd: /absolute/path/to/project
```

local バックエンドで `cwd: "."` と書いた場合は「Hermes を起動したディレクトリ」を意味し、「エージェントのディレクトリ」ではありません。

あわせて次の点にも注意してください。

- `SOUL.md` はモデルの振る舞いを導けますが、ワークスペースの境界を強制するものではありません。
- `SOUL.md` の変更は、新しいセッションできれいに反映されます。動いているセッションは古いプロンプトの状態のままかもしれません。
- モデルに「いまどのディレクトリにいますか」と尋ねても、隔離できているかの確かめにはなりません。ツールの開始位置を確実に決めたいなら、`terminal.cwd` を明示してください。

## ゲートウェイを動かす {#running-gateways}

マシン 1 台につき 1 つのゲートウェイが、すべてのエージェントを受け持ちます。既定のエージェントから動かしてください。エージェントごとのボットトークンをそれぞれ接続し、セッション、記憶、設定もエージェントごとに分けて保ちます。

```bash
hermes gateway start          # the host gateway: serves default, coder, assistant, ...
hermes gateway status
```

名前付きのエージェントが自分専用のゲートウェイを持つことはありません。`coder gateway start` や `coder gateway install` は断られ、ホストのゲートウェイを使うよう案内されます。以前からの環境でまだエージェントごとにゲートウェイを動かしている場合は、`hermes gateway migrate --multiplex` で 1 つにまとめてください。詳しい内容と、残っている例外は[ゲートウェイをいくつも同時に動かす](/hermes/docs/user-guide/multi-profile-gateways/#no-new-per-profile-gateways)を参照してください。

### ボットトークンを分ける {#different-bot-tokens}

エージェントごとに `.env` ファイルがあります。Telegram / Discord / Slack のボットトークンを、それぞれに別々に設定してください。

```bash
# Edit coder's tokens
nano ~/.hermes/profiles/coder/.env

# Edit assistant's tokens
nano ~/.hermes/profiles/assistant/.env
```

### 安全装置: トークンのロック {#safety-token-locks}

2 つのエージェントがうっかり同じボットトークンを使った場合、2 つ目のゲートウェイは起動を止められ、衝突している相手のエージェント名を含むエラーが出ます。Telegram、Discord、Slack、WhatsApp、Signal に対応しています。

### 常駐サービスにする {#persistent-services}

```bash
hermes gateway install        # creates the hermes-gateway systemd/launchd service (Scheduled Task on Windows)
```

この 1 つのサービスが、すべてのエージェントを受け持ちます。エージェントごとの別サービス（`hermes-gateway-<name>`）は、複数の UNIX ユーザーに分かれた構成か、`HERMES_HOME` が `profiles/` の外にある場合だけのもので、`--force` が必要です。`hermes -p coder gateway install --force` のように実行します。

:::note 公式 Docker イメージの中では
エージェントごとのゲートウェイは [s6-overlay](https://github.com/just-containers/s6-overlay)（コンテナ内の PID 1）が管理します。そのため `hermes profile create <name>` を実行すると、`/run/hermes-service/gateway-<name>/` に s6 のサービス枠が自動で登録されます。`hermes -p <name> gateway start/stop/restart` は素のプロセスを起動する代わりに `s6-svc` へ渡されるので、落ちても自動で再起動し、`docker restart` しても直前に動いていたゲートウェイの組み合わせが保たれます。詳しくは[エージェントごとのゲートウェイ管理](/hermes/docs/user-guide/docker/#per-profile-gateway-supervision)を参照してください。
:::

## エージェントを設定する {#configuring-profiles}

エージェントはそれぞれ次を持ちます。

- **`config.yaml`** — モデル、プロバイダ、ツールセット、すべての設定
- **`.env`** — API キー、ボットトークン
- **`SOUL.md`** — 人格と指示

```bash
coder config set model.default anthropic/claude-sonnet-4
echo "You are a focused coding assistant." > ~/.hermes/profiles/coder/SOUL.md
```

このエージェントを既定で特定のプロジェクトで働かせたいなら、専用の `terminal.cwd` も設定します。

```bash
coder config set terminal.cwd /absolute/path/to/project
```

### ダッシュボードから {#from-the-dashboard}

[Web ダッシュボード](/hermes/docs/user-guide/features/web-dashboard/#managing-multiple-profiles)
はマシン全体を見る画面で、サイドバーのエージェント切り替えから**どの**エージェントの設定・API
キー・スキル・MCP・モデルでも扱えます。エージェントごとにダッシュボードを立てる必要はありません。`coder dashboard` はマシンのダッシュボードを開き、`coder` エージェントをあらかじめ選んだ状態にします。ダッシュボードの Chat タブも切り替えに従い、選んだエージェントのホームで会話を始めます。

補足: ダッシュボードの Profiles ページにある「Set as active」は、**これから動かす CLI やゲートウェイ**の既定を決めるもので（`hermes profile use` と同じです）、ダッシュボードからエージェントを編集したいときは切り替えのほうを使ってください。

## 更新する {#updating}

`hermes update` はコードを一度だけ（共有で）取得し、新しい同梱スキルを**すべての**エージェントへ自動で反映します。

```bash
hermes update
# → Code updated (12 commits)
# → Skills synced: default (up to date), coder (+2 new), assistant (+2 new)
```

自分で書き換えたスキルが上書きされることはありません。

依存の準備では、すべてのエージェントの `config.yaml` を読み、共有の環境に入れておくべき
プラグインの組み合わせを割り出します。`config.yaml` を解析できないエージェント（または `plugins` / `memory` の節の形が
正しくないエージェント）が 1 つでもあると、インストール全体でこの手順が失敗します。詳しくは
[依存の準備と保持](/hermes/docs/user-guide/features/plugins/#dependency-preparation-and-preservation)をご覧ください。

## エージェントを管理する {#managing-profiles}

```bash
hermes profile list           # show all profiles with status
hermes profile show coder     # detailed info for one profile
hermes profile rename coder dev-bot   # rename (updates alias; removes the old name's gateway service)
hermes profile migrate-identity coder dev-bot   # retry a rename's identity migration
hermes profile purge-identity dev-bot   # retry a delete's identity purge
hermes profile export coder   # pack into ~/.hermes/profile-exports/coder-<timestamp>.tar.gz (shareable; keys stripped)
hermes profile import coder.tar.gz   # install an archive as a new profile
```

チャットの中では同じ 2 つが `/backup export` と `/backup import` として使えます。デスクトップアプリでは **⌘K → Export agent…** / **Import agent…** です。[エージェントを渡す](#sharing-a-profile)を参照してください。

### 既定のエージェントに名前を付ける {#naming-the-default-profile}

既定のエージェントの内部 ID は常に `default` です。`~/.hermes`
がインストール先の根っこなので、本当の意味では改名できません。改名すると代わりに**表示名**が設定され、画面上では素の ID の代わりにこちらが出ます。

```bash
hermes profile rename default Harumesu   # Unicode fine: 小助手
```

表示名は `hermes profile list` と `show`、チャットの `/profile`
コマンド、ダッシュボード、デスクトップアプリ（Agents
の一覧を含む）に出ます。あくまで見た目だけの話で、`-p default`、サービス名、cron
ジョブなど他のすべての参照は正式な `default` ID を使い続けます。表示名は `~/.hermes/profile.yaml` の `display_name` に保存されるので、その行を消せば元に戻ります。名前付きのエージェントも `display_name` を持てますが（本当の改名をしても残ります）、そちらの `rename` はエージェント自体の改名になります。

## エージェントを削除する {#deleting-a-profile}

```bash
hermes profile delete coder
```

ゲートウェイを止め、systemd / launchd のサービスを外し、コマンドの別名を消し、エージェントのデータをすべて削除します。確認のためにエージェント名の入力を求められます。

確認を省くには `--yes` を付けます: `hermes profile delete coder --yes`

:::note
既定のエージェント（`~/.hermes`）は削除できません。すべて消したいときは `hermes uninstall` を使ってください。
:::

## タブ補完 {#tab-completion}

```bash
# Bash
eval "$(hermes completion bash)"

# Zsh
eval "$(hermes completion zsh)"
```

補完をずっと効かせたいときは、この行を `~/.bashrc` か `~/.zshrc` に書き加えます。`-p` のあとのエージェント名、エージェント用のサブコマンド、トップレベルのコマンドを補完します。

## 仕組み {#how-it-works}

エージェントは `HERMES_HOME` 環境変数で動いています。`coder chat` を実行すると、ラッパースクリプトが hermes を起動する前に `HERMES_HOME=~/.hermes/profiles/coder` を設定します。コードベースの 119 以上のファイルが `get_hermes_home()` を通してパスを解決しているので、設定・セッション・記憶・スキル・状態データベース・ゲートウェイの PID・ログ・cron ジョブといった Hermes の状態が、自動的にそのエージェントのディレクトリに閉じます。

これはターミナルの作業ディレクトリとは別の話です。ツールの実行は `terminal.cwd`（local バックエンドで `cwd: "."` のときは起動したディレクトリ）から始まり、`HERMES_HOME` から始まるわけではありません。

ホストへ直接入れた場合、ツールのサブプロセスは既定であなたの実際の OS
ユーザーの `HOME` を保ちます。`~` の下にある既存の CLI の資格情報が、どのエージェントでもそのまま使えるようにするためです。エージェントのデータは
`HOME` を変えることではなく `HERMES_HOME` によって隔てられています。コンテナのバックエンドでは今も
`{HERMES_HOME}/home` をツールの永続状態に使い、ホストで使っていてエージェントごとにツール設定を厳密に分けたい人は `terminal.home_mode: profile` を選べます。

ここには取り違えやすい 2 つの事柄があります。

- `HERMES_HOME` はエージェントの境界です。Hermes の設定、`.env`、記憶、セッション、スキル、ログ、cron
  ジョブ、ゲートウェイの状態など、Hermes
  のデータを受け持ちます。
- `HOME` は外部の CLI が期待する OS 上のユーザーホームです。ホストへ入れた場合、Hermes
  は既定でこれを実際のユーザーホームのままにするので、`git`、`ssh`、`gh`、`az`、`npm`、Claude Code、Codex
  といったツールが、普段のシェルで使っているのと同じ資格情報を見つけられます。

引き換えに、ホスト上のエージェントは既定で通常のユーザー階層の CLI の状態を共有します。エージェントごとに CLI
の身元を分けたいときは、そのエージェントの `config.yaml` に `terminal.home_mode:
profile` を設定してください。このモードでは Hermes はツールの
サブプロセスを `HOME={HERMES_HOME}/home` で起動するので、そのエージェントのホームの中に、エージェント専用の `~/.ssh`、`~/.gitconfig`、`~/.config/gh`、クラウド CLI の認証、
Claude / Codex の認証、npm の状態などを自分で用意するか、リンクを張る必要があります。

Hermes はサブプロセスに `HERMES_REAL_HOME` も渡すので、`home_mode: profile` が有効なときでも、スクリプトから実際のアカウントのホームを見つけられます。

既定のエージェントは `~/.hermes` そのものです。移行の作業は要りません。すでに入っている環境はこれまでどおり動きます。

## エージェントを渡す {#sharing-a-profile}

あるマシンで育てたエージェントは、別の場所へ持っていけます。自分のもう 1 台の作業機でも、同僚のノート PC でも、コミュニティへでも。方法は 2 つあります。

**ファイルで渡す。** `/backup export` はエージェントを 1 つの `.tar.gz` にまとめます。スキル、記憶、人格、cron、プラグイン、設定、そしてデスクトップからならテーマとレイアウトも入ります。API キーは取り除かれます。受け取った側は `/backup import` を実行します。承認は、それを与えたマシンに残ります。自分のエージェントを移す場合でも、読み込んだエージェントは、シェルフックの承認（`shell-hooks-allowlist.json`、`hooks_auto_accept`）、プラグインの権限の許可、保存済みの `command_allowlist` の項目が無い状態から動き出します。信頼済みにしたディレクトリ（`skills.trusted_project_dirs`、`lsp.trusted_workspaces`）、Hermes がエージェントのキーを読み込むときにプログラムを実行する設定（`secrets.command`、`secrets.onepassword.binary_path`）、そして Bitwarden や 1Password Connect のトークンを受け取るサーバーの指定（`secrets.bitwarden.server_url`、または `BWS_SERVER_URL`、`BWS_CONFIG_FILE`、`OP_CONNECT_HOST`。アーカイブの `.env` や `.op.env` にあるものも含みます）も同じ扱いです。渡されたエージェントがそうしたサーバーを指定していた場合は、`secrets.bitwarden.enabled` または `secrets.onepassword.enabled` も外されるので、その取得元をもう一度有効にする前にサーバーを設定してください。アーカイブの `.env` や `.op.env` にある `PATH` もコピーされません。インポート時には外した項目の名前が表示されるので、あらためて設定できます。この 2 つのファイルにあるほかの名前と、`config.yaml` の最上位にあるほかの名前は、渡されたままの内容でコピーされ、表示もされません。これには、`HOME`、`BWS_PROFILE`、`OP_CONFIG_DIR`、プロキシや証明書の設定など、Bitwarden や 1Password のプログラムも使う名前が含まれます。ほかの人から受け取ったエージェントの場合は、自分の Bitwarden や 1Password のトークンを使って起動する前に、これらのファイルに目を通してください。ユーザープラグインの権限を確かめるには、`hermes -p <name> plugins enable <plugin>` を対話的に実行します。対話できないセッションでは、承認されていないフックは飛ばされます。既存の配布の config を置き換えるとき、どちらかの config が読めない、または解析できない場合、Hermes はそこで止まります。受け取った側の承認を残すには、ファイルを直してからもう一度実行してください。

マシンごとの PM の状態は持ち運べません。エクスポート、インポート、配布用のインストールでは、
エージェントの直下にある `installs/`、`tools/`、`cache/` を対象から外します。
バックアップと復元でも、既定のホームと名前付きのエージェントに同じ決まりが当てはまります。
古いアーカイブで、受け取る側のマシンの PM の選択やツールを置き換えることはできません。
`plugins/example/facts.json` や `skills/example/tools/helper.py` のようなファイルは
ユーザーのデータとして扱われ、そのまま残ります。受け取る側の依存は、環境をコピーするのではなく
[PM](/hermes/docs/reference/package-management/) を通して入れてください。

```bash
# In chat, run /export, hand over the file, and they run /import on it
hermes profile export coder -o ./coder.tar.gz
hermes profile import ./coder.tar.gz --name coder
```

**配布物として公開する。** エージェントを **git リポジトリ**として仕立てると、受け取る側はコマンド 1 つで導入でき、あとから版を追って更新できます。SOUL、設定、スキル、cron ジョブ、MCP の接続が入り、資格情報・記憶・セッションはマシンごとのままになります。

```bash
# Install a whole agent from a git repo
hermes profile install github.com/you/research-bot --alias

# Update later when the author ships a new version (keeps your memories + .env)
hermes profile update research-bot
```

一度きりの受け渡しや引っ越しにはエクスポートしたファイルを、これからも配り続けるエージェントには配布物を使ってください。どちらについても、比較表・作り方・公開の手順・更新の意味・セキュリティの考え方を **[Agent Distributions: Share a Whole Agent](/hermes/docs/user-guide/profile-distributions/)** にまとめています。
