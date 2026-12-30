---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "コントリビュート"
description: "Hermes Agent へのコントリビュート方法（開発環境のセットアップ、コードスタイル、PR の流れ）"
upstream_path: developer-guide/contributing.md
upstream_blob: 441b821f121cc44a01b904f0ae638d4ea3a92331
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/contributing
---

# コントリビュート {#contributing}

Hermes Agent へのコントリビュートをありがとうございます。このガイドでは、開発環境の用意、コードベースの理解、PR をマージしてもらうまでの流れを説明します。

## コントリビュートの優先順位 {#contribution-priorities}

次の順番でコントリビュートを重視しています。

1. **バグ修正** — クラッシュ、誤った動作、データの消失
2. **クロスプラットフォーム対応** — macOS、各種 Linux ディストリビューション、WSL2
3. **セキュリティ強化** — シェルインジェクション、プロンプトインジェクション、パストラバーサル
4. **性能と堅牢性** — リトライ処理、エラー処理、段階的な機能縮退
5. **新しいスキル** — 幅広く役立つもの（[スキルの作成](/hermes/docs/developer-guide/creating-skills/)を参照）
6. **新しいツール** — 必要になることはまれです。ほとんどの機能はスキルで作るべきです
7. **ドキュメント** — 修正、説明の補足、新しい例

## コントリビュートの評価基準 {#contribution-rubric}

これはプロジェクトの意図をまとめた層で、ルートの `AGENTS.md` に要約があります。ここでは例を添えた詳しい版を載せます。
Hermes はたくさんのものを出荷しています。マージの大半はバグ修正で、製品の表面（プラットフォーム、
プロバイダー、モデル、デスクトップや TUI の機能）は意図して広げています。抑制の対象はエージェントのコアと
モデルに渡すツールスキーマです。ここに足したものは、すべての API 呼び出しのたびにコストとして払うことになるからです。端は広く、胴回りは控えめに、という方針です。

### 歓迎するもの {#what-we-want}

- **本物のバグを、きちんと直す。** 現在の `main` で症状を再現し、それが現れる正確な行を示し、
  同じ種類のバグをまとめて直してください。兄弟にあたる呼び出し経路も含めます。
- **端で届く範囲を広げる。** 新しいアダプター、チャネル、プロバイダー、モデル、Desktop・Webapp・TUI の
  機能は、大きなものも含めて日常的に取り込んでいます。条件は、生の環境変数を
  継ぎ足すのではなく、既存のセットアップや設定の UX（`hermes tools`、`hermes setup`、自動インストール）に組み込むことです。
- **巨大なファイルをきれいなモジュールに分ける。** 機械的に切り出すだけの大きな `+N/-N` の PR も
  歓迎する作業です。「すべての行が依頼にたどれる」という基準は*機能*の PR に当てはまるもので、
  リファクタリングと宣言した PR では、切り出しそのものが依頼です。
- **コアを狭く保つ。** 優先順位は、既存コードの拡張 → CLI コマンド + スキル →
  サービス条件付きツール（`check_fn`）→ プラグイン → 新しいコアツール（最後の
  手段）の順です。下の「フットプリントの段階」を参照してください。
- **重複させず、拡張する。** モジュール、マネージャー、フックを足す前に、既存の仕組みでその用途を
  まかなえないかを確かめてください。同じ*種類*（メモリーのバックエンド、プロバイダー、通知手段）を組み込む PR が 3 件以上開いているときは、
  ABC とオーケストレーターを設計し、既存の組み込み実装を最初のプロバイダーとして包み、
  競合する PR はそれに対するプラグインにします。
- **スナップショットより振る舞いの契約。** テストは 2 つのデータがどう関係するかを確かめるもので、
  現在の値を固定するものではありません（`tests/AGENTS.md` を参照）。
- **単体テストのモックが緑なだけでなく、E2E で検証する。** 解決の連鎖、設定の伝播、
  セキュリティ境界、リモートのバックエンド、ファイルやネットワークの I/O に触れる変更は、
  一時的な `HERMES_HOME` に対して本物の import で実際の経路を通してください。エージェントの範囲に触れる変更なら、それを 2 つ使います（A→B→A）。
  モックは連携のバグを隠します。
- **キャッシュ、交互性、不変条件を壊さない。** プロンプトキャッシュ、厳密なロールの
  交互性（同じロールのメッセージを 2 つ続けない、ループの途中で合成したユーザーメッセージを差し込まない）、
  そして会話の間ずっとバイト単位で変わらないシステムプロンプトを守ってください。
- **コントリビューターの功績を残す。** 外部の成果は cherry-pick（rebase-merge）で取り込み、
  作者の記録が残るようにします。作り直すのではなく、その上に積み上げてください。

### 歓迎しないもの（よくできていても却下します） {#what-we-dont-want-rejected-even-when-well-built}

- **見込みだけの基盤。** 具体的な利用者がいないフック、コールバック、拡張ポイントです。
  フックを足すのは簡単ですが、プラグインが依存した後に外すのは困難です。実在し、
  明示された用途のあるフックは、利用者が別に出荷されるとしても見込みだけのものではありません。
- **秘密でない設定のための新しい `HERMES_*` 環境変数。** `.env` は秘密情報専用です。振る舞いの
  設定（タイムアウト、閾値、フラグ、表示の好み）は `config.yaml` に置きます。仕組みが内部の環境変数を必要とするなら、
  コードの中で橋渡ししてください。「X を .env に設定する」というドキュメントは、
  X が認証情報でない限り却下します。
- **ターミナルとファイル（あるいはスキル）で済むのに作る新しいコアツール。** 障害が
  リモートのバックエンドでファイルが見えないことだけなら、ツールセットではなくマウントを直してください。
- **指示用ツールに付ける、読み飛ばしの抜け道。** エージェントが全部読むべき内容（スキル、プロンプト、プレイブック）を読み込むツールに、
  `offset`/`limit` のページ分割は付けません。モデルは
  1 ページ目だけ読んで残りを飛ばすからです。
- **守るはずの機能を壊してしまう「修正」。** 振る舞いを制限する前に、元の意図を
  （`git log -p -S` で）読んでください。機能を残したまま直す方法を探します。
- **オプトインの条件なしに外部へ送るテレメトリや利用の帰属。** 利用者向けの汎用的なオプトイン
  （設定の条件 + セットアップ時の確認 + `hermes tools` での切り替え）ができるまでは、分析、
  第三者の識別子の付与、帰属タグは入れません。ラベルを付けて保留にします。
- **モデルの壊れたツール呼び出しを取り繕う回避策。** 壊れたツール呼び出しの JSON を組み立て直す処理や、
  間違った名前の引数を受け付ける別名は、新しく追加しません。呼び出しを拒否するのが正しい動作です。
  モデルはエラーを読んで再試行します。（通信経路での崩れを整える `_repair_tool_call_arguments` の
  既存の処理は残します。）
- **有効なツールを落とすこと。** セッションで有効にしたツールを、エージェントのリクエストから取り除いてはいけません。
  特定のモデルだけを対象にする場合も同じです。（cron ジョブのように、ツールセットを 1 つも選ばないこともできます。その場合、ツールは渡されません。）
- **サブエージェントのタスクごとのモデル振り分けをコアに入れること。** `delegate_task` でタスクごとにモデルやプロバイダーを選ぶ機能、
  モデルの階層分け、複雑さに応じた振り分けは、コアにも同梱のコードにも入れません。それらに依存するものも
  同様です。コアには委任用のプロバイダーフックがあり、振り分けは利用者がインストールするプラグインが
  担います。組み込みの設定は、これまでどおり `delegation.provider` / `delegation.model` です。
- **利用者向けの `max_tokens` 設定。** ジョブ、プラットフォーム、プロバイダーのどの単位でも設けません。
- **不要なセットアップ。** 既定値は、Hermes がすでに知っていることから推測してください。設定キーは、それを上書きするためのものです。
  機能に本当に必要な認証情報や、前提となるサービスを求めるのは問題ありません。
- **上限に収めるために利用者の内容を切り捨てること。** 長い出力は分割するか、ファイルとして送ってください。
- **Web ダッシュボードへの新しい UI。** `hermes dashboard` は非推奨で、削除を進めています。新しい UI は
  Desktop に作ってください。Webapp は、同じ画面をブラウザーで提供します。
- **プロファイルごとのゲートウェイ。** ホストごとに 1 つのゲートウェイが、すべてのプロファイルを受け持ちます。
- **変更検知だけのテスト、会話の途中でキャッシュを壊すもの、E2E の証明なしに配線したデッドコード、
  コアのファイルに触れるプラグイン。** プラグインは、こちらが用意する ABC やフックの範囲で動くもので、
  実行時にコアの関数を置き換えることは決してありません。それ以上が必要なら、汎用のプラグインの表面を広げてください。
  コアの中で特別扱いはしません。
- **第三者の製品をコアのツリーに組み込むもの。** 可観測性のバックエンド、ベンダーの
  SaaS コネクター、分析ダッシュボードなど「他社の製品」のプラグインは、
  `plugins/` の下には入れません。どれも、自分たちが所有しないバックエンドのために、
  変化の速いコアに対して負担を抱え込むことになるからです。**独立したプラグインのリポジトリ**として出荷し、
  `plugin-catalog/<name>.yaml` を追加する PR でカタログに掲載してください（[プラグインカタログへの登録申請](/hermes/docs/developer-guide/plugins/catalog-submission/)）。これは
  品質の基準ではなく結合度の判断です。こうした PR は、公開先を案内して閉じます。

### バグと呼ぶ前に前提を確かめる（そして閉じてはいけないとき） {#before-you-call-it-a-bug--verify-the-premise-and-when-not-to-close}

よく書けた PR が閉じられる理由で最も多いのは、**前提が誤っている**ことと、
**意図した設計を欠落と見なしている**ことです。次のパターンは、レビュアーには何を精査すべきかを示し、
sweeper には PR を閉じてはいけない場面を示します（迷ったら、人間のために開いたままにします）。

- **「欠落ではなく、意図した設計」。** 分離そのものが設計ではないかを考えてください。エージェントは
  意図して独立した島になっています。既定のエージェントから設定をその場で継承させる PR は、
  エージェント同士を結び付けることこそ設計が防いでいるものなので閉じられました（「既定の設定から始めたい」は `--clone`
  ですでにまかなえます）。何かが未完成だと決めつける前に、`git log -p -S "<symbol>"` を読んでください。
- **「X の実際の動きに照らすと前提が成り立たない」。** 理由を受け入れる前に、実際の実行時の動きをたどってください。
  実際に閉じた例として、レート制限の「クールダウン中の再確認」PR があります（ブレーカーは
  *空と確定した*バケットでしか作動しないので、再確認は空と証明済みのバケットを叩き続けるだけです）。
  また、それより前のガードがすでに状態を取り出しているため、新しい分岐が**一度も実行されない**
  利用量の修正もありました。バグが現れる正確な行を示し、かつ修正がその行の振る舞いを変えることを
  示せないなら、前提は検証されていません。
- **「欠けていたのは意図的だった」。** 「欠けている」`__init__.py` ファイルを戻したところ、テストのツリーが
  ドット区切りのパッケージとして import できるようになり、本物のプラグインを覆い隠して、import の時点でその `register()` を
  消してしまいました。欠けていること自体が支えになっていたのです。
- **「やりすぎ、または卒業した方法を蘇らせた」。** 合意した土台を越えて範囲を広げることや、
  メンテナーが閉じた方向性を復活させることは、動くとしても却下します。残りは
  焦点を絞った後続の PR として提案してください。

一貫する原則は、**修正を書く前、マージする前に、主張と意図の両方をコードベースに照らして確かめる**ことです。
現在の `main` での再現と行単位の説明は、もっともらしい理由に勝ります。
意図がはっきりしないときは、設計とぶつかる修正を出荷するより、尋ねるほうが安く済みます。

### 動作の証明とレビュー {#proof-and-review}

- **実際に動かして証明する。** 一時的な `HERMES_HOME` を使って本物の画面や窓口（CLI、TUI、Desktop、ゲートウェイ）を動かし、
  `main` ではバグが起きること、自分のブランチでは直っていることを示してください。モックを使った単体テストは、
  この証明とは認めません。Desktop で目に見える変更には、変更前と変更後のスクリーンショットを付けます。
- **PR のマージを止める問題。** マージを止めるのは、普通の利用者が現実に遭遇しそうで、*しかも*それによって
  害を受ける問題です。たとえば、機能の故障、作業内容の消失、秘密情報の漏えい、承認していない支出、
  `main` では動いていたのに動かなくなったものが当たります。起こりにくい出来事がいくつも重ならないと発生しない競合状態や、スタイルの問題では止めません。
  `main` にすでにあるバグは、その PR を止める理由にはなりません。

### フットプリントの段階（新しい機能の判断） {#the-footprint-ladder-new-capability-decision}

問題を正しく解決できる中で、最も上の（フットプリントが最も小さい）段を選んでください。

1. **既存コードの拡張** — すでにあるものの変形です。新しい表面はゼロです。
2. **CLI コマンド + スキル** — シェルコマンドで表せる設定、状態、インフラです。エージェントはスキルの案内に従って
   `hermes <subcommand>` を実行します。購読、予約タスク、
   サービスのセットアップ（`hermes webhook`、`hermes cron`、`hermes tools`）の既定の選択肢です。
3. **サービス条件付きツール（`check_fn`）** — 構造化した引数と戻り値が必要で、かつ前提となるものが
   設定されているときだけ現れます（Home Assistant のツール、メモリープロバイダーのツール）。この段は
   到達可能性やオプトインをプロセス全体で切り替えます。セッションごとに変わる機能（誰が見ているか）は
   `check_fn` ではなく、ツールセットの解決処理が取り込む名前付きツールセットです。`tools/AGENTS.md` の「Surface
   capability is a property of the SESSION」の節を参照してください。
4. **プラグイン** — 第三者向け、ニッチ、利用者固有のものです。独自のリポジトリに置き、プラグインカタログに掲載します。
   Python を使わず、MCP サーバーとスキルだけでプラグインを作ることもできます。また、利用者は `hermes mcp add` で
   任意の MCP サーバーに直接接続することもできます。
5. **新しいコアツール** — 根幹にかかわり、ほぼすべての利用者に広く役立ち、
   ターミナルとファイルや MCP サーバーでは届かない場合だけです（terminal、read_file、web_search、
   browser_exec）。

## よくあるコントリビュートの入口 {#common-contribution-paths}

- Hermes のコアを変更せずに、独自のツールやローカル用のツールを作る場合は、[Python プラグインを書く](/hermes/docs/developer-guide/plugins/sdk-guide/)から始めてください
- Hermes 本体に組み込むコアツールを新しく作る場合は、[ツールの追加](/hermes/docs/developer-guide/adding-tools/)から始めてください
- 新しいスキルを作る場合は、[スキルの作成](/hermes/docs/developer-guide/creating-skills/)から始めてください
- 新しい推論プロバイダーを作る場合は、[プロバイダーの追加](/hermes/docs/developer-guide/adding-providers/)から始めてください

## 開発環境のセットアップ {#development-setup}

### 前提条件 {#prerequisites}

| 必要なもの          | 補足                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------- |
| **Git**              | `git-lfs` 拡張をインストールしておきます                                                        |
| **Python 3.14** | 現在の開発では PM が固定したインタープリターを使います。パッケージのメタデータにある広めの指定 `>=3.11,<3.15` は古いアップデーターを動かし続けるためのもので、古い Python で現在のランタイムが動くという意味ではありません。 |
| **Node.js** | PM が固定したバージョンか、ルートの `package.json` の engines が受け付けるバージョンを使います |
| **pnpm** | `pm/lock.json` で固定されたバージョンと完全に同じものを使います。`source ./activate` を実行すると用意されます |

### PM による開発環境 {#pm-developer-environment}

準備、有効化、日常のコマンド、依存関係の変更、テスト環境については、[PM の開発者向けワークフロー](/hermes/docs/reference/package-management/#developer-workflow)に従ってください。実験中のコードが本番のデータを移行してしまわないよう、
セットアップの前に開発用の
ホームを選んでおきます。

新しいシェルを開くたびに、リポジトリのルートで有効化します。有効化すると、PM を通じて
チェックアウトが準備され、古くなった依存関係が同期されます。

Bash:

```bash
source ./activate
hermes --version
```

PowerShell:

```powershell
. .\activate.ps1
hermes --version
```

このチェックアウトでは `hermes` を実行します。有効化によってこれがこの
ワークツリー用の関数として定義されるため、グローバルな `hermes` エイリアスは隠れ、ワークツリーの外では実行を拒否します。
PM の有効化は、ツールと Python の依存関係を同期してからシェルに追加します。
JS のワークスペースのインストールや、ランチャー・シェル設定の書き換えは行いません。`deactivate` を実行すると、元のシェル環境に戻り、関数も削除されます。

### 開発者向けコマンド（`just`） {#developer-commands}

`just` を引数なしで実行すると、開発者向けコマンドがすべて一覧表示されます。各レシピはこのリポジトリ内のスクリプトかツールを1つ呼び出すだけなので、下のコマンドは
`just` がなくても実行できます。lefthook の pre-commit フックも同じレシピを呼び出します。

| レシピ | 実行される内容 |
|---|---|
| `just setup` | `setup-hermes.sh --runtime-only --test-environment`（PowerShell では `setup-hermes.ps1 -RuntimeOnly`） |
| `just check` | `scripts/check` で、マージを止める lint チェックを、`origin/main` との差分が影響しうる範囲に対してすべて実行します（`--full` を付けるとツリー全体が対象です）。`just check --only health` のように指定すると、実行するチェックを選べます |
| `just fix` | 固定したバージョンの ruff を `--fix` 付きで実行し、続けて `pnpm -r fix` を実行します |
| `just test <paths>` | `scripts/run_tests.sh <paths>`。フラグを付けていても、パスを指定しないと実行を拒否します |
| `just test-all` | Python のテストスイート全体 |
| `just js-install`、`just check-js`、`just test-js` | `pnpm install --frozen-lockfile`、`pnpm -r check`、`pnpm -r test`（`@hermes/ink` をビルドしたあと） |
| `just desktop`、`just tui` | デスクトップと TUI の開発サーバー |
| `just docs-install`、`just docs-build` | Web サイトの `npm ci` と `build:fast` |
| `just docs-generate`、`just docs-check` | 前者はスキルのドキュメントページを再生成し、後者は CI が実行するドキュメントのチェックをすべて実行します（コミット済みのページとの一致、リンク、図） |
| `just lock` | `scripts/relock.sh`。`pyproject.toml` を変更したあとに `uv.lock` を更新し、続けて再同期します |
| `just check-repo-guards`、`just check-uv-lock` | repo-guards の履歴・コントリビューター・サプライチェーンの各ステップと、`uv.lock` のチェック。どちらも `scripts/ci/local_step.sh` を通じて、`origin/main` とのマージベースを基準に実行します |
| `just check-icons`、`just lint-docker`、`just check-plugin-catalog`、`just check-nix` | コミット済みアイコンのチェック、コンテナの入力ファイルに対する hadolint と shellcheck、カタログの検証、`nix flake check` |
| `just test-catalog`、`just test-whatsapp-bridge`、`just test-rust` | プラグインカタログのテスト、WhatsApp ブリッジの node テスト（`just js-install-whatsapp-bridge` のあと）、ブートストラップインストーラーの `cargo test --lib` |

Python を実行するレシピは `scripts/run-in-hermes-env` を経由するので、
一度も有効化していないシェルでも動きます。新しい開発者向けコマンドは、`scripts/` 配下のスクリプトと、
それを呼び出すレシピの組み合わせで作ります。レシピ自体にはロジックを持たせません。

手元の作業環境で `vitest run` を実行すると、マシンとユーザーごとに1つあるプールからワーカースロットを確保します。
スロットはハードウェアスレッド1つにつき1つで、1スロットでワーカーが1つ動きます。スロットは
`/run/user/<uid>/hermes-worker-slots`（または `~/.cache` 配下のホストごとのディレクトリ、macOS では `~/Library/Caches` 配下）で `flock` によってロックされます。
パッケージの `vitest.config.ts` ファイルは、`scripts/vitest-worker-slots.mjs` を通じて `scripts/worker_slots.py` を呼び出します。
プールを独占できる実行は、vitest の通常のサイズ（マシンのスレッド数より1つ少ないワーカー数）を使います。
ほかの実行がスロットを確保している間に始まった実行は、空いている分をプールの半分まで使います。
スロットがすべて埋まっているときは実行が待機し、スロットを確保している実行の名前を表示します。
実行は終了するまでスロットを保持するので、途中で空いたスロットを取り込んで大きくなることはありません。
CI（`CI` が設定されている場合）、ウォッチモード、`VITEST_MAX_WORKERS` か `--maxWorkers` でサイズを指定した場合は、プールを使いません。

### 手動の開発・テスト環境 {#manual-development-and-test-environment}

まず [PM の開発者向けワークフロー](/hermes/docs/reference/package-management/#developer-workflow)で Python 3.14 を準備してください。
以下のコマンドは、そのチェックアウトで、準備した Python を使って実行します。開発用の
`HERMES_HOME` は同じものを使い続けてください。PM は、別の環境を作る前に自分自身が起動できる必要があります。
Windows では、ソースから依存関係をビルドする前に、使っている
アーキテクチャ向けのネイティブ C++ ビルド環境を初期化しておきます。

テストやエディターのツール用に、独立したインタープリターを作ります。

```bash
python -m pm.build_env --source . --out .venv --group dev --group test
```

PM はコミット済みのロックファイルからビルドし、新しいインタープリターを返す前に依存関係の整合性を確認します。
`test` グループにはネイティブランチャーのテストに必要な
依存関係が含まれ、アプリケーションのランタイムには入りません。テストで
別の宣言済み機能が必要なら、その `--extra` を追加してください。

出力先は、空のディレクトリやシンボリックリンクであっても、あらかじめ存在していてはいけません。依存関係を変更したあとに
作り直すときは、その環境のプロセスを止めてから、使い捨ての環境だけを意図的に削除してください。
PM は既存の出力先を削除しません。
PM で作った環境を変更するために、pip や uv のコマンドを直接実行しないでください。

テスト環境をチェックアウトの外に置く場合は、`.venv` を新しい絶対
パスに置き換えます。そのうえで `HERMES_PYTHON` にその環境のインタープリターを指定します。

- POSIX: `export HERMES_PYTHON="/absolute/path/to/hermes-dev/bin/python"`
- PowerShell: `$env:HERMES_PYTHON = 'C:\absolute\path\to\hermes-dev\Scripts\python.exe'`

正規のテストランナーは、リポジトリの `.venv` を自動で見つけます。ランナーは
`PYTHONPATH` を消去するので、pytest はインタープリター自身の環境にインストールされている必要があります。
このテスト環境は、PM によるアプリケーションの選択やツールストアの代わりにはなりません。
同梱版アプリからこの環境を参照させたり、MSIX のペイロードにインストールしたりしないでください。

分離した開発用インスタンスを使うときは、ソースからのコマンドを起動する前に使い捨ての `HERMES_HOME` を
選んでください。設定には `hermes setup` を使い、
本番の認証情報をチェックアウトにコピーしないようにします。

### JavaScript のワークスペースと Web サイト {#javascript-workspaces-and-website}

リポジトリのルートで `pnpm install --frozen-lockfile`（`just js-install`）を実行すると、デスクトップ、
TUI、ダッシュボード、共有の JS ワークスペースが揃います。pnpm のバージョンは `pm/lock.json` で固定されています
（`source ./activate`、PowerShell では `. .\activate.ps1` を実行すると、そのバージョンがそのまま
用意されます）。ライフサイクルスクリプトを実行するインストールでは、`pnpm install` を直接実行した場合や
フィルターを付けて実行した場合も含めて、それ以外の pnpm を受け付けません。ルートの `preinstall` スクリプトが
`pm/lock.json` の pnpm を要求し（`npm install` の実行も拒否します）、さらに pnpm 10 と 11 では
ルートの `engines.pnpm` の範囲によっても拒否されるためです。pnpm 12 は、
`--ignore-scripts`、`--lockfile-only`（`pnpm-lock.yaml` を書き出します）、`pnpm fetch` のときにはルートの `preinstall` を実行しません。
そのため、こうした場面では別のバージョンの pnpm 12 でも拒否されません。CI では、変更されたすべてのロックファイルを
固定したバージョンの pnpm で `--frozen-lockfile` を付けてインストールします。Web サイトは別の npm プロジェクトです
（`just docs-install`、`just docs-build`）。

```bash
npm ci --prefix website
npm run build:fast --prefix website
```

リポジトリのルートと JS ワークスペースの各フォルダーでは、依存関係をインストールまたは解決するコマンドを npm がすべて拒否します（`--ignore-scripts`、
`--package-lock-only`、`--force` を付けても付けなくても `npm install` は拒否され、`npm ci`、`update`、`dedupe`、`uninstall`、
`link` も同様です）。これらのフォルダーにはそれぞれ `engine-strict=true` を指定した `.npmrc` があり、
`package.json` では、どの npm も満たせない `engines.npm` を宣言しているためです。`npm rebuild` と
`npm pkg set` は拒否されません。`--engine-strict=false` を明示的に指定すると、
この拒否を無効にできます。

`npx`、`npm exec`、`npm run` はこれまでどおり使えるため、MCP サーバーやツールは問題なく起動します。
ただし `engine-strict` は、チェックアウト内のどこでも適用されます。これらのフォルダーに加えて、
独自の `package.json` を持たないすべてのフォルダー（`agent/`、
`tools/`、Docker イメージの `/opt/hermes`）でも、ルートの `.npmrc` を通じて適用されます。そうした場所では、パッケージ自体か、
それが取り込むオプションでない依存関係のどれかが、現在の Node や npm では満たせない `engines` を宣言していると、
`npx` はそのパッケージのインストールを拒否します。チェックアウトの外であれば、警告が出るだけで済むところです。

それぞれの `package.json` の engines が受け付ける Node のバージョンを使ってください。
デスクトップのネイティブ依存関係には、プラットフォームのビルドツールチェーンが必要になることもあります。

ロゴとアイコンは `assets/nous-girl-*.svg` と
`assets/backgrounds/` から生成されます。`node scripts/generate-icons.mjs`（`just icons`）は、
Hermes ランタイムの Python（`HERMES_PYTHON`、未設定なら PATH 上の `python`）でこれらを描画します。Pillow と
resvg-py はコアの依存関係です。生成された PNG/ICO/ICNS はコミットしないでください。

### テストを実行する {#run-tests}

どのホストでも正規のテストランナーを使います。

```bash
just test-all
just test tests/agent/ -v
```

どちらのレシピも `scripts/run_tests.sh` を呼び出します。`just test` はパスを指定しないと実行を拒否し、
`just test-all` はテストスイート全体を実行します。

Windows では、このスクリプトを Bash から実行します。ローカルの `.venv` や `venv` に
pytest が入っていない場合、ランナーは上で指定した `HERMES_PYTHON` を使います。ランナーは
認証情報を消去し、`HERMES_HOME` を分離したうえで、`scripts/run_tests_parallel.py` を通じて
テストファイルを1つずつ別のサブプロセスで実行します。xdist は使いません。
`tests/conftest.py` が本番の `HERMES_HOME` を一時的なセッション用ホームへ差し替えるときは、
内部マーカー `HERMES_TEST_SANDBOX_HOME` を設定します。これにより、
再インポートされたテストフィクスチャが自分のサンドボックスを認識でき、本物のホームへの
I/O として誤検知しなくなります。このマーカーを自分で設定しないでください。使い捨ての
開発用ホームには `HERMES_HOME` を設定し、分離はテストランナーに任せます。

CI はテストスイートをいくつかのスライスに分けて実行します（`--slice I/N`）。どのスライスのジョブも、チェックアウトの内容だけから
同じ分け方を計算します。コミット済みの `scripts/run_tests_slice_weights.json` をもとに、時間のかかるファイルから順に割り振る方式です。このファイルには、
CI で 8 秒以上かかるテストファイルが、2 のべき乗に丸めた所要時間とともに載っています（載っていないファイルは 2 秒として扱います）。重みが古くなっても、
ファイルが抜け落ちたり二重に実行されたりすることはありません。スライスごとの負荷が偏るだけです。削除済みのファイルの項目があれば、
ランナーがその旨を知らせます。重みを作り直すときは、`main` で最近成功した実行を 3 回分選び、
そのすべてのスライスのジョブのログを保存して、まとめて渡してください。
3 回分の中央値を使うので、1 台だけ遅いランナーがあっても、また 2 回の試行の時間が進捗行で合算される不安定なファイルがあっても、
ファイルが別のバケットへ移ってしまうことはありません。

```bash
gh run view <run-id> --job <job-id> --log > run<run-id>-<job-id>.log   # each slice job of each run
python scripts/run_tests_parallel.py --write-slice-weights run*.log
```

または、`scripts/ci/refresh_slice_weights.py <run-id> ...` に任せれば、それらの実行で成功したテストジョブを
すべてダウンロードし、両方の作業をまとめて行えます。Windows のインストールと更新の一連の流れを確かめるジョブについては、
それぞれの実測の所要時間も表示します。Windows のログが重みになることはありません。分割の対象は Linux のレーンで、
Windows のランナーで 15 分かかる流れも、Linux では数秒でスキップされるからです。

JS を変更したときは、関係する JS ワークスペースのチェックを実行してください。ネイティブのインストール・更新の
E2E は使い捨ての CI ホストで実行し、開発者が実際に使っているアプリに対しては決して実行しません。
PM のコマンドとランタイムの所有範囲については、[パッケージ管理](/hermes/docs/reference/package-management/)を参照してください。

## コードスタイル {#code-style}

- **PEP 8** に従います。ただし実用上の例外があります（行の長さは厳密には強制しません）
- **コメント**: 自明でない意図、トレードオフ、API の癖を説明するときだけ書きます
- **エラー処理**: 具体的な例外を捕捉します。想定外のエラーには `exc_info=True` を付けて `logger.warning()`/`logger.error()` を使います
- **クロスプラットフォーム**: Unix を前提にしないでください（下記参照）
- **エージェントに安全なパス**: `~/.hermes` を決め打ちで書かないでください。コード上のパスには `hermes_constants` の `get_hermes_home()` を、ユーザー向けのメッセージには `display_hermes_home()` を使います。規則の全体は [AGENTS.md](https://github.com/NousResearch/hermes-agent/blob/main/AGENTS.md#profiles-multi-instance-support) を参照してください。

## クロスプラットフォーム対応 {#cross-platform-compatibility}

**[対応プラットフォーム](/hermes/docs/getting-started/platform-support/)**を参照してください。ネイティブの Windows では、シェルコマンドに（[Git for Windows](https://git-scm.com/download/win) に含まれる）Git Bash を使います。ダッシュボードは、Unix では POSIX の PTY を、Windows では `pywinpty`/ConPTY のブリッジを使います。使えるかどうかは、そのホストがネイティブ依存関係に対応しているかで決まります。Windows 中心の開発をしている場合は、push する前に Windows の落とし穴を検出する lint（`scripts/check-windows-footguns.py`）を実行してください。

コードをコントリビュートするときは、次の規則を守ってください。

- **ガードなしで `signal.SIGKILL` を参照しないでください。** Windows では定義されていません。`gateway.status.terminate_pid(pid, force=True)`（Windows では `taskkill /T /F`、POSIX では SIGKILL を行う一元化された関数）を通すか、`getattr(signal, "SIGKILL", signal.SIGTERM)` で代替してください。
- **プロセスの生存確認には `psutil.pid_exists()` を使ってください。** Windows で `os.kill(pid, 0)` を使わないでください。安全な確認方法ではありません。
- **ターミナルに POSIX の挙動を強制しないでください。** `os.setsid`、`os.killpg`、`os.getpgid`、`os.fork` はどれも Windows では例外を投げます。`if sys.platform != "win32":` か `if os.name != "nt":` で囲ってください。
- **テキストのエンコーディングは明示してください。** ユーザーが書いた UTF-8 を読むときは、先頭の BOM を受け付けるよう `utf-8-sig` を使います。書き込みには BOM を付けずに `utf-8` を使います。
- **`pathlib.Path` / `os.path.join` を使い、`/` で手作業の連結をしないでください。** OS から返ってくる文字列ではそれほど問題になりませんが、自分で組み立ててサブプロセスに渡す文字列では重要です。

主なパターン:

### 1. ファイルのエンコーディング {#1-file-encoding}

環境によっては、`.env` ファイルが UTF-8 以外のエンコーディングで保存されていることがあります。

```python
try:
    load_dotenv(env_path)
except UnicodeDecodeError:
    load_dotenv(env_path, encoding="latin-1")
```

### 2. プロセス管理 {#2-process-management}

`os.setsid()`、`os.killpg()`、シグナル処理はプラットフォームによって異なります。

```python
import platform
if platform.system() != "Windows":
    kwargs["preexec_fn"] = os.setsid
```

### 3. パスの区切り文字 {#3-path-separators}

`/` での文字列連結ではなく、`pathlib.Path` を使ってください。

## セキュリティ上の考慮事項 {#security-considerations}

Hermes はターミナルにアクセスできます。セキュリティは重要です。

### 既存の保護 {#existing-protections}

| 層                           | 実装                                                              |
| ------------------------------- | --------------------------------------------------------------------------- |
| **sudo パスワードの受け渡し**        | `shlex.quote()` でシェルインジェクションを防ぎます                             |
| **危険なコマンドの検出** | `approval/gate.py` の正規表現パターンと、ユーザーによる承認の流れ               |
| **cron のプロンプトインジェクション**       | 指示の上書きを狙うパターンをスキャナーがブロックします                                |
| **書き込み拒否リスト**             | 保護対象のパスを `os.path.realpath()` で解決し、シンボリックリンクによる回避を防ぎます |
| **スキルのガード**                | Hub からインストールしたスキル向けのセキュリティスキャナー                                   |
| **コード実行のサンドボックス**      | 子プロセスは API キーを取り除いた状態で動きます                                   |
| **コンテナの強化**         | Docker: すべての capability を削除し、権限昇格を禁止し、PID 数を制限します       |

### セキュリティに関わるコードのコントリビュート {#contributing-security-sensitive-code}

- ユーザーの入力をシェルコマンドに埋め込むときは、必ず `shlex.quote()` を使ってください
- アクセス制御のチェックの前に、`os.path.realpath()` でシンボリックリンクを解決してください
- シークレットをログに出さないでください
- ツールの実行まわりでは広めに例外を捕捉してください
- 変更がファイルパスやプロセスに関わる場合は、すべてのプラットフォームでテストしてください

## プルリクエストの流れ {#pull-request-process}

### ブランチの命名 {#branch-naming}

```
fix/description        # Bug fixes
feat/description       # New features
docs/description       # Documentation
test/description       # Tests
refactor/description   # Code restructuring
```

### 提出する前に {#before-submitting}

1. **テストを実行する**: CI と同じ条件にするため `scripts/run_tests.sh` を使います。`python -m pytest ...` を直接使うのは、ラッパーが使えないときか、ラッパーの外で意図的にデバッグするときだけにしてください。
2. **手動でテストする**: `hermes` を実行し、変更したコードの経路を実際に動かします
3. **クロスプラットフォームへの影響を確認する**: macOS、Linux、WSL2、ネイティブの Windows を考慮します。ファイル I/O、プロセス管理、ターミナル処理、サブプロセス、シグナルに触れた場合は、`scripts/check-windows-footguns.py` を実行してください。
4. **PR を絞る**: 1つの PR には論理的な変更を1つだけ含めます
5. **プロンプトやツールスキーマを変えたとき**: `tests/ci/test_prompt_surface.py` が失敗した場合、その変更はすべてのセッションが送るシステムプロンプトかツールスキーマを変えています。`scripts/run-in-hermes-env python scripts/ci/prompt_surface.py render` で作り直し、スナップショットをコミットしてください。この部分の変更にはメンテナーの承認が必要です（[プロンプトの組み立て](/hermes/docs/developer-guide/prompt-assembly/#reviewing-changes-to-the-prompt-surface)を参照）。
6. **設定キーやスラッシュコマンドを新しく足したとき**: `tests/ci/test_docs_drift.py` が失敗した場合、追加した `DEFAULT_CONFIG` のキーかスラッシュコマンドにドキュメントがありません。ドット区切りのキー名（`agent.max_turns`）を本文で触れるか、`apps/docs/content/en/` 配下（通常は `user-guide/configuration.mdx`）の YAML の例に入れてください。スラッシュコマンドは `reference/slash-commands.md` に追加します。どうしてもドキュメントに載せないキーは、`python scripts/ci/check_docs_drift.py --update` を実行すると `scripts/ci/docs_drift_baseline.json` に追加され、レビュアーの目に入る形で残ります。このチェックが入った時点でドキュメントがなかったキーは、すでに baseline に登録済みです。キーをドキュメントに書いたことで失敗することはありません。[すべての設定](/hermes/docs/reference/settings/)のページは自動生成されるもので、ドキュメントに書いたことにはなりません。既定値を変更したりキーを追加したりしたあとは、`scripts/gen_settings_reference.py` を実行し、その結果をコミットしてください。

### PR の説明 {#pr-description}

次の内容を含めてください。

- **何を**変更したか、**なぜ**変更したか
- **どうテストするか**
- **どのプラットフォーム**でテストしたか
- 関連する issue への参照

### コミットメッセージ {#commit-messages}

[Conventional Commits](https://www.conventionalcommits.org/) を使っています。

```
<type>(<scope>): <description>
```

| 種類       | 用途                       |
| ---------- | ----------------------------- |
| `fix`      | バグ修正                     |
| `feat`     | 新機能                  |
| `docs`     | ドキュメント                 |
| `test`     | テスト                         |
| `refactor` | コードの再構成            |
| `chore`    | ビルド、CI、依存関係の更新 |

スコープ: `cli`、`gateway`、`tools`、`skills`、`agent`、`install`、`whatsapp`、`security`

例:

```
fix(cli): prevent crash in save_config_value when model is a string
feat(gateway): add WhatsApp multi-user session isolation
fix(security): prevent shell injection in sudo password piping
```

### リポジトリ内のレビューチェックリスト: `.agents/checks/*.md` {#repo-local-review-checklists-agentschecksmd}

Hermes を使って作る（または Hermes にレビューさせる）プロジェクトでは、レビュー用のチェックリストをリポジトリ内の `.agents/checks/` に置いておけます。各ファイルは1つの観点に絞ったプレーンな Markdown のチェックリストで、該当する領域に触れる変更をレビューする前にエージェントが読み込みます。

```
.agents/
  checks/
    security.md        # e.g. "search the diff for shell interpolation; check subprocess calls quote args"
    migrations.md      # e.g. "every schema change ships a backfill and a rollback note"
    public-api.md      # e.g. "exported signatures changed? flag for semver review"
```

うまく機能させるための決まりごと:

- **1ファイルに1つの観点**とし、その観点の名前を付けます。小さなファイルは最後まで読まれますが、ひとまとめの `checklist.md` は流し読みされます。
- **チェック項目は検証できる行動として書きます**（「X を実行して Y を確認する」）。願望（「コードは安全であるべき」）にはしません。
- **冒頭に適用条件を書きます**。どのパスや変更の種類にそのチェックリストが当てはまるかを書いておけば、エージェント（や人間）が関係のないものを手軽に飛ばせます。
- チェックリストは、守る対象のコードの隣でバージョン管理します。コードベースと一緒に育ち、規則を変える PR は同じ diff でチェックリストも変えることになります。

`.agents/checks/` があるリポジトリで Hermes に PR のレビューを頼むときは、関係するチェックリストを先に読み、それに照らして報告するよう伝えてください（またはスキルで教えてください）。汎用のレビュー用プロンプトでは抜け落ちる、プロジェクト固有の基準をレビューエージェントに持たせられます。

## 問題の報告 {#reporting-issues}

- [GitHub Issues](https://github.com/NousResearch/hermes-agent/issues) を使ってください
- OS、Python のバージョン、Hermes のバージョン（`hermes --version`）、エラーのトレースバック全体を含めてください
- 再現手順を含めてください
- 重複を作らないよう、作成する前に既存の issue を確認してください
- セキュリティの脆弱性は、非公開で報告してください

## コミュニティ {#community}

- **Discord**: [discord.gg/NousResearch](https://discord.gg/NousResearch)
- **GitHub Discussions**: 設計の提案やアーキテクチャの議論向け
- **Skills Hub**: 専門的なスキルをアップロードして、コミュニティと共有できます

## ライセンス {#license}

コントリビュートした時点で、その内容が [MIT License](https://github.com/NousResearch/hermes-agent/blob/main/LICENSE) のもとでライセンスされることに同意したものとみなされます。
