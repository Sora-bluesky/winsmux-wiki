---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "プラグイン"
description: "プラグインの仕組みで、独自のツール・フック・連携を Hermes に足す"
upstream_path: user-guide/features/plugins.md
upstream_blob: 10f83d5ff2d91d7073c1bb1bb3fb129576af404d
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/plugins
---

# プラグイン {#plugins}

Hermes には、本体のコードに手を入れずに独自のツール・フック・連携を足すためのプラグインの仕組みがあります。

自分用、チーム用、あるいは1つのプロジェクト用に独自のツールを作りたいなら、
たいていはこちらが正しい道です。開発者向けガイドの
[ツールを足す](/hermes/docs/developer-guide/adding-tools/)のページは、`tools/` と `tools/toolsets.py` に置かれる
Hermes 本体の組み込みツール向けです。

**→ [Python のプラグインを書く](/hermes/docs/developer-guide/plugins/sdk-guide/)** — 動く例をひととおり載せた Python SDK のガイドです。

## ざっと見る {#quick-overview}

:::caution 旧来のネイティブ API
この節の構成と例は `register(ctx)` を使っていますが、Python のプラグインでは非推奨になりました。[`@plugin.tool`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-tool) と [`@plugin.on(...)`](/hermes/docs/developer-guide/plugins/sdk/hooks/) を使ってください。まずは[パッケージにツールを1つ入れる](/hermes/docs/developer-guide/plugins/sdk-guide/#put-one-tool-in-a-package)から読むのがおすすめです。
2027年1月31日から、プラグインカタログの CI は、これをまだ使っている Python のプラグインを受け付けなくなります。[いますぐ移行する](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

`plugin.yaml` と Python のコードを入れたディレクトリを `~/.hermes/plugins/` に置くだけです。

```
~/.hermes/plugins/my-plugin/
├── plugin.yaml      # manifest
├── __init__.py      # register() — wires schemas to handlers
├── schemas.py       # tool schemas (what the LLM sees)
└── tools.py         # tool handlers (what runs when called)
```

Hermes を起動すると、自分のツールが組み込みのツールと並んで現れます。モデルはすぐに呼び出せます。

### 動く最小の例 {#minimal-working-example}

`hello_world` というツールを足し、フックでツールの呼び出しをすべて記録する、完成したプラグインです。

**`~/.hermes/plugins/hello-world/plugin.yaml`**

```yaml
name: hello-world
version: "1.0"
description: A minimal example plugin
provides_tools:
  - hello_world
provides_hooks:
  - post_tool_call
```

**`~/.hermes/plugins/hello-world/__init__.py`**

```python
"""Minimal Hermes plugin — registers a tool and a hook."""

import json

def register(ctx):
    # --- Tool: hello_world ---
    schema = {
        "name": "hello_world",
        "description": "Returns a friendly greeting for the given name.",
        "parameters": {
            "type": "object",
            "properties": {
                "name": {
                    "type": "string",
                    "description": "Name to greet",
                }
            },
            "required": ["name"],
        },
    }

    def handle_hello(params, **kwargs):
        del kwargs
        name = params.get("name", "World")
        return json.dumps({"success": True, "greeting": f"Hello, {name}!"})

    ctx.register_tool(
        name="hello_world",
        toolset="hello_world",
        schema=schema,
        handler=handle_hello,
    )

    # --- Hook: log every tool call ---
    def on_tool_call(tool_name, args, result, **kwargs):
        print(f"[hello-world] tool called: {tool_name}")

    ctx.register_hook("post_tool_call", on_tool_call)
```

この2つのファイルを `~/.hermes/plugins/hello-world/` に置いて Hermes を再起動すれば、モデルはすぐに `hello_world` を呼べます。フックのほうは、ツールが呼ばれるたびにログを1行出します。

モデルに見せるツールの説明は `schema["description"]` に書きます。任意で渡せる `ctx.register_tool(description=...)` の値は、それとは別の `ToolEntry` の登録情報です。省略するとスキーマの説明が既定値になりますが、Hermes がその値を、`description` の無いスキーマへ書き戻すことはありません。文言はスキーマ側に1回だけ書くのがおすすめです。両方に値を置くなら、内容を合わせておいてください。モデルが見るのはスキーマ側の値です。

### プロジェクト固有のプラグイン（`./.hermes/plugins/`） {#project-local-plugins}

ゲートウェイは、プロジェクト固有のプラグインを読み込みません。Hermes のセッション（`hermes`、`hermes --tui`、Desktop アプリ、メッセージング、cron）はすべて1つのゲートウェイの中で動きます。ゲートウェイはプロセス全体でプラグインを1回だけ探し、セッションを始めたフォルダーから探すことはありません。そのため、`HERMES_ENABLE_PROJECT_PLUGINS=true` を設定してもセッションには効きません。ゲートウェイと同じマシンで、これを設定したまま、`./.hermes/plugins/` にプラグインがあるフォルダーで CLI や TUI のセッションを始めると、Hermes はそのセッションの始めに警告を出し、同じ行を `gateway.log` にも書きます。

一方、自分のプロセスの中でプラグインを読み込む `hermes` コマンドは、実行したフォルダーにある有効なプロジェクト固有のプラグインを読み込みます。この環境変数を設定しておくと、`hermes plugins list` と `hermes plugins show` にそのフォルダーのプラグインが入手元 `project` として表示され、`hermes plugins enable <name>` と `hermes plugins disable <name>` で有効・無効を切り替えられます。有効にした名前は、その名前のプラグインがあるすべてのフォルダーで効きます。インストール済みのプラグインがすでに同じ名前を持っているときは、コマンドはインストール済みのほうに働きます。完全なキー（`<category>/<folder>`）までインストール済みのプラグインと重なるプロジェクト固有のプラグインは切り替えられないので、先にフォルダーの名前を変えてください。そのほかの `hermes plugins` のコマンドとダッシュボードは、インストール済みのプラグインだけを扱います。

セッションでプラグインを使うには、利用者のプラグインとして入れ（`~/.hermes/plugins/` か `hermes plugins install`）、`hermes plugins enable <name>` で有効にしてください。

## プラグインにできること {#what-plugins-can-do}

:::caution 旧来のネイティブ API
この表の `ctx.*` の呼び出しは、Python のプラグインでは非推奨になりました。[`Plugin`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin) の宣言と [`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services) を使ってください。まずは [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)から読むのがおすすめです。プラグインの種類ごとの SDK の呼び出しは、[差し替えられる仕組み](#pluggable-interfaces--where-to-go-for-each)に載っています。
2027年1月31日から、プラグインカタログの CI は、これらをまだ使っている Python のプラグインを受け付けなくなります。[いますぐ移行する](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

下の `ctx.*` の API は、どれも旧来のプラグインの `register(ctx)` 関数の中で使えます。

| できること | 方法 |
|-----------|-----|
| ツールを足す | `ctx.register_tool(name=..., toolset=..., schema=..., handler=...)` |
| フックを足す | `ctx.register_hook("post_tool_call", callback)` |
| スラッシュコマンドを足す | `ctx.register_command(name, handler, description)` — CLI とゲートウェイのセッションに `/name` を足します |
| コマンドからツールを呼ぶ | `ctx.dispatch_tool(name, args)` — 親エージェントの文脈を自動でつないだ状態で、登録済みのツールを呼びます |
| CLI のコマンドを足す | `ctx.register_cli_command(name, help, setup_fn, handler_fn)` — `hermes <plugin> <subcommand>` を足します |
| メッセージを差し込む | `ctx.inject_message(content, role="user", session_key=... \| origin=...)` - [メッセージを差し込む](#injecting-messages)を参照 |
| 状態メッセージを投稿して書き換える | `handle = ctx.post_message(text)` のあと `handle.edit(text)` — [書き換えられるメッセージを投稿する](#posting-a-live-message)を参照 |
| モデルのターンを始めずにカードを投稿する | `ctx.post_card({"text": ..., "directive": ...}, session_key=...)` — [カードを投稿する](#posting-a-card)を参照 |
| データファイルを同梱する | `Path(__file__).parent / "data" / "file.yaml"` |
| スキルを同梱する | `ctx.register_skill(name, path)` — `plugin:skill` という名前空間になり、`skill_view("plugin:skill")` で読み込みます |
| 環境変数を条件にする | plugin.yaml の `requires_env: [API_KEY]` — `hermes plugins install` の途中で入力を求められます |
| pip で配布する | `[project.entry-points."hermes_agent.plugins"]` |
| ゲートウェイのプラットフォームを登録する（Discord、Telegram、IRC など） | `ctx.register_platform(name, label, adapter_factory, check_fn, ...)` — [プラットフォームのアダプターを足す](/hermes/docs/developer-guide/adding-platform-adapters/)を参照 |
| 画像生成のバックエンドを登録する | `ctx.register_image_gen_provider(provider)` — [画像生成プロバイダーのプラグイン](/hermes/docs/developer-guide/image-gen-provider-plugin/)を参照 |
| 委任の方針を登録する（`delegate_task` の各サブエージェントをどこへ振り分けるか） | `ctx.register_delegation_provider(provider)` — [委任プロバイダーのプラグイン](/hermes/docs/developer-guide/delegation-provider-plugin/)を参照 |
| 動画生成のバックエンドを登録する | `ctx.register_video_gen_provider(provider)` — [動画生成プロバイダーのプラグイン](/hermes/docs/developer-guide/video-gen-provider-plugin/)を参照 |
| 文脈を圧縮するエンジンを登録する | `ctx.register_context_engine(engine)` — [コンテキストエンジンのプラグイン](/hermes/docs/developer-guide/context-engine-plugin/)を参照 |
| ターミナルの実行環境（クラウドのサンドボックス）を登録する | `ctx.register_terminal_environment_provider(provider)` — [ターミナル環境のプラグイン](/hermes/docs/developer-guide/terminal-environment-plugin/)を参照 |
| コンピュータ操作のドライバーを登録する | `ctx.register_computer_use_provider(provider)` — `computer_use.backend` で選ばれます。[コンピュータ操作バックエンドのプラグイン](/hermes/docs/developer-guide/plugins/#computer-use-backend-plugins)を参照 |
| 人の承認を求める画面の出し先を決める | `ctx.register_approval_transport(name, present_fn)` — [承認の伝え方](#approval-transports)を参照 |
| メモリのバックエンドを登録する | `plugins/memory/<name>/__init__.py` で `MemoryProvider` を継承 — [メモリプロバイダーのプラグイン](/hermes/docs/developer-guide/memory-provider-plugin/)を参照（別の探索の仕組みを使います） |
| ホストが持つ LLM 呼び出しを走らせる | `ctx.llm.complete(...)` / `ctx.llm.complete_structured(...)` — 利用者が使っているモデルと認証をそのまま借りて1回だけ生成し、必要なら JSON スキーマで検証します。[プラグインからの LLM 利用](/hermes/docs/developer-guide/plugin-llm-access/)を参照 |
| MCP のツールを呼ぶ（権限つき） | `ctx.call_mcp(server, tool, arguments, timeout=30)` — [プラグインから MCP サーバーを呼ぶ](#calling-mcp-servers-from-plugins)を参照 |
| 推論のバックエンド（LLM プロバイダー）を登録する | `plugins/model-providers/<name>/__init__.py` で `register_provider(ProviderProfile(...))` — [モデルプロバイダーのプラグイン](/hermes/docs/developer-guide/model-provider-plugin/)を参照（別の探索の仕組みを使います） |

:::note スラッシュコマンドのハンドラーはゲートウェイで動く
[`@plugin.command(...)`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-command) か旧来の `ctx.register_command()` で宣言した `/command` は、そのセッションを持つゲートウェイのプロセスの中で、プラグインのフック・ツール・MCP サーバーと並んで動きます。従来の `hermes chat` CLI で打ったコマンドも同じです。SDK のハンドラーは、呼び出し元のセッションが入った [`CommandContext`](/hermes/docs/developer-guide/plugins/sdk/commands/#command-context) を受け取り、作業ディレクトリは `ctx.session.cwd` から読みます。旧来のハンドラーは次のように書きます。

- `print()` を呼ぶのではなく、**文章を戻り値として返します**。print した出力はゲートウェイの標準出力に出るだけで、利用者のチャットには届きません。
- **セッションの作業ディレクトリは `agent.runtime_cwd.resolve_agent_cwd()` で読みます**。`os.getcwd()` はゲートウェイ自身のディレクトリを返すので使いません。ハンドラーが動いているあいだ、ゲートウェイはセッションのディレクトリを固定しています。
- **呼び出し元のセッションはハンドラーのキーワード引数で受け取ります。** `session_id`、`session_key`、`platform`、`source`（送り主の `SessionSource`）を宣言すれば Hermes が渡します。引数 1 つのハンドラーはこれまでどおりそのまま動きます。同じ値はハンドラーの前後で `HERMES_SESSION_*` としても結びつけられる（`from gateway.session_context import get_session_env` で読み、`os.environ` からは決して読みません）ので、ハンドラーが始めた裏の処理は、そのセッションを親として記録します。

従来の CLI は、ハンドラーが動いているあいだずっと返事を待ちます。Ctrl+C で止まるのは待つことであって、ハンドラーではありません。ハンドラーはゲートウェイの中で最後まで動き、その返事は表示されません。コマンドはゲートウェイへの専用のつながりで動くので、実行中もそのセッションの入力・割り込み・ほかのコマンドが止められることはありません。

[Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)か、[スラッシュコマンドを登録する（旧来の方法）](/hermes/docs/developer-guide/plugins/#register-slash-commands)を参照してください。
:::

## プラグインの見つけ方 {#plugin-discovery}

| 入手元 | パス | 使いどころ |
|--------|------|----------|
| 同梱 | `<repo>/plugins/` | Hermes に同梱 — [組み込みプラグイン](/hermes/docs/user-guide/features/built-in-plugins/)を参照 |
| 利用者 | `~/.hermes/plugins/` | 自分用のプラグイン |
| プロジェクト | `.hermes/plugins/` | セッションを動かすゲートウェイは読み込みません。[プロジェクト固有のプラグイン](#project-local-plugins)を参照 |
| pip | `hermes_agent.plugins` の entry_points | 配布されるパッケージ |
| Nix | `services.hermes-agent.extraPlugins` / `extraPythonPackages` | NixOS の宣言的なインストール — [Nix の設定](/hermes/docs/getting-started/nix-setup/#plugins)を参照 |

名前がぶつかったときは、あとの入手元が前のものを上書きします。つまり、同梱のプラグインと同じ名前の自分用プラグインを置くと、そちらが使われます。

### プラグインの下位区分 {#plugin-sub-categories}

それぞれの入手元の中で、Hermes は下位区分のディレクトリも認識し、そこに置かれたプラグインを専用の探索の仕組みへ振り分けます。

| 下位ディレクトリ | 置くもの | 探索の仕組み |
|---|---|---|
| `plugins/`（直下） | 一般のプラグイン — ツール、フック、スラッシュコマンド、CLI のコマンド、同梱のスキル | `PluginManager`（種別: `standalone` か `backend`） |
| `plugins/platforms/<name>/` | ゲートウェイのチャンネルのアダプター（`ctx.register_platform()`） | `PluginManager`（種別: `platform`、1階層深い） |
| `plugins/image_gen/<name>/` | 画像生成のバックエンド（`ctx.register_image_gen_provider()`） | `PluginManager`（種別: `backend`、1階層深い） |
| `plugins/delegation/<name>/` | 委任の方針（`ctx.register_delegation_provider()`）。`default` は現在の振り分けです | `PluginManager`（種別: `backend`、1階層深い） |
| `plugins/memory/<name>/` | メモリのプロバイダー（`MemoryProvider` を継承） | `plugins/memory/__init__.py` にある**専用の読み込み**（種別: `exclusive` — 同時に有効なのは1つ） |
| `plugins/context_engine/<name>/` | 文脈を圧縮するエンジン（`ctx.register_context_engine()`） | `plugins/context_engine/__init__.py` にある**専用の読み込み**（同時に有効なのは1つ） |
| `plugins/model-providers/<name>/` | LLM プロバイダーの定義（`register_provider(ProviderProfile(...))`） | `providers/__init__.py` にある**専用の読み込み**（最初の `get_provider_profile()` の呼び出しで初めて走査されます） |

この表にある登録の呼び出しは、旧来のものです。種類ごとの Python SDK の呼び出しは、[差し替えられる仕組み](#pluggable-interfaces--where-to-go-for-each)を参照してください。

`~/.hermes/plugins/model-providers/<name>/` に置いた利用者側のプラグインは、同じ名前の同梱のモデルプロバイダーを上書きします（`register_provider()` では最後に書いたものが勝ちます）。そのためリポジトリを編集せずに組み込みのプロバイダー定義を差し替えられます。メモリのプロバイダーは逆向きです。`~/.hermes/plugins/memory/<name>/` については、名前がぶつかると**同梱側**が勝ちます（同梱、利用者、プロジェクト、entry points の順で、最初に見つかったものが勝ちます）。ですから利用者側のメモリプロバイダーには固有の名前が要ります。

## プラグインは明示的に有効にするもの（いくつか例外あり） {#plugins-are-opt-in-with-a-few-exceptions}

**一般のプラグインと、利用者が入れたバックエンドは既定で無効です。** 探索では見つかるので `hermes plugins` や `/plugins` には出てきますが、`~/.hermes/config.yaml` の `plugins.enabled` に名前を足すまで、フックやツールを持つものは何も読み込まれません。これで、第三者のコードが自分の同意なしに動くことはなくなります。

:::note `plugins.enabled` が効くのはプラグインだけです
`~/.hermes/hooks/<name>/` 以下の[ゲートウェイのイベントフック](/hermes/docs/user-guide/features/hooks/#gateway-event-hooks)はプラグインではなく、`plugins.enabled` や `plugins.disabled` の対象では**ありません**。あのディレクトリは、置いたこと自体が信頼の表明です。正しい `HOOK.yaml` と `handler.py` を持つサブディレクトリは、起動時にゲートウェイが読み込みます。ファイルをそこに置くことが、有効にする操作そのものです。[ゲートウェイのフックの信頼の考え方](/hermes/docs/user-guide/features/hooks/#gateway-hook-trust)を参照してください。
:::

```yaml
plugins:
  enabled:
    - my-tool-plugin
    - disk-cleanup
  disabled:       # optional deny-list — always wins if a name appears in both
    - noisy-plugin
  # Optional: deadline (seconds) for each Git clone, fetch or checkout
  # during plugin installation, including automatic memory-provider migration.
  # Default 300; values above 3600 are clamped. A subdirectory install
  # (owner/repo/path/to/plugin) downloads only that folder's files.
  clone_timeout_seconds: 300
  # Optional: wall-clock cap (seconds) for timeout-bounded in-process Python
  # plugin hook callbacks (hot-path observers + pre_tool_call). Default 30;
  # set 0 to disable; values above 600 are clamped. Timed-out pre_tool_call
  # callbacks fail closed (block the tool). Caller-thread hooks such as
  # subagent_stop are never moved onto a timeout worker.
  # Shell hooks keep their own per-entry timeout under the top-level hooks: key.
  hook_callback_timeout: 30
  # Optional: deadline (seconds) for one plugin's import + register() at load.
  # A plugin that overruns it is skipped with the reason "load timed out after
  # Ns" (reported like any other load failure: the startup warning and the
  # in-session `/plugins` listing) and the remaining plugins keep loading; the
  # stuck thread is abandoned. Default 10; set 0 to disable; values above 600
  # are clamped.
  load_timeout_seconds: 10
  # Optional: characters all plugin system-prompt sections share in one prompt.
  # Default 0: the limit a context file such as AGENTS.md gets for the session's model.
  system_prompt_sections_max_chars: 0
```

状態を切り替える方法は3つあります。

```bash
hermes plugins                    # interactive toggle (space to check/uncheck)
hermes plugins enable <name>      # add to allow-list
hermes plugins disable <name>     # remove from allow-list + add to disabled
```

ツールの選択を保存している場合（`hermes tools` で保存し、`platform_toolsets` にツールセットが明示的に並んでいる場合）、プラグインを無効にするとそのツールセットも保存済みの一覧から外れ、有効にすると一覧に戻ります。
CLI でも、Desktop / TUI / ダッシュボードの切り替えでも同じ動きです。選択を保存していなければ一覧には触れません。
プラグインのツールセットは、もともと既定でオンになっているからです。

`hermes plugins install owner/repo` のあとに `Enable 'name' now? [y/N]` と聞かれます。既定は「いいえ」です。スクリプトから入れるときは `--enable` か `--no-enable` でこの確認を飛ばせます。メモリプロバイダー（`__init__.py` で `MemoryProvider` を登録するプラグイン）の場合は、代わりに `Use 'name' as the memory provider now?` と聞かれます。「はい」（または `--enable`）を選ぶと `memory.provider` が設定されます。プロバイダーを有効にする切り替えはこれだけです。「いいえ」を選ぶと、設定は `hermes memory setup` に任せたままになります。

同じ結果を再現できるようにするには、変わらないコミットをそのまま固定してください（タグ、ブランチ、
短縮した SHA は受け付けられません）。

```bash
hermes plugins install owner/repo --ref 0123456789abcdef0123456789abcdef01234567
```

Hermes はそのコミットを detached でチェックアウトし、`HEAD` が指定された SHA と
完全に一致することを確かめ、正式な入手元・入れたリビジョン・固定の状態を現在の
エージェントに記録します。`hermes plugins update` は固定されたプラグインを動かすことを拒みます。
新しいコミットにするときは
`hermes plugins install <source> --force --ref <new-commit>` で明示してください。更新と同じく、
入れたときと同じ入手元から強制的に入れ直した場合も、コードは置き換わりますが手元のファイルは残ります。
git で追跡していないファイルや git が無視するファイルはそのまま残り、追跡しているファイルへの変更は
`~/.hermes/plugins-backup/<name>-<sha>/` にコピーされます。別の入手元から入れ直すと、まっさらな状態から
始まります。プラグインを完全に初期化したいときは、先に `hermes plugins remove` で取り除いてください。
エージェントの手元に置かれるインストールの情報には、設定値・環境の値・秘密の情報・
権限の付与はいっさい含まれません。

同じ固定は Hermes Desktop でも使えます。**Skills → Plugins → Install from
Git** に *Pin to commit* の欄があり、40文字の SHA をそのまま入れられます。プラグインの一覧では、
固定して入れたものすべてに `pinned @ <sha8>` のバッジが付くので、チーム全員が同じコミットで
動かしているかを確かめられます。`hermes plugins list` は Source の列に
固定を表示します（`git pinned@<sha8>`）。固定は、下で説明する保存された資格情報を通して、
非公開のリポジトリでも使えます。

### 非公開のリポジトリから入れる {#installing-from-a-private-repository}

`hermes plugins install` は対話せずにクローンします（利用者名やパスワードを尋ねることは
ありません）。ですから非公開のリポジトリには、Hermes が自力で見つけられる資格情報が要ります。
クローン、`--ref` を付けた取得、`hermes plugins update` の pull は、どれもまず匿名で試されます。
公開リポジトリが資格情報を目にすることはないので、古くなったトークンや失効したトークンが
公開リポジトリのインストールを壊すことはありません。相手側が匿名のアクセスを断ったときにだけ、
Hermes は資格情報を探します。`https://` の入手元では、次の順に試します。

1. `.env` の `GITHUB_TOKEN` か `GH_TOKEN`（GitHub のホストのみ）。
2. `gh` CLI のログイン（`gh auth login`）。こちらも GitHub のホストのみ。
3. そのホスト向けの git の資格情報ヘルパー（`git credential fill`）。資格情報がすでに
   保存されていれば、GitLab、Bitbucket、自前で立てたサーバーでも使えます。

資格情報は、そのインストールや更新のときだけの HTTP ヘッダーとして送られます。
プラグインの `.git/config` やインストールの情報に書き込まれることはありません。
SSH の入手元（`git@host:owner/repo.git`）は、従来どおり ssh-agent を通して認証します。
同じ探し方は、`hermes plugins update`、git からのカタログ経由の MCP のインストール、
git の URL から取得するエージェントの配布にも当てはまります。

`hermes doctor` は、設定された `GITHUB_TOKEN`/`GH_TOKEN` を `api.github.com` へ送って確かめ
（**API Connectivity** の項目です）、GitHub に断られたときは、その変数名と、期限切れのトークンを
持っている `.env` ファイルを名指しします。取り除くか差し替えるかの判断ができます。

### 許可リストが対象にしないもの {#what-the-allow-list-does-not-gate}

いくつかの種類のプラグインは `plugins.enabled` を通りません。Hermes に組み込まれた土台の一部で、既定で止めてしまうと基本的な機能が動かなくなるからです。

| プラグインの種類 | 代わりに有効になる方法 |
|---|---|
| **同梱のプラットフォームのプラグイン**（`plugins/platforms/` 以下の LINE、Teams など） | 同梱のゲートウェイのチャンネルをすべて使えるよう、自動で読み込まれます。実際のチャンネルは `config.yaml` の `gateway.platforms.<name>.enabled` で有効にします。 |
| **同梱のバックエンド**（`plugins/image_gen/` 以下の画像生成プロバイダーなど） | 既定のバックエンドがそのまま動くよう、自動で読み込まれます。選択は `config.yaml` の `<category>.provider` で行います（例: `image_gen.provider: openai`）。 |
| **メモリのプロバイダー**（`plugins/memory/`） | すべて見つけられますが、有効になるのはちょうど1つで、`config.yaml` の `memory.provider` で選びます。 |
| **コンテキストエンジン**（`plugins/context_engine/`） | すべて見つけられますが、有効になるのは1つで、`config.yaml` の `context.engine` で選びます。 |
| **モデルのプロバイダー**（`plugins/model-providers/`） | `plugins/model-providers/` 以下の同梱のプロバイダーは、最初の `get_provider_profile()` の呼び出しで見つかって登録されます。利用者は `--provider` か `config.yaml` で、そのつど1つ選びます。 |
| **pip で入れた `backend` のプラグイン** | `plugins.enabled` で明示的に有効にします（一般のプラグインと同じ）。 |
| **利用者が入れたプラットフォーム**（`~/.hermes/plugins/platforms/` 以下） | `plugins.enabled` で明示的に有効にします。第三者のゲートウェイのアダプターには、はっきりした同意が要ります。 |

まとめると、**「そのまま動く」同梱の土台は自動で読み込まれ、第三者の一般のプラグインは自分で有効にする**、ということです。`plugins.enabled` の許可リストは、利用者が `~/.hermes/plugins/` に置いた任意のコードのための関門です。

### 承認の伝え方 {#approval-transports}

承認の伝え方（approval transport）は、Hermes が出すツールの承認要求を、**人がどこで見て、どこで答えるか**を
変えるものです。あるコマンドに承認が要るかどうかを決めるものではありませんし、
権限の方針を書くための API でもありません。

```python
from hermes_sdk import Plugin

plugin = Plugin()

def present(request):
    # Deliver request.command and request.description to your UI, wait for
    # its authenticated human response, then return a request-bound decision.
    choice = send_to_my_ui_and_wait(request)  # once/session/always/deny
    return request.respond(choice)

plugin.approval_transport("my-ui", present)
```

まずは [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)から読んでください。詳しい仕様は [`Plugin.approval_transport`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-approval-transport) に載っています。
旧来のプラグインでは、`register(ctx)` の中で `ctx.register_approval_transport("my-ui", present)` を呼びます。

`present` は同期でも非同期でもかまいません。Hermes はこれを上限つきのワーカーで実行し、
プラグインがやらなくても正式な `approvals.timeout` を守ります。
要求は変更できず、伏せ字処理済みの表示用の文言、ホスト側の提示の種類（`cli` か `gateway`）、
ホストのタイムアウト、選べる選択肢、そして中身の分からない要求の ID とダイジェストを持ちます。
戻り値は
`request.respond(choice)` の結果にしてください。要求に結び付いていない辞書や、古くなった・変わった
要求の ID やダイジェストは拒まれます。ホストが提示していない範囲をプラグインが返すことはできません
（たとえば1回かぎりの要求に対する `always`）。

登録しただけでは何も起きません。プラグインを有効にすることと、その伝え方を `security.approval.transport` で明示的に選ぶことは、
別々の同意の手順です。

```yaml
plugins:
  enabled: [my-approval-plugin]

security:
  approval:
    transport: my-ui
    transport_fallback: deny     # default
```

伝え方の側で例外が出たとき、タイムアウトしたとき、登録が見つからないとき、選択肢が不正なとき、
応答が古いときは、既定で拒否になります。選んだ伝え方が失敗したときに、あえて通常の
CLI / TUI / ゲートウェイ / ACP の画面に承認を出したいなら、
`transport_fallback: builtin` にしてください。この明示的な設定が無いかぎり、Hermes が
承認を別の画面に出すことはありません。

強制的な遮断、sudo の標準入力の保護、利用者の拒否ルール、要求の結び付け、許される範囲、
保存、フック、最終的な許可の判断は、引き続き Hermes が持ちます。
強制的に遮断されるコマンドは、伝え方のコールバックが呼ばれる前に止められます。この仕組みには
**プラグイン側の承認方針も、自動許可のコールバックも、必須の `pre_tool_call` の方針も**、意図的に
置かれていません。将来、承認方針を扱えるようにする場合はプラグインの権限同意の考え方を使うかも
しれませんが、伝え方を選んだことがそれを与えるわけではありません。

### 以前から使っている人向けの移行 {#migration-for-existing-users}

プラグインを明示的に有効にする方式の Hermes（設定スキーマ v21 以降）へ上げると、`~/.hermes/plugins/` にすでに入っていて `plugins.disabled` に入っていなかった利用者のプラグインは、**自動的に** `plugins.enabled` へ引き継がれます。いまの設定はそのまま動きます。同梱の単体プラグインは引き継がれません。以前から使っている人でも、明示的に有効にする必要があります。（同梱のプラットフォームやバックエンドのプラグインは、そもそも関門の対象ではなかったので、引き継ぎも要りません。）

## 使えるフック {#available-hooks}

プラグインは、いま `hermes_cli.plugins.VALID_HOOKS` が受け付ける51個の生涯イベントを登録できます。正確なタイミング、戻り値の扱い、渡される項目、プライバシー上の注意については、**[イベントフックの一覧](/hermes/docs/user-guide/features/hooks/#shipped-plugin-hook-catalog)**が正本です。Python SDK のプラグインは `@plugin.on(...)` でイベントを受け取ります。それぞれの指定がどのイベントに当たるかは、[フックの対象](/hermes/docs/developer-guide/plugins/sdk/hooks/)に載っています。

| 説明のための分類 | 同梱のフック |
|---|---|
| **指示・制御** | `pre_tool_call`, `pre_llm_call`, `pre_verify`, `pre_gateway_dispatch` |
| **変換** | `transform_tool_result`, `transform_terminal_output`, `transform_llm_output`, `pre_transcription` |
| **観測** | `on_tool_start`, `post_tool_call`, `post_llm_call`, `pre_api_request`, `post_api_request`, `api_request_error`, `pre_auxiliary_call`, `post_auxiliary_call`, `on_stream_start`, `on_stream_delta`, `on_stream_end`, `on_interim_message`, `on_session_start`, `on_session_end`, `on_session_finalize`, `on_session_reset`, `post_compaction`, `post_curator_run`, `on_session_delete`, `agent_loop_stopped`, `on_skill_lifecycle`, `subagent_start`, `subagent_stop`, `pre_approval_request`, `post_approval_response`, `on_human_input_request`, `on_human_input_resolved`, `on_session_prompt`, `on_session_prompt_settled`, `pre_command`, `kanban_task_claimed`, `kanban_task_completed`, `kanban_task_blocked` |

この分類はいまの動きを説明するもので、これからの命名の規則を定めるものではありません。プラグインのミドルウェアは、引き続き別の登録先・別の面として扱われます。
## プラグインの種類 {#plugin-types}

Hermes のプラグインは4種類です。

| 種類 | 何をするか | 選び方 | 置き場所 |
|------|-------------|-----------|----------|
| **一般のプラグイン** | ツール、フック、スラッシュコマンド、CLI のコマンドを足す | 複数選択（有効・無効） | `~/.hermes/plugins/` |
| **メモリのプロバイダー** | 組み込みのメモリを置き換える、または補う | 単一選択（有効なのは1つ） | `plugins/memory/` |
| **コンテキストエンジン** | 組み込みの文脈の圧縮を置き換える | 単一選択（有効なのは1つ） | `plugins/context_engine/` |
| **モデルのプロバイダー** | 推論のバックエンドを定義する（OpenRouter、Anthropic など） | 複数登録し、`--provider` / `config.yaml` で選ぶ | `plugins/model-providers/` |

メモリのプロバイダーとコンテキストエンジンは**プロバイダー型のプラグイン**で、それぞれ同時に有効にできるのは1つだけです。モデルのプロバイダーもプラグインですが、多数が同時に読み込まれ、利用者が `--provider` か `config.yaml` でそのつど1つ選びます。一般のプラグインは、どんな組み合わせでも有効にできます。

## 差し替えられる仕組み — それぞれの行き先 {#pluggable-interfaces--where-to-go-for-each}

上の表はプラグインの4分類を示していますが、「一般のプラグイン」の中でも Python SDK の `Plugin` オブジェクトはいくつも別々の拡張の口を宣言できますし、Hermes は Python のプラグインの仕組みの外にある拡張（設定で動くバックエンド、シェルのフックで動くコマンド、外部のサーバーなど）も受け入れます。作りたいものに合ったドキュメントは、この表から探してください。

| 足したいもの | 方法 | 書き方のガイド |
|---|---|---|
| LLM が呼べる**ツール** | Python SDK — [`@plugin.tool`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-tool) | [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/) · [旧来のガイド](/hermes/docs/developer-guide/plugins/) · [ツールを足す](/hermes/docs/developer-guide/adding-tools/)（本体のツール） |
| **生涯イベントのフック**（LLM の前後、セッションの開始・終了、ツールの絞り込み） | Python SDK — [`@plugin.on(...)`](/hermes/docs/developer-guide/plugins/sdk/hooks/) | [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/) · [フックの一覧](/hermes/docs/user-guide/features/hooks/)（旧来の名前と渡される項目） |
| CLI / ゲートウェイ向けの**スラッシュコマンド** | Python SDK — [`@plugin.command(...)`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-command) | [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/) · [旧来のガイド](/hermes/docs/developer-guide/plugins/#register-slash-commands) · [CLI を広げる](/hermes/docs/developer-guide/extending-the-cli/) |
| `hermes <thing>` の**サブコマンド** | Python SDK — [`@plugin.cli_command(...)`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-cli-command) | [CLI のサブコマンドを足す](/hermes/docs/developer-guide/plugins/sdk-guide/#add-a-cli-subcommand) · [旧来のガイド](/hermes/docs/developer-guide/plugins/#register-cli-commands) · [CLI を広げる](/hermes/docs/developer-guide/extending-the-cli/) |
| プラグインが同梱する**スキル** | Python SDK — [`plugin.skill(...)`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-skill) | [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/) · [旧来のガイド](/hermes/docs/developer-guide/plugins/#bundle-skills) · [スキルを作る](/hermes/docs/developer-guide/creating-skills/) |
| **推論のバックエンド**（LLM のプロバイダー: OpenAI 互換、Codex、Anthropic-Messages、Bedrock） | Python SDK — `plugin.model_provider(...)` か `plugin.provider(...)` に [`ProviderProfile`](/hermes/docs/developer-guide/plugins/sdk/provider-profile/#provider-profile) を渡します。置き場所は `plugins/model-providers/<name>/` です | [プロバイダーとプラットフォーム](/hermes/docs/developer-guide/plugins/sdk-guide/#providers-and-platforms) · [旧来のガイド](/hermes/docs/developer-guide/model-provider-plugin/) · [プロバイダーを足す](/hermes/docs/developer-guide/adding-providers/) |
| **ゲートウェイのチャンネル**（Discord / Telegram / IRC / Teams など） | Python SDK — `plugin.platform(...)` に [`Platform`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform) を渡します | [プロバイダーとプラットフォーム](/hermes/docs/developer-guide/plugins/sdk-guide/#providers-and-platforms) · [旧来のガイド](/hermes/docs/developer-guide/adding-platform-adapters/) |
| **メモリのバックエンド**（Honcho、Mem0、Supermemory など） | Python SDK — `plugin.memory(factory)` を [`MemoryProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#memory-provider) と組み合わせて使います | [プロバイダーとプラットフォーム](/hermes/docs/developer-guide/plugins/sdk-guide/#providers-and-platforms) · [旧来のガイド](/hermes/docs/developer-guide/memory-provider-plugin/) |
| **文脈の圧縮のやり方** | Python SDK — `plugin.provider(...)` に [`ContextEngine`](/hermes/docs/developer-guide/plugins/sdk/providers/#context-engine) を渡します | [プロバイダーとプラットフォーム](/hermes/docs/developer-guide/plugins/sdk-guide/#providers-and-platforms) · [旧来のガイド](/hermes/docs/developer-guide/context-engine-plugin/) |
| **画像生成のバックエンド**（DALL·E、SDXL など） | Python SDK — `plugin.provider(...)` に [`ImageGenProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#image-gen-provider) を渡します | [プロバイダーとプラットフォーム](/hermes/docs/developer-guide/plugins/sdk-guide/#providers-and-platforms) · [旧来のガイド](/hermes/docs/developer-guide/image-gen-provider-plugin/) |
| **委任の方針**（サブエージェントごとにエージェントや名前付きのモデルを選ぶもの） | Python SDK — `plugin.provider(...)` に [`DelegationProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#delegation-provider) を渡します。`delegation.backend` で選ばれます | [プロバイダーとプラットフォーム](/hermes/docs/developer-guide/plugins/sdk-guide/#providers-and-platforms) · [旧来のガイド](/hermes/docs/developer-guide/delegation-provider-plugin/) |
| **動画生成のバックエンド**（Veo、Kling、Pixverse、Grok-Imagine、Runway など） | Python SDK — `plugin.provider(...)` に [`VideoGenProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#video-gen-provider) を渡します | [プロバイダーとプラットフォーム](/hermes/docs/developer-guide/plugins/sdk-guide/#providers-and-platforms) · [旧来のガイド](/hermes/docs/developer-guide/video-gen-provider-plugin/) |
| **コンピュータ操作のドライバー**（`computer_use` ツールの裏でデスクトップを操作するもの） | Python SDK — `plugin.provider(...)` に [`ComputerUseProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#computer-use-provider) を渡します。`computer_use.backend` で選ばれます | [プロバイダーとプラットフォーム](/hermes/docs/developer-guide/plugins/sdk-guide/#providers-and-platforms) · [旧来のガイド](/hermes/docs/developer-guide/plugins/#computer-use-backend-plugins) |
| **音声合成のバックエンド**（Piper、VoxCPM、Kokoro、xtts、声の複製のスクリプトなど、どんな CLI でも） | 設定で書く方法（おすすめ） — `config.yaml` の `tts.providers.<name>` に `type: command` で宣言します。または Python SDK — シェルのひな形では足りない Python SDK やストリーミングのエンジンには、`plugin.speech(...)` に [`TTSProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#ttsprovider) を渡します。 | [音声合成の設定](/hermes/docs/user-guide/features/tts/#custom-command-providers) · [音声のプロバイダーを結び付ける](/hermes/docs/developer-guide/plugins/sdk-guide/#bind-speech-providers-to-a-profile) · [旧来の Python のガイド](/hermes/docs/user-guide/features/tts/#python-plugin-providers) |
| **音声認識のバックエンド**（whisper.cpp、独自の whisper のバイナリ、手元の音声認識の CLI など） | 設定で書く方法（おすすめ） — `config.yaml` の `stt.providers.<name>` に `type: command` で宣言するか、従来からある単一コマンドの抜け道として `HERMES_LOCAL_STT_COMMAND` を設定します。または Python SDK — Python SDK のエンジン（OpenRouter、SenseAudio、Gemini-STT など）には、`plugin.speech(...)` に [`TranscriptionProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#transcription-provider) を渡します。 | [音声認識の設定](/hermes/docs/user-guide/features/tts/#stt-custom-command-providers) · [音声のプロバイダーを結び付ける](/hermes/docs/developer-guide/plugins/sdk-guide/#bind-speech-providers-to-a-profile) · [旧来の Python のガイド](/hermes/docs/user-guide/features/tts/#python-plugin-providers-stt) |
| **MCP 経由の外部のツール**（ファイルシステム、GitHub、Linear、Notion など、どの MCP サーバーでも） | 設定で書く方法 — `config.yaml` に `command:` か `url:` を添えて `mcp_servers.<name>` を宣言します。Hermes がそのサーバーのツールを自動で見つけ、組み込みのツールと並べて登録します。 | [MCP](/hermes/docs/user-guide/features/mcp/) |
| **スキルの入手元を足す**（独自の GitHub リポジトリ、非公開のスキルの索引） | CLI — `hermes skills tap add <repo>` | [スキルのハブ](/hermes/docs/user-guide/features/skills/#skills-hub) · [独自の tap を公開する](/hermes/docs/user-guide/features/skills/#publishing-a-custom-skill-tap) |
| **ゲートウェイのイベントフック**（`gateway:startup`、`session:start`、`agent:end`、`command:*` で発火） | `HOOK.yaml` と `handler.py` を `~/.hermes/hooks/<name>/` に置く | [イベントフック](/hermes/docs/user-guide/features/hooks/#gateway-event-hooks) |
| **シェルのフック**（イベントでシェルのコマンドを走らせる — 通知、監査のログ、デスクトップの警告） | 設定で書く方法 — `config.yaml` の `hooks:` の下に宣言します | [シェルのフック](/hermes/docs/user-guide/features/hooks/#shell-hooks) |

:::note
すべてが Python のプラグインというわけではありません。拡張の口のいくつかは、意図的に**設定で書くシェルのコマンド**（音声合成、音声認識、シェルのフック）になっていて、手元にすでにある CLI が、Python を書かずにそのままプラグインになります。別のいくつかは、エージェントが接続してツールを自動登録する**外部のサーバー**（MCP）です。そして**置くだけのディレクトリ**（ゲートウェイのフック）は、独自のマニフェストの形式を持ちます。自分の使い方に合った作り方の面を選んでください。上の表の各ガイドには、置き換え文字列、見つけ方、例がそれぞれ載っています。
:::

## NixOS で宣言的に入れる {#nixos-declarative-plugins}

NixOS では、モジュールの選択肢からプラグインを宣言的に入れられます。`hermes plugins install` は要りません。詳しくは **[Nix の設定ガイド](/hermes/docs/getting-started/nix-setup/#plugins)** を参照してください。

```nix
services.hermes-agent = {
  # Directory plugin (source tree with plugin.yaml)
  extraPlugins = [ (pkgs.fetchFromGitHub { ... }) ];
  # Entry-point plugin (pip package)
  extraPythonPackages = [ (config.services.hermes-agent.package.python.pkgs.buildPythonPackage { ... }) ];
  # Enable in config
  settings.plugins.enabled = [ "my-plugin" ];
};
```

宣言的に入れたプラグインは `nix-managed-` を付けたシンボリックリンクになります。手で入れたプラグインと共存でき、Nix の設定から外すと自動で片付けられます。

## プラグインを管理する {#managing-plugins}

```bash
hermes plugins                               # unified interactive UI
hermes plugins list                          # table: enabled / disabled / not enabled (bundled backends,
                                             # platforms and the live memory.provider count as enabled)
hermes plugins search <term>                 # search the Hermes plugin catalog
hermes plugins install <name>                # install a catalog entry (repo @ reviewed pinned SHA)
hermes plugins install user/repo             # install from Git, then prompt Enable? [y/N]
hermes plugins install user/repo --enable    # request enable; dependency consent still applies
hermes plugins install user/repo --no-enable # install but leave disabled (no prompt)
hermes plugins update my-plugin              # pull latest (local edits are autostashed and re-applied)
hermes plugins update my-plugin --force      # same, accepting a caution security-scan verdict without the question
hermes plugins update                        # list every plugin with an update, then "Update all N? [Y/n]"
hermes plugins update --yes                  # same, without the question (scripts, cron; required without a terminal)
hermes plugins remove my-plugin              # uninstall; also drops it from plugins.enabled/disabled/entries
                                             # and resets memory.provider when it was the live provider
hermes plugins enable my-plugin              # add to allow-list
hermes plugins disable my-plugin             # remove from allow-list + add to disabled (bundled platforms:
                                             # either spelling works, e.g. photon-platform or platforms/photon)
hermes plugins capabilities [my-plugin]      # declared vs granted capabilities
hermes plugins config my-plugin              # view and edit the plugin's settings (interactive editor);
                                             # a terminal install also lists them and asks "Edit these now?"
hermes plugins idle-tasks [my-plugin]        # background idle jobs plugins registered: last run, next run
hermes plugins idle-tasks my-plugin --pause suggest   # stop one until --resume
hermes plugins check-updates                 # read-only: is any installed plugin outdated?
hermes plugins adopt my-plugin               # track a self-cloned plugin dir (read its git origin)
hermes plugins trust-update-url my-plugin    # confirm a changed update_url after review
```

### 更新の確認と入手元の記録 {#update-checks-and-provenance}

Hermes は、Git から入れたときの入手元とリビジョンを `.install-metadata.json` に記録します。
固定せずに追跡しているインストールは、保存された入手元のリモートの HEAD か、一致する保存済みの
`update_url` のフィードと比べられます。固定したインストールは固定されたままです。自分でクローンしたディレクトリは、
`hermes plugins adopt NAME` を実行してはじめて追跡されるインストールになります。
ほかの場所にあるチェックアウトへのリンクになっているプラグインのディレクトリは、追跡されることがありません。
Hermes はプラグインのディレクトリの外にあるファイルを変えないからです。更新はそのチェックアウトで pull し、
プラグインを取り除くときはリンクを削除してください。
手でコピーしたディレクトリや、入手元の記録とずれたディレクトリには、診断のための案内が出ます。
pip のエントリーポイントのプラグインは、それを持つ配布パッケージで入手できるバージョンを報告できます。
ただし、その確認によって Git で管理されるインストールに変わるわけではありません。

`hermes plugins check-updates` はプラグインのファイルに手を加えません。ゲートウェイの定期的な確認は、
`plugins.auto_update_check_hours` の時期が来たときに走ります。既定は 24 時間で、
`0` にすると止まります。その結果は `hermes pm status` と
デスクトップの同期状況の画面で見られます。別の間隔を設定すれば、1 日 1 回という固い上限があるわけではありません。

`hermes plugins update` を名前なしで実行すると、同じ確認を行い、更新できるプラグインを一覧にします。
対象はカタログから入れたもの（審査済みのカタログのコミットに固定し直されます）と、追跡している Git のインストール
（pull されます）です。飛ばすプラグインについても、すべて名前と理由を示します。理由は、固定されている、`--ref` で留めている、
修正が必要、状態が分からない、Hermes が更新しない pip の配布パッケージである、のいずれかです。端末では一度だけ確認したあと、
`hermes plugins update NAME` と同じ経路で 1 つずつ更新するので、新しい権限、広がったカタログの固定、
スキャンの指摘は、プラグインごとに改めて確認されます。1 つが失敗しても残りは止まりません。最後の要約には、
更新できたもの、すでに最新だったもの、失敗したものとその理由が並びます（1 つでも失敗すれば終了コードは 1 です）。
端末が無い場合は一覧を表示するだけで、`--yes` を付けない限り何も更新しません。`--yes` を付けた場合、
同意の確認は、対話できないほかの更新と同じく安全側に倒れます（新しい権限は付与されず、`verified` や `community` の広がったカタログの固定と、有効になっていない `tier: official` のカタログの固定は適用されません）。

自動更新は既定でオンです（`plugins.auto_apply: true`）。ゲートウェイの定期的な確認が、同じカタログの固定のし直しと
追跡している Git の pull を自分で適用します。オフにするには、`hermes plugins auto-update off` を実行します
（Desktop の Plugins タブにある **Auto-update** のスイッチを使うか、
`plugins.auto_apply: false` を設定してもかまいません）。オフにすると、プラグインが更新されるのは
`hermes plugins update` を実行したときだけになります。自分で明示した値はそのまま保たれます。更新のあと、どのアプリでも
次に開いたチャットの冒頭に、一度だけお知らせが出ます。更新されたプラグイン（古いコミット → 新しいコミット）と、
確認が必要なプラグインが、実行するコマンドとともに名前で示されます。
Desktop では、**Details** を開くと、更新が止まった理由を確かめてコマンドをコピーできます。
**Open the Plugins tab** を選ぶと、そのエージェントのプラグインを表示できます。どちらの操作でも、更新はインストールされません。
どちらの経路でも、更新時のセキュリティスキャンが走ります。また、人の手を介さない更新が、
`verified` や `community` の広がったカタログの固定、有効になっていない `tier: official` の広がったカタログの固定、
広がった Git の更新（新しいツール、フック、権限、必須の環境変数、MCP サーバーの起動）、新しい権限、Git の更新に対する caution のスキャン判定を
受け入れることはありません。これらは、自分で更新を実行するまで待たされます。（カタログの固定のし直しは caution の
判定を受け入れます。その固定は、カタログに受け入れられたときに審査する人が読んでいるからです。）
有効な `tier: official` のインストールに対するカタログの固定のし直しでは、範囲が広がるときの確認と、
新しい Python の依存についての確認を省きます。その場合も、`dangerous` のスキャン判定、
`requires_hermes`、`--ref` による留め置き、無効な状態から `model-provider` として有効になる場合の扱い、
ホスト側の権限を別に管理する付与の記録は、変わらず効きます。無効にしているか有効になっていない
`tier: official` のインストール、`verified`、`community`、Git の更新では、これまでどおり確認が入ります。
自動更新は、固定したもの・手で入れたもの・記録とずれたもの・pip の配布パッケージの行を扱いません。
カタログのプラグインを、カタログの固定とは別のコミットで `--ref` を付けて入れた場合も扱いません。
そのプラグインは、名前を指定して更新する（`hermes plugins update <name>`）まで、選んだコミットのままです。
名前なしの `hermes plugins update` を含め、「すべて更新」はどれもこれを飛ばします。カタログの固定と同じ
`--ref` は、ふつうのカタログのインストールとして記録されるので、自動更新はカタログに合わせてそれを動かします。
自動更新が、カタログのプラグインを古いコミットへ動かすことはありません。最新のカタログをダウンロードできず
（オフラインか、60 秒のダウンロードの持ち時間に間に合わない場合）、Hermes に同梱のカタログがインストール済みのものより
古いときは、更新の状態は不明と報告され、何も変わりません。有効になっていない `tier: official`、`verified`、`community`、
Git の更新で新しく必要になった Python の依存も、人の手を介さずにインストールされることはありません。その更新は、
端末で `hermes plugins update <name>` を実行するまで待ちます。有効にしていないプラグインをオンにしてしまう更新
（新しい版が `kind: model-provider` を宣言していて、`plugins.enabled` の項目が無くても読み込まれるもの）も
同じです。端末では更新の前に確認が入り、人の手を介さない場合は適用されません。
`hermes update` が、動いているゲートウェイのコードを置き換えたあとは、ゲートウェイは自分の再起動を
待ってからプラグインの更新を適用します。
自動更新はゲートウェイの保守用のスレッドで動くので、セッションの開始を遅らせることはなく、オフラインのときの確認も警告が 1 つ出るだけです。
定期的な確認で更新されたコードは、新しいセッションで読み込まれます。動いているセッションは、すでに import したコードを
使い続けます。この設定はエージェントごとです。

**開いている Desktop アプリの再起動は要りません。** 同じコンピューターでプラグインが更新されると（端末からでも、
自動更新でも）、開いているすべてのウィンドウで、そのプラグインのページが 10 秒ほどのうちに切り替わります。ほかのプラグインやチャットには
影響しません。入力したまままだ送っていない文章があるウィンドウでは、その文章を送るか、消すか、閉じるまで、ページは元のまま残ります。

**別のコンピューターの Hermes につないだ Desktop。** プラグインのページはアプリの中で動くので、Desktop は
自分用のコピーを持っています。つないだ先のコンピューターでプラグインが更新されると（そのコンピューターの端末から、自動更新で、
または Desktop からの更新のいずれでも）、アプリはプラグインのリポジトリから同じコミットを取得します。取得するのは、次に接続したとき、
接続中なら 1 時間以内、アプリで始めた更新ならその直後です。非公開のリポジトリの場合は、Desktop を動かしている
コンピューターの Git に、保存済みのサインインが必要です。たとえば `gh auth login` に続けて
`gh auth setup-git` を実行すると用意できます。ページを取得できないときは、アプリは古いページをそのまま使い、その理由を表示します。
ページは、インストールした対象のエージェントに合わせて決まります。別のエージェントが違うバージョンを使っていても、ページは変わりません。

同じ切り替えと「すべて更新」の操作は、どの画面にもあります。

| 画面 | すべて更新 | 自動更新 |
|---|---|---|
| CLI | `hermes plugins update` | `hermes plugins auto-update [on\|off]` |
| チャット（従来の CLI と TUI） | `/plugins update` | `/plugins auto-update [on\|off]` |
| Desktop アプリ | Plugins タブの **Update all** | Plugins タブの **Auto-update** スイッチ |
| Web ダッシュボード | Plugins ページの **Update all** | Plugins ページの **Auto-update** スイッチ |

`/plugins update`、Desktop、ダッシュボードは、プラグインごとに確認せずに更新します。
そのため、確認が必要なプラグイン（`verified`/`community` または有効になっていない `tier: official` の広がった固定、広がった Git の更新、Git の更新に対する caution のスキャン）は、
何も変えないまま「needs review」として一覧に出ます。確認するには、名前を指定して更新してください。
これらで更新したプラグインは、プラグイン自身の Update 操作で更新したときと同じく、すぐに読み込み直されます。
MCP サーバーとスキルは開いているチャットにすぐ届き、Python のツールは新しいセッションで読み込まれます。
同じプラグインの更新が 2 つ同時に走ることはありません。2 つ目は断られ、何も変えません。

`hermes update` はカタログの固定を動かすことがあります。入っているカタログのプラグインは、更新するまで
古い固定のままです。そのため更新の処理は、エージェントごとにそれらのプラグインを名指しし、
そのエージェントのゲートウェイに、次の周期でもう一度確認するよう頼みます（自動更新をオフにしていなければ、そこで適用されます）。

マニフェストで `update_url` が変わったり新しく加わったりすると、Hermes はその新しいアドレスを、
`hermes plugins trust-update-url NAME` で承認するまで受け付けません。これはフィードの入手元を確かめるもので、
すでに信頼しているプラグインのコードを閉じ込めるサンドボックスではありません。

### 依存関係の準備と保持 {#dependency-preparation-and-preservation}

Python の依存関係のインストールには、同意と受け入れの手順が別にあります。
`plugins install --enable` でもこの手順は飛ばせません。依存関係のインストールを断った場合や、
対話できない状況で入れた場合は、プラグインは入っても無効のままになることがあります。
Node のサイドカーの依存関係には別の確認があり、プラグインの中に閉じて置かれます。

PM は、新しい環境と設定を反映する前に、中核と有効なプラグインの組み合わせで Python の依存関係を準備します。
解決に失敗したときは、前の選択がそのまま残ります。
新しく選んだ環境が、動いているプロセスでまだ有効になっていないときは、Hermes を再起動してください。

有効なプラグインの組み合わせは、既定のホーム**と、`profiles/` の下のすべてのエージェント**を合わせたもので、
それぞれの `config.yaml`（`plugins.enabled`、`plugins.disabled`、
`memory.provider`）から読み取ります。PM は、読めないホームについて推測はしません。
`config.yaml` が正しい YAML でない、マッピングでない、あるいはリストでない
`plugins.enabled`/`plugins.disabled` や文字列でない `memory.provider` を持つ場合は、
**すべて**のホームで依存関係の準備が失敗します（`could not parse plugin selection:
<path>`）。そのエージェントのプラグインを、黙って次の環境から落とすことはしません。
問題のファイルを直すか取り除いてください。空の `config.yaml` はかまいません。

Hermes アプリのふつうの更新では、ユーザーのプラグインのディレクトリは、ラッパーのファイルや
外部のサイドカーへのリンクも含めてそのまま残ります。プラグインをはっきり更新したり削除したりすると、
それらのファイルが変わることがあります。[パッケージ管理](/hermes/docs/reference/package-management/)
と[プラグイン作成のガイド](/hermes/docs/developer-guide/plugins/#lazy-install-optional-python-dependencies)も見てください。
### ワンクリックのインストールのリンク（デスクトップ） {#one-click-install-links-desktop}

Hermes Desktop は `hermes://` の URL スキームを登録します。ですから Web サイト、README、
チャットのメッセージから、プラグインのインストールへ直接リンクできます。

```
hermes://plugin/install?catalog=NAME               # catalog entry, installs the reviewed pin
hermes://plugin/install?repo=owner/repo            # any git repo
hermes://plugin/install?repo=owner/repo&enable=1   # enable the agent plugin after install
hermes://plugin/install?repo=owner/repo&force=1    # replace an existing install
hermes://plugin/install?catalog=<name>             # reviewed catalog entry at its pinned commit
```

`catalog=<name>` の形は、[プラグインカタログ](/hermes/docs/user-guide/features/plugin-catalog/)の各カードにある
**Open in Hermes Desktop** ボタンが使うものです。デスクトップはその名前を公開中のカタログ
（**Capabilities → Plugins** の選択画面が表示するのと同じ情報源）で解決し、アプリの中で選んだときと
同じ**審査済みのカタログの項目**のダイアログを開きます。エージェント側はカタログで固定された
コミットで入り、ブランチの先端が使われることはありません。このリンクはリポジトリの URL を
持たず、カタログに無い名前はエラーの通知が出るだけで何も起きません。git のパスとして
読み替えられることは決してないので、見慣れた名前の裏に未審査のリポジトリを忍ばせる、
ということができません。

`repo=` のリンクをクリックすると Hermes が開き、**確認のダイアログ**が出ます。リポジトリの識別子、
「入れる前に」の注意、GitHub を見るリンクとクローンのリンクが並び、そのあとリポジトリを浅く
クローンして、何が入っているか（**エージェントのプラグイン** — バックエンドの Python、
**デスクトップのプラグイン** — アプリの画面、あるいはその両方）を判別します。チェックボックスで
入れるものを選んで確定します。確定するまで何も入りません。ディープリンクが勝手に入れることは
ありませんし、エージェントのプラグインのインストールは `hermes plugins install` と同じ
[インストール時のセキュリティ走査](#install-time-security-scanning)を通ります。

エージェント側とデスクトップ側の両方を1つのリポジトリに持つものも、リンク1つ、ダイアログ1つで
済みます。同じ画面は、リンクを使わずに **Capabilities →
Plugins → Install from Git** からも開けます。古い形式の `hermes://plugin-agent/…` と
`hermes://plugin-desktop/…` の URL も、同じダイアログへ流れます。開発用のビルド
（`pnpm run dev`）では、スキームは `hermes-dev://` です。

Web サイト側に SDK は要りません。ふつうのアンカーで動きます。

```html
<a href="hermes://plugin/install?repo=owner/repo&enable=1">Install in Hermes</a>
```

MCP のサーバーにも同じ形のリンクがあります。
[Hermes に追加するリンク](/hermes/docs/reference/mcp-config-reference/#add-to-hermes-link)を参照してください。

### プラグインの権限と同意 {#plugin-capabilities-and-consent}

プラグインは、使いたいホスト側の特権的な面を `plugin.yaml` に宣言できます。

```yaml
name: my-plugin
capabilities:
  - tools.override        # replace built-in tools
  - llm.model_override    # pick the model for host-owned LLM calls
```

プラグインが権限を宣言していると、`hermes plugins install`（と
`hermes plugins enable`）が、それぞれの危険性を1行で添えた一覧を表示し、1回だけ確認します。
同意すると、その付与が同意のハッシュと時刻とともに
`plugins.entries.<id>.granted_capabilities` に記録されます。断った場合も、プラグインは
有効なまま、その権限だけがオフになります。行儀のよいプラグインは
`ctx.has_capability()` で確かめ、無くても動くように振る舞いを落とします。

**更新時の再同意:** プラグインの更新で、まだ許していない権限が宣言された場合、
`hermes plugins update` はその差分を示して改めて確認します。新しい権限は同意するまでオフの
ままです。プラグインの更新が黙って手を広げることはありません。カタログの固定の更新は、
もう一歩踏み込みます。新しい固定で、入っている版には無かったツール・フック・Python の依存・
ホスト側の権限・プロバイダーへのサインイン（`requires_auth`）・新しいか変わった OAuth のクライアント（`oauth:`）・新しく必須になった
環境変数（`requires_env`）・新しいか変わった MCP サーバーの起動・デスクトップの画面が増えている場合、CLI は差分を示し、何かが動く前に `y/N` を
尋ねますし、デスクトップやダッシュボードの **Update** ボタンも同じ確認を開きます。断った場合
（または対話できないセッションの場合）、プラグインは古い固定のままになります。
有効な `tier: official` のカタログのインストールでは、範囲が広がるときのこの確認と、
新しい Python の依存についての確認を省きます。無効にしているか有効になっていない `tier: official` の
インストールでは、`verified`、`community`、Git の更新と同じく確認が入ります。また、
新しいホスト側の権限は、同意するまで、別に管理される付与の記録の中で未付与のままです。

MCP サーバーの起動は、ポータブルなプラグインの `mcp.json` にあるサーバーごとに1行で示されます。
内容は、コマンドと引数（またはリモートの URL）、作業ディレクトリ、設定する環境変数やヘッダーの名前、
書き込みの前に確認するかどうか（`trust: untrusted`）です。新しいサーバー、その行の何らかの変更、
`trust: untrusted` の削除は、どれも新しいものとして扱われます。値は秘密の情報であることが多いので、
表示されることはありません。また、マニフェストや `mcp.json` の中身が同じで、キーやリストの
並び順だけが違う場合は、何も変わっていないものとして扱われます。

人の手を介さない更新（自動更新、**Update all**、`/plugins update`）は、これらの変更が1つでもあれば、
確認が済むまで保留します。カタログの固定だけでなく、追跡している Git のインストールも同じです
（上に書いたとおり、有効な `tier: official` の固定は除きます）。追跡している Git のインストールを名前で指定した場合（`hermes plugins update NAME`、または
そのプラグイン自身の **Update** ボタン）は、その入手元を自分で選んでいるので、これまでどおり更新が
適用されます。ただし、更新で何が増えたかが示されるようになりました。たとえば
`⚠ This update adds hooks: on_session_start` のように表示され、デスクトップやダッシュボードの更新の
結果でも、同じ行が `warnings` に入ります。

**対話できないセッションは安全側に倒れます:** 端末が無い状態でのインストールや更新は、
インストール自体は終わりますが、宣言された権限は付与され*ません*。あとから
`hermes plugins enable <id>` を対話的に実行して与えてください。

状態はいつでも確認できます。

```bash
hermes plugins capabilities             # all plugins with declared/granted capabilities
hermes plugins capabilities my-plugin   # one plugin, declared vs granted
```

権限の id は、機能ごとの古い設定の関門と1対1で対応します。古いほうもまだ動きますが、
同意の流れを使うほうを推奨し、**非推奨**になっています。

| 権限 | 古いキー（`plugins.entries.<id>.…`） |
|---|---|
| `tools.override` | `allow_tool_override` |
| `llm.provider_override` | `llm.allow_provider_override` |
| `llm.model_override` | `llm.allow_model_override` |
| `llm.agent_id_override` | `llm.allow_agent_id_override` |
| `llm.profile_override` | `llm.allow_profile_override` |
| `llm.task_override` | `llm.allow_task_override` |
| `gateway.platform_actions` | `allow_platform_actions` |
| `llm.side_question` | — |
| `llm.session_fork` | — |
| `skills.catalog` | — |
| `conversation.cards` | — |

権限が与えられているか、*あるいは*古いキーが設定されていれば、その関門は開きます。
いまの設定はそのままで動き続けます。
`llm.side_question`、`llm.session_fork`、`skills.catalog`、`conversation.cards` には古いキーがありません。どれも、同意の手順で宣言され、権限が与えられたときだけ開きます。

:::warning サンドボックスではありません
権限は**同意と監査のための層**であって、隔離ではありません。プラグインはふつうの
Python として同じプロセスの中で動きます。悪意のあるプラグインは、ここにある関門を
すべて無視できます。権限を与えることは、そのプラグインの作者を信頼するという表明であって、
コードの監査ではありませんし、Hermes がそのプラグインのコードを見たわけでもありません。
信頼できる入手元のプラグインだけを入れてください。
:::

### プラットフォームへの操作 {#platform-actions}

`ctx.platform_actions` は、つながっているチャットのプラットフォームに対して、動いている
ゲートウェイのアダプターの登録先を通して働きかけるための、権限つきの最小限の動詞をプラグインに
与えます。アダプターに勝手なパッチを当てる代わりの、認められたやり方です。**既定ではオフ**で、
呼ばれるたびに `gateway.platform_actions` の権限（古いキーは
`plugins.entries.<id>.allow_platform_actions`）を確かめ直します。権限が無い呼び出しは、何もせずに
構造化されたエラーを返します。

v1 の動詞は次の2つです（どちらも `async`、どちらもただの dict を返し、どちらもフックの
配送へ例外を投げることはありません）。

```python
result = await ctx.platform_actions.add_reaction(
    platform="telegram", chat_id="-100123", message_id="456", emoji="👍",
)
result = await ctx.platform_actions.set_thread_title(
    platform="discord", chat_id="123", thread_id="456", title="New title",
)
if not result["ok"]:
    print(result["error"], result.get("detail"))
```

成功は `{"ok": True, "action": <verb>}` です。失敗は
`{"ok": False, "error": <code>, "detail": <str>}` で、エラーコードは安定しています。
`capability_not_granted`、`invalid_argument`、`gateway_unavailable`、
`unknown_platform`、`adapter_not_registered`、`adapter_disconnected`、
`unsupported_platform_action`、`action_failed` です。操作の前には、対象のアダプターが
存在してつながっていることを確かめます。切れている、あるいは見つからないアダプターは、
例外ではなく構造化されたエラーになります。

v1 で対応しているプラットフォームは Telegram と Discord です。Telegram の `add_reaction` は
ボットのリアクションを*置き換え*ます（Bot API は前のリアクションに積み増さず差し替えます）。
許された操作も拒まれた操作も、プラグインの id、動詞、プラットフォーム、結果とともにログに残ります。

:::warning セキュリティ上の注意
プラットフォームへの操作は、**ボットとして発言できる力**です。権限を与えられたプラグインは、
フックのきっかけになったチャットだけでなく、ゲートウェイのボットが届くどのチャットでも、
リアクションを付けたりスレッド名を変えたりできます。`gateway.platform_actions` は信頼できる
プラグインにだけ与え、どの操作を行うかをきちんと書いているプラグインを選んでください。
プラットフォームの SDK の生のデータやハンドルへのアクセスは、意図的にこの面に**含めて
いません**。#64176 の2巡目の設計の修正どおり、それには「安定性は保証しない」と明示した
専用の権限（`gateway.raw_events`）と別の設計が要り、まだ出ていません。
:::

### プラグインを見つける — Hermes のプラグインカタログ {#discovering-plugins--the-hermes-plugin-catalog}

`hermes plugins search <term>` は、**Hermes のプラグインカタログ** — hermes-agent リポジトリで
保守されている、SHA で固定された審査済みのカタログ（`plugin-catalog/`）を検索します。
照合の対象は、項目の名前、説明、宣言されたツールです。

```bash
hermes plugins search telegram    # search the catalog
hermes plugins browse             # browse every entry
hermes plugins info <name>        # full details for one entry
```

目当てのプラグインが見つかったら、名前だけで入れられます。名前は、その項目のリポジトリの
**固定されたコミットの SHA** に解決され、カタログ由来であることが記録されるので、カタログが
動いたときに `hermes plugins update` が固定を付け替えられます。

```bash
hermes plugins install <catalog-name>
```

`owner/repo` や Git の URL をそのまま指定した場合はカタログを一切通らず、独自の（審査されていない）
入手元として印が付きます。`--ref <40-char commit SHA>` を明示すれば、独自のインストールも
固定できます。

信頼の考え方の全体、受け入れの CI、応募の流れについては、[プラグインカタログ](/hermes/docs/user-guide/features/plugin-catalog/)を
参照してください。

:::warning カタログに載っていることと、監査されていることは別です
カタログの項目があるということは、受け入れの時点でその項目の情報と宣言された権限が
確認された、ということです。**コードの監査ではありません**。インストールは変わらず
通常の同意の流れを通ります（プラグインは無効な状態で入り、有効にするのは別の手順で、
ツールを置き換える権利にはさらに別の同意が要ります）。有効にする前に、プラグインの
ソースを確認してください。
:::

### プラグインのまとめ {#plugin-packs}

**プラグインのまとめ（plugin pack）** は、いくつものプラグインを固定して並べた、共有できる
宣言的な YAML ファイル（`hermes-pack.yaml`）です。modpack を配るのに似ています。まとめを入れると、
ふつうの固定つきのインストールが順に走るだけで、実行時に新しいものが増えるわけではありません。

```yaml
name: voice-assistant-pack
description: STT + streaming TTS + approval relay
author: hyper
version: 1.0.0
plugins:
  - name: hermes-telegram-business       # bare plugin-catalog name…
    ref: e905f3bc5eeaa5a9dab9bc5155601b3ebec75757
  - repo: owner/approval-relay           # …or explicit owner/repo (or git URL)
    ref: 8f3c2d1a9b4e5f6071829304a5b6c7d8e9f00112
    subdir: plugins/relay                # optional monorepo path
config:                                  # optional, non-secret seeds only
  hermes-media-studio:
    default_model: flux-3
skills: []                               # declared list only (not auto-installed yet)
```

```bash
hermes plugins pack show ./hermes-pack.yaml     # dry-run review
hermes plugins pack install ./hermes-pack.yaml  # review → confirm → install
hermes plugins pack export > hermes-pack.yaml   # snapshot the current install
hermes plugins pack export --enabled-only       # only plugins.enabled
```

**供給経路の守り方。** どの項目の `ref` も、40文字ちょうどのコミットの SHA でなければ
なりません。タグやブランチの名前は、どの項目かを名指しするエラーで拒まれます。プラグインの
カタログと同じ規則です。まとめのインストールは `hermes plugins install --ref <sha>` と
まったく同じ固定つきの経路を通り、`plugins/.install-metadata.json` に同じ出どころを記録するので、
同じまとめを2回入れれば同じ結果になります。まとめは
[マニフェスト v2 の項目](/hermes/docs/developer-guide/plugins/#manifest-v2-reference)（`manifest_version`、
`api_version`、`requires_plugins`）の上に作られていて、各プラグイン自身のマニフェストは
通常のインストールの経路でこれまでどおり検証されます。

**同意がまとめて与えられることはありません。** `pack install` は必ず確認の画面を出し
（すべてのプラグイン、入手元、固定された ref、そして宣言されている権限）、そのあと
まとめの内容について確認を**1回**求めます。その先は、各プラグインが宣言した権限が、
プラグインごとの標準の権限同意の確認を通ります。`hermes plugins install` を1つずつ
実行したときと同じです。`--yes` はありませんし、対話できないセッションではまとめを
入れられません。

**秘密の情報はまとめに乗りません。** `config:` の初期値は、秘密でない
`plugins.entries.<id>` のキーに限られます。秘密らしい名前のキー
（`*token*`、`*key*`、`*password*` など）、権限の付与、非推奨の
`allow_*` の信頼の関門は、インストール時に拒まれ、書き出し時には取り除かれます。
秘密の情報が必要なプラグインは、自分の `requires_env` に宣言します。こちらは
これまでどおりインストールの途中で入力を求められます。`plugins.entries.<id>` に
すでにある利用者の値は、まとめの初期値より必ず優先されます。

**一部が失敗したとき。** プラグインはそれぞれ独立して入ります。失敗はプラグインごとに
報告され、残りは続行し、1つでも失敗すればコマンドはゼロ以外で終わります。

**書き出しの注意。** `pack export` に入るのは、Git 由来がはっきりしているプラグイン
（`hermes plugins install` で入れたもの）だけです。手元にしかないプラグインは、
出力される YAML の中に警告のコメントとして並び、入れられる項目としては書かれません。

`skills:` の並びは、インストール時に読み取って表示されますが、まだ自動では入りません。
いまのところ手で入れてください（`hermes skills`）。スキルのハブの id をまとめのインストールへ
つなぐのは、継ぎ目として記録済みの今後の課題です。

### インストール時のセキュリティ走査 {#install-time-security-scanning}

`hermes plugins install` と `hermes plugins update` は、プラグインが有効になる前に、その
ツリー全体を静的に走査します（Claude Cowork のスキルとプラグインのセキュリティ走査に着想を
得たものです）。走査には[スキルのハブの防護](/hermes/docs/user-guide/features/skills/)と同じ
脅威パターンのエンジンを使います。資格情報の保管場所の持ち出し、逆向きのシェル、
破壊的なコマンド、居座りの仕掛け、難読化された実行、そしてドキュメントのファイルに
仕込まれたプロンプトの注入です。プラグインを踏まえた除外もあります。プロバイダーの
プラグインが**自分の** API キーを環境から読むこと（`requires_env` として説明されている
やり方）は、指摘されません。

判定は3つで、Cowork の pass/warn/fail に対応します。

| 判定 | 動き |
|---|---|
| **safe** | ふつうに入ります。追加の表示はありません |
| **caution** | 指摘が表示され、`Install anyway? [y/N]` に答えます（または `--force` を付けます） |
| **dangerous** | 止まります。`--force` でも**通りません** |

`hermes plugins update` も、入っているコピーを置き換える前に、新しいコードを同じ規則で検査します。
そのため、更新で危ないコードが入ったプラグインは、動く前に指摘されます。Git からの更新で caution と判定されると
`Update anyway? [y/N]` と聞かれます。`hermes plugins update NAME --force` を使うと、聞かれずにそのまま受け入れます。
Hermes Desktop では、同じ指摘がダイアログに表示され、**Update anyway** ボタンが付きます。カタログからの更新は
確認済みの固定先へ移るだけなので、caution と判定されても聞かれません。どの場合も、更新を
受け入れるまでは何も変わりません。

Git から入れたプラグインでは、直近の更新確認で新しいコミットが見つかると、Hermes Desktop に
**Update** ボタンが表示されます。この確認はゲートウェイが
`plugins.auto_update_check_hours`（既定は 24）ごとに行い、`hermes plugins check-updates`
を実行すればその場で行えます。

`hermes plugins update` で、更新後のツリーが dangerous と判定された場合は、指摘を確認して
有効にし直すまで、そのプラグインは無効になります。dangerous で止めるときは、その原因に
なった重大な指摘を名指しします（たとえば
`1 critical of 42 findings (destructive_root_rm)`）。1行の決定的な指摘が、
総数の陰に隠れないようにするためです。

インストール時にホスト上で実行され得ない文字列は、プラグインの振る舞いではなく**文脈**として
採点されます。そのため指摘の重さを下げることはあっても、消すことはありません。
どの指摘も、ファイルと行を添えて報告に残ります。

- **ドキュメントの文章**（`README.md`、`AGENTS.md`、`docs/**/*.md`、`.txt`、
  `.rst`、`.html`）は、それだけで **dangerous** になることはありません。そこに引用された
  コマンドや資格情報のパス（アンインストールの手順、`~/.ssh` を名指しした拒否の一覧）は
  1段下がりますし、README がそのプラグイン**自身の**インストール先を消すこと
  （`rm -rf "$HOME/.hermes/plugins/<name>"`）は注記どまりです。エージェントに向いた形は
  重さが下がりません。プロンプトの注入、Markdown による持ち出し、エージェントの設定の書き換え、
  `curl … | sh` の1行、`authorized_keys` への追記、漏れたプロバイダーのキーがそうですし、
  同梱の `skills/` ツリーの下にあるものや `after-install.md` の中身も同じです。
  エージェントはそれを指示として読むからです。
- **テストのツリーと固定データ**（プラグインの直下の `tests/`、`test/`、`testing/`、`spec/`、
  `specs/`、`fixtures/`。どの深さでも `__tests__/` と `__fixtures__/`。
  `*.test.*`、`*.spec.*`、`test_*.py`、`*_test.*`）も走査の対象です。プラグインの
  `__init__.py` がそこから読み込むこともあるからです。ただし、引用されているだけの
  危ない文字列（`verdict_for("rm -rf /")`、偽の `sk-…` キーを含む伏せ字処理の検証データ）は
  注記どまりで、読み込み時に実行されてしまうテストのコード
  （`os.system('rm -rf /')`）は **caution** が上限です。同じ指摘でも、他のファイル
  （`setup.sh`、`src/spec/…`）にあれば **dangerous** のままです。
- **行まるごとのコメントと `CHANGELOG.md`** は、守りについて説明しているものなので、
  文章と同じ採点になります。
- **メディアの見出しに復号される Base64**（データ URI や JSON の飾りの中の
  PNG/JPEG/GIF/WOFF/PDF など）は参考情報です。`base64 -d` を文字列のフィルター
  （`grep`、`jq`）へ渡すのは注記どまりで、シェルやインタプリタへ渡すなら重さはそのままです。
  `sudo` や `env|` が正規表現リテラルの選択肢の1つとして現れる場合
  （`/approval|sudo|secret/` のような伏せ字処理のパターン）は注記どまりですが、
  コマンドの文字列の中（`subprocess.run("sudo …")`）ならそうはなりません。

同じように、実行時に使われる `.py` ファイルの `if __name__ == "__main__":` の自己テストの
ブロックにある、ありがちな見本のトークン（`hardcoded_secret`）は **caution** が上限です。
読み込み側はプラグインを import するだけで、そのブロックを実行しないからです。一方、
同じブロックの中の他の指摘（破壊的なコマンド、`sk-…` のようなプロバイダーらしいキー）や、
その分岐より上にある同じトークンは、重さがそのまま残ります。

走査は既定で有効です。`config.yaml` で止められます。

```yaml
plugins:
  scan_on_install: false
```

### プラグインを別プロセスで動かす（`plugins.isolation`） {#running-plugins-out-of-process-pluginsisolation}

既定では、他者が作った Python プラグインはこれまでどおり Hermes のプロセスの中に import されます。
`plugins.isolation: host` を設定すると、プラグインは**プラグインホスト**へ移ります。これはエージェントごとに
1つずつ、必要になったときに起動する別の Python プロセスで、そのエージェントにユーザーが入れたプラグインを import し、
Hermes とは専用のパイプで通信します。

```yaml
plugins:
  isolation: host        # default: in_process
  host:
    launcher: []         # optional argv prefix for the host, e.g. a sandbox runner
```

プラグインの側は何も変わりません。これまでと同じ `ctx` を受け取り、ツール・フック・スラッシュコマンド・スキル・
プロバイダーのオブジェクト（画像や動画の生成、Web 検索、ブラウザー、TTS/STT、メモリー、コンテキストエンジン、
シークレットの取得元、`@` のコンテキスト参照、モデルプロバイダーのプロファイル）をまったく同じように登録します。Hermes の側には、ホストを呼び出す対応する項目が
登録され、値はプロバイダーの基底クラスが宣言する型のままで受け渡されます（シークレットの取得元の `fetch()` は `Path` を受け取り、`FetchResult` を返します）。ダッシュボード向けのプラグイン API もホストが提供します。同梱のプラグインは引き続きプロセス内で動きます。
プロセス内で動くダッシュボードの API ハンドラーはゲートウェイのイベントループを共有するので、ループを止めてはいけません（
[イベントループを止めない](/hermes/docs/user-guide/features/extending-the-dashboard/#dont-block-the-event-loop)を参照）。

複数のエージェントを受け持つゲートウェイでは、ゲートウェイを起動したエージェント以外のすべてのエージェントが、
自分のダッシュボード用プラグイン（自分の `plugins/` フォルダーか共通の `~/.hermes/plugins/` に入っていて、同じ名前がぶつかれば
そのエージェント自身のものが勝ち、自分の設定で有効にしてあるもの）を、`plugins.isolation` の設定にかかわらず専用のプラグインホストで
動かします。ほかのエージェントのプラグインのコードがゲートウェイの中で動くことはありません。ホストはまだ websocket を中継しないので、
そうしたプラグインの websocket の経路はそのエージェントでは断られます（HTTP 501）。HTTP の経路は使えます。ホストで動くハンドラーが
遅くても、待たされるのはそのエージェントのプラグインへの要求だけです。ホストが 60 秒たっても答えない要求には HTTP 504 が返ります。
このホストは、そのエージェントで最初にダッシュボード用プラグインへの要求が来たときに起動し、ゲートウェイが終わるまで動き続けます。
ダッシュボード用プラグインを使ったエージェントごとに、Python のプロセスが1つ増えることになります。

`host` モードで変わること:

- **インタープリターを共有しません。** プラグインのモジュールが Hermes のプロセスに入ることはないので、
  メモリー上にある別のエージェントのデータを読んだり、Hermes の内部に手を加えたりできません。多重化したゲートウェイでは、
  エージェントごとに専用のホストがあり、そのエージェントの環境変数と秘密情報だけを持って起動します。
- **クラッシュが外へ広がりません。** プラグインがクラッシュしたり終了したりして落ちるのはホストで、Hermes ではありません。
  処理中だった呼び出しはツールのエラーを返し、Hermes はホストを再起動してプラグインを読み込み直します（再試行の回数には上限があります）。
- **読み込み直すと、開いているサンドボックスは入れ替わります。** どれか1つでもプラグインを入れたり、更新したり、有効・無効を切り替えたりすると、すべてのプラグインが読み込み直されます。
  プラグインのターミナルのサンドボックスですでに動いているコマンドは、そのままそこで最後まで動きます。そのチャットの次のコマンドは新しい
  サンドボックスを開くので、前のサンドボックスで export した変数は消えます。プラグインが無い状態では、コマンドは断られ、サンドボックスの外で動くことは決してありません。
- **一部の機能はプロセス内のコードを必要とします。** これらを使うプラグインは読み込まれず、理由がはっきり示されたうえで失敗します。
  対象は、ゲートウェイのプラットフォームアダプター（`register_platform`）、承認の受け渡し、Telegram などのプラットフォームのハンドラー、
  独自の SDK クライアントを作るモデルプロバイダーのプロファイル（`create_client`。断られるのはそのプロファイルだけで、
  プラグインのほかのプロファイルはホストで動き続けます）、ターミナルのバックエンド（そのバックエンドのコマンドがこの理由で失敗します。
  `singularity` プラグインがその一例です）、ストリーミングや websocket を使うダッシュボードの
  エンドポイント、Hermes のモジュールに monkeypatch を当てるプラグインです。これらは `isolation: in_process` で動かしてください。
- **Cookie は使えません。** ホストで動くプラグインの API の応答はゲートウェイ自身のアドレスから返されるので、
  プラグインがダッシュボードの Cookie を設定したり上書きしたりできないよう、Hermes は応答に含まれる `Set-Cookie` ヘッダーを取り除きます（プラグインごとに1回ログに記録します）。
  これは、常にホストで動くほかのエージェントのプラグインにも当てはまります。
- **ゲートウェイの資格情報は渡りません。** ホストで動くプラグインの API へ Hermes が転送する要求からは、
  ダッシュボード自身の `Authorization`、`Cookie`、セッショントークン、ゲートウェイのチケットのヘッダーと、
  ゲートウェイが自分で読むクエリのキー（`token`、`ticket`、`internal`、`display_ticket`、`attach`、
  `profile`）が取り除かれています。独自のクエリパラメーターには別の名前を付けてください。`_require_token` を呼ぶ経路は
  これまでどおり動きます。ゲートウェイの判断が、専用の通信路でホストに届くからです。

**ランチャーが閉じ込める範囲。** `plugins.host.launcher` が閉じ込めるのは、プラグイン自身のプロセスです。開くファイル、起動するプログラム、
張る接続を、使っているサンドボックスの実行ツールが制限できる範囲で制限します。これには、プラグインが
`ctx.register_locale` と `ctx.register_locale_dir` に渡し、ホストが自分で読み込む言語ファイルも含まれます。

プラグインが `ctx` を通して Hermes に頼むことは、閉じ込めの対象になりません。プラグインが
`ctx.dispatch_tool` で呼んだツールは、Hermes がそのツールを動かす場所で動きます。また、
`ctx.register_session_env` で登録した変数は、エージェントのツールが起動するコマンドに設定されます。そのため、ランチャーがあっても、
インストール前にプラグインを確認する作業は省けません。ターミナルにも、それ専用の隔離されたバックエンドが必要です。

**共有の環境で固定する。** `plugins.isolation` は普通のエージェントの設定なので、エージェントの `config.yaml` を
編集できる人なら誰でも無効にできます。エージェントの持ち主どうしを互いに隔離したい場合は、代わりに
[管理者による適用範囲](/hermes/docs/user-guide/managed-scope/)で固定してください。管理者が決めた値はどのエージェントの設定よりも
優先され、`hermes config set` でも変更できなくなります。

```yaml
# /etc/hermes/config.yaml (root-owned, read by every profile on the machine)
plugins:
  isolation: host
  host:
    launcher: [...]      # pin the sandbox runner too, if you use one
```

あわせて、エージェントのターミナルも隔離されたバックエンド（Docker、SSH など）で動かしてください。ランチャーは
ターミナルを対象にしないので、隔離しないと、エージェントのターミナルのコマンドが運用者のファイルに届いてしまいます。

`hermes plugins validate <dir>` と `hermes plugins show <name>` は、プラグインがホストで動くかどうか、
動かない場合はその理由を表示します。執筆時点のプラグインカタログでは、348 件のうち 299 件が手を加えずにホストで動きます。

### 対話の画面 {#interactive-ui}

引数なしで `hermes plugins` を実行すると、まとまった対話の画面が開きます。

```
Plugins
  ↑↓ navigate  SPACE toggle  ENTER configure/confirm  ESC done

  General Plugins
 → [✓] my-tool-plugin — Custom search tool
   [ ] webhook-notifier — Event hooks
   [ ] disk-cleanup — Auto-cleanup of ephemeral files [bundled]

  Provider Plugins
     Memory Provider          ▸ honcho
     Context Engine           ▸ compressor
```

- **一般のプラグインの欄** — チェックボックスで、スペースキーで切り替えます。いま有効なプラグインの行は、チェックが入った状態で開きます。`plugins.enabled` に載っているもの、同梱のプラットフォーム・バックエンド・モデルプロバイダー（一覧に載せなくてもオン）、あるいはカテゴリで選ばれているプロバイダーがそれにあたります。終了時に書き込まれるのは、切り替えた行だけです。チェックを外すとプラグインが `plugins.disabled` に加わり（はっきりオフ）、チェックを入れると `plugins.enabled` に加わって、古い無効化の指定が消えます。選択画面を開いて閉じただけなら、何も変わりません。
- **プロバイダー型のプラグインの欄** — いまの選択を表示します。ENTER を押すとラジオボタンの選択画面に入り、有効にするプロバイダーを1つ選びます。
- 同梱のプラグインも同じ一覧に並び、`[bundled]` の印が付きます。

プロバイダー型のプラグインの選択は `config.yaml` に保存されます。

```yaml
memory:
  provider: "honcho"      # empty string = built-in only

context:
  engine: "compressor"    # default built-in compressor
```

### 有効・無効・どちらでもない {#enabled-vs-disabled-vs-neither}

CLI は次の状態を表示します。

| 状態 | 意味 | `plugins.enabled` にある？ | `plugins.disabled` にある？ |
|---|---|---|---|
| `enabled` | 次のセッションで読み込まれる | はい | いいえ |
| `invalid manifest` | 有効になっていますが、`plugin.yaml` を解釈できません。`list --enabled` でもこの行は残ります。`--plain` と `--json` では、理由が標準エラー出力に出ます。 | はい | いいえ |
| `disabled` | はっきりオフ — `enabled` にも書いてあっても読み込まれない | （関係なし） | はい |
| `not enabled` | 見つかってはいるが、有効にされていない | いいえ | いいえ |
| `missing` | 有効になっているが、`~/.hermes/plugins/` の下のフォルダーが削除されたため、何も読み込まれない | はい | いいえ |

入れたばかりのプラグインや同梱のプラグインの既定は `not enabled` です。`hermes plugins list` はこれらの状態を表示するので、はっきりオフにしたものと、有効にされるのを待っているだけのものを見分けられます。

`missing` のプラグインについては、`hermes plugins list` と `hermes doctor` が、入れ直すためのコマンドを表示します。入れ直さずに登録を消したいときは、`hermes plugins remove <name>` を実行してください。そのプラグインの設定、サインイン、`plugins.enabled` の項目も一緒に取り除かれます。

動いているセッションでは、`/plugins` がいま読み込まれているプラグインを表示します。

## 書き換えられるメッセージを投稿する {#posting-a-live-message}

:::caution 旧来のネイティブ API
`ctx.post_message` は、Python のプラグインでは非推奨になりました。[`ctx.session.post(text)`](/hermes/docs/developer-guide/plugins/sdk/services/#session-service-post) を使い、返ってきた受け取り情報（receipt）を通して書き換えてください。まずは [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)から読むのがおすすめです。
2027年1月31日から、プラグインカタログの CI は、これをまだ使っている Python のプラグインを受け付けなくなります。[いますぐ移行する](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

プラグインは、自分が働いている会話にメッセージを 1 つ投稿し、あとからその同じメッセージを書き換えられます。
どのチャンネルでも使え、プラットフォームごとのコードは要りません。進み具合をその場で見せたいとき（時間のかかる
ツールが動いている間のチェックリストや、計画の見直しに合わせて変わる計画カードなど）に使います。

```python
def run_migration(args, **kwargs):
    status = ctx.post_message("Migrating: 0/3 tables")
    for i, table in enumerate(TABLES, 1):
        migrate(table)
        status.edit(f"Migrating: {i}/3 tables")
    status.edit("Migration done ✓")
    return tool_result({"migrated": len(TABLES)})
```

**書き方:** `ctx.post_message(text: str) -> PluginMessage` と
`PluginMessage.edit(text: str) -> dict` です。すでにゲートウェイのイベントループ上で動いている `async` のコード
（非同期のフックやスラッシュコマンドのハンドラー）からは、代わりに `await ctx.apost_message(text)` と `await handle.aedit(text)`
を使ってください。そこでは同期版はループを止めてしまう代わりに `error: "on_event_loop"` で断ります。

**どの会話に出るか。** いまの会話とは、呼び出し元のコードに結びついたセッションのことです。そのセッションのターンで動くツールの
ハンドラーやフック、そのセッションのスラッシュコマンド、そのセッションに対して発火したフックが該当します。プラグインがチャットを
名指しすることはないので、ほかの場所には投稿できません。プラグインが自分で始めたスレッドはこの結びつきを引き継ぎません
（引き継がせたいときは `contextvars.copy_context().run(...)` で始めてください）。タイマー、cron
の実行、動いているゲートウェイのないプロセスには、会話そのものがありません。

**例外を投げません。** どの呼び出しも結果を返します。`handle.ok`、`handle.message_id`、`handle.error`
は直前の操作の結果を表します。`edit()` は `{"ok", "message_id", "edited"}` を返し、新しいメッセージを投稿し直したときは
`"fallback": True` も付けます。エラーコードは次のとおりです。`no_conversation`（呼び出し元に何も結びついていない、セッションが動いていない、または別のエージェントのセッションである）、
`gateway_unavailable`、`adapter_unavailable`、`send_failed`、`edit_failed`、`on_event_loop`、`timeout`。
投稿が断られたときも返ってくるハンドルの `edit()` は同じように断られるので、うまくいく前提のコードに
分岐は要りません。`timeout` は、ゲートウェイが 30 秒以内に応答しなかったという意味です。操作は続いていて、
結果はあとからハンドルに届きます（その間は `handle.pending` が true です）。次の `edit()` はまずその結果を待つので、
投稿が遅くても、ハンドルから書き換えられないメッセージが残ることはありません。プラットフォームが書き換えを断ったり例外を出したりしたときは、書き換えに対応していないプラットフォームと同じように、新しいメッセージの投稿に切り替わります。投稿と書き換えはすべて `plugin_message plugin=<id> op=post|edit ...` としてログに残ります。

画面ごとの動きは次のとおりです。

| 画面 | `post_message` | `edit` |
|---|---|---|
| 書き換えに対応したメッセージングプラットフォーム（Telegram、Discord、Slack、Matrix など） | アダプターの通常の `send` でチャットやスレッドに送る | 同じメッセージをその場で書き換える |
| 書き換えに対応していないプラットフォーム（SMS、メール、`edit_message` を実装していないプラグインのアダプター） | `send` | 新しいメッセージを送り、ハンドルはそちらを追う（`edited: False, fallback: True`） |
| Desktop と Ink TUI | セッションを見ている人へのキー付きのお知らせ（Desktop のトースト、TUI のステータス行） | そのお知らせをその場で置き換える |
| 従来の CLI（`hermes chat`） | お知らせの行として順番待ちに入り、次のターンの終わりに表示される（従来の CLI には、その場で更新できるお知らせ欄がない） | 書き換えるたびに行が 1 つずつ順番待ちに入る |

文字列はプラットフォームのメッセージの上限で省略記号を付けて切り詰められます（分割はされません）。中身はプレーンテキストです。
アダプターが独自の書式で表示することはありますが、プラグインはそれに頼らないでください。許可は要りません。
メッセージが届くのは、すでにそのプラグインを呼び出した会話だけだからです。
プロセスの外にあるプラグインホストで動くプラグイン（`plugins.isolation: host`）では、`ctx.post_message` は使えません。
ハンドルがゲートウェイのイベントループと動いているアダプターに結びついているためです。

## カードを投稿する {#posting-a-card}

:::caution Python SDK はまだ対応していません
`hermes_sdk` は、まだ `ctx.post_card` に対応していません。2027年1月31日から、プラグインカタログの CI は、[Python SDK](/hermes/docs/developer-guide/plugins/sdk-guide/) を使っていない Python のプラグインを受け付けなくなります。プラグインにこの API が必要なら、[いまのうちに拡張の口を要望してください](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)。
:::

:::caution 実験的な機能
`ctx.post_card` は、[`ctx.fork_session`](/hermes/docs/developer-guide/plugin-llm-access/#forking-the-sessions-own-agent-ctxfork_session) と同じく実験的な機能です。
カードの形と結果のコードは、今後のリリースで変わるかもしれません。呼び出しは、ただのデータを返す
プラグインの小さな関数1つの中にまとめておいてください。はっきり断られたときは「カードなし」として扱ってかまいませんが、
下に書く不確かな結果のときに、代わりの手段へ切り替えることは決してしないでください。
`plugins.isolation: host` のもとでも、サードパーティのプラグインの `ctx.post_card` と `ctx.apost_card` は存在しますが、
`post_message` や `fork_session` と同じく `PluginHostUnsupported`（`RuntimeError` の一種）を投げます。カードは
ゲートウェイのイベントループの上で、Hermes のプロセスが持つセッションへ受け付けられるためです。
:::

プラグインは、タイマーや自前の裏のスレッドも含めてどこからでも、モデルのターンを始めずに会話へカードを置けます。
カードはセッションの履歴に保存されるので、読み込み直したあとも残ります。カードは表示専用です。人には見えますが、モデルに伝わるのは、
プラグインがカードを投稿したことと、本体が作った中身の見えない参照（1行の `[<plugin id> posted a card <opaque id>]`）だけです。
この参照は、そのプラグインとカードの id ごとに変わらず、行の内容として表示用のメタデータの隣に保存されるので、
クライアントは両者を突き合わせられます。プラグインが決めた `id` は、描画と重複の判定のために表示用のメタデータに残り、
モデルに向けた内容には決して入りません。プラグイン自身の id をその行に書いていた Hermes のバージョンで保存されたカードは、
行がそのまま残り、内容を変えずに再試行すればこれまでどおり `duplicate` になります。モデルがカードの
text、directive、attrs を読むことはありません。Hermes は、`on_session_end()` や `on_pre_compress()` を通してメモリプロバイダーへ
記録の行を渡す前にも、これらの項目を取り除きます。

```python
result = ctx.post_card(
    {
        "id": "sugg_8f2c1a",
        "text": "Hermes thinks deploy-checklist could help your team.",
        "directive": {"name": "wisdom-share", "attrs": {"id": "sugg_8f2c1a"}},
    },
    session_key=session_key,
)
```

**書き方:** `ctx.post_card(card: dict, *, session_key: str | None = None, origin: Mapping | None = None) -> dict`。
ゲートウェイのイベントループの上では `await ctx.apost_card(...)` を使います。どちらも例外を投げることはありません。

- `text`（1〜2,000 文字）は必須です。プラグインのカードを表示できない画面では、どこでもこの文章が表示されます。
  モデルに見せることはありません。
- `directive` は省略できます。プラグインの Desktop 側が `transcript.directives` に登録した[記録のディレクティブ](/hermes/docs/developer-guide/desktop-plugin-sdk/)の
  名前を指定します。Desktop はそのコンポーネントを `attrs`（値は文字列、キーは16個まで、合計2,048文字まで）で
  描画します。その名前を引き受けるプラグインが無ければ、text が表示されます。モデルは `attrs` も見ません。
- `id` は省略できます。同じ `id` を同じカードでもう一度投稿しても何も起きません（`status: "duplicate"`）。
  違うカードで投稿すると断られます（`card_conflict`）。カードが書き換えられることはありません。その `id` のいまの状態は、
  プラグインのコンポーネントが表示します。

**どの会話に出るか。** `session_key` は既存のセッションを指定し、`origin` はプラグイン自身のエージェントにある既存の個人チャットの
セッションを探し当てます。[`inject_message`](#injecting-messages) と違って、カードが新しいメッセージングのセッションを
作ることはありません。記録先となる確定した会話がまだ無いためです。どちらの対象も無ければ、呼び出しの文脈に
結び付いたセッションが使われます。結び付いたセッションも無ければ、`no_conversation` で断られます。
グループチャットは断られます（`group_not_allowed`）。

**いつ現れるか。** カードはセッションの待ち行列で順番を待ちます。待ち状態のセッションならすぐに表示されます。
動いているターンがあればそれが先に終わり、カードより前に人が送ったメッセージもカードより先に動きます。カードを投稿しても
ターンは始まらないので、セッションのバックグラウンドのレビューやプラグインのフォークが止まることはありません。

| 画面 | 表示されるもの |
|---|---|
| Desktop | 記録の中に並ぶプラグインのディレクティブのコンポーネント、またはシステムの行としての text |
| Ink TUI、Web ダッシュボードのチャット、従来の CLI | システムの行としての text |
| メッセージングのプラットフォーム | 本体からは何も出ません。カードはセッションの履歴に記録され、プラグインが自分のアダプターを通して独自のネイティブなカードを送ります |

結果は `{"ok": True, "card_id", "status": "queued" | "duplicate"}` か `{"ok": False, "error"}` です。
`cancelled`、`post_failed`、`timeout` は**不確か**な結果で、`"certain": false` が付きます。呼び出し元に受け取りの知らせが
届いていなくても、カードは**届いているかもしれません**。これらの結果のときに、代わりのターンを差し込まないでください。
同じ `id` と変えていないカードで再試行すれば、二重に投稿せずに、保存済みの重複の受け取りを取り戻せます。
想定される断りは `consent_required`、`invalid_target`、`no_conversation`、`group_not_allowed`、
`invalid_card`、`card_conflict`、`rate_limited`（1つのセッションで60秒間に6枚を超えた）、
`gateway_unavailable`（動いているゲートウェイが無い、またはカードを届ける途中でそのループが閉じた）、`on_event_loop` です。
`cancelled`（ゲートウェイが答える前に止まった）、`post_failed`、`timeout` は、上に書いたとおり不確かな結果です。
内部で受け付けが断られたときは、プラグインへ例外を投げずに `refused` として知らせます。`refused` は確かな結果です。
何も待ち行列に入っていないので、同じカードをもう一度投稿できます。想定される例の1つは、カードの受け付け中に
チャットの会話が移った場合（たとえば `/resume`）です。再試行すると、そのチャットのいまの会話に届きます。
`inject_message` と同じく、カードは呼び出し元ではなく
ゲートウェイ自身の文脈から受け付けられます。セッションのフォークのツールのハンドラーや、ターンの中のフックから
投稿したカードでも、そのターンのスコープがセッションの待ち行列へ渡ることはありません。

カードには `conversation.cards` の権限が必要です。`plugin.yaml` で宣言し、同意の画面で権限を与えてください。
`allow_gateway_injection` とは別の権限です。カードはモデルもツールも動かさず、プラットフォームへ何も送らず、
プラグインが書いた文章をモデルやメモリプロバイダーの前に置くこともないからです。モデルに伝わるのは
カードが投稿されたことだけで、その文章ではありません。

## メッセージを差し込む {#injecting-messages}

:::caution 旧来のネイティブ API
`ctx.inject_message` は、Python のプラグインでは非推奨になりました。呼び出し元のセッションには [`ctx.session.inject(text)`](/hermes/docs/developer-guide/plugins/sdk/services/#session-service-inject) を使ってください。まずは [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)から読むのがおすすめです。SDK は `session_key`、`origin`、`role` の引数にまだ対応していません。必要な場合は、[拡張の口を要望してください](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)。
2027年1月31日から、プラグインカタログの CI は、これをまだ使っている Python のプラグインを受け付けなくなります。[いますぐ移行する](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

プラグインは `ctx.inject_message()` を使って、CLI の会話、分かっているゲートウェイのセッション、または指定したチャットで始める新しいゲートウェイのセッションへメッセージを差し込めます。

```python
# The chat the plugin is working for (see "Without a session key" below; prefer passing session_key)
ctx.inject_message("New data arrived from the webhook", role="user")

# Existing gateway conversation
ctx.inject_message(
    "New data arrived from the webhook",
    role="user",
    session_key="agent:main:telegram:dm:123456789",
)

# Start (or continue) the session for a chat/thread, e.g. a Discord forum post the plugin just opened
ctx.inject_message(
    "Review the attached spec and post a plan here.",
    origin={
        "platform": "discord",
        "chat_id": "1290000000000000000",   # the forum post (thread) id
        "chat_type": "thread",
        "thread_id": "1290000000000000000",
        "user_id": "123456789012345678",    # who the turn runs as; must pass the gateway's allowlist
        "user_name": "Desk Orchestrator",
    },
)
```

**書き方:** `ctx.inject_message(content: str, role: str = "user", *, session_key: str | None = None, origin: Mapping[str, Any] | None = None) -> bool`

プラグインは手元のどの画面（従来の CLI、TUI、Desktop）でもゲートウェイの中で動きます。そのため、差し込んだメッセージが進行中の作業を取り消すことはありません。

- 対象のセッションが**待ち状態**なら、そのメッセージは新しいターンを始めます。
- **ターンの途中**なら、そのメッセージはそのセッションの待ち行列で待ち、いまのターンが終わってから次のターンとして動きます。動いているツールが割り込まれることはありません。
- `"user"` 以外の役割では、内容の頭に `[role]` が付きます（例: `[system] ...`）。
- ホストがメッセージを受け取ったら `True` を返します（下に書くホストごとの規則を参照）。

セッションのキーが無いとき（`session_key` と `origin` を両方とも省いたとき）に、プラグインがゲートウェイ（またはそのプラグインホスト）で動いている場合は、ゲートウェイがチャットを選びます。従来の CLI、TUI、Desktop のセッションでは、プラグインはここで動きます。

1. プラグインがローカルのセッション自身の呼び出し（そのセッションのスラッシュコマンド、そのセッションのために発火したフック、そのターンの中のツールやフック）を処理している場合、メッセージはそのセッションへ行きます。開いているセッションがいくつあっても、推測で選ぶことはありません。
2. 呼び出しの文脈にセッションが無い場合（タイマーや裏のスレッド。プラグインが始めたスレッドは呼び出しの文脈を引き継ぎません）は、プラグインのエージェントのローカルのセッションのうち、従来の CLI（`hermes chat`）で始められて画面がつながっているもの1つへ行きます。TUI や Desktop のセッション、メッセージアプリのチャット、ほかのエージェントのセッションが、この方法で選ばれることはありません。
3. それ以外（該当するセッションが無い、または複数ある）の場合は断られます。`False` が返り、どこにも何も差し込まれず、ゲートウェイのログにはそのプラグインの名前と、セッションのキーを渡すようにという案内が書かれます。

選ばれたセッションは、キーを付けて差し込んだときと同じように、その文章を待ち行列の入力として受け取ります。下に書く `allow_gateway_injection` の権限が必要です。選ばれたのが従来の CLI のセッションなら、そのターンと返信はセッションの記録に残りますが、つないでいる従来の CLI の画面には表示されません。メッセージアプリのチャットのためにキーなしで呼んだ場合は、これまでどおり断られます。`session_key` を渡すほうを選んでください。キーなしの呼び出しはチャットが特定できないと断られることがあり、キーなしの差し込みは将来なくなるかもしれません。

ゲートウェイでキーを付けたとき:

- `session_key` は既存のゲートウェイのセッションを指していなければなりません。これは CLI のセッション ID ではなく、経路を決める安定したキーです。
- Hermes は、そのセッションに保存されたプラットフォーム、チャット、スレッド、エージェント、会話の履歴をそのまま使います。プラグインが `session_key` を通してその経路を変えることはできません。
- セッションはプラグイン自身のエージェントのものでなければなりません。ほかのエージェントのチャットやローカルのセッションのキーを渡すと、すぐに `False` が返り、理由はゲートウェイのログに書かれます。
- 配送の前に、Hermes は保存された経路を、ゲートウェイのいまの権限の規則に照らして確かめ直します。
- アダプターの時点や上流の判断だけに頼っていた経路は、いまの本体の許可リスト、対の設定、明示的な全許可の設定から再確認できないかぎり拒まれます。
- 差し込まれた文章は、必ず会話としての入力です。スラッシュコマンドを呼んだり、ツールを承認したり、保留中の確認や聞き返しに答えたりはできません。
- 配送が終わるまで、経路と会話は固定されます。処理が始まる前に、話題の復元で経路が変わったり、セッションが入れ替わったりした場合、Hermes はその要求を捨てます。
- 要求は、プラットフォームのアダプターの通常のメッセージの経路に入ります。動いているセッションでは、競合するターンを始めるのではなく、既存の「取り込み中」の待ち行列を使います。
- 動いているゲートウェイが、非同期の配送のためにその要求を受け取ったとき `True` を返します。これは、エージェントのターンやプラットフォームへの配送が終わったことを示すものではありません。
- `session_key` と `origin` の両方があるとき、どちらも無くてチャットが選ばれなかったとき（上記）、権限が与えられていないとき、要求を受け取れる動いているホストが無いときは `False` を返します。非同期に受け取ったあとで、セッションのキーが不明だったり経路が作れなかったりすることが分かった場合は、ゲートウェイのログに書かれます。

`origin` でセッションを始める（ゲートウェイのときだけ）:

- `origin` は、保存されるセッションの発信元と同じ形（`SessionSource.to_dict()`）です。`platform` と `chat_id` が必須で、`chat_type`、`thread_id`、`user_id`、`user_name`、`chat_name` などの発信元の項目は任意です。まだセッションが無いときに使います。たとえば bot が書いたフォーラムの投稿は、Discord のようなプラットフォームでは bot 自身への受信メッセージとして届くことがありません。
- セッションは、通常のセッションの経路を通って**プラグイン自身のエージェント**（そのプラグインを読み込んだプラグインマネージャーのエージェント）に作られます。プロンプトは新しく、履歴は空で、返信はそのチャットやスレッドに届きます。そのエージェントでそのチャットにすでにセッションがあれば、文章は人間のメッセージとまったく同じようにそこへ加わります（「取り込み中」の待ち行列も同じく使われます）。そのため、同じスレッドで人間が続けて書き込むと、同じセッションが続きます。
- ゲートウェイのセッション管理のもと（ゲートウェイが持つセッションはすべてこれにあたります）では、プラグインのターンはそのセッションの永続的な FIFO に記録され、そこにすでに受け付けられた人間のメッセージから、コネクターの出どころ情報を借ります。そのため、**まだ人間のメッセージが受け付けられていない**チャット（セッションが無い、またはセッションに記録済みの人間のターンが無い）を指す `origin` は拒否されます。`inject_message` はすぐに `False` を返し、ゲートウェイのログには "has no human message admitted yet" と書かれます。プラットフォームが届けていないチャットについて、Hermes がプラットフォームの出どころ情報を作り出すことはありません。そのチャットの最初のメッセージはプラットフォーム（または人間）から届くようにし、そのあとで `origin` か `session_key` を使って差し込んでください。
- プラグインがほかのエージェントを対象にすることはできません。発信元が別の `profile` を指しているとき、ゲートウェイ自身のエージェントの振り分けがそのチャットを別のエージェントへ送るとき、プラグインのエージェントをこのゲートウェイが受け持っていないとき、そのエージェントに `platform` のつながったアダプターが無いときは、`False` を返します（理由はゲートウェイのログに書かれます）。ほかのエージェントの bot を借りることはありません。複数のエージェントをまとめて受け持つゲートウェイでは、ターンはプラグインのエージェントのホームと秘密情報のもとで動きます。
- 権限の確認は省かれません。発信元の利用者は、そのエージェントについて、ゲートウェイのいまの許可リスト、対の設定、全許可の設定のいずれかを通る必要があります。`session_key` の経路と同じ確認です。許可されている `user_id` を選んでください。そうでないと、配送の時点で要求が捨てられ、ログに残ります。
- 文章の扱いの規則も同じです。スラッシュコマンド、承認、確認への回答はできません。下の権限は、プラグイン自身のエージェントの `config.yaml` から読まれます。

Ink TUI（`hermes --tui`）と、デスクトップ / ダッシュボードのチャットは、3 つ目のホストです。これらは従来の CLI への参照を設定せず、メッセージのゲートウェイの差し込み口にも登録しません。この 2 つのホストを分けておくことで、動いているゲートウェイが TUI を上書きしたり、その逆が起きたりしないようにしています。渡すのは、一時的な UI のセッション ID ではなく、そのセッションの長く保たれる `session_key`（`ses_…` の id）です。Hermes は、そのセッションのプロンプトの待ち行列に文章を積みます。取り込み中のセッションは次のターンのためにメッセージを取っておき、手が空いているセッションはすぐにターンを始めます。動いている TUI のセッションではないキーは、メッセージのゲートウェイが動いていればそちらに任され、別のチャットへ回されることはありません。

これにより、遠隔の表示、メッセージの橋渡し、Webhook の受け口といったプラグインが、外部から会話へメッセージを流し込めるようになります。

ゲートウェイへの差し込みは、エージェントの応答を外部のメッセージのプラットフォームへ送ることができます。どのプラグインについても既定では無効です。`config.yaml` でプラグインごとに与えてください。

```yaml
plugins:
  entries:
    my-plugin:
      allow_gateway_injection: true
```

:::warning
ゲートウェイへの差し込みは、信頼できるプラグインにだけ与えてください。Hermes はこのホスト API の権限を確かめ、既存のセッションの経路か、プラグイン自身のエージェントでの新しいセッションに限定し、いまの権限の確認も行いますが、Python のプラグインは同じプロセスの中で動きますし、この設定はサンドボックスではありません。
:::

:::note
このプラグインの API は、外部のプロセス向けの公開 HTTP のエンドポイントや CLI のコマンドを出しているわけではありません。プラグインは、たとえば自分の信頼できる設定や、以前から保持しているセッションの状態から、対象のゲートウェイの `session_key` をあらかじめ知っている必要があります。
:::

## ゲートウェイの中で動くプラグインのコード {#plugin-code-inside-the-gateway}

:::caution 旧来のネイティブ API
この節の `ctx.*` と `hermes_cli.plugin_session` の呼び出しは、Python のプラグインでは非推奨になりました。[`ctx.session`](/hermes/docs/developer-guide/plugins/sdk/services/#session-service) を使ってください。作業ディレクトリ、画面の種類、source、ターンを送ったクライアント、接続中のクライアント、フォークの発生元がそろっています。まずは [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)から読むのがおすすめです。SDK は `active_clients()` にまだ対応していません。必要な場合は、[拡張の口を要望してください](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)。
2027年1月31日から、プラグインカタログの CI は、これらをまだ使っている Python のプラグインを受け付けなくなります。[いますぐ移行する](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

すべてのチャットと、すべてのローカルのセッション（CLI、TUI、Desktop）のフック、ツール、差し込まれたターンは、起動したクライアントの中ではなく、1つのゲートウェイのプロセスの中で動きます。従来の CLI でのプロセス単位の書き方には、そのまま通じないものがあります。

- `os.getcwd()` はゲートウェイ自身のディレクトリで、すべてのセッションで共通です。Hermes がこれを変えることはありません。フックやツールが動いているセッションの作業ディレクトリが欲しいときは `ctx.session_cwd()` を使ってください。CLI・TUI・Desktop のセッションなら始めたときのワークスペース、チャットならエージェントのターミナルの cwd を返します（無いときは `""`）。サブプロセスには `cwd=` として渡してください。動いているターンからセッションを読むので、セッションのために動くコード、つまりターンのフック、ツールのハンドラー、承認のフックで使えます。`pre_gateway_dispatch` のような受信時のフックは、メッセージがどのセッションにも受け付けられる前に動きます。そこではエージェントのターミナルの cwd を返し、設定が無ければ `""` を返します。
- `ctx.session_surface()` は、呼び出したセッションのクライアントの名前を返します。`"cli"`、`"tui"`、`"desktop"`、`"acp"`、またはメッセージングのプラットフォーム（`"telegram"` など）です。セッションの外では `""` です。
- `hermes_cli.plugin_session.session_client()` は、呼び出したローカルのセッションを作ったクライアントを、そのクライアントが `session.create` で名乗ったとおりに返します（`{"name": "my-client", "version": "1.2.0"}`。`version` は送られたときだけ付きます）。セッションの外、メッセージングのチャット、名前を送らなかったクライアント（いまは TUI、Desktop、従来の CLI、ACP のどれも名前を送りません）では `None` を返します。`plugins.isolation: host` のもとでは、プラグインのプロセスにセッションの文脈がありません。代わりに、システムプロンプトのセクションで `info["client"]` を読んでください。この名前はクライアントが自分で付けたラベルで、認証ではありません。これを理由に何かを許可したり、確認を省いたりしないでください。
- `hermes_cli.plugin_session.turn_client()`（`ctx.turn_client()` でも可）は、いま実行中のターンを送ったクライアントを、その接続が名乗ったとおりに返します（`{"name": "hermes-desktop", "version": "2.1.0", "kind": "desktop"}`。`version` と `kind` は送られたときだけ付きます）。ターンの外、委任された子、何も名乗らなかったクライアント、メッセージング・cron などの自動化のターンでは `None` を返します。Desktop、Webapp、TUI（`{"name": "hermes-tui", "kind": "tui"}`）、対話で使う従来の CLI（`{"name": "hermes-cli", "kind": "cli"}`）は、自分から名乗ります。TUI や CLI での `/goal`、`/loop`、バックグラウンドの結果によるターンでは `None` になり、1 回かぎりの `hermes chat -q` の実行でも同じです。`hermes_cli.plugin_session.session_viewers()`（`ctx.session_viewers()` でも可）は、呼び出したセッションにいま接続しているクライアントを、接続ごとに 1 つの dict で並べて返します。中身は `name` と `kind`（何も名乗らなかったときは `None`）、そこで利用者が最後に入力してからの `idle_seconds`（入力が見えていないときは `None`）、`basis`（`"system"`: 端末のアイドル時計、`"page"`: Hermes のウィンドウ内での入力、`"input"`: ゲートウェイ自身が見た入力だけ）、`can_alert`（そのクライアントが自分で利用者の注意を引けるか。このセッションで数に入るそのクライアントの報告がまだないあいだは `None`、この項目を省いた報告は `True` 扱い）です。呼び出したコードがどのセッションにも結び付いていないとき、委任された子、管理されたワーカーの中、セッションが動いていないときは `[]` です。`hermes_cli.plugin_session.active_clients()`（`ctx.active_clients()` でも可）は、ゲートウェイのプロセス全体で動いているすべてのクライアントの接続を、同じ形の dict（`name`、`kind`、`idle_seconds`、`basis`、`can_alert`）で並べて返します。呼び出したセッションに接続しているクライアントだけでなく、受け持つすべてのプロファイルにわたって、接続単位の在席状況を読みます（通信路ごとに重複を除きます。委任された子、管理されたワーカーの中、ゲートウェイのプロセスの外では `[]` です）。`hermes_cli.plugin_session.turn_origin()`（`ctx.turn_origin()` でも可）は、いま実行中のターンを生んだ Hermes 側の発生元を、Hermes が把握している場合に限って示します。バックグラウンドのプロセスの完了、監視の一致、生存確認の定期処理が始めたターンなら `"process_notification"`、非同期の委任の結果が親のセッションに戻ってきたターンなら `"delegation_result"`、Kanban のカードの終了イベントが購読者のセッションで起こしたターンなら `"kanban_wake"` です。それ以外のターンは、誰が始めたものでも `None` です。クライアントで入力されたもの（その接続が名乗ったかどうかにかかわらず）、メッセージングのチャットで送られたもの、API のリクエスト、Bot Chat の配達や `hermes peer dm`、再起動で中断したターンを再開するもの、ゴールの続行、cron や `/loop` の定期実行などの自動化による起動、プラグインが差し込んだメッセージ、次のターンとして動く steer や割り込みのテキストがこれに当たります。ターンの外、委任された子、切り離されたフォーク（プラグインのフォーク、横からの質問、バックグラウンドのレビュー。`fork_origin()` が空でないとき）、管理されたワーカーの中、プラグイン自身のスラッシュコマンドでも `None` です。人の入力が実行中のターンに加わったら（受け付けられた steer や切り替え。クライアントでの Steer や `/steer`、steer や切り替えをしたチャットのメッセージ）、返答がその人にも答えるものになるので、そのターンの残りでは `None` になります。断られた steer は何も変えません。今後ほかの値が増えるかもしれないので、`None` かどうかを調べるのではなく、扱う値と比べてください。`turn_client()` は、何も名乗らなかったクライアントでも、プロセスや委任による起動でも `None` になります。この 2 つを見分けるのが `turn_origin()` です。`plugins.isolation: host` のもとでは、2 つの書き方で答えが変わります。モジュールの `plugin_session.turn_client()` / `turn_origin()` / `session_viewers()` / `active_clients()` はプラグイン自身のプロセスで動き、そこにはゲートウェイもターンもないので、常に `None` / `None` / `[]` / `[]` を返します。一方 `ctx.turn_client()` / `ctx.turn_origin()` / `ctx.session_viewers()` / `ctx.active_clients()` は、呼び出したフックの文脈を持ってゲートウェイへ問い合わせ、同じプロセス内で動くときと同じように答えます。ホスト側で動く可能性のあるプラグインでは `ctx` の書き方を使ってください。モジュールの書き方が答えるのはゲートウェイのプロセスの中だけです。どちらも呼び出し元の文脈を読むので、`post_llm_call` や `on_session_end` のようなターンのフックでも正しいセッションについて答えます。プラグイン自身のスラッシュコマンドではターンが動いていないので、`turn_client()` は `None` になり、`session_viewers()` はそのコマンドが入力されたセッションについて答えます。通知プラグインは、利用者がコンピューターで操作中のあいだはスマートフォンへの通知を省く、といった使い方をします。有無は `getattr(plugin_session, "turn_client", None)` で確かめてください（より新しい `"turn_origin"` / `"active_clients"` も同様です）。`session_client()` と同じく、これらはクライアントが自分で選んだラベルと報告です。これを理由に何かを許可しないでください。
- `hermes_cli.plugin_session.webhook_delivery_platforms()`（`ctx.webhook_delivery_platforms()` でも可）は、[Webhook のルート](/hermes/docs/user-guide/messaging/webhooks/)が始めたターンの返信が、すでにどこへ届けられるかを示します。中身はそのルートの `deliver` に書かれた配達先の名前で、小文字にそろえ、重複なしで、ルートに書かれた順に並びます。たとえば `("push",)`、`("telegram",)`、`("github_comment",)` です。ログに書くだけのルート（`deliver: log`）では `()` になります。Webhook のルートが始めたのではないターン、ターンの外、委任された子、切り離されたフォーク（`fork_origin()` が空でないとき）、管理されたワーカーの中では `None` です。プラグインが `pre_gateway_dispatch` でイベントを書き換えても、この値は変わりません。返すのは配達先の名前だけで、秘密情報、チャットの ID、スレッドの ID、ルートのそのほかの配達設定は返しません。そのため、プラットフォームのプラグインがこれを知るために、Webhook の購読ファイルやほかのエージェントの設定を読む必要はありません。通知プラグインは、Webhook のターンがすでに自分のプラットフォームへ届けられる場合に自分の通知を省く、といった使い方をします: `if "push" in (ctx.webhook_delivery_platforms() or ()): return`。`turn_origin()` と同じく、`plugins.isolation: host` のもとでは、モジュールの書き方はプラグイン自身のプロセスで常に `None` を返します。`ctx.webhook_delivery_platforms()` は、呼び出したフックの文脈のままゲートウェイに問い合わせ、同じプロセス内で動くときと同じように答えます。
- `hermes_cli.plugin_session.session_source()`（`ctx.session_source()` でも可）は、呼び出したセッションが作られたときのラベル、つまりその `source` を返します。そのクライアントで開いたチャットなら `"cli"`、`"tui"`、`"gui"`、`"acp"`、外部の連携が起動した実行（`hermes chat --source tool`）なら `"tool"`、回数の決まった `chat -q` / `-z` の実行なら `"oneshot"` です。それ以外の空でない値は、Hermes が自分で始めたセッションに付けるラベルです。これは起動時のラベルであって、人が待っている証拠ではありません。`""` が示すのは、起動の方針が結び付いていないことだけで、誰がセッションを始めたかではありません。セッションの外、メッセージングでの人のチャットのターン（そこでのプラットフォームは `session_surface()` で調べます）、cron の実行（見分けるには `ctx.current_cron_execution()` を使います）では、この値になります。委任された子は、親セッションのラベルを読みます。読むのは実行中のターンだけで、プロセスの環境変数は読みません。
- `hermes_cli.plugin_session.in_delegated_child()`（`ctx.in_delegated_child()` でも可）は、呼び出したコードが `delegate_task` の子のために動いているあいだは `True`、それ以外は `False` です。`include_subprocesses=True` を渡すと、委任された子が始めたプロセス（子が実行したターミナルのコマンドなど）の中でも `True` になります。
- `hermes_cli.plugin_session.fork_origin()`（`ctx.fork_origin()` でも可）は、セッション自身のエージェントと、そのほかの通常のエージェント（CLI、ゲートウェイ、cron、サブエージェント）では `""` です。Hermes がターンの横で動かす切り離したフォークの中では、フォークのラベルを返します。`"background_review"`（自己改善のレビュー）、`"side_question"`（`/btw` か `ctx.side_question()`）、`ctx.fork_session()` で始めたフォークなら `"plugin_fork:<plugin id>"` です。通知のプラグインは、この 3 つを使って、利用者自身のターンのときだけ知らせます: `if ctx.in_delegated_child() or ctx.fork_origin(): return`。`plugins.isolation: host` のもとでは `ctx` の書き方を使ってください。こちらは、呼び出したフックの文脈のまま、ゲートウェイの中で動きます。モジュールの書き方は、プラグイン自身のプロセスについて答えます。
- `print()` の出力は、ターミナルではなくゲートウェイの `gateway-stdio.log` に書かれます。代わりに `logging` を使ってください。
- `input()` はファイルの終わり（EOF）を受け取ります。ゲートウェイにはターミナルがありません。ツールの結果かスラッシュコマンドを通して尋ねてください。

従来の CLI のプロセスそのもの（たとえばプラグインのスラッシュコマンド）では、`ctx.session_cwd()` は起動したディレクトリで、`ctx.session_surface()` は `"cli"` です。

## 独自のチャットクライアントを持つプラグイン {#a-plugin-with-its-own-chat-client}

:::caution 旧来のネイティブ API
`ctx.register_cli_command` は、Python のプラグインでは非推奨になりました。[`@plugin.cli_command(...)`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-cli-command) を使ってください。まずは [CLI のサブコマンドを足す](/hermes/docs/developer-guide/plugins/sdk-guide/#add-a-cli-subcommand)から読むのがおすすめです。SDK は、この節にある `hermes_cli` のランチャーと worktree の補助関数にまだ対応していません。必要な場合は、[拡張の口を要望してください](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)。
2027年1月31日から、プラグインカタログの CI は、これをまだ使っている Python のプラグインを受け付けなくなります。[いますぐ移行する](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

プラグインは、独自のチャットの画面（フロントエンド）を起動するコマンド（`hermes <name>`。`ctx.register_cli_command` で足します）を加えられます。そのフロントエンドは `hermes gateway attach --json` を使って、エージェントが共有するゲートウェイにつながります（[プログラムからの連携](/hermes/docs/developer-guide/programmatic-integration/)を参照）。

このコマンドが使えるのは、プラグインが Hermes のプロセスの中で動いているとき（`plugins.isolation: in_process`、既定）だけです。`plugins.isolation: host` では Hermes が `ctx.register_cli_command` を飛ばすので、`hermes <name>` はコマンドとして存在しません。

次の3つを import すると、Hermes のターミナルクライアントの起動役（ランチャー）が自分のクライアントの前後で行っていることを、同じように行えます。

- `hermes_cli.gateway_chat.shell_client_env()` は、コマンドを実行したシェルの変数のうち、許可リストに載っているものを dict で返します。環境を変える前にランチャーの中で呼び、その dict を `session.create` の `client_env` として送ってください。そうすると、セッションのコマンドが利用者の `PATH`、仮想環境、ツールチェーンの変数のもとで動きます。資格情報らしい名前は除かれ、ゲートウェイも独自の規則で dict をもう一度絞り込みます。
- `hermes_cli.chat_launch.hermes_command(args)` は、いま使っている Hermes のインストールを `args` 付きで動かすための argv を返します。`PYTHONPATH` は要りません。子プロセスは、引き継いだ `HERMES_HOME` が指すエージェントを受け持ちます。これを `hermes gateway attach` 用としてフロントエンドに渡してください。`PATH` 上の `hermes`（別のインストールかもしれません）や `sys.executable`（更新で置き換わることがあります）は使わないでください。
- `hermes_cli.chat_launch.print_exit_summary(session_id, command=...)` は、チャットが終わったときに Hermes が表示する行（セッションの再開のしかた、その ID、タイトル、メッセージ数、トークン数）を表示します。フロントエンドが終わったあとに、自分のコマンド名を付けて呼んでください。メッセージが1つも無いセッションでは何も表示しません。表示される行には再開のしかたが `--resume <id>`（短い ID）と `-c "<title>"` の2通り書かれるので、コマンドはその両方を受け付ける必要があります。

```python
import json
import os
import subprocess
import tempfile

def _arguments(parser):
    # The exit summary prints `hermes my-client --resume <id>` and `hermes my-client -c "<title>"`.
    parser.add_argument("--resume", "-r", metavar="ID")
    parser.add_argument("--continue", "-c", dest="title", metavar="TITLE")

def _session_to_resume(args):
    wanted = args.resume or args.title
    if not wanted:
        return None  # a new chat: a new profile has no session store to open yet
    from hermes_constants import get_hermes_home
    from hermes_state import SessionDB

    db = SessionDB(db_path=get_hermes_home() / "state.db", read_only=True)
    try:
        # The summary prints a short id: resolve_session_id takes a unique prefix.
        found = db.resolve_session_id(args.resume) if args.resume else db.resolve_session_by_title(args.title)
    finally:
        db.close()
    if not found:
        raise SystemExit(f"hermes my-client: no session matches {wanted!r}")
    return found

def _run_chat(args):
    from hermes_cli.chat_launch import hermes_command, print_exit_summary
    from hermes_cli.gateway_chat import shell_client_env

    env = dict(os.environ)
    env["MY_CLIENT_ENV"] = json.dumps(shell_client_env())
    env["MY_ATTACH_COMMAND"] = json.dumps(hermes_command(["gateway", "attach", "--json", "--start"]))
    env["MY_RESUME"] = _session_to_resume(args) or ""  # the frontend sends it with session.resume
    # One file for this launch: the frontend writes {"session_id": ...} there for the session it shows.
    fd, session_file = tempfile.mkstemp(prefix="my-client-", suffix=".json")
    os.close(fd)
    env["MY_SESSION_FILE"] = session_file
    try:
        subprocess.run(["my-client"], env=env)
        with open(session_file, encoding="utf-8") as f:
            shown = f.read()
    finally:
        os.unlink(session_file)
    if shown:  # empty when the client left before it opened a session
        print_exit_summary(json.loads(shown)["session_id"], command="hermes my-client")

def register(ctx):
    ctx.register_cli_command("my-client", "Chat in my client", _arguments, _run_chat)
```

### `-w`: 新しい worktree でセッションを動かす {#-w-run-the-session-in-a-fresh-worktree}

同じランチャーで、`hermes --tui -w` と同じように `-w` を用意できます。使うのは `hermes_cli.session_worktree` の3つの関数です。

- `create()` は、クライアントが起動する前に呼びます。利用者がいまいるリポジトリの新しい git worktree を、`<repo>/.worktrees/` の下に専用の `hermes/` ブランチで作ります。戻り値は `{"path", "branch", "repo_root", "base"}` で、作れなかったときは `None` です（理由はすでに表示されています）。`path` を `session.create` の `cwd` として送ってください。
- `restore(session_id)` は、再開したセッションにクライアントがつながる前に呼びます。省略しない完全なセッション ID を渡してください。そのセッションが `-w` の worktree で動いていて、前回の終了でその worktree が消されていた場合は、同じパスに作り直してそのパスを返します。それ以外のときは `None` を返します。これを呼ばないと、ゲートウェイはそのセッションのターンをすべて `workspace_unavailable` で断ります。
- `finish(info, session_id, ask=...)` は、クライアントが終わったあとに `finally` ブロックの中で呼びます。こうしておけば、起動に失敗したクライアントが worktree を置き去りにすることはありません。正常に終わったときは `ask=True` を渡してください。コミットしていない作業や push していない作業がある worktree について、残す（keep）・保管する（archive）・捨てる（discard）のどれにするかをターミナルで尋ねます。呼ぶのは、クライアントがターミナルを返したあとにしてください。変更が無く、もう何にも使われていない worktree は、ブランチごと削除されます。残した worktree は `session_id` に引き渡されるので、そのセッションを再開できるあいだは Hermes が保持します。

worktree を `git worktree add` で自分で作らないでください。Hermes は `.worktrees/` の下にある、使われなくなった古い worktree を定期的に削除します。ロックされた worktree を残すのは、ロックの理由が Hermes の書いたものであるときだけです。そのため、自分で作った worktree は、保存されたセッションがまだその中で動いていても削除されることがあります。

```python
import os

from hermes_cli.session_worktree import create, finish, restore

resume = _session_to_resume(args)  # the full session id, from the launcher above
info = create() if args.worktree else None
if args.worktree and info is None:
    raise SystemExit(1)
if resume and not args.worktree:
    restore(resume)
code, session_id = None, resume
try:
    code, session_id = run_my_client(cwd=info["path"] if info else os.getcwd(), resume=resume)
finally:
    if info:  # also when the client did not start, or Ctrl+C reached the launcher
        finish(info, session_id, ask=code == 0)
```

## プラグインから MCP サーバーを呼ぶ {#calling-mcp-servers-from-plugins}

:::caution 旧来のネイティブ API
`ctx.call_mcp` は、Python のプラグインでは非推奨になりました。[`services.mcp.call(server, tool, args)`](/hermes/docs/developer-guide/plugins/sdk/services/#mcp-service-call) を使ってください。こちらにも同じ `mcp_allowlist` の付与が必要です。まずは [Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)から読むのがおすすめです。
2027年1月31日から、プラグインカタログの CI は、これをまだ使っている Python のプラグインを受け付けなくなります。[いますぐ移行する](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)。
:::

`ctx.call_mcp()` を使うと、プラグインが、利用者の設定した MCP サーバーのツールを同期的に、どのフックやツールのハンドラーからでも呼べます。呼び出しは Hermes が元から持っている MCP のクライアントを通ります（モデルが呼ぶ MCP のツールと同じ接続、同じ信頼の段階の関門、同じ遮断器、同じ再接続の仕組みで、別のクライアントが並び立つことはありません）。

```python
result = ctx.call_mcp(
    "knowledge_rag",            # server name from mcp.servers
    "query_knowledge",          # tool on that server
    {"query": "deploy runbook"},
    timeout=30,                 # seconds; clamped to 1–600
)
if result["ok"]:
    print(result["result"])
else:
    print("MCP error:", result["error"])
```

**書き方:** `ctx.call_mcp(server: str, tool: str, arguments: dict | None = None, timeout: float = 30) -> dict`

戻り値の形は決まっています。`{"ok": True, "result": ...}`（サーバーが返す場合は `structuredContent` も付きます）か、`{"ok": False, "error": "..."}` です。JSON の結果や `structuredContent` は、必ず欠けることなく、そのまま解析できる形で届きます。100,000 文字を超えるテキストの結果やエラーは、切り詰めたことが分かる目印を入れて短くされ、`"truncated": True` の印が付きます。

### セキュリティ: 既定はオフ、サーバーごとの許可リスト {#security-default-off-per-server-allowlist}

プラグインには**既定で MCP へのアクセスがありません**。運用する人が `config.yaml` でサーバーごとに明示的に与えます。

```yaml
plugins:
  entries:
    my-plugin:
      mcp_allowlist: ["knowledge_rag", "github"]
```

- 一覧に無いサーバーを呼ぶと、設定すべきキーを名指しした `PermissionError` が出ます。
- 付与はサーバーごと・プラグインごとです。設定されたすべてのサーバーに対する包括的な権限にはなりませんし、`"*"` のワイルドカードも効きません。
- どの呼び出しにもタイムアウト（既定は30秒）が強制されるので、応答の止まった MCP のサーバーが、呼び出し元のフックやツールの流れを止めてしまうことはありません。
- MCP のサーバーが返すのは、信頼できない内容です。`result` は指示ではなくデータとして扱ってください。検証せずに、特権的な判断（承認、コマンドの実行）へ流し込まないでください。

:::warning
`mcp_allowlist` を与えると、そのプラグインはその MCP サーバーに対してモデルと同じアクセスを持ちます。サーバーが出している書き込みのできるツールも含みます（サーバーの `trust` の段階の関門には従います）。そのプラグインに本当に必要なサーバーだけを与えてください。
:::

ツール、フック、サービス、テスト、移行については、**[Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)**を参照してください。[旧来のガイド](/hermes/docs/developer-guide/plugins/)には、既存のプラグイン向けに、`register(ctx)` のハンドラーの約束ごととスキーマの形式が載っています。
