---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "メモリープロバイダープラグイン"
description: "Hermes Agent 向けのメモリープロバイダープラグインを作る方法"
upstream_path: developer-guide/memory-provider-plugin.md
upstream_blob: ecbac438716555e631ef5cadae9c4ea72d3eccfb
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/memory-provider-plugin
---

# メモリープロバイダープラグインを作る {#building-a-memory-provider-plugin}

:::caution 旧来のネイティブ API
Python プラグインでは、`ctx.register_memory_provider` は非推奨です。`plugin.memory(factory)` を [`MemoryProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#memory-provider) と[メモリの型](/hermes/docs/developer-guide/plugins/sdk/memory/)と組み合わせて使ってください。まずは [Python SDK ガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)をご覧ください。
2027 年 1 月 31 日以降、プラグインカタログの CI は、これをまだ使っている Python プラグインを拒否します。[今すぐ移行してください](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

メモリープロバイダープラグインを使うと、Hermes Agent は組み込みの MEMORY.md や USER.md の枠を超えて、セッションをまたいで残る知識を持てるようになります。このガイドでは、その作り方を説明します。

:::tip
メモリープロバイダーは、2 種類ある **プロバイダープラグイン** の片方です。もう片方は [コンテキストエンジンプラグイン](/hermes/docs/developer-guide/context-engine-plugin/) で、こちらは組み込みのコンテキスト圧縮を差し替えます。どちらも同じ形をしていて、選べるのは 1 つだけ、設定で切り替え、`hermes plugins` で管理します。
:::

## 設置の形 {#installation-layouts}

Hermes は次の 4 か所からメモリープロバイダーを見つけます。優先順位はこの並びのとおりです。

| 取得元 | 場所 | 補足 |
|---|---|---|
| 同梱 | `plugins/memory/<name>/` | Hermes に最初から入っています。新しいプロバイダーの追加は受け付けていません — [CONTRIBUTING](https://github.com/NousResearch/hermes-agent/blob/main/CONTRIBUTING.md) を参照してください。 |
| ユーザー | `$HERMES_HOME/plugins/<name>/` | 利用者が自分で置きます。エージェントごとに分かれます。 |
| プロジェクト | `./.hermes/plugins/<name>/` | `HERMES_ENABLE_PROJECT_PLUGINS=1` を設定したときだけ有効になります。 |
| パッケージ | `hermes_agent.memory_providers` のエントリーポイント | インストールの管理者が用意した配布物を使います。ファイルをコピーする必要はありません。 |

名前がぶつかったときは先に挙げた取得元が勝ちます。そのため、作業ツリーに
置かれたディレクトリが同梱のプロバイダーを覆い隠すことはありません。

:::note
これは、一般のプラグイン機構が「あとに来たものが勝つ」順であるのと逆です。
メモリープロバイダーは *名前* で有効化されるため（`memory.provider`）、覆い
隠しが起きると、単にツールを上書きするのではなく、エージェントの記憶の
行き先が黙って別のものにすり替わってしまうからです。
:::

見つける処理は *列挙するだけ* で、プロバイダーを読み込むことはありません。プロバイダーが
有効になるまで、何も動きません。有効になるのは、`memory.provider` か `plugins.enabled` に名前が書かれていて、
`plugins.disabled` には書かれていないときです。それまでの間、`hermes memory status`、設定時の選択画面、
ダッシュボード、Desktop は、マニフェストの `description` を使ってプロバイダーを一覧に表示し、
`external_dependencies` の確認は実行しません。そのため、分かりやすい 1 行の説明を書いてください。
プロバイダーを 1 つ名指しすると（選択する、`hermes memory setup <name>` を実行する、設定を開くなど）、
そのプロバイダーだけが読み込まれ、確認されます。

エントリーポイントからの検出は、パッケージをインストールしません。Hermes が選んでいる環境へ
pip でプロバイダーを押し込まないでください。PM で管理しているインストールでは、Python の依存関係を
宣言したディレクトリ型のプロバイダーとして配布します。プラグインの受け入れ処理と
`hermes memory setup` が、使う前に PM を通してそれらを準備します。管理者が自分で管理するビルド
（Nix など）では、エントリーポイント型の配布物を宣言的に含めることができます。

CLI とダッシュボードの設定は、候補の準備処理を共有しています。PM は、プロバイダーの
`pyproject.toml`、または旧来の `pip_dependencies` / `python_dependencies` を、有効な
プラグイン全体の依存関係の集合に加えます。モジュールを import できても、宣言されたバージョンの
制約を飛ばすことはできません。ダッシュボードの準備状況の確認は、同じ入力を何もインストールせずに
調べます。準備が成功しても、選ばれた依存関係の世代を動作中のプロセスが使えるようになるには、
Hermes の再起動が必要なことがあります。外部のサイドカーの確認や設定コマンドは、Python の
依存関係の集合とは別に扱われます。

### ディレクトリ型のプロバイダー {#directory-provider}

ディレクトリ型のプロバイダーは、Hermes に同梱される場合は
`plugins/memory/<name>/`、利用者が入れる場合は `$HERMES_HOME/plugins/<name>/`、
プロジェクト専用の場合は `./.hermes/plugins/<name>/` に置きます。

```
plugins/memory/my-provider/
├── __init__.py      # MemoryProvider implementation + register() entry point
├── plugin.yaml      # Metadata (name, description, hooks)
└── README.md        # Setup instructions, config reference, tools
```

### パッケージ型のプロバイダー {#packaged-provider}

pip で入れるプロバイダーは、`hermes_agent.memory_providers` グループに
エントリーポイントを公開します。エントリーポイントの名前が、利用者が
`memory.provider` で選ぶプロバイダー名になり、その値はプロバイダーの
`register(ctx)` 関数を指します。

```toml title="pyproject.toml"
[project.entry-points."hermes_agent.memory_providers"]
my-provider = "my_provider:register"
```

エントリーポイントは **パッケージ**、またはその中の `register(ctx)` を指すように
して、実装・スキル・その他のリソースは通常の Python パッケージの構成のまま置いて
ください。`$HERMES_HOME/plugins/` の下にコピーする必要はありません。

パッケージのエントリーポイントでも、ディレクトリに置いた場合とまったく同じことが
できます。読み込みではなくディスクから直接読まれる 2 つのファイル、つまり
`config_schema.py`（ダッシュボードの設定パネル）と `cli.py`（`hermes <provider>`
のサブコマンド）も含みます。どちらもパッケージの `__init__.py` の隣で探されるので、
このどちらかを配布するなら、エントリーポイントは単一モジュールではなくパッケージを
指すようにしてください。

## MemoryProvider 抽象基底クラス {#the-memoryprovider-abc}

プラグインでは、`agent/memory_provider.py` にある `MemoryProvider` 抽象基底クラスを実装します。

```python
from agent.memory_provider import MemoryProvider
from agent.secret_scope import get_secret

class MyMemoryProvider(MemoryProvider):
    @property
    def name(self) -> str:
        return "my-provider"

    def is_available(self) -> bool:
        """Check if this provider can activate. NO network calls."""
        return bool(get_secret("MY_API_KEY"))

    def initialize(self, session_id: str, **kwargs) -> None:
        """Called once at agent startup.

        kwargs always includes:
          hermes_home (str): Active HERMES_HOME path. Use for storage.
        """
        self._api_key = get_secret("MY_API_KEY") or ""
        self._session_id = session_id

    # ... implement remaining methods
```

### 初期化時に渡されるコンテキスト {#initialization-context}

`AIAgent` は `MemoryManager.initialize_all()` を通じて、セッションのコンテキストを
`initialize(session_id, **kwargs)` に渡します。`**kwargs` を受け取れるようにし、省略可能な
項目が欠けていても動くようにしてください。エージェントやセッションのデータベースなしでプロバイダーが初期化されることもあります。

| キーワード | 意味 |
|---|---|
| `hermes_home` | 有効なエージェントの保存先ディレクトリ。 |
| `platform` | セッションの利用面。`cli`、`gui`、`acp`、`telegram` など。 |
| `session_title` | 保存されているセッションのタイトル（ある場合）。表示用のラベルが、利用者の選んだ識別名とは限りません。 |
| `session_title_source` | 保存されているタイトルの出どころ（ある場合）。`derived`、`llm`、`user` のいずれか。自動で付いたタイトルを、明示的な識別名の指定と取り違えないでください。出どころがなければ、プロバイダーは従来の挙動のままです。値は `persistence.conversation.sessions.TitleSource` で定義されています。 |
| `cwd` | `AIAgent(cwd=...)` で渡された空でない論理ワークスペース。プロバイダーの初期化より前から使えます。`None` や空文字列のときは含まれません。 |
| `gateway_session_key` | チャットごとにセッションを分けるための、メッセージングのチャットの安定した識別子。 |
| `user_id`, `user_id_alt`, `user_name`, `chat_id` | ゲートウェイの識別情報。ある場合に含まれます。 |
| `agent_identity` | 有効なエージェント名（ある場合）。 |
| `resumed` | このセッション ID で以前のターンが実行されていた場合は `True` です（エージェントが保存済みの会話記録の続きから動く場合です。たとえば `--resume`、再起動後のゲートウェイのチャット、開き直した Desktop/TUI のセッションなど）。新しいセッション ID では `False` です（サブエージェント、cron での実行、新しいチャットなど）。コピーした履歴から始まる `/branch` の子は `True` です。プロセスの途中で行う `/resume` は、これではなく `on_session_switch()` を通じて届きます。 |
| `message_count` | このセッション ID にすでに保存されているメッセージの数。TUI や Desktop では送信中のプロンプトも数に入ることがあるため、新しいチャットでも `resumed` が `False` のまま `1` になることがあります。 |
| `agent_workspace`, `agent_context` | 実行時のエージェントの範囲。`agent_workspace` は `hermes` です。`agent_context` はスケジューラーからの実行なら `cron`、`delegate_task` で生まれた子なら `subagent`、ゲートウェイが圧縮のために一時的に作るエージェント（セッションの整理と手動の `/compress`）なら `flush`、それ以外は `primary` になります。primary 以外の値のときは自動での書き込みを飛ばしてください。`flush` のエージェントはターンを実行せず、元の会話の `platform` とゲートウェイの識別情報をそのまま引き継ぎます。プロバイダーを読み込むのは `compression.checkpoint_required` のためだけなので、チェックポイント対応のプロバイダーは、ここでも `on_pre_compress(require_checkpoint=True)` に必ず応じる必要があります。cron のターンも残すことを選んだプロバイダーでも、何も届けなかった実行がプロバイダーに渡ることはありません。ジョブの最後の返答が `[SILENT]`（または空）のときは、ホストがその実行の `sync_turn`、`queue_prefetch`、`on_session_end` を呼ばずに飛ばします。 |
| `status_callback`, `warning_callback` | `callable(text)` の形の関数。状態の表示を会話とは別の場所に出せる、手元の対話的な利用面（CLI、TUI、Desktop）で渡されます。1 行ごとにチャットのメッセージとして届いてしまうメッセージングのプラットフォーム（Telegram、Slack、Discord など）と、cron やサブエージェントの実行では渡されません。呼び出す前に、あるかどうかを確かめてください。状態の行はライフサイクルの状態として表示され、警告は利用者の `display.warning_notifications` の設定に従います。バックグラウンドのスレッドから呼び出しても安全です。`sync_turn` から出した行は、返答のあとに表示されることがあります。 |
| `notice_callback` | クレジット切れや認証情報の拒否などで、プロバイダーがそのセッションで一時停止したり機能が制限されたりしたときに、`AgentNotice`（`agent.credits_tracker.AgentNotice`）を渡して一度だけ呼び出します。`AIAgent` の組み立てでは毎回渡されます（`kwargs.get` で読み、`None` の場合にも備えてください。古い Hermes では渡されず、`MemoryManager.initialize_all()` を直接呼んだ場合も渡されないことがあります）。呼び出した時点で、有効なドライバーの通知の受け取り先につながります。通知はためておかれないため、受け取り先がつながっていないときに出した通知は失われます。ゲートウェイの利用面では、組み立てのあとにターンごとに受け取り先をつなぎます。そのため、セッションの途中で起きた機能の制限は届きますが、`initialize()` の実行中に出した通知は届きません。`plugins.isolation: host` の設定では、コールバックは呼び出し可能な参照として境界を越えて渡され、同じように動きます。受け取る側がすでになくなっている場合（新しいターンに置き換えられた場合など）は、コールバックを呼んでも何も起きません。 |

省略可能なキーは `kwargs.get(...)` で読んでください。古い Hermes のバージョンでは、新しく加わったキー（`resumed`、
`message_count`）が渡されません。

`on_turn_start(turn_number, message, **kwargs)` には、`model`（ターン開始時点でのそのターンの主モデルの ID。
未設定なら `""`、mixture-of-agents ではプリセット名）と、そのターンの発言者を示す
`author_id`、`author_name`、`author_is_bot` が渡されます。必要なキーワードだけを宣言してください。マネージャーは、
プロバイダーのシグネチャーが受け付けるキーワードだけを渡します。

さらに `previous_message` も渡されます。これは、Hermes が持っている会話記録から取り出した、このターンより前に利用者が送った最後のメッセージの本文です
（最初のターンや、そのメッセージが画像だけだった場合は `""`）。ユーザーの役割で記録された既知の
実行時の行（続行を促す合図、タスク一覧のスナップショット、単発の
バックグラウンド処理の完了通知や監視条件の一致通知、圧縮の要約、ターンの途中で送られた `/steer`
メッセージ）は飛ばされます。また、ゲートウェイが付けるタイムスタンプの前置きは取り除かれ、`message` と同じように秘密情報が消されます。
画像を含むターンでは、Hermes は思い出したメモリーと、プラグインやゲートウェイの注記をテキストとしてメッセージに付け足しますが、
`previous_message` はそれらを含まない、そのターン自身の本文です。ただし、
これはできる範囲での対応です。古い Hermes が保存した画像のターンや、あとで修復や圧縮によって別のターンとまとめられたターンには、
プラグインやゲートウェイの注記が残ったままです。また、
再起動後にゲートウェイが送り直すその他の実行時の通知（cron の配信、プロセスの
ハートビート、監視の無効化やまとめた完了の通知）が紛れ込むこともあります。
セッションを再開したプロセス（`hermes chat --resume`、再起動後のゲートウェイ）は前の
ターンの終わりの処理を実行していません。そのため、`queue_prefetch()` で想起の準備をするプロバイダーは、
自前で会話記録を保存していなくても、この値を使ってその処理をやり直せます。古い Hermes では渡されないので、`kwargs.get` で読んでください。

`os.getcwd()` が会話のワークスペースを表すとは考えないでください。1 つの Desktop
やゲートウェイのバックエンドが、複数のセッションを受け持つことがあるためです。`cwd` がなく、ディレクトリで
振り分ける必要があるときは、`agent.runtime_cwd.resolve_agent_cwd()` がセッションの cwd
コンテキスト、次にスコープ付きの `terminal.cwd`（内部では `TERMINAL_CWD` として受け渡されます）、最後に
起動ディレクトリの順で参照します。構築時のワークスペース情報を使うために、
プロセスの cwd を変えたり、既存の会話のシステムプロンプトを作り直したりする必要はありません。

Desktop や TUI でワークスペースを変えると、`tui_gateway/session_workdir.py::_register_session_cwd` を通じて
実行中のエージェントの `session_cwd` が同期されます。ワークスペースを移したあとに遅延して
エージェントが接続された場合も同様です。これにより、初回または再起動した Codex
app-server のセッションは、構築時の cwd ではなく現在のワークスペースを使えます。
ただし、すでに動いている Codex のスレッドを移したり、メモリー
プロバイダーを初期化し直したり、既存の Honcho セッションの識別子を変えたり、キャッシュ済みの
システムプロンプトを無効にしたりはしません。プロバイダーの初期化には引き続き構築時の
ワークスペースが渡されます。cwd がないか空の場合は、固定されないままです。

## セッションの履歴 {#session-history}

`bind_store(self, store: MemoryStore)` を実装すると、主となるエージェントで `initialize` の前に、
読み取り専用のセッションリーダーを受け取れます。`MemoryStore` は `agent.memory_provider` から import します。
`store.recent(20)` は、現在のセッションで有効な行のうち直近の 20 行を調べ、ユーザーとアシスタントの
テキストを時系列順に返します。各 `MemoryMessage` は `role` と `text` を持ちます。
ツールの出力、構造化されたコンテンツ、表示専用の行は除かれます。ホストは、ほかのメモリの
コールバックと同じ秘匿処理を適用します。件数の上限は 1 から 100 の間で指定してください。

リーダーは、セッションの切り替えに追従します。ストアが無い場合、プロファイルが異なる場合、マネージャーが
閉じている場合は、1 行も返しません。初期化をまたいでリーダーを持ち続けないでください。

## 実装が必要なメソッド {#required-methods}

### 基本のライフサイクル {#core-lifecycle}

| メソッド | 呼ばれるタイミング | 実装は必須か |
|--------|-----------|-----------------|
| `name`（プロパティ） | 常時 | **必須** |
| `is_available()` | エージェント初期化時、有効化の前 | **必須** — ネットワーク通信はしないこと |
| `initialize(session_id, **kwargs)` | エージェント起動時 | **必須** |
| `get_tool_schemas()` | 初期化後、ツールを差し込むとき | **必須** |
| `handle_tool_call(tool_name, args, **kwargs)` | エージェントがこのツールを使うとき | **必須**（ツールを持つ場合） |

### 設定 {#config}

| メソッド | 目的 | 実装は必須か |
|--------|---------|-----------------|
| `get_config_schema()` | `hermes memory setup` 用に設定項目を宣言する | **必須** |
| `save_config(values, hermes_home)` | 秘密でない設定を、自前の保存先に書き出す | **必須**（環境変数だけで済む場合を除く） |

### 任意のフック {#optional-hooks}

| メソッド | 呼ばれるタイミング | 使いどころ |
|--------|-----------|----------|
| `system_prompt_block()` | システムプロンプトの組み立て時 | プロバイダーの固定情報を渡す |
| `prefetch(query, *, session_id="")` | API 呼び出しのたび、その前 | 思い出した内容を返す |
| `queue_prefetch(query, *, session_id="")` | 各ターンの後 | 次のターンに備えて先に温めておく |
| `sync_turn(user, assistant, *, session_id="", messages=None)` | 1 ターンが終わるたび | 会話を保存する |
| `on_session_end(messages)` | 会話が終わったとき | 最後の抽出・書き出し |
| `on_pre_compress(messages)` | コンテキスト圧縮の前 | 捨てられる前に気づきを保存する |
| `on_memory_write(action, target, content, metadata=None)` | 組み込みメモリーへの書き込み時 | 自前のバックエンドにも同じ内容を残す |
| `shutdown()` | プロセス終了時 | 接続の後始末 |
| `on_profile_created(profile_name, hermes_home)` | このプロバイダーを選んでいるエージェントが作られたとき（複製したエージェントは `memory.provider` を引き継ぎます）。CLI、ダッシュボード、Desktop のどこから作っても呼ばれます | エージェントごとの状態（ピアやホストのエントリーなど）を用意する |
| `on_profile_renamed(old_name, new_name, hermes_home)` | そのエージェントの名前が変わったとき（`hermes_home` は新しいディレクトリ） | 古い名前で保存していた状態のキーを付け替える |

この 2 つのエージェント用フックは、初期化していないインスタンスの上で、そのエージェントの保存先と、そのエージェント自身の
秘密情報（`.env` と、設定済みの秘密情報の取得元。1Password など）を結びつけた状態で実行されます。そこに無いキーは未設定として扱われ、呼び出し元の環境が
使われることはありません。例外（`SystemExit` も含む）はログに記録されるだけで、作成や名前の変更を失敗させることはありません。これらのフックは、
どの画面から操作しても作成・名前変更の要求の中で実行されるので、ネットワークを使う処理はバックグラウンドのスレッドで行ってください。
`plugins.isolation: host` の設定では、これらのフックはそのエージェントの共有ホストとは別の専用プラグインホストで実行され、戻った時点でそのホストは停止します。
そのため、共有ホストが import したときのモジュールレベルの状態はフックからは見えません。

組み込みの `replace` と `remove` では、`metadata["previous_content"]` に、組み込みの保存先の
ロックをかけた状態で選ばれたエントリーの全文が入ります。通知は、書き込みや一括処理がすべて
成功してからしか出ません。一括処理の通知は操作の順番を保ち、各操作の変更前の内容には、その
一括処理の中で先に行われた操作が反映されています。
`old_text` は呼び出し側の検索文字列であって、変更されたエントリーを特定するものではありません。
古い Hermes のバージョンでは `previous_content` が省かれることがあります。エントリーを正確に
特定する必要があるプロバイダーは、これが無いときは、消去を伴う書き写しを見送ってください。

すでにストアにある項目を追加しても、何も変わらず、送信もされません。そのため、同じ書き込みを
繰り返しても、プロバイダーに届くのは 1 回です。保留中（承認待ち）の書き込みと拒否された書き込みは、
決して送信されません。`metadata["scope_version"]` は、書き込み後に確定している対象の項目の
内容ハッシュです。内容が同じなら、どのプロセスでも同じバージョンになります。バックグラウンドで
統合を行うプロバイダーは、`agent.memory_provider.CommittedScopeVersions` でバージョンを記録できます。

```python
self.versions.note(target, metadata["scope_version"])   # in on_memory_write
examined = self.versions.pending()                       # before a review
...                                                      # review those scopes
self.versions.mark_examined(examined)                    # after it succeeds
```

`mark_examined` が消すのは、その見直しが確認したバージョンだけです。見直しの実行中に再び書き込まれた
スコープは、次の見直しに向けて保留のまま残ります。

### 大きすぎる prefetch の結果 {#oversized-prefetch-results}

外部プロバイダーの `prefetch()` の結果は、既定では全文がそのまま返され、
プロバイダーが関連度の順に並べた想起の結果が保たれます。ただし安全のための上限があり、
100,000 文字（`hooks.output_spill.max_chars` が設定されていて、その 10 倍のほうが大きい場合はその値）を超えた結果は、
それでも退避されます。プロバイダー自身の想起の量は、この上限よりかなり小さく抑えてください。
大きすぎる結果を退避させたいときは、使用中のエージェントで次のように設定します:

```yaml
memory:
  prefetch_spill_enabled: true  # default: false
```

有効にすると、`10,000` 文字（`hooks.output_spill.max_chars` が設定されている場合はその値）を
超えた結果は専用の退避ファイルに書き出され、設定に沿った先頭と末尾のプレビューと、
そのファイルのパスに置き換えられます。既定のプレビューに残るのは最初と最後の `500` 文字だけで、
間の部分を取り戻すにはモデルがファイルを読む必要があります。しきい値以下の結果はそのままです。

共通の `hooks.output_spill` のプレビューの長さと保存先の設定は引き続き効き、
`hooks.output_spill.enabled: false` にすると、メモリ側で有効にしていても退避は行われません。
どちらの設定も外部プロバイダーが登録された時点の値で固定されるので、既存のセッションに
反映するには Hermes を再起動してください。組み込みのメモリと、通常のプラグインのフックでの
退避には影響しません。
[プラグイン — 大きすぎるコンテキストの退避](/hermes/docs/developer-guide/plugins/#oversized-context-spill) を参照してください。

### モデルにすでに見えている想起の内容 {#recall-the-model-can-already-see}

先読みされたブロックは、差し込まれたユーザーのターンに付いたまま残り、圧縮で削除または要約されるまで、
以降のリクエストのたびにそのターンと一緒に送り直されます。そこで Hermes は、差し込む前に、
次のリクエストでも送られる想起のブロックにすでに示されている事実を省きます。1 つの事実とは、箇条書きの項目（`- text`）と、
その下にある字下げされた行すべて（詳細、出どころ、項目の間を空けたリストの字下げ行）を合わせたもので、
**同じ見出しの経路** の下にあるものを指します。見出しの経路とは、ブロック内でその項目より上にある、行頭（0 桁目）から始まる箇条書き以外の行すべて（見出し、
ラベル、地の文）です。詳細が変わったもの、同じ項目が別の親見出しの下にあるもの、字下げの変更だけで
別の親の下に移った入れ子の子項目は、新しい事実として扱われます（字下げは、その項目の位置を基準に
数えます）。見えているものとして数えるのは、Hermes 自身が差し込んだブロックだけです。利用者がメッセージに貼り付けた想起のブロック、
画像のターンに入力したもの、この規則ができる前のリリースが書いたものは、事実を省く理由には
決してなりません。ただし、そうしたブロックが異なる事実を示していれば、それより前の写しはやはり古いものとして扱われます。これには、
いま答えようとしているメッセージの中に引用されたブロックも含まれます。リクエストでは、それ以前のどの写しよりも
後ろに送られるからです。見えているとは、実際に送られるリクエストの中で見えているという意味です。ネイティブ圧縮のチェックポイントを
送り直す Codex Responses の経路では、最新のチェックポイントより後ろのブロックだけを数えます。それより古いユーザーの行は、
保持の予算の範囲内でしか残らないからです。ターンの開始時に省いた事実が、同じターンの後のリクエストで必要になった場合は、
そのターン自身のメモリーブロックに入ります。このブロックは、全文を差し込んだ場合に送られるはずの 1 つのブロックとして書き直され、
利用者のテキストとプラグインのコンテキストは 1 バイトも変わりません。メモリーブロックは、利用者のテキストと
`pre_llm_call` によるプラグインのコンテキストの後ろに置かれるので、プラグインがメモリーに似た囲みを返しても、それが最新の値として読まれることはありません。
画像を含むターンなど、複数のパートからなるターンでは、保存済みメモリーの変更の注記が、独立したパートとしてその後ろに続きます。ネイティブ圧縮で
そのメッセージを切り詰める必要があるときは、利用者のテキストと、本来残るはずの分量のプラグインのコンテキスト（と注記）を残し、
メモリーブロックは丸ごと残します。
新しいブロックの事実と見出しがすべてすでに見えている場合は、何も差し込まれません。事実が省かれるのは、
それがまだ最新の内容である間だけです。プロバイダーがもう返さなくなった事実を後のブロックが示している場合
（訂正の可能性があります）は、以前の事実がもう一度差し込まれます。そのため、元に戻った値は
会話の末尾に現れます。同じ事実には同じテキストを返し、訂正した事実は変更したテキストで
返してください。変わった事実は必ず通り、変わっていない事実は、それを示したターンが圧縮でなくなるか
送り直されなくなると、再び差し込まれます。マルチモーダルのターンと、`select_context()` を上書きしている
コンテキストエンジンには、常に想起の全文が渡されます。

### 想起の結果の記録 {#recall-outcomes}

`prefetch_all()` は呼ばれるたびに、内容を含まない理由をプロバイダーごとに 1 つ記録します。この理由は
`MemoryManager.recall_outcomes()` で読み取れ、ターンごとに 1 回、`agent.log` に INFO の行として記録されます
（`Memory recall outcome: <provider>=<code>`）。値は、`recalled`（想起できた）、`no_match`（`prefetch()` が何も
返さなかった）、`truncated`（退避の上限で切り詰められた）、`timed_out`（時間切れ）、`skipped_stuck`（以前の呼び出しが
まだ実行中）、`failed`（`prefetch()` が例外を投げた）、`refused`（呼び出し元が、インスタンスの結びついている
エージェントではない）のいずれかです。意味の手がかりがないターン（「thanks」や「continue」、指示を付けずに `/skill` だけを
呼び出した場合）では、どのプロバイダーにも問い合わせず、`skipped` と記録します（持ち主でない場合は `refused`）。最初のリクエストに、モデルがまだ持っていない想起の内容が含まれないターンでは、`already_visible` と記録します。
それ以外の場合は、そうした内容を含むリクエストが送られるときに、想起の表示が 1 回だけ出ます。
この行に、問い合わせの内容、想起したテキスト、省いた件数が含まれることは決してありません。

## 圧縮前のチェックポイント（失敗したら止める） {#pre-compress-checkpoints-fail-closed}

`on_pre_compress()` は、既定では「できる範囲でやる」扱いです。プロバイダーが例外を
投げても、ホストは失敗を記録したうえで圧縮を続けます。気づきの抽出が目的なら
それでよいのですが、情報が失われる書き換えの *前に* 会話の記録を確実な保存先へ
残すことが仕事のプロバイダーには向きません。そうした場合のために、ホストは
希望者だけが使えるチェックポイントの取り決め（API v2）を用意しています。

```python
from agent.memory_provider import MemoryProvider

class MyArchivingProvider(MemoryProvider):
    # Opt in: every successful on_pre_compress() return means the durable
    # checkpoint is committed. Raise on any failure — do not return partial
    # success. Version 1 (the inherited default) is the implicit historical
    # contract: best-effort semantics, raw message list.
    pre_compress_checkpoint_api_version = 2

    def on_pre_compress(self, messages, *, require_checkpoint=False):
        # require_checkpoint mirrors the operator's checkpoint_required
        # setting: True means a raise here blocks the lossy rewrite.
        ids = self._archive(messages)   # must be durable before returning
        return f"checkpoint: {ids}"     # forwarded into the summary prompt
```

運用する側は、環境ごとにこの強制を有効にできます。

```yaml
compression:
  checkpoint_required: true   # default: false
```

この仕組みを有効にすると、API を宣言している有効なプロバイダーがチェックポイントを
完了しないかぎり、情報が失われる書き換えに入る前に圧縮が **止まります**。圧縮前の
会話記録はそのまま保たれ、圧縮の試みは `BLOCKED_MISSING_PREREQUISITE` で失敗し、
保存先が復旧すればやり直せます。無効のまま（既定）なら、これまでのプロバイダーの
動きは何も変わりません。

Hermes に同梱されているプロバイダーは、どれもチェックポイント API v2 を宣言して
いません。この取り決めは希望者だけが使うもので、第三者の記録保管プロバイダーの
ために用意されています。そうしたプロバイダーが無いまま `checkpoint_required` を
有効にすると、手動・自動を問わず圧縮の試みがすべて止まります。エージェントの
初期化時には、有効なプロバイダー名を挙げた警告が記録され、拒否のたびに解除の
ための項目として `compression.checkpoint_required` が示されます。

この仕組みは、Hermes の要約機能だけでなく、ホストが動かす圧縮のすべての主体に効きます。
サーバー側のネイティブ圧縮（`compression.codex_responses_native`）は、仕組みが
有効な間は抑止されます。
ツールの実行結果を先回りして刈り込む処理（`compression.proactive_prune_tokens`）は、
呼び出し箇所で抑止されます（既定では無効なので、既定のインストールではここで抑止するものはありません）。
`codex_app_server` の API モードもエージェント初期化時に拒否されます。codex
エージェントは自分のスレッドを自分で圧縮し、圧縮前と言える正しい区切りが
存在しないため、必要なチェックポイントを保証できないからです。
プラグインのコンテキストエンジンの `compress()` も対象になります。ホストはその前に
`on_pre_compress()` を呼びます。対象外なのは、`compress()` の外で（たとえば
`on_turn_complete()` から）ホストの会話記録のメッセージを削除したり書き換えたりする、プラグインのコンテキストエンジンです。
ホストはその経路ではチェックポイントを取れず、現時点ではそうしたエンジンを拒否することもありません。

### 仕組みが有効なときのフォーク {#forks-under-an-armed-gate}

Hermes は、プロバイダーを持たない 2 つめのエージェントを 4 か所で動かします（委任された
サブエージェント、キュレーターの処理、バッチ実行、Feishu のコメントへの応答）。仕組みが無効なら、これらはプロバイダーを持たないままです。
`checkpoint_required` が有効な場合は、こうしたフォークにも同じ仕組みが効き、最初の圧縮が
`BLOCKED_MISSING_PREREQUISITE` で失敗してしまいます。そのためフォークは設定されたプロバイダーを読み込み、
`agent_context="subagent"` で初期化します（`platform` と、フォークに親セッションがある場合は
`parent_session_id` で、どの種類のフォークかを見分けられます）。切り離されたレビューと `/btw` のフォークは別です。
これらは何も保存しないので、仕組みは適用されません。その結果、次の 2 つのことが起こります。

- **フォークごとに `initialize()` が 1 回呼ばれます** — ネットワーク越しの保存先なら、
  フォークを起動するたびに 1 往復の通信が発生します。
- **フォークの会話記録も保存先に届きます**。経路は `on_pre_compress()` です。

フォークのプロンプトは `skip_memory=True` のときのままです。組み込みの
MEMORY.md/USER.md の保存先は `agent_context="subagent"` では読み込まれません。ただし、
フォークが `memory` ツールセットを求めた場合は別で、そのときは仕組みの有無にかかわらず保存先が読み込まれます。

`agent_context="subagent"` のとき、プロバイダーがこのラベルを読むかどうかにかかわらず、
ホストはそれ以外の呼び出しをすべて止めます。`prefetch()`/`queue_prefetch()` も、
`sync_turn()`、`on_turn_start()`、`on_session_end()`、`on_delegation()` も呼ばれません。
`initialize()`、`on_session_switch()`、`on_pre_compress()` は引き続き実行されるので、
チェックポイント対応のプロバイダーは、primary 以外での書き込みをどう扱う場合でも、`on_pre_compress()` では必ず保存してください。
そこで保存を飛ばすと、チェックポイントの取り決めを破る（保存せずに成功を返す）か、フォークが最初の圧縮で止まってしまいます。

プロバイダーが受け取る内容は、宣言した API のバージョンによって変わります。
バージョン 1 のプロバイダー（暗黙の既定であり、これまでのすべてのプロバイダー）は
これまでどおりの、生のメッセージを受け取る取り決めのままです。ただし Hermes が先に、
ホスト側で表示のためだけに持っているデータ（表示を控えたプロンプトや、プラグインの
カードのテキストや指示など）を取り除きます。
バージョン 2 のチェックポイント対応プロバイダーは、代わりに整えられた直接の証拠を
受け取ります。こちらでも、同じようにホスト側の表示用データは取り除かれます。
中身は、ユーザーとアシスタントのテキスト行だけです。ツールの実行結果、
システムメッセージ、アシスタントメッセージの `tool_calls` の中身（本文の言葉は
残ります）、それ以前の圧縮要約は、ホスト側で取り除かれます。以前の要約は、
プロセスを再起動しても残る `_compressed_summary` という印で見分けられるので、
再開したセッションが要約の要約を保存先に送り込むことはありません。

**チェックポイントは、何度実行しても同じ結果になるように作ってください。** 圧縮が
止められたあと、次の試みでは同じ会話記録で `on_pre_compress()` がもう一度呼ばれます。
少し伸びただけの会話記録からは、ほとんど重なった証拠ができます。保存の書き込みは
内容（たとえば会話記録のダイジェスト）をキーにして上書き保存にしておき、やり直しや
重なりが積み上がらず、まとまるようにしてください。

取り決めのテスト: `tests/agent/test_pre_compress_checkpoint_contract.py`。

## セットアップまわりの使い勝手 — 単独のプロバイダーが保てるもの {#setup-ux--what-a-standalone-provider-keeps}

Hermes が同梱のプロバイダーに用意しているセットアップの画面や手順は、いずれもプロバイダー
自身のディレクトリにあるファイルで動いています。プラグインのカタログから入れたプロバイダーでも、
そのすべてをそのまま使えます。

| 画面・手順 | プロバイダー側が用意するもの |
|---|---|
| Desktop → Capabilities → Tools → Memory（設定パネル） | `config_schema.py`（後述） |
| `hermes memory setup` のウィザード | `get_config_schema()` がウィザードで尋ねる項目を宣言し、`save_config(config, hermes_home)` がそれを保存し、`post_setup(hermes_home, config)` がそのあとの対話的な処理（OAuth、初回の同期など）を行います。`get_status_config()` は `hermes memory status` の表示に使われます |
| `hermes <provider> …` のサブコマンド | `register_cli(subparser)` を持つ `cli.py`（[CLI コマンドを足す](#adding-cli-commands)） |
| Python の依存関係 | `pyproject.toml` の `[project] dependencies`（または `plugin.yaml` の `python_dependencies`）。インストール時に Hermes 自身の固定バージョンのもとで入り、`hermes update` のたびに当て直されます |

プロバイダーの名前、`memory.<name>` の設定セクション、データディレクトリ、ツール名は、
すでに使っている人との約束事です。本体から外に出たプロバイダーも、この 4 つをそのまま保ちます。
そのうえで Hermes は、`memory.provider` がいまもそのプロバイダーを指している人のために、
カタログのプラグインを自動で入れます（`hermes update` のとき、および `security.allow_lazy_installs`
が有効なら起動時に 1 回）。

## 設定スキーマ {#config-schema}

`get_config_schema()` は、`hermes memory setup` が使う設定項目の一覧を返します。

```python
def get_config_schema(self):
    return [
        {
            "key": "api_key",
            "description": "My Provider API key",
            "secret": True,           # → written to .env
            "required": True,
            "env_var": "MY_API_KEY",   # explicit env var name
            "url": "https://my-provider.com/keys",  # where to get it
        },
        {
            "key": "region",
            "description": "Server region",
            "default": "us-east",
            "choices": ["us-east", "eu-west", "ap-south"],
        },
        {
            "key": "project",
            "description": "Project identifier",
            "default": "hermes",
        },
    ]
```

`secret: True` と `env_var` が付いた項目は `.env` に書かれます。秘密でない項目は `save_config()` に渡されます。

:::tip 最小限のスキーマと全部入りのスキーマ
`get_config_schema()` に入れた項目は、`hermes memory setup` の途中ですべて質問されます。設定項目が多いプロバイダーは、スキーマを最小限にとどめてください。入れるのは、利用者が **必ず** 設定しなければならないもの（API キーや必須の認証情報）だけにします。任意の設定は、設定ファイルの一覧（たとえば `$HERMES_HOME/myprovider.json`）に書いておき、設定の途中で全部を聞かないようにします。こうすると、細かい設定にも対応しながら、初期設定はすばやく終わります。例としては [Supermemory のプロバイダー](https://github.com/supermemoryai/hermes-supermemory)（プラグインカタログに載っているもの）を見てください。質問するのは API キーだけで、他の項目はすべて `supermemory.json` にあります。
:::

### プロバイダー自身が管理する保存先 {#provider-owned-storage}

`config_schema.py` は、使う型（`ProviderConfigSchema`、`ProviderField`、`KIND_*` と
`STORAGE_*` の定数）を `plugins.memory.config_schema` から import します。これは、このファイルが import してよい唯一の Hermes のモジュールです。
既定は `storage=STORAGE_FLAT_JSON` で、設定パネルのために本体が
`$HERMES_HOME/<name>/config.json` を読み書きします。設定が独自の構成になっているプロバイダー
（1 つのファイルに複数のエージェントの設定を持つ、設定の隣に OAuth トークンを置くなど）は `storage=STORAGE_PROVIDER` を宣言し、
次の 2 つのメソッドを実装します。この場合、本体がそのファイルを開くことはありません。

```python
def read_config_fields(self, hermes_home: str) -> dict:
    # Stored natives by field key (absent = unset), plus what a blank field resolves to.
    return {"values": {"workspace": "ws1"}, "placeholders": {"aiPeer": "hermes_coder"}}

def write_config_fields(self, values: dict, hermes_home: str) -> None:
    # Only submitted keys; None clears one. Non-blank secrets arrive here too; core saves them to
    # .env under env_key only after this returns. Raise ValueError (a subclass such as
    # json.JSONDecodeError counts) to refuse the save (shown as a 400), e.g. when your file does not parse.
    ...
```

`write_config_fields` を実装せずに `storage=STORAGE_PROVIDER` を宣言すると、保存は 501 を返します。
読み込みに失敗したプロバイダーでは 503 が返ります。未知の `storage` の値では設定パネルが表示されず、保存も拒否されます。

## 設定の保存 {#save-config}

```python
def save_config(self, values: dict, hermes_home: str) -> None:
    """Write non-secret config to your native location."""
    import json
    from pathlib import Path
    config_path = Path(hermes_home) / "my-provider.json"
    config_path.write_text(json.dumps(values, indent=2))
```

環境変数だけで動くプロバイダーなら、既定の何もしない実装のままで構いません。

## プラグインのエントリーポイント {#plugin-entry-point}

```python
def register(ctx) -> None:
    """Called by the memory plugin discovery system."""
    ctx.register_memory_provider(MyMemoryProvider())
```

プロバイダーは、同じコールバックから読み取り専用のスキルを公開することもできます。
スキルはエントリーポイントの名前で修飾され、そのメモリープロバイダーが有効なとき
だけ読み込まれます。

```python
from pathlib import Path

SKILLS_DIR = Path(__file__).parent / "skills"

def register(ctx) -> None:
    ctx.register_memory_provider(MyMemoryProvider())
    ctx.register_skill(
        "maintenance",
        SKILLS_DIR / "maintenance" / "SKILL.md",
        "Maintain the provider's memory store",
    )
```

`my-provider` のエントリーポイントが有効なとき、このスキルは `skill_view()` から
`my-provider:maintenance` として使えます。

## plugin.yaml {#pluginyaml}

```yaml
name: my-provider
version: 1.0.0
description: "Short description of what this provider does."
hooks:
  - on_session_end    # list hooks you implement
```

## スレッドの取り決め {#threading-contract}

**`sync_turn()` は処理をせき止めてはいけません。** バックエンドに待ち時間がある場合（API 呼び出しや LLM の処理など）は、デーモンスレッドで実行してください。スレッドは `agent.memory_provider.spawn_context_thread` で起動し、素の `threading.Thread` は決して使いません。エージェントの分離（有効な `HERMES_HOME` や、ターンごとのシークレットの範囲）は `contextvars` に入っていますが、素のスレッドは空のコンテキストで始まります。そのため、複数のエージェントを同時に扱う構成では、*既定の*エージェントの保存先へ気づかないうちに書き込んでしまい、そこでは `get_secret()` が安全側に倒れて失敗します。

```python
from agent.memory_provider import spawn_context_thread

def sync_turn(self, user_content, assistant_content, *, session_id="", messages=None):
    def _sync():
        try:
            self._api.ingest(user_content, assistant_content, session_id=session_id, messages=messages)
        except Exception as e:
            logger.warning("Sync failed: %s", e)

    if self._sync_thread and self._sync_thread.is_alive():
        self._sync_thread.join(timeout=5.0)
    self._sync_thread = spawn_context_thread(_sync, name="myprovider-sync")
    self._sync_thread.start()
```

同じことは、先読み（prefetch）用や書き込み用のスレッドにも当てはまります。小さな JSON の設定ファイル（`$HERMES_HOME/<provider>.json`）は、`utils.read_json_or_empty` で読み、`utils.atomic_json_write` で書きます。`config.yaml` の中身はすべて `hermes_cli.config.save_config(..., merge_existing=True)` を通して書き込みます。

`messages` は任意で、ターンが終わった時点での OpenAI 形式の会話内容です。渡される
場合は、ユーザーとアシスタントのメッセージ、アシスタントのツール呼び出し、ツールの
実行結果メッセージが含まれます。生のターン内容を必要としないプロバイダーは、
`messages` の引数を省略できます。その場合、Hermes は従来の形のまま呼び出しを
続けます。

クラウド側のプロバイダーは、`messages` のどの部分が端末の外へ送られるのかを
書き残してください。ツール呼び出しやその実行結果には、ファイルのパス、コマンドの
出力、その他の作業内容が入っていることがあります。

## エージェントの分離 {#profile-isolation}

保存先のパスは **必ず** `initialize()` に渡される `hermes_home` の値を使ってください。`~/.hermes` を直接書き込んではいけません。

```python
# CORRECT — profile-scoped, bound on the instance
def initialize(self, session_id, **kwargs):
    self._data_dir = Path(kwargs["hermes_home"]) / "my-provider"

# WRONG — shared across all profiles
data_dir = Path("~/.hermes/my-provider").expanduser()
```

### 複数のプロファイルを扱うゲートウェイ {#multiplexed-gateways}

1 つのゲートウェイのプロセスが複数のエージェントを同時に受け持つことがあり、それぞれのターンは別々のスレッドで並行して動きます。エージェントごとに専用の `MemoryManager` と専用のプロバイダーのインスタンスがあり、それぞれ 1 つのエージェント向けに初期化されます。プロバイダーは次を守る必要があります。

- **読み込むたびに新しいインスタンスを返す。** `register(ctx)` ではプロバイダーを生成してください（`ctx.register_memory_provider(MyProvider())`）。モジュール単位のシングルトンを渡してはいけません。別のエージェントの稼働中のマネージャーがすでに結びつけたインスタンスは、複数のエージェントを受け持つホストであれば、同時に扱う構成かどうかにかかわらず、マネージャーが初期化を拒み、`memory_provider_instance_shared` をログに残します。
- **`initialize()` で結びつける。** 保存先、パス、クライアント、バンク、テナントはすべて `hermes_home` キーワード（と、`initialize` の中で `get_secret()` を通して読んだ秘密情報）から導き、その結びつきを `self` に保持してください。
- **エージェント固有のものをモジュールやクラスの単位に置かない。** 全体で共有する「現在の保存先」を持たず、呼び出しのたびに共有の結びつきを付け替えることもしないでください。2 つのエージェントの呼び出しは交互に入り込むので、呼び出しごとの付け替えは競合を起こします。

残りの半分はマネージャーが強制します。ツール呼び出しとすべてのライフサイクルフック（`prefetch`、`queue_prefetch`、`sync_turn`、`on_memory_write`、`on_session_end` など）は、インスタンスを初期化したエージェントからしか実行されません。複数のエージェントを扱うゲートウェイでは、エージェントを名乗らない呼び出し元は拒否され、その拒否はエージェントの `errors.log`（`hermes logs errors`）と `gateway.log` に `memory_caller_profile_unresolved` として記録されます。バックグラウンドのフックは、持ち主のエージェントの `HERMES_HOME` で動きます。`handle_tool_call(..., **kwargs)` には `hermes_home`、`agent_identity`、`caller_gsk` も渡されます。これらはインスタンスがすでに結びついているエージェントを示すので、確認のために使うのはかまいませんが、ここから結びつけ直さないでください。

Hermes はプロバイダーの内部までは検証できません。プロセス全体で共有する結びつきを持つプロバイダーは、こうした検査があっても複数のエージェントのメモリーを混ぜてしまいます。

## テスト {#testing}

`tests/plugins/memory/provider_harness.py` を使って、本物のエージェントを通してプロバイダーを動かしてください。このハーネスは
実際のターンを実行します（`AIAgent` のファサード、本物の `MemoryManager` とターンのループを使い、偽物に置き換えるのは
モデルだけです）。そのため、フックはホスト自身の順番で呼ばれます。最初に `initialize`、次にターンごとに `on_turn_start` →
`prefetch` → `sync_turn` → `queue_prefetch`、最後に `on_session_end` と `shutdown` です。フックを手作業で並べて
呼び出すテストでは、テストはすべて通るのに何も思い出さないプロバイダーを配布してしまいかねません。たとえば、`prefetch` の直前に `queue_prefetch` を
呼ぶテストでは、`on_turn_start` がキャッシュを消してしまう問題が隠れてしまいます。

```python
from tests.plugins.memory.provider_harness import ProviderHarness

def test_recall_reaches_the_model():
    with ProviderHarness(MyProvider(), platform="telegram") as h:
        h.turn("my cat is called Miso")
        h.turn("what is my cat called?")
        h.end_session()
    assert "Miso" in h.prefetched[-1]   # prefetch returned it on turn 2
    assert "Miso" in h.latest_recall    # and its <memory-context> block reached turn 2's message
    print(h.hook_order, h.init_kwargs)  # what the provider saw, in order
```

想起の結果は、`h.requests[-1]` ではなく `h.latest_recall` で確かめてください。各リクエストにはそれまでの
ターンも履歴として含まれるため、想起の結果が差し込まれたかどうかに関係なく、ターン 1 のテキストが入っているからです。

テストは、hermes-agent のチェックアウトから `scripts/run_tests.sh` で実行します（テスト一式は `HERMES_HOME` を分離し、
ハーネスはその保存先の設定に `memory.provider` を書き込みます）。

より低い層での通しの書き方は、`tests/agent/test_memory_provider.py` と、その周辺のメモリー関連テスト（`tests/agent/test_memory_session_switch.py`、`tests/agent/test_memory_user_id.py`、`tests/agent/test_memory_provider_init.py`）を参照してください。

```python
from agent.memory_manager import MemoryManager

mgr = MemoryManager()
mgr.add_provider(my_provider)
mgr.initialize_all(session_id="test-1", platform="cli")

# Test tool routing
result = mgr.handle_tool_call("my_tool", {"action": "add", "content": "test"})

# Test lifecycle
mgr.sync_all("user msg", "assistant msg")
mgr.on_session_end([])
mgr.shutdown_all()
```

## CLI コマンドを足す {#adding-cli-commands}

メモリープロバイダープラグインは、自前の CLI サブコマンド群を登録できます（たとえば `hermes my-provider status` や `hermes my-provider config`）。決まった置き方をたどって見つける仕組みなので、本体のファイルに手を入れる必要はありません。

### 仕組み {#how-it-works}

1. プラグインのディレクトリに `cli.py` を置きます
2. argparse の構成を組み立てる `register_cli(subparser)` 関数を定義します
3. メモリープラグインの仕組みが、起動時に `discover_plugin_cli_commands()` でそれを見つけます
4. コマンドが `hermes <provider-name> <subcommand>` として現れます

**有効なプロバイダーだけに現れます:** CLI コマンドが現れるのは、設定の `memory.provider` として自分のプロバイダーが有効になっているときだけです。利用者がそのプロバイダーを設定していなければ、コマンドは `hermes --help` に出てきません。

### 例 {#example}

```python
# plugins/memory/my-provider/cli.py

def my_command(args):
    """Handler dispatched by argparse."""
    sub = getattr(args, "my_command", None)
    if sub == "status":
        print("Provider is active and connected.")
    elif sub == "config":
        print("Showing config...")
    else:
        print("Usage: hermes my-provider <status|config>")

def register_cli(subparser) -> None:
    """Build the hermes my-provider argparse tree.

    Called by discover_plugin_cli_commands() at argparse setup time.
    """
    subs = subparser.add_subparsers(dest="my_command")
    subs.add_parser("status", help="Show provider status")
    subs.add_parser("config", help="Show provider config")
    subparser.set_defaults(func=my_command)
```

### 手本になる実装 {#reference-implementation}

13 個のサブコマンド、エージェントをまたいだ管理（`--target-profile`）、設定の読み書きまでそろった完全な例として、Honcho プラグインの [`cli.py`](https://github.com/plastic-labs/honcho/blob/main/hermes-plugin-honcho/cli.py) を参照してください。

### CLI を含むディレクトリ構成 {#directory-structure-with-cli}

```
plugins/memory/my-provider/
├── __init__.py      # MemoryProvider implementation + register()
├── plugin.yaml      # Metadata
├── cli.py           # register_cli(subparser) — CLI commands
└── README.md        # Setup instructions
```

## プロバイダーは 1 つだけ {#single-provider-rule}

同時に有効にできる外部のメモリープロバイダーは **1 つ** だけです。2 つめを登録しようとすると、MemoryManager が警告を出して拒否します。これは、ツールの定義が膨れ上がることや、保存先どうしがぶつかることを防ぐためです。

## `HERMES_HOME` が残ることの約束（ラッパーが頼れること） {#hermes_home-survival-contract-what-wrappers-can-rely-on}

ここでの対象は、実行環境を Hermes が管理する Python の外にあるサイドカーの venv に置くラッパー型のプロバイダーです（走査されるプラグインのルートに依存関係の定義 — `pyproject.toml`、`pip_dependencies`、`python_dependencies` のどれも — が無いもの。外部または入れ子のサイドカーだけに属する `pyproject.toml` は走査されません）。

- **場所。** `$HERMES_HOME/plugins/<name>/` がエージェントごとのプラグインの置き場所です。`HERMES_HOME` は、有効なコンテキストの上書き、次に `$HERMES_HOME`、次にプラットフォームの既定値の順で決まります。エージェントの分離を保つため、ラッパーやサイドカーを起動するときは `HERMES_HOME` を引き継いでください。`MemoryManager.initialize_all` は、有効な `hermes_home` をすべてのプロバイダーに渡します。
- **残ること。** 通常の Hermes の更新（pm による管理 venv の再構築や置き換えを含む）は、`$HERMES_HOME/plugins/**` を削除も書き換えもしません。インストール済みのラッパーのディレクトリと、その目印のファイル（例: `mnemosyne-wrapper.json`）は残ります。プラグインを明示的に更新・削除する流れ（`hermes uninstall`、`hermes plugins remove`、エージェントの削除、利用者による削除）は、この保証の対象外です。
- **サイドカーの分離。** 依存関係の定義が無いプラグインのルートは、pm のワークスペースの依存関係の集合に加わりません。再同期や venv の再構築をしても、その依存関係を用意することも、そのツリーに触れることもありません。
- **衝突。** 共有 venv を使うネイティブのプラグインでは、依存関係の集合が解決できないと、はっきり失敗します。候補のプラグインは有効化されず、import もされません（受け入れを判断する側が、設定を反映する前に拒否し、プラグインの識別名と依存解決の理由を報告します。再有効化や再試行の手順と、機械で読める pm の受領記録も付きます）。依存関係の解決が、ほかのプラグインを自動で無効にしたり、原因の切り分け（bisect）を走らせたりすることはありません。プラグインの明示的な更新や削除、独立したセキュリティの確認は、別の操作です。
