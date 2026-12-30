---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Hermes Agent の設定"
description: "config.yaml、プロバイダー、モデル、API キーなど、Hermes Agent の設定方法"
upstream_path: user-guide/configuration.mdx
upstream_blob: 3afeebb7f2c748b70af90b1d377a2802f07e4c95
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/configuration
---

# Hermes Agent の設定 {#hermes-agent-configuration}

このページの Python の依存関係のコマンドは、
[PM で準備したソースのチェックアウト](/hermes/docs/reference/package-management/#developer-workflow)で実行する前提です。
依存関係を変えたら、チェックアウトを有効化し直して Hermes を再起動してください。

設定はすべて `~/.hermes/` ディレクトリにまとまっているので、すぐに開けます。

:::tip 動く `config.yaml` をいちばん手早く用意する方法
`hermes setup --portal` を実行します。OAuth を1回通すだけで、モデルのプロバイダーと Tool Gateway の4つのツールがそろい、YAML を手で書く必要はありません。Portal の購読者は、トークン単位で課金されるプロバイダーの料金も10%引きになります。詳しくは [Nous Portal](/hermes/docs/integrations/nous-portal/) を参照してください。
:::

復旧、表示、ツール、診断の既定値については、[詳細設定](/hermes/docs/reference/advanced-settings/) を参照してください。

## ディレクトリ構成 {#directory-structure}

```text
~/.hermes/
├── config.yaml     # Settings (model, terminal, TTS, compression, etc.)
├── .env            # API keys and secrets
├── auth.json       # OAuth provider credentials (Nous Portal, etc.)
├── SOUL.md         # Primary agent identity (slot #1 in system prompt)
├── memories/       # Persistent memory (MEMORY.md, USER.md)
├── skills/         # Agent-created skills (managed via skill_manage tool)
├── cron/           # Scheduled jobs
├── sessions/       # Gateway sessions
└── logs/           # Logs (errors.log, gateway.log — secrets auto-redacted)
```

## 設定の管理 {#managing-configuration}

どの設定にも既定値があります。[すべての設定](/hermes/docs/reference/settings/) に、それぞれの設定の既定値と、上書きできる場所をまとめています。

```bash
hermes config              # View current configuration
hermes config edit         # Open config.yaml in your editor
hermes config get KEY      # Print a resolved value
hermes config set KEY VAL  # Set a specific value
hermes config unset KEY    # Remove a user-set value
hermes config check        # Check for missing options and stale saved selections
hermes config migrate      # Interactively add missing options

# Examples:
hermes config get model
hermes config set model anthropic/claude-opus-4
hermes config set terminal.backend docker
hermes config unset terminal.backend
hermes config set OPENROUTER_API_KEY sk-or-...  # Saves to .env
```

:::tip
`hermes config set` コマンドは、値を適切なファイルへ自動で振り分けます。`UPPER_SNAKE` 形式の名前（`OPENROUTER_API_KEY`、`DISCORD_HOME_CHANNEL`、`TELEGRAM_GROUP_ALLOWED_USERS`、`HERMES_TIMEZONE` など）はどれも環境変数として扱われ、`.env` に保存されます。`config.yaml` に保存されることはありません。ドット区切りの設定は `config.yaml` に入ります。それ以外の `UPPER_SNAKE` 形式の名前も、そのまま `.env` に保存されます（プラグインやスキルが使えるよう、プロセスの環境変数として渡されます）。環境変数の書き込み処理が持つ拒否リストに載っている名前（`HERMES_YOLO_MODE`、`PATH` など）は拒否されます。既知のキーを誤ったプレフィックスの下に書いた場合（`discord.foo` 自体が既知のキーであるときの `gateway.discord.foo` など）は、何も書き込まれないうちに「もしかして」の候補を添えて拒否されます。それでも書き込むには `--force` を付けてください。既知のセクションの下にある、それ以外の未知のパス（`agent.max_turnz` のような打ち間違いや、実行時に読まれるものの既定値が登録されていないキー）は、「もしかして」の通知を添えたうえで書き込まれます。スキーマだけでは、この2つを見分けられないためです。そうしたパスに `hermes config get` を実行すると、ファイルに書かれた値とあわせて、Hermes がその値を読まない可能性があるという通知を stderr に出します。そのため、消し忘れたキーが、実際に効いている設定のように気づかれないまま紛れ込むことはありません。
:::

## 設定の優先順位 {#configuration-precedence}

設定は次の順で解決されます（上ほど優先されます）。

1. **CLI 引数** — たとえば `hermes chat --model anthropic/claude-sonnet-4`（その呼び出しだけの上書き）
2. **`~/.hermes/config.yaml`** — シークレット以外のすべての設定を書く、メインの設定ファイル
3. **`~/.hermes/.env`** — 環境変数のフォールバック先。シークレット（API キー、トークン、パスワード）には**必須**
4. **組み込みの既定値** — ほかに何も設定されていないときに使う、コードに組み込まれた安全な既定値

:::info 目安
シークレット（API キー、ボットトークン、パスワード）は `.env` に書きます。それ以外のすべて（モデル、ターミナルバックエンド、圧縮の設定、記憶の上限、ツールセット）は `config.yaml` に書きます。両方に設定がある場合、シークレット以外の設定では `config.yaml` が優先されます。
:::

### Hermes が書き込む認証情報 {#credentials-written-by-hermes}

Hermes 自身が設定項目の認証情報を書き込むときは、値はエージェントの `.env` に保存され、`config.yaml` にはその値への参照だけが書かれます。対象になるのは、次の項目に対する `hermes config set`、ダッシュボードや Desktop のモデルと補助モデル（auxiliary）の選択画面、そして `hermes model` のカスタムエンドポイントと補助モデルの設定手順です。

| 項目 | `.env` での保存名 | `config.yaml` に書かれる内容 |
|---|---|---|
| `model.api_key`（`hermes config set`） | `HERMES_MODEL_API_KEY` | `${HERMES_MODEL_API_KEY}` |
| ダッシュボードで選んだカスタムエンドポイントの `model.api_key` | `HERMES_CUSTOM_<HOST>[_<PORT>][_<PATH>]_<HASH>_API_KEY` | `${...}` |
| `auxiliary.<task>.api_key` | `AUXILIARY_<TASK>_API_KEY` | `${AUXILIARY_<TASK>_API_KEY}` |
| `delegation.api_key` | `HERMES_DELEGATION_API_KEY` | `${HERMES_DELEGATION_API_KEY}` |
| 新しく追加した `custom_providers` の項目 | `HERMES_CUSTOM_<HOST>[_<PORT>][_<PATH>]_<HASH>_API_KEY` | `key_env: <that name>` |
| `custom_providers.<N>.api_key`（`hermes config set`） | その項目の `HERMES_CUSTOM_..._API_KEY`（`base_url` のない項目では、項目の名前を使って `HERMES_PROVIDER_<NAME>_<HASH>_API_KEY` になります） | `${...}` |
| `providers.<name>.api_key`（`hermes config set`）、ダッシュボードの Custom Endpoints の項目 | `HERMES_PROVIDER_<NAME>_<HASH>_API_KEY` | `${...}` |

パスの部分が付くのは、それが `/v1` 以外のときだけです。すべて小文字ではないプラグインのタスクキー（`My_Task`）にも `_<HASH>` が付くので、`my_task` と同じ変数を共有することはありません。`<HASH>` は、エンドポイントの URL（またはプロバイダー名）そのものから求めた16進数8文字です。そのため、`my-host.com` と `my.host.com` のように名前の似たエンドポイントが同じ変数を共有することはありません。`config.yaml` にある別のエンドポイントがすでに読んでいる変数を、異なるキーで上書きしようとすると、Hermes は拒否します。参照の形で入力した値（`hermes config set model.api_key '${MY_KEY}'`）は、入力したとおりに保存されます。これらの変数は、`env_passthrough` に挙げられていても、`inherit_credentials` がオンになっていても、ターミナルやサブプロセスの環境からは必ず取り除かれます。ホスト間で `.env` を共有しないリモートの設定バックエンドを使っている場合は、値は渡されたとおりに保存されます。

動いているゲートウェイは、ターンの始めごとに `.env` を読み直すので、新しく保存したキーは再起動しなくても次のメッセージから使われます。起動時にだけ `.env` を読み、ゲートウェイのターンで動いているわけではないプロセスは、`/reload` か再起動のあとでキーを読み込みます。それまでの間は、キーを保存したばかりの補助タスクが、展開されていない `${VAR}` という文字列をそのままキーとして送ってしまいます。

`config.yaml` にすでに直接書かれている認証情報もそのまま使え、自動で移されることはありませんが、おすすめはしません。`hermes config set <field> <value>` を実行すると、1つずつ手作業で移せます。このコマンドは、値を参照の形に書き換えます。

:::tip 組織での運用
管理者は、システムレベルの管理用ディレクトリを使って、一般ユーザーが
上書きできない設定値やシークレットの値を固定できます。詳しくは
[管理者による適用範囲](/hermes/docs/user-guide/managed-scope/) を参照してください。
:::

## 実行時の制限 {#runtime-limits}

長時間動き続ける Hermes のサーバー系のプロセス（ゲートウェイや
`hermes serve --isolated` を含む）は、OS が対応していれば、設定された `RLIMIT_NOFILE` のソフトリミットを
起動時に適用します。

```yaml
runtime:
  nofile_soft_limit: 4096
```

既定値は `4096` です。Hermes は目標値を OS のハードリミット以下に収め、
すでにそれより高いソフトリミットを持つプロセスの値を下げることはありません。この調整を無効にするには、
値を `0`、`false`、`null` のいずれかにします。Windows や、
リミットを変更できないサンドボックスでは、
リミットを変えずにそのまま起動を続けます。

glibc を使う Linux では、ゲートウェイ、`hermes serve`、`hermes dashboard` は、プロセスが作れる
malloc アリーナの数にも上限を設けます。

```yaml
runtime:
  malloc_arena_max: 4
```

上限を設けないと、glibc は新しいスレッドごとに専用のアリーナを割り当て（CPU コア1つにつき最大8個）、
各アリーナで解放されたページも手放さずに持ち続けます。そのため、短時間で終わるワーカースレッドを
大量に使う長時間稼働のゲートウェイは、解放済みなのに OS へ返されないメモリを数百 MB も抱え込むことになります。
この上限は、サーバーがスレッドを1つも起動しないうちに起動時に設定され、
Hermes のサーバープロセス自体にだけ適用されます。そこから実行するコマンド（ターミナルのツール、
MCP サーバー、ビルド）は glibc の既定のままです。`MALLOC_ARENA_MAX`（または
`GLIBC_TUNABLES=glibc.malloc.arena_max=…`）を明示的に指定した場合は、起動前に export したものでも、
エージェントの `.env` に書いたものでも、そちらが優先されます。glibc の既定のままにするには、値を `0`、`false`、`null` のいずれかにします。
ほかのプラットフォームでは、この設定は無視されます。

### 非常用のディスク予備領域 {#emergency-disk-reserve}

ディスクが完全にいっぱいになると、Hermes はセッションの保存もログの書き込みもできず、起動すらできなくなります。
すると、空きを作るためのコマンドも実行できません。復旧できる状態を保つため、ゲートウェイは
Hermes のルートディレクトリに、実データの入った小さなファイル `.disk_reserve` を置いておきます。

```yaml
runtime:
  disk_reserve_mb: 16
```

コマンドの起動時、セッションの書き込みに失敗したとき、またはゲートウェイの定期処理のときに
ディスクがいっぱいだと分かると、Hermes はこのファイルを削除してその旨を知らせ、空いた領域で動作を続けます。
この領域は、起動し、何が起きたかを記録し、片づけをするには足りますが、作業を続けるには足りません。早めに空きを作ってください。
`hermes worktree prune --emergency` を使うと、Hermes 自身が使っている領域を回収できます
（[Git Worktrees](/hermes/docs/user-guide/git-worktrees/#emergency-reclaim-on-a-full-disk) を参照）。

予備領域を書き込むのは、そのサイズの16倍以上の空きがある間だけです。そのため、予備領域が容量不足の原因になることはなく、
実際に空きができるまで作り直されることもありません。予備領域は Hermes のルートごとに1つで、
すべてのプロファイルが共有するので、値はルートのプロファイルの `config.yaml` から読み込みます。
`hermes backup` と `hermes profile create --clone-all` の対象には含まれません。予備領域を持たないようにするには、`0`、
`false`、`null` のいずれかを設定します。スナップショットを使うファイルシステム（APFS のローカルの Time Machine
スナップショット、btrfs、ZFS）では、スナップショットがまだ参照しているファイルを削除しても空きは増えないため、
予備領域は役に立ちません。

画面には表示されたものの Hermes が保存できなかった返答には、CLI、TUI、デスクトップアプリで、その下に
注意書き（「This reply was not saved…」）が付きます。チャットはその実行が終わるまで返答の内容を覚えていますが、
保存されたセッションには含まれません。そのため、終了時のまとめに、そのセッションの `--resume` コマンドは表示されません。
再開しても、その返答が抜けた会話に戻ってしまうからです。

## データベースの設定 {#database-settings}

`database:` セクションでは、Hermes が SQLite の状態データベース
（`state.db`）をどう開くかを設定します。このデータベースには、セッション、メッセージ、ゲートウェイの経路情報が保存されます。

```yaml
database:
  # Journal mode for state.db: wal (default) or delete.
  # Use delete on filesystems where WAL is unsafe (network mounts). On
  # virtiofs/9p bind mounts (Docker Desktop, Podman on macOS, OrbStack)
  # Hermes detects the mount and creates fresh databases in delete mode
  # automatically. On Linux NFS/CIFS/SMB/sshfs mounts, a fresh database
  # also starts in delete mode unless this key is set (set `wal` to force
  # WAL there). Note: an existing on-disk WAL database is never
  # live-downgraded — Hermes keeps WAL and logs a warning telling you the
  # configured delete did not apply (or that the WAL database sits on a
  # cross-VM or network mount). To convert an existing database, stop
  # every process using it and run
  # `hermes sessions set-journal-mode delete` (see Sessions).
  journal_mode: wal

  # Durability level for every state.db connection: OFF, NORMAL, FULL,
  # EXTRA (or 0-3). Unset leaves SQLite's compile-time default, which
  # differs between interpreter builds. On macOS this is a floor, not a
  # pin: values below FULL are refused to protect against Darwin fsync
  # reordering; EXTRA is honored.
  # synchronous: FULL

  # Optional WAL sizing pragmas (integers). Unset = SQLite defaults.
  # wal_autocheckpoint: 1000     # pages between automatic checkpoints
  # journal_size_limit: 67108864 # cap the WAL/journal size in bytes
```

既存のデータベースのディスク上のジャーナルモードが、開いた時点で知らないうちに WAL へ
切り替わった場合（たとえば運用者が手作業で `delete` に変換していたデータベース）も、
Hermes は警告を出し（プロセスごと、データベースごとに1回）、その選択を固定する設定として
`database.journal_mode` を示します。逆方向の切り替えが自動で起きることはありません。
すでに WAL モードになっているデータベースは、`journal_mode: delete` を設定しても稼働中に
ダウングレードされません（接続が開いたままダウングレードすると、データベースが壊れるおそれがあるためです）。
そのエージェントの Hermes プロセスをすべて止めて
`hermes sessions set-journal-mode delete` を実行するまで、`hermes doctor` は
`<db> is in WAL mode despite database.journal_mode=delete` という警告を出し続けます
（このコマンドは、まだ何かがファイルを開いている間は実行を拒み、変換後のヘッダーを検証します）。
その警告の下には、いまデータベースを開いているプロセス（`<db> is held by PID <n> (<command>)`）も
表示されるので、何を止めればよいかがわかります。開いているプロセスの走査が一部しかできないときや
走査できないときは、問題なしとは表示せず、`cannot prove the database is quiet` と表示します。

## 環境変数の展開 {#environment-variable-substitution}

`config.yaml` の中では、`${VAR_NAME}` という書き方で環境変数を参照できます。

```yaml
auxiliary:
  vision:
    api_key: ${GOOGLE_API_KEY}
    base_url: ${CUSTOM_VISION_URL}

delegation:
  api_key: ${DELEGATION_KEY}
```

1つの値に複数の参照を書くこともできます（例: `url: "${HOST}:${PORT}"`）。参照した変数が設定されていない場合、プレースホルダーは書いたとおりに残り（`${UNDEFINED_VAR}` はそのままになります）、警告がログに記録されます。波括弧のない `$VAR` は展開されません。

設定の値全体が1つの参照だけでできている場合、その値は設定の型に合わせて扱われます。たとえば `MY_CHECKPOINTS=false` なら、`checkpoints.enabled: ${MY_CHECKPOINTS}` は無効になります。数値も同じように扱われ、リストは JSON で書きます（`MY_DENY='["*curl*"]'`）。`providers` のようなマッピングの中では、個々の値ごとに参照を書いてください。その設定の型に合わない文字列は、文字列のまま残ります。

[複数のエージェントを多重化したゲートウェイ](/hermes/docs/user-guide/multi-profile-gateways/) では、エージェントの `config.yaml` にある参照は、共有のプロセス環境ではなく**そのエージェント自身の** `.env`（そのエージェントのシークレットの範囲）をもとに解決されます。たとえばエージェント B にある `${MATRIX_ACCESS_TOKEN}` は、B 自身がその変数を定義していない限り未解決のまま残ります（書いたとおりに残り、警告がログに記録されます）。これは、マルチプレクサーの中で B の設定が読み込まれるすべての場面に当てはまります。ゲートウェイで振り分けられたターン、B のアダプターの起動、B の cron ジョブのどれでも同じです。単一エージェントでの実行は変わりません。全項目は [エージェントごとに切り離されるもの](/hermes/docs/user-guide/multi-profile-gateways/#what-is-isolated-per-profile) を参照してください。

ゲートウェイが受け持つローカルの `hermes chat` / TUI のセッションでは、こうした参照と `provider_routing`、`prefill_messages_file` は、ゲートウェイがセッションを作るときに、そのエージェントのその時点の `config.yaml` と `.env` から解決されます。これらを書き換えると、ゲートウェイを再起動しなくても次に作る新しいセッションから反映され、開いているセッションは作られた時点の値を使い続けます。ゲートウェイを再起動しても、読み直されるわけではありません。再起動のあとに復元されたセッションは、一緒に保存されていた振り分けの設定と prefill のパスをそのまま使い、prefill ファイルの中身は、最初に必要になったときに、その保存されたパスから読み直します。ゲートウェイを起動したときのエージェントでは、`.env` から消した変数も、ゲートウェイの起動時に読み込んだ値に解決され続けます。見つからないときはプロセスの環境変数へ戻って探すからです。消した変数を使わせないようにするには、ゲートウェイを再起動してください。

Cursor 形式の SecretRef の書き方も使えます。`${env:VAR_NAME}` は `${VAR_NAME}` とまったく同じように解決されます（`env:` というプレフィックスは取り除かれます）。そのため、Cursor や Claude の設定からコピーした MCP やプロバイダーの設定例は、`config.yaml` でも `mcp_servers` ブロックでも、書き換えずにそのまま使えます。それ以外の SecretRef の参照元（`${file:...}`、`${vault:...}`、`${bitwarden:...}`）は、その場では解決**されません**。外部のシークレット用バックエンドは、起動時に `secrets:` ブロックを通じて値を環境変数に注入するので、代わりに `${env:NAME}` の形で参照してください。未知のプレフィックスは1回だけ警告を出し、書いたとおりに残ります。

AI プロバイダーの設定（OpenRouter、Anthropic、カスタムエンドポイント、セルフホストの LLM、フォールバックモデルなど）については、[AI プロバイダー](/hermes/docs/integrations/providers/) を参照してください。

### プロバイダーのタイムアウト {#provider-timeouts}

プロバイダー全体のリクエストタイムアウトは `providers.<id>.request_timeout_seconds` で設定でき、モデルごとに上書きするには `providers.<id>.models.<model>.timeout_seconds` を使います。この値は、すべての通信方式（OpenAI 形式、ネイティブの Anthropic、Anthropic 互換）でターンを処理するメインのクライアント、フォールバックチェーン（失敗したときの切り替え先）、認証情報のローテーション後に作り直されるクライアント、そして（OpenAI 形式の場合は）リクエストごとのタイムアウト引数に適用されます。そのため、設定した値は旧来の環境変数 `HERMES_API_TIMEOUT` より優先されます。

非ストリーミングでの停滞した呼び出しの検知には `providers.<id>.stale_timeout_seconds` を設定でき、モデルごとに上書きするには `providers.<id>.models.<model>.stale_timeout_seconds` を使います。こちらは旧来の環境変数 `HERMES_API_CALL_STALE_TIMEOUT` より優先されます。同じキーは、ストリーミングでの停滞ストリームの期限としても使われます。明示的に設定した値はそのまま使われます。コンテキストの大きさに応じた暗黙のティア（50kトークン超で240秒、100k超で300秒）と推論モデル向けの下限は、既定の180秒にだけ適用されます。そのため、明示的な値を設定すると、応答の止まったストリームを待つ時間を短くできます。

これらを設定しなければ、旧来の既定値（`HERMES_API_TIMEOUT=1800` 秒、`HERMES_API_CALL_STALE_TIMEOUT=90` 秒、ネイティブの Anthropic は900秒）のままです。非ストリーミングでの停滞の検知は、暗黙の設定のままならローカルのエンドポイントでは自動で無効になり、コンテキストが非常に大きいときは期限が長く伸びることがあります。AWS Bedrock（`providers.bedrock`）では、決まったリクエストタイムアウトが、boto3 の Converse クライアント（`bedrock_converse`）と AnthropicBedrock SDK クライアントのソケット読み取りタイムアウトとして使われます。この値はリクエストごとに、そのとき使っているモデルに合わせて選ばれるので、`/model` でモデルを切り替えたときやフォールバックしたときは、切り替え先のモデルの値が使われます。接続タイムアウトは固定のままです（Converse では botocore の60秒、AnthropicBedrock では10秒）。また、読み取りタイムアウトが区切るのはソケットの1回ごとの読み取りで、呼び出し全体ではありません。設定しなければ、Converse では botocore の読み取り60秒、AnthropicBedrock では900秒のままです。コメント付きの設定例は [`cli-config.yaml.example`](https://github.com/NousResearch/hermes-agent/blob/main/cli-config.yaml.example) を参照してください。

## 更新の挙動 {#update-behavior}

### バックグラウンドでの確認 {#background-checks}

自動で行われる更新確認（CLI のバナー、TUI のバッジ、ダッシュボード、デスクトップアプリ）は、
GitHub REST API に `main` の最新コミットを問い合わせ、手元のチェックアウトと違っていれば、
compare エンドポイントで新しいコミットの正確な数と変更履歴を取得します。`git fetch` は
一度も実行せず（部分クローン（`--filter=blob:none`）では、足りないオブジェクトを promisor リモートから
ダウンロードすることもありません。Git 2.44 以降）、問い合わせはどのインストールでも**24時間に1回まで**です（確認に失敗したときは
1時間後に再試行します）。更新を適用する操作（`hermes update`、またはデスクトップアプリの
Update ボタン）では、必ず最新の状態を取得し直し、キャッシュした結果を破棄します。明示的な
確認（`hermes update --check`、デスクトップアプリの「Check for Updates…」メニュー項目、
Settings → About →「Check now」）はキャッシュを使いません。

### SSH 認証 {#ssh-authentication}

起動時の更新確認は、ネットワーク通信に使うのと同じ、隔離された Git
設定で origin の URL を読み込みます。そのため、グローバルな `url.*.insteadOf` による書き換えがあっても、
公式の SSH リモートを公開 HTTPS の経路から見えなくすることはできません。

Hermes が内部で実行する隔離された Git コマンドは、既定で `ssh -o BatchMode=yes` を使います。
未知のホストキー、パスワード、パスフレーズが必要な暗号化された鍵は、
ターミナルで入力を求める代わりに失敗します。使える鍵か
SSH エージェントがある信頼済みのホストでは、これまでどおり認証できます。この設定は、ディスク上の Git や SSH の
設定も、ターミナルツールで実行するコマンドも変えません。

この内部の既定値は、リポジトリの `core.sshCommand` 設定を上書きします。一方、
明示的に設定した環境変数 `GIT_SSH_COMMAND` はそれよりも優先されるので、
独自の鍵（identity）や接続方式を指定するコマンドはそこに残しておけます。対話なしで動かし続ける必要があるなら、
その上書きに `-o BatchMode=yes` を含めてください。
入力の要求を許す上書きは、バックグラウンドでの確認を中断させることがあります。

`hermes update` の設定は、`config.yaml` の `updates` の下にあります。

```yaml
updates:
  pre_update_backup: quick       # quick (state snapshot, default) | full (snapshot + HERMES_HOME zip) | off
  backup_keep: 5                 # Keep this many full pre-update backup zips
  non_interactive_local_changes: stash  # stash | discard
  auto_switch_parked_branch: true       # auto-switch a clean, fully merged parked branch back to main
```

更新前の安全策を決める設定項目は `pre_update_backup` の1つだけです。`quick`（既定）は、重要な状態ファイル（ペアリング情報、cron ジョブ、設定、認証情報。1 GiB を超えるファイルは対象外）のスナップショットを `state-snapshots/` に保存します。`full` はそれに加えて `HERMES_HOME` 全体を zip にまとめて `backups/` に保存するので、Hermes のホームディレクトリが大きいと数分余計にかかることがあります。`off` はどちらも無効にします。旧来の真偽値も使えます（`true` → `full`、`false` → `off`）。

`config.yaml` 自体のその時点のコピー（`hermes setup` が書き換える前、`hermes migrate` が編集する前、ファイルの読み込みに成功するたび、読み込みに失敗したときに取られます）は `backups/config/config.yaml.<reason>.<timestamp>` に保存されます。同じ内容の繰り返しは保存されず、理由ごとに最新の5つだけが残るので、`config.yaml` の横にコピーがたまり続けることはありません。`config.yaml` が壊れている場合、Hermes は組み込みの既定値ではなく最新の `good` コピーを使って動作し、YAML が直るまで起動のたびに警告を出します。壊れたファイルそのものには一切手を加えません。

git でインストールした場合、Hermes は更新用のブランチをチェックアウトしたり pull したりする前に、変更のある追跡対象ファイルと、更新で追加されるパスにある未追跡ファイルを自動で stash します。更新で書き込まれない未追跡ファイルは、そのまま残ります。ターミナルで対話的に更新するときは、何かを stash する前に、変更を残すかどうかを確認します。「いいえ」と答えると、stash のエントリーを残さずに変更を削除します。対話なしの更新（デスクトップアプリやチャットアプリ、ゲートウェイ、`--yes`）では `updates.non_interactive_local_changes` の設定に従います。`stash` は pull が成功したあとにソースへの手元の変更を戻し、`discard` は pull が成功したあとに更新処理が作った stash を捨てます。`discard` は、ソースへの手元の変更を残す想定がない管理下のインストールでだけ使ってください。

その stash の前に、Hermes は npm のインストールで WhatsApp ブリッジと Photon サイドカーに残る、追跡対象の `package-lock.json` の差分も元に戻します。意図してロックファイルを編集した場合は、更新する前にコミットするか、手動で stash してください。

## ターミナルバックエンドの設定 {#terminal-backend-configuration}

Hermes には6種類のターミナルバックエンドが付属しています。どれを選ぶかで、エージェントのシェルコマンドが実際にどこで実行されるかが決まります。手元のマシン、Docker コンテナ、SSH 経由のリモートサーバー、Modal のクラウドのサンドボックス（直接、または Nous が管理するゲートウェイ経由）、Daytona のワークスペース、Vercel Sandbox のいずれかです。プラグインでさらに追加でき、公式の [Singularity/Apptainer](#singularityapptainer-backend) バックエンドや [Sprites](#sprites-backend) バックエンドもその例です。

```yaml
terminal:
  backend: local    # local | docker | ssh | modal | daytona | vercel_sandbox | <plugin backend>
  cwd: "."          # Gateway/cron working directory (CLI always uses launch dir)
  temp_dir: ""      # Session temp root; empty = TMPDIR, else ~/.hermes/cache/terminal
  font_family: ""   # Desktop terminal font; e.g. "MesloLGS NF"
  timeout: 180      # Per-command timeout in seconds
  home_mode: auto   # auto | real | profile — subprocess HOME policy
  env_passthrough: []  # Env var names to forward to sandboxed execution (terminal + execute_code)
  client_env_passthrough: []  # Extra non-secret toolchain names (e.g. GEM_HOME) a local CLI/TUI session's tools take from its launching shell
  sync_back_max_bytes: 2147483648  # Remote backends: refuse to extract a state archive larger than this (bytes)
  modal_image: "nousresearch/hermes-sandbox:desktop"                 # Container image for Modal backend
  daytona_image: "nousresearch/hermes-sandbox:desktop"               # Container image for Daytona backend
```

`terminal.temp_dir` は、ローカルバックエンドで Hermes がセッションの一時ファイル
（バックグラウンドプロセスのログ、pid、終了ステータスのファイル、コード実行用の
サンドボックス、ディスクに退避したツールの結果）を置く場所を決めます。空のとき（既定）は、
環境変数で明示された `TMPDIR`/`TMP`/`TEMP` があればそれに従い、なければ
`/tmp` ではなく、実際のストレージ上にある管理用ディレクトリ `~/.hermes/cache/terminal`
を使います。多くのディストリビューション（とくに Arch 系の環境）では `/tmp`
が RAM 上の小さな tmpfs で、負荷がかかると Hermes のセッションの一時ファイルで
いっぱいになることがあるためです。この管理用ディレクトリは自動で整理されます。24時間アイドル状態の（内部のどこにも書き込みがない）
一時ファイルは、ゲートウェイの定期処理で1時間ごとに、CLI だけのインストールではプロセスごとに1回
削除されます。セッションの一時ファイルを別の場所に置くには、`temp_dir` に既存の絶対パスを
設定してください。ユーザーが設定したパスが自動で整理されることはありません。

`terminal.temp_dir` とは関係なく、すべての Hermes プロセス（CLI、TUI、ゲートウェイ、Desktop の
バックエンド、cron）と、それが起動するすべての子プロセスでは、起動時に `TMPDIR`、`TMP`、`TEMP` が
**`~/.hermes/cache/scratch`**（エージェントごと）に向けられます。そのため `tempfile.mkdtemp()`、
`mktemp`、ブラウザーのプロファイル、調査用のスクリプトはどれも、RAM 上のシステムの一時ディレクトリではなく
実際のストレージに書き込まれます。システムプロンプトでは、このディレクトリを作業用の一時
ディレクトリとして示しています。Hermes がこれらを設定するのは、まだ設定されていないときだけです。
ユーザーや OS がエクスポートした `TMPDIR`（macOS の `/var/folders`、Windows の `%TEMP%`）はそのまま残ります。中の項目は、
**24時間アイドル状態**になると、起動の直後に始まるバックグラウンドのプロセスによって削除されます（1時間に最大1回。起動時にこの処理の完了を待つことはなく、コマンドがすぐに終了しても処理は最後まで続きます）。内部のどこかで
直近1日以内に書き込みがあれば残り、最後の書き込みから1日たつと消えます。ハードリンクされたファイルは書き込みとして数えません
（`git clone --local` はクローン元のリポジトリとパックファイルを共有するため、数えるとクローン元での作業によってクローンがいつまでも残ってしまいます）。
アイドル状態の項目を削除する前に、Hermes は、その項目の中（または、もう存在しない作業用の一時パスの中）を
作業ディレクトリにしたまま動いているプロセス（テスト実行のあとに残されたヘッドレスブラウザーなど）を止め、
そこを指している `git worktree` の登録も取り除きます。ただし、Hermes 自身が起動していまも追跡しているプロセス（バックグラウンドの
`terminal` のプロセス、ゲートウェイ、CLI のセッション、それらが起動してまだ子プロセスのままのもの）は止めません。Hermes のコマンドを起動したシェル（とその親プロセス）も、そのコマンドが終了したあとであっても止めません。
それらが中で作業しているアイドル状態の項目は、削除せずに残します。プロセスを調べられない処理では、何も止めず、プロセスが中で作業しているかもしれない項目も削除しません。各項目は削除の直前にもう一度確かめられるので、
プロセスを止めているあいだに書き込みがあった項目は残ります。削除したもの、止めたプロセス、残した項目は、すべて `~/.hermes/logs/scratch-prune.log` に記録されます。ユーザーが読み取りや削除をできないファイルを含む項目
（多くは、バインドマウントへ書き込んだ Docker コンテナが残した root 所有の出力）は、中身を確かめられないまま一部だけ消すことはしません。
削除するためのコマンド（`sudo rm -rf '<path>'`、Docker が入っていれば代わりの `docker run … rm -rf`）を添えて1回だけログに記録し、
あとは飛ばします。その項目が消えるか、最上位のディレクトリが変わるか、アクセスを拒んだディレクトリに
（たとえば `sudo chown -R` のあとで）アクセスできるようになるまでは、1時間ごとに調べ直すこともしません。ただし、それとは関係なく週に1回は確認し直します。
このコマンドを Hermes 自身が実行することはありません。`hermes doctor`
はこのディレクトリ、そのサイズ、こうして飛ばした項目を表示し、
`cache/` の下のほかの場所にある、どの自動削除処理の対象にもなっていない 1 GB 超のディレクトリについて警告します。

`desktop.font_family` は、チャットと、それ以外の Hermes Desktop の画面のフォントを設定します（ターミナルのペインには、前述の専用のキーがあります）。インストール済みのフォントファミリー名を1つ（例: `OpenDyslexic`、`Atkinson Hyperlegible`）か、CSS のフォントスタックを指定します。Hermes はその後ろに現在のテーマのフォントスタックを残すので、CJK の文字や絵文字も引き続き表示できます。空にするとテーマのフォントが使われます。**Settings → Appearance → Chat Font** で変更できます。

`terminal.font_family` は、Hermes Desktop に組み込まれたターミナルのフォントを設定します。手元にインストール済みのフォントファミリー名を1つ（例: `MesloLGS NF`）か、CSS のフォントスタックを指定できます。Hermes は同梱の JetBrains Mono のスタックをフォールバックとして後ろに付け足し、空にすると既定のフォントのままになります。このエージェント単位の設定は **Settings → Appearance → Terminal Font** でも変更できます。Google Fonts のダウンロードや、システムフォントへのアクセス許可は必要ありません。

Modal、Daytona、Vercel Sandbox、Sprites のようなクラウドのサンドボックスでは、`container_persistent: true` を設定すると、サンドボックスを作り直してもファイルシステムの状態が残るよう Hermes が試みます。稼働中の同じサンドボックス、PID 空間、バックグラウンドプロセスが、あとでも動き続けていることまでは保証しません。

### バックエンドの概要 {#backend-overview}

| バックエンド | コマンドの実行場所 | 分離 | 向いている用途 |
|---------|-------------------|-----------|----------|
| **local** | 手元のマシンで直接 | なし | 開発、個人利用 |
| **docker** | 使い続ける1つの Docker コンテナ（セッション、`/new`、サブエージェントで共有） | 完全（名前空間、cap-drop） | 安全なサンドボックス化、CI/CD |
| **ssh** | SSH 経由のリモートサーバー | ネットワーク境界 | リモート開発、高性能なハードウェア |
| **modal** | Modal のクラウドのサンドボックス | 完全（クラウドの VM） | 使い捨てのクラウド計算資源、評価（evals） |
| **daytona** | Daytona のワークスペース | 完全（クラウドのコンテナ） | マネージドなクラウド開発環境 |
| **vercel_sandbox** | Vercel Sandbox | 完全（クラウドの microVM） | スナップショットでファイルシステムを保持するクラウド実行 |
| **singularity**（プラグイン） | Singularity/Apptainer のコンテナ | 名前空間（--containall） | HPC クラスター、共有マシン |
| **sprites**（プラグイン） | Fly.io 上の Sprite | 完全（クラウドの microVM） | セッションをまたいで状態が残るクラウドのサンドボックス |

### ローカルバックエンド {#local-backend}

既定のバックエンドです。コマンドは分離されず、手元のマシンで直接実行されます。特別な準備は必要ありません。

```yaml
terminal:
  backend: local
```

既定では、ローカルで動くツールのサブプロセスは、実際の OS ユーザーの `HOME` をそのまま使います。そのため
`git`、`ssh`、`gh`、`az`、`npm`、Claude Code、Codex などの外部 CLI は、
普段のシェルで使っている認証情報や設定をそのまま見つけられます。それでも Hermes の
状態は `HERMES_HOME` によってエージェント単位に分かれています。エージェントが設定、記憶、セッション、
スキルを選ぶ仕組みは `HOME` ではありません。

Hermes は、システム全体の `HOME`、シェルの起動ファイル、
OS のアカウントのホームディレクトリを**変更しません**。この設定が左右するのは、
`terminal`、バックグラウンドのターミナルプロセス、`execute_code`、ACP のヘルパープロセスといったツールを通じて
Hermes が起動するサブプロセスに渡す環境だけです。

#### エージェントのコマンドは CPU を Hermes に譲る {#agent-commands-yield-the-cpu-to-hermes}

Linux と macOS では、エージェントがこのマシンで実行するコマンド（`terminal`、バックグラウンドの
コマンド、`execute_code`、ファイル検索、cron のスクリプト）は `nice -n 10` を付けて起動されます。
ビルドやテストがすべてのコアを使い切っているときは、チャットに応答するゲートウェイに
優先して CPU が割り当てられます。これは配分を下げるだけで、上限ではありません。空いているコアがあれば、コマンドはこれまでどおりすべて使います。

- マシンの CPU に余裕がない間は、通常の優先度で動かしているほかのプログラムも、
  エージェントのコマンドより優先されます。
- コマンドが自分の優先度を元の高さに戻すことはできません。そのため、Hermes のサーバー自体を動かす `terminal` の
  コマンド（`hermes gateway`、`update`、`serve`、`dashboard`、`proxy`、`worker dashboard` のような
  プロファイルの別名、`python -m gateway.run`）は、はじめから通常の優先度で
  起動されます。
- systemd や launchd のサービスとしてインストールしたゲートウェイは、コマンドではなく
  サービスマネージャーが起動するので、低い優先度を引き継ぎません。
- サービスを使っていない場合、cron のスクリプト、`execute_code` のセル、シェルスクリプト（`bash start.sh`）の
  中から起動または再起動したゲートウェイは、次に別の方法で起動されるまで低い優先度のままです。
  サービスをインストールする（`hermes gateway install`）か、自分のシェルから
  ゲートウェイを再起動してください。
- コンテナとリモートのバックエンドには影響しません。Windows も同様です。

#### フォアグラウンドのコマンドの分離（systemd で動くゲートウェイ） {#foreground-command-isolation-systemd-gateways}

Linux でゲートウェイが systemd のサービスとして動き、ゲートウェイのユーザーが
ユーザー単位の systemd セッションを持っている場合、**フォアグラウンド**の `terminal` コマンドは1つずつ、
専用の一時的なユーザースコープ（`systemd-run --user --scope --unit hermes-fg-<gateway-pid>-<suffix>`）の中で起動されます。
そのため、コマンドの中で OOM、メモリ上限の超過、`systemd-oomd` による cgroup の kill が起きても、
止まるのはゲートウェイの cgroup ではなく、そのコマンド自身の cgroup です。メッセージングの
制御部分は動き続けます。これは [cron のワーカー](/hermes/docs/user-guide/features/cron/#restart-safe-workers-under-systemd) や
[かんばんのワーカー](/hermes/docs/user-guide/features/kanban/#workers-and-systemd-cgroups) がすでに受けているのと同じ分離で、
`terminal(background=true)` が使うのと同じ仕組みです。

知っておきたい影響が2つあります。

- **フォアグラウンドのコマンドは、ゲートウェイの unit のメモリ上限に計上されなくなります。**
  `agent.agent_cache.memory_high_mb: auto` では、上限は unit 自体の cgroup に計上された量から決まりますが、
  そこにはもうこれらのコマンドが含まれません（[ゲートウェイのエージェントキャッシュ](#gateway-agent-cache)）。重いビルドが
  ゲートウェイのメモリ圧迫として数えられることはなくなり、ゲートウェイ自身の `MemoryMax` も
  そのコマンドには適用されなくなります。
- **このスコープにはユーザーセッションが必要です。** ユーザーセッションのないホスト（コンテナ、最小構成の LXC、
  linger を有効にしていないサービス用のユーザー）では、これまでどおりの動作になります。コマンドはスコープに包まれずにゲートウェイの
  cgroup の中で動き、障害の影響範囲が広がったことに気づけるよう、ゲートウェイはプロセスごとに1回警告をログに出します。
  対処法は cron の場合と同じです。`sudo loginctl enable-linger <gateway-user>` を実行し
  （システム全体へのインストールでは、unit に `XDG_RUNTIME_DIR` / `DBUS_SESSION_BUS_ADDRESS` も設定します）、
  ゲートウェイを再起動してください。

スコープの名前にはゲートウェイの PID が入ります。正常に終了するときは、ゲートウェイが自分の
スコープを止めます。SIGKILL で強制終了された場合（OOM の対象になった、`TimeoutStopSec` を超えて強制終了に進んだ、クラッシュした）は、
`ExecStopPost` の後片付け役（`gateway/cgroup_cleanup.py`）が、読み込まれている `hermes-fg-*` の
スコープを列挙し、PID がもう生きていないものを1つずつ止めます。そのため、動いているゲートウェイのコマンドが
対象になることはなく、PID ファイルがクラッシュ後まで残っている必要もありません。これは保証ではなく、
できる範囲での最後の備えと考えてください。systemd のマネージャーに接続できない場合や、unit に名前を付けられない場合は、何も止まりません。
また、後片付け役は停止の完了を待たず、停止の要求をキューに入れるだけです。

#### コマンドとワーカーのメモリー上限 {#memory-limits-for-commands-and-workers}

バックグラウンドのコマンド、cron のワーカー、kanban のワーカーは、それぞれマシンの RAM から予備の分を引いた量まで
使えます。予備の分は 2 GiB か 10% の大きいほうです。RAM が 4 GiB 未満のホストでは、上限は RAM の半分です。
たとえば 8 GiB のホストで約 6 GiB、16 GiB で 14 GiB、128 GiB で 115 GiB になります。ゲートウェイ自体や、
それを囲むスライスやコンテナに、これより低い cgroup v2 の `MemoryMax` が設定されている場合は、
その低いほうの上限が適用されます。フォアグラウンドのコマンドには、独自の上限はありません。

上限はワーカーごとなので、いくつも同時に動けばマシンのメモリーを使い切ることはありえます。その場合に備えて、
専用のスコープで起動したコマンドとワーカーにはすべて、カーネルが最初に終了させる対象としての印を付けます
（`oom_score_adj` を 1000 にします。設定には util-linux の `choom` を使います）。これにより、ゲートウェイは動き続けます。
`choom` がない場合や拒否された場合、コマンドは通常どおり動き、ゲートウェイが警告を1回ログに記録します。
`tmux`、開発サーバー、ブラウザーのように、コマンドが起動したまま残すプログラムには、この印が付いたままになります。
そのうちの1つから印を外すには、`choom -n 200 -p <pid>` を実行します。

バックグラウンドのワーカーに割り当てる量を減らすには、`.env` ファイルで `TERMINAL_LOCAL_MEMORY_MAX_MB`（MiB 単位の整数で、
64 以上）を設定します。この設定で上限を下げることはできますが、上げることはできません。

#### ゲートウェイが起動元のシェルから引き継ぐ変数 {#gateway-starting-shell}

ゲートウェイが動いておらず、サービスもインストールされていない場合は、最初に実行した `hermes chat` か
`hermes --tui` が、バックグラウンドでゲートウェイを起動します。そのゲートウェイは、起動元のシェルの環境の大部分を
停止するまで持ち続けます。**それ以降のすべてのセッション**のローカルコマンドは、その環境をもとに実行されます。
これにはメッセージング、cron、Desktop のセッションも含まれます。たとえば最初のシェルで
`DEPLOY_TARGET=staging` を export していると、別のシェルから開いたチャットでも `staging` が見えます。
そのシェルで別の値を設定していても、何も設定していなくても同じです。

| 起動元のシェルにある変数 | 以降のセッションの `terminal` コマンドから既定で見えるもの |
|---|---|
| `PATH`、`VIRTUAL_ENV`、`GOPATH`、`GOROOT`、`CARGO_HOME`、`RUSTUP_HOME`、`JAVA_HOME`、`CONDA_*`、`NODE_*`、`NVM_*`、`PYENV_*` | 同じマシン上の CLI や TUI のセッションでは、そのセッション自身のシェルの値を使います。ほかのセッションではゲートウェイの値を使います。有効化した virtualenv は `PATH` を通じて `terminal` に届きます。`VIRTUAL_ENV` と `CONDA_PREFIX` は、そこでは設定されません。 |
| プロバイダーのキー、bot のトークンなど、Hermes が名前を知っている認証情報 | 取り除かれます（例外は[環境変数の受け渡し](/hermes/docs/user-guide/security/#environment-variable-passthrough)を参照してください）。ゲートウェイ自体は引き続き使えます。 |
| `HERMES_YOLO_MODE` のような、1回の起動だけを対象にした設定 | 引き継がれません。 |
| `HTTPS_PROXY`、`SSH_AUTH_SOCK`、自分で決めた `MYAPP_DB_PASSWORD` など、そのほかの大部分 | 起動元のシェルの値になります。`GIT_DIR` や `PYTHONHOME` のように、コマンドの対象を誤らせるおそれのある一部の変数は取り除かれます。 |

Hermes は、利用者が独自に決めたシークレットの名前までは知りません。そのため、起動元のシェルで export したシークレットは、
これらすべてのセッションの `terminal` コマンドから読み取れます。セッションから見えるものを制御するには、次の方法があります。

- **シェルごとの値を使う:** 変数の名前を `terminal.client_env_passthrough` に列挙します。以後、同じマシン上で新しく開いた CLI と
  TUI のセッションは、起動したシェルからその値を受け取ります。そのシェルでもエージェントの `.env` でも設定されていなければ、
  その変数は未設定になります。認証情報のように見える名前（`KEY`、`TOKEN`、`SECRET`、`PASSWORD`、`AUTH` などを含むもの）と
  `HERMES_*` の名前は、このリストに書いても無視されます。
- **エージェントごとに決まった値を使う:** そのエージェントの `.env`（既定のエージェントでは `~/.hermes/.env`）に値を設定し、
  ゲートウェイを再起動します。この値は起動元のシェルの値より優先されます。
- **起動元のシェルに左右されないようにする:** systemd のある Linux か macOS では、`hermes gateway install` で
  サービスをインストールして起動します。サービスはターミナルの環境をコピーしません。ただし、`PATH` などの検索パスは
  インストール時に記録されます。コマンドの実行時には、これまでどおり
  [ログインシェルのプロファイル](#persistent-shell)が読み込まれます。
- **引き継いだ変数を捨てる:** 実行中の作業がないときに `hermes gateway stop` を実行し、その変数がないシェルから
  Hermes を起動し直します。この方法で起動したゲートウェイは、接続中のクライアントも作業もない状態が10分（既定値）続くと、
  自動的に停止します。メッセージングプラットフォームが有効な場合や、スケジュールされた
  cron ジョブがある場合は、動き続けます。

```yaml
terminal:
  client_env_passthrough: ["DEPLOY_TARGET"]
```

#### `terminal.home_mode` {#terminalhome_mode}

| モード | ホストへのインストール | コンテナ | トレードオフ |
|---|---|---|---|
| `auto` | 実際の OS ユーザーの `HOME` をそのまま使います | `{HERMES_HOME}/home` を使います | 推奨の既定値。ホストの CLI はそのまま動き、コンテナの状態も残ります。 |
| `real` | 実際の OS ユーザーの `HOME` を必ず使います | 見えていれば、実際の OS ユーザーの `HOME` を必ず使います | 親プロセスが誤って `HOME` をエージェントのホームに向けたまま起動した場合に役立ちます。 |
| `profile` | 存在すれば `{HERMES_HOME}/home` を使います | 存在すれば `{HERMES_HOME}/home` を使います | CLI の設定をエージェントごとに厳密に分けられます。ただし、通常の `~/.ssh`、`~/.gitconfig`、`~/.azure`、`~/.config/gh`、Claude や Codex の認証、npm の状態などは、エージェントのホームの中で初期化するかリンクしない限り見えません。 |

既定の欠点は、ホスト上のエージェントが、`~` の下にある通常のユーザー単位の
CLI の認証情報や設定を共有してしまうことです。git のユーザー情報、SSH 鍵、GitHub CLI のログイン、
npm の設定、クラウドの CLI のログインを別にしたエージェントが必要なら、`home_mode: profile` を使い、
そのエージェントのホームの中で、それらのツールを意図して初期化してください。

ツールの設定をエージェントごとに厳密に分けたい場合は、あえて次のように設定します。

```yaml
terminal:
  home_mode: profile
```

このモードでは、ツールのサブプロセスは `{HERMES_HOME}/home` を `HOME` として使います。Hermes は
`HERMES_REAL_HOME` も設定するので、スクリプトは必要なときに実際のユーザーのホームディレクトリを見つけられます。
コンテナ系のバックエンドは、`auto` モードでも `{HERMES_HOME}/home` を使い続けます。
このディレクトリは、Hermes のデータを残し続けるボリューム上にあるためです。

エージェントの状態と実際のユーザーのホームディレクトリを区別する必要があるスクリプトでは、
Hermes のデータには `HERMES_HOME` を、アカウントのホームディレクトリには `HERMES_REAL_HOME` を使うのがおすすめです。

```python
from pathlib import Path
import os

hermes_home = Path(os.environ["HERMES_HOME"])
real_home = Path(os.environ.get("HERMES_REAL_HOME", os.environ["HOME"]))
```

:::warning
エージェントは、ユーザーアカウントと同じファイルシステムへのアクセス権を持ちます。不要なツールは `hermes tools` で無効にするか、サンドボックスで隔離したい場合は Docker に切り替えてください。
:::

### Docker バックエンド {#docker-backend}

セキュリティを強化した Docker コンテナの中でコマンドを実行します（すべての capability を外し、権限昇格を禁止し、PID 数に上限を設けます）。

**永続的なコンテナを、Hermes の各プロセスで共有します。** `container_persistent: true` と `docker_mount_cwd_to_workspace: false`（どちらも既定値）の組み合わせでは、同じエージェントのセッションは、そのエージェント本来のサンドボックスを共有します。このモードでは Desktop で作業ディレクトリを選んでもワークスペース用の別のサンドボックスは作られないため、CLI と Desktop は引き続き同じファイルにアクセスできます。ホストのワークスペースのマウントを有効にした場合は、永続的なコンテナがエージェントと選択したワークスペースの組み合わせごとに分かれます。同じワークスペースのセッションは1つのコンテナを共有し、ワークスペースが違えば別々のままです。`delegate_task` のサブエージェントは親のコンテナを使います。

以前のビルドでは、マウントが無効でも Desktop のフォルダごとに専用のサンドボックスが作られていました。それらのディレクトリ（`TERMINAL_SANDBOX_DIR/docker` の下にある `*_ws_*`。既定ではエージェントの Hermes ホーム内の `sandboxes/docker`）は削除されずに残りますが、ターミナルやファイルパネルからはもう使われません。まだ必要なものがあれば、エージェントのサンドボックスの `workspace` か `home` にコピーしてください。

名前付きエージェントでは、そのエージェントのゲートウェイのチャット、Desktop のセッション、cron ジョブ、Kanban ワーカーが、すべてエージェント専用の1つのサンドボックス（`TERMINAL_SANDBOX_DIR/docker` の下にある `profile_<name>-*`）を使います。以前のビルドでは、そのエージェントとして起動したゲートウェイ（`hermes -p <name> gateway`）と、その cron や Kanban の作業が、エージェントのホーム内にある別の `default` サンドボックスを使っていました。このディレクトリも削除されずに残りますが、もう使われません。まだ必要なものがあれば、上と同じ方法でコピーしてください。

ターミナル、ファイル、`execute_code` の呼び出しは、選択されたコンテナの中で `docker exec` を使って実行されます。インストールしたパッケージ、`/workspace` 内のファイル、そして**バックグラウンドプロセス**は、そのコンテナを使う呼び出しどうし、Hermes プロセスどうしの間で引き継がれます。TUI セッションを閉じても、`/quit` を実行しても、新しく `hermes` を起動しても、それだけではコンテナは削除されません。次のプロセスがラベルを手がかりにそのコンテナを再利用できます。破棄される正確な条件は、下の**コンテナのライフサイクル**を参照してください。

**セッションごとの分離モード（`container_persistent: false`）。** Docker バックエンドで `container_persistent: false` を設定すると、**セッションごと**に1つのコンテナを使う方式に切り替わります。チャット（デスクトップアプリのセッション、ゲートウェイの会話、TUI セッション）はそれぞれ専用のまっさらなサンドボックスを持ちます。サンドボックスは最初のターミナル／ファイルの呼び出しで作られ、セッションが閉じたとき、または `lifetime_seconds` を超えてアイドル状態が続いたときに削除されます。セッション間では何も引き継がれません。ファイルシステムの状態も、マウントも、バックグラウンドプロセスも残りません。`docker_mount_cwd_to_workspace: true` の場合、`/workspace` にマウントされるのは**そのセッションに紐付いた**ワークスペースだけです。ディレクトリが紐付いていない新しいセッションは、前のセッションのマウントを引き継がず、空のワークスペースになります。`delegate_task` のサブエージェントは、このモードでも親セッションのコンテナを共有します。会話と会話の間をサンドボックスでセキュリティ上区切りたいときはこのモードを使い、上で説明した長時間動き続ける共有コンテナを使いたいときは既定の `true` のままにしてください。
アップロードしたファイルが、セッションごとの Docker コンテナに自動でマウントされることはありません。
```yaml
terminal:
  backend: docker
  # Default: nikolaik/python-nodejs (Python 3.13 / Node 26) plus a display stack, so Bot Screen,
  # computer_use and the browser run INSIDE this sandbox (Bot Screen → "Where the screen runs").
  # Any other image works for shell work; the screen then needs bot_desktop.placement: gateway.
  # Writing this key is a decision: a persisted container on another image is recreated on the next
  # terminal call. Left unset, an existing container is kept and the CLI / Screen pane ask first.
  docker_image: "nousresearch/hermes-sandbox:desktop"
  docker_mount_cwd_to_workspace: false  # Mount launch dir into /workspace
  docker_run_as_host_user: false   # See "Running container as host user" below
  docker_snap_compat: false        # See "Snap-packaged Docker (AppArmor)" below
  docker_forward_env:              # Host env vars to forward into container
    - "GITHUB_TOKEN"
  docker_env:                      # Literal env vars to inject (KEY=value)
    DEBUG: "1"
    PYTHONUNBUFFERED: "1"
  docker_volumes:                  # Host directory mounts
    - "/home/user/projects:/workspace/projects"
    - "/home/user/data:/data:ro"   # :ro for read-only
  docker_extra_args:               # Extra flags appended verbatim to `docker run`
    - "--gpus=all"
    - "--network=host"
  docker_network: true             # false = air-gap the container (--network=none)

  # Resource limits
  container_cpu: 1                 # CPU cores (0 = unlimited)
  container_memory: 5120           # MB (0 = unlimited)
  container_disk: 51200            # MB (requires overlay2 on XFS+pquota)
  container_persistent: true       # true = persist /workspace + /root, shared container; false = fresh container per session (see below)

  # Cross-process container reuse (defaults match the "one long-lived
  # container shared across sessions" contract — see Container lifecycle).
  docker_persist_across_processes: true   # Reuse container across Hermes restarts
  docker_shared_container_key: ""         # Opt in trusted profiles to one identity
  docker_orphan_reaper: true              # Sweep abandoned Exited containers at startup

  # Cross-backend lifecycle settings (apply to docker as well)
  timeout: 180                     # Per-command timeout in seconds
  lifetime_seconds: 300            # Idle-reaper window; also feeds 2× orphan-reaper threshold
```

**`docker_env`** と **`docker_forward_env`** の違い: 前者は、設定に書いた `KEY=value` の組をそのまま注入します（値は `config.yaml` に書くか、`TERMINAL_DOCKER_ENV='{"DEBUG":"1"}'` のように JSON オブジェクトとして渡します）。後者はシェルや `~/.hermes/.env` から値を転送するので、実際のシークレットが設定ファイルに書かれることはありません。トークンには `docker_forward_env` を、コンテナが必要とする固定の設定項目には `docker_env` を使ってください。

**`terminal.docker_extra_args`**（`TERMINAL_DOCKER_EXTRA_ARGS='["--gpus=all"]'` でも上書きできます）を使うと、Hermes が専用のキーとして用意していない任意の `docker run` のフラグを渡せます。`--gpus`、`--network`、`--add-host`、`--security-opt` による別の上書きなどです。各項目は文字列にしてください。このリストは組み立てた `docker run` コマンドの最後に追加されるので、必要なら Hermes の既定値を上書きできます。多用は避けてください。サンドボックスの強化設定（capability の削除、`--user`、ワークスペースのバインドマウント）と衝突するフラグを渡すと、何の警告もなく分離が弱まります。

**`terminal.docker_network`**（既定は `true`。環境変数: `TERMINAL_DOCKER_NETWORK`）: `false` にすると、サンドボックスのコンテナを `--network=none` で実行し、エージェントが実行するコマンドから外部へのネットワーク通信をすべて遮断します。対象は、`terminal`、`execute_code`、ファイルツールが使う実行用のコンテナです。コンテナは Hermes のプロセスをまたいで残るため、ネットワークにつながった古いコンテナがある状態でこの値を `false` に切り替えると、そのコンテナは削除され、ネットワークから切り離された新しいコンテナが起動します（警告がログに出ます）。古いコンテナの中で動いていたバックグラウンドプロセスは失われます。`docker_extra_args` で `--network=none` を渡すより、このキーを使ってください。

**必要なもの:** Docker Desktop または Docker Engine がインストールされ、動いていること。Hermes は `$PATH` に加えて、macOS でよく使われるインストール先（`/usr/local/bin/docker`、`/opt/homebrew/bin/docker`、Docker Desktop のアプリバンドル）を探します。Podman も追加の設定なしで使えます。両方がインストールされていて Podman を使わせたいときは、`HERMES_DOCKER_BINARY=podman`（またはフルパス）を設定してください。

#### コンテナのライフサイクル {#container-lifecycle}

Hermes が管理するコンテナにはラベルが付き、あとから起動するプロセス（と孤立コンテナの回収処理）がそのコンテナを識別できるようになっています。

- `hermes-agent=1` — Hermes が管理するコンテナであることを示します
- `hermes-task-id=<sanitized task_id>` — タスクごとの再利用を照合するときのキーになります
- `hermes-profile=<sanitized profile name>` — 既定では、再利用と回収の対象を現在の Hermes エージェントに限定します。`docker_shared_container_key` を設定した場合は、その値をラベル用に整えたものが代わりに使われます
- `hermes-environment=<digest>` — 共有キーを明示していないコンテナで、再利用の対象を、指定したイメージ・マウントの引数・現在の `HERMES_HOME` が一致するものに限定します。ホスト側のパスとボリュームの元の場所はハッシュにしてあり、このラベルにそのまま出ることはありません。プロセスごとの一時ディレクトリを元にするマウント（シンボリックリンクに対して安全なスキルのコピー）は、毎回変わるホスト側の一時ディレクトリではなく、変わらないコンテナ内のパスでハッシュにするので、再利用を妨げません

起動時、Hermes は `docker ps --filter label=hermes-task-id=<id> --filter label=hermes-profile=<identity>` を実行し、既存のコンテナが見つかれば**そのコンテナに接続します**。このコマンドの identity の部分には、`docker_shared_container_key` で信頼できるエージェントを明示的に共通の値へまとめていない限り、現在のエージェントが入ります。コンテナが `exited` の状態なら（例: Docker デーモンの再起動後）、`docker start` で起動し直して再利用します。ファイルシステムの状態とインストールしたパッケージは残りますが、コンテナ内のバックグラウンドプロセスは残りません。

共有キーを明示していない場合、再利用の照合では `hermes-environment` ラベルの一致も条件になります。イメージ、マウントの引数、`HERMES_HOME` のどれかを変えると、別の構成のコンテナを黙って使い回すのではなく、新しいコンテナを起動します。このラベルが導入される前に作られたコンテナは一致しないので、アップグレード後の最初のセッションでは新しいコンテナが起動します。すでに動いているコンテナが削除されることはありません。

Hermes のプロセスが終了しても（`/quit`、TUI セッションを閉じる、ゲートウェイの停止、SIGKILL でさえも）、後片付けの処理は**既定のモードではコンテナに対して何もしません**。コンテナは動き続けます。次の Hermes プロセスは、ラベルの照合によってミリ秒単位でそのコンテナに接続します。これは「セッションをまたいで長時間動き続けるコンテナを1つ共有する」という約束が求める動作です。バックグラウンドプロセス（npm のファイル監視、開発サーバー、長時間かかる pytest）をセッションをまたいで生かし続ける方法は、これしかありません。

**コンテナが破棄される（停止して `docker rm -f` で削除される）のは、次の場合だけです。**

| きっかけ | 発動する条件 |
|---|---|
| `docker_persist_across_processes: false` | プロセスごとに明示的に分離します。`cleanup()` のたびに `stop` と `rm -f` を行います。issue #20561 より前の動作と同じです。 |
| アイドル時の回収処理（`lifetime_seconds`、既定は300秒） | 実行環境が `persist_across_processes=false` のときだけ動きます。永続モードの実行環境では何もしないので、コンテナはアイドル時の掃除でも残ります。 |
| 次回起動時の孤立コンテナの回収処理 | Hermes のラベルが付いた **Exited** 状態のコンテナのうち、`2 × lifetime_seconds`（既定は600秒 = 10分）より古いものを、現在のエージェントの範囲で削除します。**実行中のコンテナには一切触れません**（同時に動いている別のプロセスを守るためです）。無効にするには `docker_orphan_reaper: false` を設定します。 |
| ユーザーによる直接の操作 | `docker rm -f`、`docker system prune`、Docker Desktop の再起動。Hermes は `--restart=always` を設定しないので、ホストを再起動するとコンテナは `Exited` のままになります（CoW レイヤーは残って次回起動時に再利用されますが、バックグラウンドプロセスは消えます）。 |

知っておきたい例外的なケース:

- **コンテナ内の PID 1 が OOM で強制終了される**と、コンテナは `Exited` になります。次に再利用するときは `docker start` で起動し直します。ファイルシステムの状態は残りますが、バックグラウンドプロセスは残りません。
- **エージェントを切り替える**と、コンテナは互いに分離されます。`hermes-profile=work` のラベルが付いたコンテナは、`hermes-profile=research` で動く Hermes プロセスからは見えません。孤立コンテナの回収処理もエージェント単位なので、別のエージェントのコンテナが誤って回収されることはありません。ただし、元のエージェントで Hermes をもう一度起動するまでは、自動で後片付けされることもありません。
- **エージェントをまたいだ明示的な共有** — 1つの信頼できるワークスペースで意図して協働させるエージェントには、`terminal:` の下に同じ空でない `docker_shared_container_key` を設定します。これで置き換わるのはコンテナの識別ラベルだけで、タスク、外向きの通信、ネットワークの互換性のチェックは引き続き行われます。このキーを持たないエージェントは分離されたままです。識別ラベルはキーに短いダイジェストの接尾辞を付けて作られるので、見た目の似たキー（`team/workspace` と `team_workspace`）が1つのコンテナにまとまってしまうことはありません。**重要: 共有コンテナは、最初に起動したエージェントによって一度だけ作られます**。そのエージェントの `docker_image`、ボリューム、shm のサイズなど、あとから変えられない Docker の設定が使われ、あとから来たエージェントはそのままの状態のコンテナに接続します。それらのエージェントの設定が違っていても、コンテナを削除して作り直すまでは無視されます。キーを共有するエージェント同士では、イメージとマウントをそろえてください。

`delegate_task(tasks=[...])` で並列に起動したサブエージェントは、この1つのコンテナを共有します。そのため、同時に行う `cd`、環境変数の変更、同じパスへの書き込みはぶつかります。サブエージェントに分離したサンドボックスが必要なら、`register_task_env_overrides()` でタスクごとのイメージの上書きを登録する必要があります。RL やベンチマークの環境（TerminalBench2、HermesSweEnv など）は、タスクごとの Docker イメージに対してこれを自動で行います。

**セキュリティの強化:**
- `--cap-drop ALL` ですべての capability を外し、`DAC_OVERRIDE`、`CHOWN`、`FOWNER` だけを戻します
- `--security-opt no-new-privileges`
- `--pids-limit 256`
- サイズに上限のある tmpfs: `/tmp`（512MB）、`/var/tmp`（256MB）、`/run`（64MB）

**認証情報の受け渡し:** `docker_forward_env` に並べた環境変数は、まずシェルの環境から、次に `~/.hermes/.env` から値を探します。スキルも `required_environment_variables` を宣言でき、それらも自動で転送対象に加わります。

#### 環境変数による上書き {#environment-variable-overrides}

`terminal:` の下のキーはすべて、`TERMINAL_<KEY_UPPERCASE>` という形の環境変数で上書きできます。Docker バックエンドでとくに役立つものは次のとおりです。

| 環境変数 | 対応するキー | 補足 |
|---|---|---|
| `TERMINAL_DOCKER_IMAGE` | `docker_image` | ベースイメージ |
| `TERMINAL_DOCKER_FORWARD_ENV` | `docker_forward_env` | JSON 配列: `'["GITHUB_TOKEN","OPENAI_API_KEY"]'` |
| `TERMINAL_DOCKER_ENV` | `docker_env` | JSON オブジェクト: `'{"DEBUG":"1"}'` |
| `TERMINAL_DOCKER_VOLUMES` | `docker_volumes` | `"host:container[:ro]"` 形式の文字列の JSON 配列 |
| `TERMINAL_DOCKER_EXTRA_ARGS` | `docker_extra_args` | JSON 配列 |
| `TERMINAL_DOCKER_MOUNT_CWD_TO_WORKSPACE` | `docker_mount_cwd_to_workspace` | `true` / `false` |
| `TERMINAL_DOCKER_RUN_AS_HOST_USER` | `docker_run_as_host_user` | `true` / `false` |
| `TERMINAL_DOCKER_SNAP_COMPAT` | `docker_snap_compat` | `true` / `false`（既定は `false`） |
| `TERMINAL_DOCKER_NETWORK` | `docker_network` | `true` / `false`（既定は `true`）。`false` で `--network=none` になります |
| `TERMINAL_DOCKER_PERSIST_ACROSS_PROCESSES` | `docker_persist_across_processes` | `true` / `false`（既定は `true`） |
| `TERMINAL_DOCKER_SHARED_CONTAINER_KEY` | `docker_shared_container_key` | 信頼できるエージェント用の明示的な共有識別子。既定は空 |
| `TERMINAL_DOCKER_ORPHAN_REAPER` | `docker_orphan_reaper` | `true` / `false`（既定は `true`） |
| `TERMINAL_CONTAINER_CPU` | `container_cpu` | CPU のコア数 |
| `TERMINAL_CONTAINER_MEMORY` | `container_memory` | MB |
| `TERMINAL_CONTAINER_DISK` | `container_disk` | MB |
| `TERMINAL_CONTAINER_PERSISTENT` | `container_persistent` | `true` / `false`。バインドマウントするワークスペースのディレクトリを制御します（`docker_persist_across_processes` とは別の設定です） |
| `TERMINAL_LIFETIME_SECONDS` | `lifetime_seconds` | アイドル時の回収処理までの時間 |
| `TERMINAL_TEMP_DIR` | `temp_dir` | セッションの一時ファイルを置くルート（ローカルバックエンド） |
| `TERMINAL_TIMEOUT` | `timeout` | コマンドごとのタイムアウト。フォアグラウンドのコマンド（フォアグラウンドの上限である 600 秒まで）と `process_manage` の待機は、ツール共通の期限（`timeouts.tools.sequential_call`、420 秒）を超える場合でも、この時間まで実行されます。そのため、ツール自身のタイムアウトが働き、途中までの出力が返されます |
| `HERMES_DOCKER_BINARY` | _なし_ | 使う docker / podman のバイナリのパスを指定します |

### SSH バックエンド {#ssh-backend}

SSH でつないだリモートサーバー上でコマンドを実行します。接続の再利用には ControlMaster を使います（アイドル時のキープアライブは5分）。コマンドは毎回新しい `ssh … bash -c` で実行されます。作業ディレクトリは常に引き継がれ、export した環境変数は `persistent_shell` が有効なとき（既定）に引き継がれます。[永続シェル](#persistent-shell) を参照してください。

```yaml
terminal:
  backend: ssh
  persistent_shell: true           # Carry exported env vars between commands (default: true)
```

**必須の環境変数:**

```bash
TERMINAL_SSH_HOST=my-server.example.com
TERMINAL_SSH_USER=ubuntu
```

| 任意の変数 | 既定値 | 説明 |
|----------|---------|-------------|
| `TERMINAL_SSH_PORT` | `22` | SSH のポート |
| `TERMINAL_SSH_KEY` | （システムの既定） | SSH の秘密鍵のパス |
| `TERMINAL_SSH_PERSISTENT` | `terminal.persistent_shell` に従う（`true`） | export した環境変数をコマンド間で引き継ぐ |

**ファイルの同期:** 既定（`terminal.ssh_sync_files: true`）では、Hermes はスキルなどのファイルを SSH のホストにアップロードし、後片づけのときに変更をコピーして戻します。双方向の自動転送を止めるには、`config.yaml` で `terminal.ssh_sync_files: false` を設定してください。

**仕組み:** 初期化の時点で、`BatchMode=yes` と `StrictHostKeyChecking=accept-new` を付けて接続し、続いてリモートのログインシェルの環境を1回だけスナップショットファイルに取り込みます。以後のコマンドはどれも新しい `bash -c` として実行され、そのスナップショットを読み込み、記録している作業ディレクトリへ `cd` してから、指定したコマンドを実行します。

**スキルや設定からの環境変数の受け渡し:** Hermes による環境変数の転送を、ファイルの同期とは別に無効にするには、`config.yaml` で `terminal.ssh_passthrough_env: false` を設定します。既定（`true`）では、スキルが `required_environment_variables` で宣言した変数や、`terminal.env_passthrough` に並べた変数は、OpenSSH の `SendEnv` で転送されます。変数名は `ssh` のコマンドラインに載り、値はクライアントの環境変数として運ばれるので、リモートで実行するコマンドの文字列に値が含まれることはありません。リモートの `sshd` がこれらを受け入れる設定になっている必要があります。サーバーの `/etc/ssh/sshd_config` に次の行を追加し、sshd を再読み込みしてください。

```
AcceptEnv NEXTCLOUD_URL NEXTCLOUD_*      # or the names your skills need
```

対応する `AcceptEnv` がないと、サーバーは何も知らせずに変数を捨て、リモートのシェルからは未設定に見えます。Hermes のプロバイダーの認証情報（`OPENAI_API_KEY` など）は、リストに入れても転送されません。詳しくは [環境変数の受け渡し](/hermes/docs/user-guide/security/#environment-variable-passthrough) を参照してください。

### Modal バックエンド {#modal-backend}

[Modal](https://modal.com) のクラウドのサンドボックスでコマンドを実行します。タスクごとに分離された VM が割り当てられ、CPU、メモリ、ディスクを設定できます。ファイルシステムはスナップショットに保存して、セッションをまたいで復元できます。

```yaml
terminal:
  backend: modal
  container_cpu: 1                 # CPU cores
  container_memory: 5120           # MB (5GB)
  container_disk: 51200            # MB (50GB)
  container_persistent: true       # Snapshot/restore filesystem
```

**必須:** 環境変数 `MODAL_TOKEN_ID` と `MODAL_TOKEN_SECRET` の組、または `~/.modal.toml` 設定ファイルのどちらかが必要です。これらは Modal を直接使う場合に必要なもので、Nous が管理するツールゲートウェイを使う場合はどちらも要りません。`~/.modal.toml` のログイン情報が使われるのは、エージェントが1つだけの Hermes に限られます。複数のエージェントをまとめて扱う（多重化した）ゲートウェイでは、振り分け先のエージェントが Modal を直接使うには、`MODAL_TOKEN_ID` と `MODAL_TOKEN_SECRET` の両方をそのエージェント自身の `.env`（またはシークレットの取得元）に設定する必要があり、どちらかがないと Modal の利用は拒否されます。

**永続化:** 有効にすると、後片付けのときにサンドボックスのファイルシステムのスナップショットを取り、次のセッションで復元します。スナップショットは `~/.hermes/modal_snapshots.json` で管理され、削除するまで保持されます（Hermes は Modal SDK の30日でスナップショットが失効する設定を使いません）。保存されるのはファイルシステムの状態で、動作中のプロセス、PID 空間、バックグラウンドのジョブは保存されません。

**認証情報のファイル:** `~/.hermes/` から自動でマウントされ（OAuth トークンなど）、コマンドを実行するたびにその前に同期されます。

### Daytona バックエンド {#daytona-backend}

[Daytona](https://daytona.io) が管理するワークスペースでコマンドを実行します。永続化のために、停止と再開に対応しています。

```yaml
terminal:
  backend: daytona
  container_cpu: 1                 # CPU cores
  container_memory: 5120           # MB → converted to GiB
  container_disk: 10240            # MB → converted to GiB (max 10 GiB)
  container_persistent: true       # Stop/resume instead of delete
```

**必須:** 環境変数 `DAYTONA_API_KEY` が必要です。

**永続化:** 有効にすると、後片付けのときにサンドボックスを削除せずに停止し、次のセッションで再開します。サンドボックス名は `hermes-{task_id}` の形式になります。

**ディスクの上限:** Daytona のディスクは最大10 GiB です。これを超える指定は、警告を出したうえで上限に切り詰められます。

### Vercel Sandbox バックエンド {#vercel-sandbox-backend}

[Vercel Sandbox](https://vercel.com/docs/vercel-sandbox) のクラウドの microVM でコマンドを実行します。Hermes は通常のターミナルツールとファイルツールをそのまま使います。モデルから使う Vercel 専用のツールはありません。

```yaml
terminal:
  backend: vercel_sandbox
  vercel_image: vercel/sandbox/universal:latest   # Vercel managed image or a VCR repository[:tag]
  cwd: /vercel/sandbox            # default workspace root
  container_persistent: true      # Snapshot/restore filesystem
  container_disk: 51200           # Shared default only; custom disk is unsupported
```

**必要なインストール:** 追加の SDK（extra）をインストールします。

```bash
python -c "import pm; pm.sync_venv(['vercel'], explicit=True)"
```

**必要な認証:** アクセストークンによる認証を、`VERCEL_TOKEN`、`VERCEL_PROJECT_ID`、`VERCEL_TEAM_ID` の3つすべてを使って設定します。デプロイや、Render、Railway、Docker などのホストで長時間動かす通常の Hermes プロセスでサポートされているのは、この構成です。

ローカルで一時的に開発するだけなら、有効期限の短い Vercel の OIDC トークンも使えます。

```bash
VERCEL_OIDC_TOKEN="$(vc project token <project-name>)" hermes chat
```

Vercel プロジェクトにリンク済みのディレクトリからなら、プロジェクト名を省略できます。

```bash
VERCEL_OIDC_TOKEN="$(vc project token)" hermes chat
```

OIDC トークンは有効期限が短いため、正式なデプロイ方法としては使わないでください。

**複数のプロファイル:** 1つの Hermes プロセスが複数のプロファイルを受け持つ場合（マルチプロファイルゲートウェイ）、各プロファイルのサンドボックスは、そのプロファイル自身の `VERCEL_TOKEN`、`VERCEL_PROJECT_ID`、`VERCEL_TEAM_ID` で動きます。そのため、そうしたプロファイルはどれも、この3つすべてを自身のシークレットの範囲、つまり `.env` か、設定してあるシークレットの取得元に設定する必要があります。これらがないプロファイルには Vercel のサンドボックスが用意されません。ほかのプロファイルの認証情報で代用することはなく、`VERCEL_OIDC_TOKEN` が使えるのはプロファイルが1つだけの Hermes に限られます。`hermes doctor` と `hermes status --full` は、そのゲートウェイのバックエンドがそのプロファイルに対してどう動くかを報告します。どちらもゲートウェイと同じように、そのプロファイル自身のシークレットの範囲を読みます（空の値は未設定として数えます。既定のプロファイルでは、コマンドを実行した環境がゲートウェイ自身の環境の代わりになるので、ゲートウェイのサービスの環境にだけ設定した認証情報は、足りないものとして表示されます）。ゲートウェイが受け持たないプロファイル（`gateway.standalone: true`、待機中（parked）、またはプラグインが別の場所で動かしているもの）は飛ばし、既定のプロファイルの `config.yaml` を読めないときは、失敗にせず警告を出します。

**イメージ:** `terminal.vercel_image` は、新しく作るサンドボックスのコンテナイメージを選びます。指定できるのは、`vercel/sandbox/universal:latest`（既定。Ubuntu、Node.js 24、Python 3.14）、`vercel/sandbox/node:26`、`vercel/sandbox/python:3.14` のような [Vercel が管理するイメージ](https://vercel.com/docs/sandbox/concepts/images)か、プロジェクトの Vercel Container Registry にあるリポジトリです（名前だけなら `latest` になり、タグやダイジェストを付けるとその版に固定されます）。以前の `terminal.vercel_runtime` のプリセット（`node24`、`node22`、`python3.13`）は [Vercel が非推奨にしています](https://vercel.com/docs/sandbox/concepts/runtimes)。ランタイムを固定している場合は引き続き動作し、イメージより優先されますが、両方を同時には指定できません。スナップショットから復元するときは、スナップショット自身がファイルシステムを持っているため、どちらも送りません。

**永続化:** `container_persistent: true` のとき、Hermes は後片付けの際にサンドボックスのファイルシステムのスナップショットを取り、同じタスクであとから作るサンドボックスをそのスナップショットから復元します。スナップショットには、Hermes が同期してサンドボックスにコピーした認証情報、スキル、キャッシュファイルが含まれることがあります。保存されるのはファイルシステムの状態だけで、動作中のサンドボックスそのもの、PID 空間、シェルの状態、実行中のバックグラウンドプロセスは保存されません。

**バックグラウンドのコマンド:** `terminal(background=true)` は、Hermes の汎用的な、ローカル以外のバックエンド向けのバックグラウンドプロセスの仕組みを使います。サンドボックスが動いている間は、通常の process ツールでプロセスの起動、状態の確認、待機、ログの表示、終了ができます。後片付けや再起動のあとで、Vercel の切り離されたプロセスをネイティブに復旧する機能は Hermes にはありません。

**ディスクのサイズ:** Vercel Sandbox は現在、Hermes の `container_disk` というリソースの設定項目に対応していません。`container_disk` は未設定にするか、共有の既定値 `51200` のままにしてください。既定以外の値を指定すると、黙って無視されるのではなく、診断とバックエンドの作成が失敗します。

**CPU とメモリ:** Vercel はメモリを vCPU 1つあたり 2048 MB に固定しているので、サンドボックスの大きさは `container_cpu` で決まります。この値は Vercel が提供している数（1 または偶数で最大32、最小は1）に切り捨てられます。`container_memory` が使われるのは、`container_cpu` が `0` のときだけです。

### Singularity/Apptainer バックエンド {#singularityapptainer-backend}

[Singularity/Apptainer](https://apptainer.org) のコンテナでコマンドを実行します。Docker を使えない HPC クラスターや共有マシン向けに作られています。これは公式の [`singularity` プラグイン](https://github.com/NousResearch/hermes-official-plugins/tree/main/singularity)です（以前はコアに組み込まれていました。すでにこのバックエンドを使っているエージェントには `hermes update` がインストールします）。次のコマンドで入れます。

```bash
hermes plugins install singularity
```

```yaml
terminal:
  backend: singularity
  singularity_image: "docker://nousresearch/hermes-sandbox:desktop"
  container_cpu: 1                 # CPU cores
  container_memory: 5120           # MB
  container_persistent: true       # Writable overlay persists across sessions
```

**必要なもの:** `singularity` プラグインと、`$PATH` にある `apptainer` または `singularity` のバイナリ。

**イメージの扱い:** Docker の URL（`docker://...`）は自動で SIF ファイルに変換され、キャッシュされます。既存の `.sif` ファイルはそのまま使われます。

**作業用の一時ディレクトリ:** 次の順で決まります: `TERMINAL_SCRATCH_DIR` → `/scratch` に書き込めるときは `/scratch/$USER/hermes-agent`（HPC の慣例）→ `TERMINAL_SANDBOX_DIR/singularity`（既定は `~/.hermes/sandboxes/singularity`）。

**分離:** `--containall --no-home` を使い、ホストのホームディレクトリをマウントせずに名前空間を完全に分離します。

### Sprites バックエンド {#sprites-backend}

コマンドを [Sprite](https://fly.io/sprites) の中で実行します。Sprite は Fly.io 上で動く、状態を保持できるクラウドのサンドボックスで、チェックポイントの保存と復元ができます。このバックエンドは [`sprites` プラグイン](https://github.com/NousResearch/hermes-plugin-sprites) として提供されています。次のコマンドでプラグインをインストールし、バックエンドとして選んでください。

```bash
hermes plugins install NousResearch/hermes-plugin-sprites --enable
hermes config set terminal.backend sprites
```

インストールの途中で、プラグインが使う Python の依存パッケージ（`sprites-py`）を追加してよいか確認されます。インストールが終わったら Hermes を再起動してください。

```yaml
terminal:
  backend: sprites
  container_persistent: true       # Keep the Sprite between sessions (default)
```

**必要なもの:** `~/.hermes/.env` に設定した `SPRITES_TOKEN`。トークンは、Fly.io のダッシュボードにある組織の Sprites の設定画面で作成します。`sprite login` を実行するだけでは、Hermes が使えるトークンは手に入りません。

**状態の保持:** 永続化した Sprite はセッションが終わっても動き続け、次回は名前で再開されます。名前はエージェントごとに分かれます。既定のエージェントでは `hermes-{task_id}`、名前付きのエージェントでは `hermes-{profile}-{task_id}-{digest}`（長さに収まるよう短縮されます）です。Sprite 自身のファイルシステムが正となるコピーなので、ホストへは何も書き戻されません。`container_persistent: false` にすると、実行のたびに固有の名前の Sprite が作られ、後片付けのときに削除されます。

**共有のしかた:** ゲートウェイと WebUI のセッションは、それぞれ専用の Sprite を使います。`delegate_task` のサブエージェントは親の Sprite を共有し、セッションを持たない処理（CLI、cron）はエージェントの既定の Sprite を共有します。

**任意の設定**は `plugins.entries.sprites.settings` の下に置きます（Plugins ハブでも変更できます）。`name_prefix`（すべての Sprite 名の `hermes-` の部分を置き換えます）、`scope`（`session` か、エージェントごとに Sprite を1つにする `instance`）、そして新しく作る Sprite に使う `image`、`max_cpus`、`max_ram_gb`、`max_disk_gb` です。無効な値があるとバックエンドは起動せず、`hermes doctor` がその値を示します。詳しくは [プラグインの README](https://github.com/NousResearch/hermes-plugin-sprites#settings) を参照してください。

### ターミナルバックエンドのよくある問題 {#common-terminal-backend-issues}

ターミナルのコマンドがすぐに失敗する場合や、ターミナルツールが無効と表示される場合は、次を確認してください。

- **Local** — 特別な要件はありません。使い始めるときに最も安全な既定の選択肢です。
- **Docker** — `docker version` を実行して、Docker が動いているか確かめます。失敗する場合は Docker を直すか、`hermes config set terminal.backend local` で切り替えます。
- **SSH** — `TERMINAL_SSH_HOST` と `TERMINAL_SSH_USER` の両方を設定する必要があります。どちらかが欠けていると、Hermes はわかりやすいエラーをログに出します。
- **Modal** — Modal を直接使うには、`MODAL_TOKEN_ID` と `MODAL_TOKEN_SECRET` の組が必要です。エージェントが1つだけの Hermes なら、代わりに `~/.modal.toml` でもかまいません。多重化したゲートウェイの振り分け先のエージェントでは、両方のトークンをそのエージェント自身の `.env`（またはシークレットの取得元）に設定する必要があります。Nous が管理する Modal（managed Modal）は、これらの代わりに Nous のツールゲートウェイを使います。確認するには `hermes doctor` を実行します。
- **Daytona** — `DAYTONA_API_KEY` が必要です。サーバー URL の設定は Daytona SDK が行います。
- **Singularity** — `singularity` プラグイン（`hermes plugins install singularity`）と、`$PATH` にある `apptainer` か `singularity` が必要です。HPC クラスターではよく入っています。
- **Sprites** — `sprites` プラグインと `SPRITES_TOKEN` が必要です。`hermes doctor` を実行すると、トークン、SDK、名前付けのチェック結果が表示されます。

迷ったときは、`terminal.backend` を `local` に戻し、まずそこでコマンドが動くことを確かめてください。

### 破棄時のリモートからホストへの状態の書き戻し {#remote-to-host-state-sync-on-teardown}

**SSH**、**Modal**、**Daytona** の各バックエンドでは、Hermes はセッション中に `~/.hermes/` の状態（認証情報のファイル、スキル、キャッシュ）をリモートのサンドボックスへ送り込み、破棄するときに**変更された状態ファイルをホストの元の場所へ書き戻します**。最初に送ったものと内容が違うファイル（内容のハッシュで比較します）は、元の場所にそのまま反映されます。同期対象のディレクトリの下にリモートで新しく作られたファイル（例: エージェントがリモートで作ったスキル）は、対応するホストのパスに書き戻されます。アップロード専用の認証情報のファイルが、ホスト側で上書きされることはありません。

- 書き戻しは、バックオフを挟みながら最大3回まで再試行します。2 GiB を超えるリモートのアーカイブは展開しません。状態のツリーがそれより大きい場合は、`config.yaml` で `terminal.sync_back_max_bytes`（バイト単位）を設定して上限を引き上げてください。リモートの `~/.hermes/` の下にある使用中のソケット（例: `gateway.sock`）は、転送を失敗させずにスキップします。
- ダウンロードしたアーカイブは、システムの一時ディレクトリの下（`hermes-sync-back-<pid>-*`）にいったん置かれます。強制終了されたプロセスが残したものは、次の書き戻しのときに回収されます。
- Docker と Singularity はバインドマウント（ホストのファイルシステムをそのまま見せる方式）を使うので、この仕組みは必要ありません。Sprites も独自の永続的なファイルシステムを持っているので、書き戻しは行いません。
- 対象になるのは Hermes の状態（`~/.hermes/`）で、サンドボックス内の任意の作業ファイルは**対象外**です。大事な成果物は、サンドボックスが破棄される前にエージェントに明示的に外へコピーさせてください（例: `scp`、`modal volume put`）。

### Docker のボリュームマウント {#docker-volume-mounts}

Docker バックエンドを使うときは、`docker_volumes` でホストのディレクトリをコンテナと共有できます。各項目は Docker 標準の `-v` の書式 `host_path:container_path[:options]` で書きます。

```yaml
terminal:
  backend: docker
  docker_volumes:
    - "/home/user/projects:/workspace/projects"   # Read-write (default)
    - "/home/user/datasets:/data:ro"              # Read-only
    - "/home/user/.hermes/cache/documents:/output" # Gateway-visible exports
```

次のような用途に便利です。
- エージェントに**ファイルを渡す**（データセット、設定ファイル、参考にするコード）
- エージェントから**ファイルを受け取る**（生成されたコード、レポート、書き出したファイル）
- ユーザーとエージェントが同じファイルを扱う**共有のワークスペース**

メッセージングゲートウェイを使っていて、生成したファイルをエージェントに
`MEDIA:/...` で送らせたい場合は、ホストからも見える書き出し専用のマウント
（例: `/home/user/.hermes/cache/documents:/output`）を用意するのがおすすめです。

- Docker の中ではファイルを `/output/...` に書き込みます
- `MEDIA:` には**ホストのパス**を書きます。例:
  `MEDIA:/home/user/.hermes/cache/documents/report.txt`
- ホスト上のゲートウェイのプロセスからもまったく同じパスが見える場合を除き、
  `/workspace/...` や `/output/...` は書き**ません**

:::warning
YAML ではキーが重複すると、あとに書いたキーが前のキーを何の警告もなく上書きします。すでに
`docker_volumes:` のブロックがあるなら、ファイルの後ろのほうにもう1つ
`docker_volumes:` キーを足すのではなく、新しいマウントを同じリストにまとめてください。
:::

環境変数でも設定できます: `TERMINAL_DOCKER_VOLUMES='["/host:/container"]'`（JSON 配列）。

### Docker の認証情報の受け渡し {#docker-credential-forwarding}

既定では、Docker のターミナルセッションがホストの認証情報を無差別に引き継ぐことはありません。コンテナ内で特定のトークンが必要な場合は、`terminal.docker_forward_env` に追加してください。

```yaml
terminal:
  backend: docker
  docker_forward_env:
    - "GITHUB_TOKEN"
    - "NPM_TOKEN"
```

Hermes は、並べた変数をそれぞれまず現在のシェルから探します。見つからない場合は、`hermes config set` で保存してあれば `~/.hermes/.env` の値を使います。

:::warning
`docker_forward_env` に並べたものは、コンテナ内で実行されるコマンドから見えるようになります。ターミナルセッションに見せてもかまわない認証情報だけを渡してください。
:::

### ホストのユーザーでのコンテナ実行 {#running-the-container-as-your-host-user}

既定では、Docker コンテナは `root`（UID 0）として動きます。`/workspace` やほかのバインドマウント内で作られたファイルはホスト上で root の所有になるため、セッションのあとホストのエディターで編集するには、先に `sudo chown` で所有者を変えなければなりません。Linux では、Hermes が root のコンテナを停止して削除するとき、そのコンテナ専用のサンドボックスのバインドマウント（`TERMINAL_SANDBOX_DIR` の下の `/root` と `/workspace`）にあるファイルの所有者を、先にユーザーへ戻します（`docker_volumes` やマウントしたホストのディレクトリは対象外で、rootless Docker と userns-remap の環境では行いません）。これらのサンドボックスのファイルは、所有者が誰であっても setuid/setgid ビットとファイルケーパビリティも外されます。そのため、コンテナがそこに残したものをホストで実行しても、昇格した権限で動くことはありません。削除されずに長く使われるコンテナでは、セッションが切り離されるとき、もう一度つながるとき、古いコンテナの一掃処理で削除される前に、（所有者は変えずに）この取り外しが行われます。エージェントが `MEDIA:` で送るファイルをゲートウェイが読めない場合（動作中のコンテナ内にある、root 所有で `chmod 600` の成果物など）は、配信の直前にそのファイルだけが、そのコンテナを通じてユーザーの所有に戻されます。そのため、コンテナの後片付けを待たずに届きます。ファイルのモード（権限）は、エージェントが設定したままです。`terminal.docker_run_as_host_user` フラグを使うと、すべてのマウントと、削除されずに長く使われるコンテナについて、これを解消できます。

```yaml
terminal:
  backend: docker
  docker_run_as_host_user: true   # default: false
```

有効にすると、Hermes は `docker run` コマンドに `--user $(id -u):$(id -g)` を付け足します。これで、バインドマウントしたディレクトリ（`/workspace`、`/root`、`docker_volumes` に書いたもの）に書き込まれるファイルは、root ではなくホストのユーザーの所有になります。引き換えに、コンテナ内では `apt install` も、`/root/.npm` のような root 所有のパスへの書き込みもできなくなります。両方が必要なら、`HOME` を root 以外のユーザーが所有しているベースイメージを使ってください（または、必要なツールをイメージのビルド時に入れておいてください）。

従来どおりの動作にしたい場合は `false`（既定値）のままにしておきます。作業の大半が「マウントしたホストのファイルを編集する」ことで、`sudo chown -R` にうんざりしているなら有効にしてください。

### snap パッケージの Docker（AppArmor） {#snap-packaged-docker-apparmor}

Docker を snap でインストールしたホスト（Ubuntu のクラウドイメージによくある構成です。例: Azure の VM）では、snap の AppArmor による閉じ込めがサンドボックスの強化フラグのうち2つを拒否し、コンテナが起動時に落ちます。

```
exec /sbin/docker-init: operation not permitted     # --init
exec /usr/bin/sleep: operation not permitted        # --security-opt no-new-privileges
```

これは snapd 側の制約（[LP#1908448](https://bugs.launchpad.net/snapd/+bug/1908448)）で、Hermes が検出して回避できるものではありません。snap ではなく Docker が提供する apt リポジトリから Docker をインストールする（推奨。強化はすべて有効なままです）か、次の設定を明示的に有効にしてください。

```yaml
terminal:
  docker_snap_compat: true   # drops --init and no-new-privileges; cap-drop, tmpfs, PID limits stay
```

有効にすると、サンドボックス内のゾンビプロセスは init に回収されなくなり、コンテナ内の setuid バイナリが権限を取り戻せるようになります。コンテナの起動時には警告がログに記録されます。

### 任意: 起動ディレクトリの `/workspace` へのマウント {#optional-mount-the-launch-directory-into-workspace}

Docker のサンドボックスは、既定では隔離されたままです。明示的に有効にしない限り、Hermes はホストの現在の作業ディレクトリをコンテナに渡し**ません**。

`config.yaml` で有効にします。

```yaml
terminal:
  backend: docker
  docker_mount_cwd_to_workspace: true
```

有効にした場合:
- `~/projects/my-app` から Hermes を起動すると、そのホストのディレクトリが `/workspace` にバインドマウントされます
- Docker バックエンドは `/workspace` を開始位置にして動きます
- ファイルツールとターミナルコマンドの両方が、同じマウント済みのプロジェクトを参照します

無効の場合、`docker_volumes` で明示的に何かをマウントしない限り、`/workspace` はサンドボックス専用の場所のままです。

セキュリティ上のトレードオフ:
- `false` はサンドボックスの境界を保ちます
- `true` にすると、Hermes を起動したディレクトリにサンドボックスが直接アクセスできます

この設定を有効にするのは、ホスト上の実際のファイルをコンテナに意図して操作させたいときだけにしてください。

このマウントは書き込み可能なので、Hermes は次のディレクトリのバインドを拒否します。ホームディレクトリ、Hermes のホーム（使用中のプロファイルのもの、Hermes を起動したときのもの、すべてのプロファイルを収めるルート）、これらのどれかを含むディレクトリ、そして `sessions/`、kanban ボードのデータベース、`profiles/` 以下の別のプロファイルなど、Hermes のホームの中にあるプロファイルの状態です。シンボリックリンクは先に解決してから判定します。Hermes がセッションを開始する作業ツリーのうち、kanban のタスクのワークスペース、プロファイルの `workspace/`、Docker サンドボックスの `workspace` は、引き続きマウントできます。これらは場所によって信頼されるので、そこに置いたファイルも一緒にマウントされます。Hermes のホームの中にある `hermes-agent` のインストール用チェックアウト（既定のインストール先）も拒否されます。許可すると、ホストが実行するコードをコンテナが書き換えられてしまうためです。サンドボックスの中で Hermes 自体を開発する場合は、`docker_volumes` でマウントしてください。このフラグを有効にして `~` から起動すると、警告がログに記録され、コンテナは自分の `/workspace` を使い続けます。代わりにプロジェクトのディレクトリでセッションを開始してください。`~/projects/my-app` のようなホームの中のディレクトリは、これまでどおりマウントされます。既存のコンテナを再利用する前には、そのマウントを確認します。拒否対象のディレクトリをバインドしているコンテナや、マウントを読み取れないコンテナは、再利用せずにそのまま残します（コンテナのキーを共有する別のセッションのものかもしれないためです）。そのうえで Hermes は次の候補を試すか（動作中のものを優先し、最大5つ）、新しいコンテナを起動します。このプロファイル自身が要求したものとみなされるのは、独立した `-v <source>:<destination>` の組（`docker_volumes` によるもの、または `docker_extra_args` の `-v`）で要求したバインドだけです。同じバインドでも、`docker_extra_args` に別の書き方（`--volume`、`--volume=…`、`--mount`）で書いたものは、ほかのバインドと同じように判定されます。再利用のときに受け入れてほしいバインドには `docker_volumes` を使ってください。再利用されなかったコンテナを手動で削除する（`docker rm -f <container>`）前に、どのプロファイルやセッションが作ったものか、その中で何も動いていないかを確認してください。

`terminal.cwd` に入っているホストのパス（たとえば Windows の `C:\Users\me\project` や、デスクトップアプリや TUI のセッションのワークスペース）が、コンテナの作業ディレクトリになることはありません。そのパスが `/workspace` にマウントされたディレクトリであれば、ファイルツールとターミナルコマンドは `/workspace` を使います。そうでなければ、コンテナは自分の作業ディレクトリを使い続けます。それでもファイルツールが作業ディレクトリに入れない場合、エラーにはシェルが出す生の `cd:` 行ではなく、使用中のバックエンドにとって無効な `terminal.cwd` が示されます。

### 永続シェル {#persistent-shell}

**ローカル**と **SSH** のバックエンドでは、ターミナルコマンドはどれも新しい `bash` プロセスで実行されます。Hermes はログインシェルの環境（PATH、プロファイルで export した変数、関数、エイリアス）を1回だけ取り込み、最初のコマンドをそのスナップショットから始めます。設定が無効なら、すべてのコマンドがそこから始まります。設定が有効なら、各コマンドは export した変数を次のコマンドのために保存します。ただし保存されるのは export した変数だけなので、プロファイルの関数やエイリアスは最初のコマンドのあとは使えなくなります。

| 対象 | 設定が有効（既定） | 設定が無効 |
|------|----------------------|-------------|
| 作業ディレクトリ（`cd ~/project`） | 引き継がれる | 引き継がれる |
| export した環境変数（`export FOO=bar`） | 引き継がれる | ログイン時の環境に戻る |
| ふつうのシェル変数（`MY_VAR=hello`） | 引き継がれ**ない** | 引き継がれない |
| セッションの途中で定義した関数・エイリアス | 引き継がれ**ない** | 引き継がれない |
| ログイン時の環境（PATH、プロファイルで export した変数） | 常にある | 常にある |
| プロファイルの関数・エイリアス | 最初のコマンドだけ | 常にある |

作業ディレクトリが常に引き継がれるのは、ファイル操作のツールが相対パスをそこから解決するためです。どちらのモードでも変数を残したいときは、`export` する（設定が有効な場合）か、シェルのプロファイルか `terminal.env_passthrough` に書いてください。

SSH バックエンドは `terminal.persistent_shell` を読みます。ローカルバックエンドには別のスイッチがあります。どちらも既定で有効です。各コマンドをログイン時の環境から始めるようにするには、次のように設定します。

```bash
hermes config set terminal.persistent_shell false   # SSH
export TERMINAL_LOCAL_PERSISTENT=false              # local
```

**優先順位:**

| バックエンド | 変数 | 既定値 |
|---------|----------|---------|
| SSH | `TERMINAL_SSH_PERSISTENT`、なければ `terminal.persistent_shell`（`TERMINAL_PERSISTENT_SHELL`） | `true` |
| ローカル | `TERMINAL_LOCAL_PERSISTENT` | `true` |

Docker、Modal、Daytona、Vercel Sandbox、プラグインのバックエンド（Singularity を含む）は、これらの設定を無視します。

各バックエンドについて詳しくは、[コードの実行](/hermes/docs/user-guide/features/code-execution/) と [README のターミナルの節](/hermes/docs/user-guide/features/tools/) を参照してください。

## スキルの設定 {#skill-settings}

スキルは、SKILL.md のフロントマターで独自の設定項目を宣言できます。これらはシークレットではない値（パス、好みの設定、分野ごとの設定）で、`config.yaml` の `skills.config` 名前空間の下に保存されます。

```yaml
skills:
  config:
    myplugin:
      path: ~/myplugin-data   # Example — each skill defines its own keys
```

**スキルの設定の仕組み:**

- `hermes config migrate` は有効なスキルをすべて走査して未設定の項目を見つけ、その場で値を入力するかどうかを尋ねます
- `hermes config show` は、すべてのスキル設定を「Skill Settings」の下に、どのスキルのものかと一緒に表示します
- スキルが読み込まれると、解決済みの設定値が自動的にスキルのコンテキストに注入されます

**値を手動で設定する場合:**

```bash
hermes config set skills.config.myplugin.path ~/myplugin-data
```

自作のスキルで設定項目を宣言する方法について詳しくは、[スキルを作る — 設定項目](/hermes/docs/developer-guide/creating-skills/#config-settings-configyaml) を参照してください。

### 毎セッションでのスキルの自動読み込み {#auto-loading-skills-every-session}

スキルを固定しておくと、どの画面でも、新しいセッションを開始するたびにそのスキルの全体が読み込まれます。

```yaml
skills:
  auto_load:
    - my-workflow
    - github
```

このリストは、セッションごとにシステムプロンプトを最初に組み立てるときに1回だけ解決されます（そのためプロンプトはキャッシュが効いたままになり、編集は次のセッションから反映されます）。見つからないスキルや無効にしたスキルは、警告を出して飛ばします。`--ignore-rules` / `HERMES_IGNORE_RULES=1` を指定すると、このリストは使われません。設定はエージェント単位です。[CLI 画面 — 設定でいつも自動読み込みする](/hermes/docs/user-guide/cli/#persistent-auto-load-via-config) を参照してください。

### スキル一覧の説明の表示幅 {#skill-index-description-width}

システムプロンプトには、すべてのスキルが `name: description` の形で並びます。モデルがどのスキルを使うかを選ぶときの主な手がかりは、この説明です。既定では、各行に説明の最初の60文字だけが表示されます。スキルを使うきっかけになる言葉が、説明の60文字目より後ろにある場合は、この値を大きくしてください。

```yaml
skills:
  index_desc_limit: 200   # default: 60; accepted range 60–1024
```

行を長くすると、セッションのたびにプロンプトのトークンを多く使います（説明が60文字より長いスキル1つにつき、増えた4文字ごとにおよそ1トークン）。`skill_manage`、`/learn`、キュレーターも同じ幅を使うので、エージェントはこの幅いっぱいまで説明を書くことがあります。同梱のスキルは、引き続き60文字という作成時の基準に従います。新しいセッションから反映され、設定はエージェント単位です。

### エージェントによるスキル書き込みの検査 {#guard-on-agent-created-skill-writes}

エージェントが `skill_manage` でスキルを作成、編集、パッチ適用、削除するとき、Hermes は必要に応じて、新しい内容や更新後の内容に危険なキーワードのパターン（認証情報の収集、明らかなプロンプトインジェクション、外部への持ち出しの指示）がないかを走査できます。このスキャナーは**既定で無効**です。正当な理由で `~/.ssh/` に触れたり `$OPENAI_API_KEY` に言及したりする実際のエージェントの作業が、この経験則による判定にあまりに頻繁に引っかかっていたためです。エージェントのスキル書き込みが反映される前にスキャナーから確認を求められるようにしたい場合は、再び有効にしてください。

```yaml
skills:
  guard_agent_created: true   # default: false
```

有効にすると、スキャナーに引っかかった `skill_manage` の書き込みは、スキャナーの判断理由を添えた承認の確認として表示されます。承認した書き込みは反映され、拒否した書き込みはエージェントに理由を説明するエラーを返します。

バックグラウンドで動く自己改善のレビューからの書き込みは、この設定にかかわらず常に走査されます。このレビュー用に分岐したエージェントには `terminal()` がないので、スキルを書き込む手段は `skill_manage` しかないためです。走査で内容に問題が見つかった場合や、走査を最後まで終えられなかった場合、その書き込みは止められます。保留になったレビューの書き込みを `/skills approve` で承認するときも、同じ走査が行われます。

### スキル書き込みの承認 {#write-approval-for-skill-writes}

上の内容スキャナーとは別に、`skills.write_approval` を使うと、`skill_manage` ツールを通したスキルの書き込み（作成／編集／パッチ適用／削除／付属ファイル）のすべてに明示的な承認を必須にできます。危険なコマンドと同じ、承認・拒否の仕組みです。

```yaml
skills:
  write_approval: false   # false = write freely (default) | true = stage every write for review
```

有効にすると、スキルの書き込みは `~/.hermes/pending/skills/` の下で保留になり、`/skills pending`、`/skills diff <id>`、`/skills approve <id>`、`/skills reject <id>` で確認します。CLI からでも、どのメッセージングプラットフォームからでも操作できます。実行中に `/skills approval on|off` で切り替えられます。記憶にも同じ関門があります（後述の `memory.write_approval`）。どちらの関門も、汎用のファイル操作ツールやターミナルによる直接の編集は対象外です。詳しい手順: [エージェントのスキルの書き込みに関門を置く](/hermes/docs/user-guide/features/skills/#gating-agent-skill-writes-skillswrite_approval)

## 記憶の設定 {#memory-configuration}

```yaml
memory:
  memory_enabled: true
  user_profile_enabled: true
  memory_char_limit: 2200   # ~800 tokens
  user_char_limit: 1375     # ~500 tokens
  write_approval: false     # true = require approval for memory-tool writes
```

`memory.write_approval: true` にすると、`memory` ツールを通した書き込みは、反映される前に承認が必要になります。対話中の CLI のターンでは、その場で確認を求めます。メッセージングのセッションと、バックグラウンドで動く自己改善のレビューでは、書き込みを保留にして `/memory pending` → `/memory approve <id>` / `/memory reject <id>` での確認を待ちます。実行中に `/memory approval on|off` で切り替えられます。[記憶への書き込みを制御する](/hermes/docs/user-guide/features/memory/#controlling-memory-writes-write_approval) を参照してください。

## コンテキストファイルの切り詰め {#context-file-truncation}

自動で読み込むコンテキストファイルごとに、先頭と末尾を残す切り詰めをかける前に Hermes が読み込む量を決めます。対象は `SOUL.md`、`.hermes.md`、`AGENTS.md`、`CLAUDE.md`、`.cursorrules` など、システムプロンプトに注入されるファイルです。`read_file` ツールには影響**しません**。

```yaml
context_file_max_chars: null  # default — dynamic cap scaled to the model's context window (floor 20K, ceiling 500K chars)
```

動的な上限ではなく固定の上限にしたい場合は、正の整数を指定します。

```yaml
context_file_max_chars: 25000
```

各コンテキストファイルの読み込みには、`context_file_read_timeout`（単位は秒、既定は `5.0`）による時間の上限もあります。これより読み込みに時間がかかるファイル（よくあるのは iCloud Drive、OneDrive、NFS のようなネットワーク上のファイルシステムにある場合）は警告を出して飛ばされ、システムプロンプトの残りはそのまま読み込まれます。

```yaml
context_file_read_timeout: 5.0
```

## ファイル読み込みの安全策 {#file-read-safety}

1回の `read_file` 呼び出しで返せる量を決めます。上限を超える読み込みはエラーで拒否され、そのエラーで `offset` と `limit` を使って範囲を狭めるようエージェントに伝えます。これにより、minify された JS バンドルや大きなデータファイルを1回読んだだけでコンテキストウィンドウがあふれるのを防ぎます。

```yaml
file_read_max_chars: 100000  # default — ~25-35K tokens
```

コンテキストウィンドウの大きいモデルを使っていて、大きなファイルをよく読むなら上げてください。コンテキストの小さいモデルでは、読み込みを効率よく保つために下げてください。

```yaml
# Large context model (200K+)
file_read_max_chars: 200000

# Small local model (16K context)
file_read_max_chars: 30000
```

エージェントは、ファイルの重複した読み込みも自動で省きます。ファイルの同じ範囲を2回読み、その間にファイルが変わっていなければ、内容を送り直す代わりに軽い代替の応答（スタブ）を返します。この記録はコンテキスト圧縮のときにリセットされるので、内容が要約されて消えたあとでも、エージェントはファイルを読み直せます。

## ツールの出力の切り詰め上限 {#tool-output-truncation-limits}

Hermes が切り詰める前にツールが返せる生の出力の量は、互いに関連する3つの上限で決まります。

```yaml
tool_output:
  max_bytes: 50000        # terminal output cap (chars)
  max_lines: 2000         # read_file pagination cap
  max_line_length: 2000   # per-line cap in read_file's line-numbered view
```

- **`max_bytes`** — `terminal` コマンドの stdout と stderr を合わせた出力がこの文字数を超えると、Hermes は先頭の40%と末尾の60%を残し、その間に `[OUTPUT TRUNCATED]` という通知を挟みます。既定値は `50000` です（一般的なトークナイザーで約12-15Kトークン）。
- **`max_lines`** — 1回の `read_file` 呼び出しで指定できる `limit` パラメーターの上限です。これを超える指定はこの値まで切り下げられるので、1回の読み込みでコンテキストウィンドウがあふれることはありません。既定値は `2000` です。
- **`max_line_length`** — `read_file` が行番号付きの表示を出すときに、1行ごとにかかる上限です。これより長い行はこの文字数で切り詰められ、後ろに `... [truncated]` が付きます。既定値は `2000` です。

コンテキストウィンドウが大きく、1回の呼び出しでより多くの生の出力を受け止められるモデルでは、上限を上げてください。コンテキストの小さいモデルでは、ツールの結果を小さく保つために下げてください。

```yaml
# Large context model (200K+)
tool_output:
  max_bytes: 150000
  max_lines: 5000

# Small local model (16K context)
tool_output:
  max_bytes: 20000
  max_lines: 500
```

### ツールの結果の退避上限 {#tool-result-spillover-budget}

切り詰めとは別に、大きすぎるツールの*結果*は、切り捨てずにディスクに退避されます。出力の全体は `$HERMES_HOME/cache/spillover/` の下に保存され、コンテキスト内の内容はプレビューと保存先ファイルのパスに置き換わります（そのファイルは `offset`/`limit` を指定した `read_file` で読めるほか、`execute_code` で処理することもできます）。結果1件あたりの汎用の退避のしきい値は100,000文字で、コンテキストの小さいモデルでは自動的に引き下げられます。退避したファイルは、どれかのセッションの会話の記録がそれを指している限り残り、そのセッションが削除されるか整理されると一緒に消えます。ゲートウェイが1時間ごとに行う後片付けと、各プロセスで最初に行う退避では、どこからも参照されていないファイルのうち、セッションの保持期間（`sessions.retention_days`、既定は90日、24時間を下回ることはありません）より古いものだけを掃除します。そのため、あとで再開したセッションでも、会話の記録が指しているファイルは見つかります。先回りの刈り込みで短くしたツールの結果の元の内容（`$HERMES_HOME/cache/pruned/`、下記参照）も、同じように保持され、同じように掃除されます。

MCP ツールの結果（`mcp_*` という名前のツール）は、より厳しい既定値の **50,000文字** で退避されます。MCP サーバーは、ページ分割されていない大きなペイロード（ツール探索用のカタログ、まとめて実行した結果）を日常的に返します。この既定値がなければ、これらは汎用のしきい値を下回ったままコンテキストに残り、以降のターンのたびにコンテキストを膨らませてしまうためです。何も失われることはなく、結果の全体はディスクに保存されています。しきい値は次の設定で上書きできます。

```yaml
tool_budget:
  mcp_result_size_chars: 50000   # per-result spillover threshold for mcp_* tools
```

MCP のしきい値は、常に汎用の結果1件あたりのしきい値（コンテキストに合わせて引き下げられている場合があります）を上限とします。そのため値を上げても、使用中のモデルのウィンドウが許す量を超えることはありません。

Hermes は**プロバイダー側での省略**も知らせます。MCP や Web ツールの結果に、提供元自身による切り詰めの目印（`...N more items`、`"has_more": true`、「saved to sandbox」という注記）が含まれている場合、結果に1行の通知を付け足します。通知では、見えているデータが不完全なので、一覧を完全なものとして扱う前に、ページ送りや再取得で続きを取るべきだと警告します。

## ツールセットの一括無効化 {#global-toolset-disable}

CLI とゲートウェイのすべてのプラットフォームで特定のツールセットを1か所の設定で
止めるには、`agent.disabled_toolsets` の下にその名前を並べます。

```yaml
agent:
  disabled_toolsets:
    - memory       # hide memory tools + MEMORY_GUIDANCE injection
    - web          # no web_search / web_extract anywhere
```

この設定は、プラットフォームごとのツール設定（`hermes tools` が書き込む
`platform_toolsets`）の**あと**に適用されます。そのため、ここに並べたツールセットは、
あるプラットフォームの保存済みの設定にまだ載っていても、必ず取り除かれます。
`hermes tools` の UI で15以上のプラットフォームの行を編集する代わりに、
「X をどこでも無効にする」ためのスイッチを1つで済ませたいときに使ってください。

取り除くのはツール単位です。そのため、ここに並べたツールセットは、同じツールを含む
有効なツールセットからも、そのツールを取り除きます。たとえば `search`（中身は `web_search` だけ）は、
有効な `web` から `web_search` を外します。`hermes tools list` と `hermes doctor` は、
このようにツールを失った有効なツールセットを知らせます。また、`hermes tools` でツールセットを有効にすると
（チェックリスト、`hermes tools enable`、デスクトップアプリ、ダッシュボードのどれでも）、有効なツールセットで
すべて賄えるようになった項目は、ここから消えます。

リストを空にするか、このキー自体を書かなければ、何も起きません。

## Git ワークツリーによる分離 {#git-worktree-isolation}

同じリポジトリで複数のエージェントを並行して動かすために、分離された git ワークツリーを有効にできます。

```yaml
worktree: true    # Always create a worktree (same as hermes -w)
# worktree: false # Default — only when -w flag is passed
```

有効にすると、CLI のセッションごとに、専用のブランチを持つ新しいワークツリーが `.worktrees/` の下に作られます。エージェントは互いに干渉せずに、ファイルの編集、コミット、push、PR の作成ができます。変更の残っていないワークツリーは終了時に削除され、変更が残っているものは手動で回収できるよう残されます。

既定では、新しいワークツリーは**直前に fetch したリモートの先端**（現在のブランチの upstream、なければリモートの既定ブランチ）から分岐します。そのため、古くなっているかもしれないローカルクローンの `HEAD` からではなく、プロジェクトの最新の状態から作業を始められます。これにより、PR の差分が実際の変更だけに収まり、ローカルクローンが遅れていた分まで引き継ぐことがありません。代わりにローカルの `HEAD` から分岐させたい場合は `worktree_sync: false` を設定します。オフラインのときや、クローンの現在の状態そのものを意図して起点にしたいときに便利です。リモートに接続できない場合は、自動的にローカルの `HEAD` に切り替えます。

```yaml
worktree_sync: true    # Default — branch from the fetched remote tip
# worktree_sync: false # Branch from local HEAD (offline / pinned base)
```

ディスクの空きがほとんどないとき、Hermes は新しい worktree の作成を拒否します。`.worktrees/` のあるディスクには、`worktree_min_free_gb` の空きに加えて、チェックアウトのサイズの2倍の空きが必要です（worktree を繰り返し作るエージェントは、ディスクがいっぱいになるよくある原因です）。拒否のメッセージには、現在の空き容量と対処方法が示されます。`hermes worktree prune --emergency` で空きを作る、余裕の設定を下げるか無効にする、今回だけ続行する、のいずれかです（[Git Worktrees](/hermes/docs/user-guide/git-worktrees/#when-the-disk-is-nearly-full) を参照）。

```yaml
worktree_min_free_gb: 2   # Default; 0 turns the check off
```

リポジトリのルートに `.worktreeinclude` を置くと、gitignore の対象になっているファイルのうち、ワークツリーにコピーしたいものを指定することもできます。

```
# .worktreeinclude
.env
.venv/
node_modules/
```

## コンテキスト圧縮 {#context-compression}

Hermes は、長い会話をモデルのコンテキストウィンドウに収めるため、自動で圧縮します。圧縮に使う要約モデルは別の LLM 呼び出しとして動くので、任意のプロバイダーやエンドポイントを指定できます。

圧縮の設定はすべて `config.yaml` にあります（環境変数はありません）。

### 全項目一覧 {#full-reference}

```yaml
compression:
  enabled: true                                     # Toggle compression on/off
  progress_notices: false                           # Opt-in: deliver routine compression progress notices to chat platforms — see below
  threshold: 0.50                                   # Compress at this % of context limit
  threshold_tokens: null                            # Absolute token cap (optional) — takes lower of ratio vs absolute
  target_ratio: 0.20                                # Fraction of threshold to preserve as recent tail
  tail_mode: lean                                   # Tail retention: "lean" (default — clamped 2.5% tail, 10K-25K, never above 20% of the window, with a detailed session log + anchor index + session_search recovery pointers in the summary, all from ONE auxiliary summarizer call; ~3x fewer retained tokens after compaction) or "legacy" (0.20×threshold verbatim tail)
  protect_last_n: 20                                # Min recent messages to keep uncompressed
  protect_first_n: 3                                # Non-system head messages pinned across compactions (0 = pin nothing)
  idle_compact_after_seconds: 0                     # Opt-in idle compaction (0 = disabled) — see below
  prepare_ahead: true                               # Prepare the next summary in the background — see below
  hygiene_hard_message_limit: 5000                  # Gateway safety valve — see below
  hygiene_timeout_seconds: 30                       # Max seconds of NO summary-model output before hygiene compression is cut off
  hygiene_total_ceiling_seconds: 600                # Absolute cap on the hygiene wait even while tokens are still streaming
  hygiene_max_turn_hold_seconds: 10                 # Max wall-clock the incoming turn waits on hygiene compression before proceeding uncompressed — see below
  hygiene_failure_cooldown_seconds: 300             # First rung of the per-session hygiene-failure backoff (x1/x3/x9, capped at 1h)
  context_timeout_seconds: 120                      # Inactivity budget for in-agent compress_context (loop /compress / preflight) — see below
  context_total_ceiling_seconds: 600                # Absolute cap on the *pre-commit* in-agent compress_context wait even while tokens are still streaming (an already-started session-store commit is never abandoned; overruns are logged + surfaced)
  context_hard_ceiling_seconds: 0                   # Opt-in outer limit on that wait that prompt reading cannot extend (0 = off) — see below
  proactive_prune_tokens: 0                         # Tokens trigger for the no-LLM tool-result prune (0 = off; see below)
  proactive_prune_min_result_chars: 8000            # Prune's summarize pass only touches tool results larger than this (clamped >= 200)
  proactive_prune_min_reclaim_tokens: 4096          # Prune only commits when it reclaims at least this many tokens (0 = commit any)

# The summarization model/provider is configured under auxiliary:
auxiliary:
  compression:
    model: ""                                       # Empty = use main chat model. Override with e.g. "google/gemini-3-flash-preview" for cheaper/faster compression.
    provider: "auto"                                # Provider: "auto", "openrouter", "nous", "codex", "main", etc.
    base_url: null                                  # Custom OpenAI-compatible endpoint (overrides provider)
```

:::info 旧来の設定の移行
`compression.summary_model`、`compression.summary_provider`、`compression.summary_base_url` を含む古い設定は、初回の読み込み時（設定バージョン17）に `auxiliary.compression.*` へ自動で移行されます。手作業は必要ありません。
:::

`progress_notices`（既定は `false`）は、**通常の**圧縮の進行状況をチャットプラットフォーム（Telegram、Discord、Slack など）に届けるかどうかを決めます。自動の圧縮は、チャットの画面には何も表示しない設計です。バックグラウンドで動き、記録はサーバー側のログにだけ残ります。チャットプラットフォームでも通常の進行の流れを見たい場合は、`progress_notices: true` にして明示的に有効にします。表示されるのは、開始を知らせる「Compacting context…」、送信前チェック（preflight）や API 呼び出しの直前に発動する圧縮、アイドル時の圧縮、再試行の進み具合（「Compressed 30 → 12 messages, retrying…」）、完了を知らせる「Context compaction complete」です。この切り替えの対象は圧縮の状況表示だけです。圧縮と関係のない運用上の通知（補助モデルの失敗、プロバイダーのレート制限や再試行に関するやり取り）は、どちらの設定でも表示されません。圧縮の**失敗**の通知と、手動の `/compress` への応答は、この設定に関係なく常に表示されます。稼働中のゲートウェイでこの値を変えると、次のメッセージから反映されます。

`hygiene_hard_message_limit` は、ゲートウェイだけで使う**圧縮前の安全弁**です。抜け出せない悪循環を断ち切るためにあります。大きくなりすぎたセッションで API 呼び出しの切断が続くと、ゲートウェイはトークン使用量のデータを受け取れません。そのためトークン数に基づくしきい値が発動せず、会話の記録は増え続け、切断はさらに悪化します。このメッセージ数による下限は、メッセージ数だけを見て発動します（メッセージ数は API が失敗していても常に分かります）。これで圧縮を強制し、セッションを立て直します。既定値は `5000` です。コンテキストの大きい（1M+）モデルで何千回も短いターンを重ねるセッションも含め、通常のセッションよりはるかに大きい値です。そうしたセッションは、この値に届くずっと前にトークンのしきい値で圧縮されます。特殊なプラットフォームではさらに上げ、より積極的に圧縮させたいときは下げてください。稼働中のゲートウェイでこの値を変えると、次のメッセージから反映されます（下記参照）。

同じ上限は、ターンの開始時点までに事前圧縮（hygiene）が終わっていないときに、**モデルに送る内容の上限**としても働きます。失敗時は止める（fail closed）考え方で、上限を超える分はモデルに送りません。事前圧縮が終わっていないのは、ターンの保留上限が切れた、要約がタイムアウトまたは失敗した、失敗後のクールダウン中である、別の圧縮がまだ進行中である、圧縮が無効になっている、といった場合です。そのときゲートウェイは、先頭にあるシステムやセットアップの行と最新のメッセージを、合計で最大 `hygiene_hard_message_limit` 件まで残します。残した末尾部分が、呼び出し元のない孤立したツールの結果から始まることはありません。削られるのは、そのターン1回分の送信内容だけです。ディスク上の会話の記録には手を付けず、何も削除しません。あとから届いた要約は、そのまま採用されます。この仕組みがあるので、圧縮が何度も間に合わなくても、1週間続いた DM の履歴全体が圧縮されないままモデルに送られることはありません。

`hygiene_timeout_seconds` は、エージェントを動かす前に行うこの圧縮に対する、ゲートウェイの**無応答の許容時間**です。合計の経過時間の上限ではありません。圧縮の要約はモデルからストリーミングで受け取り、トークンが1つ届くたびに処理が進んでいるとみなします。まだ生成を続けている遅い推論モデルは、そのたびに自分の期限を延ばすので、遅くても正常に動いている要約モデルが生成の途中で打ち切られることはありません。要約モデルがこの秒数のあいだ**何も出力しなかった**とき（バックエンドの停止、接続のハング、プロバイダーの無応答）だけ、ゲートウェイは止まったように見せる代わりに、ユーザーへ警告し、届いたメッセージを圧縮せずに処理し、セッションごとの一時的な失敗クールダウンを記録します。

`hygiene_total_ceiling_seconds`（既定は `600`）は、トークンがまだ届き続けていても、待ち時間の合計を制限します。そのため、ごく少しずつしか流れてこない異常なストリームが、ターンをいつまでも足止めすることはありません。この値は `hygiene_timeout_seconds` を下回らないよう調整されます。llama.cpp のサーバーがプロンプトを読み込んでいる時間は、この合計に数えません（`context_total_ceiling_seconds` を参照）。

`hygiene_max_turn_hold_seconds` を設定しないままにしておくと、ゲートウェイがローカルでのその場の圧縮（セッション ID を変えない圧縮）をバックグラウンドで終わらせている間も、テキストのターンを先に進められます。そのためには、保護（フェンス）された同じワーカーがまだそのセッションを受け持っていることをゲートウェイが確認し、履歴の全体と応答が収まると見積もれる必要があります。待機中のメッセージは、前のターンが保存されたあとで、もう一度受け付けの判定を受けます。そのワーカーが動いている間は、ツールとリクエストの上書きを反映したあとで、モデルへのリクエストを毎回確認し直します。履歴が大きくなりすぎた場合、ゲートウェイは残りの上限の範囲で待ち、途中を切り落とした履歴を送る代わりに、再試行をお願いすることがあります。ワーカーが終わると、通常のコンテキスト管理に戻ります。`10` を含め、上限を明示的に設定した場合は、これまでどおり時間を区切って待ちます。出力用に確保する量がわからない場合と、セッション ID を切り替えるセッションの場合も、時間を区切った待ち方のままです。

`hygiene_max_turn_hold_seconds`（既定は `10`）は、ゲートウェイの**ターンの保留上限**です。届いたメッセージを事前圧縮の完了待ちで保留しておける最大の経過時間で、これを過ぎるとゲートウェイは待つのをやめ、圧縮前の会話の記録のまま処理を進めます。この設定があるのは、`hygiene_total_ceiling_seconds` だけでは、チャットのトランスポート（通信の仕組み）のアイドルタイムアウトよりはるかに長いあいだ、接続に何も流れない状態が続きうるからです。トークンを流し続ける要約モデルは無応答の計測区間をリセットし続けるので、ターンの保留上限がないと、ユーザーには1バイトも届かないまま、待ち時間が上限近くまで延びることがあります。すると Telegram（や同様のトランスポート）は接続を切り、ターンが固まったように見えます。ターンの待ち時間をこの上限（一般的なトランスポートのアイドルタイムアウトである約30秒より十分短い値）で打ち切るので、メッセージには必ずすばやく応答が返ります。**上限が切れても圧縮は失われません**。ワーカーは切り離されたまま動き続けます。そのコミットがウォーターマークで保護（フェンス）されている場合（セッション DB があれば通常はそうです）は、コミットの受け付けも維持されます。そのため、完成した要約は次の安全な区切りで採用され、待つのをやめたあとに追加されたターンは、並行して積み上がった末尾部分としてそのまま残ります。これがとくに効くのは、推論の段階だけで上限を超えることのある**思考・推論型の要約モデル**（DeepSeek、QwQ など）です。こうしたモデルの要約は、届かないままになるのではなく、1ターン遅れて届きます。コミットを安全に保護できない場合、遅れて届いた結果は破棄され（`CompressionCommitFence`）、それより新しいターンを上書きすることはありません。同じターンのうちに圧縮を反映させたく、使っているトランスポートがその待ち時間に耐えられるなら上限を上げてください。とても遅いバックエンドでもすばやく立ち直らせたいなら下げてください。先に始まった圧縮を待つ必要があるメッセージにも、同じ上限が適用されます。待っている間に圧縮がコミットされると、新しいターンは更新後の履歴を読み込みます。

`hygiene_failure_cooldown_seconds` は、事前圧縮がタイムアウトまたは中断したあとの、このセッションごとのクールダウンを決めます。クールダウン中、ゲートウェイは大きくなりすぎた同じセッションに対して、事前圧縮を繰り返し試みません。これで、メッセージが届くたびに同じ壊れた補助バックエンドで足止めされることを防ぎます。それでも、`/compress`、`/reset`、またはあとで正常に終わったターンによって、セッションを立て直せます。

この値は固定の間隔ではなく、段階的に長くなるはしごの**最初の段**です。同じセッションで失敗が続くと、待ち時間はこの値の `1x`、`3x`、`9x` と延び、上限は1時間です。そのため、要約モデルが壊れたままのセッションは、決まった間隔で延々と再試行するのではなく、間隔を広げていきます。実際に会話の記録を縮められた実行があれば、最初の段に戻ります。段階の引き上げはセッションごとで、そのプロセスの中だけで管理されます。そのため、ゲートウェイを再起動すると最初の段に戻りますが、クールダウンの期限そのものは引き継がれます。

`context_timeout_seconds`（既定は `120`）は、エージェント内で行う `compress_context`（会話ループ中の圧縮、送信前チェックでの圧縮、手動の `/compress`）に対する、同じ種類の**無応答の許容時間**です。これにより、ハングした要約モデルがセッションをいつまでも止めることはありません。要約のトークンがストリーミングで届けば待ち時間は延び、この無応答の許容時間で打ち切られるのは何も返さないワーカーだけです（ストリーミングを続けるワーカーにも、後述の `context_total_ceiling_seconds` による上限はかかります）。この許容時間は、補助タスクとしての圧縮リクエスト自体のタイムアウト（`auxiliary.compression.timeout`、最小300秒）を下回りません。そのため、リクエスト自体があきらめるより先に、ホストが無応答の要約モデルを見限ることはありません。最初のトークンを出す前に考え込む推論型の要約モデルや、ストリーミングできない経路にも、プロバイダー呼び出しと同じ時間が与えられます。タイムアウトすると、全体で共通のコミット前の上限にまだ時間が残っていて、ターンが中断されていなければ、Hermes は `auxiliary.compression.fallback_chain` のうち最初に使えるエントリーで要約を1回だけ再試行します（そのエントリーが独自の `timeout` を指定していればそれを使いますが、残っているコミット前の時間を超えることはありません）。止まった経路は例外を出さないので、補助クライアント自身のフォールバック（失敗したときの切り替え先）処理ではこれを検知できないためです。その再試行も失敗した場合や、フォールバックチェーンを設定していない場合に何が起きるかは、リクエストがまだモデルのコンテキストウィンドウに収まるかどうかで決まります。収まると見積もられたリクエストは、そのターンでは圧縮せずに送ります。ただし、プロバイダーがすでに長すぎるとして拒否していた場合は、ターンを終えます（要約失敗のクールダウンがあるので、再試行が毎ターン繰り返されることはありません）。ウィンドウを超えるリクエストはそもそも送れないので、Hermes はターンを終わらせる代わりに、決まった手順で作るフォールバックの要約（古いツールの結果を刈り込み、要約するはずだった中間部分を定型の引き継ぎ文に置き換えたもの）のコミットを試みます（以前にタイムアウトや上限による失敗があり、そのあとまだ圧縮が一度も成功していない場合は、収まるかどうかを判定する前に、どのリクエストに対してもこの決まった手順を試みます）。それ以外の場合に「compression timed out」という復旧用の結果でターンを終える（メッセージングゲートウェイではセッションも自動でリセットされる）のは最後の手段です。これは、どの復旧手段でも要約をコミットできず、しかもリクエストが収まるとわかっていないか、プロバイダーにすでに拒否されているときに行います。たとえば、ウィンドウの大きさがわからないまま初めて止まった場合や、決まった手順の処理が失敗した、タイムアウトした、または会話の記録を縮められなかった場合です。`0` にすると無効になります。ターンの開始時に行う送信前チェックでの圧縮が、ウィンドウを超えたままのリクエストに対して何も削れなかった場合は（一時的なロックやクールダウンで飛ばした場合と、上記のように扱われるタイムアウトは除きます）、モデルが受け付けられないリクエストを送る代わりに、新しいセッション（`/new`）を始めるよう案内して、すぐにターンを終えます。ゲートウェイでのセッションの事前圧縮は、独自の `hygiene_timeout_seconds` の経路を使い続け、二重に制限がかかることはありません。

`context_total_ceiling_seconds`（既定は `600`）は、トークンがまだ届き続けていても、エージェント内の**コミット前**の待ち時間（要約とストリーミングの段階）を制限します。この値は `context_timeout_seconds` を下回らないよう調整されます。llama.cpp のサーバーがプロンプトを読み込んでいる時間は、この合計に数えません。ノートパソコンの GPU では、15万トークンの会話を読み込むだけで上限を超えることがあるからです。サーバーは読み込みの進み具合を知らせてきます。新しく読み込んだトークンの報告が届くたびに、その読み込みにかかった時間だけ期限が延びます。何も読み込まずに報告だけを送ってくるサーバーには時間を足しません。また、報告と報告のあいだには無応答のタイムアウトが引き続き効きます。すでにモデルのコンテキストウィンドウを超えているリクエストでは、コミット前の待ち時間はこの上限ではなく、`context_timeout_seconds` 1回分で打ち切られます。そうしたリクエストはどのみち圧縮せずには送れません。そのうえ、何も削れないままストリーミングを続ける要約があると、毎ターン、上限いっぱいまでセッション（と Desktop の UI）が止まってしまいます。この場合は、決まった手順で作るフォールバックの要約が圧縮を引き受けます。要約モデルにどうしても長い時間が必要なら、`context_timeout_seconds` を上げてください。厳密な保証は次のとおりです。**要約の段階はこの上限で打ち切られ、コミットの段階がこの上限を超えた場合はログに残して知らせます。** ワーカーが圧縮のコミットの保護区間（フェンス）に入り、セッションストアへの書き込みが始まったあとは、コミットを途中で放棄することはありません。放棄すると会話の記録が食い違うおそれがあるからです。ただし、黙って待ち続けることはしません。コミットが上限を超えて続くと、Hermes は超過をログに記録し（WARNING。繰り返すと ERROR に引き上げ）、ユーザーに見える警告チャンネルで1回だけの警告を送り、コミットが終わるまで区切った時間ずつ待ち続けます。要約の段階で上限が切れると、要約モデルのストリームは、どの補助の送信形式（chat.completions、Codex Responses、Anthropic Messages）でもその瞬間に閉じられます。誰も待っていない接続で、放棄した要約が最後まで課金されることはなく、そのセッションのリース（占有権）は次の試行のために解放されます。

`context_hard_ceiling_seconds`（既定は `0` で無効）は、ローカルサーバーがプロンプトを読むのにどれだけ時間がかかっても、決まった時間内に圧縮を終わらせたい人のための、いちばん外側の上限です。圧縮を要求した時点から数えるので、セッションの圧縮用リースを待つ時間もリクエストを準備する時間も含まれ、プロンプトの読み込みが進んでいても期限は延びません。要約モデルのフォールバックによる再試行も、同じ上限を共有します。期限が来ると圧縮は一度停止し、あとから届いた要約は確定されません。会話は元のやり取りの記録を保つので、次のターンか `/compress` でもう一度試せます。ローカルサーバーの呼び出し中にマシンがスリープしていた時間は、この場合も数えません。決まった手順で作るフォールバックの要約（モデルを呼び出さないもの）はこの上限の対象外で、ゲートウェイのセッションの事前圧縮（hygiene）には、これまでどおり独自の `hygiene_*` の上限が使われます。

`protect_first_n` は、先頭にある**システム以外の**メッセージのうち、何件をすべての圧縮で固定して残すかを決めます。既定値は `3` です。最初のユーザーとアシスタントのやり取りがどの要約でも残るので、もともとの目的が見えたままになります。圧縮を何度も繰り返しながら長く続くセッションで、最初のターンがもう関係ない場合は、`protect_first_n: 0` にしてください。固定されるのは、システムプロンプト、要約、末尾部分だけになります。システムプロンプト自体は、この設定に関係なく常に残ります。

圧縮は常に**その場で**行われます。メッセージの一覧を書き換え、**セッション ID を切り替えずに**システムプロンプトを作り直します。会話は最初から最後まで1つの ID を持ち続けます（`parent_session_id` の連鎖はなく、セッション一覧で `name #2` / `#3` と番号が振り直されることもありません）。圧縮で何かが消えるわけではありません。使用中のコンテキストは圧縮されますが、圧縮前のターンは同じ ID のままアーカイブ扱いになります（非アクティブ／圧縮済みの印が付きます）。削除はされず、`session_search` で検索でき、元に戻すこともできます。`compression.in_place` キーは非推奨で、指定しても無視されます。既存の設定に `in_place: false` が残っていても読み込みは通り、非推奨の警告を1回だけログに出したうえで、その場で圧縮します。警告を出さないようにするには、このキーを削除してください。以前のリリースで ID が切り替わったセッションも、これまでどおり読むことも再開することもできます。

`threshold_tokens` は、圧縮が発動するトークン数に、任意で**絶対値の上限**を設けます。設定すると、圧縮は比率で決まる `threshold` と、この絶対値のうち低いほうで発動します。そのため、どのモデルを使っていても、このトークン数より後に圧縮が遅れることはありません。1回の呼び出しあたりのコストに固定の上限を設けたいときに使います。たとえば `threshold_tokens: 256000` にすると、1M のウィンドウを持つモデルを 500K ではなく 256K で圧縮します。この上限はモデルのコンテキスト長を超えないよう調整されるため、ウィンドウより大きい値を指定しても効果はありません。既定値は `null` です（無効。比率で決まるしきい値だけを使います）。この上限はモデルの切り替えやフォールバックの発動後も維持されます。

`idle_compact_after_seconds` は、サイズで決まる `threshold` を補う、**明示的に有効にしたときだけ働く、時間ベースの**発動条件です。既定値は `0`（無効）です。0より大きくすると、その秒数以上やり取りがなかったあとに再開したセッションは、最初の返信の前に、それまでにたまった履歴をまとめて圧縮します。そのため、長く続くスレッド（たとえば数時間後に戻ってきた Telegram の会話）で、古くなったコンテキスト全体を以降のターンのたびに読み直すことがなくなります。コンテキストがすでに圧縮後の目標（`threshold × target_ratio`）以下であれば発動しません。また、ほかの自動圧縮と同じく、失敗後のクールダウン、短い間隔での繰り返しの防止、セッションごとのロックという保護にも従います。例: `idle_compact_after_seconds: 1800` にすると、30分アイドルが続いたあとに圧縮します。

メッセージングゲートウェイでは、あなたが戻ってくるのを待たずに圧縮します。ゲートウェイの定期的な保守処理（5分ごと）が、その時間アイドルが続いたキャッシュ済みのチャットを、どのモデルの経路でも（ローカルモデルやカスタムエンドポイントも含めて）圧縮するので、次のメッセージは圧縮済みの履歴から始まります。チャットには何も表示されず（結果はゲートウェイのログに残ります）、アイドルの期間1回につき最大1回だけ行われ、ターンが実行中のチャットやメッセージが待っているチャットは飛ばし、上記と同じ条件に従います。ゲートウェイがキャッシュ済みのエージェントをすでに解放したチャット（エージェントキャッシュのアイドル TTL、既定では1時間を過ぎてもアイドルが続いたもの）は、圧縮の時期が来ていれば解放の時点で、そうでなければ再開したときに圧縮されます。チャンネルごとに、`platforms.<platform>.channel_overrides.<channel_id>.idle_compact_after_seconds` でこの値を上書きしたり、`0` で無効にしたりできます（[チャンネルごとの上書き](/hermes/docs/user-guide/messaging/#per-channel-model--system-prompt-overrides) を参照）。

**プロンプトキャッシュの期限が切れる前の圧縮**は、プロンプトキャッシュのライフサイクルの手順2にあたります。下記の[プロンプトキャッシュを有効なまま保つ](#keeping-the-prompt-cache-warm)を参照してください。

`prepare_ahead`（既定は `true`。すべての要約を圧縮の実行時に書かせるには `false` を設定します）は、セッションが圧縮の発動条件に近づくと、ツールの実行中やターンの合間に、次の圧縮の要約をバックグラウンドで書いておきます。用意する要約は、圧縮1回につき1つです。自動の圧縮が発動したとき、または引数なしの `/compress` を入力したとき、要約の対象のメッセージがまだ同じであれば（プラグインによる文章の編集は問題ありませんが、メッセージが削られたり巻き戻されたりした場合は同じとはみなしません）、その時点で要約を呼び出す代わりに用意しておいた要約を使い、それより新しいメッセージはすべて要約に含めず、圧縮しない末尾部分に残します。自動の圧縮が発動した時点で、用意する要約をまだ書いている途中なら、次のリクエストが返信の分の余裕を含めてコンテキストウィンドウに収まる限り、要約を待たずにそのリクエストを送ります。収まらない場合と、引数なしの `/compress` の場合は、圧縮は要約を書き直さずに、その完了を待ちます（待つのは通常の圧縮の制限時間内です）。用意した要約がない場合や、もう対象と合わなくなった場合は、このオプションがないときとまったく同じように圧縮が動きます。使っても会話が小さくならない要約も、同じように使われません。書き終えた要約は、チャットを閉じても別のチャットに切り替えても残ります。セッションと一緒に保存され、戻ってきたあとの次の圧縮で使われます。一方、`/new` と `/reset` では破棄されます。`/compress <focus>` と `/compress here [N]` は別の要約を求めるものなので、常に新しい要約を書きます。使われずに終わるかもしれない補助の要約呼び出しを1回分使うことになり、プラグインのコンテキストエンジンや、アプリサーバー側の圧縮には適用されません。ChatGPT Codex のサブスクリプションではサーバーがチャットを圧縮するため、`codex_responses_compact_threshold` を設定していない限り、Hermes は同じようにバックグラウンドでサーバーのチェックポイントを要求しておきます。圧縮の要約にコンテキストを書き足すメモリープロバイダーを使っている場合は、用意した要約がすべて捨てられることになるため、最初の圧縮のあとで自動的に無効になります。

`proactive_prune_tokens` は、古いツールの結果の中身を刈り込む処理を有効にします。この処理は `threshold` とは独立して動き、LLM を使わず、毎回同じ規則で行われます。コンテキストウィンドウの大きいモデルでは、`threshold` による圧縮（ウィンドウの約50%）はめったに発動しません。そのため、かさばるツールの出力（ターミナルに出た大量の出力、読み込んだファイル、Web から抜き出した内容）が履歴に残ったまま、以降のターンのたびに送り直されます。送り直す履歴が `proactive_prune_tokens`（既定は `0` = 無効）を超えると、この処理は同一の結果を1つにまとめ、古くて大きすぎるツールの結果を要約します。直近の `protect_last_n` 件のメッセージには手を付けず、モデルも呼び出しません。ツール呼び出しの引数は実行の記録なので、刈り込みで書き換えられることはありません。要約を作るモデルには、プロンプトに含める写しのために、上限付きの別の書き出し処理があります。*圧迫*時の処理も同じく、簡略化するのはツールの結果の本文だけです。意味を踏まえた完全な圧縮の最中も、引き継がれる先頭部分・末尾部分の行ではツールの結果の簡略化がそのまま保たれ（そのため大きすぎる末尾部分も圧縮できます）、一方でツール呼び出しの引数は1バイトも変わりません。刈り込みを確定するたびに送信済みの履歴が書き換わり、プロンプトキャッシュが途切れます。そのため `proactive_prune_min_reclaim_tokens`（既定は `4096`）によって、こうした確定がときどきに抑えられます。`proactive_prune_min_result_chars`（既定は `8000`。200以上に制限）は、これより小さいツールの結果には手を付けない、というサイズを決めます。

**キャッシュの期限がすでに切れている場合**（既定で有効で、専用の設定項目はありません）: セッションのプロンプトキャッシュの時計（`/context` が表示するのと同じ有効期間）が、キャッシュされたプロンプトはもう消えていると判断したら、古い履歴を書き換えても余分な費用はかかりません。これが当てはまるのは、確認済み（proven）または宣言済み（declared）の有効期間の終わりを過ぎたとき（Claude のティアは、最後のキャッシュヒットからその TTL が過ぎると終わります。ほかのモデルはすべて、最後のキャッシュヒットから30分後に終わるものとして扱い、Meta や Bedrock Mantle のようにリクエストが24時間の保持を求めている場合は24時間後とします。llama.cpp、vLLM、Ollama のようなローカルやプライベートネットワークのエンドポイントは、時計の上で期限が切れることはありません）と、モデルやプロバイダーを切り替えた直後（`/model`、フォールバック）です。切り替え先の経路は、このプロンプトを一度も受け取っていないからです。まだ有効かもしれない期間や、時計が推定しているだけの期間（時計の仕組みができる前に保存されたセッションなど）は、期限切れとはみなしません。そのうえで Hermes は古いツールの出力を刈り込みます。刈り込むのは、次のターンの開始時、有効期間より長くかかったツールの実行のあと、そして人が入力するチャットでは、チャットがアイドルのまま有効期間が過ぎた時点（そのため、戻ってきたときにはもう小さくなっています）か、アイドルのチャットがメモリーから解放されるときです。この刈り込みは `proactive_prune_tokens` を設定しなくても動き、少なくとも16,000トークン（キャッシュが有効なときの刈り込みを、より小さい値で有効にしている場合は `proactive_prune_min_reclaim_tokens`）を空けられるときにだけ行います。キャッシュが有効なときの刈り込みが、履歴が再び増えるのを待つ仕組みには一切触れず、ここで空けた分は、キャッシュが有効なときの刈り込みが次に発動するかどうかの判定に数えられます。`compression.enabled` をオフにすると、これもオフになります。短くした結果は、どれもあとから読めるようになっています。結果を短くする前に、元の内容の全体を `$HERMES_HOME/cache/pruned/<session>_<UTC time>_<tool>_<id>_<digest>.json`（出力が JSON でない場合は `.txt`）に書き出し、読み戻して1バイトずつ比較します。そして1行の注記の最後に `— full result: <path>` を付けるので、モデルはツールを実行し直す代わりに、`read_file`（1行だけの長いアーカイブもページ送りで読めます）で正確な出力を読み戻せます。`local` バックエンドでは、このパスはホスト上のファイルです。組み込みのサンドボックス型のバックエンドからは、このフォルダーが `cache/spillover` と同じように見えます。docker は `/root/.hermes/cache/pruned` に読み取り専用でマウントし、modal、ssh、daytona、vercel_sandbox は同期します（modal では `/root/.hermes/...`、それ以外では `~/.hermes/...`）。そのため注記にはそのパスが書かれ、`read_file` は書き込んだばかりのファイルを、開く前にサンドボックスへ送ります。このフォルダーがマウントされるようになる前に作られた永続的な docker コンテナは、次に起動するときに作り直されます（マウントの一覧が、コンテナを再利用するかどうかの判定に使う指紋に含まれるためです）。ただし、明示的に共有しているコンテナは例外で、作り直すまでは元のマウントのままです。その場合、`read_file` はアーカイブが見つからないと報告します。ファイルを書き込めない場合や、このフォルダーを公開しないバックエンド（プラグインのバックエンドや、ホスト型のサンドボックス）の場合は、結果をそのまま残します。保護される直近の末尾部分が、アシスタントの1ステップで並行して実行したツールの結果の途中から始まることはありません（それより古い結果は、それぞれのサイズで個別に判断されます）。また、進行中のターンの結果を短くすることもありません。そのターンがどこから始まるか判断できない場合、Hermes はその回の刈り込みを見送ります。元の内容は `state.db` にも残ります（アーカイブ扱いで、`session_search` で見つかります）。

アーカイブのファイルは、退避したファイルと同じ規則に従います。`state.db` のどれかの行がまだ指している間は残り、そうでなければ `sessions.retention_days` を過ぎたあとに掃除されます。圧縮のあとも行は（非アクティブな行として）そのファイルを指し続けるので、参照されているアーカイブは、そのセッションが削除されるまでディスクに残ります。また `sessions.auto_prune` は既定で無効なので、これを有効にしない限り、アーカイブが削除されることはありません。`compression.checkpoint_required` が有効な場合（稼働中に設定を変えた場合も含む）や、元の内容をアーカイブするためのストアの行がセッションにない場合、この刈り込みは動きません。この処理は組み込みの `compressor` エンジンでだけ動きます。ほかのコンテキストエンジンでは何もしません。

:::tip ゲートウェイでの圧縮設定とコンテキスト長のホットリロード
最近のリリースでは、稼働中のゲートウェイで `config.yaml` の `model.context_length` や `compression.*` のキーを変えると、次のメッセージから反映されます。ゲートウェイの再起動も、`/reset` も、セッションの切り替えも要りません。キャッシュ済みのエージェントを見分ける署名にこれらのキーが含まれているので、ゲートウェイは変更を見つけると、利用者が意識しないうちにエージェントを作り直します。API キーやツール／スキルの設定は、これまでどおりの再読み込みの手順が必要です。
:::

### よくある構成 {#common-setups}

**既定（自動検出）— 設定不要:**
```yaml
compression:
  enabled: true
  threshold: 0.50
```
メインのプロバイダーとメインモデルを使います。メインのチャットモデルより安いモデルで圧縮したい場合は、タスクごとに上書きしてください（例: `auxiliary.compression.provider: openrouter` + `model: google/gemini-3.5-flash-lite`）。

**特定のプロバイダーを指定する場合**（OAuth または API キーによる認証）:
```yaml
auxiliary:
  compression:
    provider: nous
    model: gemini-3-flash
```
`nous`、`openrouter`、`codex`、`anthropic`、`main` など、どのプロバイダーでも使えます。

**カスタムエンドポイント**（セルフホスト、Ollama、zai、DeepSeek など）:
```yaml
auxiliary:
  compression:
    model: glm-4.7
    base_url: https://api.z.ai/api/coding/paas/v4
    api_key: ${GLM_API_KEY}
```
OpenAI 互換のカスタムエンドポイントを指定し、`api_key` で認証します。キーを指定しない場合、Hermes がメインモデルのキーを流用するのは、メインのエンドポイントとオリジンまで完全に一致する場合だけです。また `OPENAI_API_KEY` を使うのも、OpenAI のホストか、そのキーと組になっている `OPENAI_BASE_URL` と完全に一致する場合だけです。

### 3つの設定項目の関係 {#how-the-three-knobs-interact}

| `auxiliary.compression.provider` | `auxiliary.compression.base_url` | 結果 |
|---------------------|---------------------|--------|
| `auto`（既定） | 未設定 | 利用できる最適なプロバイダーを自動で検出 |
| `nous` / `openrouter` など | 未設定 | そのプロバイダーを強制し、その認証を使う |
| 任意 | 設定あり | カスタムエンドポイントを直接使う（プロバイダーは無視） |

### ストリームの進行タイムアウト {#stream-progress-timeout}

要約をストリームで受け取る場合（圧縮は、chat-completions の経路でも Responses の経路でも常にストリームを使います。たとえば `openai-codex` や、独自の OpenAI 互換エンドポイントです）は、2つのタイムアウトが互いに独立してかかります。

- `auxiliary.compression.timeout` — リクエスト全体にかけられる時間の上限（既定は120秒）。
- `auxiliary.compression.no_progress_timeout` — **中身のある**イベント（テキストや推論の差分、または完了した出力項目）が届かない状態を、ストリームでどこまで許すかの時間です。これを超えると、その試行は中断され（`... stream stalled: no new output for Ns`）、通常の再試行とフォールバックの流れに引き継がれます。未設定のときの既定値は**60秒**です。chat-completions のストリームでは、この計測は最初のトークンが届いた時点で始まります。それより前は、リモートのエンドポイントにはメインのループと同じ「応答が止まったとみなすまでの猶予」が与えられます（プロバイダーの `providers.<id>.stale_timeout_seconds` が設定されていればその値、なければ180秒で、大きなプロンプトでは延び、o3 や DeepSeek R1 のような推論モデルでは600秒まで延びます。上限は `timeout` です）。そのため、黙って考えているモデルが途中で切られることはありません。手元のエンドポイント（localhost、LAN、Tailscale）では、何も返さないままのプリフィルを区切るのは `timeout` だけです。同じ決まりは、MoA の参照呼び出しを含む、ストリームを使うすべての補助タスクに当てはまります。キープアライブやライフサイクルのフレーム（`response.in_progress`、ping）は進みとして数えません。中身のあるイベントが届くたびに計測はやり直されるので、遅くても進んでいる要約がこれで打ち切られることはありません。

`timeout` を上げるだけでは、進みを待つ時間は広がり**ません**。600秒に設定したリクエストでも、60秒間なにも届かなければ中断されます。この間隔を変えるには `no_progress_timeout` を設定してください。実際に使われる時間は `timeout` を超えず、ホスト側の強制期限やキャンセルがあればそちらが優先されます。ここで一番外側の上限になるのは、ホスト自身の無応答の許容時間です。エージェント内の圧縮は `compression.context_timeout_seconds`（既定は120秒。実際に使われる `auxiliary.compression.timeout` を下回らず、その値自体も最低300秒）が過ぎると無応答の要約モデルを見限り、ゲートウェイの事前圧縮は `compression.hygiene_timeout_seconds`（既定は30秒）が過ぎると見限ります。そのため、該当するホスト側の許容時間より大きい `no_progress_timeout` は、知らせもなくその時間で打ち切られます。このキーはタスクごとの設定（`auxiliary.<task>.no_progress_timeout`）なので、圧縮用に広げても、ほかの補助タスクには影響しません。正の数でない値はログに警告を出して無視され、既定の60秒が使われます。

```yaml
auxiliary:
  compression:
    provider: openai-codex
    timeout: 600
    no_progress_timeout: 180   # tolerate a 3-minute silent gap on a long reasoning summary
```

:::warning 要約モデルのコンテキスト長の要件
要約モデルのコンテキストウィンドウは、メインのエージェントが使うモデルと同じか、それ以上の大きさで**なければなりません**。圧縮の処理は、会話の中間部分をまるごと要約モデルに送ります。要約モデルのコンテキストウィンドウがメインモデルより小さいと、要約の呼び出しはコンテキスト長のエラーで失敗します。そうなると、中間のターンは**要約されないまま捨てられ**、会話の文脈が知らないうちに失われます。モデルを上書きする場合は、そのコンテキスト長がメインモデル以上であることを確かめてください。
:::

## ゲートウェイのターンリースのタイムアウト {#gateway-turn-lease-timeout}

ゲートウェイは、解決したセッション ID ごとにターンを1つずつ順番に処理します。
そのため、2つの振り分けキーが同じ会話の記録を同時に読み込んだり書き込んだりすることはありません。
リースを待つ最大時間は、通常のエージェントの無応答タイムアウトとは別に設定します。

```yaml
agent:
  gateway_turn_lease_timeout: 5
```

この上限が切れた時点でも別のターンがセッションのリースを持っている場合、Hermes は
失敗時は止める動作を取ります。待っているメッセージのために会話の記録を読み込むことも、
モデルを動かすこともしません。ユーザーには拒否の通知が届くので、送り直す必要があります。
Hermes はこのメッセージを自動で待ち行列に戻しません。順序と冪等性（何度実行しても結果が
同じになること）を確実に保証できないまま戻すと、同じメッセージを2回処理するおそれがあるからです。
0以下の値を指定した場合は、既定の5秒が使われます。

## ゲートウェイの SessionDB ループガード {#gateway-sessiondb-loop-guard}

ゲートウェイが止まる原因を調べるためのデバッグ用の仕組みです。ゲートウェイのイベントループ上で `state.db` を同期的に
読み書きすると、ストレージの処理が終わるまで、すべてのプラットフォームが止まってしまいます。ガードを有効にすると、
ゲートウェイはそうした呼び出しを検出して知らせます。

```yaml
gateway:
  sessiondb_loop_guard: warn   # off (default) | warn | raise
```

`warn` にすると、問題のある呼び出し箇所ごとに1回だけ、スタックと一緒にログに記録します。`raise` にすると、その呼び出しを
失敗させます（開発や CI で役立ちます）。オフのときは負荷がまったくかかりません。ストレージのメソッドを一切
ラップしないからです。設定は次にゲートウェイを起動したときに反映されます。このガードはプロセス全体に効くので、
多重化して動かしている場合は、起動したエージェントの `config.yaml` だけがこの設定を決めます。
ほかのエージェントに書いた値は無視されます。

## ゲートウェイ再起動時の待ち時間 {#gateway-restart-drain}

ゲートウェイが止まるときや再起動するとき（SIGTERM、`hermes update`、`hermes gateway stop`、または
`hermes gateway restart` / `/restart` の最後の段階）、`agent.restart_drain_timeout` は、実行中のチャットの
ターンを中断するまでに何秒そのまま走らせておくかを決めます。

```yaml
agent:
  restart_drain_timeout: 0          # default: interrupt in-flight chat turns at once
  cron_drain_timeout: 30            # floor for cron jobs and api_server (/v1) runs
  restart_after_turn_timeout: 1800  # /restart and `gateway restart` restart when idle; warn (never interrupt) every N s
```

既定の `0` では、再起動すると実行中のターンはすぐに中断されます。そのターンは中断済みとして片付き、
やり直されることはありません。TUI とデスクトップではそのターンに「Gateway restarting」（または「Gateway
shutting down」）の通知が出るので、Hermes がつながり直したらメッセージを送り直してください。
その後ろに待っていたメッセージは残り、新しいゲートウェイで順番どおりに実行されます。

ターンを最後まで終わらせたい場合は、正の値を設定します。

```yaml
agent:
  restart_drain_timeout: 60
```

待ち時間を長くすると、再起動や更新のたびに最大でその時間だけ待つことになります。`HERMES_RESTART_DRAIN_TIMEOUT`
を設定すると、設定ファイルの値より優先されます。

:::caution systemd の `TimeoutStopSec`
生成される systemd のユニットは、`TimeoutStopSec` をこの値から決めます。
`restart_drain_timeout` と `cron_drain_timeout` + 10 秒の大きいほうに 30 秒の余裕を足した値で、最低でも 60 秒です
（`gateway/restart.py` の `resolve_systemd_timeout_stop_sec`）。`restart_drain_timeout` を大きくしたら、
`hermes gateway install` を実行し直して、ユニットに新しい待ち時間を反映させてください。そうしないと、待っている途中で
systemd がゲートウェイを SIGKILL で強制終了します。launchd は停止の待ち時間を 60 秒までに制限するので、macOS では
待ち時間はその範囲に収まる分に限られます。
:::

### 切り離して動かす管理対象ワーカー {#detached-managed-workers}

`gateway.managed_workers: true` のとき、OpenAI 互換のカスタムプロバイダーを使う CLI セッション
（`--provider custom --base-url ...`）は、各ターンをゲートウェイの中ではなく専用のワーカープロセスで実行します。
セーフモード、設定ファイルだけのセッション、Kanban のセッションは、常にこの方法で動きます。既定では、ワーカーは
ゲートウェイと一緒に終了するため、ターンの途中でゲートウェイが再起動または異常終了すると、そのターンも終わります。
`gateway.detached_workers: true` を設定すると、こうしたターンが再起動後も続きます。

```yaml
gateway:
  detached_workers: false   # default; true lets managed-worker turns survive a gateway restart
```

- **Linux 専用です。** ワーカーとゲートウェイは、`SO_PEERCRED` で互いの身元を確認します。
  macOS と Windows では、この設定は無視されます。
- **対象のセッション。** 新しいワーカーは、このオプションをセッションの固定された起動ポリシーから読み取ります。
  `config.yaml` を編集しても既存のセッションは変わらず、動作中のワーカーは
  起動したときのモードのままです。
- **再起動したとき。** 穏やかな再起動は、ゲートウェイがアイドルになるのを待ちます。これらのターンは
  動作中の作業として数えられ、`agent.restart_after_turn_timeout` を過ぎても警告が出るだけです。
  `agent.restart_drain_timeout` は、アイドルを待つ間ではなく、終了処理に入ってから適用されます。
  後継のゲートウェイがある状態で停止し、待ち時間を過ぎてもターンがまだ動いている場合は、そのターンを
  引き渡します。ユーザーが Stop を実行した場合は、これまでどおりターンが止まります。動作中のゲートウェイで
  プロファイルを取り外す、削除する、休止させる場合も、つなぎ直す後継のゲートウェイがないため、同じように止まります。
  ワーカーは出力をためておき、あなたのユーザーだけが接続できる非公開の unix ソケットで待ちます。
  ソケットの場所は、プロファイルの `worker-outboxes/` ディレクトリです。そのパスが unix ソケットには長すぎる場合は、
  `XDG_RUNTIME_DIR`（または一時ディレクトリ）の下に、待っている間だけ存在する専用のディレクトリを作って使います。
  ソケットのパスを収められる書き込み可能な場所がなければ、ターンは切り離さずに実行されます。
  次のゲートウェイは、API が使えるようになるとワーカーにつなぎ直します。同じワーカープロセスの
  同じターンが続き、そのあと通常どおり完了します（`gateway.log` に `Re-adopted managed worker` と記録されます）。
- **systemd。** systemd のサービスとして動かしている場合、こうしたワーカーはそれぞれ専用の一時的なユーザースコープ
  （`systemd-run --user --scope`、ユニット名は `hermes-worker-mw-<id>`）で動くので、サービスを再起動しても
  終了しません。これには、ゲートウェイのユーザーのセッションバス（`/run/user/<uid>/bus`）が必要です。システムレベルの
  ユニットでは `sudo loginctl enable-linger <user>` を実行してください。バスに接続できない場合、ゲートウェイは警告をログに記録し、
  ワーカーを切り離しません。この設定がないときと同じく、再起動するとターンは終わります。
- **最終結果。** 動作中で身元を確認できたワーカーは、終了を記録済みなのに前のゲートウェイがターンを確定していなかった場合でも、
  元の結果の引き渡しを完了できます。
  保存された終了の受領記録だけでは、ワーカーへのつなぎ直しの代わりにはなりません。
- **保留。** ワーカーがまだ生きているかをゲートウェイが判断できないとき（起動時、またはつなぎ直しに失敗したときに、
  プロセスやマシンのブート ID を読み取れない場合）や、つなぎ直しに失敗したあとも終了していないワーカーが
  残っているときは、その場でつなぎ直すことも、ターンをあきらめることもしません。セッションは保留になり、そのターンと、後ろに並んだすべてのメッセージが待機します。ワーカーがまだ動いている可能性がある間、
  `/discard` は拒否されます。ゲートウェイは30秒間確認を繰り返し、判断できた時点で
  保留を解除します。生きているワーカーにはつなぎ直し、いなくなったワーカーのターンは、後述のとおり `unknown` に
  なります。30秒を過ぎると、`gateway.log` にセッションと記録済みの pid が示されます。そのプロセスを止めないでください。
  pid が別のプログラムに再利用されている可能性があるためです。プロセスの状態を調べられるように戻してから、
  ゲートウェイを再起動し、ワーカーを確認し直させてください。
- **古い版に戻すとき。** 切り離したワーカーに対応していないリリースは、引き渡されたターンにつなぎ直すことも、
  保留を守ることもしません。古い版に戻す前に、切り離したターンを Stop で止めるか、終わるのを待ってください。そうしないと、
  取り残されたワーカーが古いゲートウェイと並んで最長15分動き続け、その間に古いゲートウェイが
  そのターンの破棄を許してしまうことがあります。
- **それでも `unknown` になる場合。** この設定がないときと同じく、15分以内にどのゲートウェイもワーカーに
  つなぎ直さなかったとき（ワーカーは自分自身とそのプロセスグループを終了します）、その前にワーカーが
  異常終了または強制終了したとき、身元の確認に失敗したときは、ターンが `unknown` と記録されます。待機中に強制終了されたワーカーは、
  ソケットのパス名とディレクトリを残すことがあります。

## セッション停滞の監視 {#session-stall-watchdog}

ゲートウェイは、通知だけを行う停滞の監視役を動かしています（`agent.session_stall_timeout`、既定は `300` 秒、`0` = 無効）。処理中のセッションに**まだ処理されていない追加のメッセージ**が届いていて、エージェント共通の活動の時計が少なくともこの時間止まっている場合、ゲートウェイは WARNING をログに出し、ユーザーに1回だけの通知を送ります。

```
⚠️ Agent session appears stalled (last activity N min ago). Try /new to reset.
```

動作の要点:

- **通知のみ。** 監視役がターンを強制終了することはありません。長く無応答が続くと実行を取り消す `agent.gateway_timeout` とは、ここが違います。停滞の通知は、エージェントが動けなくなっているようだと伝えるだけで、どうするか（`/new`、`/stop`、または待ち続ける）はユーザーが決めます。
- **停滞1回につき通知は1回。** 未処理のメッセージがなくなるか活動が再開すると、通知済みの印は解除されます。そのため、いったん回復してから再び停滞したセッションでは、もう一度通知されます。
- 進んでいるかどうかは、共通の活動状況の記録（ツール呼び出し、API のストリームの進み、圧縮のハートビート）だけで判断します。未処理のメッセージは通知を出すための条件であって、進みを測る時計ではありません。
- **エージェントが動き出す前。** まだ準備中のターン（セッションの読み込み、会話の記録、`agent:start` フック）では、このタイムアウトを過ぎてから届いた追加のメッセージに「Still starting this turn … Use /stop if it should be cancelled」と返します。準備そのものにかけられる時間は `agent.gateway_timeout` で区切られます。これを過ぎると、ターンは「Turn setup stalled … Please resend your message」と伝えて終わり、次のメッセージが実行されます。準備中のターンは `/stop` と `/new` で終わらせられます。

```yaml
agent:
  session_stall_timeout: 300   # seconds; 0 disables the watchdog
```

## 再接続の要対応エスカレーション {#reconnect-attention-escalation}

プラットフォームアダプターが接続に失敗すると（ネットワークの障害、無効にされたボットトークン、壊れたサイドカー）、ゲートウェイは上限付きの指数バックオフで、いつまでも再試行を続けます。再試行が止まることはないので、一時的な障害なら運用者が何もしなくても必ず自然に復旧します。その反面、*恒久的な*失敗（無効にされた Telegram のトークン、Discord の privileged intents の不足）も、一瞬の不調と見分けがつかず、「retrying」のまま延々と続いて見えます。

恒久的な失敗を見えるようにする仕組みが2つあります。

- **回復不能な失敗の分類。** 例外の*種類*から、自然に復旧することがありえないと分かる失敗は、再試行の待ち行列に入れず、致命的（fatal）として扱います。拒否された、または無効にされたトークン（`telegram_auth_error`、`discord_auth_error`）、続けて起きる SMTP の 5xx の認証拒否（最後に SMTP のログインに成功してから 5xx の応答が5回で `email_auth_error`。一時的な 4xx の応答では回数が変わらず、再試行を続けます）、privileged intents の不足（`discord_intents_required`）、依存パッケージをインストールできない Photon のサイドカー（`SIDECAR_DEPS_MISSING`）や、node のバイナリが見つからない Photon のサイドカー（`SIDECAR_NODE_MISSING`）がこれに当たります。判断のつかないエラーや一時的なエラーは、常に再試行を続けます。
- **要対応への引き上げ。** `agent.reconnect_attention_after`（既定は `7200` 秒 = 2時間、`0` で無効）を過ぎても再試行の待ち行列に残り続けているプラットフォームには、ゲートウェイの稼働状況（`hermes status`）で `needs_attention: true` と `retrying_since` のタイムスタンプが付き、WARNING のログも出ます。再試行はそれまでどおり続きます。これは知らせるための印であって、サーキットブレーカーではありません。再接続に成功すると、この印は消えます。

```yaml
agent:
  reconnect_attention_after: 7200   # seconds; 0 disables the escalation flag
```

## ゲートウェイのエージェントキャッシュ {#gateway-agent-cache}

ゲートウェイはセッションごとに1つのエージェントを保持しています。これにより、会話はターンのたびにシステムプロンプトを作り直すのではなく、キャッシュ済みのプロンプトの先頭部分（プレフィックス）を使い回せます。このキャッシュされたエージェントは、セッションの会話の記録もすべて保持しています。ツールの出力も含むので、ツール呼び出しが100回あるセッションでは数十メガバイトになります。そのため、複数のプラットフォームをつないだ忙しいゲートウェイでは、プロセスの中でメモリを最も多く使うのがこのキャッシュです。

```yaml
agent:
  agent_cache:
    max_size: 128            # LRU entry cap
    idle_ttl_secs: 3600      # evict an agent idle this long
    memory_high_mb: auto     # anon-RSS budget; number, "auto", or 0/off
    max_evictions_per_pass: 16
    protect_recent: 8
```

`max_size` と `idle_ttl_secs` は、キャッシュを件数と時間で制限します。どちらもキャッシュが何バイトを抱えているかは分からないので、`memory_high_mb` が3つ目の制限を加えます。匿名メモリが上限を超えると、最も長く使われていない会話の記録から手放します。手放した記録は、次のターンで保存済みのセッションから読み込み直されます。ゲートウェイがほかのサービスとメモリを取り合っているなら下げてください。すべてのプレフィックスをすぐ使える状態で残しておきたいなら上げてください（`0` にするとこの処理自体を止められます）。

`auto` は、ゲートウェイが実際に動いている環境のメモリ上限から、この上限を決めます。コンテナや systemd の unit なら cgroup の上限、それ以外なら RAM の総量です。そのため、unit に `MemoryMax`/`MemoryHigh` を設定していれば、別の数値を合わせて管理しなくてもそれが守られます。こうした上限があるときは、計測の範囲も同じようにそろえます。計測するのは cgroup 自体に計上された匿名メモリ（`memory.stat` の `anon`）で、`execute_code` のカーネルのような子プロセスも含みます。ターミナルコマンドが含まれるのは、unit の中で動く場合だけです。ユーザーセッションのある systemd のゲートウェイでは、フォアグラウンドの `terminal` コマンドは専用の一時的なスコープの中で動き、そちらに計上されます（[フォアグラウンドのコマンドの分離](#foreground-command-isolation-systemd-gateways)）。上限がない場合は、ゲートウェイ自身の匿名 RSS を計測します。

ターンの途中にあるセッション、最近使われた `protect_recent` 件のセッション、会話の記録のディスクへの書き込みが終わっていないセッションは、決して手放しません。手放したときは、計測した RSS と外したセッションを添えて、WARNING としてログに出します。

```
Agent cache pressure: anon RSS 6802MB over budget 6656MB — evicting 5 LRU session(s): ...
```

## コンテキストエンジン {#context-engine}

コンテキストエンジンは、モデルのトークン数の上限に近づいたときに会話をどう扱うかを決めます。組み込みの `compressor` エンジンは、情報の一部が失われる要約を使います（[コンテキスト圧縮](/hermes/docs/developer-guide/context-compression-and-caching/) を参照）。プラグインのエンジンを使えば、別の方式に置き換えられます。

```yaml
context:
  engine: "compressor"    # default — built-in lossy summarization
```

プラグインのエンジン（例: 情報を失わずにコンテキストを管理する LCM）を使うには、次のように設定します。

```yaml
context:
  engine: "lcm"          # must match the plugin's name
```

プラグインのエンジンが**自動で有効になることはありません**。`context.engine` にプラグイン名を明示的に設定する必要があります。使えるエンジンは、`hermes plugins` → Provider Plugins → Context Engine から一覧を見て選べます。

記憶プラグインにも、1つだけを選ぶ同様の仕組みがあります。詳しくは [記憶プロバイダー](/hermes/docs/user-guide/features/memory-providers/) を参照してください。

## 反復回数の上限 {#iteration-budget}

エージェントがツール呼び出しの多い複雑なタスクに取り組んでいると、反復回数の上限を設定している場合（`agent.max_turns`。既定では無制限）、その上限を使い切ることがあります。Hermes は、作業の途中で上限が迫っていると警告することは**しません**。以前のビルドでは上限の70%/90%でモデルに警告していましたが、そのせいでモデルが複雑なタスクを早々に投げ出してしまったため、2026年4月に廃止されました。

代わりに、上限を実際に使い切ったとき（500/500）、Hermes はまとめに入るよう求めるメッセージを1つ差し込み、最終的な回答を返せるように**猶予の呼び出し**を1回だけ認めます。その猶予の呼び出しでもテキストが出てこなければ、エージェントに、達成できたことを要約するよう求めます。

```yaml
agent:
  max_turns: none              # Iterations per conversation turn (default: none = unlimited)
                               # Set a positive integer to cap; "none"/"null"/
                               # "unlimited"/"inf"/"infinity"/"infinite"/0/-1 = no limit
  budget_warning_ratio: null   # Optional one-time checkpoint warning, e.g. 0.75
  api_max_retries: 3           # Retries per provider before fallback engages (default: 3)
  auto_recovery_cycles: 5      # Wait-and-retry cycles after retries + fallback are spent on an outage (0 = off)
  offline_wait_minutes: 360    # No network to the provider: wait this long for it to return, then continue (0 = off)
```

`agent.max_turns` は**既定で無制限**です。回数の上限は、解決する問題より多くの問題（作業の途中で知らせもなく打ち切られる）を起こしていたので、Hermes は初期状態では会話のターンを最後まで実行します。上限を設けるには正の整数を設定してください。「無制限」であることを明示したいときは、次のどの書き方でも使えます（大文字と小文字は区別しません）: `"none"`、`"null"`、`"unlimited"`、`"infinite"`、`"infinity"`、`"inf"`、`0`、`-1`（これらは `sys.maxsize` という目印の値に変換されるので、ループが回数を理由に終わることはありません）。

サブエージェントにも同じ考え方が当てはまります。`delegation.max_iterations` は**既定で無制限**で、`agent.max_turns` とまったく同じ値を受け付けます（正の整数を設定すると子ごとの上限になり、上に挙げた書き方はどれも無制限を意味します）。作業が進まなくなった子は、回数の上限ではなく、動きが止まったことを検知する仕組み（ハートビートが途絶えていないかを見る監視と、有効にした場合は `delegation.child_timeout_seconds`）によって止められます。詳しくは [サブエージェントへの委任 → 最大反復回数](/hermes/docs/user-guide/features/delegation/#max-iterations) を参照してください。

`agent.budget_warning_ratio` は、通常の会話でも委任された会話でも、既定では無効です。有限の `max_turns` と一緒に、`0` より大きく `1` より小さい値を設定すると、Hermes はそのしきい値に達したあと、モデルから見えるチェックポイントの通知を1つ、最新のツールの結果に追記します。この通知は会話のターンごとに改めて有効になり、各エージェントがそれぞれ持つ反復回数の上限を基準にします。追記先は現在のツールの結果の末尾だけで、それより前のターンには追記しません。ユーザーやシステムのメッセージを新たに作って足すこともなく、上限に達したときの既存の猶予の呼び出しも変えません。ディスパッチャーが管理するかんばんのワーカーには、既定で90%の時点で、ツールがまだ使えるうちに、完了に向けたチェックポイントの通知が届きます（比率を明示すると、このしきい値が変わります）。この通知が求めるのは、検証済みの完了か、あとに残る進捗のコメントです。まだ終わっていないのに成功と報告させるものではありません。

`agent.api_max_retries` は、一時的なエラー（レート制限、接続の切断、5xx）が起きたとき、フォールバックプロバイダーへの切り替えが始まる**前に**、Hermes がプロバイダーの API 呼び出しを何回再試行するかを決めます。既定値は `3` で、合計4回試行します。[フォールバックプロバイダー](/hermes/docs/user-guide/features/fallback-providers/) を設定していて、より早く切り替えたい場合は、これを `0` に下げてください。そうすれば、メインのプロバイダーで最初に一時的なエラーが出た時点で、不安定なエンドポイントへの再試行を重ねずに、すぐフォールバックへ引き継ぎます。

`agent.codex_request_compression`（既定は `true`）を有効にすると、Python 3.14 以降では、ChatGPT Codex の公式の `/responses` エンドポイントへ送るリクエスト本文を zstd で圧縮します。公式の Codex クライアントと同じ動作です。ただし、このエンドポイントは正しい zstd の本文の一部を、理由の説明がない HTTP 400 `{"detail":"Bad Request"}` で拒否することがあります。その場合、Hermes はそのリクエストを圧縮しない JSON で1回だけ送り直すので、ターンはそのまま続きます。常に圧縮しない JSON で送りたいときは `false` にしてください。独自に指定したエンドポイントの URL やほかのプロバイダーには、常に圧縮しない JSON で送ります。この設定を変えたあとは、稼働中のゲートウェイも含めて Hermes を再起動してください。すでに作られたクライアントは、作られたときのエンコード方式を使い続けるためです。

`agent.codex_websocket`（既定は `true`）は、ChatGPT のログインで Codex のモデルを使う場合（公式のエンドポイントでの `provider: openai-codex`）に適用されます。セッションごとに1つの WebSocket を開いたままにし、各ステップでは、会話全体を新しい HTTP リクエストで送る代わりに、新しいメッセージとツールの結果だけを送ります。それより前の内容が変わっていたときは、同じ接続で会話全体を送ります。WebSocket を開けない場合や、モデルが回答を始める前に切れた場合、Hermes はそのリクエストを HTTP で送ります。回答の途中で切れた場合は、ほかのストリームが切れたときと同じように再試行します。接続に2回失敗すると、そのセッションは以降 HTTP を使い続けます。SOCKS または HTTPS のプロキシを設定している場合や、プラグインが HTTP の応答を監視している場合（`llm_http_response`）も、Hermes は HTTP を使います。常に HTTP を使うには `false` にしてください。変更は次のリクエストから反映されます。API キーを使う経路、独自に指定したエンドポイントの URL、ほかのプロバイダー、補助タスクには影響しません。

リセットの時刻を示すレート制限（`Retry-After`、または本文の `retry_after` フィールド）は、待ってから再試行します。待つのは1回の再試行あたり最大 600 秒です。進行中の状態表示には待ち時間が出て、プロバイダーが示していれば、制限が解ける時刻も出ます。例外が1つあります。Nous の無料ティア（サインインなし）では、人が見ているセッション（Desktop アプリ、TUI、`hermes` のターミナルでのチャット、ACP 対応のエディタ）は、60 秒を超える待ち時間を待ち続けません。無料ティアの一時停止はサービス全体にかかっていて、リセット前に再試行しても同じように断られるだけだからです。そのターンはすぐに終わり、制限がいつ解けるかを伝えます。フォールバックを設定していれば、先にそちらが動きます。人のいない実行（`hermes chat -q`、cron、メッセージングプラットフォーム、委任されたサブエージェント）は、そのまま待ち続けます。

`agent.auto_recovery_cycles` は、再試行とフォールバックチェーンの両方を使い切った*あと*の安全網です。失敗の原因が一時的な障害（HTTP 5xx、`overloaded`/529 の応答、接続または読み込みのタイムアウト）で、まだ回答のテキストが届いていない場合、Hermes は「API failed after N retries」でターンを終えず、待ってから再び試します。試すのは最大でこの回数（既定は `5`）までで、間隔は15/30/60/60/60秒に揺らぎを加えたものです。プロバイダーが `Retry-After` ヘッダーを返した場合は、この間隔より優先します（120秒まで従います）。待っているあいだは、どの画面にも同じ内容が表示されます。CLI/TUI/Desktop では `⏳ Provider temporarily unavailable — retrying automatically in 30s (cycle 2/5); press Esc to stop`、メッセージングプラットフォームではステータスの吹き出し（`send /stop to cancel`）、API サーバーでは `hermes.status` の SSE イベント、cron ジョブではログの1行です。Esc を押す（または `/stop` を送る）と、待機はすぐに取り消されます。それでもフォールバックが先です。フォールバックチェーンを設定していれば、使い切ったときはこれまでどおり次のプロバイダーへ移り、この段階的な待機はチェーンに残りがなくなって初めて始まります。認証、支払い、リクエストの形式、利用資格、コンテンツポリシー、アカウントのポリシーのエラーは、この段階的な待機の対象になりません。無効にするには `0` を設定してください。

このサイクルは、障害1回につき1つの予算として扱われ、チャットと経路（プロバイダー、ベース URL、モデル）ごとに、プロファイルの状態ストアに保存されます。1回の障害に割り当てられるのは、最初のサイクルから実時間で1時間（ゲートウェイが動いていなかった時間も含みます）と、設定した回数のサイクルです。そのチャットであとから送ったメッセージも、ゲートウェイの再起動後も、新しい予算にはならず、同じ予算の続きを使います。1時間が過ぎるかサイクルを使い切ると、Hermes はその旨を伝えて待つのをやめます。その経路でモデルが再び応答するか、あきらめてから1時間たつまで、そのチャットからその経路へのリクエストは、復旧を待たずに通常の再試行だけで終わります。あなたが Stop を実行すると継続中の障害は終わりになるので、次のメッセージは新しい予算で始まります。ただし、すでに使い切った予算については、経路が応答するか、あきらめてから1時間たつのを待ちます。ゲートウェイの終了や再起動は Stop ではないので、再開した処理は元の予算の続きを使います。まる1時間サイクルが一度もなかった障害は終わったものとみなし、次に失敗したときは新しい予算になります。別のチャットや、同じチャットでも別のモデルやプロバイダーを使う場合は、それぞれ独自の予算を持ちます。1つのリクエストが待つのは、どのような失敗が混ざっていても、これまでどおり最大で設定した回数のサイクルまでです。HTTP の応答がない接続レベルの失敗（接続の拒否、リセット、切断、DNS の失敗、ネットワーク到達不能など）は、手元のネットワークが原因かもしれないので、経路の予算を消費しません。

`agent.offline_wait_minutes`（既定は `360`）は、これとは別の失敗、つまりこのマシンからプロバイダーにまったく到達できない場合（Wi-Fi やネットワークカードの停止、DNS の不通、待ち受けをやめたプロキシ）を扱います。この場合は再試行やサイクルを重ねても解決しません。そこで、再試行とフォールバックチェーンを使い切り、失敗が HTTP の応答のない接続エラーだったとき、Hermes はリクエストの最初の接続先（`HTTPS_PROXY`/`HTTP_PROXY` のプロキシが適用される場合はそのプロキシ、そうでなければ `base_url` にあるプロバイダーのホスト）を、TCP 接続1回で確認します（名前解決を含めて最大2秒。`http+unix://` のような TCP 以外の経路は確認しません）。これも失敗すると、ターンは終わらずに待機します。`🌐 Waiting for network — can't reach <host>:<port>. The turn continues by itself when it's back (up to 360 min); press Esc to stop` と1回表示し、約5秒後、10秒後、その後は15秒ごとに確認し直します（それぞれ ±20% ずらすので、同じ障害で待機しているターンが一斉に確認することはありません。同じプロセスで同じホストとポートを確認するターンは、確認を共有できます）。ホストが再び応答すると `🌐 Network back after Ns — continuing.` と表示し、同じリクエストを送り直します。同時に再試行が集中しないよう、Hermes は10秒の枠を繰り返し使い、その中の0.5秒ごとの区切りに、ばらつきを加えて割り当てます。残りの待ち時間を使い切ってしまう遅延は省きます。最後の確認は上限に達した時点で行い、そこでホストが応答すれば、リクエストは再開されます。この待機では、再試行も、復旧サイクルも、上で説明したチャットの障害の予算も消費しません。対象は、ターンを実行するすべての経路です。チャット、サブエージェント、`/goal` と `/loop` の継続、バックグラウンドの委任の完了、cron ジョブ、`hermes chat -q` が含まれます。Esc（または `/stop`）を押すと、確認の途中でもすぐに待機が終わり、ほかの Stop と同じく、チャットの継続中の障害も終わりになります。プロバイダー側のエラー（5xx、429、4xx）でこの待機に入ることはありません。ただし、接続を拒否するプロバイダーのポートは、こちらからはネットワークがない場合と区別できないため、停止しているローカルのモデルサーバー（例: `http://localhost:11434`）でも、復帰するまで待ちます。待機は活動として数えるので、ゲートウェイや cron の無活動の制限で途中で打ち切られることはなく、あなたがターンを止めない限り、`offline_wait_minutes` が上限になります。上限を過ぎると、通常の復旧の手順に移ります。再試行のあとで失敗とする以前の動作に戻すには、`0` を設定してください。

**Telegram でネットワークの待機を確認する。** フォアグラウンドのターンがネットワークを待っている間に、同じチャットで `/status` を送ると、待機を記録した時刻と、当初の制限時間を確認できます。再起動によってターンが未解決のまま残った場合も、`/status` には待機を記録した時刻が表示されます。表示されるのは記録された履歴で、現在の接続状態ではありません。後片づけに失敗すると、経路が復旧したあとも表示が残ることがあります。ターンが止まった理由は表示されません。ゲートウェイは、理由と時刻を、ターンと一緒にプロファイルの `state.db` に保存します。待機の記録には、プロンプト、エンドポイント、認証情報は含まれず、この記録が再試行を許可することもありません。

## 経過時間による実行の上限 {#wall-clock-run-budget}

反復回数の上限とは別に、会話の実行ごとに**経過時間**の上限を任意で設けられます。これは、外部から厳しい時間制限がかかる単発実行や評価ハーネスからの呼び出し（例: タスクごとに900秒の制限）を想定した機能です。これがないと、作業はほぼ終わっているのに実行がタイムアウトすることがあります。最終回答を出すまであと1回の生成だった、あるいはハングした1回のプロバイダー呼び出しで止まっていた、という場合です。

```yaml
agent:
  run_budget_seconds: null     # Optional; unset/null = feature fully off (default)
```

CLI から呼び出しごとに指定することもできます。

```bash
hermes chat --run-budget 850 -q "..."
```

上限を設定すると、次の2つが起きます。

1. **80%でまとめの通知。** 上限の80%が経過すると、Hermes は**1回だけ**の通知を差し込み、新しい調査や検証の作業をやめて、手元にある状態から最終的な成果物を作るようモデルに伝えます（この通知は `/steer` のメッセージと同じく最新のツールの結果に追記され、キャッシュを壊さない形で届きます）。通知は1回の実行で最大1回だけで、既存の反復回数の上限でのまとめの仕組みと同じ考え方です。上限が迫っていることを繰り返し警告することはありません。
2. **期限に合わせた停滞タイムアウト。** 明示的に設定していない非ストリーミングの停滞タイムアウト（既定の90秒や、推論モデル向けの下限。例: DeepSeek の推論モデルでは600秒）は、`max(60, remaining_budget × 0.5)` を上限にします。そのため、知らせもなくハングした1回のプロバイダー呼び出しが、実行の残り時間をすべて使ってしまうことはありません。この上限はタイムアウトを*短くする*方向にだけ働き、長くすることはありません。また、`stale_timeout_seconds` を明示的に設定している場合（プロバイダーやモデルの設定、または `HERMES_API_CALL_STALE_TIMEOUT`）は、その値がそのまま常に優先されます。

この上限は `run_conversation` のターンごとに適用され（ユーザーのメッセージごとにリセットされます）、未設定のときはこの機能はまったく動きません。時刻の読み取りも、通知の差し込みも、タイムアウトの変更も行いません。

## 停止時の検証（コーディングの検証） {#verify-on-stop-coding-verification}

有効にすると、エージェントがワークスペースのコードを編集したのに、新しい検証の証拠（通ったテスト、ビルド、lint など）を出していないターンでは、Hermes は最終回答を受け付けません。代わりに、検証するか、検証できない理由を説明するよう求める追加のメッセージを差し込みます。ドキュメント、Markdown、スキルだけの編集ではこの動作は起きません。また、このやり取りの回数には上限があるので、エージェントが抜け出せなくなることはありません。

```yaml
agent:
  verify_on_stop: false        # true | false | "auto" (surface-aware: on for CLI/TUI/desktop, off for messaging)
  verify_guidance: true        # Append creative-UI / clean-diff guidance to the missing-evidence nudge
  max_verify_nudges: 3         # Cap on consecutive continue nudges per turn (built-in + pre_verify hooks)
  coding_instructions: ""      # Standing project-wide coding rules appended to the coding brief
```

`verify_on_stop` には、`true`（どこでも有効）、`false`（無効。既定値）、`"auto"`（画面に応じて切り替える旧来の動作。CLI、TUI、デスクトップのような対話的にコードを書く画面と、プログラムからの呼び出しでは有効、検証の説明がチャットの雑音になってしまう Telegram/Discord のようなメッセージングの画面では無効）を指定できます。既定ではどこでも無効です。新規インストールでは `false` になっており、既存のインストールでも設定の移行で無効にしてあるので、使うには明示的に有効にする必要があります。環境変数 `HERMES_VERIFY_ON_STOP` を設定すると、設定ファイルの値を上書きします。

このガードが使う証拠（どのテスト／lint／ビルドのコマンドを実行したか、そのあとどのファイルを編集したか）は `~/.hermes/verification_evidence.db` に保存されます。この記録ファイルは、ガードが有効なあいだだけ作成・書き込みされます。`verify_on_stop: false` のときは何も記録されないので、既存のファイルは削除してもかまいません。

同じタイミングで、ユーザーやプラグインが独自の判定を差し込み、自分で用意した確認でエージェントに作業を続けさせたい場合は、[`pre_verify` フック](/hermes/docs/user-guide/features/hooks/#pre_verify) を参照してください。

## 続く目標（`/goal`） {#standing-goals-goal}

続く目標が有効なあいだ、Hermes はアシスタントの応答ごとに、その目標を満たしているかを判定します。満たしていなければ、続きを促すプロンプトを同じセッションに戻し、目標が達成されるか、ターンの上限を使い切るか、ユーザーが一時停止または解除するまで作業を続けます。本当の歯止めになっているのはターンの上限です。判定役の失敗は「失敗時は**通す**（fail open）」として扱い、作業を続けるので、判定役が不安定でも進行が止まることはありません。

```yaml
goals:
  max_turns: 250  # Max continuation turns before Hermes auto-pauses the goal (default: 250)
```

`max_turns` は、1つの目標で続きのターンを何回まで回せるかの上限です。上限に達すると、Hermes は目標を自動で一時停止し、ユーザーに `/goal resume` を求めます。判定役の見誤り（実際には目標を達成しているのに、判定役が続行と判断する）や、あいまいな目標や達成できない目標でモデルの利用料が際限なくかさむことを防ぎます。機能の全体は [続く目標](/hermes/docs/user-guide/features/goals/) を参照してください。

### API のタイムアウト {#api-timeouts}

Hermes には、ストリーミング用に独立した複数のタイムアウトの層があり、それとは別に非ストリーミングの呼び出し向けの停滞検知もあります。停滞の検知がローカルのプロバイダー向けに自動で調整されるのは、暗黙の既定値のままにしている場合だけです。

外部プロセスのプロバイダー（Claude のサブスクリプション用の DirectSDK プラグインや ACP エージェントのように、CLI の子プロセスを通して使うモデル）には、どのモデルでも、下の表の「ローカルのプロバイダー」の列と同じ値が適用されます。子プロセスは、モデルが最初のトークンを出すまで何も送ってこないためです。ただし例外が1つあります。外部プロセスへの非ストリーミングの呼び出しは、上限なしのままにせず、リクエストのタイムアウト（既定は1800秒）で打ち切ります。そのため、入力を読まなくなった子プロセスがあっても、Hermes が固まることはありません。それ以外の点では、ローカルのサーバーとしては扱われません。コンテキストの長さを理由に拒否された場合は圧縮して再試行し、Ollama や llama.cpp かどうかを確かめる問い合わせもしません。

| タイムアウト | 既定値 | ローカルのプロバイダー | 設定／環境変数 |
|---------|---------|----------------|--------------|
| ソケットの読み取りタイムアウト | 120秒 | 自動で1800秒に引き上げ | `HERMES_STREAM_READ_TIMEOUT` |
| 停滞ストリームの検知 | 180秒 | 上限の900秒まで引き上げ（`agent.local_stream_stale_timeout`） | `HERMES_STREAM_STALE_TIMEOUT` |
| ストリームの最大存続時間（任意で有効化） | オフ（`0`） | 同じ | `agent.stream_max_lifetime` |
| 非ストリーミングの停滞検知 | 90秒 | 暗黙の既定値のままなら自動で無効 | `providers.<id>.stale_timeout_seconds` または `HERMES_API_CALL_STALE_TIMEOUT` |
| Responses の最初のイベントの監視 | 120秒 | 同じ上限の900秒まで引き上げ（`agent.local_stream_stale_timeout`） | `HERMES_CODEX_TTFB_TIMEOUT_SECONDS` |
| API 呼び出し（非ストリーミング） | 1800秒 | 変更なし | `providers.<id>.request_timeout_seconds` / `timeout_seconds` または `HERMES_API_TIMEOUT` |
| 終端後のストリームの読み切り（Codex/Responses） | 2秒 | 変更なし | `agent.stream_drain_timeout` |

**ソケットの読み取りタイムアウト**は、プロバイダーから次のデータのかたまりが届くまで httpx が待つ時間を決めます。ローカルの LLM は、コンテキストが大きいと、最初のトークンを出す前のプレフィル（入力の事前処理）に数分かかることがあります。そのため Hermes は、ローカルのエンドポイントを検知するとこの値を30分に引き上げます。`HERMES_STREAM_READ_TIMEOUT` を明示的に設定した場合は、エンドポイントの検知結果にかかわらず、常にその値が使われます。

**停滞ストリームの検知**は、SSE のキープアライブの ping は届くのに、実際の内容が届かない接続を切断します。ローカルのプロバイダー（プレフィル中にキープアライブの ping を送らない）では、既定値が基本の180秒ではなく、有限の上限である900秒に引き上げられます。この値は `agent.local_stream_stale_timeout` か環境変数 `HERMES_LOCAL_STREAM_STALE_TIMEOUT` で変更できます。

**Responses の最初のイベントの監視**（Codex / `codex_responses` のトランスポート。Responses のトランスポートで宣言したカスタムプロバイダーも含みます）は、接続を受け付けたのに120秒以内にストリームのイベントを1つも出さないリクエストを中断し、接続し直します。大きなコンテキストをプレフィルしているローカルサーバーは、正常に動いていてもそれより長く黙ったままになることがあります。そのためローカルのエンドポイントでは、暗黙の既定値が停滞ストリームの検知と同じ上限（`agent.local_stream_stale_timeout` / `HERMES_LOCAL_STREAM_STALE_TIMEOUT`、900秒）まで引き上げられます。`HERMES_CODEX_TTFB_TIMEOUT_SECONDS` を明示的に設定した場合は、常にその値がそのまま使われます（`0` にするとこの監視は無効になります）。

**ストリームの最大存続時間**は、1つのストリーミング応答にかかる実際の経過時間の合計に上限を設ける設定で、必要なときだけ有効にします。停滞の検知はチャンクが届くたびにリセットされます。そのため、データを送り続けているのにいつまでも終わらないストリーム（チャンクを少しずつ流し続けるゲートウェイや、暴走した生成など）は、いつまでも切断されません。こうしたストリームを打ち切るには、`agent.stream_max_lifetime`（秒）を設定します。接続は停滞による切断と同じ方法で切られ、そのあとは再試行するか、途中まで届いた応答の続きを生成します。実際に適用される停滞ストリームのタイムアウトより前に発動することはありません。また、プロバイダーは応答を返していたので、この打ち切りは停滞ストリームのサーキットブレーカー（`HERMES_STREAM_STALE_GIVEUP`）の回数には数えられません。この上限がかかるのは Chat Completions と Anthropic Messages のストリームだけです。Codex/Responses のストリーム（`codex_responses`。Responses のトランスポートで宣言したカスタムプロバイダーも含みます）と Bedrock のストリームには上限がかかりません。正常な動作でも長時間ストリーミングが続く、長い推論のターンを実行する場合は、`0`（既定値）のままにしておいてください。

**非ストリーミングの停滞検知**は、応答のないまま長く待たされている非ストリーミングの呼び出しを打ち切ります。長いプレフィル中の誤検知を避けるため、Hermes は既定ではローカルのエンドポイントでこの検知を無効にしています。`providers.<id>.stale_timeout_seconds`、`providers.<id>.models.<model>.stale_timeout_seconds`、`HERMES_API_CALL_STALE_TIMEOUT` のいずれかを明示的に設定した場合は、ローカルのエンドポイントでも、50kトークンを超える場合でも、その値がそのまま使われます。コンテキストの大きさに応じた引き上げ（50kトークン超で150秒、100kトークン超で240秒）が適用されるのは、暗黙の既定値だけです。

**終端後のストリームの読み切り**は、Codex/Responses のストリームが終端の `response.completed` フレームを受け取ったあと、どれだけ読み続けるかに上限を設けます（リレー側の終了処理が動けるようにするための配慮です）。リレーの中には、終端フレームのあとも SSE のソケットを閉じないものがあります。上限がなかったころは、停滞ストリームの監視役が発火するまでターンが止まったままになり、すでに課金された応答を捨てたうえで再試行していました。`agent.stream_drain_timeout` 秒が過ぎるとストリームを閉じ、完了した応答を返します。接続を正常に閉じるエンドポイントでは読み切りがすぐに終わるので、ここまで待つことはありません。読み切りをまるごと省くには `0` を設定します。

この上限は、すべての非ストリーミングの呼び出しにかかります。リクエストを受け付けたあとに黙り込んだプロバイダー（接続は開いたまま、1バイトも届かず、エラーも出ない）は、停滞タイムアウトで中断されて再試行されます。ずっと長いソケットの読み取りタイムアウトまで（無人の cron 実行なら、外から何かがプロセスを止めるまで）待たされ続けることはありません。

プロバイダーを待っていることを知らせる定期的な通知は、少なくとも**60秒間の無応答**が続いてから表示されます。Codex Responses の**待機ステータス**が表すのは無応答の時間で、生成にかかった合計時間ではありません。ストリームのイベント（推論を含む）が届いている間は表示されません。イベントが止まると、「応答がまだ届いていない」とは言わずに、ストリームのイベントが途絶えている時間を報告します。イベントが再開すると通知は消えます。再接続によって最初のイベントの監視が新しい段階に入ったときは、待機ステータスもその段階に合わせます。この表示の仕組みは、別に設けられている経過時間による停滞した呼び出しの上限を延ばしたり、監視役のタイムアウトを変えたりはしません。ステータスは無応答1回につき1回（60秒後）表示され、待機の段階（`waiting for the first provider event` か `provider stream active; Ns without stream events` か）と、再接続を行う監視役（`TTFB`、`stream idle`、`wall-clock stale` のいずれか）、それが発火するまでの残り秒数を中立的な言い回しで示します。書き換えられるのは段階が変わったときか期限が近づいたときだけで、30秒ごとの生存確認のハートビートのたびに書き換わることはありません。chat completions のストリームも同じ規則に従います（`waiting for the first stream chunk` / `stream open; Ns without stream output`、`stream stale` の監視役）。チャンクが再開すれば同じように無応答の通知をすぐに消し、ローカルモデルの読み込み中を示すステータスを置き換えることもありません。

cron ジョブと委任されたサブエージェントもストリーミングを使います。これらは自分のスレッドの中でリクエストを直接実行します（ほかのセッションが使う割り込み用のワーカーは、ゲートウェイの入れ子になったスレッドプールの中で詰まってしまうため）。それでも実際のリクエストは `stream: true` なので、上で説明した**停滞ストリームの検知**の上限が適用されます。トークンが1つ届くたびに生きている証拠として数えられるので、何分も考え続ける推論モデルが固まったプロバイダーと誤認されることはありません。無応答の接続を切るエッジのプロキシにも、バイトが届き続けます。

### API のストリーミングの無効化 {#disabling-api-streaming}

`model.streaming: false` を設定すると、親エージェントもサブエージェントも含め、セッション全体で非ストリーミングのリクエストを使います。これは、*ストリーミング*時のツール呼び出しの経路が壊れているセルフホストの OpenAI 互換サーバー向けの逃げ道です（たとえば vLLM で `--tool-call-parser qwen3_xml` と推論パーサーを組み合わせると、ツール呼び出しのマークアップが普通のテキストに漏れ出し、`tool_calls` が0件で返ることがあります。すると委任したタスクが何もしないまま黙って終わります）。既定値は `true` です。非ストリーミングの呼び出しでは上で説明した生存確認の性質が失われるので、この種のバグに当たらない限りは変えないでください。これは `display.streaming` とは別の設定で、こちらはターミナルでのトークンの表示だけを制御します。

ストリーミングでは先に進めないとき、Hermes が自分でセッションを非ストリーミングに切り替えることもあります。プロバイダーがストリーミング非対応だと返してきた場合や、OpenAI 互換のゲートウェイがストリーミングのリクエストに中身のない SSE フレーム（ペイロードのない `data:` / `event: ping` だけのキープアライブ。調子の悪いリレーによくあります）で応答した場合です。そのターンはストリーミングなしで再試行され、警告が表示され、そのセッションの残りの間はストリーミングがオフのままになります。

```yaml
model:
  streaming: false
```

## コンテキストの逼迫の警告 {#context-pressure-warnings}

反復回数の上限の逼迫とは別に、コンテキストの逼迫は、会話が**圧縮のしきい値**（コンテキスト圧縮が発動して古いメッセージを要約する地点）にどれだけ近づいているかを追跡します。会話が長くなってきたことを、ユーザーとエージェントの両方がつかめるようになります。

| 進み具合 | レベル | 起きること |
|----------|-------|-------------|
| しきい値の **60%以上** | Info | CLI はシアンの進捗バーを表示し、ゲートウェイはお知らせを送ります |
| しきい値の **85%以上** | Warning | CLI は太字の黄色いバーを表示し、ゲートウェイは圧縮が間近だと警告します |

CLI では、コンテキストの逼迫がツールの出力の流れの中に進捗バーとして表示されます。

```
  ◐ context ████████████░░░░░░░░ 62% to compaction  48k threshold (50%) · approaching compaction
```

メッセージングプラットフォームでは、プレーンテキストの通知が送られます。

```
◐ Context: ████████████░░░░░░░░ 62% to compaction (threshold: 50% of window).
```

自動圧縮を無効にしている場合は、代わりにコンテキストが切り詰められるおそれがあると警告します。

コンテキストの逼迫の警告は自動で動くので、設定は要りません。あくまでユーザー向けの通知として出るだけで、メッセージの流れを変えたり、モデルのコンテキストに何かを差し込んだりはしません。

## 認証情報プールのローテーション方式 {#credential-pool-strategies}

同じプロバイダーの API キーや OAuth トークンを複数持っている場合は、ローテーションの方式を設定します。

```yaml
credential_pool_strategies:
  openrouter: round_robin    # cycle through keys evenly
  anthropic: least_used      # always pick the least-used key
```

選べる値: `fill_first`（既定）、`round_robin`、`least_used`、`random`。詳しくは [認証情報プール](/hermes/docs/user-guide/features/credential-pools/) を参照してください。

## プロンプトキャッシュ {#prompt-caching}

使用中のプロバイダーが対応していれば、Hermes はセッションをまたいだプロンプトキャッシュを自動で有効にします。ユーザー側の設定は要りません。

**ネイティブの Anthropic**、**OpenRouter**、**Nous Portal** 経由の Claude では、Hermes はシステムプロンプトとスキルのブロックに、TTL が1時間（`ttl: "1h"`）の `cache_control` ブレークポイントを付けます。新しい1時間の中で最初に送ったときは通常の入力料金がかかり、同じ1時間のうちに送る2回目以降は、どのセッションからでもキャッシュから読み込まれて、割引されたキャッシュ読み取りの料金になります。つまり、システムプロンプト、読み込んだスキルの内容、長いコンテキストとして取り込んだものの先頭部分が、最初の1時間は `hermes` のセッション同士や、フォークしたサブエージェントの間で使い回されます。

Qwen Cloud（Alibaba DashScope）は提供元がキャッシュの TTL を5分までに制限しているため、Hermes はそこでは代わりに5分のブレークポイント TTL を使います。ほかのサードパーティ経由で Claude を使う経路（AWS Bedrock、Azure Foundry）では、そのプロバイダー自身のキャッシュの既定の動作に切り替わります。xAI Grok は、セッションに固定した conversation-id を使う別の仕組みです。詳しくは [xAI のプロンプトキャッシュ](/hermes/docs/integrations/providers/#xai-grok--responses-api--prompt-caching) を参照してください。

有効のままにしておいてください。1ターンだけの会話でも料金の節約になります。システムプロンプトだけでも、入力トークン数のかなりの割合を占めるからです。`cache_ttl: "off"`（または `false`、`none`、`disabled`、`no`）にすると、キャッシュを完全に無効にできます。キャッシュの書き込みを追加の利用分として請求する OAuth のプランや、独自の `cache_control` を差し込むプロキシを使う場合のための設定です。

明示的に設定できる項目は1つだけで、Anthropic 形式のブレークポイントで Hermes が要求するキャッシュの TTL のティアです。

```yaml
prompt_caching:
  cache_ttl: "auto"   # default; or pin "5m" / "1h"; "off" disables caching; any other value means "5m"
  route_ttl_ceilings: {}   # per-provider cap, e.g. {nous: "5m"}; {<provider>: "1h"} lifts a shipped cap
```

`cache_ttl` は、ネイティブの Anthropic API、OpenRouter、Nous Portal 経由の Claude に Hermes が付けるブレークポイントの TTL を選びます。Anthropic の2つのティア（`"5m"`、`"1h"`）はそのまま送られ、無効を表す値（`"off"`、`false`、`none`）にするとプロンプトキャッシュが無効になり、それ以外の値は `"5m"` として扱われます。独自の上限があるプロバイダー（例: 最大5分の Qwen Cloud）では、この設定にかかわらず提供元が許す範囲に収められます。

1時間のティアは書き込みに基本の入力料金の2倍がかかり（5分のティアは1.25倍）、元が取れるのはターンの間隔が5分より長いときだけです。そうでなければ、誰も使わない保持期間のために、ツールの結果をすべて割高な料金で書き込むことになります。`"auto"` は、そのセッションのペースを誰が決めているかで、セッションごとにティアを選びます。人が入力するセッション（CLI、TUI、Desktop、Telegram/Discord/Slack とそのほかのメッセージングプラットフォーム）は `5m` で始まり、アイドル中のキープアライブ（後述）も5分のキャッシュで動きます。そのため、キープアライブでまかなえる間（キープアライブ3回で約17分）であれば、安いティアのままです。チャットが `1h` に切り替わるのは、5分のキャッシュが初めて期限切れになったあと、最初に送ったメッセージからです（キャッシュの期限際でチャットが圧縮されたあとも同じです。圧縮後のプロンプトはどちらにしても新しく書き込まれます）。その後はセッションが終わるまで `1h` のままです（圧縮のあとや、ゲートウェイがチャットを読み込み直したあとも同じです。`/new` では再び `5m` から始まります）。5分のキャッシュがまだ有効な間にティアが変わることはありません。別のティアを求めるリクエストは、プロンプト全体を書き込み直すことになるからです。また、間を置かずに続くチャットが1時間のティアの割増料金を払うこともありません。`/context` には `Tier: 5m until the 5-minute cache first expires, then 1h.` という表示が加わります。機械のペースで進むセッション（サブエージェント、cron、`hermes -q` の単発実行、webhook、かんばんのワーカー、API サーバー、スキルのキュレーター、ツールから起動される実行やバッチ実行）は `5m` のままです。既定値は `"auto"` です。すべてのセッションで1つのティアに固定するには、`"5m"` か `"1h"` を設定してください。設定のバージョン54への移行では、`cache_ttl: "5m"` が古い設定テンプレートの書いた行のまま（`# use "1h" for long sessions with pauses between turns` というコメント付き）である場合にだけ、その行を削除します。そうした設定は `"auto"` に従うようになります。それ以外の `"5m"` は利用者が固定した値として残し、移行時にその旨を知らせる通知を表示します（`_config_version` のない設定は移行されません）。`"auto"` のもとでは、別のモデルに振り向けられたサイドエージェント（`/background`、`/btw`）やバックグラウンドのレビューは `5m` のままです。対話セッションを一日のうちに何度も中断しては再開する環境では、`auto` によって対話セッションのキャッシュ書き込みの費用がおよそ40%減り、並列に展開するサブエージェントの費用は変わりませんでした。委任されたサブエージェントは、設定にかかわらず常に `5m` に固定されます。

`prompt_caching.route_ttl_ceilings` は、プロバイダーごとにティアの上限を決めます。これにより、要求された期間より短くしか保持しないのにそれを知らせない経路には、割高なティアを要求することも、その料金を請求されることもなくなります。プロバイダーのプロファイルにも上限が組み込まれている場合がありますが、設定ファイルの項目のほうが優先されます。上限は、キャッシュの時計が想定する期間にも適用されます。`5m` が上限の経路は、リクエストが `1h` を求めていても、5分の予定でキャッシュを有効に保ち、5分で期限切れと判断されます。Nous Portal には `1h` が組み込まれています（Claude の1時間のティアを実際に保持し、その料金で請求します）。Nous Portal では、どのモデルにキャッシュの目印（マーカー）を付けるかをモデルカタログが決めます。キャッシュ書き込みの料金が設定されたモデル（`/v1/models` の `input_cache_write`。Claude、Qwen 3.7、Gemini、GPT-6 など）にはすべて、要求したティアで目印が付き、1時間の書き込みはカタログ自身の料金（Claude は入力の2倍、Qwen は1.25倍）で請求されます。その料金がないモデルは、自動でキャッシュされます。既知のプロバイダーのホストを指す `custom` エンドポイントには、そのプロバイダーの上限が適用されます。

`/context` は、セッションがキャッシュの有効期間に対して今どの状態にあるかを表示します。この表示は、共通のプロンプトキャッシュの時計に基づいています。この時計は、リクエストごとに、実際に送ったティア、応答で確認できたティア、キャッシュされたプロンプトが持つ各ティアの期限を記録します。

- `Prompt cache: warm until 14:32 (58m 10s left; 1h, proven).` この時刻までは、キャッシュされたプロンプト全体が確実に有効（ウォーム）です。期限は、ドキュメントに記された最短の保持期間または確認済みのティアを、キャッシュを最後に読み書きしたリクエストから数えたものです。1つの応答で2つのティアが書き込まれた場合（一部は5分、一部は1時間）は、短いほうに合わせて保証されます。
- `Prompt cache: may still be warm until 09:10 (…; 1h, assumed).` 時計には保証がなく、推定しかない状態です（時計が保存されていない状態で再開したセッション）。
- `… Keep-alives: off (missed twice).` これらのどの表示にも付け足されることがあります。キープアライブを送ったときに、キャッシュがすでに消えていたことが2回続いた（別の提供元から返った分は数えません）ため、このセッションでは今後キャッシュを有効に保つ処理をしません（`/model` やプロバイダーの切り替えをすると、改めて有効に保つ処理を始めます）。
- `Prompt cache: expired 15m ago (5m, declared); the next message re-processes the full prompt.` 有効期間が過ぎると表示されます。
- `Prompt cache: unknown (…)` 次のような場合に表示されます。最後にキャッシュを使ったリクエストのあとでキャッシュの置き場所が変わった場合（`/model` での切り替え、フォールバック、別のエンドポイント URL、圧縮）と、ランタイムが独自のキャッシュオプションを設定している場合（Codex app-server）です。

キャッシュの規則は、ベンダーではなく、リクエストの API 仕様で決まります。キャッシュの目印が付いたリクエストは Anthropic 仕様です（どの通信形式やゲートウェイを経由する Claude も、MiniMax、Kimi、z.ai のような Anthropic 互換のエンドポイントも含みます）。要求した5分または1時間はそのまま信頼され、経路ごとの上限で制限され、読み取るたびにティアの期間が最初から数え直されます。目印のないリクエスト（どの世代の OpenAI も、DeepSeek、Qwen、GLM などの OpenAI 互換の経路も、カタログにキャッシュ書き込みの料金が載っていない Nous Portal のモデルも含みます）はすべて自動でキャッシュされ、30分として扱われます。読み取るたびに、その読み取りから少なくとも30分後まで延長されます。確認済みの12時間の書き込みは、期限が書き込み時刻の12時間後のままです。`proven` は、応答の中でティアが明示されたことを表します（Anthropic の `ephemeral_5m/1h_input_tokens`、OpenAI Responses の `ttl_30m/12h_tokens`）。`declared` は、目印付きのリクエストで送ったティア（経路ごとの上限で制限したもの）か、30分の自動キャッシュです。`assumed` には保証がありません（時計が保存されていない状態で再開したセッション）。

この時計はセッションと一緒に保存されます（`sessions.prompt_cache_clock`）。そのため、再開したセッションでも（エージェントが動いていないセッションで `/context` を使った場合も）同じ有効期間が表示されます。時計を保存したあとに圧縮が確定した場合は、再起動をはさんでも状態は不明（unknown）になります。

ステータスバーは、メッセージを送る前にたいてい知りたい1つの疑問、つまり「キャッシュはまだ有効か、あとどれくらい有効か」に答えます。CLI と TUI は、上記の有効期間が終わるまで `● live 4m`（残り時間を分単位で表示し、最後の1分は `<1m`）を、終わったあとは `○ cold` を表示します（TUI では76列以上のとき。フィールドは `cache_state`）。Desktop のステータスバーは **Cache live · 4m** / **Cache cold** を表示し（マウスを重ねると期限切れになる時刻が出ます）、`/usage` には `Prompt cache: live, 3m 12s left (until 14:32)` または `Prompt cache: cold` が加わります。メッセージの合間にキープアライブを送ると期限が延びるので、キープアライブでまかなえる間であれば、表示は live のままです。Hermes 自身が動かすローカルモデルでは、残り時間は、アイドル状態のモデルがメモリーから降ろされるまでの時間です。メッセージを送ったときと、返答が終わるたびに、最初から数え直します。チャットを開き直したとき（`--resume`、セッションの一覧、ゲートウェイの再起動後）は、チャットと一緒に保存された有効期間をもとに、何も送らないうちから状態を表示します。圧縮、`/model` での切り替え、`/new` のあとは、次のメッセージでプロンプトを新しく書き込むので cold と表示します。有効期間が分からないとき（キャッシュされたリクエストがまだない、保持期間の分からない経路、期限切れにならないローカルサーバー）は表示されません。

### プロンプトキャッシュを有効なまま保つ {#keeping-the-prompt-cache-warm}

キャッシュのエントリーは、最後に使われてからしばらくすると期限が切れます。その後の最初のリクエストでは、会話全体を通常の料金で送り直すことになります。チャットごとに1つの制御役が上記のキャッシュの時計を見守り、エントリーの期限が切れる少し前に、1つの判断を下します。設定する項目はありません。

キャッシュの規則は API 仕様で決まります。**Anthropic 仕様**（リクエストにキャッシュの目印が付いているもの。Nous Portal、OpenRouter などのゲートウェイを含むあらゆる経路の Claude と、Anthropic 互換のエンドポイント）では、リクエストが求める5分または1時間の保持期間を、経路ごとの上限の範囲で保ちます。**OpenAI 仕様**（目印なし。OpenAI、DeepSeek、Qwen、GLM などの OpenAI 互換のエンドポイントと、Nous Portal 上の Claude 以外のモデル）は自動でキャッシュされます。Hermes は保持期間を30分とみなし、キャッシュヒットのたびに延長されるものとして扱います。この想定が外れた時点（実際のミスが2回続いた時点）で、そのセッションでキャッシュを有効に保つ処理をやめます。どちらにも同じ流れが適用されます。キープアライブを送るのは、Anthropic Messages と Chat Completions の通信形式だけです。Responses API のセッション（`openai-codex`、OpenAI Responses、xAI）はキャッシュを有効に保つ処理の対象外なので、キャッシュの期限際での圧縮も行いません（期限が切れたものは、これまでどおりディスクに書き出します）。

30分で期限が切れない経路が2つあります。24時間の保持を求めるリクエスト（`prompt_cache_retention: "24h"`。例: Meta の `api.meta.ai` や Bedrock Mantle の GPT-5.x/4.1）は、30分の予定でキャッシュを有効に保つ処理は行いますが、キャッシュは24時間生きているものとして扱うので、31分目に期限切れとして刈り込まれることはありません（ChatGPT Codex はこのフィールドを受け付けないため、Hermes はそこではこれを取り除き、30分のままになります）。ローカルやセルフホストのエンドポイント（ループバック、プライベートネットワーク、`.local` のホスト。llama.cpp、vLLM、Ollama）は、時計の上で期限が切れることはありません。履歴を書き出すのは、モデルやプロバイダーを切り替えたときか、圧縮したときだけです。

1. **有効に保つ。** 保持期間の5/6の時点で（5分のキャッシュなら約4分10秒、30分なら25分、1時間なら50分）、Hermes は直前のリクエストを、モデルが受け付ける最小の出力上限（1トークン。それより小さい値を拒否する OpenAI の GPT-5 と o シリーズでは16）で送り直します。キャッシュを1回読み取れば、エントリーはさらに保持期間1回分生き続けます。チャットがアイドルの間は、送ったメッセージ1件につき最大3回までこれを行います。ツール呼び出しの実行中は（ツールが戻ればモデルは必ず次のリクエストを送るので）、ツールが戻るまで回数の制限なしに有効に保ち続けます。歯止めは費用だけで、1回のツールの待ち時間に送るキープアライブの合計が、それによって防げる全体の送り直し1回分の費用を超えることはありません（5分の Claude のキャッシュで約12回、1時間なら約20回、30分の自動キャッシュなら約10回）。これらは、アイドル時の3回のキープアライブには数えません。返信の生成がまだ続いている間も同じです。キャッシュの保持期間より長くかかる返信（1つの長いファイルを書いているサブエージェントや、遅い提供元）には、そのリクエスト自身のキープアライブを送るので、次のリクエストはプロンプト全体を送り直さずにキャッシュから読み取れます。キャッシュの目印が付いたリクエスト（Claude）は最初の送信から対象になりますが、自動キャッシュ（OpenAI 方式）では、キャッシュされることを確認できた以前の返信が必要です。キャッシュヒットせずに返ってきたキープアライブは、1回だけ再試行します。Nous Portal は1つの Claude モデルを複数の提供元から提供していて、それぞれが別のキャッシュを持っています。そのため、プロンプトをキャッシュした提供元とは別の提供元から返ってきたミス（応答 ID の系統が変わった場合や、ゲートウェイが提供元を明示した場合）や、システムプロンプトはまだ読み取れていたミスは、キャッシュの期限切れではなく振り分けによるものなので、数えません。実際のミスが2回続く（または種類を問わずミスが3回ある）と、エントリーは想定ほど長く生きないということなので、会話の残りの間はキャッシュを有効に保つ処理をやめます（以降のメッセージ、ゲートウェイによるチャットの読み込み直し、圧縮では再開しません。`/model` やプロバイダーの切り替えでは別のキャッシュになるので再開し、`/new` では最初からやり直します）。そしてチャットは手順2か3に直接進みます。
2. **圧縮する。** アイドル時の一連のキープアライブは、次のうち最初に起きた時点で終わります。3回すべてを使い切ったとき、ミスによってキャッシュを有効に保つ処理が止まったとき、次のキープアライブの費用がそれで防げる送り直しの費用を上回るとき、Hermes がアイドルのチャットをメモリーから解放するとき（メッセージングゲートウェイは、1時間アイドルが続いたチャットや、キャッシュのサイズ上限を超えたチャットを追い出します。TUI/Desktop のバックエンドは、制限時間を超えてアイドルが続いたセッションや、セッション数の上限を超えたセッションを閉じます）です。その時点で次の条件をすべて満たせば、Hermes はチャットを圧縮します（通常の圧縮モデルを使う通常の圧縮か、`compression.prepare_ahead` ですでに用意してある要約を使います）。条件は、キャッシュの有効期間が確認済み（proven）または宣言済み（declared）であること（ティアは問いません。5分のキャッシュなら、3回のキープアライブを送ったあと、間が空いてから約17分の時点です）、コンテキストが圧縮のしきい値の半分以上あること、前回の圧縮からチャットが増えていることです。Hermes は30秒ごとに確認するので、通常は最後のキープアライブで保ったキャッシュが切れる前に圧縮が始まります（同時に作る要約は最大3つまでなので、複数のチャットの時期が重なると、あとのチャットはほかのチャットの圧縮を待つことがあります）。チャットの圧縮が始まったあとに送ったメッセージは、圧縮が終わるのを待ってから、圧縮済みのチャットで送られます。要約自体は別のリクエストで作るので、キャッシュされたチャットを読み直すことはありません。圧縮のあとは何も送りません。保つべき有効なキャッシュがないので、次のキープアライブは、次にメッセージを送ったときから始まります。これはアイドルの期間1回につき、最大1回だけ行われます。
3. **期限切れにして書き出す。** それ以外の場合、Hermes はエントリーの期限が切れるのに任せます。有効期間が過ぎると、古いツールの結果をディスクに保存し、その場所を指す参照に置き換えます（上記の刈り込みの説明を参照してください。30秒ごとに確認するので、通常は有効期間が過ぎてから約30秒以内に始まり、要約と同じ3つの枠を分け合って使います）。そのため、戻ってきたときにはチャットはすでに小さくなっています。有効期間が過ぎてからメモリーから解放されるチャットは、解放される前に書き出されます。
4. **期限切れのあとに戻ってきた場合。** キャッシュの期限が切れたと時計が判断したあとに次のメッセージを送り、チャットがまだ書き出されていなければ、先に同じ書き出しを行います。

対象ごとの違いは次のとおりです。人が入力するチャット（CLI、TUI、Desktop、メッセージング）では4つの手順すべてが行われ、長いツール呼び出しの間とチャットがアイドルの間にキャッシュを有効に保ちます。サブエージェント、cron ジョブ、単発実行、`/background`、`/btw`、API サーバーでは、ツールの実行中にだけキャッシュを有効に保ち（ターンが終わると止まります）、キャッシュの期限際で圧縮することはありませんが、期限切れのあとに戻ってきたときには、これまでどおりツールの結果を書き出します。

**Hermes は、モデルごとのキャッシュの動きを学習します。** どの応答もすでに報告している使用量（通常の返信とキープアライブ。Hermes が調査用のリクエストを送ることはありません）をもとに、プロバイダー、ホスト、モデル、目印の使用の組み合わせごとに、キャッシュから読み取れたことがあるか、ヒットのたびにプロンプト全体を書き込み直しているか、エントリーが実際にどれだけ持つかを記録します。2つの異なるセッションから、一致するサンプルが2つ集まると（たまたま起きたミス1回や、1つのチャットで振り分けによるミスが続いたことは数えません。別の提供元からのミスはサンプルにならず、学習した保持期間が、これまでに確認した最も長いキャッシュヒットより短くなることはありません）、次のように扱います。一度も読み取れないモデルにはキープアライブを送らず、キャッシュの目印を付けていた場合は付けるのをやめます（書き込みの割増料金がかかるだけだからです）。ヒットのたびにプロンプトを書き込み直すモデルには、キープアライブを送りません。想定より早く消えるキャッシュは、学習した保持期間（ティアより長くはしません）に合わせて有効に保ち、それが1分未満なら有効に保つ処理をしません。自動キャッシュは早く消えるのに目印付きのキャッシュは持つモデルには、目印を付けて送ります。学習した内容は7日で期限が切れ、改めて学習されます。エージェントごとに小さなファイル（`cache/prompt_cache_routes.json`）を持ち、学習した規則が効いているときは、`/context` に一言加わります（`Learned: no-cache.`、`write-on-hit`、`short-lived`）。キープアライブのミスによるセッションごとの停止は、これに加えて引き続き適用されます。

ツール呼び出しの実行中に送るキープアライブは、同じプロンプトを使った別の補助的なリクエストです。会話には何も追加されず、モデルがそれを目にすることもなく、ツールの結果は通常どおり届きます。

時計が有効期間を保証できない場合（`/context` で `unknown` または `assumed`）、キャッシュを有効に保つ処理も、キャッシュの期限際での圧縮も行いません。キープアライブを送るのは、そのキャッシュの読み取りに、生成されうる出力（1トークン。GPT-5/o シリーズでは16）とリクエストごとの料金を加えた費用が、それによって防げる全体の送り直しより安く、かつアイドル時の一連のキープアライブ、または1回のツールの待ち時間のキープアライブの合計が、その送り直しの費用を超えない場合だけです。決まった金額の下限はないので、安いモデルも有効に保たれます。また、キャッシュの料金がわかっていること（料金が不明な経路や、サブスクリプションに含まれる経路は有効に保つ対象になりません）と、キャッシュされたプロンプトが少なくとも1,024トークンあること（それより小さいプロンプトはキャッシュされません）も必要です。経路ごとの上限も適用されます。`5m` が上限の経路は、5分の予定で有効に保たれます。予算（budget）ベースの拡張思考を使うリクエストは、有効に保つ対象になりません。上限を1トークンにすると、Anthropic がキャッシュの照合に使う予算が変わってしまうからです。キープアライブは、小さな上限を実際にそのまま送るクライアントを通してだけ送ります。ネイティブの Gemini は、思考が有効なときにどの上限も65,535トークンに引き上げるので、そうしたチャットは有効に保つ対象になりません（思考が無効なら、1トークンで有効に保ちます）。また、長い出力用の予算は、送り直すリクエストから取り除きます。停止はすべて INFO レベルでログに記録されます（`agent.log` の `prompt cache warming stopped: <reason>`）。キープアライブはセッションの合計（`session_cache_warm_calls`、`task=cache_warm` の使用量の行）には数えられますが、会話に入ることはありません。キャッシュの期限際での圧縮は、`cache_expiry` の圧縮として記録されます。

どの圧縮でも（自動、事前に用意したもの、`/compress`、ゲートウェイの事前圧縮、キャッシュの期限際でのもの）、まず元のツールの結果を要約するので、要約にはツールが実際に返した内容が反映されます。要約を書き終えてから初めて、取り除いたり短くしたりしたツールの結果を、それぞれ1回だけ、1バイトも変えずに `$HERMES_HOME/cache/pruned/` に保存し、その場所に `— full result: <path>` という参照を残します。そのため、モデルは正確な出力に引き続きたどり着けます。要約で省かれる短い結果や重複した結果も保存されます。圧縮するかどうかを検討する段階では何も書き込まず、要約に失敗した場合も何も書き込みません。確定した要約の最後には、保存したファイルのうち、そのままではいまの文脈から外れてしまうもの（残したメッセージにも、生成した要約のどこにも名前が出てこないもの）をすべて挙げた `Archived tool output` という一覧が付くので、最後の参照を失うファイルはありません（保持期間による掃除では、保存されたメッセージが名前を挙げているファイルは残します）。前の要約の一覧は、その要約が `state.db` に保存されたあとは繰り返しません（要約はそこに残っています）。ファイルを書き込めなかった（ディスクがいっぱい、ホームが読み取り専用など）短くした結果は、そのまま残します。要約が置き換えた結果は、その場合は要約と `state.db` の元の行にだけ残り、警告がログに記録されます。組み込みのサンドボックス型のバックエンド（docker、modal、ssh、daytona、vercel_sandbox）でも、サンドボックスから読めるパスに同じアーカイブが作られます（上記を参照）。`cache/pruned` を公開しないバックエンド（プラグインのバックエンドや、ホスト型のサンドボックス）では、ツールの出力はアーカイブを作らずに要約され、短くされます。取り除いた文章は使用中のコンテキストからは消えます（元の行は `state.db` に残ります）。

## 補助モデル {#auxiliary-models}

Hermes は、画像解析、ブラウザーのスクリーンショットの解析、セッションのタイトル生成、コンテキスト圧縮といった脇の処理に「補助」モデルを使います。既定（`auxiliary.*.provider: "auto"`）では、Hermes はすべての補助タスクを**メインのチャットモデル**、つまり `hermes model` で選んだのと同じプロバイダー／モデルに振り分けます。使い始めるのに設定は何も要りませんが、高価な推論モデル（Opus、MiniMax M2.7 など）を使っていると、補助タスクの分の費用が無視できない額になる点に注意してください。メインモデルが何であれ補助タスクは安く速く済ませたい場合は、`auxiliary.<task>.provider` と `auxiliary.<task>.model` を明示的に設定します（例: 画像認識には OpenRouter 上の Gemini Flash）。（Web ページの抽出は補助タスクではありません。`web_extract` とブラウザーのスナップショットは長い内容を決まった規則で切り詰め、`read_file` でページ単位に読めるように全文を保存します。LLM は使いません。）

:::note 「auto」がメインモデルを使う理由
以前のビルドでは、アグリゲーター（OpenRouter、Nous Portal）を使うユーザーだけ、そのプロバイダー上の安価な既定のモデルに振り分けていました。これは予想外の動きでした。アグリゲーターのサブスクリプションに料金を払っているユーザーから見ると、補助の処理を別のモデルが担当していたからです。現在の `auto` は全員にメインモデルを使い、`config.yaml` でのタスクごとの上書きは引き続きそれより優先されます（下の [補助設定の全項目一覧](#full-auxiliary-config-reference) を参照してください）。
:::

### 対話形式での補助モデルの設定 {#configuring-auxiliary-models-interactively}

YAML を手で編集する代わりに、`hermes model` を実行してメニューから **「Configure auxiliary models」** を選ぶこともできます。タスクごとに対話形式で選べる画面が開きます。

```
$ hermes model
→ Configure auxiliary models

[ ] vision               currently: auto / main model
[ ] title_generation     currently: openrouter / google/gemini-3-flash-preview
[ ] tts_audio_tags       currently: auto / main model
[ ] voice_chat           currently: auto / main model
[ ] compression          currently: auto / main model
[ ] approval             currently: auto / main model
[ ] triage_specifier     currently: auto / main model
[ ] kanban_decomposer    currently: auto / main model
[ ] profile_describer    currently: auto / main model
[ ] delegation           currently: auto / inherit main agent
```

タスクを選び、プロバイダーを選び（OAuth のプロバイダーはブラウザーが開き、API キーのプロバイダーは入力を求められます）、モデルを選びます。変更は `config.yaml` の `auxiliary.<task>.*` に保存されます。メインモデルを選ぶ画面と同じ仕組みなので、新しく覚える書き方はありません。

**Delegation** の項目だけは扱いが違います。これは `delegate_task` のサブエージェントが使うモデルを決める項目で、保存先は `auxiliary.*` ではなくトップレベルの `delegation.*` セクション（`delegation.provider` / `delegation.model`）です。サブエージェントは脇の LLM 呼び出しではなく、れっきとした子エージェントだからです。この項目の `auto` は「親エージェントのプロバイダー、モデル、認証情報を引き継ぐ」という意味です。

**Voice chat** の項目では、音声モードで話しかけたターンに答えるモデルを選びます（ツールも使えます）。文字で入力したターンはメインモデルのままです。詳しくは[音声会話のモデル](/hermes/docs/user-guide/features/voice-mode/#voice-chat-model)を見てください。

`provider: auto`（または `main`）でモデルが空の場合、音声のターンは、セッション単位の `/model` での選択も含めて、**進行中のセッションのモデル**で動きます。速さのため、思考は既定で**オフ**です（`auxiliary.voice_chat.reasoning_effort: none`。推論を切れないモデルでは、受け付けるいちばん低い強さになります）。次に文字で入力したターンでは、セッションの推論の強さに戻ります。GPT-Live、Grok Voice、Gemini Live が Hermes に仕事を渡すライブ音声の委任では、セッション自身のモデルで同じ推論の強さを使います。音声チャット用のモデルを使うことはありません。

その代わり、ネイティブの Anthropic では、思考の設定が違うと、音声のターンと文字入力のターンがメッセージキャッシュの別々の名前空間に入ります。そのため、両者を切り替えると会話の先頭部分が書き直されます。声での返答が遅くなっても名前空間を1つに保ちたい場合は、`reasoning_effort: ""` を設定してください。音声のターンと委任が、進行中のセッションの思考の設定を引き継ぐようになります。音声用に別のモデルを選んでいる場合も同じです。

最初のやり取りのあとに Hermes がタイトルを自動生成しないようにするには、
`auxiliary.title_generation.enabled: false` を設定します。手動でのタイトル付けは、その場合も
`/title` と `hermes sessions rename` で行えます。

リンクやスクリーンショットに「これを調べて」と添えただけのように、最初のメッセージが何かを指し示しているだけの場合は、
タイトルにできる話題がまだありません。Hermes はチャットに仮のタイトルを付け、そのターンでエージェントが話した内容をもとに
付け直します。使うのは最大3件の途中経過の報告と、そのあとの回答で、最終的なタイトルは回答をもとに決まります。
これらのリクエストでは、その文章の冒頭部分がタイトル用モデルに送られます。最初のメッセージの内容が明確なチャットでは、
タイトルのリクエストは1回だけです。自分で付けたタイトルが置き換えられることはありません。

すぐに自動で作られるタイトル（最初のメッセージの1行目）はそのまま使い、モデルを呼び出して
改善することはしない場合は、`auxiliary.title_generation.model_upgrade_enabled: false` を設定します。
バックグラウンドの `auto-title` スレッドは起動せず、タイトル用モデルへの自動のリクエストも送られません。ただし、
明示的に実行する修復コマンド `hermes sessions retitle-skills` は、この設定でもモデルを呼び出します。`enabled: false`
を設定すれば、これまでどおり両方の段階が無効になります。

メインのプロバイダーが `custom`（llama.cpp、Ollama、vLLM、LM Studio などのセルフホストの
OpenAI 互換サーバー）の場合、タイトル用モデルの呼び出しは、ターンの返答と同時ではなく、返答が
届いた**あと**に送られます。ただし、`auxiliary.title_generation` を別の
プロバイダーや `base_url` に固定している場合は除きます。こうしないと、同時に1件しか処理できないローカルサーバーが、返答のデコード中に `json_schema` のタイトル
リクエストを受け取り、返答の代わりに `{"title": ...}` を返してしまうことがあります。
その内容はアシスタントのターンとして保存され、以降のリクエストでも会話の履歴として送り直されてしまいます。

Hermes Desktop では、10,000文字を超えるプレーンテキストを貼り付けると、自動で作られた `.txt`
の添付ファイルになります。その貼り付けの先頭約1,000文字は、タイトル付けにだけ使うヒントとしてタイトル生成の各段階に
渡されます（エージェントのターンから見えるのは、これまでどおり添付ファイルへの参照だけです）。そのため「これを要約して」と
大量の貼り付けを一緒に送ると、貼り付けた内容の話題にちなんだタイトルが付きます。自分で添付したファイルが
タイトル付けのために読まれることはありません。

ローカルのメッセージングゲートウェイでは、テキストのメッセージの場合、チャンネルに結び付いたスキルやプラットフォームの
文脈が足される前の、元の依頼文がセッションのタイトル付けに渡されます。
メインのモデルと会話の履歴には、これまでどおりスキルの内容が全部残ります。
添付ファイルだけのターンでは、従来どおり情報を足したあとのメッセージでタイトルを付けます。
これが効くのは新しく付けるタイトルだけで、すでに名前が付いたセッションを直すものではありません。

### ストリーミング専用のエンドポイント {#stream-only-endpoints}

OpenAI 互換のエンドポイントの中には、非ストリーミングのチャットリクエストを一切受け付けないものがあります（例: Tencent Copilot は HTTP 400 `"Non-stream chat request is currently not supported"` を返します）。対話中のチャットはもともとストリーミングですが、補助タスク（タイトル生成、圧縮、画像認識）は非ストリーミングの呼び出しを使うため、そのままでは毎回失敗します。Hermes は `copilot.tencent.com` を常にストリーミング専用として扱います。ほかに同じようなエンドポイントがある場合は、URL の一部を `auxiliary.stream_only_base_urls` の下に列挙します。

```yaml
auxiliary:
  stream_only_base_urls:
    - "my-stream-only-proxy.example.com"
```

一致した補助の呼び出しは `stream=True` で送られ、チャンク（ツール呼び出しの差分を含む）はクライアント側でまとめられます。ほかのエンドポイントの動作は変わりません。

### 解説動画 {#video-tutorial}

[YouTube: https://www.youtube.com/embed/NoF-YajElIM](https://www.youtube.com/embed/NoF-YajElIM)

### 共通の設定パターン {#the-universal-config-pattern}

Hermes でモデルを指定する場所は、補助タスクでも圧縮でもフォールバック（失敗したときの切り替え先）でも、どれも同じ3つの設定項目を使います。

| キー | 役割 | 既定値 |
|-----|-------------|---------|
| `provider` | 認証と振り分けに使うプロバイダー | `"auto"` |
| `model` | リクエストするモデル | プロバイダーの既定値 |
| `base_url` | カスタムの OpenAI 互換エンドポイント（プロバイダーより優先） | 未設定 |

補助タスクのブロックでは、さらに `reasoning_effort` という設定項目も使えます。

| キー | 役割 | 既定値 |
|-----|-------------|---------|
| `reasoning_effort` | そのタスクの LLM 呼び出しでの思考のレベル: `none`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max`、`ultra` | 未設定（プロバイダーの既定値） |

これは全体設定の `agent.reasoning_effort` を、タスクごとに指定するためのものです。メインモデルが高価な推論モデルのとき、圧縮を `low`、画像認識を `none` で動かせば、メインのチャットの動作には手を付けずに、補助タスクの待ち時間と費用を減らせます。対象は `vision`、`compression`、`title_generation`、`curator` などの補助クライアントのタスクで、補助タスクの3つの送信形式（chat completions、Codex Responses、Anthropic Messages）すべてで効きます。同じタスクに `extra_body.reasoning` を明示的に書いた場合は、この省略形の設定よりそちらが優先されます。呼び出し側が自分の呼び出しで思考をオフにする場合（タイトル生成がそうです。64トークンのタイトルに推論の入る余地はありません）は、その両方より優先されます。そのリクエストでは、タスク単位の推論の深さの指定はプロバイダーの思考オフのフィールドと並べて送られることなく、取り除かれます。

エンドポイントが推論のフィールドそのものを受け付けない場合（OpenAI 互換のリレーの裏にあるチャット専用モデルが `400 Unrecognized request argument supplied: reasoning_effort` と返す場合や、語順が逆の `400 reasoning_effort 'none' unsupported; use minimal|low|medium|high|xhigh` を返す場合）、補助の呼び出しは推論のフィールドをすべて外して1回だけ再試行されます。そのため、タスク（たとえばセッションのタイトル）はエンドポイントの既定の動作で最後まで完了します。メインの会話でも同じ立て直しを行います。思考だけで途中で切れた応答の続きを求めるとき、Hermes は推論をオフにしたリクエストを送りますが、その経路がこれを拒否した場合は、そのセッションの残りの間は無効化の指定を外し、経路の既定の設定でリクエストを再試行します。

モデルによっては、思考をまったくオフにできないものもあります（`400 Reasoning is mandatory for this endpoint and cannot be disabled`）。そうしたモデルでは、思考をオフにした補助の呼び出し（タイトル生成や、`reasoning_effort: none` を設定したタスク）は、無効化の指定の代わりに最も低い深さ（`low`）で送られます。経路のモデルカタログがそのモデルを必須と示している場合（OpenRouter と Nous Portal の `/v1/models`。`cache/reasoning_caps.json` にキャッシュされます）や、同じプロセスの中で、その経路が以前の無効化の指定にすでにそう答えている場合、Hermes は事前にそれを把握しています。そのため、拒否されるリクエストは送られません。カタログのキャッシュがまだない新規インストールでは、この 400 が1回だけ出ることがあります。問い合わせの処理が裏でカタログを取得し、以降の呼び出しではそれを使います。

**バックグラウンドレビューは扱いが異なります:** 同じモデルで行うレビューのフォークは、常に親の推論の深さを引き継ぎます。この経路では、親のプロバイダー／モデルを明示的に選んでいる場合も含め、`auxiliary.background_review.reasoning_effort` は無視されます。プロンプトキャッシュを親と同じ状態に保つために、推論の設定、システムプロンプト、会話全体のスナップショット、ツールの定義をバイト単位で同一に保つからです。同じモデルでのレビューだけ推論の深さを別にする切り替えはありません。[バックグラウンドレビューの推論](/hermes/docs/user-guide/features/memory/#same-model-review-reasoning) を参照してください。レビューを別のプロバイダー／モデルに振り分けた場合は、振り分け先のフォークに `reasoning_effort` が適用されます（未設定なら振り分け先プロバイダーの既定値）。このキーを設定しているのにレビューがメインモデルで動いた場合、Hermes は1回だけ警告を表示します。

**MoA も設定の仕方が異なります:** Mixture-of-Agents の推論の深さは、`moa_reference`/`moa_aggregator` の補助ブロックではなく、MoA のプリセットの中で**スロットごとに**設定します（`moa.presets.<name>.reference_models[].reasoning_effort` / `aggregator.reasoning_effort`）。詳しくは [Mixture of Agents](/hermes/docs/user-guide/features/mixture-of-agents/) を参照してください。

```yaml
auxiliary:
  compression:
    reasoning_effort: "low"    # summaries don't need deep thinking
  vision:
    reasoning_effort: "none"   # disable thinking for image description
```

`base_url` を設定すると、Hermes はプロバイダーの指定を無視して、そのエンドポイントを直接呼び出します（認証には `api_key` を使います。代わりに使われるキーについては後述します）。`provider` だけを設定した場合は、そのプロバイダーに組み込まれた認証と base URL を使います。

補助タスクで使えるプロバイダー: `auto`、`main`、[プロバイダーのレジストリ](/hermes/docs/reference/environment-variables/) にある任意のプロバイダー（`openrouter`、`nous`、`openai-codex`、`anthropic`、`gemini`、`qwen-oauth`、`zai`、`kimi-coding`、`kimi-coding-cn`、`minimax`、`minimax-cn`、`minimax-oauth`、`deepseek`、`nvidia`、`xai`、`xai-oauth`、`ollama-cloud`、`alibaba`、`bedrock`、`huggingface`、`arcee`、`xiaomi`、`kilocode`、`opencode-zen`、`opencode-go`、`commandcode`、`commandcode-anthropic`、`ai-gateway`、`azure-foundry`）、または `providers:` の辞書に名前を付けて登録したカスタムプロバイダー（例: `provider: "beans"`）。

ローカルの OpenAI 互換サーバーは、それぞれの名前でも指定できます。`provider: ollama`（`vllm`、`llamacpp`、`llama.cpp` も同様）に `http://127.0.0.1:11434` のような `base_url` と空の `api_key` を組み合わせると、仮のキーを使ってカスタムエンドポイント経由で振り分けられます。また、base_url が `host:port` だけの場合は、末尾に `/v1` が自動で付きます。

`provider: openai` は API を直接使うための別名です。ブロックの `base_url`、それがなければ `OPENAI_BASE_URL`、それもなければ `https://api.openai.com/v1` をカスタムエンドポイントとして経由し、`api_key` で認証します。それがなければ、エンドポイントが OpenAI のホストか、組になっている `OPENAI_BASE_URL` と完全に一致する場合に限り、`OPENAI_API_KEY` で認証します。どの補助タスクでも解決のしかたは同じです（`compression`/`vision`/`title_generation` のほか、`background_review`、`curator`、MoA のスロットも同じです）。そのため、`provider: openai` のまま `base_url` を消すと、そのタスクは公開の OpenAI エンドポイントに移ります。`providers:` の辞書に `providers.openai` のエントリーがあればそちらが優先され、そのエントリー自身のエンドポイントとキーが使われます。

振り分け先を指定した `auxiliary.<task>` のブロックを解決できない場合（未知のプロバイダー、エンドポイントや認証情報の不足）、そのタスクはメインモデルで動き、Hermes はそのことを知らせます。`background_review` はプロバイダー名と理由を示した警告をユーザーに1回だけ表示し（加えてレビューのたびに `agent.log` に `WARNING` の行を書きます）、`hermes doctor` は振り分け先を指定したすべての `auxiliary.<task>` のブロックを同じ解決処理にかけて、失敗するものを報告します。

:::tip MiniMax OAuth
`minimax-oauth` はブラウザーでの OAuth でログインします（API キーは不要です）。`hermes model` を実行して **MiniMax (OAuth)** を選ぶと認証できます。補助タスクには自動で `MiniMax-M2.7-highspeed` が使われます。[MiniMax OAuth のガイド](/hermes/docs/guides/minimax-oauth/) を参照してください。
:::

:::tip xAI Grok OAuth
`xai-oauth` は、SuperGrok と X Premium+ の加入者向けに、ブラウザーでの OAuth でログインします（API キーは不要です）。`hermes model` を実行して **xAI Grok OAuth (SuperGrok / Premium+)** を選ぶと認証できます。同じ OAuth トークンが、xAI に直接つなぐすべての用途（チャット、補助タスク、TTS、画像生成、動画生成、文字起こし）で使い回されます。[xAI Grok OAuth のガイド](/hermes/docs/guides/xai-grok-oauth/) を参照してください。Hermes がリモートホストで動いている場合は [SSH / リモートホスト越しの OAuth](/hermes/docs/guides/oauth-over-ssh/) も参照してください。
:::

:::warning `"main"` は補助タスク専用
プロバイダーの `"main"` という選択肢は「メインのエージェントが使っているプロバイダーをそのまま使う」という意味で、使えるのは `auxiliary:`、`compression:`、メインのフォールバックのエントリー（`fallback_providers:` または旧来の `fallback_model:`）の中だけです。トップレベルの `model.provider` の値としては**使えません**。カスタムの OpenAI 互換エンドポイントを使う場合は、`model:` セクションで `provider: custom` を設定してください。メインモデルで選べるプロバイダーの一覧は [AI プロバイダー](/hermes/docs/integrations/providers/) を参照してください。
:::

### 補助設定の全項目一覧 {#full-auxiliary-config-reference}

```yaml
auxiliary:
  # Image analysis (vision_analyze tool + browser screenshots)
  vision:
    provider: "auto"           # "auto", "openrouter", "nous", "codex", "main", etc.
    model: ""                  # e.g. "openai/gpt-4o", "google/gemini-3.5-flash-lite"
    base_url: ""               # Custom OpenAI-compatible endpoint (overrides provider)
    api_key: ""                # API key for base_url (OPENAI_API_KEY fallback: OpenAI hosts only)
    timeout: 120               # seconds — LLM API call timeout; vision payloads need generous timeout
    download_timeout: 30       # seconds — image HTTP download; increase for slow connections
    max_concurrency: 8         # max concurrent image encode/resize bursts across the process
                               # (default: host CPU core count, no ceiling) — bounds only the
                               # CPU-bound encode step so a video-frame fan-out can't saturate
                               # every core and starve the event loop; LLM calls stay fully
                               # concurrent. Minimum 1; values < 1 are ignored.

  # Dangerous command approval classifier
  approval:
    provider: "auto"
    model: ""
    base_url: ""
    api_key: ""
    timeout: 30                # seconds

  # Gemini 3.1 TTS hidden audio-tag insertion
  tts_audio_tags:
    provider: "auto"
    model: ""                  # empty = main chat model
    base_url: ""
    api_key: ""
    timeout: 30

  # Context compression timeout (separate from compression.* config)
  compression:
    timeout: 120               # seconds — compression summarizes long conversations, needs more time
    # no_progress_timeout: 60   # seconds a streamed summary may go without a substantive chunk
    #                           # before the attempt fails fast into retry/fallback
    # fallback_chain:           # Optional — providers to try on rate-limit / connectivity failure
    #   - provider: nous
    #     model: deepseek/deepseek-chat
    #   - provider: openrouter
    #     model: google/gemini-3.5-flash-lite
    #     base_url: ""
    #     api_key: ""
    # max_concurrency: 2       # Optional: cap simultaneous compression LLM calls so
                               # multiple sessions don't pile retries on a degraded provider

  # Auto-generated session titles. Empty language follows the conversation;
  # set e.g. "English" or "Japanese" to pin titles to one language.
  title_generation:
    enabled: true              # set false to disable auto-title generation
    model_upgrade_enabled: true  # set false to keep the instant derived title, never call a model
    provider: "auto"
    model: ""
    base_url: ""
    api_key: ""
    timeout: 30
    language: ""

  # MCP tool dispatch
  mcp:
    provider: "auto"
    model: ""
    base_url: ""
    api_key: ""
    timeout: 30

  # Auto-generated short session titles after the first exchange
  title_generation:
    provider: "auto"
    model: ""
    base_url: ""
    api_key: ""
    timeout: 30
    # max_concurrency: 2       # Optional: cap simultaneous title-generation calls

  # Kanban triage specifier — `hermes kanban specify <id>` (or the
  # dashboard's ✨ Specify button on Triage-column cards) uses this
  # slot to expand a one-liner into a concrete spec and promote the
  # task to `todo`. Cheap fast models work well here; spec expansion
  # is short and doesn't need reasoning depth.
  triage_specifier:
    provider: "auto"
    model: ""
    base_url: ""
    api_key: ""
    timeout: 120
```

:::tip
補助タスクにはそれぞれ `timeout`（秒単位）を設定できます。既定値: 画像認識は120秒、承認は30秒、圧縮は120秒、タイトル生成は30秒、そのほかのタスクはすべて30秒。補助タスクに遅いローカルモデルを使う場合は、これらの値を増やしてください。回答の前に思考のブロックを出す推論モデルは、タイトル1つに30秒以上かかるのが普通です。期限に達したリクエストは、Hermes がフォールバックチェーンを試す前に `Auxiliary <task>: request to <base_url> timed out after <N>s (raise auxiliary.<task>.timeout …)` としてログに記録されます。タイトル生成、圧縮、画像認識は、メインの経路でタイムアウトの時間を1回まるごと使い切るとその経路をあきらめます（同じプロバイダーでの再試行はしません）。遅いモデルのせいで待ち時間が何倍にも膨らむことはありません。画像認識には、HTTP での画像のダウンロード用に別の `download_timeout`（既定は30秒）もあります。回線が遅い場合や、画像サーバーをセルフホストしている場合は、この値を増やしてください。
:::

:::info
コンテキスト圧縮には、しきい値を決める専用の `compression:` ブロックと、モデル／プロバイダーを決める `auxiliary.compression:` ブロックがあります。上の [コンテキスト圧縮](#context-compression) を参照してください。メインのフォールバックチェーンには、トップレベルの `fallback_providers:` リストを使います。[フォールバックプロバイダー](/hermes/docs/integrations/providers/#fallback-providers) を参照してください。3つとも、同じ provider / model / base_url の形式に従います。
:::

### 補助タスクごとのフォールバックチェーン {#per-task-fallback-chain-for-auxiliary-tasks}

各補助タスクには、任意で `fallback_chain` を定義できます。これは、第一候補の補助プロバイダーがレート制限、接続の問題、支払いの制限で失敗したときに Hermes が試す、プロバイダーとモデルを指定したエントリーのリストです。

```yaml
auxiliary:
  compression:
    provider: openrouter
    model: openai/gpt-4o-mini
    fallback_chain:
      - provider: nous
        model: deepseek/deepseek-chat
      - provider: openrouter
        model: google/gemini-3.5-flash-lite
```

第一候補の補助プロバイダー（`openrouter` / `openai/gpt-4o-mini`）がレート制限、接続タイムアウト、支払いが必要（payment-required）のいずれかのエラーを返すと、Hermes は `fallback_chain` を先頭から順にたどります。すでに失敗したプロバイダーと同じプロバイダーのエントリーは飛ばし、残りのエントリーを、どれかが成功するかチェーンを使い切るまで1つずつ試します。フォールバック（失敗したときの切り替え先）がすべて失敗した場合は、最後の安全網としてメインのエージェントのモデルに切り替えます。

各エントリーでは、ほかの補助タスクの設定と同じ3つの設定項目を使えます。

| キー | 説明 |
|-----|-------------|
| `provider` | プロバイダー名（`nous`、`openrouter`、`anthropic`、`gemini`、`main` など） |
| `model` | そのプロバイダーでのモデル名 |
| `base_url` | （任意）OpenAI 互換のカスタムエンドポイント |

`fallback_chain` は、`compression`、`vision`、`approval`、`mcp` など、どの補助タスクでも使えます。

### 画像認識のネイティブ埋め込みの上限（トップレベルの `vision:`） {#native-vision-embed-budgets-top-level-vision}

これは（画像を説明するモデルを選ぶ）`auxiliary.vision` とは別の設定です。*メイン*のモデルが画像認識に対応している場合、`vision_analyze` とブラウザーのスクリーンショットは、画像の実際のピクセルをツールの結果に埋め込みます。このツールの結果は、以降のターンのたびに再送されます。`vision.embed_target_bytes`（既定は `262144`、64 KiB〜4 MiB の範囲に収められます）は1回の埋め込みのサイズを決めます。`vision.max_calls_per_image` は、同じ画像を1つのセッションで何回まで埋め込めるかの上限です（未設定なら、委任されたサブエージェントの中では3回、メインのエージェントでは無制限。`0` は無制限）。`vision.replay_recent_images`（既定は `3`、`0` で無効）は、セッションのデータベースから組み立て直したターン（API サーバー、`--resume`）で、ユーザーが送った最新の画像を送り直します。詳しくは [画像の貼り付けと視覚認識 → 埋め込んだ画像はセッションに残り続ける](/hermes/docs/user-guide/features/vision/#native-embeds-ride-the-session-visionembed_target_bytes-and-visionmax_calls_per_image) を参照してください。

### 補助タスクの同時実行数の制限 {#limiting-auxiliary-concurrency}

`max_concurrency` は、`compression` や `title_generation` などの補助タスクが同時に実行できる LLM 呼び出しの数を、プロセス全体で制限します。ただし `auxiliary.vision.max_concurrency` は対象外です。こちらはもともと、画像認識で CPU を使う画像のエンコードとリサイズを行うワーカーだけを制御していて、LLM へのリクエストは制御しないからです。この設定がとくに役立つのは、次のような場合です。

- 多くのセッションが同時にバックグラウンドの処理を始める可能性がある場合（Discord/Telegram のチャンネル、複数のターミナル）
- プロバイダーがレート制限を受けている、または障害の最中で、再試行によって集中したリクエストがさらに膨らんでしまう場合

既定値は無制限です。安全のための上限としては `2` がよく使われます。

```yaml
auxiliary:
  title_generation:
    max_concurrency: 2
  compression:
    max_concurrency: 2
```

この制限（セマフォ）は、再試行やフォールバックも含めた呼び出し全体にかかります。そのため、1回の遅い呼び出しは上限に対して1回としてだけ数えられます。

### 補助タスクでの OpenRouter のルーティングと Pareto Code {#openrouter-routing--pareto-code-for-auxiliary-tasks}

補助タスクの接続先が OpenRouter になる場合（明示的に指定したときと、メインのエージェントが OpenRouter を使っている状態で `provider: "main"` を指定したときの両方）、メインのエージェントの `provider_routing` と `openrouter.min_coding_score` の設定は**引き継がれません**。補助タスクはそれぞれ独立するように設計されているためです。特定の補助タスクで OpenRouter のプロバイダーの優先設定を指定したり、[Pareto Code ルーター](/hermes/docs/integrations/providers/#openrouter-pareto-code-router) を使ったりするには、`extra_body` でタスクごとに設定します。

```yaml
auxiliary:
  compression:
    provider: openrouter
    model: openrouter/pareto-code         # use the Pareto Code router for this task
    extra_body:
      provider:                            # OpenRouter provider routing prefs
        order: [anthropic, google]         # try these providers in order
        sort: throughput                   # or "price" | "latency"
        # only: [anthropic]                # restrict to a specific provider
        # ignore: [deepinfra]              # exclude specific providers
      plugins:                             # OpenRouter Pareto Code router knob
        - id: pareto-router
          min_coding_score: 0.5            # 0.0–1.0; higher = stronger coders
```

この構造は、OpenRouter が chat completions のリクエストボディで受け付ける形と同じです。Hermes は `extra_body` 全体をそのまま転送するので、[openrouter.ai/docs](https://openrouter.ai/docs) に記載されているほかの OpenRouter のリクエストボディのフィールドも、同じように使えます。

### 画像認識モデルの変更 {#changing-the-vision-model}

画像解析に Gemini Flash ではなく GPT-4o を使うには、次のように設定します。

```yaml
auxiliary:
  vision:
    model: "openai/gpt-4o"
```

または、環境変数で指定することもできます（`~/.hermes/.env` に書きます）。

```bash
AUXILIARY_VISION_MODEL=openai/gpt-4o
```

### プロバイダーの選択肢 {#provider-options}

ここにある選択肢は、**補助タスクの設定**（`auxiliary:`、`compression:`）と、メインモデル用のフォールバックのエントリー（`fallback_providers:` または旧来の `fallback_model:`）に適用されます。メインの `model.provider` の設定には適用されません。

| プロバイダー | 説明 | 必要なもの |
|----------|-------------|-------------|
| `"auto"` | 利用できるもののうち最適なもの（既定）。画像認識では OpenRouter → Nous → Codex の順に試します。 | — |
| `"openrouter"` | 常に OpenRouter を使います。どのモデル（Gemini、GPT-4o、Claude など）にも振り分けられます | `OPENROUTER_API_KEY` |
| `"nous"` | 常に Nous Portal を使います | `hermes auth` |
| `"codex"` | 常に Codex OAuth（ChatGPT アカウント）を使います。`model` を明示的に設定してください（例: `gpt-6-sol`）。 | `hermes model` → ChatGPT or Codex Subscription |
| `"minimax-oauth"` | 常に MiniMax OAuth（ブラウザーでログイン、API キー不要）を使います。補助タスクには MiniMax-M2.7-highspeed を使います。 | `hermes model` → MiniMax (OAuth) |
| `"xai-oauth"` | 常に xAI Grok OAuth（SuperGrok または X Premium+ の加入者向けのブラウザーログイン、API キー不要）を使います。同じ OAuth トークンで、チャット、TTS、画像、動画、文字起こしをまかなえます。 | `hermes model` → xAI Grok OAuth (SuperGrok / Premium+) |
| `"main"` | 現在有効なカスタムエンドポイントか、メインのエンドポイントを使います。これは `OPENAI_BASE_URL` + `OPENAI_API_KEY` で指定したものか、`hermes model` / `config.yaml` で保存したカスタムエンドポイントです。OpenAI、ローカルモデル、任意の OpenAI 互換 API で使えます。**補助タスク専用です。`model.provider` には指定できません。** | カスタムエンドポイントの認証情報 + base URL |

補助タスクで既定のルーターを通さないようにしたい場合は、メインのプロバイダー一覧にある、API キーで直接つなぐプロバイダーもここで指定できます。たとえば `gmi` は `GMI_API_KEY` を設定すれば使え、`fireworks` は `FIREWORKS_API_KEY` を設定すれば使えます。

```yaml
auxiliary:
  compression:
    provider: "gmi"
    model: "anthropic/claude-opus-4.6"
```

補助タスクを GMI に振り分けるときは、GMI の `/v1/models` エンドポイントが返すモデル ID をそのまま使ってください。Fireworks のモデル ID は、プロバイダー独自のスラッシュ区切りの形式で、たとえば `accounts/fireworks/models/glm-5p2` のようになります。

### よくある構成 {#common-setups}

**カスタムエンドポイントを直接指定する場合**（ローカルやセルフホストの API では、`provider: "main"` よりはっきりした方法です）:
```yaml
auxiliary:
  vision:
    base_url: "http://localhost:1234/v1"
    api_key: "local-key"
    model: "qwen2.5-vl"
```

`base_url` は `provider` より優先されるので、補助タスクを特定のエンドポイントに振り分けるには、これがいちばん明示的な方法です。エンドポイントを直接指定して上書きした場合、Hermes は設定された `api_key` を使います。このカスタムエンドポイントに `OPENROUTER_API_KEY` を流用することはありません。キーが設定されていない場合にメインのモデルのキーを流用するのは、`base_url` のオリジン（スキーム・ホスト・ポート）がメインのエンドポイントと完全に一致するときだけです。メインのエンドポイントとは、そのセッションが実際に使っているもの（`/model` で切り替えたあとなら切り替え先）のことで、必ずそのエンドポイント自身のキーと組み合わせます。別のエンドポイントのキーと組み合わせることはありません。最後の代わりとして使われるのが `OPENAI_API_KEY` で、送られる先は OpenAI のホスト（`*.openai.com`、`*.openai.azure.com`）か、そのキーと組になっている `OPENAI_BASE_URL` と完全に一致するエンドポイントだけです。それ以外のエンドポイントには、それぞれ専用の `api_key` が必要です。

**画像認識に OpenAI の API キーを使う場合:**
```yaml
# In ~/.hermes/.env:
# OPENAI_BASE_URL=https://api.openai.com/v1
# OPENAI_API_KEY=sk-...

auxiliary:
  vision:
    provider: "main"
    model: "gpt-4o"       # or "gpt-4o-mini" for cheaper
```

**画像認識に OpenRouter を使う場合**（どのモデルにも振り分けられます）:
```yaml
auxiliary:
  vision:
    provider: "openrouter"
    model: "openai/gpt-4o"      # or "google/gemini-3.5-flash-lite", etc.
```

**Codex OAuth を使う場合**（ChatGPT Pro/Plus アカウント。API キーは不要）:
```yaml
auxiliary:
  vision:
    provider: "codex"     # uses your ChatGPT OAuth token
    model: "gpt-6-sol"    # no implicit default on the Codex route
```

**MiniMax OAuth を使う場合**（ブラウザーでログイン。API キーは不要）:
```yaml
model:
  default: MiniMax-M2.7
  provider: minimax-oauth
  base_url: https://api.minimax.io/anthropic
```
`hermes model` を実行して **MiniMax (OAuth)** を選ぶと、ログインしたうえでこの設定が自動で書き込まれます。中国リージョンの場合、base URL は `https://api.minimaxi.com/anthropic` になります。手順の全体は [MiniMax OAuth のガイド](/hermes/docs/guides/minimax-oauth/) を参照してください。

**ローカルモデルやセルフホストのモデルを使う場合:**
```yaml
auxiliary:
  vision:
    provider: "main"      # uses your active custom endpoint
    model: "my-local-model"
```

`provider: "main"` は、Hermes が普段のチャットで使っているプロバイダーをそのまま使います。名前付きのカスタムプロバイダー（例: `beans`）でも、`openrouter` のような組み込みのプロバイダーでも、旧来の `OPENAI_BASE_URL` のエンドポイントでも同じです。

:::tip
メインモデルのプロバイダーに Codex OAuth を使っている場合、画像認識は追加の設定なしで自動的に動きます。画像認識の自動検出で試す候補に、Codex が含まれているためです。
:::

:::warning
**画像認識にはマルチモーダルのモデルが必要です。** `provider: "main"` を設定する場合は、使っているエンドポイントがマルチモーダル（画像認識）に対応していることを確認してください。対応していないと、画像解析は失敗します。
:::

### 環境変数（旧方式） {#environment-variables-legacy}

補助モデルは環境変数でも設定できます。ただし、推奨は `config.yaml` です。管理しやすく、`base_url` や `api_key` を含むすべての設定項目に対応しています。

| 設定 | 環境変数 |
|---------|---------------------|
| 画像認識のプロバイダー | `AUXILIARY_VISION_PROVIDER` |
| 画像認識のモデル | `AUXILIARY_VISION_MODEL` |
| 画像認識のエンドポイント | `AUXILIARY_VISION_BASE_URL` |
| 画像認識の API キー | `AUXILIARY_VISION_API_KEY` |

圧縮とフォールバックのモデルの設定は、config.yaml でしかできません。（`AUXILIARY_WEB_EXTRACT_*` の変数は廃止されました。Web ページの抽出には、もう補助 LLM を使いません。）

:::tip
`hermes config` を実行すると、現在の補助モデルの設定を確認できます。上書きした設定は、既定値と異なる場合にだけ表示されます。
:::

## 推論の深さ {#reasoning-effort}

モデルが応答する前にどれだけ「思考」するかを調整します。

```yaml
agent:
  reasoning_effort: ""   # empty = medium. Options: none, minimal, low, medium, high, xhigh, max, ultra
```

未設定（既定）の場合、推論の深さは「medium」になります。ほとんどのタスクでうまく働く、バランスの取れたレベルです。値を設定すると、これを上書きします。推論を深くするほど複雑なタスクで良い結果が得られますが、そのぶんトークンの消費と待ち時間が増えます。

### 回答の長さ（`text_verbosity`） {#answer-length-text_verbosity}

Responses API のモデル（OpenAI の GPT-5 系以降。OpenAI への直接接続、ChatGPT Codex、Azure の各経路）では、推論の深さとは別に、最終的な自然言語の回答をどのくらいの長さにするかを決める設定項目も使えます。

```yaml
agent:
  text_verbosity: ""   # empty = not sent (provider default). Options: low, medium, high
```

Hermes はこの値を、Responses 系の経路でだけ、Responses のトップレベルの `text: {verbosity: ...}` フィールドとして送ります。`chat_completions`、Anthropic、xAI へのリクエストでは送らず、空の値や未知の値のときは何も送りません。`request_overrides` で設定した構造化出力（`text.format`）は、変更されずにそのまま渡されます。

### OpenAI Daybreak（`daybreak`） {#openai-daybreak-daybreak}

[Daybreak](https://help.openai.com/en/articles/20001258-openai-daybreak-trusted-access-for-cyber-overview) は、OpenAI のサイバーセキュリティ向けの信頼済みアクセス（Trusted Access for Cyber）プログラムです。承認されたアカウントは、対応するモデルで、許可を得たセキュリティ作業を拒否されることが少なくなります。ChatGPT/Codex のサブスクリプション（`openai-codex`）では、Hermes からこれを要求できます。

```yaml
agent:
  daybreak: false   # true = request Daybreak Blue on models your account is approved for
```

Desktop では、モデルのメニューでモデルのオプションを開きます。**Daybreak** のスイッチは **Fast** の隣に表示されますが、サインインしているアカウントの Codex カタログで Daybreak の対象になっているモデルにしか表示されません。Daybreak を利用できないアカウントには表示されません。このスイッチは Codex 自身の切り替えと同じくエージェント全体に効き、次のターンから適用されます。

リクエストのたびにカタログを確認し直すので、`access_programs.cyber: daybreak_blue` が送られるのは、スイッチがオンで、**かつ**そのリクエストのアカウントとモデルがカタログに載っている場合だけです。カタログに載っていないモデルに切り替えた場合、アクセス権のないアカウントにローテーションした場合、カタログを読み取れない場合は、通常のリクエストが送られます。API キーの経路や、オプトインの `codex_app_server` ランタイムでは送られません。また、これを使うのは自分自身のチャットのターン（Desktop、TUI、CLI）だけです。メッセージングプラットフォームでのチャット、ホスティングされたルーム、A2A のピア、サードパーティの `--source tool` 連携、エディター（ACP）のクライアント、cron ジョブ、サブエージェントでは、通常の安全対策が使われます。OpenAI は Daybreak をサードパーティや下流の利用者に使わせることを認めておらず、こうしたチャットの相手は別の人である可能性があるためです。この設定でアクセス権が得られるわけではありません。承認するのは OpenAI です。

:::note OpenRouter 経由で使う適応型の思考のモデル（Claude 4.6+、Fable/Mythos クラス）
これらのモデルは*適応型*の思考を使うため、通常の `reasoning.effort`
フィールドを受け付けません。OpenRouter も、これらのモデルに対してはこのフィールドを無視します。そこで
Hermes は、`reasoning_effort` の値を代わりに OpenRouter の `verbosity` パラメーター（Anthropic の
`output_config.effort` に対応します）へ自動的に振り分けます。そのため、選んだモデルが対応するレベルの範囲で、同じ推論の深さの設定項目がそのまま使えます。`none`（または未設定）の場合は、モデル自身の適応型の既定の動作に任せます。ネイティブの
Anthropic プロバイダーは最初から推論の深さを直接制御しているので、この影響を受けません。
:::

:::note OpenRouter のモデルと対応する推論の深さのレベル
OpenRouter 経由で振り分けられるほかのモデルについては、Hermes は最新のモデルカタログにある推論のメタデータ（`supported_parameters` とモデルごとの
`reasoning.supported_efforts`）を読みます。そのうえで、推論の制御をそもそも送るかどうかを決め、指定された推論の深さを、その経路が実際に対応しているもっとも近いレベルに合わせます（合わせる方向は常に下向きです。たとえば
`high` までしかない経路では `ultra` は `high` になり、知らないうちに引き上げられることはありません）。推論に対応した新しいベンダーも、Hermes
の更新を待たずに自動で使えます。カタログに接続できない場合やモデルが載っていない場合、Hermes は組み込みのモデルファミリーの一覧に切り替え、指定された推論の深さを変えずにそのまま渡します。
:::

:::note `ultra` は経路が受け付ける最上位のレベルに変換
`ultra` は Hermes の内部だけにある段階です。どのプロバイダーも実際のリクエストでこの値を受け付けないため、どの経路でも、その経路で最上位のレベルに変換されます（GPT-5.6 Codex と OpenAI 互換の経路では `max`、それより古い Codex のモデルでは `xhigh`）。推論の深さを選ぶメニューと `/reasoning` の状態表示には、これが
`ultra (sends max on this route)` と表示されるので、画面に見えているレベルと実際に送られるレベルが一致します。
:::

`/reasoning` コマンドを使えば、実行中に推論の深さを変更することもできます。

```
/reasoning                # Show current effort level and display state
/reasoning high           # Set reasoning effort to high (this session only)
/reasoning high --global  # Set effort and persist to config.yaml
/reasoning none           # Disable reasoning (this session only)
/reasoning show           # Show model thinking above each response
/reasoning hide           # Hide model thinking
```

推論の深さの変更は、既定ではそのセッションだけに適用されます。`--global` を付けると、新しいレベルが
`agent.reasoning_effort` の既定値として保存されます。

#### モデルごとの推論の深さの上書き {#per-model-reasoning-overrides}

モデルごとに異なる推論の深さを設定できます。複雑なタスク向けのモデルでは推論を深く、速いモデルでは中程度に、と使い分けたいときに便利です。

```yaml
agent:
  reasoning_effort: "medium"       # global default
  reasoning_overrides:
    "openrouter/anthropic/claude-opus-4.5": "xhigh"
    "openai/gpt-5": "low"
    "claude-sonnet-4.6": "high"    # bare model name also works
```

キーの照合は**表記の違いに寛容**です。妥当な書き方であれば一致します。
- `claude-opus-4.5`、`claude-opus-4-5`、`claude-opus.4.5`（ドットとハイフンは区別されません）
- `anthropic/claude-opus-4.5`、`openrouter/anthropic/claude-opus-4.5`（プロバイダーの接頭辞は省略可能）
- 名前付きのカスタムプロバイダーを先頭に付けたキー（`ollama-local/qwen3.6:27b-q4_k_m`）は、リクエストにモデル ID だけ（`qwen3.6:27b-q4_k_m`）が入っている場合にも適用されます。フォールバックのエントリーや `providers:` の経路が送るのは、このモデル ID だけの形です
- 完全に一致するキーは、表記違いで一致するキーより優先されます

#### カスタムの推論ティア名 {#custom-reasoning-tier-names}

OpenAI 互換のエンドポイントの中には、標準の段階の外にある思考のティアを用意しているものがあります（`low`…`max` の代わりに `fast`/`thinking` を受け付ける中継サーバーなど）。段階の外にある文字列をそのまま書くと `Unknown reasoning_effort '<value>', using default (medium)` というメッセージとともに拒否されるので、打ち間違いが実際のリクエストに載ることはありません。プロバイダー独自のティア名を指定するには、明示的な辞書（dict）形式を使います。`effort` の値が、トップレベルの `reasoning_effort` フィールドとしてそのまま送られます。

```yaml
agent:
  reasoning_effort:
    enabled: true
    effort: thinking            # sent as-is
  reasoning_overrides:
    "my-relay/lumo-max":        # dict form works per model too
      enabled: true
      effort: fast
```

辞書形式で `enabled: false` にすると、`reasoning_effort: none` と同じく思考がオフになります。

辞書形式は `config.yaml` を直接編集して設定します。`/reasoning` のメニュー、`hermes model`、ダッシュボードの補助モデルの選択画面には、標準の段階しか表示されないためです（ただし、一度設定すれば、TUI の状態表示とセットアップウィザードにはカスタムのティア名が表示されます）。

:::note
モデル ID にはドットが含まれます（`claude-opus-4.5`、`qwen3.6:27b`）が、`hermes config set` はドットを階層の区切りとして扱います。キーを文字どおりに書き込むには、`hermes config set 'agent.reasoning_overrides.ollama-local/qwen3\.6:27b-q4_k_m' low` のようにドットをバックスラッシュでエスケープするか、YAML を直接編集してください。詳しくは [キー名の中のドット](/hermes/docs/reference/cli-commands/#dots-inside-key-names) を参照してください。
:::

:::note OpenAI Responses（`openai-api`、`openai-codex`）
`reasoning_effort: none` は、それを受け付けるモデル（GPT-5.x）では `reasoning.effort: "none"` として明示的に送られます。フィールドを省くと、モデルの既定の推論の深さが有効なままになるからです（GPT-5.6 の既定は `medium`）。フィールドを省くのは、推論の深さが未設定の場合だけです。`api.openai.com` のチャット世代のモデル（`gpt-4o`、`gpt-4.1`、それらの `-mini` 版やファインチューニング版）は `reasoning` パラメーターを一切受け付けないため、Hermes はこれらのモデルには、設定された推論の深さにかかわらず推論のパラメーターを送りません。こうして `400 Unsupported parameter: 'reasoning.effort'` で失敗するのを避けます。モデルが `none` を拒否した場合、Hermes は警告を出し、そのセッションでは推論の無効化をやめて、モデルの既定値で再試行します。
:::

:::note ローカルの OpenAI 互換エンドポイント
カスタムの `base_url`（`http://localhost:11434/v1`、vLLM、SGLang、ルーターのエンドポイント）には、最終的に決まった推論の深さ（`agent.reasoning_effort`、または一致したモデルごとの上書き）が、標準のトップレベルの `reasoning_effort` リクエストフィールドとして送られます。値は、OpenAI 互換の送信形式が受け付ける範囲（`none`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max`）に合わせられます。未設定の場合も、ここでは `medium` として送られます。Nous Portal や OpenRouter の経路で適用されるのと同じ既定値です。フィールドを省くと選択をエンドポイントに任せることになり、ホスティングされた推論モデル自身の既定値は、そのモデルの最高レベルになっていることがあるからです（kimi-k3 の既定は `max` で、推論トークンも待ち時間も `medium` の約3倍になります）。カタログか `model_overrides` で `supports_reasoning: false` とされているモデル、`thinking` の機能なしで取得したローカルの Ollama モデル、そしてエンドポイントがこのフィールドに `400` を返したあとのそのセッションの残りでは、このフィールドは送られません。入れ子の `reasoning` オブジェクトは、受け付けることがわかっているエンドポイント（Nous Portal、OpenRouter の推論対応モデル、GitHub Models）にだけ使います。それ以外のサーバーは、未知のフィールドを HTTP 400 で拒否するためです。サーバーが思考の上限を別のフィールド（Ollama の `think`、vLLM の `chat_template_kwargs`、ルーター固有のキー）から読む場合は、カスタムプロバイダーの [`extra_body`](/hermes/docs/integrations/providers/#named-custom-providers) に設定してください。そこに振り分けられるすべてのリクエストにマージされます。
:::

**決定の優先順位:**

1. `/reasoning --session` によるセッション単位の上書き（ゲートウェイのみ）
2. `agent.reasoning_overrides` によるモデルごとの上書き（表記の違いに寛容）
3. 全体設定の `agent.reasoning_effort`
4. プロバイダーの既定値

この上書きは、次のすべての場面で自動的に適用されます。CLI の起動時、`hermes -p` の単発実行、メッセージングゲートウェイ、Desktop/TUI、ACP のセッション、cron ジョブ、`/model` によるセッション途中の切り替え（最初のメッセージより前に行った切り替えも含む）、セッションの再開（`--resume`、`/resume`）、`/new`、フォールバックモデルが有効になったときです。

## Fast モード {#fast-mode}

Fast モードは、割増料金と引き換えに、プロバイダーへより速い出力を求める機能です。対象は OpenAI の [Priority Processing](https://openai.com/api-priority-processing/)（`service_tier: priority`）と対応する OpenAI のモデルでの Ultrafast（`service_tier: ultrafast`）、Grok 4.6 での xAI の Priority Processing、Anthropic の [Fast Mode](https://platform.claude.com/docs/en/build-with-claude/fast-mode)（`speed: fast`、Opus 4.8 / Opus 5 / Opus 5.5 のみ）です。`openai` と `openai-api` のプロバイダーは、OpenAI 直営のエンドポイントを使います。**既定ではオフ**です。

```yaml
agent:
  service_tier: ""          # "" / normal | fast | priority | ultrafast | auto | cold
  fast_auto_seconds: 60     # window for auto / cold
```

| モード | fast のパラメーターを送るタイミング | 向いている使い方 |
|------|---------------------------|------------|
| `normal`（既定、`""`） | 送らない | 料金が最も安く、レイテンシは標準です |
| `fast` | すべてのリクエスト | 常に速さが欲しい、長い対話型のセッション |
| `auto` | **毎回の**ターンの最初の `fast_auto_seconds` 秒間のリクエスト | 最初の返信を素早く返したいとき。長いツールのループでは標準料金に切り替わります |
| `cold` | 同じ時間枠。ただし、セッションの**最初のターン**（それまでの履歴がない状態）だけ | 会話の最初の返信を速くし、その後は標準料金にしたいとき |

`/fast normal|fast|ultrafast|auto|cold` で、そのセッションのモードを切り替えます（`/fast ultra` は `ultrafast` の短縮形です）。ChatGPT/Codex のサブスクリプションでは、アカウントの Codex モデルカタログが現在のモデルに Ultrafast を載せているときだけ Ultrafast が選べます。そうでない場合、バックエンドはリクエストを受け付けたうえで通常の速度で処理します。`--global` を付けると `config.yaml` に保存され、次回以降も使われます。`/fast` だけを実行すると、現在のモードを表示します。

**料金の注意:** どちらのプロバイダーも、fast のリクエストには標準料金に倍率を掛けた額を請求します（Anthropic の場合、入力／出力それぞれ 100万トークン（MTok）あたり、Opus 5.5 で $8 / $40、Opus 5 と Opus 4.8 で $10 / $50）。この割増はプロンプトキャッシュの料金と重ねて適用されます。Hermes は Anthropic の応答ごとに、API が `usage.speed` で報告する速度をもとに料金を計算します。`auto`/`cold` を使うと、割増がかかるのは時間枠の中だけになります。fast のパラメーターは、それに対応した提供元直営のエンドポイント（`api.openai.com` / Codex のサブスクリプション、`api.anthropic.com`、`api.x.ai`）にだけ送られます。OpenRouter、Nous Portal、Azure、Bedrock、カスタムの `base_url` の経路には、どのモードでも送られません。

**プロンプトキャッシュ:** リクエストごとに変わるのはリクエスト単位のこのパラメーターだけで、システムプロンプト、ツール、メッセージはバイト単位で同一のままです。ただし Anthropic は速度ごとに別々のプロンプトキャッシュを持つので、Anthropic では `auto`/`cold` の時間枠の境目のたびに、会話の先頭部分が新しい速度で書き直されます。Anthropic で長いセッションを続けるなら、`fast` か `normal` にしておくと、温まったキャッシュを1つに保てます。

Fast モードで速くなるのは1秒あたりの出力トークン数なので、長い回答ほど効果が大きくなります。

Anthropic の組織にそのモデルの Fast モードの枠がない場合（API が fast のリクエストに、Fast モードの上限が 0 だと答えた場合）、Hermes はそのセッションの残りの間、そのモデルを標準の速度に切り替えてリクエストを再試行します。

### ゲートウェイやプロキシ経由での Fast のティア {#fast-tiers-behind-a-gateway-or-proxy}

提供元直営のエンドポイントにだけ送るというルールは、意図してそうしています。Fast のティアを指定するパラメーターは課金の指示なので、Hermes は料金表を把握しているエンドポイントにだけ送ります。独自の優先ティア（独自の `service_tier` の値や、名前の違うフィールド）を用意している OpenAI 互換のゲートウェイ、ルーター、プロキシを運用している場合は、`agent.service_tier` ではなく、そのプロバイダーの `extra_body` で指定してください。[名前付きのカスタムプロバイダー](/hermes/docs/integrations/providers/#named-custom-providers) の `extra_body` は、そのエンドポイントに振り分けられる**すべての** chat-completions リクエストにマージされます。ゲートウェイのターンをまたいでも、`/fast` で切り替えても残り、`/model` でそのプロバイダーから別へ移ると外れます。

```yaml
providers:
  my-gateway:
    api: https://gateway.example.com/v1
    key_env: MY_GATEWAY_KEY
    default_model: fast-lane-model
    extra_body:
      service_tier: priority     # whatever tier value your gateway documents
```

`agent.service_tier` との違い: そのプロバイダーではこのティアが常に有効になります（`auto`/`cold` の時間枠はありません）。`/fast` では切り替わりません。また、Hermes は値を検証しません。何を受け付け、何を課金するかはゲートウェイが決めます。

## ツール使用の強制 {#tool-use-enforcement}

モデルは、同じような形で途中で止まってしまいがちです。何かが壊れている理由を尋ねられると、原因を見つけたところで、直し方を説明するだけで終えたり、直してよいかを尋ねたりします。Hermes は、最後までやり遂げるようモデルを導く「Following through」というブロックを1つ、システムプロンプトに追加します。

```yaml
agent:
  tool_use_enforcement: "auto"   # "auto" | true | false | ["model-substring", ...]
```

| 値 | 動作 |
|-------|----------|
| `"auto"`（既定） | 名前が次のいずれかに一致するモデルで有効になります: `gpt`、`codex`、`claude`、`gemini`、`gemma`、`grok`、`glm`、`qwen`、`deepseek`、`muse`、`kimi`、`minimax`、`mimo`、`mistral`。 |
| `true` | モデルに関係なく常に有効です。 |
| `false` | モデルに関係なく常に無効です。 |
| `["gpt", "codex", "qwen", "llama"]` | モデル名に、列挙した部分文字列のいずれかが含まれる場合だけ有効です（大文字と小文字は区別しません）。 |

### 注入される内容 {#what-it-injects}

人が依頼しているセッションでは、このブロックはモデルに次のことを伝えます。壊れているものについての質問は、それを直してほしいという依頼であること。問題を調べることには、直すことも含まれること。サブエージェントやバックグラウンドのジョブが終わったら、その結果を受けて行動すること。日付や計算の答えはツールから得ること。レビュー、意見、計画、仕組みについての質問には、これまでどおり何も変更せずに答えます。また、元に戻せない破壊的な操作、費用のかかる操作、外部に公開される操作は、これまでどおりあなたの承認を待ちます。

人が依頼したのではない場合、ブロックは短くなります。タスクを終え、結果を確かめ、作業の範囲を広げないこと、という内容です。そのため、保存しておいた点検の作業が修理に変わってしまうことはありません。対象になるのは、cron ジョブ、Webhook、サブエージェント、Kanban のカード、`hermes -z`、そして Hermes 自身が起動した実行です。`"auto"` の場合、こうした実行では Claude にブロックは追加されません。`true` か、モデル名に一致するリストを指定すると有効になります。

Gemini と Gemma には、**Google 向けの運用指示**も追加されます。簡潔さ、絶対パスの使用、編集前に確認するパターンです。

ブロックはセッション開始時にモデル名をもとに一度だけ選ばれるので、システムプロンプトは会話が続くあいだバイト単位で変わらず、プロンプトキャッシュも効いたままです。

### `execution_guidance` {#execution_guidance}

`agent.execution_guidance` は以前、これとは別の2つ目のブロック「execution discipline」（実行規律）を制御していました。今は、上で説明した1つのブロックが、以前の2つのブロックに取って代わっています。既存の設定はそのまま使えます。`true` か、モデルに一致するリストを指定していれば、これまでどおり指示が有効になります。一方、`"auto"` と `false` には何の効果もありません。指示を無効にするには、`tool_use_enforcement: false` を使ってください。

## ツールループのガードレール {#tool-loop-guardrails}

Hermes は、エージェントが成果の出ないツール呼び出しのループにはまった状態を検知します。同じツール呼び出しが繰り返し失敗する、同じツールが何度も失敗する、冪等な呼び出しが進展のないまま同じ結果を返す、といった状態です。まず、モデルが自分で軌道修正できるよう、ツールの結果に**警告**を注入します。

引数まで**同一の**呼び出し（同じツール、同じ引数）を繰り返して `hard_stop_after` のしきい値を超えた場合は、どの画面（CLI、TUI、Desktop、ACP、ゲートウェイ、cron、サブエージェント）でも停止はせず、**軌道修正を促します**。その呼び出しは再実行されず、ツールの結果で、まったく同じ呼び出しを何回して同じ結果になったか、そしてやり方を変えるか回答する必要があることをモデルに伝えます。ターンは続くので、モデルは自力で立て直せます。促しを無視するモデルに対しては、反復回数の上限（`agent.max_turns`）が最後の歯止めになります。強制停止（`hard_stop_enabled`）が扱うのは、現在では `same_tool_failure` による停止（同じツールが*異なる*引数で失敗し続けるもの）だけです。対話型の CLI、TUI、Desktop、ACP のセッションは、人が介入できるのでこれを無効にしています。無人で動くゲートウェイや cron のセッションでは、既定で有効です。

プラットフォームに応じたこの既定の動作は、無人のデプロイでは無効にできます。逆に、すべてのプラットフォームで強制停止を明示的に有効にすることもできます。

```yaml
tool_loop_guardrails:
  warnings_enabled: true       # inject warnings into tool results (default: true)
  hard_stop_enabled: false     # halt the turn at hard_stop_after.same_tool_failure (default: false)
  non_interactive_hard_stop_enabled: true  # default same_tool_failure halt for gateway/cron
  warn_after:
    exact_failure: 2           # identical failing call repeated N times
    same_tool_failure: 3       # same tool failing N times (different args)
    idempotent_no_progress: 2  # same result, no progress, N times
  hard_stop_after:
    exact_failure: 5           # identical failing call: steer (not run again), every platform
    same_tool_failure: 8       # same tool failing with N distinct args: halt the turn when hard stops are on
    idempotent_no_progress: 5  # identical call, same result: steer, every platform
  loop_caps:
    max_web_searches: 50       # max web_search calls per turn (0 = unlimited)
    max_subagents: 50          # max subagents spawned per turn (0 = unlimited)
```

`hard_stop_enabled` は、すべてのプラットフォームで強制停止を明示的に有効にします。これが `false` のままでも、`non_interactive_hard_stop_enabled` によって、無人のゲートウェイや cron のようなプラットフォームでは強制停止が有効になります。一方、CLI、TUI、Desktop、ACP、サブエージェント、`api_server` での実行（親やクライアントが生きていて見守られているタスクループ）では、警告だけの動作が保たれます。無人のデプロイでこれを無効にするには、`non_interactive_hard_stop_enabled: false` を設定してください。関連ページ: [Docker / 無人のデプロイ](/hermes/docs/user-guide/docker/)。

軌道修正の促しと強制停止は**リプレイ**、つまり同じ呼び出しが何も変わらず、あいだに何も起きないまま繰り返されるケースを捕まえるためのものです。正当な試行の繰り返しは対象にしません。

- **編集してから再実行するのは、ループではありません。** 変更を伴う呼び出し（`write_file`、`patch`、成功した `terminal`/`execute_code`、ブラウザーの操作、ジョブ／メッセージ／cron の変更）が成功すると、まだ数えられている失敗中の呼び出しすべてに「進展あり」の印が付きます。その次の同一の再試行（修正後に失敗していたテストを再実行する、クリック後にスナップショットを取り直す）は、ブロックに向けて積み上がるのではなく、新しい連続として数え直されます。
- **中身の違う失敗コマンドは診断であって、ループではありません。** 0以外の終了コードが普通の出力であるツール（`terminal`、`execute_code`、プロセスのポーリング用ツール、`browser_exec`、`web_extract`）では、`same_tool_failure` のしきい値は警告を出すだけで、停止はさせません。これらを止められるのは、あいだに変更がないまま引数まで完全に同じ呼び出しを繰り返した場合か、同一の結果が続いた場合だけです。
- **成功した操作の繰り返しは、警告したうえで上限を設けます。** 状態を変える呼び出しは、同じツールと引数で繰り返しても、効果が重複するだけで成功し続けます。しかも結果は毎回違うことがある（新しいコメントやリソースの ID など）ので、同一の結果を調べるチェックでは見つけられません。このチェックは、識別用のフィールド（`*_id`、`url`、`*_at` など）を除いて結果を比べます。そのため、それ以外の部分で結果が変わる呼び出し（進捗が動いている状態のポーリングなど）は観察とみなし、数えません。同一の成功した呼び出しが3回連続すると、その操作はもう済んでいるとモデルに伝える通知を付け足します（同一呼び出しの通知と同じく、`agent.stall_guards` で切り替わります）。こうした成功が `hard_stop_after.idempotent_no_progress` 回（既定は5回）続いたあとの呼び出しは実行されません（`repeated_successful_call_steer`）。その結果で、操作はもう済んでいるので次の手順に進むか回答するようモデルに伝え、ターンは続きます。観察にあたるものは対象外です。読み取り専用のツール（代わりに `idempotent_no_progress` が適用されます）と副作用のないライブの読み取り（`read_terminal`、`read_window_below`、`vision_analyze`、`kanban_show`、`kanban_list`）、失敗してもよい実行・移動のツール（`terminal`、`execute_code`、`process_manage`、`process`、`browser_navigate`、`web_extract`）、ポーリング用ツール（`*_get_result`、`*_poll`）、ブラウザーやデスクトップの操作ツール（`browser_*`、`computer_use`。ページが動いている間は、同じスクロールやページのスクリプトを繰り返すため）、そして `action` が読み取りだけの呼び出し（`list`、`status`、`get`、`show`、`poll`、`wait` など）です。失敗、別の呼び出し、新しいターンがあると、数え直しになります。
- **遅延読み込みのツールの検索は、読み取り専用として数えます。** `tool_search` と `tool_describe` には `idempotent_no_progress` が適用されます。そのため、答えが変わらないのに同じブリッジの検索を出し直すと、2回目の繰り返しから警告され、しきい値を超えると軌道修正を促されます（再実行されません）。繰り返しのあいだに別の検索をはさんでも同じです。
- **軌道修正を促しても、ターンは止まりません。** さらに同一の呼び出しを試みるたびに、回数を増やしながら再び拒否するので、モデルは促しを何回無視したかが分かります。
- **同一の失敗が停止につながることはありません。** `same_tool_failure` が数えるのは、1つのツールで失敗した*異なる*引数の組み合わせです。そのため、1つの失敗する呼び出しの繰り返し（レート制限による再試行も含みます。`429` や流量制限による結果は警告を省きますが、ほかの同一の失敗と同じく `hard_stop_after.exact_failure` を超えると軌道修正を促されます）や、促しに従って新しい引数で試すモデルが、ターンを終わらせることはありません。
- **停止で終わるのはターンであって、セッションではありません。** `same_tool_failure` による停止（と、下記のターンごとのループの上限）では、どのガードレールがなぜ作動したかを返信します。「continue」と返信すると、ターンごとのカウンターを新しくして再開します。

### ターンごとの暴走ループの上限 {#per-turn-runaway-loop-caps}

上記の失敗にもとづくしきい値とは別に、`loop_caps` は、1回のエージェントループ（ターン）で実行できる `web_search` の呼び出し回数と、サブエージェントの起動数に絶対的な上限を設けます。カウンターは毎ターンの開始時にリセットされるので、複数ターンにわたる正当なセッションが足止めされることはありません。一方、1つのターンが際限のない検索や委任のループに陥った場合は止められます。これらは常に有効で、`hard_stop_enabled` に関係なく作動します。1つのターンで何十回も Web 検索をしたり、何十ものサブエージェントを起動したりするのは、それだけで明らかに異常なので、既定値は低めにしてあります。上限に達すると、原因となったツール呼び出しは理由を説明するメッセージ付きでブロックされ、ターンは反復回数の上限の残りを使い切ることなく、きれいに停止します。どちらかの値を `0` にすると、その上限を完全に無効にできます。

1回の `delegate_task` のバッチでは、各タスクがそれぞれ `max_subagents` に数えられます（3件のバッチなら3つ分を消費します）。そのため、この上限は `delegate_task` の呼び出し回数ではなく、実際に起動したサブエージェントの数を追跡します。

これは Claude Code のセッションごとの WebSearch とサブエージェントの上限（v2.1.212）にならったものです。こちらも既定値は200で、`/clear` でリセットされます。

### 実行時の停滞防止ガード {#runtime-anti-stall-guards}

上記の失敗にもとづくガードレールを補うものとして、`agent.stall_guards`（既定は `true`）は、無駄なターンを防ぐ控えめな実行時のガードを2つ有効にします。1つ目は**同一呼び出しのループブレーカー**です。同じツールが同じ引数で3回以上連続して呼び出され、*かつ*同じ結果を返した場合、その呼び出しを繰り返さないようモデルに伝える1行の短い通知を、そのツールの結果に追加します。呼び出しをブロックすることはなく、正当に繰り返してよいポーリング用ツール（`process_manage`、`*_get_result`、`*_poll`）は対象外です。同一の呼び出しの連続が `hard_stop_after.idempotent_no_progress` 回に達すると、`idempotent_no_progress` のガードレールが追跡する読み取り専用のツールに限らず**あらゆる**ツールについて、通知は軌道修正の促し（`identical_call_streak_steer`。一連の呼び出しのまとまりが繰り返される場合は `identical_cycle_steer`）に変わります。まったく同じ呼び出しを N 回して同じ結果になったので、やり方を変えるか回答する必要があるとモデルに伝え、どの画面でもターンは続きます。2つ目は**続行の意図からの回復**です。モデルがツールを呼び出さずにターンを終えたのに、短い返信が操作を予告したまま途切れている場合（「では、ファイルを更新します…」）、Hermes は intent-ack の回復と同じ回数制限付きの続行の仕組み（1ターンにつき再プロンプトは最大2回）で、モデルに実行を促し直します。あなたの返事を待つ返信（質問をしている場合や、承認や開始の合図があれば続けると伝えている場合）は最終的な返信として扱い、促し直すことはありません。どちらもキャッシュを崩しません（通知は結果を組み立てる時点で追加され、後からさかのぼって追加されることはありません）。両方まとめて無効にするには次のようにします。

```yaml
agent:
  stall_guards: false
```

同じゲートは**結果参照のスタブ化**も有効にします。同一のツール呼び出しを再度発行して、バイト単位で同一の新しい結果が返った場合、重複した内容は出力全体を繰り返す代わりに、前の結果を指す短い参照スタブ（ツール名、`tool_call_id`、引数の要約、そして最初の結果がディスクに保存されていればその退避先のパス）としてコンテキストに入ります。ツール自体は毎回実行されるので、ポーリングとしての意味は保たれます。結果が変わっていれば、必ず全体がそのまま渡ります。512文字未満の結果、エラーの結果、マルチモーダルの結果はスタブ化されません。一方、ポーリング用ツールの結果はスタブ化*されます*（変化のないポーリング結果こそ、重複した内容が何の情報も持たないケースだからです）。

### ターンの生存監視 {#turn-liveness-watchdog}

`agent.turn_liveness` は、会話のターンが**目に見える進展のない**状態をどれだけ続けてよいかに上限を設け、それを超えると Hermes が強制的に回復させます。この監視役は活動の時計（API の待機、ストリームのトークン、ツールのハートビートを記録するのと同じ信号で、リース（占有権）の更新は数えません）を基準にします。そのため、処理の途中で音もなく固まったターン（issue #95548 で観測されたもの: ツールの実行も API 呼び出しもエラーもないのに、セッションがいつまでも「busy」のまま）は、はっきりと表に出され、中断されて、再試行できる中断済みのターンとして巻き戻されます。中断しても固まった状態が解けない場合は、そのターンの永続的なリースの更新が止まります。これにより、プロセスが kill されるまで止まったままになるのではなく、停滞したターンの後片付けがそのセッションを回収できるようになります。

```yaml
agent:
  turn_liveness:
    timeout_s: 600.0   # idle bound; <= 0 disables the watchdog
    poll_s: 15.0        # sampling interval (seconds)
```

正当に時間のかかる作業が不利に扱われることはありません。ストリーミングの応答、ツールのハートビート（ツールの実行中は30秒ごと）、承認待ちは、いずれも時計を更新し続けるので、上限の時間いっぱい進展が*まったく*ないターンだけが監視役を作動させます。無効な値（打ち間違い、`NaN`、`Inf`、正でない `poll_s`）は警告をログに出して既定値に切り替わります。起動を失敗させたり、監視役を黙って無効にしたりすることはありません。作動した中断は、回復を始める時点で停滞を報告し、中断が実際に確定してから初めて、中断された／リースが止まったという最終的な結果を公表します。

ターンが停滞する前に、待ち行列のメッセージをそのターンへ差し込んで方向を変えていた場合、中断の通知は、一律に「メッセージを送り直してください」と伝えるのではなく、待ち行列の ID ごとに状態を報告します。**モデルが読んだ**（送信後にモデルの応答が返ってきた。送り直さないでください）、**送信したが応答がない**（応答は返っていないが、訂正はすでにチャットの履歴に入っている可能性がある。送り直さないでください。続ける前に、何が変わったかを確認してください）、**確認できなかった**（届いた証拠がない。送り直す前に確認してください）、**まだ読まれていない**（待ち行列の元の位置に戻り、単独で1回実行されます）のいずれかです。「読んだ」は応答が返ってきたことだけを意味し、モデルがその内容に従ったという意味ではありません。届いた訂正が再び実行されることはなく、送り直しを勧めるのは、ターンに訂正が含まれていなかったときだけです。確認そのものに失敗した場合は、通知にその旨が示され、送り直しは勧めません。

差し込んだ待ち行列のメッセージの受領確認を受け取り損ねたクライアントは、再接続したあとに照合できます。その受け付けに対する `prompt.receipt` は `outcome: "interrupted"` を返し、場合によって `consumed`、`needs_confirmation`、`unknown` のいずれかの `steer_evidence` が付きます。この情報は、受け付けの ID ごとに永続的に保存されます。同じものに対して `prompt.steer_queued` を再試行しても、これまでどおり `admission_started` で拒否されます。現在は `field: "admission_id"` と、同じ証拠を示す `detail`（`steer_evidence=<state>: ...`）も付きます。そのため、2回実行されることはありません。

## TTS の設定 {#tts-configuration}

```yaml
tts:
  provider: "edge"              # "edge" | "elevenlabs" | "openai" | "minimax" | "mistral" | "gemini" | "xai" | "neutts" | "kittentts" | "piper" | "deepinfra"
  speed: 1.0                    # Global speed multiplier (fallback for all providers)
  keep_warm_seconds: 60         # Keep a local engine loaded this long after the last speech toggle turns off (0 = unload at once)
  edge:
    voice: "en-US-AriaNeural"   # 322 voices, 74 languages
    speed: 1.0                  # Speed multiplier (converted to rate percentage, e.g. 1.5 → +50%)
  elevenlabs:
    voice_id: "pNInz6obpgDQGcFmaJgB"
    model_id: "eleven_multilingual_v2"
  openai:
    model: "gpt-4o-mini-tts"
    voice: ""                   # unset: marin on gpt-*-tts (OpenAI/Nous), alloy on tts-1 / custom servers
    speed: 1.0                  # Speed multiplier (clamped to 0.25–4.0 by the API)
    base_url: "https://api.openai.com/v1"  # Override for OpenAI-compatible TTS endpoints
    pcm_sample_rate: 24000      # Streaming PCM rate; overridden by the endpoint's X-Audio-Sample-Rate header
  minimax:
    speed: 1.0                  # Speech speed multiplier
    # base_url: ""              # Optional: override for OpenAI-compatible TTS endpoints
  mistral:
    model: "voxtral-mini-tts-2603"
    voice_id: "c69964a6-ab8b-4f8a-9465-ec0925096ec8"  # Paul - Neutral (default)
  gemini:
    model: "gemini-3.8-flash-tts"   # or gemini-3.8-flash-lite-tts
    voice: "Kore"               # 30 prebuilt voices: Zephyr, Puck, Kore, Enceladus, etc.
    audio_tags: false           # Hidden Gemini 3.1 TTS audio-tag insertion
    persona_prompt_file: ""      # Optional Markdown/text file with Gemini voice direction
    style: ""                    # Gemini 3.8: optional speech_metadata.style; overrides persona file
  xai:
    voice_id: "eve"             # xAI TTS voice
    language: "en"              # ISO 639-1
    sample_rate: 24000
    bit_rate: 128000            # MP3 bitrate
    # base_url: "https://api.x.ai/v1"
  neutts:
    ref_audio: ''
    ref_text: ''
    model: neuphonic/neutts-air-q4-gguf
    device: cpu
```

これは `text_to_speech` ツールと、音声モード（CLI またはメッセージングゲートウェイでの `/voice tts`）での音声による返信の両方を制御します。

**速度のフォールバックの順序:** プロバイダーごとの速度（例: `tts.edge.speed`）→ 全体の `tts.speed` → 既定値の `1.0`。すべてのプロバイダーで同じ速度にするには全体の `tts.speed` を設定し、細かく調整したいときはプロバイダーごとに上書きしてください。

## 表示設定 {#display-settings}

```yaml
display:
  tool_progress: all      # off | new | all | verbose
  tool_progress_command: false  # Enable /verbose slash command in messaging gateway
  focus_view: false       # CLI focus view (/verbose focus) — reduced output, display-only
  platforms: {}           # Per-platform display overrides (see below)
  interim_assistant_messages: true  # Gateway: send natural mid-turn assistant updates as separate messages
  suppress_warning_notifications: false  # Opt-in: hide automatic warning/diagnostic notices, incl. the silence-marker notice (see messaging guide)
  show_commentary: true   # Codex models: deliver commentary-channel progress narration as visible mid-turn updates
  skin: default           # Built-in or custom CLI skin (see user-guide/features/skins)
  personality: ""         # Legacy cosmetic field still surfaced in some summaries
  compact: false          # Compact output mode (less whitespace)
  cli_multiline_shortcuts: true  # CLI: Ctrl+J, \ + Enter, and supported Shift+Enter insert newlines (false = legacy c-j submit fallback)
  resume_display: full    # full (show previous messages on resume) | minimal (one-liner only)
  bell_on_complete: false # Play terminal bell when agent finishes (great for long tasks)
  prompt_suggestions: true  # Desktop, TUI, CLI: after a turn, ghost text in the empty composer guesses your next message; Tab fills it in (never sent for you). One extra request per turn on the session's own model, mostly read from its prompt cache; skipped on providers that report no caching and on a local server
  bell_on_prompt: false   # Play terminal bell when a blocking prompt opens (clarify, approval, sudo password, secret capture) — works over SSH
  # Both bell flags also emit an OSC 9 desktop notification (Ghostty, iTerm2, Kitty, WezTerm raise an OS
  # notification; other terminals ignore it) and, inside Warp (TERM_PROGRAM=WarpTerminal with the CLI-agent
  # protocol advertised), a warp://cli-agent OSC 777 event (`stop` on completion, `permission_request` on
  # blocking prompts) so Warp's tab status and notification mailbox track Hermes. No extra keys needed.
  # Inside tmux the notification is sent through tmux's passthrough, which you allow in ~/.tmux.conf:
  # `set -g allow-passthrough on` (tmux 3.3+) covers only the window you are looking at, `all` (tmux 3.4+)
  # also covers background windows but lets every pane send raw codes to your terminal. The bell always works.
  program_status: true    # CLI + TUI: OSC 7501 Program Status reports (idle, working, blocked on approval/question/credential,
                          # done, error) so terminals that track them show each Hermes tab's state; others ignore it
  program_resume: true    # CLI + TUI: OSC 7577 Program Resume reports (authenticated with OSC7577_TOKEN) so supporting
                          # terminals can restore the active Hermes session across restarts; cleared on explicit exit
  show_reasoning: true    # Show model reasoning/thinking above each response (default: true; toggle with /reasoning show|hide). On a gateway reply that was streamed, it follows the answer as its own message
  streaming: false        # Stream tokens to terminal as they arrive (real-time output)
  vim_mode: false         # CLI only: vi/vim keybindings in the input composer (Esc → NORMAL, i → INSERT). The live NORMAL/INSERT/REPLACE mode shows at the right of the status bar. Config-only, read at startup.
  timestamps: false       # When true, prefixes user and assistant labels with timestamps in the CLI / TUI transcript
  timestamp_format: "%H:%M"  # strftime format for those timestamps (e.g. "%b-%d %H:%M" for month-day)
  tool_preview_length: 0  # Max chars for tool call previews (0 = no limit, show full paths/commands)
  turn_summary: true      # CLI only: print a one-line post-turn accounting footer after each interactive turn
  spinner_token_flow: true # CLI only: append live cumulative turn tokens to the spinner timer
  runtime_footer:         # Gateway: append a runtime-context footer to final replies
    enabled: false
    fields: ["model", "context_pct", "cwd"]
  status_bar:             # CLI/TUI: choose which status-bar fields are visible
    fields: []            # empty = show the default set; see below
  credits_notices: true   # Nous credits status-bar notices (usage bands, grant-spent, depleted). false = silence them; /usage still works
  cli_rebuild_scrollback_on_redraw: false  # Classic CLI: also wipe terminal scrollback (CSI 3J) on /redraw / Ctrl+L / width-change resize recovery. Enable when a terminal/tmux stack stamps stale prompt chrome into scrollback on maximize/restore.
  language: en            # UI language for static messages (approval prompts, some gateway replies). en | zh | zh-hant | ja | de | es | fr | tr | uk | af | ko | it | ga | pt | ru | hu
```

### ターンごとの要約とスピナーのトークン表示 {#per-turn-summary-and-spinner-token-flow}

`display.turn_summary`（既定は `true`）は、**対話型の CLI** の各ターンのあとに、そのターンで実際に何をしたかをまとめた集計を、薄い色の1行で表示します。

```
⋯ 12.4s · edited 2 files +18 -3 · read 4 files · ran 3 commands
```

この集計は、CLI がすでに受け取っているツールの進捗情報から数えるので、追加のコストはかかりません。詳細:

- 経過時間は、そのターンに実際にかかった時間です（1分を超えると `2m05s` の形になります）。
- ツール呼び出しは動詞（`edited`、`read`、`ran`、`searched` など）ごとにまとめられ、複数形も正しく付きます。専用の動詞が用意されていないプラグインや MCP のツールは、`called N tools` にまとめられます。
- 行の増減を示す `+X -Y` は、ツールの結果がすでに差分を報告している場合（現在は `patch`）だけ表示されます。Hermes はこれを計算するために git を呼び出すことはないので、`write_file` による編集は増減なしで数えられます。
- **失敗したツール呼び出しは数えません。** 拒否された書き込みが、成功した編集として表示されることはありません。
- 長いターンでは、動詞の区切りを4つまでに抑え、残りを `+N more` とまとめるので、行が折り返されることはありません。
- ツール呼び出しがなく、すぐに終わったターンでは、何も表示しません。

`display.spinner_token_flow`（既定は `true`）は、実行中のターンで累計した出力トークン数を、CLI のスピナーの経過時間表示に追加します。

```
  ⚡ Reading cli.py  (  2.3s · ↓ 1.2k tok)
```

この数はターンごとです（ターン開始時点のセッション合計を基準値にして、そこからの増分を数えます）。ターン内の各 API 呼び出しが使用量を報告するたびに更新されます。最初の使用量の報告が届くまでは何も表示されないので、誤解を招く `↓ 0 tok` が表示されることはありません。

どちらのキーも表示のためだけのもので、CLI 専用です。静音モード、`display.tool_progress` が `off` のとき、単発クエリや `-Q` のバッチ実行、ゲートウェイやメッセージングの画面では表示されません（これらの画面では代わりに `display.runtime_footer` を使います）。どちらかのキーを `false` にするとオフになります。

### 静的なメッセージの UI 言語 {#ui-language-for-static-messages}

`display.language` は、ユーザーに表示される決まった文言のうち、ごく一部を翻訳する設定です。対象は CLI の承認の確認と、ゲートウェイのスラッシュコマンドへの返信のいくつか（例: 再起動前の処理待ち（drain）の通知、「approval expired」、「goal cleared」）です。エージェントの応答、ログの行、ツールの出力、エラーのトレースバック、スラッシュコマンドの説明は翻訳**しません**。これらは英語のままです。エージェント自身に別の言語で返答させたいときは、プロンプトかシステムメッセージでそう伝えてください。

同梱されている値: `en`（既定）、`zh`（簡体字中国語）、`zh-hant`（繁体字中国語）、`ja`（日本語）、`de`（ドイツ語）、`es`（スペイン語）、`fr`（フランス語）、`tr`（トルコ語）、`uk`（ウクライナ語）、`af`（アフリカーンス語）、`ko`（韓国語）、`it`（イタリア語）、`ga`（アイルランド語）、`pt`（ポルトガル語）、`ru`（ロシア語）、`hu`（ハンガリー語）、`ar`（アラビア語）。

この一覧は**追加できます**。[言語パック](/hermes/docs/user-guide/features/language-packs/)のプラグイン（`provides_locales`）や、部分的な `<HERMES_HOME>/locales/<lang>.yaml` のオーバーレイを使うと、言語を追加したり文言を上書きしたりできます。`hermes config set display.language <id>` は、同梱のカタログ、自分のオーバーレイ、インストールしたパックのいずれかが提供している id なら受け付けます。認識できない id は拒否され、使える言語の一覧が表示されます。実行時に解決できない値になっていた場合は英語に切り替わります。

`HERMES_LANGUAGE` 環境変数を使えば、セッションごとに設定することもできます。この環境変数は設定ファイルの値を上書きします。

```yaml
display:
  language: zh   # CLI approval prompts appear in Chinese
```

| モード | 表示される内容 |
|------|-------------|
| `off` | 表示なし。最終的な応答だけ |
| `new` | ツールが変わったときだけツールの表示を出す |
| `all` | すべてのツール呼び出しを短いプレビュー付きで表示（既定） |
| `verbose` | 引数と結果の全文、デバッグログ |

CLI では、`/verbose` でこれらのモードを順に切り替えられます。メッセージングプラットフォーム（Telegram、Discord、Slack など）で `/verbose` を使うには、上の `display` セクションで `tool_progress_command: true` を設定してください。設定すると、このコマンドでモードが切り替わり、設定ファイルにも保存されます。

ツールの進行状況を表示するには、進行状況の更新を安全に表示できるゲートウェイのアダプターが必要です。Signal など、メッセージの編集に対応していないプラットフォームでは、`/verbose` で `off` 以外のモードを保存しても、ツールの進行状況の吹き出しは表示されません。

`off` で隠れるのは、ツール呼び出しの*装飾*だけです。Desktop アプリと TUI で独自の表示を持つアプリケーションの状態、つまりタスクリスト（`todo_list`）、サブエージェントの進行状況、確認の質問（clarify）、MCP の同意カードは、この設定に関係なく表示され続けます。

### フォーカスビュー（`/verbose focus`、CLI + TUI） {#focus-view-verbose-focus-cli--tui}

`display.focus_view: true` で**フォーカスビュー**が有効になります。途中経過の実況ではなく答えだけが欲しいときのための、出力を絞った表示モードです。抑制のための別の経路を設けるのではなく、同じ `tool_progress` の仕組みの上にかぶせた薄い層として動きます。

- 有効にすると `tool_progress` が `off` に固定され、それまでのモードは `display.focus_saved_tool_progress` に保存されます。
- `/verbose focus off` でそのモードがそのまま復元されるので、`/verbose verbose` の設定もオンとオフを往復したあとに残ります。
- 完了した各ターンの最後には、薄い色で復元の案内の行（`⋯ 7 tool lines hidden · /verbose focus off to show`）が出ます。この行数は*フォーカス前*のモードを基準に数えるので、もともとオフにしていた行まで隠したことにはなりません。
- ステータスバー（prompt_toolkit の CLI と Ink の TUI の両方）には `◉ focus` のバッジが常に表示されるので、出力を絞ったモードになっていることが見えなくなることはありません。
- フォーカスがオンのときに `/verbose` でモードを切り替えると、モードの管理が `/verbose` に戻り、バッジは消えます。

フォーカスビューは**表示だけ**に作用します。会話の履歴、システムプロンプト、ツールのスキーマ、リクエストのペイロードは一切編集しません。隠れた詳細は画面に出ないだけで捨てられることはなく、プロンプトキャッシュにもまったく影響しません。

### ステータスバーのフィールド選択（CLI/TUI） {#status-bar-field-selection-clitui}

CLI/TUI の下部にある対話型のステータスバーには、モデル、コンテキストの使用量、圧縮の回数、バックグラウンドの処理のカウンター、タイマー、モードのバッジが表示されます。`display.status_bar.fields` で、このうちどれを表示するかを選べます。最小限のバー（モデルと経過時間だけ）にしたいときや、明示的に有効にしたときだけ出るセッションのトークン合計を表示したいときに便利です。

```yaml
display:
  status_bar:
    fields: ["model", "duration", "total_tokens"]   # visibility only; built-in order is preserved
```

対応しているフィールド: `model`、`context_detail`（使用済み／合計のトークン数）、`context_pct`（パーセントとメーター）、`cache_hit`（プロンプトキャッシュのヒット率。モデルの切り替えと圧縮でリセットされます）、`cache_state`（プロバイダーのプロンプトキャッシュがまだ有効な間は `● live`、期限が切れたときや、圧縮やモデルの切り替えのあとで次のメッセージがプロンプトを書き直す必要があるときは `○ cold`。バックグラウンドのキープアライブに合わせて変わり、キャッシュの保持期間が分からないときは表示されません）、`latency`（直近10回の呼び出しの API レイテンシの移動平均）、`tps`（直近10回の呼び出しの出力トークン数／秒の移動平均）、`compressions`、`bg_tasks`、`bg_processes`、`bg_subagents`、`goal`、`git_branch`（⎇ 作業ディレクトリの現在の git ブランチ。明示的に有効にしたときだけ表示され、既定では表示されません。detached HEAD の状態では短縮したコミットを表示します）、`duration`、`prompt_elapsed`、`idle_since`、`focus`、`yolo`、`stash`、`battery`、`title`（右寄せのセッションバッジ）、`total_tokens`（セッションの合計 Σ。明示的に有効にしたときだけ表示され、既定では表示されません）。

補足:

- 空のリスト（既定）のときは、標準の組み合わせが表示されます。`total_tokens` と `git_branch` 以外のすべてです。
- この設定で決まるのは**表示するかどうかで、順序ではありません**。フィールドは組み込みの位置に表示されます。
- 幅の狭いターミナルでは、設定に関係なく、幅の広いモード専用のフィールド（`context_detail`、`cache_hit`、`latency`、`tps`、`prompt_elapsed`、`idle_since`）は表示されません（`cache_hit` は52列以上の中間のティアでも表示されます）。
- `latency`/`tps` は、API 呼び出しが記録されるまで表示されません（たとえば Codex の app-server バックエンドはレイテンシを報告しません）。
- ここでの `battery` と `title` の表示は、それぞれ専用の切り替え（`/statusbar battery`、`/title`）と組み合わせて決まります。セグメントが表示されるのは両方がオンのときだけです。
- 同じキーは **Ink TUI**（`hermes tui`）のステータス行の絞り込みにも使われます。そこでは `cache_hit`、`latency`、`tps` が、幅の上限に収まる末尾のセグメント（◎ / ◷ / ↑）として表示されます。表示されるのは、ターミナルの幅がそれぞれ96/104/110列以上のときで、`cache_state` は76列以上のときです。Desktop のステータスバーには同じ live/cold の状態が **Cache live** / **Cache cold** として表示され、`/usage` ではどの画面でも `Prompt cache:` の行として表示されます。
- 表示だけに作用します。プロンプトキャッシュやリクエストのペイロードには影響しません。変更は次にセッションを開始したときに反映されます。

### 実行時メタデータのフッター（ゲートウェイのみ） {#runtime-metadata-footer-gateway-only}

`display.runtime_footer.enabled: true` にすると、Hermes はゲートウェイの各ターンの**最後の**メッセージに、実行時の状況を示す小さなフッターを付けます。現在のフッターに表示できるのは、モデル、コンテキストウィンドウの使用率、現在の作業ディレクトリです。既定ではオフです。すべての返信にこの出所の情報を含めたいチームは、ゲートウェイごとに明示的に有効にしてください。

```yaml
display:
  runtime_footer:
    enabled: true
    fields: ["model", "context_pct", "cwd"]   # order shown; drop any to hide
```

対応しているフィールド:

| フィールド | 表示内容 | 例 |
| --- | --- | --- |
| `model` | ベンダーのプレフィックスを除いたモデル ID だけ | `gpt-5.4` |
| `context_pct` | 直前の呼び出しでのコンテキストの使用率（パーセント） | `5%` |
| `latency` | そのターンにかかった経過時間 | `22s`、`1m05s` |
| `served_model` | 実際に応答したモデルが、設定したモデルと異なるときの、そのモデル。振り分け用のプロキシが `x-litellm-model-id`（または `x-litellm-model-api-base`）レスポンスヘッダーで報告したデプロイ先か、Hermes がそのターンで切り替えたフォールバックモデルです | `hermes-router → gpt-4o-2024-11-20` |
| `cwd` | ホームディレクトリからの相対パスで表した作業ディレクトリ | `~` |

既定のフィールドの組み合わせは `["model", "context_pct", "cwd"]` です。`latency` と `served_model` は明示的に有効にしたときだけ表示されます。使うときは `fields` に追加してください。`served_model` は、実際に応答したモデルが設定したモデルと同じとき（またはプロキシがそのヘッダーを送らないとき）は何も表示しません。そのため、振り分け用のプロキシの背後にあるときや、フォールバックが働いているときには、このフィールドで切り替わりがわかります。データを取得できないフィールドは、空欄を表示せずに黙って省かれます。

`/footer` スラッシュコマンドを使うと、どのセッションでも実行中にこの表示を切り替えられます。

Telegram/Discord/Slack の返信に付くフッターの例:

```
— claude-opus-4.7 · 12 tool calls · 2m 14s · $0.042
```

フッターが付くのはターンの**最後の**メッセージだけです。途中の更新にはフッターが付きません。Desktop アプリと Webapp では、フッターは返信の本文には含まれず、返信の下に表示されます。チャットを開き直しても表示されたままです。その最後のメッセージがフッターだけになってしまう場合（本文がすでに画面に出ているストリーミングの返信や、`MEDIA:` の写真だけの返信）は、写真にキャプションを付けられるプラットフォーム（Telegram）であれば、フッターを最後の写真のキャプションに入れます。ただし、キャプションの文字数の上限（Telegram では1,024文字）に収まる場合に限ります。それ以外の場合は、これまでどおり、フッターを短いメッセージとして単独で送ります。

### プラットフォームごとの進行状況表示の上書き {#per-platform-progress-overrides}

どこまで詳しく表示したいかは、プラットフォームによって異なります。`display.platforms` を使うと、プラットフォームごとにモードを設定できます。

```yaml
display:
  tool_progress: all          # global default
  platforms:
    signal:
      tool_progress: 'off'    # Signal cannot currently display tool-progress bubbles
    telegram:
      tool_progress: verbose  # detailed progress on Telegram
    slack:
      tool_progress: 'off'    # quiet in shared Slack workspace
```

CLI からは、正式なパスを使ってください（`hermes config set display.platforms.telegram.streaming false`）。省略形の `hermes config set platforms.telegram.streaming false` も受け付けます。プラットフォームごとの*表示*設定（`streaming`、`show_reasoning`、`tool_progress` など）は `display.platforms` からしか読み込まれないので、`config set`/`get`/`unset` はこの省略形を正式なキーに置き換えて処理し、その旨の注記を表示します。トップレベルの `platforms.<name>` ブロックにある接続用のキー（`token`、`enabled`、`reply_to_mode`、`extra`）は、この置き換えの対象外です。これらを入れ子のプレフィックスの下に書き込もうとすると（`hermes config set gateway.platforms.telegram.enabled true`）、注記とともにトップレベルの `platforms.telegram.enabled` に置き換えられます。ゲートウェイは両方のブロックを読み込みますが、両方にあるキーではトップレベルの値が優先されるため、入れ子に書き込んでも既存のトップレベルの値に隠れてしまい、しかもそれに気づけないからです。

上書きを設定していないプラットフォームには、全体の `tool_progress` の値が使われます。有効なプラットフォームのキー: `telegram`、`discord`、`slack`、`signal`、`whatsapp`、`matrix`、`mattermost`、`email`、`sms`、`feishu`、`wecom`、`weixin`、`bluebubbles`、`qqbot` と、プラグインで足したプラットフォームの名前（たとえば Home Assistant プラグインの `homeassistant`、DingTalk プラグインの `dingtalk`）。旧来の `display.tool_progress_overrides` キーも後方互換のために読み込まれますが、非推奨で、初回の読み込み時に `display.platforms` へ移行されます。

Signal は、設定をプラットフォームごとに保存できるため有効なプラットフォームのキーに含まれていますが、現在の Signal のアダプターは送信済みのメッセージを編集できず、ツールの進行状況の吹き出しを表示しません。Signal の `tool_progress` は `off` のままにしてください。各ツール呼び出しをリアルタイムで見たいときは、CLI か、メッセージの編集に対応したメッセージングプラットフォームを使ってください。

`interim_assistant_messages` はゲートウェイ専用です。有効にすると、Hermes はターンの途中で完成したアシスタントの更新を、別々のチャットメッセージとして送ります。これは `tool_progress` とは独立していて、ゲートウェイのストリーミングも必要ありません。無効にしている場合でも、モデルが `clarify` の質問と同じメッセージの中に書いた文章は、質問の直前に送られます。質問はその送信を合計で最大15秒まで待ちます。それを過ぎてもまだ送信が続いていれば、質問は待たずに出されます。そのため、回線がとても遅いと、説明の終わりより先に選択肢が届くことがあります。

`show_commentary`（既定は `true`）は、Codex Responses のモデルの commentary チャンネルを制御します。これは、こうしたモデルが非公開の推論と並行して出力する、整った文章での進行状況の実況です。有効にすると、完成した commentary のメッセージがそれぞれ、ターンの途中の更新として表示されます（ゲートウェイでは `interim_assistant_messages` も必要です）。この実況がわずらわしいときは `false` にしてください。その場合、commentary は推論のチャンネルに切り替わり、`show_reasoning` を有効にしているときだけ表示されます。

## プライバシー {#privacy}

```yaml
privacy:
  redact_pii: false  # Strip PII from LLM context (gateway only)
  private_account_usage: false  # /usage and /billing account detail only in the owner's private chat (gateway only)
```

`private_account_usage` が `true` のとき、ゲートウェイの `/usage` がアカウントの詳細（プロバイダーのプランと上限、Nous のクレジットとプラン、リセットの時刻）を表示するのは、bot の所有者との1対1のチャットだけです。所有者とは、許可されたユーザー全員、または [スラッシュコマンドの利用](/hermes/docs/user-guide/messaging/) を制限している場合は管理者を指します。グループ、チャンネル、スレッド、一斉配信のチャット、管理者以外からの DM では、`/usage` はこのセッションのトークンの統計を引き続き表示しますが、アカウントの情報は取得せず、ダイレクトメッセージで `/usage` を送るよう案内します。そこでは `/usage reset` は拒否されます。`/billing`（引数なし、`topup`、`upgrade`）と `/topup` も同じ規則に従います。所有者の個人チャット以外では、残高もプランも取得せず、代わりにダイレクトメッセージを案内します。所有者の個人チャットでは、アカウントの情報を報告しないプロバイダーは、省かれずに `unknown` と表示されます。既定（`false`）では以前の動作のままで、すべてのチャットにアカウントの詳細を表示します。CLI と TUI の `/usage` には影響せず、Desktop のチャットは個人チャットとして扱われます。

`redact_pii` が `true` のとき、ゲートウェイは対応しているプラットフォームで、システムプロンプトを LLM に送る前に、そこから個人を特定できる情報を伏せます。

| 項目 | 処理 |
|-------|-----------|
| 電話番号（WhatsApp/Signal でのユーザー ID） | `user_<12-char-sha256>` にハッシュ化 |
| ユーザー ID | `user_<12-char-sha256>` にハッシュ化 |
| チャット ID | 数字の部分をハッシュ化し、プラットフォームのプレフィックスは残す（`telegram:<hash>`） |
| ホームチャンネルの ID | 数字の部分をハッシュ化 |
| ユーザーの名前／ユーザー名 | **対象外**（ユーザー自身が選んだもので、公開されているため） |

**対応プラットフォーム:** 伏せる処理は WhatsApp、Signal、Telegram に適用されます。Discord と Slack は、メンションの仕組み（`<@user_id>`）で LLM のコンテキストに本物の ID が必要なため、対象外です。

ハッシュは決定的です。同じユーザーは常に同じハッシュになるので、グループチャットでもモデルはユーザーを区別できます。送り先の振り分けと配信には、内部で元の値が使われます。

### OpenAI Codex へのリクエストの識別情報 {#openai-codex-request-identity}

OpenAI は、サードパーティの Codex ハーネスに対して、自身を名乗ることを求めています。
公式の Codex エンドポイントに ChatGPT の認証で送るリクエストには、自動的に
`originator: hermes-agent` と `User-Agent: HermesAgent/<version>` が付きます。
既存の ChatGPT アカウントのヘッダーはそのまま残ります。プロンプトの内容を追加したり、
テレメトリのリクエストを送ったりすることはありません。
OpenAI API への直接のリクエストと、カスタムのプロキシのエンドポイントへのリクエストは変わりません。

## 音声認識（STT） {#speech-to-text-stt}

```yaml
stt:
  enabled: true                # Auto-transcribe inbound voice messages (default: true)
  echo_transcripts: true       # Post raw transcripts back to the chat as 🎙️ "..." (default: true)
  provider: "local"            # "local" | "groq" | "openai" | "mistral" | "xai" | "elevenlabs" | "deepinfra" | "gemini" | ...
  language: "en"               # Global hint; a nonempty provider language wins. Blank falls back to HERMES_LOCAL_STT_LANGUAGE, then auto-detect
  streaming: false             # live partial text while you speak (openai, xai, elevenlabs); see Voice Mode > Live transcription
  cloud_trim_silence: true     # trim long pauses with ffmpeg before uploading to a cloud provider (default: true)
  cloud_trim_threshold_db: -40 # audio quieter than this counts as silence
  cloud_trim_keep_ms: 300      # how much of each pause survives the trim (keeps natural pacing)
  # prompt: "Hermes, Teknium, Nous Research, kanban"   # Static vocabulary hint (see below)
  local:
    model: "base"              # tiny, base, small, medium, large-v3, turbo
    language: ""               # blank inherits stt.language, then HERMES_LOCAL_STT_LANGUAGE
    initial_prompt: ""         # optional whisper prompt to bias vocabulary/script (e.g. Simplified Chinese)
    vad: true                  # Silero VAD filter (default on) — silence never reaches whisper; false = raw behavior (music/ambient)
    vad_min_silence_ms: 500    # min silence (ms) that splits speech chunks when vad is on
    no_speech_prob_threshold: 0.6  # drop a segment only when no_speech_prob > this...
    logprob_threshold: -1.0        # ...AND avg_logprob < this (both must hit — quiet real speech survives)
    unload_after_idle_seconds: 0   # 0=never unload (default); e.g. 300 = release the model after 5min idle
  groq:
    language: ""               # blank inherits stt.language, then HERMES_LOCAL_STT_LANGUAGE
  openai:
    model: "whisper-1"         # whisper-1 | gpt-4o-mini-transcribe | gpt-4o-transcribe | gpt-transcribe
    language: ""               # blank inherits stt.language, then HERMES_LOCAL_STT_LANGUAGE
    timeout: 60                # seconds per transcription request; raise for self-hosted model cold starts
    max_retries: 1             # SDK transport retries (connection errors, 408/409/429/5xx); 0 = single attempt
  xai:
    model: "grok-voice-transcribe-2.0"  # or grok-voice-transcribe-1.0; sent on every request
    language: ""               # blank inherits stt.language, then HERMES_LOCAL_STT_LANGUAGE
  # model: "whisper-1"         # Legacy fallback key still respected
```

全プロバイダー共通の言語の決定処理は、`stt.<provider>.language`、`stt.language`、`HERMES_LOCAL_STT_LANGUAGE` の順に調べ、**最初に見つかった空でない文字列**を使います。

```text
stt.<provider>.language -> stt.language -> HERMES_LOCAL_STT_LANGUAGE -> no language hint
```

値を空にしても「自動判定を強制する」という意味にはならず、**次の設定元に進む**という意味になります。ElevenLabs では、プロバイダー独自の別名として `stt.elevenlabs.language_code` も使えます。**全体の既定値は `stt.language: "en"` です**。そのため、プロバイダーの言語だけを空にしても、結果は英語になります。別の言語に固定するには、プロバイダーごとの設定か全体の設定に、`"zh"`、`"es"`、`"uk"` のような言語コードを設定してください。

プラグインのフックがリクエスト単位で上書きしない場合は、次のように決まります。

| プロバイダーの言語 | 全体の言語 | `HERMES_LOCAL_STT_LANGUAGE` | 決まるヒント |
| --- | --- | --- | --- |
| `""` | `"en"` | 未設定 | `en` |
| `"zh"` | `""` | 未設定 | `zh` |
| `""` | `""` | `en` | `en` |
| `""` | `""` | 未設定 | なし |

**ローカルの faster-whisper** で言語を自動判定させるには、次のように設定します。

```yaml
stt:
  provider: local
  language: ""
  local:
    language: ""
```

あわせて、プロセスの環境変数や `.env` に `HERMES_LOCAL_STT_LANGUAGE` の上書きがあれば消してください。それでも、空でないプロバイダーの設定や `pre_transcription` フックがあれば、それによって言語が選ばれることがあります。

ヒントが何も決まらなかった場合、faster-whisper と組み込みのクラウド用ハンドラーは言語の引数を付けずに送り、プラグインのプロバイダーには `None` が渡されます。

コマンド型のバックエンドには、さらに独自の動きがあります。`local_command` は、`stt.local.language` をプロバイダーの設定として使います。名前付きのコマンド型プロバイダーは、まず自身のコマンド設定（`stt.providers.<name>`、または旧来の `stt.<name>` ブロック）にある `language` を使い、それがなければ共通の決定処理の順にたどります。どちらの場合も、言語が決まらなければ `{language}` のプレースホルダーには `en` が入ります。独自のテンプレートでは、このプレースホルダーを使わないようにしたり、使うエンジン独自の自動判定のオプションを指定したりできます。そのため、faster-whisper が使えず `local` が Whisper の CLI に切り替わった場合は、同じように空の設定にしていても、今のところ自動判定になるとは限りません。コマンド型のプロバイダーの設定方法は [コマンド型のプロバイダー](/hermes/docs/user-guide/features/tts/#stt-custom-command-providers) を参照してください。

`stt.openai.timeout` と `stt.openai.max_retries` は、`openai`、`groq`、`deepinfra` の各プロバイダーが共有する OpenAI SDK の文字起こしクライアントの動きを決めます（プロバイダーごとの同等の設定はまだなく、SDK もこれらの値を環境変数から読み込みません）。既定値が以前の固定値（30秒／再試行なし）ではなく `60` / `1` になっているのは、セルフホストの OpenAI 互換エンドポイントでは、最初のリクエストでモデルを読み込むのに30秒より長くかかることがあり、以前はその音声メッセージがそのまま失われていたためです。その代わり、到達できないバックエンドに対しては、Hermes があきらめるまで、音声メッセージを最大で「2回の試行 × タイムアウト」の時間だけ待たせることになります。以前の動きに戻すには `timeout: 30` と `max_retries: 0` を設定してください。

ゲートウェイで音声メッセージをエージェント向けに文字起こしはするものの、生の文字起こし結果をチャットに投稿してはいけない場合（たとえば顧客向けの WhatsApp ボット）は、`stt.echo_transcripts: false` を設定してください。

プロバイダーごとの動き:

- `local` は、手元のマシンで動く `faster-whisper` を使います。`python -c "import pm; pm.sync_venv(['stt-whisper'], explicit=True)"` で別途インストールしてください。無音時のハルシネーション（ありもしない文字起こし）への対策は既定で有効です。Silero VAD フィルターで無音や雑音が Whisper に届かないようにし、区間をまたいだ条件付けを無効にし、モデル自身が「おそらく発話ではない」*かつ*「信頼度が低い」と判定した区間を捨てます。発話以外の音声（音楽、環境音）を対策なしの元の動きで文字起こししたいときは、`stt.local.vad: false` を設定してください。低いレイテンシで文字起こしできるよう、モデルは音声メッセージの合間もメモリに読み込まれたままです。使われていないときにモデルを自動で解放するには、`stt.local.unload_after_idle_seconds`（例: 5分なら `300`）を設定してください。CUDA のホストでは GPU メモリが解放されます（ローカルの LLM と GPU を共有しているときに一番効果があります）。CPU の場合、そのメモリはプロセスが再利用できるようになりますが、プロセスが別の用途でその領域を必要とするまで、OS から見た使用量は減らないことがあります。次の音声メッセージが届くと、モデルは自動的に読み込み直されます。
- `groq` は Groq の Whisper 互換エンドポイントを使い、`GROQ_API_KEY` を読み込みます。ヒントを固定するには `stt.groq.language` か `stt.language` を設定してください。`HERMES_LOCAL_STT_LANGUAGE` が使われるのは、その両方が空のときだけです。
- `openai` は OpenAI の音声 API を使い、`VOICE_TOOLS_OPENAI_KEY` を読み込みます。
- `gemini` は Gemini Transcribe 1（`stt.gemini.model`、既定は `gemini-transcribe-1`）を使い、`GEMINI_API_KEY` または `GOOGLE_API_KEY` を読み込みます。`stt.gemini.mode: smart` は、「えーと」のようなつなぎの言葉を省き、話しながらの言い直しを反映します。既定の `verbatim` は、すべての言葉をそのまま残します。`stt.gemini.language` は `stt.language` より優先され、空なら自動判定します。

クラウドのプロバイダー（groq、openai、mistral、xai、elevenlabs、deepinfra、gemini）では、`ffmpeg` がインストールされていれば、既定で**アップロード前の無音の切り詰め**が行われます。音声メッセージ内の長い間を、ファイルをアップロードする前に手元で詰めます。自然な間合いが残るよう、各休止のうち `cloud_trim_keep_ms` の分は残します。音声が短くなれば、アップロードが速くなり、音声1分あたりの課金が下がり、リモートのモデルによる無音時のハルシネーションも減ります。12秒より短い音声はまったく切り詰めません（そこでは節約の効果に意味がなく、そもそもリクエストごとの最低料金を設けているプロバイダーもいくつかあります）。切り詰めはベストエフォートです。ffmpeg がない、切り詰めに失敗した、音声のほとんどが無音、または切り詰めても約10%未満しか減らない場合は、元のファイルをそのままアップロードします。常に元のファイルをアップロードしたいとき（たとえばクラウドのプロバイダーで音楽や環境音を文字起こしするとき）は、`stt.cloud_trim_silence: false` を設定してください。コマンド型とプラグインのプロバイダーには、切り詰めた音声は渡されません。

プロバイダーの1リクエストあたりのアップロード上限（OpenAI/Groq/DeepInfra は 25 MB、Mistral と xAI は 500 MB、Gemini は 70 MB（インライン音声）、ElevenLabs は約 5 GB。さらに OpenAI の `gpt-4o-transcribe` 系と `whisper-1` にはモデルごとの長さの上限があります）を超える録音は、容量の小さい AAC に変換し直し、それでも大きすぎる場合は話の途切れで分割して、一つずつ文字起こしします。詳しくは [長い録音とアップロードの上限](/hermes/docs/user-guide/features/voice-mode/#long-recordings-and-upload-limits) を参照してください。

明示的に選んだ `stt.provider` は厳密に守られます。そのプロバイダーが使えない場合、別のプロバイダーに切り替えることはせず、文字起こしはエラーになり、`hermes tools` を実行するよう案内が表示されます。プロバイダーが一度も選ばれていない場合、このプロファイルが音声の文字起こしを含む Nous Portal のプランにサインインしていれば、Hermes は Nous サブスクリプションの経路を使い、そうでなければローカルの Whisper を使います（初回の使用時にインストールされます）。クラウドの API キー（Groq、OpenAI、Mistral、xAI、ElevenLabs、DeepInfra、Gemini）があるだけで、その有料プロバイダーが選ばれることはありません。使うには `stt.provider` を設定してください。

Groq と OpenAI のモデルの上書きは、環境変数で行います。

```bash
STT_GROQ_MODEL=whisper-large-v3-turbo
STT_OPENAI_MODEL=whisper-1
STT_XAI_MODEL=grok-voice-transcribe-2.0
GROQ_BASE_URL=https://api.groq.com/openai/v1
STT_OPENAI_BASE_URL=https://api.openai.com/v1
```

### 文字起こしのプロンプト（語彙のヒント） {#transcription-prompt-vocabulary-hints}

`stt.prompt` は、プロンプトに対応した STT バックエンドに渡す、任意の固定のヒントです。Whisper 系のモデルが聞き間違えやすい固有名詞、製品名、専門用語に使ってください。

```yaml
stt:
  provider: "local"
  prompt: "Hermes, Teknium, Nous Research, kanban, Ollama"
```

**組み合わせ方。** 設定の値が土台になります。[`pre_transcription`](/hermes/docs/user-guide/features/hooks/#pre_transcription) フックを登録したプラグインは、その上に変更を加えます。項目ごとに、最後に書き込んだものが優先されます。複数のプラグインのヒントは、毎回同じ順序で組み合わされます。プラグインの検出ではプラグイン ID の順に並べて読み込み、各プラグインのコールバックはそのプラグインが登録した順に実行されるため、同じプラグインの組み合わせからは常に同じ最終プロンプトができます。フックが `prompt` に空の文字列を返すと、そのリクエストでは設定のプロンプトが消えます。フックは `language` と `model` も上書きできます。`file_path` は読み取り専用で、変更しようとしてもログに記録されて無視されます。フックが1つも登録されておらず、`stt.prompt` も設定されていなければ、送信されるリクエストは以前のリリースと同じです。

**プロバイダーの対応状況。**

| プロバイダー | プロンプトのパラメーター | 動作 |
|----------|-----------------|----------|
| `local`（faster-whisper） | `initial_prompt` | そのままローカルモデルに渡します |
| `openai` | `prompt` | 文字起こしのリクエストにそのまま含めて渡します |
| `groq` | `prompt` | 文字起こしのリクエストにそのまま含めて渡します |
| `mistral` | `prompt` | 文字起こしのリクエストにそのまま含めて渡します |
| `deepinfra` | `prompt` | OpenAI 互換の経路で、そのまま渡します |
| `xai` | 非対応 | DEBUG レベルでログに記録し、プロンプトなしでリクエストを続けます |
| `elevenlabs` | 非対応 | DEBUG レベルでログに記録し、プロンプトなしでリクエストを続けます |
| `gemini` | 非対応 | DEBUG でログに記録し、プロンプトなしでリクエストを続行します |
| `local_command` | 非対応 | DEBUG レベルでログに記録し、プロンプトなしでリクエストを続けます |
| `type: command` の `stt.providers.<name>` | 非対応 | DEBUG レベルでログに記録し、プロンプトなしでリクエストを続けます |
| プラグインで登録したプロバイダー | `transcribe(**extra)` の kwargs に入る `prompt` | プロンプトが設定されているときだけ送るので、このキーより前からあるプロバイダーでは呼び出しが変わりません |

**長さ。** Whisper 系のモデルが条件付けに使うのは、プロンプトの最後の約224トークンだけです。Whisper 系のバックエンド（`local`、`openai`、`groq`、`deepinfra`）では、Hermes がこの上限を手元で適用します。長すぎる最終プロンプトは、警告をログに記録したうえで末尾の部分だけに切り詰めます。プロンプトの長さが原因でリクエストがエラーになることはありません。ほかのバックエンド（`mistral`、プラグインのプロバイダー）にはプロンプトがそのまま渡され、検証はそれぞれのバックエンドが行います。どちらの場合も、ヒントは短く具体的にしてください。

:::warning プロンプトは音声と一緒にアップロードされます
最終的なプロンプトは、音声ファイルと一緒に、設定した STT プロバイダーへ送られます。シークレットやセッション由来のコンテキストは、`stt.prompt` にも、`pre_transcription` フックの戻り値にも入れないでください。プロバイダーがローカルの `faster-whisper` ではなく、ホスト型の API の場合は特に注意してください。
:::

## 音声モード（CLI） {#voice-mode-cli}

```yaml
voice:
  record_key: "ctrl+b"         # Push-to-talk key inside the CLI
  max_recording_seconds: 120    # Hard stop for long recordings (CLI, TUI, Desktop); 0 = no limit
  auto_tts: false               # Enable automatic spoken replies in gateway chats
  auto_tts_mode: "all"          # "all" (legacy default) | "voice_only"
  concise_responses: true       # Brief, speakable replies on turns whose reply is heard
  instructions: ""              # Your own words for every voice conversation (spoken turns + GPT-Live)
  beep_enabled: true            # Play record start/stop beeps in CLI voice mode
  beep_volume: 0.3              # Beep amplitude (0.0-1.0); raise it on quiet systems / headphones
  silence_threshold: 200        # RMS threshold for speech detection
  silence_duration: 3.0         # Seconds of silence before auto-stop
  streaming_stt: "auto"         # Desktop Voice Chat live STT: auto | on (also dictation) | off
  endpoint_ms: 600              # Desktop Voice Chat end-of-turn hold for a finished-sounding turn
  endpoint_max_ms: 1400         # ...and for one that trails off
```

CLI でマイクを使うモードを有効にするには `/voice on`、録音の開始と停止には `record_key` に設定したキー、音声での返答のオン／オフには `/voice tts` を使います。音声入力を文字入力と同じように扱いたいときは、`concise_responses: false` を設定してください。返答を耳で聞くターン（CLI/TUI/Desktop の音声、`/voice` モードのメッセージングのチャット）に Hermes が加える、声での返答を短くするための指示がなくなります。`voice.instructions` には、すべての音声会話（声でやり取りするターンと GPT-Live の人格設定）に使う、あなた自身の指示を書けます。これによって、文字起こしの言語、TTS、ツール、保存された会話の履歴が変わることはありません。セットアップ全体の流れとプラットフォームごとの動作については、[音声モード](/hermes/docs/user-guide/features/voice-mode/) を参照してください。Desktop のライブ音声エンジン（`voice.voice_chat_mode`、`voice.gpt_live.*`）については、[Desktop: ライブ音声エンジン](/hermes/docs/user-guide/features/voice-mode/#desktop-live-voice-engines-gpt-live-grok-voice-gemini-live-elevenlabs-realtime) で説明しています。このうち GPT-Live の設定では `auth: auto | subscription | api_key | nous` を指定できます。`nous` は、有料の Nous アカウントのクレジットで GPT-Live を動かします。`auto` は、ChatGPT のサインインと OpenAI のキーを先に使い、これらで通話を受けられない場合も含めて、最後に Nous のクレジットを使います。

チャットごとの `/voice` モードを明示的に指定していないゲートウェイのチャットでは、`voice.auto_tts` が有効なときに
どの返信に音声を付けるかを `voice.auto_tts_mode` で決めます。既定の `all` は、これまでどおりの動作です。
テキストの入力にも音声の入力にも、音声付きで返信します。`voice_only` にすると、返信のきっかけになったメッセージが
音声入力のときだけ音声を付けます。チャットで `/voice off`、`/voice on`、
`/voice tts` を明示的に選んだ場合は、そのチャットでは引き続きそちらが全体の既定値より優先されます。

## ストリーミング {#streaming}

応答全体を待たずに、届いたトークンから順にターミナルやメッセージングプラットフォームへ流して表示します。

### CLI のストリーミング {#cli-streaming}

```yaml
display:
  streaming: true         # Stream tokens to terminal in real-time
  show_reasoning: true    # Also stream reasoning/thinking tokens (optional)
```

有効にすると、応答はストリーミング用の枠の中にトークン単位で表示されます。ツール呼び出しは、これまでどおり表に出さずに記録されます。プロバイダーがストリーミングに対応していない場合は、自動的に通常の表示に切り替わります。

### ゲートウェイのストリーミング（Telegram、Discord、Slack） {#gateway-streaming-telegram-discord-slack}

```yaml
streaming:
  enabled: true           # Enable progressive message editing (default: false)
  transport: auto         # "auto" (default) | "edit" (progressive message editing) | "off"
  edit_interval: 0.8      # Seconds between message edits (default: 0.8)
  buffer_threshold: 24    # Characters before forcing an edit flush (default: 24)
  cursor: " ▉"            # Cursor shown during streaming
  fresh_final_after_seconds: 0    # Opt in to fresh final (Telegram) when preview is this old
```

有効にすると、ボットは最初のトークンが届いた時点でメッセージを送り、その後トークンが届くたびにそのメッセージを少しずつ編集していきます。メッセージの編集に対応していないプラットフォーム（Signal、Email、Home Assistant）は最初の試行で自動的に検出され、そのセッションではストリーミングが支障なく無効になります。メッセージが大量に送られることもありません。

トークン単位の編集はせずに、ターンの途中のアシスタントの更新を自然な形で別々のメッセージとして送りたい場合は、`display.interim_assistant_messages: true` を設定してください。

**長さの超過への対応:** ストリーミングしたテキストがプラットフォームのメッセージ長の上限（約4096文字）を超えると、その時点のメッセージを確定し、自動的に新しいメッセージを開始します。

**新しい最終メッセージ（Telegram）:** Telegram の `editMessageText` は元のメッセージのタイムスタンプを保つため、時間のかかるストリーミングの返信は、完了したあとも最初のトークンの時刻のままになります。`fresh_final_after_seconds > 0` を設定して明示的に有効にすると、古くなったプレビューを、まったく新しい最終メッセージとして届けます（プレビューの削除はベストエフォートで行います）。既定値は `0` で、ストリーミングした返信は常にその場で確定します。これにより、両方の操作を表示するクライアントで、メッセージが一瞬重複してから削除される流れを避けられます。

:::note プラットフォームごとのストリーミングの既定値
全体の切り替えである `streaming.enabled` は、既定で `false` です。これをオンにするまで、何もストリーミングされません。有効にしたあとは、ストリーミングするかどうかが**プラットフォームごとに**決まります。Telegram は `display.platforms.telegram.streaming: true`（ストリーミングする）、Discord は `display.platforms.discord.streaming: false`（ストリーミングしない）が初期設定です。そのため、ストリーミングを有効にすると、Telegram はそのままストリーミングされ、Discord はその切り替えを変えるまで、メッセージ全体を一度に返信します。これらのプラットフォームごとの切り替えは、ダッシュボードの **Channels** の切り替えスイッチか、`~/.hermes/config.yaml` を直接編集して調整できます。プラットフォームごとの切り替えはメッセージを受け取るたびに読み直されるため、再起動しなくても反映されます。一方、`streaming:` ブロックそのもの（`enabled`、`transport`、`edit_interval`、`buffer_threshold`、`cursor`、`fresh_final_after_seconds`）は、ゲートウェイの起動時に一度だけ読み込まれます。これらのキーを変更したら、ゲートウェイを再起動して変更を反映させてください。なお、プラットフォームごとの切り替えは全体の切り替えの範囲を狭めることしかできません。プラットフォームごとの切り替えだけでストリーミングを有効にすることはできません。`gateway.multiplex_profiles` を使っている場合、受け持つ各エージェントのターンは、ホストのエージェントではなく、そのエージェント自身の `config.yaml` にある `streaming:` ブロックを使います（`hermes -p <profile> config set streaming.enabled true`）。自前の `streaming:` ブロックを持たないエージェントには既定値（オフ）が使われます。ホストのエージェントがストリーミングしているというだけでストリーミングされることは、もうありません。
:::

## グループチャットのセッション分離 {#group-chat-session-isolation}

CLI、TUI/ダッシュボード、メッセージングゲートウェイ全体で、同時に使用中にできる
チャットセッションの数を制限します。

```yaml
max_concurrent_sessions: null  # null/0 = unlimited; positive integer = active session cap
```

スロットが使われるのは、セッションが**最初のターン**を実行したときで、チャットの画面を
開いたときではありません。チャットを開く、再開する、再接続するだけなら、メッセージを
送るまで何も消費しません。そのため、使われていないデスクトップのタブ（や、不安定な WebSocket が
引き起こすバックグラウンドでの再開）が、この上限を共有するメッセージングゲートウェイの枠を奪うことはありません。

上限に達すると、Hermes は、どの画面がスロットを使っているかを明記して、上限に達したことをはっきり伝えるメッセージを返します。
すでに使用中のセッションは、いつもどおりに動作します。
現在のスロットの使用状況と、スロットを使っているものをすべて確認するには、`hermes status --full` を実行してください。

ゲートウェイで同時に進むターンの数を抑えるのは、この上限だけです。ゲートウェイはターンの本体をそれぞれ専用のスレッドで動かすので、
既定（未設定）のままなら、受け付けたターンはほかの実行中のターンの後ろで待たされることなく、
すぐに始まります。

正式なキーはトップレベルの `max_concurrent_sessions` です。Hermes は
`gateway.max_concurrent_sessions` もフォールバックとして受け付けますが、両方が設定されている場合は
トップレベルのキーが優先されます。

この上限はローカルの実行時のリース（占有権）ファイルで管理され、ベストエフォートで動きます。
レジストリを読み込めない、またはロックできないときは、ユーザーが足止めされないよう、Hermes は失敗時は通す（fail open）側に倒れます。
単一のホストやエージェントでの実行を想定したもので、
複数の端末にマウントした共有の `$HERMES_HOME` での利用は想定していません。
所有するプロセスは存在するものの、生存を確認できないリース（たとえば `hermes update` がバックエンドを
再起動したあと、コンテナ内の `/proc` のエントリーが読み取れない場合）は、引き続き上限に数えられ、
自分のセッション ID もほかから使えないよう押さえたままにしますが、
別のセッションの確保や解放を妨げることはなくなります。

共有のチャットで、ルームごとに1つの会話にするか、参加者ごとに1つの会話にするかを設定します。

```yaml
group_sessions_per_user: true  # true = per-user isolation in groups/channels, false = one shared session per chat
```

- `true` が既定で、推奨の設定です。Discord のチャンネル、Telegram のグループ、Slack のチャンネルなどの共有の場では、プラットフォームがユーザー ID を提供していれば、送信者ごとに専用のセッションが作られます。
- `false` にすると、以前の共有ルームの動作に戻ります。チャンネルを1つの共同作業の会話として Hermes に扱わせたいと明確に考えている場合には便利ですが、ユーザー同士でコンテキスト、トークンのコスト、中断の状態を共有することにもなります。
- ダイレクトメッセージには影響しません。Hermes はこれまでどおり、DM をチャット／DM の ID で区別します。
- スレッドは、どちらの設定でも親チャンネルから分離されたままです。`true` の場合は、スレッドの中でも参加者ごとに専用のセッションが作られます。

動作の詳細と例については、[セッション](/hermes/docs/user-guide/sessions/) と [Discord ガイド](/hermes/docs/user-guide/messaging/discord/) を参照してください。

## ネイティブのホスト型ルームでのディスカッションの上限 {#native-hosted-room-discussion-limits}

サーバーがホストするネイティブのルームでは、各ディスカッションの中で、次のディスカッションの上限を
すべてのメンバーが共有します。この上限は、サービスが所有するネイティブのホスト型ルームすべてに適用されます。
Desktop のレンダラーが動かすルームや、ミラーされたルームには適用されません。

```yaml
hosted_rooms:
  discussion:
    max_rounds: 3      # Default maximum scheduling rounds per discussion
    max_messages: 10   # Default total visible bot replies across all members
```

どちらのキーも省略できます。省略したキーには、これまでと互換性のある既定値
（3ラウンド、10件の返信）が使われます。値は正の整数でなければなりません。`0`、負の値、
`null`、真偽値、文字列（引用符で囲んだ数値や `"unlimited"` も含みます）、小数は
受け付けません。無効な値はゲートウェイのログに警告を出したうえで無視され、
既定値が使われます。そのため、書き間違えてもグループチャットが止まることはありません。たとえば
`max_rounds: 6` と `max_messages: 30` を設定すると、上限を保ったままディスカッションの枠を広げられます
（この場合、5人のメンバーがいるルームでも、10件の返信で止まらなくなります）。

これらのキーは、ルームのストアを持つ Hermes ホーム（`shared-state.db` と同じ場所にあるルートのホーム）の
`config.yaml` に設定してください。ルームの個々のメンバー自身の設定に書くのではありません。
ゲートウェイが提供するルームにも、Desktop/TUI のバックエンドが提供するルームにも同じように適用されます。
各サーバープロセスはこれらの値を起動時に1回だけ読み込みます。変更したら、そのルームのストアを共有している
プロセスをすべて再起動してください。

これらはあくまで上限で、目標値でもなければ、タスクの完了を保証するものでもありません。ディスカッションは
上限より早く終わることもあり、停止（Stop）や承認のゲートも引き続き有効です。上限に達すると
ディスカッションは一時停止します。ルームで **Continue**（`groups.continue`）を使うと、`max_rounds` と `max_messages` の枠を
もう1回分追加できます。追加できるのは、1つのディスカッションにつき最大5回までです。

返答するメンバーを自動で選ぶように設定したルーム（ルームの設定で `routing: auto`）では、宛先が指定されていないメッセージ1件ごとに、
`auxiliary.group_router` を通じて、JSON を返す短いモデル呼び出しを1回行います
（プロバイダー、モデル、タイムアウトは、ほかの補助タスクと同じように設定できます。既定のタイムアウトは20秒です）。

## 許可されていない DM への対応 {#unauthorized-dm-behavior}

知らないユーザーからダイレクトメッセージ（DM）が届いたときに、Hermes がどう動くかを設定します。

```yaml
unauthorized_dm_behavior: pair

whatsapp:
  unauthorized_dm_behavior: ignore
```

- `pair` は、チャット型の DM プラットフォームでの既定値です。Hermes はアクセスを拒否しますが、1回だけ使えるペアリングコードを DM で返信します。
- `ignore` は、許可されていない DM を何も返さずに破棄します。
- `decline` は、ペアリングコードの代わりに短く丁寧なお断りを1回だけ送り、その後24時間はその送信者に何も返しません。既定の文面を上書きするには、次のように書きます。

  ```yaml
  unauthorized_dm_behavior: decline
  unauthorized_dm_decline_message: "Sorry, this assistant is private."
  ```

  `hermes gateway setup` で許可リストを空のままにすると、この動作が「Politely decline unknown senders」という選択肢として表示されます。選ぶと `platforms.<platform>.unauthorized_dm_behavior: decline` が書き込まれます。

- Email は、`platforms.email.unauthorized_dm_behavior: pair` を設定しない限り、既定で `ignore` になります。受信箱には関係のない未読メールが入っていることがあるためです。
- プラットフォームごとのセクションは全体の既定値を上書きします。そのため、ペアリングは広く有効にしたまま、1つのプラットフォームだけを静かにできます。

## クイックコマンド {#quick-commands}

独自のコマンドを定義します。LLM を呼ばずにシェルコマンドを実行するものと、あるスラッシュコマンドを別のスラッシュコマンドの別名にするものの2種類があります。exec 型のクイックコマンドはトークンを一切消費しないので、メッセージングプラットフォーム（Telegram、Discord など）からサーバーの状態をさっと確かめたり、ちょっとしたスクリプトを動かしたりするのに便利です。

```yaml
quick_commands:
  status:
    type: exec
    command: systemctl status hermes-agent
  disk:
    type: exec
    command: df -h /
  update:
    type: exec
    command: hermes update
  gpu:
    type: exec
    command: nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total --format=csv,noheader
  restart:
    type: alias
    target: /gateway restart
```

使い方: CLI やメッセージングプラットフォームで `/status`、`/disk`、`/update`、`/gpu`、`/restart` のいずれかを入力します。`exec` コマンドはホスト上でそのまま実行され、出力が直接返ってきます。LLM は呼ばれず、トークンも消費しません。`alias` コマンドは、設定した転送先のスラッシュコマンドに書き換えられます。

- **30秒のタイムアウト** — 時間のかかるコマンドは強制終了され、エラーメッセージが表示されます
- **優先順位** — クイックコマンドはスキルのコマンドより先に照合されるので、スキルと同じ名前を付ければスキルを上書きできます
- **補完** — クイックコマンドは実行時に解決され、組み込みのスラッシュコマンドの補完候補には表示されません
- **種類** — 使える種類は `exec` と `alias` です。それ以外を指定するとエラーが表示されます
- **どこでも使える** — CLI、Telegram、Discord、Slack、WhatsApp、Signal、Email、Home Assistant

文字列だけを登録したプロンプトのショートカットは、クイックコマンドとして使えません。決まったプロンプトの流れを繰り返し使いたい場合は、スキルを作るか、既存のスラッシュコマンドへの別名（alias）にしてください。

## 人間らしい応答の遅延 {#human-delay}

メッセージングプラットフォームで、人間が返信しているような間合いを再現します。

```yaml
human_delay:
  mode: "off"                  # off | natural | custom
  min_ms: 800                  # Minimum delay (custom mode)
  max_ms: 2500                 # Maximum delay (custom mode)
```

設定は各エージェント自身の `config.yaml` から読まれるので、1つのプロセスで複数のエージェントを動かしていても、間合いはエージェントごとに独立します。プロセスの環境変数で上書きする方法はありません。`custom` モードで `min_ms`/`max_ms` の組が整数でない、負の値である、または大小が逆になっている場合は、該当するキーを示した警告を出してその組を使わず、代わりに `natural` の範囲（800〜2500ミリ秒）を使います。

## コード実行 {#code-execution}

`execute_code` ツールを設定します。

```yaml
code_execution:
  mode: project                # project (default) | strict
  timeout: 300                 # Max execution time in seconds
  max_tool_calls: 50           # Max tool calls within code execution
```

**`mode`** は、スクリプトを実行する作業ディレクトリと Python インタープリターを決めます。

- **`project`**（既定） — スクリプトはセッションの作業ディレクトリで、有効になっている virtualenv/conda 環境の python を使って実行されます。プロジェクトの依存パッケージ（`pandas`、`torch`、プロジェクト自身のパッケージ）や相対パス（`.env`、`./data.csv`）がそのまま解決され、`terminal()` から見える環境と一致します。
- **`strict`** — スクリプトは一時的なステージング用ディレクトリで、`sys.executable`（Hermes 自身の python）を使って実行されます。再現性は最も高くなりますが、プロジェクトの依存パッケージや相対パスは解決されません。

環境変数の除去（`*_API_KEY`、`*_TOKEN`、`*_SECRET`、`*_PASSWORD`、`*_CREDENTIAL`、`*_PASSWD`、`*_AUTH` を取り除きます）とツールの許可リストは、どちらのモードでも同じように適用されます。モードを切り替えても、セキュリティの水準は変わりません。

## Web 検索のバックエンド {#web-search-backends}

`web_search` と `web_extract` のツールは、5つのバックエンドプロバイダーに対応しています。バックエンドは `config.yaml` か `hermes tools` で設定します。

```yaml
web:
  backend: firecrawl    # firecrawl | searxng | parallel | tavily | perplexity | keenable | exa

  # Or use per-capability keys to mix providers (e.g. free search + paid extract):
  search_backend: "searxng"
  extract_backend: "firecrawl"

  # Keyless free-tier fallback (default: true). With no backend configured
  # and no API keys present, web tools rotate across the Exa/Parallel/
  # Firecrawl/Keenable free tiers. Set false to disable.
  keyless_fallback: true

  # One-shot keyless rescue (default: true). When the chosen/keyed backend
  # fails a call, that single call retries on the keyless ring; the next
  # call attempts the chosen backend again (never sticky).
  keyless_rescue: true

  # Pin Exa/Parallel to a tier (set by the hermes tools Free/Paid rows).
  # free = always the anonymous endpoint; paid = always the keyed SDK path;
  # unset = auto (key present -> paid, otherwise free).
  provider_tier:
    parallel: free
    exa: paid
```

| バックエンド | 環境変数 | 検索 | 本文抽出 |
|---------|---------|--------|---------|
| **Firecrawl**（既定） | `FIRECRAWL_API_KEY` | ✔ | ✔ |
| **SearXNG** | `SEARXNG_URL` | ✔ | — |
| **Parallel** | `PARALLEL_API_KEY`（任意 — キーなしの無料ティアあり） | ✔ | ✔ |
| **Tavily** | `TAVILY_API_KEY`（任意 — 選択すればキーなしで利用可） | ✔ | ✔ |
| **Perplexity** | `PERPLEXITY_API_KEY` | ✔ | ✔（クエリに関連する抜粋） |
| **Exa** | `EXA_API_KEY`（任意 — キーなしの無料ティアあり） | ✔ | ✔ |

**バックエンドの選択:** 実行時には、保存されている `web.backend` の選択が常に使われます（`hermes tools` で設定します。`nous` を選ぶと、管理された Tool Gateway を経由します）。Web のバックエンドを一度も選んだことがない場合に限り、手元にある API キーから自動で判別します。`SEARXNG_URL` だけが設定されていれば SearXNG、`EXA_API_KEY` だけなら Exa、`TAVILY_API_KEY` だけなら Tavily、`PERPLEXITY_API_KEY` だけなら Perplexity、`PARALLEL_API_KEY` だけなら Parallel、`KEENABLE_API_KEY` だけなら Keenable が使われます。**選択もなく認証情報もまったくない**場合は、キーなしで使える無料ティアの輪（Exa / Parallel / Firecrawl / Keenable）をラウンドロビンで順に回り、レート制限に当たると（検索では、提供元に断られた場合も）自動で次の候補に切り替わります。詳しくは [Web 検索のガイド](/hermes/docs/user-guide/features/web-search/) を参照してください。一度選択すると、あとから `.env` にキーを追加しても経路は変わりません。`hermes tools` で Tavily、Firecrawl、Keenable を選んだ場合も、キーなしで動作します。

**SearXNG** は、70以上の検索エンジンにまとめて問い合わせる、無料でセルフホストできるプライバシー重視のメタ検索エンジンです。API キーは不要で、自分のインスタンスを `SEARXNG_URL` に設定するだけです（例: `http://localhost:8080`）。SearXNG は検索専用なので、`web_extract` を使うには本文抽出用のプロバイダーを別に用意する必要があります（`web.extract_backend` を設定します）。Docker でのセットアップ手順は [Web 検索のセットアップガイド](/hermes/docs/user-guide/features/web-search/) を参照してください。

**セルフホストの Firecrawl:** 自分のインスタンスを指すように `FIRECRAWL_API_URL` を設定します。独自の URL を設定した場合、API キーは任意になります（認証を無効にするには、サーバー側で `USE_DB_AUTHENTICATION=*** を設定します）。

**Parallel の検索モード:** 検索の動作は `PARALLEL_SEARCH_MODE` で切り替えます。値は `fast`、`one-shot`、`agentic` のいずれかです（既定は `agentic`）。

**Exa:** `~/.hermes/.env` に `EXA_API_KEY` を設定します。`category` による絞り込み（`company`、`research paper`、`news`、`people`、`personal site`、`pdf`）と、ドメインや日付による絞り込みに対応しています。

## ブラウザー {#browser}

ブラウザーの自動操作の動きを設定します。ブラウザーのキーはすべて `browser:` の下に置きます。
ブラウザーの取得元（ローカルの Chromium、クラウドのプロバイダー、Lightpanda、`/browser connect`、普段使いのプロファイル）がどう組み合わさるかは、[ブラウザー機能のページ](/hermes/docs/user-guide/features/browser/) を参照してください。

```yaml
browser:
  inactivity_timeout: 120        # Seconds before an idle browser is closed
  command_timeout: 30            # Chromium launch timeout floor (seconds)
  headed: false                  # true = visible Chromium window (local); keeps the browser open between turns
  engine: auto                   # auto (Chromium) | lightpanda ("chrome" is accepted as auto)
  # Local Chromium launched by Hermes
  executable_path: ""            # Chromium binary override; "" = the packaged Chromium
  user_data_dir: ""              # Persistent profile shared by every session; "" = fresh profile per session
  chromium_args: []              # Extra Chromium command-line flags, e.g. ["--lang=de-DE"]
                                 # (--disable-features entries are merged with Hermes' own into one switch)
  # Cloud browser selection (written by `hermes tools` → Browser Automation)
  cloud_provider: local          # local | browserbase | browser-use | firecrawl | nous | <provider plugin>; unset = autodetect from credentials
  auto_local_for_private_urls: true  # With a cloud provider, open LAN/localhost URLs in a local Chromium
                                     # (ignores allow_private_urls; false = refuse them instead)
  allow_private_urls: false      # Legacy alias of security.allow_private_urls (guards cloud/CDP browsers, not the local Chromium)
  # Optional CDP override — when set, the browser tools attach to your own
  # Chromium-family browser (as /browser connect does) instead of launching one.
  cdp_url: ""
  use_real_profile: false        # Browse on a managed copy of your real browser profile (opt-in)
                                 # (it can share logins with your browser; some sites may sign yours out)
  # Dialog supervisor — how native JS dialogs (alert / confirm / prompt / beforeunload) are handled
  dialog_policy: must_respond    # must_respond | auto_dismiss | auto_accept
  dialog_timeout_s: 300          # Safety auto-dismiss under must_respond (seconds)
```

**実行ファイルの探し方。** Hermes は、次の順に探して最初に見つかった Chromium を起動します。
`browser.executable_path` → Hermes のパッケージマネージャーで入れた Chromium
（`hermes pm install chromium`）→ `/etc/hermes/chromium-executable-path`（公式の
Docker イメージ）→ `PATH` 上にあるシステムの `chromium` / `chromium-browser`（Termux や、
パッケージ版のない環境向け）。どれも見つからないときは、黙って失敗するのではなく、
ブラウザーツールが手がかりを表示します。

**ブラウザー操作を止めるには。** ブラウザー用の設定スイッチはありません。`hermes tools`
（または `hermes tools disable browser [--platform NAME]`）で `browser` ツールセットを無効にしてください。

**ダイアログのポリシー:**

- `must_respond`（既定） — ダイアログを捕捉して、エージェントが `browser_dialog(action=...)` を呼ぶのを待ちます。`dialog_timeout_s` 秒たっても応答がなければ、ページの JS スレッドがいつまでも止まったままにならないよう、ダイアログを自動で閉じます。
- `auto_dismiss` — 捕捉して、すぐに閉じます。
- `auto_accept` — 捕捉して、すぐに承諾します。`beforeunload` の確認をしつこく出すページで役立ちます。

ダイアログを扱う流れの全体は、[ブラウザー機能のページ](/hermes/docs/user-guide/features/browser/#browser_dialog) を参照してください。

**削除されたキー（自動で移行されます）。** `browser.backend` はなくなり、ブラウザーを動かす経路は
`browser_exec` だけになりました。古い `backend: off`（引用符の有無を問わず）は削除され、代わりに
`browser` ツールセットを無効にするよう案内する通知が 1 度だけ出ます。通知は `hermes update` が表示するか、
Hermes が起動時に設定を移行した場合は、最初のセッションの冒頭に警告として表示されます。それ以外の値も削除され、
その値と、何に置き換わったかを示すメモが出ます（`camofox` は Camofox プラグイン、`local` は browser_exec が起動するパッケージ版の Chromium、
クラウド名は `browser.cloud_provider`）。
`snapshot_threshold`、`record_sessions`、`allow_unsafe_evaluate`、`restrict_evaluate` は、
削除された組み込みのブラウザーツール用のキーで、いまは効果がありません。
`browser.camofox.*` のキーはコアではなく、Camofox プラグイン（`hermes plugins install camofox`）が読みます。
以前の `AGENT_BROWSER_*` 環境変数はもう読まれません。更新時、対応するキーが未設定であれば、
エージェントの `.env` にある値がそのキーへコピーされます
（`AGENT_BROWSER_EXECUTABLE_PATH` → `executable_path`、`AGENT_BROWSER_PROFILE` → `user_data_dir`、
`AGENT_BROWSER_ARGS` → `chromium_args`、`AGENT_BROWSER_HEADED` → `headed`、`AGENT_BROWSER_ENGINE` → `engine`）。
以前は環境変数がこれらを上書きしていたため、`engine: auto` と `headed: false` は未設定として扱われます。
相対パスの `AGENT_BROWSER_PROFILE` は作業ディレクトリを基準に解決されていたので、その絶対パス
（設定を移行したプロセスの作業ディレクトリが基準）として書き込まれます。あわせて、固定したパスを示す通知が
同じ方法で表示されるので、ブラウザーのログイン状態がそこに残っているか確かめられます。

## タイムゾーン {#timezone}

サーバーのローカルタイムゾーンを、IANA のタイムゾーン文字列で上書きします。cron のスケジュールと、システムプロンプトに差し込まれる時刻に影響します。ログファイルは変わりません。`~/.hermes/logs/` の各行にはマシンのローカル時刻が記録され、`hermes logs --since` もその時刻と比較します。

```yaml
timezone: "America/New_York"   # IANA timezone (default: "" = server-local time)
```

指定できる値: IANA のタイムゾーン識別子ならどれでも使えます（例: `America/New_York`、`Europe/London`、`Asia/Kolkata`、`UTC`）。サーバーのローカル時刻を使う場合は、空にするか項目ごと省略します。

`hermes doctor`（と起動時の設定チェック）は、実行時に読み込めない値を報告します。これがないと、`Asia/Tokio` のような打ち間違いがあっただけで、エージェントの時計とすべての cron スケジュールが知らないうちにサーバーのローカル時刻で動いてしまいます。`HERMES_TIMEZONE` が設定されている場合は、このキーを上書きします。

エージェントの時計、cron のスケジュール、時刻を扱うツールは、どの OS でもこのタイムゾーンに従います。`execute_code` で実行するコードも、Linux と macOS では `TZ` としてこの値を引き継ぎます。Windows では、こうした子プロセスは OS に設定されたタイムゾーンのままになります（Windows の C ランタイムは POSIX 形式の `TZ` 文字列しか解釈できず、IANA の名前を渡すと UTC との時差がずれるためです）。子スクリプトにこのタイムゾーンでローカル時刻を出させる必要がある場合は、Windows 自体のタイムゾーンを設定してください。

## Discord {#discord}

メッセージングゲートウェイでの Discord 固有の動作を設定します。

```yaml
discord:
  require_mention: true          # Require @mention to respond in server channels
  free_response_channels: ""     # Comma-separated channel IDs where bot responds without @mention
  auto_thread: true              # Auto-create threads on @mention in channels
  free_response_auto_thread: false  # Free-response channels also auto-thread (default: reply inline)
```

- `require_mention` — `true`（既定）のとき、ボットはサーバーのチャンネルでは `@BotName` でメンションされたときだけ応答します。DM ではメンションがなくても常に応答します。
- `free_response_channels` — メンションがなくてもボットがすべてのメッセージに応答するチャンネルの ID を、カンマ区切りで並べます。
- `auto_thread` — `true`（既定）のとき、チャンネルでメンションされると会話用のスレッドが自動で作られ、チャンネルが散らかりません（Slack のスレッドと同じような使い方です）。
- `free_response_auto_thread` — `true` のとき、`free_response_channels` のチャンネルでも、トップレベルのメッセージごとにスレッドを自動で作ります。既定値は `false` で、この場合メンション不要のチャンネルではその場に返信します。`auto_thread: true` が必要です。

## セキュリティ {#security}

シークレットの伏せ字化と、Web サイトのブロックリストを設定します。

```yaml
security:
  redact_secrets: true           # Redact API key patterns in tool output and logs (on by default)
  redact_phone_numbers: true     # Mask E.164 phone numbers in replies sent to chats (on by default)
  website_blocklist:             # See Website Blocklist section below
    enabled: false
    domains: []
    shared_files: []
```

- `redact_secrets` — `true` のとき、ツールの出力に含まれる API キー、トークン、パスワードらしきパターンを自動で検出し、会話のコンテキストやログに入る前に伏せ字にします。**既定でオンです**。デバッグや伏せ字処理の開発で、認証情報らしき文字列をそのまま見る必要がある場合に限り、明示的に `false` にしてください。MCP サーバー、Web ツールとブラウザーツール、プラグインのツールの結果、Discord のメッセージ、Desktop のターミナルペインとプレビューペイン、`computer_use`、画像や動画の説明文にも、ベンダー固有の接頭辞のパターンが適用されます（加えて、秘密鍵、認証ヘッダー、JWT、接続文字列や URL に含まれるログイン情報も対象です。リンクのクエリに含まれるトークンはそのまま残ります）。そのため、こうしたツールがエージェントにキーを渡し、それを使わせたり保存させたりする構成では、`false` にする必要があります。これらの結果に含まれる電話番号と base64 のページカーソルは、そのまま残ります。シークレットを含むファイル（`.env` 形式のファイル、シェルの rc/profile ファイル、`~/.aws/credentials`、`~/.aws/config`、`.netrc`（`_netrc`）、`.pgpass`、`.npmrc`、`.pypirc`、`.git-credentials` といった認証情報の保存ファイル、`HERMES_HOME` にある Hermes の `config.yaml` と、その `backups/config/` 内のコピー）を `read_file`、`search_files`、ターミナルの `cat`/`grep` で読んだ場合も、認証情報の形をした代入（`SOME_API_TOKEN: …`）と、こうした認証情報の保存ファイルのパスワード欄は、値の見た目にかかわらず、再利用できない `«redacted-secret»` という印に置き換えられます。通常のソースコードやプロジェクトの設定ファイルでは、ベンダー固有の接頭辞のパターンだけが対象なので、`MAX_TOKENS: 100` のようなテスト用のデータが書き換えられることはありません。
- `redact_phone_numbers` — `true`（既定）のとき、E.164 形式の電話番号（`+15551234567`）は、エージェントの返信と、ゲートウェイがチャットプラットフォームに送るすべての内容の中で伏せ字（`+155****4567`）になります。`redact_secrets: false` にしていても同じです。信頼できる運用者が1人で使う環境で、アシスタントに正確な電話番号を表示させる必要がある場合（連絡先の一覧や通話の記録など）は `false` にしてください。対象になるのは E.164 形式の番号だけです。API キー、ボットのトークン、Bearer トークン、パスワードなど、ほかのシークレットのパターンはすべてチャットでも伏せ字のままで、ログとツールの出力では電話番号も引き続き伏せ字になります。`true` と `false` 以外の値を指定した場合は、伏せ字のままにして警告をログに記録します。

以前の版には、同梱のコマンドスキャナー用の `tirith_*` キーもありました。このスキャナーは取り除かれ、アップグレードするとこれらのキーは消えます。コマンドの中身の検査については [コマンドの中身の検査](/hermes/docs/user-guide/security/#content-level-command-checks) で説明しています。

## Web サイトのブロックリスト {#website-blocklist}

エージェントの Web ツールとブラウザーツールが、特定のドメインにアクセスできないようにします。

```yaml
security:
  website_blocklist:
    enabled: false               # Enable URL blocking (default: false)
    domains:                     # List of blocked domain patterns
      - "*.internal.company.com"
      - "admin.example.com"
      - "*.local"
    shared_files:                # Load additional rules from external files
      - "/etc/hermes/blocked-sites.txt"
```

有効にすると、ブロック対象のドメインのパターンに一致する URL は、Web ツールやブラウザーツールが動く前に拒否されます。これは `web_extract`、ブラウザーでのページ移動、`vision_analyze` と `video_analyze` に渡す URL、スキルハブからのダウンロードに適用されます。`web_extract` でブロック対象のホストへリダイレクトされた場合は、プロバイダーがそのページを取得したあとで検出されます。ページはエージェントに渡されませんが、ブロック対象のホストにはリクエストが届いています。`web_search` は URL ではなく検索語を受け取るので、結果の一覧を絞り込むことはしません。そのほかの URL の取得（kanban の URL 添付、cron の URL 監視、ゲートウェイでのメディアのダウンロード）には、このブロックリストは使われず、プライベートアドレスへの SSRF を防ぐ検査だけが適用されます。

ドメインのルールでは、次の形式を使えます。
- 完全一致のドメイン: `admin.example.com`
- サブドメインのワイルドカード: `*.internal.company.com`（すべてのサブドメインをブロックします）
- TLD のワイルドカード: `*.local`

共有ファイルには、1行に1つずつドメインのルールを書きます（空行と `#` で始まるコメントは無視されます）。ファイルが見つからない場合や読み込めない場合は警告がログに出ますが、ほかの Web ツールが使えなくなることはありません。

このポリシーは30秒間キャッシュされるので、設定を変えると再起動しなくてもすぐに反映されます。

## スマート承認 {#smart-approvals}

危険なおそれのあるコマンドを Hermes がどう扱うかを設定します。

```yaml
approvals:
  mode: smart   # smart | manual | off
```

| モード | 動作 |
|------|----------|
| `smart`（既定） | 補助の LLM を使い、フラグが立ったコマンドが本当に危険かどうかを判定します。リスクの低いコマンドは、そのコマンドに限って自動で承認されます。本当に危険なコマンドは拒否され、判断がつかないものはユーザーに確認を求めます。 |
| `manual` | フラグが立ったコマンドはすべて、実行前にユーザーに確認します。CLI では対話式の承認ダイアログを表示し、メッセージングでは承認待ちのリクエストとしてキューに入れます。 |
| `off` | 承認のチェックをすべて省略します。`HERMES_YOLO_MODE=true` と同じです。**慎重に使ってください。** |

スマートモードは、承認疲れを減らすのに特に役立ちます。安全な操作ではエージェントがより自律的に作業でき、それでいて本当に破壊的なコマンドはきちんと止められます。

:::warning
`approvals.mode: off` を設定すると、ターミナルコマンドに対する安全チェックがすべて無効になります。信頼できる、サンドボックス化された環境でだけ使ってください。
:::

### 拒否のサーキットブレーカー {#denial-circuit-breaker}

`approvals.denial_breaker_threshold`（既定は `3`）は、スマート承認の審査役が拒否し続けているコマンドを、エージェントが形を変えて再試行し続けるのを防ぎます。再試行のたびに、審査役の LLM の呼び出しがもう1回分消費されるからです。1つのセッションでこの回数だけ続けて拒否されると、拒否のメッセージは強制停止の指示に格上げされます。この指示は、作業を止めること、ブロックされた操作を報告すること、ユーザーに手動での実行か `/approve` を頼むことをエージェントに求めます。一度でも承認されると回数はリセットされます。`cron_mode`、`single_query_mode`、`unattended_mode`（`deny`）による拒否も、ターンごとに数えられます。この場合は承認する人がいないため、メッセージは、その操作をせずに作業を続け、そのことを報告するようエージェントに指示します。`0` にすると無効になります。

```yaml
approvals:
  denial_breaker_threshold: 3   # 0 disables the breaker
```

### 拒否ルール {#deny-rules}

`approvals.deny` は glob パターンのリストで、一致したターミナルコマンドを無条件にブロックします。`--yolo`、`/yolo`、`mode: off` のもとでも例外はありません。組み込みの絶対禁止リストに対応する、ユーザーが自分で編集できるリストです。

```yaml
approvals:
  deny:
    - "git push --force*"
    - "*curl*|*sh*"
```

パターンは大文字と小文字を区別しない fnmatch の glob で、YAML では引用符で囲む必要があります（引用符なしで先頭に `*` を書くと解析エラーになります）。詳しくは [セキュリティ — 利用者が定義する拒否ルール](/hermes/docs/user-guide/security/#user-defined-deny-rules-approvalsdeny) を参照してください。

### 独自のスマート承認ポリシー {#custom-smart-approval-policy}

`approvals.smart_policy` を使うと、スマート承認の審査役への指示に独自のルールを付け加えられます。設定したテキストは審査役の LLM のシステムプロンプトに追加されます（信頼できる経路で渡され、信頼できないコマンドの文面と同じ場所に置かれることはありません）。そのため、コードを編集しなくても、自分の環境に合わせて判定を厳しくしたり緩めたりできます。

```yaml
approvals:
  smart_policy: |
    Always ESCALATE commands that modify anything under /etc.
    APPROVE docker compose restarts in ~/deploys — they are routine here.
```

## チェックポイント {#checkpoints}

破壊的なファイル操作の前に、ファイルシステムのスナップショットを自動で取ります。詳しくは [チェックポイントと /rollback](/hermes/docs/user-guide/checkpoints-and-rollback/) を参照してください。

```yaml
checkpoints:
  enabled: false                 # Enable automatic checkpoints (also: hermes chat --checkpoints). Default: false (opt-in).
  max_snapshots: 20              # Max checkpoints to keep per directory (default: 20)
```

## 委任 {#delegation}

delegate ツールで起動するサブエージェントの動きを設定します。

```yaml
delegation:
  backend: default                          # Delegation strategy routing each task: "default" = the keys below, or a plugin backend (model_map, profile_routes, ...)
  # backends:                               # Each plugin backend's own settings, keyed by its backend name
  #   model_map:
  #     options: [...]
  # model: "google/gemini-3-flash-preview"  # Override model (empty = inherit parent)
  # provider: "openrouter"                  # Override provider (empty = inherit parent)
  # base_url: "http://localhost:1234/v1"    # Direct OpenAI-compatible endpoint (takes precedence over provider)
  # api_key: "local-key"                    # API key for base_url (omitted = the parent agent's key on the parent's own origin, else the key resolved for that URL)
  # api_mode: ""                            # Wire protocol for base_url: "chat_completions", "codex_responses", or "anthropic_messages". Empty = auto-detect from URL (e.g. /anthropic suffix → anthropic_messages). Set explicitly for non-standard endpoints the heuristic can't detect.
  compression_threshold_tokens: 0          # Optional absolute cap on a subagent's compaction trigger (>= 16000); 0 = off, children use the ratio threshold
  # request_overrides:                      # Per-child request settings sent on every subagent API call (all resolution branches).
  #   extra_body:                           # Merged into the request's extra_body — e.g. OpenRouter routing hints:
  #     provider:
  #       sort: throughput
  max_iterations: null                      # Tool-calling turns per child; null = unlimited (default), same values as agent.max_turns, a positive int caps.
  max_concurrent_children: 10               # Parallel children per batch and concurrent background units (floor 1, no ceiling).
  prefix_stagger_seconds: 0                 # Prompt-cache warm-up for batches: siblings start when their cache group's first child's response starts streaming; N (max 60) only caps that wait, it is not a fixed stagger. 0 = off.
  worktree_isolation: false                 # Give each child its own git worktree branched from HEAD (local backend + git repos only; inspired by Muse Code). See Subagent Delegation → Worktree Isolation.
  max_spawn_depth: 1                        # Delegation tree depth cap (floor 1, no ceiling). 1 = flat (default): parent spawns leaves that cannot delegate. 2 = orchestrator children can spawn leaf grandchildren. 3 = three levels.
  orchestrator_enabled: true                # Global kill switch. When false, every child is a leaf regardless of max_spawn_depth.
  oneshot_max_children: 2                   # Total subagents a one-shot run (hermes chat -q / --oneshot) may spawn; 0 = unlimited. Interactive and gateway sessions are never capped by this.
  resumable_ttl_hours: 48                   # A child stopped by a restart, crash or provider failure stays continuable (delegate_task action=continue) this long, and its worktree is kept from the startup sweep.
  max_resumable: 32                         # Per profile, how many such children keep their worktree pinned; the oldest beyond it loses its pin (the record stays).
  auto_resume: false                        # Opt-in: the gateway resumes children stopped by a limit (at its reset) or a restart/crash, at most twice each, silently (no completion while it waits; see delegate_task list), until you stop it, /stop or /new. Spends tokens unattended. Off = you continue them.
  auto_resume_deadline_minutes: 360         # With auto_resume: give up this long after a child's first stop and send the parent one failure.
  gateway_mode: auto                        # Gateway sessions: auto | inline | background. auto = join children inside the turn (one answer) on a messaging chat whose display.interim_assistant_messages is off. See Subagent Delegation → Messaging chats without interim messages.
```

**委任の戦略（`backend`）:** `delegation.backend` は、各サブエージェントの経路を決める戦略プラグインを選びます。`default` は下のキーに従います（キーが空なら親の経路を使います）。`model_map`（タスクごとに名前付きのモデルを使う）や `profile_routes`（タスクごとに Hermes のエージェントを使う）といったプラグインの戦略は、`delegation.backends.<backend name>` から設定を読みます。プラグインが見つからないか無効になっているバックエンドは、安全側に倒れて止まります。子を別の経路で動かす代わりに、`delegate_task` がそのバックエンド名と直し方（`/delegation default`、または `hermes config set delegation.backend default`）を示したツールエラーを返します。独自の `fallback_providers` を持たないバックエンドの経路は、`delegation.fallback_providers` を使います。詳しくは [サブエージェントへの委任 → 委任の戦略](/hermes/docs/user-guide/features/delegation/#delegation-strategies-delegationbackend) を参照してください。

**サブエージェントの provider:model の上書き:** 既定では、サブエージェントは親エージェントのプロバイダーとモデルを引き継ぎます。`delegation.provider` と `delegation.model` を設定すると、サブエージェントを別の provider:model の組み合わせに振り分けられます。たとえば、メインのエージェントには高価な推論モデルを使わせつつ、範囲の狭いサブタスクには安くて速いモデルを使う、といった使い方ができます。

**サブエージェントのフォールバックチェーン:** `delegation.fallback_providers` を設定すると、ワーカーに専用のチェーンを持たせられます（項目の形はトップレベルのリストと同じです）。プロバイダー、エンドポイント、モデルのいずれかを明示的に固定した子は、このチェーンが宣言されているときだけそれを使います。宣言されていなければ、親エージェントの経路を借りずに、はっきりとエラーを出して失敗します。固定していない子では、この設定がないか `null` のとき、親のチェーンをそのまま引き継ぎます。子のフォールバック（失敗したときの切り替え先）を完全に無効にするには、`delegation:` の下に `fallback_providers: []` を書きます。

**エンドポイントを直接指定する上書き:** カスタムエンドポイントをいちばん素直な方法で使いたいときは、`delegation.base_url`、`delegation.api_key`、`delegation.model` を設定します。こうするとサブエージェントはその OpenAI 互換のエンドポイントへ直接送られ、`delegation.provider` よりこちらが優先されます。`delegation.api_key` を省き、`delegation.provider` でプロバイダーを名前で指定している場合（`custom`/`auto` 以外）、`delegation.base_url` はそのプロバイダーのエンドポイントの上書きとして扱われます（メインのエージェントにとっての `model.base_url` と同じです）。このときサブエージェントは、そのプロバイダー自身のキーを使います（たとえば、token-plan の URL で `provider: xiaomi` を使うなら `XIAOMI_API_KEY`）。親エージェントのキーが使われることはありません。プロバイダーを名前で指定していない場合、`delegation.api_key` を省いて親エージェントのキーを引き継ぐのは、`delegation.base_url` のオリジンが親と同じ（スキーム、ホスト、ポートが同じ）ときだけです。それ以外の URL では、メインのエージェントがそこで使うはずのキーを使います。その URL に対応する `providers:`/`custom_providers` の項目の `api_key`、そのホストに限定した環境変数のキー、組み込みプロバイダー自身の認証情報（Codex、Anthropic）、またはキーの要らないローカルサーバー向けの仮の値 `no-key-required` のいずれかです。`delegation.base_url` と `delegation.api_key` と一緒に `delegation.provider` も設定した場合、優先されるのは明示したエンドポイントとキーですが、そのプロバイダーのリクエスト設定（`custom_providers` の項目にある `extra_body` の上書き）はサブエージェントに引き継がれます。

**子ごとのリクエスト設定（`request_overrides`）:** `delegation.request_overrides` は、サブエージェントが API を呼ぶたびに毎回送るリクエスト設定の dict です。トップレベルのキーは API の引数（kwargs）です（例: `service_tier`）。サブの dict として `extra_body` を書くと、リクエストの `extra_body` にマージされます。この設定は、接続先を決める**3つすべての**分岐（`base_url` の直接指定、名前で指定した `provider`、親からそのまま継承する場合）で使われるので、どの場合でも必ず効きます。優先順位: 明示した `request_overrides` の値は、実行時に決まった上書きや親から来た上書きの**上から**マージされます。トップレベルでは明示したキーが勝ち、`extra_body` は1階層だけ深くマージされます。そのため、実行時の `extra_body` のキー（たとえば、あるプロバイダーに設定された `thinking: {type: disabled}` という性格づけ）は、同じキーを定義し直さない限り残ります。代表的な使い方は、委任した子に OpenRouter のルーティングのヒントを渡すことです。

```yaml
delegation:
  model: "deepseek/deepseek-v4-flash-0731"
  base_url: "https://openrouter.ai/api/v1"
  api_key: "sk-or-..."
  request_overrides:
    extra_body:
      provider:
        sort: throughput   # route children to the fastest OpenRouter provider
```
**送信形式（`api_mode`）:** Hermes は `delegation.base_url` から送信形式を自動で判別します（例: パスが `/anthropic` で終わるなら `anthropic_messages`。Codex、Anthropic のネイティブ API、Kimi-coding のホスト名は、これまでどおりの判別を使います）。この判別規則では分類できないエンドポイント（たとえば Azure AI Foundry、MiniMax、Zhipu GLM、Anthropic 形式のバックエンドの前に置いた LiteLLM のプロキシ）では、`delegation.api_mode` に `chat_completions`、`codex_responses`、`anthropic_messages` のいずれかを明示的に設定します。空のまま（既定）にしておくと、自動判別が使われます。

委任のプロバイダーは、CLI やゲートウェイの起動時と同じ方法で認証情報を解決します。設定済みのプロバイダーはすべて使えます（`openrouter`、`nous`、`zai`、`kimi-coding`、`minimax`、`minimax-cn`）。プロバイダーを設定すると、正しい base URL、API キー、API モードが自動で決まるので、認証情報を手作業でつなぎ込む必要はありません。

**優先順位:** 設定の `delegation.base_url` → 設定の `delegation.provider` → 親のプロバイダー（継承）。設定の `delegation.model` → 親のモデル（継承）。`provider` を書かずに `model` だけを設定すると、親の認証情報はそのままで、モデル名だけが変わります（OpenRouter のように、同じプロバイダーの中でモデルを切り替えたいときに便利です）。

**単発実行:** 1回で終わる `hermes chat -q` / `--oneshot` のセッションには、委任の結果を受け取るあとのターンも、学んだことを生かすあとのセッションもありません。そのため、使う機能を絞って動きます。システムプロンプトのスキルの節は、作業の進め方に関するスキルではなく、分野の知識に関するスキルだけを読み込むよう求めます（`skill_manage` は引き続き使えるので、その実行でもスキルを書けます）。さらに `oneshot_max_children` が、その実行で起動できるサブエージェントの合計数を制限します（既定は `2`、`0` なら無制限）。バッチの数が残りの枠を超えると、そのバッチの子は1つも起動しません。エラーで残りの枠数を伝えるので、エージェントは小さくしたバッチを要求し直せます。枠がなくなったあとは、エージェントが委任せず自分で作業を終えます。単発実行には途中で答えたり方向を変えたりする人もいないので、`clarify` ツールを外し、システムプロンプトにある「ターンの途中で方向を変える」ことについての注意書きも外して動きます。さらに `delegate_task` のスキーマから、動いている子を操作するための引数（`action` の list/steer/stop、`subagent_id`、`message`）を除きます。子はその呼び出しの中で終わるまで待ち合わせるので、操作すべき動作中の子が存在することはないからです。

**幅と深さ:** `max_concurrent_children` は、1回のバッチで並列に動かすサブエージェントの数の上限です（既定は `10`。最小は1で、最大はありません）。モデルがこの上限より長い `tasks` 配列を渡すと、`delegate_task` は黙って切り詰めるのではなく、上限を説明するツールのエラーを返します。`max_spawn_depth` は委任のツリーの深さを決めます（最小は1で、最大はありません）。既定の `1` では、委任は平らです。子は孫を起動できません。`2` に上げると子が末端（leaf）の孫を起動でき、`3` にすると3階層のツリーになります。どの子が委任できるかは、実行時に深さから決まります（`delegate_task` に `role` 引数はありません）。`orchestrator_enabled: false` にすると、それに関係なく、すべての子が末端になります。費用は掛け算で増えます。`max_spawn_depth: 3` と `max_concurrent_children: 3` の組み合わせなら、ツリーは 3×3×3 = 27 の末端エージェントが同時に動くところまで広がります。使い方のパターンは [サブエージェントへの委任 → 深さの上限と入れ子の取りまとめ](/hermes/docs/user-guide/features/delegation/#depth-limit-and-nested-orchestration) を参照してください。

**子プロセスの通知:** サブエージェントが起動したバックグラウンドプロセスの完了通知と監視通知は、親の会話に送られますが、既定では親の側で**抑制されます**。成果物は、子がまとめた結果だからです。これらの通知も届けるには（どのサブエージェントからのものかを添えて届きます）、`delegation.surface_child_process_notifications: true` を設定します。委任の結果そのものが抑制されることはありません。[サブエージェントへの委任 → 子のバックグラウンドプロセスの通知](/hermes/docs/user-guide/features/delegation/#child-background-process-notifications) を参照してください。

**バッチでのプロンプトキャッシュの温め:** 1つの `tasks` バッチに含まれる子どうしは、同じツールと同じシステムプロンプトの骨組みを送ります。違うのは最初のユーザーメッセージだけです（そこに各タスクの `context` と目標が入ります）。一斉に起動すると、どの子の最初のリクエストもプロバイダーのプロンプトキャッシュに当たらず、共通の先頭部分の料金を丸ごと払うことになります。`prefix_stagger_seconds: N` を設定すると、バッチはキャッシュを共有するグループに分かれます。同じグループになるのは、プロバイダー、エンドポイント、モデル、API モード、プロファイル、認証情報、システムプロンプト、ツール名が同じ子です（起動の順番を決めるための目安で、2つのリクエストが同じキャッシュの項目に当たることを保証するものではありません）。トークンを発行する方式の認証情報（`key_cmd`、MiniMax の OAuth）は、トークンを発行せず、変わらない識別情報（コマンド、またはプロファイルの MiniMax ログイン）で比べます。それ以外の呼び出し型の認証情報では、同じものを持つ子だけがグループになります。認証情報のプールに複数の項目がある子は、どのキーを使うかが起動時に初めて決まるため、どのグループにも入りません。各グループの最初の子はすぐに起動し、そのグループの残りの子は、最初の子の応答がストリーミングで返り始めるとき（その時点で、最初の子のリクエストがキャッシュに書き込まれています）、最初の子が終わるとき、N 秒たったときのうち、いちばん早いときまで待ちます。各グループが待つのは自分のグループの最初の子だけです。そのため、モデルの違う2つのグループは同時に起動し、最初のタスクがキャッシュを使わない場合でも、ほかのタスクの待ち合わせが無効になることはなくなりました。別のプロファイルの子が、このプロファイルの子を待つこともありません。N はこの1回の待ち時間の上限で、子と子の起動の間隔ではありません。N がいくつであっても、後続の子は通常、グループの最初の子から最初のトークンが返ってくるまでの時間（time-to-first-token）ほど遅れて起動します。Hermes がプロンプトキャッシュを使わない経路（Anthropic 以外のほとんどのモデル）と、子が1つだけのグループは、待たずに起動します。タスクが1つだけの単位（たとえば `independent_completions` を使うとき）は待つことがありません。リクエストの内容は変わらず、開始の時刻がずれるだけです。既定ではオフ（`0`）です。

## 確認の質問（clarify） {#clarify}

Hermes が確認の質問への返答をどれだけ待つかを設定します。1つの値ですべての画面に効きます（従来の CLI のモーダル、TUI や Desktop のカード、メッセージングゲートウェイ）。正式なキーは `agent.clarify_timeout` です（既定は `90` 秒。`0` 以下なら無制限）。旧来のトップレベルの `clarify.timeout` も、明示的に設定されていれば今も使われます。

```yaml
agent:
  clarify_timeout: 90          # Seconds to wait for user clarification response (0 or less = unlimited)
```

時間切れになると、エージェントは `"outcome": "timed_out"` を受け取って待機を解き（ユーザーがすでに確定した回答は残ります）、自分の判断で作業を続けます。メッセージングプラットフォームでは、回答の代わりに別のメッセージを送ると、その時点で質問は取り消され、エージェントはそのメッセージを受けて作業を続けます。確認の質問が、ツール全般に共通する1回ごとの期限（`timeouts.tools.sequential_call`）で打ち切られることはありません。待ち時間を区切るのは `agent.clarify_timeout` だけです。

## コンテキストファイル（SOUL.md、AGENTS.md） {#context-files-soulmd-agentsmd}

Hermes は、範囲の異なる2種類のコンテキストを使います。

| ファイル | 役割 | 範囲 |
|------|---------|-------|
| `SOUL.md` | **エージェントの中心となる人格** — エージェントが何者かを定めます（システムプロンプトのスロット #1） | `~/.hermes/SOUL.md` または `$HERMES_HOME/SOUL.md` |
| `.hermes.md` / `HERMES.md` | プロジェクト固有の指示（最優先） | git のルートまでさかのぼって探す |
| `AGENTS.md` | プロジェクト固有の指示、コーディング規約 | ディレクトリを再帰的にたどる |
| `CLAUDE.md` | Claude Code のコンテキストファイル（これも検出） | 作業ディレクトリのみ |
| `.cursorrules` | Cursor IDE のルール（これも検出） | 作業ディレクトリのみ |
| `.cursor/rules/*.mdc` | Cursor のルールファイル（これも検出） | 作業ディレクトリのみ |

- **SOUL.md** は、エージェントの中心となる人格です。システムプロンプトのスロット #1 を占め、組み込みの既定の人格を完全に置き換えます。これを編集すれば、エージェントがどんな存在かを思いどおりに作り込めます。
- SOUL.md がない、空である、または読み込めない場合、Hermes は組み込みの既定の人格に切り替えます。
- **プロジェクトのコンテキストファイルには優先順位があります**。読み込まれるのは1種類だけで、最初に見つかったものが使われます。順番は `.hermes.md` → `AGENTS.md` → `CLAUDE.md` → `.cursorrules` です。SOUL.md はこれとは別に、常に読み込まれます。
- **AGENTS.md** は階層をなします。サブディレクトリにも AGENTS.md があれば、すべてがまとめて使われます。
- 既定の `SOUL.md` がまだなければ、Hermes が自動で用意します。
- 読み込まれるコンテキストファイルは、どれも `context_file_max_chars` 文字（既定は20,000）が上限で、超えた分は賢く切り詰められます。

関連ページ:
- [人格と SOUL.md](/hermes/docs/user-guide/features/personality/)
- [コンテキストファイル](/hermes/docs/user-guide/features/context-files/)

## 作業ディレクトリ {#working-directory}

| 状況 | 既定値 |
|---------|---------|
| **CLI（`hermes`）** | コマンドを実行した現在のディレクトリ |
| **メッセージングゲートウェイ** | `~/.hermes/config.yaml` の `terminal.cwd`。未設定ならホームディレクトリ `~` |
| **Docker / Singularity / Modal / SSH** | コンテナまたはリモートマシン内の、ユーザーのホームディレクトリ |

作業ディレクトリを上書きするには、次のように設定します。
```yaml
# In ~/.hermes/config.yaml:
terminal:
  cwd: /home/myuser/projects
```

`~/.hermes/.env` に `MESSAGING_CWD` や `TERMINAL_CWD` を直接書く方法は、互換性のために残された旧来のフォールバックです。新しく設定するときは `terminal.cwd` を使ってください。

## ネットワーク {#network}

外向きの HTTP 通信がうまくつながらないときの回避策です。

```yaml
network:
  force_ipv4: false   # Force IPv4 for outbound connections (default: false)
```

`force_ipv4` — IPv6 が壊れている、または IPv6 で外に届かないサーバーでは、Python が AAAA レコードを先に引き、IPv4 に切り替えるまで TCP のタイムアウトいっぱい止まってしまうことがあります。Hermes は、自分が張る外向きの接続すべてで、すでに IPv6 と IPv4 を競わせています（Happy Eyeballs、RFC 8305: IPv4 の接続試行は IPv6 の250ミリ秒後に始まり、先につながったほうが使われます）。そのため、経路は告知されているのに実際には通信が届かない IPv6 があっても、待たされるのはタイムアウト全体ではなく、1接続あたりおよそ4分の1秒で済みます。これは HTTP だけでなく、ゲートウェイの WebSocket 接続（リレーのコネクター、プラットフォームアダプター）にも当てはまります。これを `true` にするのは、IPv6 をまったく使わず、最初から IPv4 で接続したいときだけにしてください。`hermes doctor` は `IPv6 route` のチェックを実行し、使えない IPv6 の経路を見つけると、この設定を案内します。

## オンボーディング {#onboarding}

初めて使うときに出るオンボーディングのヒントと、最初のメッセージで出す提案の設定です。

```yaml
onboarding:
  profile_build: "ask"   # "ask" (default) | "off"
  seen: {}               # internal latch — leave empty
  run: null              # desktop first-run onboarding: null (fresh install) | true | false
  step: null             # internal setup-guide progress: preferences | model | null
```

- `profile_build` — いちばん最初のメッセージで出す提案を決めます。対象は TUI、デスクトップアプリ、メッセージングのダイレクトメッセージです（グループチャットでは出しません）。`"ask"`（既定）は、ユーザープロファイルの作成を提案します。この提案は**ユーザーが明示的に受け入れたときだけ進み、同意が前提です**。エージェントは何かを調べる前に必ず尋ね、接続済みのアカウントを黙って読むことはなく、確認できた事実はユーザーメモリに保存します。`"off"` が止めるのは提案だけで、エージェントは簡単な自己紹介をします。この提案が出るのは、1つのエージェントにつき多くても1回です。
- `seen` — 内部の状態です。Hermes は表示したヒントを1つずつここに記録し、二度と出さないようにします。最初のメッセージで出す提案も、一度表示されるとここに記録されます。手で編集しないでください。すべてのヒントをもう一度見たいときは、`onboarding` セクションを丸ごと消します。
- `run` — デスクトップアプリが次に起動したときに、初回のセットアップを開くかどうかです。**Redesigned interface** を有効にしている場合はセッションを使わないガイドを、そうでなければ従来のオンボーディング用チャットを開きます。設定していなければ、新しくインストールしたとき（セッションもエージェントもまだ無いとき）だけ開きます。Hermes は、オンボーディングが始まると `true` を、終わるか飛ばされると `false` を書き込みます。アプリがどのエージェントで動いていても、この値は常に既定のエージェントの `config.yaml` に置かれます。自動のセットアップを出したくなければ `false` にしてください。管理された環境へのインストールでは、この値を `false` に固定して、手動でやり直すこともできないようにできます。
- `step` — セッションを使わないガイドを、どこから再開するかを示す内部の位置です。完了するか飛ばすと消えます。手で編集せず、アプリに任せてください。

## Webapp {#webapp}

ゲートウェイは、[デスクトップのワークスペースをブラウザで](/hermes/docs/user-guide/desktop/#use-the-desktop-workspace-from-a-browser)使うための画面を、専用の HTTP/WebSocket の待ち受け口で配信できます。`hermes webapp` を実行すると自動で有効になります。`config.yaml` を直接編集した場合は、変更を反映させるためにゲートウェイを再起動してください（`hermes gateway restart`）。

```yaml
webapp:
  enabled: false     # true: the gateway serves the Webapp (set automatically by `hermes webapp`)
  isolate_listener: false  # Linux, fixed 127.0.0.1 port only
  host: 127.0.0.1    # 127.0.0.1, ::1, localhost, 0.0.0.0, ::, or one IP of this machine (remote binds require sign-in)
  port: 9120         # fixed port so browser URLs stay stable across gateway restarts
  public_url: ""     # external https:// URL served by a reverse proxy or tunnel (always requires sign-in)
```

- `enabled` — Webapp の待ち受け口のオンとオフを切り替えます。`hermes webapp` はこの値を自動で `true` にします。手で編集した場合は、`hermes gateway restart` のあとに反映されます。
- `isolate_listener` — Linux で `host: 127.0.0.1` とし、ポートを固定している場合に、新しい接続を別のプロセスで受け付けます。有効にしたら、アイドル状態のときにゲートウェイを一度再起動してください。その後は `hermes gateway restart --listener-only` で、そのプロセスだけを入れ替えられます。開いている接続、ターン、ジョブは、同じゲートウェイに残ります。待ち受けのソケットを持つのは動作中のリスナーだけです。リスナーが落ちると、ゲートウェイが代わりを起動してポートを確保し直すまで、新しい接続は拒否されます。この機能は、ゲートウェイのコードを読み込み直すものでも、ゲートウェイ自体が落ちた場合に備えるものでもありません。
  - 通常のソース更新は、分離されたゲートウェイを検出すると、その作業が終わるのを待ちます。一時停止を確認できない場合や待ち時間が過ぎた場合は、チェックアウトを動かす前に更新を中止します。アイドル状態のときにやり直してください。`--force` は作業を中断させることがあり、`--no-gateway-restart` は一時停止を行いません。
- `host` — ゲートウェイがどのネットワークインターフェースで待ち受けるかを決めます。
  - **ループバック（`127.0.0.1`、`::1`、`localhost`）:** このマシンからしかつながりません。`public_url` を設定していない限り、サインイン用プロバイダーは要りません。
  - **すべてのインターフェース（`0.0.0.0` か `::`）:** ほかのマシンからもつながるようになり、[Webapp のサインイン用プロバイダー](/hermes/docs/user-guide/features/webapp-auth/)（`hermes webapp register` か `hermes webapp password`）が必要になります。プロバイダーが無いと、ゲートウェイはネイティブのクライアント向けにだけ動き続け、その理由は `hermes webapp --status` が説明します。Docker のコンテナの中では、必ず `0.0.0.0` を使ってください（[Docker → Webapp を動かす](/hermes/docs/user-guide/docker/#running-the-webapp)）。
  - **このマシンの IP を1つ（LAN や Tailscale のアドレス。例: `192.168.1.20` や `100.101.102.103`。IPv4 でも IPv6 でもかまいません）:** そのアドレスで、同じサインインのゲートの後ろに Webapp を配信します。あわせて同じポートでループバック（`127.0.0.1` か `::1`）の待ち受け口も開くので、手元の CLI、TUI、Desktop のクライアントは引き続き使えます。その IP がこのマシンのどのインターフェースにも割り当てられていないとき、またはループバックのポートがほかで使われているときは、Webapp は止まったままになり、その理由を `hermes webapp --status` が伝えます。Nous のサインインが別のアドレス向けに登録されていた場合（`hermes webapp register` か **Web Access → Start**）は、このアドレスではサインインを完了できないと `hermes webapp` が警告します。
  - **受け付けないアドレス:** ホスト名、標準以外のループバック（`127.0.0.2`）、ブロードキャスト・マルチキャスト・予約済みの範囲（`255.255.255.255`、`224.0.0.1`、`240.0.0.1`、`0.0.0.x`）、IPv6 のリンクローカル（`fe80::1`、`fe80::1%eth0`）、IPv4 射影 IPv6 アドレスでは、Webapp は止まったままです。使えるのは、インターフェースのユニキャストアドレスだけです（IPv4 のリンクローカル `169.254.x.x` は使えます）。
- `port` — 既定は `9120` です。専用のゲートウェイを持つ単独のエージェントには、専用のポートが必要です。未設定のときは **Settings → Machines → Web access → Start** が `9120` より大きい最初の空きポートを選んでここに保存し、明示的に設定した値を上書きすることはありません。ポートがすでに使われている場合、ゲートウェイはネイティブのクライアント向けにだけ配信し、ブラウザのセッション用の認証情報を作り直し（そのため、ポートが空いたら、開いていたタブのために `hermes webapp` を実行する必要があります）、その衝突を `hermes webapp --status` で報告します。
- `public_url` — リバースプロキシやトンネルが配信する（`host:port` へ転送する）、外部の `http://` か `https://` のアドレスです。設定すると、`host` がループバックでも Webapp のサインインのゲートが有効になり、そのホスト名が許可する `Host`/`Origin` の一覧に加わり、OAuth のコールバックのベース URL（`<public_url>/auth/callback`）が決まります。認証情報、クエリ文字列、フラグメントを含む値は受け付けません。`dashboard.public_url` は非推奨の `hermes dashboard` にだけ使われ、ここでは無視されます。一方、`dashboard.trusted_proxies` は*使われる*ので、Webapp はループバック以外にあるプロキシからの `X-Forwarded-*` ヘッダーを信頼します（[Docker → トンネルやリバースプロキシの後ろに置く](/hermes/docs/user-guide/docker/#webapp-behind-a-proxy)）。

サインインは、`host` がループバック以外のとき、または `public_url` を設定したときに必ず有効になります。ゲートの後ろでは、`hermes webapp` は Webapp のアドレスを直接開きます（一度だけ使える起動用のリンクを使うのは、認証のないループバックで待ち受けるときだけです）。手元のネイティブのクライアント（CLI、TUI、デスクトップアプリ）は、ゲートウェイのローカルのソケットを通じて接続するので、ブラウザでのサインインは経由しません。

### ネイティブのクライアント用の待ち受けポート {#native-clients-listener-port}

Webapp がオフのとき（またはそのリスナーを起動できないとき）、ゲートウェイは `127.0.0.1` の一時的なポートで、専用のリスナーを使って CLI、TUI、Desktop に応答します。SSH の `PermitOpen` の規則や、決まったループバックのポートだけを許可する OS のサンドボックス（macOS の `sandbox-exec`、ポートの許可リストを使うネットワーク名前空間）を通して接続するには、このポートを固定します。

```yaml
gateway:
  api_port: 8098     # absent, null, 0, "0" or "" = ephemeral (default); 1-65535 pins the private listener
```

固定するポートは空いている必要があります。別のプロセスが使っているポートを指定すると、ほかのバインドと同じく起動に失敗します。`webapp.port` とは別のポートを使ってください（そちらはこの設定の影響を受けません）。ポートとして正しくない値（数値でない文字列、展開されていない `${VAR}`、`false`、小数、1〜65535 の範囲外の数値）の場合、ゲートウェイは `gateway.api_port` を示すエラーを出して起動を中止します（終了ステータスは 78 で、生成されたサービスのユニットはこの場合に再起動しません）。値の確認は、`--replace` が動作中のゲートウェイを止める前に行われます。変更したら、ゲートウェイを再起動してください。

これらの設定は、常にそのエージェントを配信しているゲートウェイの設定から読まれます。多重化されたエージェントでは既定のエージェントの `config.yaml` から、単独で動くエージェントではそのエージェント自身の `config.yaml` から読まれます。

## ダッシュボード {#dashboard}

非推奨になった [Web ダッシュボード](/hermes/docs/user-guide/features/web-dashboard/) の設定と、ゲートウェイの [Webapp](#webapp) も使う共通の認証プロバイダーの設定です。Webapp のサインインの設定手順の全体（`hermes webapp register`、`hermes webapp password`、OAuth、OIDC、`dashboard.trusted_proxies`）は [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) を参照してください。ここでは `config.yaml` での書き方を示します。

```yaml
dashboard:
  theme: "default"            # "default" | "midnight" | "ember" | "mono" | "cyberpunk" | "rose"
  show_token_analytics: false # Re-enable the (local-estimate-only) token analytics surfaces
  public_url: ""              # Legacy dashboard-only public URL (env: HERMES_DASHBOARD_PUBLIC_URL); Webapp uses webapp.public_url
  trusted_proxies: []         # Proxy IPs/CIDRs allowed to supply X-Forwarded-* headers (shared with Webapp)
  oauth:                      # Portal / self-hosted OIDC gate (or run `hermes webapp register`)
    client_id: ""             # agent:{instance_id} — Portal provisions this
    portal_url: ""            # blank → plugin default (production Portal)
  basic_auth:                 # Self-hosted username/password gate (set with `hermes webapp password`)
    username: ""              # blank → plugin no-op
    password_hash: ""         # scrypt$... (preferred — no plaintext at rest)
    password: ""              # plaintext fallback (hashed in-memory at load)
    secret: ""                # token-signing key; blank → random per-process
    session_ttl_seconds: 0    # 0 → plugin default (12h)
  drain_auth:                 # Drain-control service-credential gate (dashboard_auth/drain plugin)
    scope: "drain"            # capability label on the verified principal
    min_secret_chars: 43      # entropy bar (url-safe-b64 chars; 43 ≈ 256 bits)
  ws_ping_interval: 20.0      # Non-loopback WebSocket keepalive ping interval (seconds); null or 0 = off
  ws_ping_timeout: 20.0       # Non-loopback WebSocket keepalive pong timeout (seconds); null or 0 = off
  replay_coalesce_deltas: true # Reconnect replay keeps one entry per streamed block, not per token
  ws_orphan_reap_grace_s: 20.0 # Grace before a WS-detached session is reaped (seconds)
  ssh_isolated_idle_grace_s: 900.0 # Desktop-over-SSH backend exits after this long with no client and no running turn
  ws_orphan_activity_stale_s: 600.0 # Activity idle bound before a detached RUNNING turn is interrupted (seconds)
  startup_orphan_sweep: true  # Close session rows orphaned by a dead gateway process at boot
  sessions: gateway           # gateway (default) | legacy: who runs a standalone serve/dashboard's chats
```

- `theme` — ダッシュボードの見た目のテーマです。
- `sessions` — `gateway`（既定値です。キーがない場合や空の場合もこれになります）にすると、単独で動く `hermes serve` / `hermes dashboard` が受け取ったチャットを、それぞれ同じエージェントのゲートウェイに引き渡します。ゲートウェイが動いていなければ起動します。このゲートウェイは、そのエージェントのスケジュールされたジョブとメッセージングプラットフォームも動かし、そうした仕事がある場合はダッシュボードを終了したあとも動き続けます。`legacy`（または `false` / `off` / `no`）にすると従来の動きのままで、serve が自分のプロセスの中でチャットを実行し、ゲートウェイは起動しません。それ以外の値も `legacy` として扱います。この値は serve の起動時に1回だけ読み込まれます。[ダッシュボードのチャットはゲートウェイで動く](/hermes/docs/user-guide/features/web-dashboard/#dashboard-chats-run-in-the-gateway-dashboardsessions)を参照してください。
- `show_token_analytics` — 既定ではオフです。Analytics ページやトークン数の数字は、**手元で見積もった下限の値**です（補助モデルの呼び出し、再試行、フォールバック、キャッシュへの書き込みは含みません）。そのため、プロバイダーの請求額よりずっと低く出ることがあります。請求額ではないと理解したうえでのみ `true` にしてください。
- `public_url` — `hermes dashboard` / `hermes serve` だけに使われる旧来の設定です。ゲートウェイの Webapp は代わりに `webapp.public_url` を読み、`dashboard.public_url` は無視します。
- `trusted_proxies` — `X-Forwarded-Proto` と `X-Forwarded-For` を渡してよい IP アドレス、または範囲を限った CIDR ネットワークです。ループバックは設定しなくても信頼されます。TLS のリバースプロキシが別のコンテナやホストから接続してくる場合に設定します。できるだけプロキシの正確な IP を指定し、アドレスが変わる場合にだけ、小さな専用ネットワークを使ってください。ワイルドカードと `/0` のネットワークは受け付けません。ゲートウェイの [Webapp](#webapp) の待ち受け口も、同じリストを読みます。
- `oauth` / `basic_auth` / `drain_auth` — 同梱のサインイン用プラグインが読む、認証プロバイダーの設定です。対話的なサインインを設定するには、`hermes webapp register` か `hermes webapp password` を使います。drain のシークレット自体は、環境変数 `HERMES_DASHBOARD_DRAIN_SECRET` で渡します。認証の設定手順の全体は [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) を参照してください。
- `ws_ping_interval` / `ws_ping_timeout` — ループバック以外のアドレスで待ち受けるときの WebSocket のキープアライブです。単独で動く `hermes serve` / `hermes dashboard` の待ち受け口と、ゲートウェイの [Webapp](#webapp) の待ち受け口の両方で使われます（ループバックの接続では ping を送りません）。OS に一時停止されたクライアント（バックグラウンドに回したデスクトップアプリや、スリープ中のノートパソコン）は pong を返さないため、以前は pong が1回返らなかっただけで、`interval + timeout`（既定値では40秒）でソケットが切られていました。現在は、pong が1回返らなくても判断を保留し、**2回続けて**返らなかったとき（`interval + 2 × timeout`、既定値では60秒）に初めて接続を失敗として扱います。そのため、その間に復帰したクライアントはソケットを保てます。2回まで待つのは `interval + 2 × timeout` が100秒以下に収まるときだけなので、片側だけ切れた接続は、Cloudflare Tunnel のおよそ100秒のアイドル上限より先に見つけられます。それより間隔の長い設定では、1回の周期で判断するままです。本当に遠くにあるクライアント（Tailscale、遠くへのトンネル）には、`ws_ping_interval: 60` と `ws_ping_timeout: 40` をおすすめします。1回の周期が100秒になり、それでもプロキシの上限より先に検出できます。`0.0.0.0` で待ち受けていても手元のクライアントしか接続しない場合は、どちらかのキーを `null` か `0` にすると、サーバーからの ping を完全に止められます（手元のクライアントが落ちたときは、その TCP 接続が閉じられます）。2回まで待つ仕組みには、既定の WebSocket の通信方式が独自のキープアライブを持つ uvicorn が必要です。古い uvicorn では、サーバーが警告を1回ログに出し、1回で切る動作のままになります。
- `replay_coalesce_deltas`（既定は `true`）— 再接続した Desktop、ダッシュボード、TUI のクライアントは、受け取り損ねたイベントをサーバーに要求します。サーバーは、セッションごとに512件分あるバッファからそれを返します。1つのテキストブロックの連続した断片は、まとめて1件として扱われます（1つのエージェントターミナルの出力の場合は、ひと続きにつき最大 4 KiB までを1件とし、超えた分は古い断片を捨てずに別の件に分けます）。そのため、クライアントはそのブロックで受け取り損ねた内容のすべてを1つの断片でまとめて受け取れ、長い返信でも、その冒頭が自分自身の続きによってバッファから押し出されることはありません。`false` にすると、ストリーミングされたトークンが1つずつ別の件になります。この場合、長い返信の途中で切断されたクライアントには、バッファに残っている範囲が途中で切れていることが伝えられ、クライアントは会話の記録を読み込み直します。この値は `hermes serve` やゲートウェイの待ち受け口の起動時に読み込まれるので、変更を反映するには再起動してください。
- `ssh_isolated_idle_grace_s`（既定は `900`）— SSH 経由でつなぐ、Desktop が管理する `hermes serve --isolated` のバックエンドは、わざと SSH セッションから切り離してあります。接続の途中でノートパソコンがスリープしても、バックエンドが止まらないようにするためです。以前は、スリープ中に画面を点けずに一時復帰（dark wake）して再接続するたびに、`state.db` を握ったままのバックエンドが1つずつ増えていました。現在は、クライアントの WebSocket がこの時間ずっと1つも接続されておらず、エージェントのターンも動いていなければ、バックエンドは自分で終了します（ターンが動いていれば生き続けます。ターンの状態が読み取れない場合も生き続けます）。ノートパソコンがスリープしたあとも、切り離されたバックエンドに長い作業を終わらせたい場合は、大きな値にしてください。こうしたバックエンドは、片側だけ切れたトンネルに気づけるように、間隔の長い WebSocket の ping（60秒ごと、タイムアウト10分）も送ります。この待ち時間とは別に、リモートのホスト上にある Desktop の所有ロックが、同じ接続からあとで起動された新しいバックエンドを指すようになった時点で、古いバックエンドは（ターンとターンの合間に）終了します。そのため、再接続が立て続けに起きても、切り離されたバックエンドが積み重なることはありません。これは POSIX の SSH ホストにも、ネイティブの Windows の SSH ホストにも当てはまります。
- `ws_orphan_reap_grace_s` — WebSocket から切り離されたセッションを、孤立セッションの回収処理が片づけるまでの猶予時間です。クライアントの再接続に時間がかかる場合は、キープアライブの値と一緒に上げてください。定期的なセッションの保守処理も、閉じたソケットの後片付けを最後まで済ませ、なくなった孤立タイマーを張り直します。そのため、最初の後片付けやタイマーが失われたというだけの理由で、切り離されたチャットが所有権のリース（占有権）を持ち続けることはありません。再接続すると、このタイマーは取り消されます。進行中の委任の作業と、正常に動いているターンは、これまでどおり孤立セッションの回収処理の通常のチェックで守られます。（`HERMES_TUI_WS_ORPHAN_REAP_GRACE_S` は、内部向けの上書きとして残っています。）
- `ws_orphan_activity_stale_s`（既定は `600`）— 切り離された**実行中**のターンについて、活動の時計がどれだけ止まっていたら孤立セッションの回収処理が中断するかを決めます。この時計は `agent.turn_liveness` の監視役が見ているものと同じで、API の待ち、ストリームのトークン、ツールのハートビートで進みます。クライアントがいなくても、まだ活発に出力を生み出しているターンは、切り離されたまま最後まで動き続けます。ノートパソコンを閉じても、モバイルアプリをバックグラウンドに回しても、Desktop を更新しても、正常に動いている長いターンが取り消されることはもうありません。中断されるのは、本当に固まってしまったターンだけです。活動の有無に関係なく、猶予時間が過ぎた時点で中断したい場合は `0` にします（以前の動き）。
- `startup_orphan_sweep`（既定は `true`）— 上の WebSocket の孤立タイマーはプロセスの中で動いているので、タイマーが発火する前にゲートウェイが再起動すると（更新、クラッシュ、systemd）、セッションの行が開いたまま永久に残ります。`/resume` やダッシュボードに、実体のない「実行中」の作業が出てしまいます。そこで、ゲートウェイが起動するたびに、stdio の TUI（`entry.main`）でも、Desktop やダッシュボード用の WebSocket サイドカー（`handle_ws`）でも、次の行を `end_reason: startup_orphan_reap` で閉じます。対象は、ソースが `tui` / `desktop` / `subagent` / `unknown`（トークン集計のガードが自分で作らざるをえなかった行）で、開始時刻**と**最新のメッセージの両方がセッションの TTL（`HERMES_TUI_SESSION_TTL_S`、既定は6時間）より古い行です。メッセージングプラットフォームのセッション（Telegram、Discord など）には一切触れません。メモリ上で動いているセッション（すでに再開したクライアントのもの）は対象外で、閉じられたセッションも引き続き再開できます。
