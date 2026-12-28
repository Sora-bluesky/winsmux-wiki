---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "エージェントのコマンド早見表"
description: ""
upstream_path: reference/profile-commands.md
upstream_blob: dcda17db4f12ca02d6bf8b09e128065ec7748fa9
sources:
  - https://hermes-agent.nousresearch.com/docs/reference/profile-commands
---

# エージェントのコマンド早見表 {#profile-commands-reference}

このページでは [Hermes のエージェント](/hermes/docs/user-guide/profiles/) に関わるコマンドをすべて扱います。CLI のコマンド全般については [CLI コマンド早見表](/hermes/docs/reference/cli-commands/) を見てください。

## `hermes profile` {#hermes-profile}

```bash
hermes profile <subcommand>
```

エージェントを管理する親コマンドです。`hermes profile` だけを実行するとヘルプが出ます。

| サブコマンド | 説明 |
|------------|-------------|
| `list` | すべてのエージェントを一覧表示します。 |
| `use` | 使うエージェント（既定のもの）を切り替えます。 |
| `create` | 新しいエージェントを作ります。 |
| `describe` | エージェントの説明文を読む、または設定します（かんばんの割り振りで使われます）。 |
| `delete` | エージェントを削除します。 |
| `show` | エージェントの詳細を表示します。 |
| `alias` | エージェント用のシェルの別名を作り直します。 |
| `rename` | エージェントの名前を変えます。 |
| `export` | エージェントを tar.gz の書庫に書き出します。 |
| `import` | tar.gz の書庫からエージェントを取り込みます。 |
| `install` | git の URL か手元のディレクトリから、配布されたエージェントを入れます。[エージェントの配布](/hermes/docs/user-guide/profile-distributions/) を参照。 |
| `update` | 配布で管理しているエージェントを取得し直し、その内容を当て直します。 |
| `info` | エージェントの配布情報（取得元の URL、コミット、最終更新）を表示します。 |

## `hermes profile list` {#hermes-profile-list}

```bash
hermes profile list
```

すべてのエージェントを一覧表示します。いま使っているエージェントには `*` が付きます。

**例:**

```bash
$ hermes profile list
  default
* work
  dev
  personal
```

オプションはありません。

## `hermes profile use` {#hermes-profile-use}

```bash
hermes profile use <name>
```

`<name>` を、いま使うエージェントにします。これ以降の `hermes` コマンドは（`-p` を付けない限り）このエージェントで動きます。

| 引数 | 説明 |
|----------|-------------|
| `<name>` | 切り替え先のエージェント名。`default` を指定すると元のエージェントに戻ります。 |

**例:**

```bash
hermes profile use work
hermes profile use default
```

## `hermes profile create` {#hermes-profile-create}

```bash
hermes profile create <name> [options]
```

新しいエージェントを作ります。

| 引数 / オプション | 説明 |
|-------------------|-------------|
| `<name>` | 新しいエージェントの名前。ディレクトリ名として使える文字（英数字、ハイフン、アンダースコア）にしてください。 |
| `--clone` | いま使っているエージェントから `config.yaml`、`.env`、`SOUL.md`、スキル、手入れされた `memories/MEMORY.md` / `memories/USER.md`、そして有効な `memory.provider` 自身の設定（`<provider>/` または `<provider>.json`。例: `hindsight/config.json`）をコピーします。セッション、`state.db`、cron ジョブはコピーしません。メッセージングの bot トークンと許可リストは、`--clone-channels` を付けないかぎりコピーされません。 |
| `--clone-all` | いま使っているエージェントからすべて（設定、記憶、スキル、プラグイン）をコピーします。エージェントごとの履歴（セッション、`state.db`、バックアップ、状態のスナップショット、復元ポイント）は除きます。cron ジョブも同じく除かれ、元のエージェントに結びついたまま残ります（複製先が引き継ぐと、同じジョブが二重に走ってしまうためです）。コピー元が既定のエージェントの場合は、そのマシンに固有のローカルモデル関連のディレクトリ（`models/`、`runtimes/`、`node/`）も除きます。`hermes backup` が除外するのと同じディレクトリです。あわせて、`~/.hermes` の直下にあるホスト側の `portal-recovery/` と `lost+found/` も除きます（Hermes Cloud の復旧用スナップショットと、ボリュームの `lost+found/` で、エージェントからは読めないことがよくあります）。 |
| `--clone-from <profile>` | いま使っているエージェントではなく、指定したエージェントから設定・スキル・SOUL をコピーします。`--clone-all` と一緒に使わない限り、`--clone` を指定したのと同じ扱いになります。 |
| `--clone-channels` | コピー元のエージェントのメッセージングのチャンネル（bot トークン、許可リスト、プラットフォームごとの設定欄）もコピーします。1 つの bot トークンを 2 つのエージェントが持つと衝突するため、稼働中の多重化された gateway がコピー元を受け持っている間は拒否されます。[メッセージのチャンネルは複製されません](/hermes/docs/user-guide/profiles/#messaging-channels-are-never-cloned---clone-channels-to-opt-in)を参照。 |
| `--sync-imports` | `--clone` / `--clone-from` と一緒に使います。[`hermes import-agent`](/hermes/docs/user-guide/import-from-other-agents/) の同期用の定義ファイルも引き継ぐので、新しいエージェントも同じ Claude Code / Codex のツリーに登録されたままになります（`hermes -p <name> import-agent --sync`）。コピー元のエージェントから設定が同期されることはありません。 |
| `--isolated-auth` | デフォルトのエージェントのログイン情報（`auth.json`）を共有する代わりに、一度だけコピーします。使い切り型の OAuth ログインはコピーに含まれず、デフォルトのエージェントから読み取ります。ただし、そのプロバイダーの別の資格情報（API キー、Nous の場合はエージェントキー）がコピーに残っているときは別です。名前付きのエージェントから複製する場合、ログイン情報は必ずこの方法でコピーされます。 |
| `--no-credentials` | 起動元のエージェントから API キー、ログイン情報、モデルを一切コピーしません。あとで `<name> setup` を実行してください。コピー元のキーをコピーする `--clone*` とは併用できません。新しいエージェントがまだサインインしていないプロバイダーについては、デフォルトのエージェントのログイン情報を引き続き読み取れます。 |
| `--no-alias` | ラッパースクリプトを作りません。 |
| `--description "<text>"` | このエージェントが得意なことを 1〜2 文で書きます。かんばんの割り振りが、エージェント名だけで推測するのではなく、役割を見てタスクを配るために使います。あとから `hermes profile describe` で足してもかまいません。`<profile_dir>/profile.yaml` に保存されます。 |
| `--no-skills` | 同梱スキルを一つも有効にしていない**空の**エージェントを作ります。エージェントの中に `.no-bundled-skills` の印を書き込むので、以後 `hermes update` を実行しても同梱スキルが入り直すことはありません。また `--clone`、`--clone-from`、`--clone-all`（結局スキルをコピーしてしまう指定）との併用は拒否します。用途を絞った割り振り役のエージェントや、スキルをすべて引き継がせたくない実験用のエージェントに向いています。すでに作ってあるエージェント（既定の `~/.hermes` も含みます）で切り替えるには、`hermes skills opt-out` / `hermes skills opt-in` を使ってください。 |

エージェントを作っても、そのエージェントのディレクトリがターミナルのコマンドの既定の作業場所になるわけではありません。特定のプロジェクトから始めたい場合は、そのエージェントの `config.yaml` で `terminal.cwd` を設定してください。

**例:**

```bash
# Blank profile — needs full setup
hermes profile create mybot

# Clone config only from current profile
hermes profile create work --clone

# Clone everything from current profile
hermes profile create backup --clone-all

# Clone config from a specific profile
hermes profile create work2 --clone-from work

# Clone everything from a specific profile
hermes profile create work2-backup --clone-from work --clone-all
```

## `hermes profile describe` {#hermes-profile-describe}

```bash
hermes profile describe [<name>] [options]
```

エージェントの説明文を読む、または設定します。この説明文は、かんばんの割り振りが、エージェント名から推し量るのではなく、それぞれのエージェントが得意なことを見てタスクを配るために使います。`<profile_dir>/profile.yaml` に保存されるので、再起動しても残り、ゲートウェイとも共有されます。

オプションを付けなければ、いまの説明文（未設定なら `(no description set for '<name>')`）を表示します。

| 引数 / オプション | 説明 |
|-------------------|-------------|
| `<name>` | 説明を付けるエージェント。`--all --auto` を使う場合を除いて必須です。 |
| `--text "<text>"` | 説明文をこの文章そのままに設定します（自分で書く場合）。すでにある説明文は上書きされます。 |
| `--auto` | エージェントに入っているスキル、設定されたモデル、名前をもとに、補助の LLM が 1〜2 文の説明文を自動生成します。使うモデルは `config.yaml` の `auxiliary.profile_describer` で設定します。自動生成された説明文には `description_auto: true` の印が付くので、ダッシュボードで見直しの対象として区別できます。 |
| `--overwrite` | `--auto` と一緒に使うと、自分で書いた説明文も置き換えます（既定では、説明文を明示的に設定したエージェントは飛ばします）。 |
| `--all` | `--auto` と一緒に使うと、説明文のないエージェントをすべて処理します。 |

**例:**

```bash
# Read the current description
hermes profile describe researcher

# Set it explicitly
hermes profile describe researcher --text "Reads source code and writes findings."

# Let the LLM generate one
hermes profile describe researcher --auto

# Fill in descriptions for every profile that doesn't have one
hermes profile describe --all --auto
```

## `hermes profile delete` {#hermes-profile-delete}

```bash
hermes profile delete <name> [options]
```

エージェントを削除し、シェルの別名も取り除きます。

| 引数 / オプション | 説明 |
|-------------------|-------------|
| `<name>` | 削除するエージェント。 |
| `--yes`、`-y` | 確認を飛ばします。 |

**例:**

```bash
hermes profile delete mybot
hermes profile delete mybot --yes
```

:::warning
これは、設定・記憶・セッション・スキルを含むエージェントのディレクトリ全体を完全に削除します。`default` のエージェント（`~/.hermes`）は削除できません。すべて消したい場合は `hermes uninstall` を使ってください。
:::

## `hermes profile show` {#hermes-profile-show}

```bash
hermes profile show <name>
```

エージェントの詳細として、ホームディレクトリ、設定されたモデル、ゲートウェイの状態、スキルの数、設定ファイルの状態を表示します。

ここでのスキルの数（および `hermes profile list` での数）は、その場で数えています。デスクトップアプリとダッシュボードのエージェント一覧は数秒おきに問い合わせる形なので、最後に分かっている数を表示し、裏で数え直します。そのため、起動したばかりのバックエンドでは、最初の裏側の集計が終わるまでエージェントのスキルが一時的に `0` と出ることがあり、入れたばかりのスキルがこれらの一覧に現れるまでには 1 分ほどかかります。

ここに出るのは、そのエージェントの Hermes のホームディレクトリで、ターミナルの作業ディレクトリではありません。ターミナルのコマンドは `terminal.cwd`（ローカルのバックエンドで `cwd: "."` の場合は起動したディレクトリ）から始まります。

| 引数 | 説明 |
|----------|-------------|
| `<name>` | 詳細を見るエージェント。 |

**例:**

```bash
$ hermes profile show work
Profile: work
Path:    ~/.hermes/profiles/work
Model:   anthropic/claude-sonnet-4 (anthropic)
Gateway: stopped
Skills:  12
.env:    exists
SOUL.md: exists
Alias:   ~/.local/bin/work
```

## `hermes profile alias` {#hermes-profile-alias}

```bash
hermes profile alias <name> [options]
```

`~/.local/bin/<name>`（Windows では `<name>.bat`）にあるシェルの別名スクリプトを作り直します。うっかり消してしまったときや、Hermes のインストール先を移したあとに更新したいときに使います。

| 引数 / オプション | 説明 |
|-------------------|-------------|
| `<name>` | 別名を作る、または更新するエージェント。 |
| `--remove` | 作るのではなく、ラッパースクリプトを取り除きます。エージェントが削除されて残った別名も取り除けます。その場合は別名の名前を渡します（`hermes doctor` で一覧を確認できます）。 |
| `--name <alias>` | 別名を自分で決めます（既定はエージェント名）。 |

**例:**

```bash
hermes profile alias work
# Creates/updates ~/.local/bin/work

hermes profile alias work --name mywork
# Creates ~/.local/bin/mywork

hermes profile alias work --remove
# Removes the wrapper script
```

## `hermes profile rename` {#hermes-profile-rename}

```bash
hermes profile rename <old-name> <new-name>
```

エージェントの名前を変えます。ディレクトリとシェルの別名も合わせて更新されます。古い名前で
入れたゲートウェイのサービス（`hermes -p <old-name> gateway install`）は、ゲートウェイが
動いているかどうかにかかわらず削除されます。残しておくと、次のログイン時に古い名前で起動してしまうためです。
`hermes -p <new-name> gateway install` で入れ直してください。Docker イメージの中では、s6 のゲートウェイ枠が
新しい名前へ移ります。

| 引数 | 説明 |
|----------|-------------|
| `<old-name>` | いまのエージェント名。 |
| `<new-name>` | 新しいエージェント名。 |

**例:**

```bash
hermes profile rename mybot assistant
# ~/.hermes/profiles/mybot → ~/.hermes/profiles/assistant
# ~/.local/bin/mybot → ~/.local/bin/assistant
```

名前を変えると、そのエージェントに保存されているセッションと配信の識別情報も新しい名前へ移します。対象はセッションキー
（`agent:<old>:*`）、`sessions.profile_name`、ハートビート、配信の振り分けと配達の記録です。この移し替えは、動いている多重化ゲートウェイが受け持ちます
（振り分けの索引をメモリに持っているためです）。そのため、ゲートウェイが動いているときは CLI がゲートウェイに処理を任せます。エージェントのディレクトリの中にある
作業場所の復元ポイント（`/rollback`）の履歴も新しいパスに付け替えるので、名前を変えたあとも使えます。この手順が失敗したと表示された場合も、
`hermes profile migrate-identity` でやり直せます。

## `hermes profile migrate-identity` {#hermes-profile-migrate-identity}

```bash
hermes profile migrate-identity <old-name> <new-name>
```

名前の変更そのものは終わっているのに、識別情報の移し替えが済んでいない場合にやり直すコマンドです。`hermes profile
rename` が「動いているゲートウェイがセッションの識別情報を移せなかった」と警告したときに使います。ゲートウェイを再起動するか
（再起動するとデータベースから振り分けの索引を読み直すので、移し替えが反映されます）、ゲートウェイを止めてください。保存先を握っているゲートウェイがいなければ、このコマンド自身がデータベースを書き換えます。

移し替えは、まだ `<old>` の名前が残っている行をもとに進むので、`profiles/<old>` が残っている必要はありません。
確認するのは `<new>` だけです。何度実行しても結果は同じで、移し替え済みのときは移すものがないまま成功します。
次の場合は 0 以外の終了コードで終わり、どのデータベースで何のエラーが起きたかを表示します。動いているゲートウェイが移し替えを拒んだとき、
データベースが書き換えを拒んだとき（振り分けの衝突、ロック、2 つのデータベースの片方だけが失敗したとき）です。

**例:**

```bash
hermes profile rename mybot assistant
# ⚠ Profile was renamed, but the live gateway could not migrate session identity (…).
#   Restart the gateway, then run:
#     hermes profile migrate-identity mybot assistant

hermes profile migrate-identity mybot assistant
# ✓ Session/routing identity migrated: mybot → assistant
```

## `hermes profile purge-identity` {#hermes-profile-purge-identity}

```bash
hermes profile purge-identity <name>
```

プロファイルの削除そのものは終わっているのに、識別情報の消去が済んでいない場合にやり直すコマンドです。`hermes profile delete`
が「セッションと配信の識別情報の後始末がまだ終わっていない」と表示したときに使います。ゲートウェイを再起動するか（再起動すると
データベースから振り分けの索引を読み直すので、消去が反映されます）、ゲートウェイを止めてください。保存先を握っているゲートウェイがいなければ、このコマンド自身がデータベースから削除します。

消去は `<name>` だけを手がかりに進むので、エージェントのディレクトリが残っている必要はありません。ただし、同じ名前のエージェントが
また使われている場合は拒否します。識別情報は名前で決まるため、消去すると新しいエージェントの振り分けまで消えてしまうからです。
振り分けのキー（`agent:<name>:*`）、ハートビートの行、そのエージェントの Telegram トピックの結び付けとモードの行は削除します。
`delivery_obligations` の行は消さずに `abandoned` の印を付けるので、配達待ちの状態が黙って失われることはありません。
セッションの行は、この消去では削除しません。このコマンドが片付けるのは識別情報で、履歴ではないからです。会話の記録を削除後も残すかどうかは
`hermes profile delete` で決まります。こちらはエージェント自身の `profiles/<name>/` を、
`state.db` も含めて削除します。何度実行しても結果は同じで、消去済みのときは消すものがないまま成功します。
次の場合は 0 以外の終了コードで終わります。その名前のエージェントがまた使われているとき、動いているゲートウェイが消去を拒んだとき、
データベースが削除を拒んだとき（ロック、または一部だけの失敗）です。

**例:**

```bash
hermes profile delete mybot
# ⚠ Profile was deleted, but the live gateway could not purge its session identity (…).
#   Restart the gateway, then run:
#     hermes profile purge-identity mybot

hermes profile purge-identity mybot
# ✓ Session/routing identity purged: mybot
```

## `hermes profile export` {#hermes-profile-export}

```bash
hermes profile export <name> [options]
```

エージェントを圧縮した tar.gz の書庫として書き出します。持ち運べる控えなので、バックアップにも、別のマシンへ移すのにも、誰かに渡すのにも使えます。`auth.json`、`.env` などの認証情報の保管場所は必ず除かれます。詳しくは[書き出したファイルに含まれるもの](/hermes/docs/user-guide/profile-distributions/#what-an-export-file-contains)を参照してください。

チャットからは [`/backup export`](/hermes/docs/reference/slash-commands/) でも実行でき、デスクトップアプリでは **⌘K → Export agent…**、またはエージェントのタイルの右クリックメニューから使えます。デスクトップからの書き出しでは、`desktop.json`（スキン、ライト／ダークの設定、独自テーマ、レールの色、ウィンドウの配置）も書庫に入ります。

| 引数 / オプション | 説明 |
|-------------------|-------------|
| `<name>` | 書き出すエージェント。 |
| `-o`、`--output <path>` | 出力先のパス。既定は `~/.hermes/profile-exports/<name>-<timestamp>.tar.gz` です（デフォルトの Hermes ホームの下で、今いるディレクトリになることはありません）。そのディレクトリが Git のチェックアウトの中にある場合は、代わりに `~/.hermes-profile-exports/` かユーザーごとの一時ディレクトリを使います。候補がすべてチェックアウトの中にあるときは、エラーを出して拒否します。その場合は `-o` で指定してください。 |

**例:**

```bash
hermes profile export work
# Creates ~/.hermes/profile-exports/work-<timestamp>.tar.gz and prints the path

hermes profile export work -o ./work-2026-03-29.tar.gz
```

書庫に何が入るのか、誰かに渡す前に何を確かめるべきかは、[エージェントをファイルで書き出す・取り込む](/hermes/docs/user-guide/profile-distributions/#export-and-import-a-profile-file) を見てください。

## `hermes profile import` {#hermes-profile-import}

```bash
hermes profile import <archive> [options]
```

tar.gz の書庫から、新しいエージェントとして取り込みます。既存のエージェントを上書きすることはなく、`default`（組み込みの大元のエージェント）としての取り込みもできません。どちらの場合も `--name` を渡してください。名前が既存のコマンドとぶつからなければ、シェルのラッパーも作られます。

チャットからは [`/backup import`](/hermes/docs/reference/slash-commands/) でも実行でき、デスクトップアプリでは **⌘K → Import agent…**、またはエージェントのレールの **+** の横にある取り込みボタンから使えます。デスクトップからの取り込みでは、同梱された `desktop.json`（テーマや配置）も適用され、そのまま新しいエージェントに切り替わります。古いリリースで作られた書庫にはサインイン情報（`auth.json`、MCP のサインイン情報）が入っていることがありますが、これは取り込みません。サインイン情報をコピーすると、2 つのエージェントのどちらかで使えなくなるためです。書庫に入っている `.env` はそのまま残ります。

| 引数 / オプション | 説明 |
|-------------------|-------------|
| `<archive>` | 取り込む tar.gz の書庫のパス。 |
| `--name <name>` | 取り込んだエージェントの名前（既定: 書庫から推測）。 |

**例:**

```bash
hermes profile import ./work-2026-03-29.tar.gz
# Infers profile name from the archive

hermes profile import ./work-2026-03-29.tar.gz --name work-restored
```

## 配布まわりのコマンド {#distribution-commands}

:::tip
**配布は初めてですか？** まずは [エージェントの配布のガイド](/hermes/docs/user-guide/profile-distributions/) を読んでください。なぜ・いつ・どうやるのかを、実例を添えて説明しています。以下の節は、やりたいことが決まっている人向けの淡々とした CLI の説明です。
:::

配布は、エージェントを **git リポジトリ**として公開し、版を管理しながら共有できる形にする仕組みです。受け取った側はコマンド 1 つで導入でき、あとから自分の記憶・セッション・認証情報に触れないまま、その場で更新できます。

`auth.json` と `.env` が配布に含まれることはありません。これらは導入した人のマシンに残ります。

受け取った側の記憶、セッション、認証情報、自分で編集した `.env` は、最初の導入時にも、その後の更新でも常に保たれます。

:::info
エージェントの共有には 2 つのやり方があり、互いを補い合います。`hermes profile export` / `import`（チャットの `/backup export` と `/backup import` も同じ）は**ファイル 1 つ**を作ります。リポジトリも定義ファイルもなく、デスクトップからの書き出しならテーマや配置も一緒に入ります。配布（`install` / `update` / `info`）はエージェントを **git リポジトリ**として公開するので、受け取った側があとから版を上げていけます。バックアップと復元は、書き出したファイルのもう一つの役目です。[エージェントを共有する2つのやり方](/hermes/docs/user-guide/profile-distributions/#two-ways-to-share-a-profile) を参照。
:::

### `hermes profile install` {#hermes-profile-install}

```bash
hermes profile install <source> [--name <name>] [--alias] [--force] [--yes]
```

git の URL か手元のディレクトリから、配布されたエージェントを入れます。

| オプション | 説明 |
|--------|-------------|
| `<source>` | git の URL（`github.com/user/repo`、`https://...`、`git@...`、`ssh://`、`git://`）か、直下に `distribution.yaml` がある手元のディレクトリ。 |
| `--name NAME` | 定義ファイルに書かれたエージェント名を上書きします。 |
| `--alias` | シェルのラッパーも作ります（例: `telemetry` → `hermes -p telemetry`）。 |
| `--force` | 同じ名前のエージェントがあっても上書きします。利用者のデータは保たれます。 |
| `-y`、`--yes` | 定義ファイルを見せて確認する手順を飛ばします。 |

導入時には定義ファイルの内容が表示され、必要な環境変数が並び、定期実行のジョブがあれば注意を出したうえで、確認を求めます。必要な環境変数は `.env.EXAMPLE` に書き出されるので、`.env` にコピーして中身を埋めてください。

**例:**

```bash
# Install from a GitHub repo (shorthand)
hermes profile install github.com/kyle/telemetry-distribution --alias

# Install from a full HTTPS git URL
hermes profile install https://github.com/kyle/telemetry-distribution.git

# Install from SSH
hermes profile install git@github.com:kyle/telemetry-distribution.git

# Install from a local directory during development
hermes profile install ./telemetry/
```

### `hermes profile update` {#hermes-profile-update}

```bash
hermes profile update <name> [--force-config] [--yes]
```

記録されている取得元から配布を取り直し、更新を当てます。配布側が持つファイル（SOUL.md、mcp.json）は上書きされ、配布に同梱されたスキルと cron ジョブは入れ替わります。`skills/` や `cron/` の下に自分で追加したスキルや cron ジョブは、そのまま残ります。利用者のデータ（記憶、セッション、認証情報、.env）には触れません。`skills/`、`cron/`、あるいはスキルのカテゴリのディレクトリがシンボリックリンクになっている場合は、何かを書き込む前に拒否されます。リンクを実体のディレクトリに置き換えてから、もう一度実行してください。

`config.yaml` は、手元での上書き設定を残すため既定では保たれます。配布に同梱された設定に戻したい場合は `--force-config` を渡してください。

### `hermes profile info` {#hermes-profile-info}

```bash
hermes profile info <name>
```

そのエージェントの配布の定義ファイルを表示します。名前、版、必要な Hermes の版、作者、必要な環境変数、取得元の URL やパス、そして最後に `install` または `update` したときの `Installed:` の時刻がわかります。共有されたエージェントを入れる前に何が必要かを確かめたり、「このエージェントは半年前に入れたきり更新していない」と気づいたりするのに便利です。

`hermes profile list` も `Distribution` の列に配布の名前と版を出しますし、`hermes profile show <name>` と `delete <name>` は取得元の URL を見せるので、git リポジトリ由来のエージェントか、手元で作ったものかがひと目でわかります。

### 非公開の配布 {#private-distributions}

非公開の git リポジトリも、追加の設定なしで配布の取得元として使えます。導入時にはいつもの `git` を呼び出すだけなので、シェルにすでに設定してある認証（SSH の鍵、`git credential` の補助、GitHub CLI が保存している HTTPS の認証情報）がそのまま効きます。

```bash
# Uses your SSH key, the same as any other `git clone`
hermes profile install git@github.com:your-org/internal-assistant.git

# Uses your git credential helper
hermes profile install https://github.com/your-org/internal-assistant.git
```

導入の途中で、取得のためにターミナルで認証情報を聞かれた場合は、その問い合わせがそのまま出てきます。同じリポジトリに対して普通に `git clone` するときと同じように認証を用意してから、導入してください。

### 配布の定義ファイル（`distribution.yaml`） {#distribution-manifest-distributionyaml}

どの配布にも、リポジトリの直下に `distribution.yaml` があります。

```yaml
name: telemetry
version: 0.1.0
description: "Compliance monitoring harness"
hermes_requires: ">=0.12.0"
author: "Your Name"
license: "MIT"
env_requires:
  - name: OPENAI_API_KEY
    description: "OpenAI API key"
    required: true
  - name: GRAPHITI_MCP_URL
    description: "Memory graph URL"
    required: false
    default: "http://127.0.0.1:8000/sse"
distribution_owned:   # optional; defaults to SOUL.md, config.yaml,
                      #   mcp.json, skills/, cron/, distribution.yaml
  - SOUL.md
  - skills/compliance/
  - cron/
```

`hermes_requires` では `>=`、`<=`、`==`、`!=`、`>`、`<` と、記号なしの版（`>=` として扱われます）が使えます。いま入っている Hermes の版が条件を満たさない場合は、理由がわかる形で導入が止まります。

`distribution_owned` は任意です。書いた場合は、更新されるのはそこに挙げたパスだけで、エージェント内のそれ以外のものはすべて利用者のものとして残ります。`skills/` や `skills/research/` のようなカテゴリーなど、スキルをまとめたディレクトリーはスキルごとに統合されます。配布物に含まれるスキルは置き換わり、利用者がそこに足したスキルは残ります。作者があとから配布物から外したスキルは、トップレベルの `skills/` と同じく、更新しても残ったままです。省いた場合は、上に書いた既定が使われます。

### 配布を公開する {#publishing-a-distribution}

配布を作るのは、git に push するだけです。

1. エージェントのディレクトリで、少なくとも `name` と `version` を書いた `distribution.yaml` を作ります。
2. git リポジトリを用意し（すでにあるものでもかまいません）、GitHub、GitLab など Hermes が取得できるところへ push します。
3. 受け取る人に `hermes profile install <your-repo-url>` を実行してもらいます。

版を切って配るときは git のタグを使ってください。`HEAD` を取得した人にはいまの状態が届きますし、定義ファイルの `version:` はいつでも上げられます。

## `hermes -p` / `hermes --profile` {#hermes--p--hermes---profile}

```bash
hermes -p <name> <command> [options]
hermes --profile <name> <command> [options]
```

普段使うエージェントを変えないまま、任意の Hermes のコマンドを特定のエージェントで実行するための共通のオプションです。そのコマンドの間だけ、使うエージェントを上書きします。

| オプション | 説明 |
|--------|-------------|
| `-p <name>`、`--profile <name>` | このコマンドで使うエージェント。 |

**例:**

```bash
hermes -p work chat -q "Check the server status"
hermes --profile dev gateway start
hermes -p personal skills list
hermes -p work config edit
```

## `hermes completion` {#hermes-completion}

```bash
hermes completion <shell>
```

シェルの入力補完のスクリプトを作ります。エージェント名とエージェントのサブコマンドの補完も含まれます。

| 引数 | 説明 |
|----------|-------------|
| `<shell>` | 補完を作る対象のシェル: `bash`、`zsh`、`fish`。 |

**例:**

```bash
# Install completions
hermes completion bash >> ~/.bashrc
hermes completion zsh >> ~/.zshrc
hermes completion fish > ~/.config/fish/completions/hermes.fish

# Reload shell
source ~/.bashrc
```

入れたあとは、次のところでタブ補完が効きます。
- `hermes profile <TAB>` — サブコマンド（list、use、create など）
- `hermes profile use <TAB>` — エージェント名
- `hermes -p <TAB>` — エージェント名

## 関連ページ {#see-also}

- [エージェントのガイド](/hermes/docs/user-guide/profiles/)
- [CLI コマンド早見表](/hermes/docs/reference/cli-commands/)
- [よくある質問 — エージェントの節](/hermes/docs/reference/faq/#profiles)
