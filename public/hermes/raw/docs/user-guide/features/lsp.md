---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "LSP — 意味を読み取る診断"
description: "本物の言語サーバー（ty、tsrs、gopls、rust-analyzer など）を、write_file と patch の書き込み後チェックにつなぎます。"
upstream_path: user-guide/features/lsp.md
upstream_blob: a38dbf9746609557f9f2c944248b19c0b5d69bf2
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/lsp
---

# Language Server Protocol (LSP) {#language-server-protocol-lsp}

**既定ではオフです。** 設定のバージョン 60 へ上げると、以前に有効にしていた場合でも言語サーバーが一度オフになり、
自動ダウンロードは手動に変わります。インストール済みの実行ファイルとサーバーの設定は
残ります。もう一度使うには、`hermes config set lsp.enabled true` を実行して
Hermes を再起動してください。ダウンロードもさせたい場合は、別に `hermes config set lsp.install_strategy auto` を実行します。

有効にしていても、Hermes はホームディレクトリとその上位、Hermes のホーム、
そのキャッシュ、共有の作業用ディレクトリを対象にしません。作業用ディレクトリの中にある個々のリポジトリでは動きます。

有効にすると、Hermes は、ty、tsrs、gopls、rust-analyzer、clangd
など 20 種類以上の言語サーバーをそのままバックグラウンドの
子プロセスとして動かし、そこから返る意味レベルの診断を、`write_file` と
`patch` のあとに走るチェックへ流し込みます。エージェントがファイルを
書き換えると、その書き換えが持ち込んだエラーだけがそのまま見えます。
文法の誤りだけでなく、**型の食い違い、未定義の名前、足りない import、
プロジェクト全体にまたがる意味的な問題**まで、言語サーバーが見つけたものがそろって出てきます。

これは、一流のコーディングエージェントが使っているのと同じ作りです。
Hermes はそれを丸ごと自前で持っています。エディタを立ち上げておく必要も、
プラグインを入れる必要も、別のデーモンを世話する必要もありません。

## LSP が動くとき {#when-lsp-runs}

LSP が動くかどうかは、**git のワークスペースかどうか**で決まります。
エージェントの作業ディレクトリ（または編集中のファイル）が git リポジトリの
中にあれば、そのワークスペースに対して LSP が動きます。どちらも git
リポジトリの中になければ、LSP は眠ったままです。作業ディレクトリが
ホームディレクトリで、診断すべきプロジェクトが特にないメッセージング用の
ゲートウェイでは、これが助かります。

チェックは二段構えです。まずプロセス内での文法チェック（マイクロ秒で
終わります）、文法がきれいなら次に LSP の診断です。言語サーバーが不安定でも
入っていなくても、書き込みが壊れることはありません。LSP 側の失敗は
すべて、静かに文法チェックだけの結果へ戻ります。`.ts`、`.go`、
`.rs` のファイルで動かせる言語サーバーが無いときは、代わりに
ファイル単位のシェル linter（`npx --no-install tsc`、`go vet`、`rustfmt --check`）が
動きます。例外は 2 つあります。`tsconfig.json` の下にある `.ts` ファイルには
シェル linter をかけません（単一ファイルの `tsc` はプロジェクトの設定を読めないので、
言語サーバーか `tsc -p tsconfig.json` を使ってください）。また、ターミナルの
今いるディレクトリが信頼されていないときは、`tsc` と `rustfmt` を
飛ばします（ローカルのバックエンドの場合）。

## サーバーのインストール {#installing-servers}

Hermes は既定では何もダウンロードしません（`lsp.install_strategy: manual`）。
すでにある言語サーバーを使います。対象は次のとおりです。

- 以前に `hermes lsp install` で置いたもの（`<HERMES_HOME>/lsp/bin/` の中。
  Python のサーバーは Hermes が管理するツール環境の中）
- `PATH` にあるもの
- `lsp.servers.<id>.command` で指定したもの

足りないサーバーを入れるには、`hermes lsp install <server_id>`（または
`hermes lsp install-all`）を実行します。`lsp.install_strategy: auto` に設定すると、
その言語のファイルが初めて編集されたときに、足りないサーバーを Hermes が
インストールします。どのサーバーが入っているかは `hermes lsp status` で
確認できます。

具体的には、`write_file` や `patch` が成功するたびに次のことが起きます。

1. Hermes が書き込みを実行し、新しい内容を言語サーバーへ送ります。
   書き込みが判定を待つのは、ツール呼び出し全体がおよそ 80 ms に
   収まっているあいだだけです。
2. サーバーが対応していれば、Hermes は判定を直接求めます（ドキュメント単位の
   取得（pull）か、同期の診断要求です）。Python と TypeScript の初期設定の
   チェッカーである ty と tsrs はネイティブの実行ファイルで、温まった状態の編集なら
   たいてい 20 ms 未満で返ってくるので、判定は書き込みそのものの結果に間に合います。
   判定に診断が含まれていれば、Hermes は
   編集前の内容に対する判定と比べて、新しく出てきたものだけを残します。
3. その時間内に届いた判定は、ツールの結果の `lsp_diagnostics` に入ります。
   それより遅い判定（サーバーが温まっていない、ファイルがとても大きいなど）は、
   そのセッションの**次の**ツール結果に、`LSP
   diagnostics introduced by your earlier edit of <path>` という見出しで添えられます。
   チェックがまだ走っているうちにモデルがターンを終えようとすると、Hermes は
   最大 5 秒それを待ちます。見つかった問題は、答えを受け入れる前に新しい
   メッセージとしてモデルに渡るので、1回きりの `hermes chat -q` の実行でも
   ちゃんと目に入ります。それより前のメッセージが書き換えられることはありません。
   遅れて届いた判定は、そのあいだに `write_file` / `patch` 以外のもの（シェルの
   コマンド、スクリプト、エディタ）がファイルを変えていた場合には捨てられます。
   エージェントの手元にもうないコードについての判定になってしまうからです。

同じファイルがチェックの終わる前にもう一度編集された場合、新しいほうのチェックは
前の編集の基準に対して走ります。最初の編集で入った誤りは、2回目の編集で
直っていない限り、そのまま報告されます。

エージェントには、こんな内容が見えます。

```
{
  "bytes_written": 42,
  "dirs_created": false,
  "lint": {"status": "ok", "output": ""},
  "lsp_diagnostics": "LSP diagnostics introduced by this edit:\n<diagnostics file=\"/path/to/foo.py\">\nERROR [42:5] Cannot find name 'foo' [reportUndefinedVariable] (Pyright)\nERROR [50:1] Argument of type \"str\" is not assignable to \"int\" [reportArgumentType] (Pyright)\n</diagnostics>"
}
```

`lint` の欄には文法チェックの結果が入ります（`ast.parse` や `json.loads`
などを使った、マイクロ秒で終わるプロセス内の解析です）。`lsp_diagnostics`
の欄には、本物の言語サーバーが返した意味レベルの診断が入ります。二つの
経路がそれぞれ独立した信号を運ぶので、文法はきれいなのに意味の上で問題が
あるファイルは、エージェントからは ``lint: ok`` と、中身の入った
``lsp_diagnostics`` として見えます。

### ワークスペースの信頼 {#workspace-trust}

多くの言語サーバーは、プロジェクト自身が持っているコードを実行します。
pyright は設定された Python インタープリターを実行し、
typescript-language-server はプロジェクトの
`node_modules/typescript` を読み込み、svelte-language-server は
`svelte.config.js` を読み込みます。rust-analyzer は保存のたびに
`cargo check`（ビルドスクリプトや proc-macro）を走らせ、jdtls、
kotlin-language-server、elixir-ls、zls、haskell-language-server などは
起動時にプロジェクトのビルドファイル（Gradle、`mix.exs`、`build.zig`、
Cabal/Stack）を評価します。自分のプロジェクトならそれで問題ありませんが、
エージェントがいま clone してきたばかりのリポジトリでは困ります。

そのため Hermes は、次のどちらかに当たらないワークスペースをすべて「信頼しない」ものとして扱います。

- Hermes に指定したディレクトリの git worktree。具体的には、起動した場所
  （`cd my-app && hermes`）、`hermes -w` が作った worktree、Desktop や TUI の
  セッションを開いたプロジェクト、ゲートウェイの `terminal.cwd` です。
- `lsp.trusted_workspaces` に書いたディレクトリ（とその下にあるディレクトリすべて）。

エージェントのターミナルで `cd` しても、セッションのワークスペースは動きません。
cron ジョブと Kanban ワーカーは自動では信頼されません。作業ディレクトリや
ワークスペースをエージェントが選べてしまうからです。信頼させたいディレクトリは
`lsp.trusted_workspaces` に書いてください。信頼された worktree の中に入れ子に
なったチェックアウトは自分の `.git` を持っているので信頼されません。ホーム
ディレクトリそのもの、またはそれより上にある git リポジトリも信頼されません
（そこに dotfiles のリポジトリがあると、その下が全部信頼されてしまうためです）。
信頼は Hermes に指定したディレクトリ全体に及び、あとからそこへ clone したものも
含みます。Hermes が終了するまで続きます。

信頼されていないワークスペースでは、Hermes は**原則として拒否**します。起動するのは
下の表のサーバーだけで、それぞれ Hermes 側のツールだけを使う設定で動きます。
それ以外のサーバーはすべて起動しません。rust-analyzer、gopls、
jdtls、kotlin-language-server、elixir-ls、zls、clojure-lsp、
haskell-language-server、lua-language-server、terraform-ls、prisma、
astro、vue-language-server（プロジェクトの `tsconfig.json` が指定する
`vueCompilerOptions.plugins` を読み込むため）、それに `lsp.servers` で自分で追加したサーバーも含みます。診断ログには
`skipped: untrusted workspace …; add it to
lsp.trusted_workspaces` と記録され、`hermes lsp status` はそれらのサーバーに
`[trusted workspaces only]` と表示します。

| サーバー | 信頼されていないワークスペースでの動き |
|---|---|
| ty | `untrustedWorkspace: true` で動きます（uv のプロジェクト連携は使いません） |
| pyright | `VIRTUAL_ENV` か Hermes が管理する Python を使います。プロジェクトの `.venv`/`venv` は使いません |
| tsrs | 変わりません。tsserver のプラグインを読み込まず、型定義の自動取得（type acquisition）もせず、プロジェクトのコードも実行しないためです |
| typescript-language-server | `tsserver.path` をサーバーと同じ場所にある TypeScript に固定します。それが無ければ起動しません |
| svelte-language-server | `isTrusted: false` で動きます（`svelte.config.js` も、プロジェクトの `svelte`/`prettier` も読みません） |
| bash-language-server, yaml-language-server, dockerfile-ls, intelephense | 変わりません。プロジェクトのコードを実行しないためです（yaml-language-server は、ファイルが指定する JSON スキーマを取りに行くことがあります） |
| clangd | 変わりません。Hermes は `--query-driver` を渡さないので、プロジェクトのコンパイラは動きません |

ローカルのバックエンドでは、ターミナルの今いるディレクトリが信頼されていないとき、
チェックアウト自身のツール群を使ってしまう書き込み後のシェル linter も同じように
飛ばします。対象は `npx --no-install tsc`（リポジトリの `node_modules/.bin/tsc` を実行するため）と
`rustfmt --check`（rustup がリポジトリの `rust-toolchain.toml` に従うため）です。
サンドボックス型のバックエンド（Docker、SSH、
Modal など）は変わりません。

プロジェクトの依存関係が必要な診断（たとえば import を解決できないという警告）は、
ワークスペースを信頼するまで精度が落ちることがあります。

```yaml
lsp:
  trusted_workspaces:
    - ~/code/my-app
```

## 対応している言語 {#supported-languages}

| 言語 | サーバー | 自動インストール |
|----------|--------|--------------|
| Python | `ty`（Astral）、次に `pyright-langserver` | pip（ty）、npm（pyright） |
| TypeScript / JavaScript / JSX / TSX | `tsrs`（Rust で書かれた TypeScript 7 のチェッカー）、次に `typescript-language-server` | npm |
| Vue | `@vue/language-server` | npm |
| Svelte | `svelte-language-server` | npm |
| Astro | `@astrojs/language-server` | npm |
| Go | `gopls` | `go install` |
| Rust | `rust-analyzer` | 手動（rustup） |
| C / C++ | `clangd` | 手動（LLVM） |
| Bash / Zsh | `bash-language-server` | npm |
| YAML | `yaml-language-server` | npm |
| Lua | 入っていれば `emmylua_ls`、なければ `lua-language-server` | 手動（GitHub のリリース） |
| PHP | `intelephense` | npm |
| Laravel Blade（`.blade.php`） | `laravel-lsp` | 手動（composer） |
| OCaml | `ocaml-lsp` | 手動（opam） |
| Dockerfile | `dockerfile-language-server-nodejs` | npm |
| Terraform | `terraform-ls` | 手動 |
| Dart | `dart language-server` | 手動（dart sdk） |
| Haskell | `haskell-language-server` | 手動（ghcup） |
| Julia | `julia` + LanguageServer.jl | 手動 |
| Clojure | `clojure-lsp` | 手動 |
| Nix | `nixd` | 手動 |
| Zig | `zls` | 手動 |
| Gleam | `gleam lsp` | 手動（gleam install） |
| Elixir | `elixir-ls` | 手動 |
| Prisma | `prisma language-server` | 手動 |
| Kotlin | `kotlin-language-server` | 手動 |
| Java | `jdtls` | 手動 |
| PowerShell | `PowerShellEditorServices`（`pwsh` がホスト） | 手動（リリースの zip） |

サーバーが二つ挙がっている言語では、ふだんは一つ目がファイルを受け持ちます。
一つ目が止められている（`lsp.servers.ty.disabled: true`）、インストールできない、
またはそのプロジェクトで失敗した（落ちた、時間切れになった）ときは、二つ目が引き継ぎます。
`lsp.servers.<id>.command` でサーバーの実行ファイルを決め打ちすると、そのサーバーが
第一候補になります。つまり `lsp.servers.pyright.command: [...]` と書けば、そのプロジェクトは
pyright のままです。二つ目のサーバーを止めると、その言語そのものが止まります。
`lsp.servers.typescript.disabled: true` は tsrs も止め、
`lsp.servers.pyright.disabled: true` は ty も止めます。

速いチェッカーは、古いほうに頼っているプロジェクトでは身を引くので、
そうしたプロジェクトはこれまでとまったく同じようにチェックされます。

- tsrs は TypeScript 7 を実装していて、TypeScript 6 で非推奨になったオプションは
  すべて取り除かれています。`tsconfig.json`（またはそれが extends や references で
  たどる設定）で `baseUrl`、`outFile`、`downlevelIteration`、
  `ignoreDeprecations`、`target: es5`、`moduleResolution: node`/`node10`/`classic`、
  `module: amd`/`umd`/`system`/`none` を指定しているか、`esModuleInterop`、
  `allowSyntheticDefaultImports`、`alwaysStrict` を切っているプロジェクトには、
  typescript-language-server が使われます。
- ty は pyright の設定を読まないので、`pyrightconfig.json`、`[tool.pyright]`、
  `[tool.basedpyright]` のいずれかがあるプロジェクトには pyright が使われます。
  ただし、ty の設定（`ty.toml` か `[tool.ty]`）もあれば ty のままです。

ty と tsrs は、このリポジトリで実際に測って選びました。ty は pyright と同じ仕込んだエラーを
およそ 4 分の 1 のメモリ（1.07 GB に対して 275 MB）で見つけ、編集への応答は 400 ms ではなく
17 ms でした。tsrs は 55 万行の Desktop アプリを 36 秒ではなく 0.6〜1.3 秒でチェックし、
メモリは 2.5 GB ではなく約 1 GB、編集への応答は約 20 ms でした。

Python では、名前が `Mixin` で終わるクラスの中の `self` について、属性がないという報告は
表示しません。その属性を定義しているホスト側のクラスがチェッカーからは見えないため、
報告はほぼいつも的外れで、モデルが属性をでっち上げて「直して」しまうからです。

「手動」となっているものは、その言語でふつうに使われているツール管理の
仕組み（rustup、ghcup、opam、brew など）でサーバーを入れてください。
Hermes は PATH の上か `<HERMES_HOME>/lsp/bin/` の中にある実行ファイルを
自動で見つけます。

### PowerShell {#powershell}

PowerShellEditorServices は 1 つの実行ファイルではありません。`pwsh`
（PowerShell 7 以降）や `powershell` をホストにして起動する、PowerShell の
モジュールの束です。設定は次のとおりです。

1. `pwsh`（または Windows の `powershell`）が PATH に載るように
   [PowerShell](https://github.com/PowerShell/PowerShell) を入れます。
2. [PowerShellEditorServices のリリース](https://github.com/PowerShell/PowerShellEditorServices/releases)
   から最新の zip を落として展開します。
3. 展開した束の場所を Hermes に教えます。指すのは
   `PowerShellEditorServices/Start-EditorServices.ps1` が入っている
   ディレクトリです。やり方は次のどれかです。
   - `config.yaml` に
     `lsp.servers.powershell.command: ["/path/to/bundle"]` と書く、
   - `<HERMES_HOME>/lsp/PowerShellEditorServices` に展開する、
   - あるいは `PSES_BUNDLE_PATH=/path/to/bundle` を export する。

`pwsh` が見つかれば、`hermes lsp status` は `installed` と表示します。束が
見当たらないときは、ダウンロード先のリンク付きの警告がログに一度だけ出ます。

### Laravel Blade {#laravel-blade}

`.blade.php` のテンプレートは [laravel-lsp](https://github.com/laravel/lsp)
（Blade、Eloquent、Facade）が担当し、ふつうの `.php` のファイルは
intelephense のままです。Composer で一度入れて、実行ファイルが PATH に
載っていることを確かめてください（`lsp.servers.laravel-lsp.command` で
場所を決め打ちしてもかまいません）。

```bash
composer global require laravel/lsp
export PATH="$HOME/.config/composer/vendor/bin:$PATH"
```

Hermes はこれを `laravel-lsp lsp`（標準入出力）として起動します。自動で
入れる手順は用意されていないので、実行ファイルが見つかるまで
`hermes lsp status` には `manual-only` と表示されます。

一部のサーバーは、npm が自動では引いてこない相棒のパッケージと一緒に
入れる必要があります。`typescript-language-server`（TypeScript の予備のサーバー）と
`@vue/language-server` は、同じ `node_modules` の木から `typescript` の
SDK を読み込める必要があります。`hermes lsp install typescript` や
`hermes lsp install vue-language-server` を実行したとき（または `install_strategy: auto` で
初回利用時にインストールされるとき）には、Hermes が `typescript@6`（JavaScript で
書かれた最後の系列です。TypeScript 7 は Go への移植版で `tsserver.js` を
同梱していません）をサーバーと一緒に入れます。

Vue は `@vue/language-server@2` に固定してあり、`vue.hybridMode: false` で
起動して自前の TypeScript のサービスを抱えます。3.x の系列は、クライアント側が
`tsserver` を立ててトンネルする作り（VS Code や Neovim の構成）でしか動かず、
Hermes の汎用クライアントはそれを走らせないので、診断がまったく出てきません。
以前の Hermes が 3.x を入れていた場合は、ログに
`vue-language-server: ... 3.x` という警告が一度だけ出ます。
`<HERMES_HOME>/lsp/node_modules/@vue` と
`<HERMES_HOME>/lsp/bin/vue-language-server*` を消してから
`hermes lsp install vue-language-server` を実行してください（この手順で
TypeScript の SDK も一緒に入ります）。

## CLI {#cli}

```
hermes lsp status          # service state + per-server install status
hermes lsp list            # registry, optionally --installed-only
hermes lsp install <id>    # eagerly install one server
hermes lsp install-all     # try every server with a known recipe
hermes lsp restart         # tear down running clients
hermes lsp which <id>      # print resolved binary path
```

まずは `hermes lsp status` から見るのがおすすめです。今日の時点でどの言語が
意味レベルの診断を受け取れて、どの言語は実行ファイルの用意が要るのかが
わかります。

## 設定 {#configuration}

有効にするには `hermes config set lsp.enabled true` を実行します。変更を読み込ませるため、動いている Hermes のプロセスを再起動してください。

```yaml
# config.yaml
lsp:
  # Master toggle. Disabling skips the entire subsystem — no servers
  # spawn, no background event loop runs.
  enabled: false

  # How long to wait for diagnostics after each write.
  wait_mode: document      # "document" or "full"
  # Max seconds for each verdict an edit waits for: the post-edit
  # check and, when it is needed for comparison, the pre-edit one.
  # Only *fresh* diagnostics (produced for the post-edit
  # content) are ever reported; if the server doesn't finish within
  # this budget, the edit reports "no LSP data" rather than stale
  # errors from before the edit. Raise this for slow servers on big
  # projects (tsserver, rust-analyzer mid-indexing).
  wait_timeout: 5.0

  # Budget for the FIRST request against a workspace whose server is
  # not running yet — spawn, initialize and the server's initial program
  # build all happen inside it (tsserver on a 10k-file project can need
  # a minute). Once the client is up, wait_timeout applies again.
  # 0 = no extra grace (same as wait_timeout).
  warmup_timeout: 0

  # After a server fails for a workspace (spawn error, or the request
  # outran its budget) that (server, root) pair is skipped. 0 = for the
  # rest of the process (until `hermes lsp restart`); N = retried after
  # N seconds, so one transient stall does not silence a workspace
  # forever. Skips are logged once per root at INFO with the retry time.
  broken_retry_seconds: 0

  # Workspace roots where no language server runs at all — glob
  # patterns matched against the resolved project root (~ expanded; a
  # bare path also matches everything beneath it). Use it for the one
  # huge monorepo whose server cannot finish in budget while every other
  # workspace keeps its diagnostics — unlike servers.<id>.disabled,
  # which switches the server off everywhere. Must be a list; any other
  # shape logs a warning and skips LSP for every workspace until fixed.
  exclude_roots: []
  # exclude_roots: ["~/work/huge-monorepo", "/srv/checkouts/*/vendor"]

  # Directories whose projects a language server may load code from
  # (see "Workspace trust" above). ~ expanded; everything under an
  # entry counts. The worktree of the directory you launched Hermes in,
  # or opened the session in, is always trusted.
  trusted_workspaces: []
  # trusted_workspaces: ["~/code/my-app"]

  # How to handle missing server binaries.
  #   manual  — use servers already in <HERMES_HOME>/lsp/bin (or
  #             Hermes' managed tool environments), on PATH or pinned
  #             with servers.<id>.command; download nothing (default)
  #   auto    — also install a missing server via npm/pip/go install
  #             into <HERMES_HOME>/lsp on first use
  #   off     — same as manual
  install_strategy: manual

  # Node package manager for the npm-based servers: npm (default), pnpm
  # or yarn. Installs still land in <HERMES_HOME>/lsp/node_modules; a
  # manager that is configured but not installed — or a value outside
  # npm|pnpm|yarn — skips the install with a warning instead of silently
  # using npm, so a pnpm/yarn supply-chain policy (minimumReleaseAge,
  # allowBuilds, …) is never bypassed. Yarn Berry (2+): its default PnP
  # linker writes no node_modules/.bin, so set `nodeLinker: node-modules`
  # in <HERMES_HOME>/lsp/.yarnrc.yml. pnpm 11 blocks git-hosted transitive
  # deps by default (ERR_PNPM_EXOTIC_SUBDEP); @vue/language-server 2.x pulls
  # one in, so under pnpm that server is skipped with the pnpm error in the
  # log — install it once with npm, or relax block-exotic-subdeps in
  # <HERMES_HOME>/lsp/.npmrc if your policy allows it.
  package_manager: npm

  # How long an unused language-server client stays alive (seconds).
  # Idle servers are shut down automatically and respawned on the next
  # relevant file operation. Set to 0 to disable idle reaping and keep
  # servers alive for the life of the process. Values below 30s are
  # clamped to 30 so a sweep can never reap a client mid-operation.
  idle_timeout: 600

  # Per-server overrides (all optional).
  servers:
    pyright:
      disabled: false
      command: ["/abs/path/to/pyright-langserver", "--stdio"]
      env: { PYRIGHT_LOG_LEVEL: "info" }
      initialization_options:
        python:
          analysis:
            typeCheckingMode: "strict"
    typescript:
      disabled: true       # skip TS even when its extensions match
```

### サーバーごとの設定項目 {#per-server-keys}

* `disabled: true` — 拡張子が一致していても、このサーバーはまったく
  使いません。
* `command: [bin, ...args]` — 実行ファイルの場所を自分で決め打ちします。
  自動インストールは行われません。
* `env: {KEY: value}` — 起動するプロセスに渡す環境変数を足します。
  サーバーと、npm / `go install` による自動インストーラーは、Hermes が中身を
  消した子プロセス用の環境（ゲートウェイのトークンやプロバイダーの API キーを含まない）
  から起動します。そうした値が必要なサーバーには、このキーでしか渡せません。
* `initialization_options: {...}` — `initialize` のやりとりで送る LSP の
  `initializationOptions` に混ぜ込みます。中身はサーバーごとに違うので、
  その言語サーバーの説明を見てください。

### 自分で足すサーバー {#custom-servers}

`lsp.servers` の項目のうち、組み込みのサーバー id **ではない**名前を書くと、
それが自分の言語サーバーの宣言になります。必要なのは `command` と
`extensions` で、ほかの項目は任意です。自分で足したサーバーは組み込みより
*先に*照合されるので、Hermes がすでに面倒を見ている拡張子を引き取らせる
こともできます。

```yaml
lsp:
  servers:
    panache:
      command: ["panache-lsp", "--stdio"]   # PATH lookup or an absolute/~ path
      extensions: [".pnch"]                 # or basenames like "Justfile"
      root_markers: ["panache.toml"]        # nearest dir with one of these; default: workspace root
      language_id: "panache"                # didOpen languageId; default: derived from the extension
      description: "Panache markdown"
      env: { PANACHE_LOG: "warn" }          # same optional keys as built-ins
      initialization_options: {}
```

自分で足したサーバーが自動で入ることはありません。実行ファイルを PATH に
置く（または絶対パスで書く）と、`hermes lsp status` が `installed` として
並べます。書き方を間違えた項目は記録に残したうえで飛ばされ、ほかの
サーバーには影響しません。

## インストール先 {#installation-locations}

`hermes lsp install`（と `install_strategy: auto`）は、実行ファイルを
`<HERMES_HOME>/lsp/bin/` に入れます。NPM のパッケージは
`<HERMES_HOME>/lsp/node_modules/` に置かれ、その一つ上に実行ファイルへの
シンボリックリンクが張られます。Go の実行ファイルは、`GOBIN` を置き場所へ
向けた `go install` で作られます。

`/usr/local/` や `~/.local/` のような、みんなで共有する場所には何も
入れません。置き場所は完全に Hermes のもので、エージェントを初期化すると
一緒に消えます。

## 速さのこと {#performance-characteristics}

言語サーバーは、**最初に必要になったときに起動します**。まだ `.py`
ファイルを扱ったことのないプロジェクトで Python のファイルを編集すると、
そこで ty が立ち上がります。起動にかかる時間はたいてい 1〜3 秒です
（まっさらなプロジェクトの rust-analyzer は 10 秒以上かかることも
あります）。同じワークスペースでの次の編集からは、動いているサーバーを
そのまま使い回します。

診断が何も出ないきれいな書き込みでは、LSP の層が足す時間は数ミリ秒です。
診断が出るときの待ち時間は `wait_timeout` 秒までで、実際には
ty や tsrs なら数十ミリ秒、索引を作っている最中の rust-analyzer
なら数秒というところです。1 回の編集で求めるのは編集後の判定と、
比較に必要な場合は編集前の判定なので、まったく答えを返さないサーバーでも
1 回の編集にかかるのは最大で `2 × wait_timeout` です。書き込みが判定を
待つのは長くても約 80 ミリ秒で、それより遅い判定は、あとのツールの結果と一緒に届きます。
ただし、ワークスペースに対する最初の問い合わせだけは、サーバーの起動と、
サーバーが最初にプログラム全体を組み立てる時間も負担します。大きなプロジェクトでは
`wait_timeout` を上げるのではなく、`lsp.warmup_timeout` で余裕を持たせてください
（これが使われるのは最初の冷えた状態の問い合わせだけで、ふだんの持ち時間は変わりません）。
そちらを上げると、そのあとのすべての編集が、最初の組み立てと同じだけ待たされかねません。

あるワークスペースでサーバーが失敗すると（起動のエラーか、持ち時間を超えた問い合わせ）、
その `(server, root)` の組は壊れたものとして扱われ、以降の問い合わせはすべて飛ばされます
（ルートごとに一度だけ INFO でログに出ます）。初期設定では、`hermes lsp restart` を実行するか
プロセスが終わるまで、壊れたままです。`lsp.broken_retry_seconds: N` を設定すると N 秒後に
もう一度試すので、一時的に止まっただけでワークスペースの診断がずっと失われることはありません。
どれだけ待っても終わらない巨大なモノレポのように、サーバーを動かしたくないルートは
`lsp.exclude_roots` に入れます。ほかのワークスペースでは、サーバーはそのまま動きます。

診断には**新しさの関門**があります。今回の編集後の中身に対してサーバーが
出したものだけを結果として数えます（変更のとき以降に届いた
`publishDiagnostics` の通知か、そのあとに返ってきた問い合わせの答えです）。
まだ見直しが終わっていない遅いサーバーの場合、その編集は「データなし」に
なります。昨日のエラーが今のものとして出し直されることはありません。

サーバーは使っている間は生かしておき、ファイルの動きが
`lsp.idle_timeout` 秒（初期値は 600）続かなかったら閉じます。たくさんの
作業ツリーに触れる、長く動き続けるゲートウェイでも、ワークスペースごとの
言語サーバーのプロセスが延々とたまり続けることはもうありません。閉じた
サーバーは、次にファイルを扱うときに自動でまた立ち上がります。
`idle_timeout: 0` にすれば片付けをやめて、プロセスが生きている間ずっと
すべてのサーバーの索引を温かいまま保てます。

サーバーは、使われている最中であっても、そのワークスペースがなくなれば
手放されます。Hermes が面倒を見ている作業ツリーを取り除くとき（`hermes -w`
のセッションの終わり、Kanban のタスクの後片付け、任せたサブエージェントの
作業ツリーの刈り込み）は、`git worktree remove` が走る前にその木の言語
サーバーを閉じます。また定期的な見回りが、プロジェクトのルートがディスク上に
もう存在しないサーバー（Hermes の外で消されたもの）を閉じます。この見回りは
遊んでいるサーバーの片付けの一部なので、`idle_timeout: 0` にすると、消えた
ルートの片付けも止まります。作業ツリーを取り除くときの解放はいつでも
走ります。複数のルートを持つサーバーは、消えたフォルダーだけを手放し、
隣り合ったほかのルートへの働きは続けます。

複数のルートを持つワークスペースに対応しているサーバー（いまのところ
ty と pyright）は、Hermes のプロセスごとに **1 つのプロセス**として動きます。
最初の Python のプロジェクトがそれを立ち上げ、そのあとのプロジェクトの
ルート — たとえば、並行して動くサブエージェントが編集している、隣り合った
git の作業ツリーなど — は、もう一つ立ち上げるのではなく、同じサーバーに
ワークスペースのフォルダーとして足されます。

## 止めるには {#disabling}

`config.yaml` で `lsp.enabled: false` にすると、この仕組みを丸ごと止め
られます。書き込み後のチェックは、プロセス内の文法チェック（Python なら
`ast.parse`、JSON なら `json.loads` など）に戻ります。これは以前の版から
変わっていません。

層ごと止めずに、ある言語だけを止めたいときは次のようにします。

```yaml
lsp:
  servers:
    rust-analyzer:
      disabled: true
```

## うまくいかないとき {#troubleshooting}

**`hermes lsp status` にサーバーが "missing" と出る**

実行ファイルが PATH になく、`<HERMES_HOME>/lsp/bin/` にもありません。
`hermes lsp install <server_id>` でインストールするか、その言語の
ふつうの手順で自分で入れてください。既定の
`install_strategy: manual` では、Hermes が自分からダウンロードすることはありません。

**`hermes lsp status` に `Backend warnings` の欄が出る**

サーバーによっては、診断そのものは外部のコマンドに任せる薄い包み紙に
なっています。この手のサーバーは問題なく起動して要求も受け取りますが、
肝心の相棒の実行ファイルがないとエラーを一つも出しません。よくあるのは
`bash-language-server` で、診断を `shellcheck` に任せています。PATH に
`shellcheck` がなければ、Hermes はこのサーバーをそもそも起動しません。
起動してもメモリを使うだけになるからです。
`hermes lsp status` に `Backend warnings` の欄が出たら、名前の挙がっている
ツールを OS のパッケージ管理から入れてください。

```
apt install shellcheck      # Debian / Ubuntu
brew install shellcheck     # macOS
scoop install shellcheck    # Windows
```

同じ警告は、サーバーの起動時に `~/.hermes/logs/agent.log` へ一度だけ
記録されます。

**サーバーは起動するのに診断がまったく返ってこない**

`~/.hermes/logs/agent.log` の `[agent.lsp.client]` の行を見てください。
言語サーバーの標準エラー出力も、やりとりの中で起きたエラーも、どちらも
ここに落ちてきます。サーバーによっては（とくに rust-analyzer）、
プロジェクト全体の索引づくりを終えないとファイルごとの診断を出しません。
起動直後の最初の編集は診断なしで終わり、そのあとの編集から拾えるように
なることがあります。

**サーバーが落ちた**

落ちたサーバーは「壊れたもの」の一覧に入れられ、そのセッションの間は
もう試されません。`hermes lsp restart` でその一覧を空にすれば、次の編集で
また立ち上がります。

**git リポジトリの外にあるファイルを編集している**

LSP は git リポジトリの中でしか動かない作りになっています。まだ
プロジェクトを初期化していないなら、`git init` を実行すると LSP の診断が
使えるようになります。そうでなければ、プロセス内の文法チェックだけが
働きます。
