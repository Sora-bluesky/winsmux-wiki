---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "コンピュータ操作"
description: ""
upstream_path: user-guide/features/computer-use.md
upstream_blob: 56d5293a194e8ded5d91ebbe4a9940965453b934
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/computer-use
---

# コンピュータ操作 {#computer-use}

Hermes Agent は、**macOS・Windows・Linux** でクリック、入力、スクロール、ドラッグができます。
ノートブックのプログラムは既定で前面で動くため、ポインターを動かしたり、
焦点を変えたりすることがあります。個別の操作は、まず背後で届けようとします。アプリが
対応していれば、あなたは自分の作業を続けられます。

よくあるコンピュータ操作の連携と違い、この仕組みは **ツールを呼べるモデルなら
どれでも** 動きます。Claude、GPT、Gemini でも、ローカルの OpenAI 互換の
エンドポイントで動かすオープンなモデルでも構いません。Anthropic 独自のスキーマを
気にする必要はありません。

## 仕組み {#how-it-works}

内蔵の `computer_use` ツール群が、Hermes として推奨する連携方法です。オープンソースの
背後型コンピュータ操作ドライバーである
[`cua-driver`](https://github.com/trycua/cua) と、stdio 上の MCP で
やり取りします。プラットフォームごとに、それぞれ適したアクセシビリティと
入力の仕組みを内部で使います。

| プラットフォーム | アクセシビリティツリー | 入力の送り方 |
|---|---|---|
| macOS | AX（非公開の SkyLight SPI） | `SLPSPostEventRecordTo` — pid 単位で、カーソルは飛びません |
| Windows | UIAutomation | `SendInput` + `PostMessage` — 焦点を奪いません |
| Linux | AT-SPI（X11 + Wayland） | XTest（X11）/ virtual-keyboard（Wayland） |

結果はどのプラットフォームでも同じです。エージェントは、目に見えている窓の
アクセシビリティツリーを読み、合成したイベントを送れます。しかも窓を手前に
出したり、仮想デスクトップを切り替えたり、本物の OS のカーソルを動かしたり
することはありません。

その土台にある取り決め、つまり背後で動くことが *なぜ* 大事なのか、手前に出さない
という不変条件、クリックを送る内部の仕組みについては
**[cua.ai/docs/explanation/the-no-foreground-contract](https://cua.ai/docs/explanation/the-no-foreground-contract)** を参照してください。

## 一連の操作をまとめて進める {#working-through-a-sequence}

Hermes は、取り込んだ 1 つのウィンドウに対する通常の入力を、`action: "run_steps"` で
16 個までまとめられます。各ステップには `action` と、その操作のいつもの引数を書きます。
デバイス、ウィンドウ、届け方は、呼び出し全体で共通です。Hermes は最初の入力の**前に**、
すべてのステップを確かめ、いつもの許可を求めます。
途中で断られたり入力に失敗したりすると、そこで一連の操作が止まります。それまでの入力は
元に戻りません。続ける前に画面を確かめてください。最後のステップが失敗したというだけで、
全体を最初からやり直してはいけません。

### スクリーンショットのあとにページが変わったとき {#when-the-page-changed-after-the-screenshot}

最初の入力の前に別のページになっていると分かった場合、Hermes は何も送らず、
画面を取り込み直すよう求めます。ローカルの Linux X11 で、`busctl` があり、アクセシビリティバスが
動いていれば、Hermes は単発の入力でも一連の操作でも、タイトルが同じ Chrome や Chromium のページを
見分けられます。取り込みの最中にブラウザでキーが押されたりクリックされたりすると、
1 回だけ取り直します。入力が続いていると、入力のない状態で取り込めるまで操作が止められることがあります。
キーもクリックも使わずに別のページへ切り替えて戻った場合は、気づけないことがあります。

ページを特定できない場合、ウィンドウのタイトルを確かめるのは `run_steps` とプログラムだけです。
この代わりの確認では、タイトルが同じままの変化を見逃します。また、ウィンドウの一覧を読み取れる必要があります。
ページを特定できないときは、実行中に画面を読み直すプログラム（live）を `shot()` から始めてください。
確認は取り込みごとに 1 回で、ステップのたびには行いません。ページ内の編集、
フレームの読み込み、確認したあとの変化は検出できません。ページが変わったかもしれないときは、
操作する前に取り込み直してください。

### デスクトップのノートブック {#desktop-notebook}

専用のローカルセッションを使うには、`hermes chat -t computer_use` を起動します。新しい
対話セッションで、対象のデバイスが 1 つに定まる場合、Hermes は最初のメッセージに最初の
ウィンドウの画像を添えることがあります。冒頭のスクリーンショットが要らなければ、
通常のチャットを使ってください。ほかのツールも使うセッション、再開したチャット、1 回限りの問い合わせでは、
明示的なツールの呼び出しがあるまで待ちます。対応しているドライバーなら、専用のセッションのモデルは、
先にツールを探さなくてもノートブックを直接受け取ります。
このモードでは、モデルはひとまとまりの入力を 1 つの JavaScript プログラムとして送ります。
プログラムの入力は既定で前面に届くので、焦点やポインターが
動くことがあります。ウィンドウを結び付けるときは、それを前面に出す許可を求めます。通常のチャットでは、
個別の操作（背後を優先）とノートブックの両方を使えます。背後でと明示した
要求は背後のままです。Hermes が黙って前面に切り替えることはありません。
特別な起動フラグは要りません。通常のチャットでは、Hermes が必要になったときに
computer-use のツールを読み込み、同じノートブックをほかのツールと並べて使えます。
ノートブックに対応したローカルセッションでは、個別の入力も含め、入力のたびにドライバーが
ウィンドウの変化を待つ処理を省きます。セルを実行するたびに新しい観測結果を確かめ、
読み込み中の画面が出ることも見込んでおいてください。接続したデバイスと、macOS の共有の
デーモンは、それぞれのタイミングのままです。`CUA_DRIVER_WINDOW_CHANGE_TIMEOUT_MS` を
明示的に設定していれば、そちらが優先されます。

対応している環境では、`computer_use` で短い JavaScript のプログラムを実行できます。
ノートブックは `shot()` から始まり、既定ではプログラムを実行するたびに、更新されたスクリーンショット、
ウィンドウの一覧、いまの対象を返します。ひとまとまりの操作は 1 回の観測に基づき、同じ確認を通ります。
実行中のプログラムは、まとまりとまとまりの間に、同じウィンドウの更新された部品を読み取れます。

```js
live(function* () {
  const more = find(/^Show details$/)
  if (more.length !== 1) return
  press(more[0].index)
  yield refresh()
  emit(find(/^Status/).map(row => row.label))
})
```

`yield refresh()` は、そのたびに、それより前の入力を実行してから、モデルとの往復なしに `ax`、`tree`、
`find` を更新します。使えるのは、合計で更新 4 回、入力 16 個までです。
後のまとまりが止まっても、それまでの操作は実行済みです。決してやり直さないでください。

同じウィンドウに遅れて現れる部品には、待ち時間を当て推量で決めずに
`yield refresh("Next")` を使います。Hermes は導入済みのドライバーにその文字列が現れるのを
待つよう頼みます（確認にかける時間は 1.5 秒まで）。対応しているドライバーなら、確認と確認の間でも、
ウィンドウの変化をきっかけに待機から復帰できます。その場合も Hermes は、新しく取り直した欠けのない部品の一覧に、
完全に一致するラベルが 1 つだけあることを求めます。これで 4 回の読み取りのうち 1 回を
使います。ラベルがない、または重複している、走査が不完全、ドライバーが対応していない、
ウィンドウが変わった、といった場合はプログラムが止まります。前のクリックを繰り返さず、
実行の記録を確かめてください。ラベルがあっても、その部品が有効だとは限りません。

`var editor = bindApp()` で、ウィンドウへの参照を取っておけます。後のセルで
`editor.press("Save")` を単独で実行すると、同じウィンドウの中から、完全に一致するただ 1 つのラベルを
探します。`parent_index` と `depth` が渡されている場合は、部品のまとまりを理解するのに使ってください。
何も変わっていないように見えても、数字の番号を次の読み取りに持ち越さないでください。

Linux の X11 と、対応しているローカルの Windows 環境では、元のウィンドウが直接所有する
ダイアログが、次の観測の対象になることがあります。Windows では、元のウィンドウが
無効になっていて、そのモーダルダイアログが同じアプリケーションのスレッドで有効になっている必要があります。
ダイアログが閉じて、確認済みの親に焦点が戻ると、ノートブックは確定した変数を捨てずに、
その親をもう一度観測します。待っている入力が新しいウィンドウに
振り向けられることはありません。操作する前に、新しい観測結果を確かめてください。

たとえばモデルは、ある呼び出しで補助の関数を定義し、別の呼び出しで使い回せます。

```js
function buttons() { return find(/button/i).map(e => [e.index, e.label]) }
emit(buttons())
```

```js
emit(buttons().filter(([index, label]) => label.includes("Save")))
```

- `windows` はネイティブのウィンドウの一覧です。`target` は取り込んだウィンドウを示します。
  一覧にあるウィンドウを選び、操作する前に見ておくには、`bind(pid, window_id)` を
  単独で使います。前面での結び付けでは、ウィンドウを前面に出す許可も求めます。
- `elements`（`ax` でも同じ）と `tree` は、直前に取り込んだ内容を表します。部品が
  見当たらなくても、アクセシビリティツリーが不完全なだけかもしれません。必要なら
  スクリーンショットの上で `click(x,y)` を使ってください。番号が有効なのはその取り込みの
  間だけなので、`press(index)` は最初の入力でなければなりません。
- `key`、`type`、`double`、`drag`、`scroll`、`wait(ms)`、`step` は操作を待ち行列に
  加えます。`verify(/saved/i)` は、**次の**取り込みで一致するものを探します。
  結果としてアプリがどうなったかを確かめてください。文字列が一致しただけでは、操作が届いた証明になりません。
- 関数と `var` の宣言は、このノートブックの中に残ります。小さな JSON の
  メモは、成功した呼び出しをまたいで `state` に取っておけます。スクリプトが失敗すると、待っている
  入力は捨てられ、JavaScript の環境が初期化されることもあります。人が操作を引き継いだときや
  バックエンドが再起動したときは、古いノートブックは無効になります。秘密の情報は決して保存しないでください。
- JavaScript には、ファイル、ネットワーク、プロセス、ドライバーに触れるためのホスト側の
  結び付きがありません。待ち行列の入力にも、1 つずつ Hermes の許可が適用されます。従来の単発の
  操作は、JavaScript のランタイムがなくても動きます。

## どのマシンを操作するか {#which-machine-it-drives}

`computer_use` が操作するのは、エージェントの画面があるマシンです。Hermes Desktop を動かしている
マシンではありません。ゲートウェイの設定が `terminal.backend:
local` なら、それはゲートウェイのホストです。サンドボックスのターミナル（`docker`、`ssh`、
または `singularity` のように `supports_streams` を宣言したプラグインのバックエンド）を使う場合、ドライバーは**サンドボックスの中で**、サンドボックス自身の
ディスプレイの上で動きます。そのため、触れられるのはターミナルから触れられるものだけです。
サンドボックスのイメージには `cua-driver` が入っている必要があります（`nousresearch/hermes-sandbox:desktop` には入っています）。Modal、
Daytona、Vercel のサンドボックスはまだディスプレイを持てないので、これらのバックエンドでは、
`bot_desktop.placement: gateway` でホストの操作を明示的に選ばない限り、`computer_use` は
実行を断ります。詳しくは [エージェントの画面 → 画面が動く場所](/hermes/docs/user-guide/features/bot-screen/#where-the-screen-runs) を見てください。

## 有効にする {#enabling}

**ドライバーは Hermes に同梱されています。** `cua-driver` の版は `pm/lock.json`
で固定されていて、PM の既定パッケージです。インストーラー、名前なしの `hermes pm install`、
`hermes update` が、macOS、Windows、glibc の Linux のどの環境にもこれを入れます
（cua-driver は musl 版と Android 版を出していません）。デスクトップアプリの同梱物にも
含まれています。入れたくない場合は、POSIX では `--skip-computer-use`、Windows では
`-SkipComputerUse` を渡します（または `hermes pm install --without cua-driver` を実行します）。
Hermes はこの選択を覚えていて、`hermes pm install cua-driver` で取り消せます。

ダウンロードに失敗した場合や、前に入れないことを選んだ場合は、次のどれかでインストールできます。

- **`hermes tools`** → `🖱️  Computer Use` を選びます。まだ入っていなければ
  ドライバーを自動でインストールします。
- **ダッシュボードやデスクトップアプリ** → コンピュータ操作のツール群を切り替えます。
  ドライバーが無ければ、その操作が背後でインストールを自動的に始めます
  （進み具合はツール群のパネルで見られます）。

**手で入れる・修復する場合:**

```
hermes computer-use install
```

これは、版を固定した `cua-driver` パッケージの用意を PM に頼みます（中身は
`pm/lock.json` と照合されます）。上流のインストーラーは実行しません。入ったかどうかは
`hermes computer-use status` で確かめられます。

すでに cua-driver がありますか。0.20 のランタイムの取り決めに対応していれば、Hermes は
それをそのまま使います。セットアップ時、ツール群を有効にしたとき、`hermes update` のとき、
そしてセッションで最初に `computer_use` を呼んだときに、Hermes は手元のバージョンと
マニフェストを確認します。標準の入れ方をした古い、あるいは不完全なものは、
PM を通して修復します（実行中は 1 セッションにつき最大 1 回）。
`HERMES_CUA_DRIVER_CMD` で指定したバイナリは
あなたの管理下にあるものなので、Hermes は非互換を報告するだけで、手を加えません。

Cua Driver を先に入れた場合、`cua-driver skills install` を実行すると Cua のスキル一式が
`~/.cua-driver/skills/cua-driver` の下に入ります。Hermes の自動検出は cua-driver 側で
これから対応する予定なので、いまのところはそのディレクトリを Hermes に指すか、スキルの
置き場所にシンボリックリンクを張ってください。生の Cua の MCP ツールを独自の MCP サーバーとして
登録することもできますが、これは低水準の入り口が必要な人向けの代替手段です。内蔵の
ツール群のほうが、Hermes の動作・設定・承認・診断をひととおり備えています。

どの方法で入れた場合でも、インストール後にプラットフォームごとの前提条件を
許可してください。

| プラットフォーム | 前提条件 |
|---|---|
| **macOS** | システム設定 → プライバシーとセキュリティ → **アクセシビリティ** と **画面収録とシステムオーディオ録音**（macOS 14 以前の名前は **画面収録**）。`hermes computer-use doctor` が示す名前に対して許可します（どの権限モードでも CuaDriver、つまり `com.trycua.driver` です。ドライバのデーモンは必ず `CuaDriver.app` を通して起動します）。 |
| **Windows** | インストール時には不要です。RDP やコンソールではなく SSH 越しに操作する場合は、自動起動の型が必要です。Session 0 と Session 1 以降をつなぐ中継については [cua.ai/docs/how-to-guides/driver/windows-ssh](https://cua.ai/docs/how-to-guides/driver/windows-ssh) を参照してください。 |
| **Linux** | 届くディスプレイサーバー。X11 なら `DISPLAY` を設定し、Wayland なら `XDG_SESSION_TYPE=wayland` にします。Wayland のセッションでは画面の取り込みに XWayland の橋渡しが要ります。AT-SPI も有効にしておく必要があります（GNOME / KDE / Xfce では既定で有効です）。 |

`computer_use` が有効な通常のチャットで、デスクトップを使うよう Hermes に頼みます。
プロファイルで除外されている場合は、`~/.hermes/config.yaml` の有効なツール群に
`computer_use` を加えてください。`hermes chat -t computer_use` を使うのは、
ほかのツール群を含まないデスクトップ専用のセッションがほしいときだけです。

## 権限のモードと、ログイン済みのブラウザプロファイル {#permission-modes-and-logged-in-browser-profiles}

Hermes は、これまでの承認の使い勝手を cua-driver の変更できないランタイムの
モードに対応づけます。権限のモードと機能マニフェストの承認は、起動時の設定です。
ランタイムが動き出したあとは変えられません。

| Hermes のセッション | cua-driver のモード | 人の介入 |
|---|---|---|
| 手動または smart の承認（既定） | `standard` | 通常の Hermes の承認。Cua は自身の保護された境界で止まります |
| `computer_use.permission_mode: bounded` と、確認済みのマニフェスト | 専用の `bounded` デーモン | 起動時に一度だけ、機能マニフェストを読んで承認します |
| `--yolo`、`/yolo`、または `approvals.mode: off` | 専用の `unrestricted` デーモン | Hermes 側で危険を承知したことを一度明示するだけ。実行中に Cua が確認を求めることはありません |

権限のモードによって、ドライバーが動くマシンが変わることはありません。専用の
デーモンはゲートウェイのホストで動くプロセスなので、使われるのは画面がそのホストに
あるときだけです。画面をターミナルのサンドボックスの中に置いている場合
（[どのマシンを操作するか](#which-machine-it-drives) を参照）、サンドボックス内のドライバーは、
`--yolo`、`/yolo`、`approvals.mode: off` が有効な間も `standard` モードで
動き続けます（Hermes 自身の承認の確認は、この場合も省かれます）。
そこで機能マニフェストが適用されることになる場合（`bounded` モードや、承認を省いている
セッションでバージョン 3 のマニフェストを使う場合）は、ドライバーをホストへ移すのではなく、
セッションの開始時に失敗します。マニフェストはホスト側のファイルで、サンドボックスからは
読めないためです。ドライバーをゲートウェイのホストで動かすには、
`bot_desktop.placement: gateway` を設定してください。

ブラウザでの作業は、ログイン済みのプロファイルで開いているページも含めて、
`computer_use` ではなく `browser` のツール群（`browser_exec`）が受け持ちます。
かつてあった `computer_use.grant_existing_profile` の許可設定は、
専用のブラウザ経路もろとも無くなりました。config.yaml に残っていても無視されます。

### 繰り返しの自動処理には bounded モード {#bounded-mode-for-repeatable-automation}

決まった時刻のブラウザ操作（cron の仕事や、認証の要るアプリに対する定期的な調査）には、
一度確認するだけの機能マニフェストを使う `bounded` モードが向いています。

```yaml
# config.yaml
computer_use:
  permission_mode: bounded
  capability_manifest: ~/.hermes/cua-manifest.yaml
```

マニフェストには、そのセッションが使ってよいアプリ、ブラウザプロファイルの種類、
許可するオリジン、型の決まったツールを書きます（書式は
[cua-driver の権限モードの一覧](https://cua.ai/docs/reference/cua-driver/permission-modes)
を参照してください）。Hermes は
`--capability-manifest ... --approve-capability-manifest` を付けて専用のランタイムを
起動します。マニフェストの外にあるものは、cua-driver の内側で遮断されます。
マニフェストが無かったり読めなかったりする場合は、黙って権限を下げるのではなく、
セッションの開始時にはっきり失敗します。そのセッションかぎりの YOLO は、bounded より
優先されます。

macOS では、専用セッションのデーモンは、インストールされた `CuaDriver.app` の
バンドルを通して起動します（こうすると権限の許可が、Hermes をビルドし直すたびに
消えるのではなく、ドライバー自身の名義に結び付きます）。しかも Hermes は起動する前に、
そのバンドルのコード署名を確かめます。識別子が `com.trycua.driver` そのものであること、
そして公式の署名チームであることの二つです。cua-driver をソースからビルドした場合
（署名がありません）は、明示的に許可してください。

```yaml
# config.yaml
computer_use:
  allow_unsigned_driver: true   # local driver development only
```

既定（標準）のモードでは、ドライバー自身のコマンド（`mcp`、`permissions
status`、`permissions grant`）は、共有のデーモンが動いていなければ起動します。
その起動元として、ドライバーには `/Applications/CuaDriver.app` が直接書き込まれています。Hermes は
固定した版のバンドルを `~/.hermes/tools/` の下に入れるので、`computer_use` の
セッション、`hermes computer-use doctor`、許可の状態の確認、
`hermes computer-use permissions grant` の前に、固定した版の
`CuaDriver.app` から自分でそのデーモンを起動します（署名の確認は同じで、かかる時間は最大 15 秒です）。
`/Applications` に複製を置く必要はなく、そこに別の版があっても
使いません。

MCP の各つなぎ口は、自分のランタイムの中に専用の生存管理セッションを持ちます。
外から見えるセッション名は、カーソルの見分けとセッション単位の状態に付ける
ただの札です。ランタイムを選んだり、共有したり、生かし続けたりはしません。
`/yolo` を切る、Hermes のセッションを初期化または終了する、中断時の後片付け、
プロセスの終了。いずれでもそのつなぎ口のセッションは閉じます。Hermes は、bounded や
unrestricted のために自分で起動した専用ランタイムも止めます。
ある Hermes の会話が、別のランタイムのモードや許可を変えることはできません。
bounded と unrestricted のモードは、専用の組み込みデーモンを使います。macOS では
このデーモンも `CuaDriver.app` を通して起動します（上を参照）。

`smart` の承認は `standard` のままです。LLM による分類が、確認済みの
マニフェストの代わりになることはありません。

:::warning
YOLO や unrestricted のモードは、プロンプトインジェクションや意図しない入力を防いでは
くれません。使い捨ての VM の中か、まるごと乗っ取られても受け入れられるアカウントと
データでだけ使ってください。
:::

## `hermes computer-use doctor` — まずここを見る {#hermes-computer-use-doctor--your-first-triage-stop}

`hermes computer-use doctor` は cua-driver の構造化された
`health_report` という MCP ツールを実行し、検査項目ごとの一覧を表示します。
動かない理由を *突き止める* には、これが一番の近道です。

```
$ hermes computer-use doctor
⚠️  cua-driver VERSION on darwin: degraded
  ✅ binary_version: cua-driver VERSION
  ✅ platform_supported: macOS 26.4.1 (arm64)
  ✅ session_active: MCP session is active.
  ❌ bundle_identity: Process has no CFBundleIdentifier.
      → Run the binary inside CuaDriver.app so TCC grants attribute correctly.
  ✅ tcc_accessibility: Accessibility is granted.
  ✅ tcc_screen_recording: Screen Recording is granted.
  ✅ ax_capability: AX is trusted and reachable.
  ✅ screen_capture_capability: ScreenCaptureKit reachable; 1 display(s) shareable.
```

- 全体が `ok` なら **終了コードは 0** です。すべてつながっています。
- `degraded` か `failed` なら **終了コードは 1** です。少なくとも一つの検査が落ちており、それぞれの失敗に付く助言が直し方を教えてくれます。
- cua-driver のバイナリ自体に届かないときは **終了コードが 2** になります。

便利なオプションは次のとおりです。

- `--include CHECK` — 挙げた検査だけを実行します（複数指定するときは繰り返します）
- `--skip CHECK` — 検査を飛ばします（`--include` より優先されます）
- `--json` — 構造化されたそのままの中身を出します。`tools/call health_report` の
  MCP の応答と同じ形です

検査の一覧はプラットフォームに応じて変わります。`bundle_identity` と `tcc_*` は
Windows と Linux では概念が当てはまらないので `skip` になります。
`ax_capability` は macOS では AX、Windows では UIA、Linux では AT-SPI を調べ、
届かないときはそれぞれに合った助言を返します。

Linux では、常駐プロセスが管理された自動起動ではなく手書きの systemd ユーザー
ユニットか XDG の自動起動エントリになります。doctor はそれらのユニットも読みます。
`cua-driver` の `ExecStart` が、すでに整理されて残っていない
`packages/releases/<version>/` ディレクトリを指している場合は、失敗した
`daemon unit (...)` の検査として報告します（`~/.cua-driver/packages/current/cua-driver`
を指すように直してください）。`cua-driver serve` を実行するユニットには
`daemon (...)` の検査が付き、そのソケットへ接続しにいきます。何も待ち受けて
いなければ `fail` で（起動の繰り返しで落ちている、停止している、一度も起動して
いない、のいずれか）、常駐プロセスが応答すれば `pass` です。ドライバーを入れ直しても
常駐プロセスは起動しません。起動するのは `systemctl --user status <unit>` です。
`hermes computer-use status` も同じく常駐プロセスが落ちている旨の行を出し、
終了コード 1 で終わります。

## エージェントのカーソルとセッション {#the-agent-cursor-and-sessions}

エージェントが動くと、**色の付いた重ね表示のカーソル** が画面を滑って、
クリックや入力やスクロールの届く先に移動するのが見えます。本物の OS の
カーソルは動きません。重ね表示は、エージェントがどこを操作しているかを示すだけです。
Hermes の実行ごとに、外から見える cua-driver の **セッション名**（`hermes-3a7b9c14d2e8`
のようなもの）が宣言されます。この名前はカーソルの見分けと関連する状態に付く札なので、
同時に走る実行やサブエージェントには別々のカーソルが割り当てられます。ランタイムの中の
生存管理セッションを持つのは MCP のつなぎ口であって、外から見える名前ではありません。

重ね表示のカーソルは見た目だけのもので、これが無くても取り込み・クリック・入力は
すべて動きます。Hermes は、不具合が起きると分かっている環境では自動的に切ります。
macOS（何もしていなくても CPU を食い続けます）、画面の無い Linux / WSL2 / コンテナ、
そして **Linux の X11 デスクトップ**（重ね表示は常に最前面に出る全画面の窓なので、
セッションがきれいに終わらなかったあと、どの作業領域の上にも居座ってデスクトップの
入力をふさいでしまうことがあります）です。Linux の Wayland と Windows では重ね表示を
残します。どのプラットフォームでもカーソルを必ず出したいときは `config.yaml` に
`computer_use.no_overlay: false` を設定してください（必ず消したいときは `true` です）。

カーソルの見た目は `cua-driver` の CLI のオプションか、実行中の
`set_agent_cursor_style` という MCP ツールで調整できます。選べるもの一式
（内蔵の `arrow` と `teardrop` の形、`--cursor-icon` で渡す独自の SVG / PNG / ICO、
実行中に変えるグラデーションの色、光のにじみ）は
[cua.ai/docs/how-to-guides/driver/personalize-cursor](https://cua.ai/docs/how-to-guides/driver/personalize-cursor)
を参照してください。

## もっと深く — cua-driver のスキル一式 {#going-deeper--the-cua-driver-skill-pack}

Hermes 側のラッパースキル（`skills/autonomous-ai-agents/computer-use/SKILL.md`）は、
Hermes 側の `computer_use` の進め方と操作の語彙に的を絞っています。プラットフォームごとの
細部、録画の扱い、ブラウザのページ操作など、Cua の深い挙動については、cua-driver の
チーム自身が配って手入れしているスキル一式を入れてください。

```
cua-driver skills install
```

このコマンドは、一式を `~/.hermes/skills/cua-driver` にリンクします（Hermes は
`cua-driver skills status` が報告するエージェントの 1 つです）。ラッパーは引き続き
進め方の層を受け持ちます。一式にはドライバー自身の MCP の語彙
（`get_window_state`、`element_token`、`snapshot_id`）が書かれていますが、`computer_use`
ラッパーがそれに合わせて翻訳してくれるので、そのまま `computer_use(action=...)` を呼び続けてください。
一式には次のものが入っています。

| ファイル | 内容 |
|---|---|
| `SKILL.md` | プラットフォーム共通の中核（スナップショットの不変条件、手前に出さない取り決め、クリックの送り方、AX ツリーの仕組み） |
| `MACOS.md` | macOS 固有の話。手前に出さない取り決め、AXMenuBar の操作、SkyLight でのクリック送出、Apple Events の JS 橋渡し |
| `WINDOWS.md` | Windows 固有の話。UIA ツリー、UWP と `ApplicationFrameHost` による内包、Session 0 の分離、自動起動の型 |
| `LINUX.md` | Linux 固有の話。AT-SPI ツリー、X11 と Wayland、端末エミュレーターの検出 |
| `RECORDING.md` | 軌跡と動画の記録の扱い |
| `WEB_APPS.md` | ブラウザのページを操作するこつ |
| `TESTS.md` | 軌跡を再生して確かめる進め方 |

これらは **プラットフォームを掘り下げたもので、Hermes のスキルの写しではありません**。
エージェントが「Windows でクリックが違う要素に当たった」と報告してきたときは、
`WINDOWS.md` を読んで、その理由と別の手立てを説明する UIA と UWP の背景を
つかみます。

`cua-driver skills status` は、何が入っていて、どのエージェント基盤に
つながれているかを表示します。いまのところ自動検出の対象は Claude
Code、Codex、OpenCode、OpenClaw、Antigravity です。**Hermes の
自動検出は `trycua/cua` で今後対応する予定です**。それまでは
`cua-driver skills install` を一度実行して、できあがった
`~/.cua-driver/skills/cua-driver` のディレクトリを基盤に指してください
（いつものスキルの置き場所にシンボリックリンクを張っても構いません）。

## 手短な例 {#quick-example}

利用者の依頼: *「Stripe から来た最新のメールを探して、何をしてほしいのか要約して」*

エージェントの段取りは次のようになります（macOS / Windows / Linux のどれでも形は同じで、
モデルがそのプラットフォームらしい近道の操作とアプリ名に読み替えます）。

1. `computer_use(action="capture", mode="som", app="Mail")` — メールアプリの
   スクリーンショットを取ります。サイドバーの項目、ツールバーのボタン、
   メッセージの行に、それぞれ番号が振られます。
2. `computer_use(action="click", element=14)` — 検索欄をクリックします。
3. `computer_use(action="type", text="from:stripe")`
4. `computer_use(action="key", keys="return", capture_after=True)` —
   送信して、新しいスクリーンショットを取ります。
5. 一番上の結果をクリックし、本文を読み、要約します。

この間ずっと、あなたのカーソルは置いた場所にとどまり、メールアプリが
手前に出ることもありません。

## スクリーンショットそのものを受け取る {#receiving-the-actual-screenshot}

コンピュータ操作の途中で撮ったスクリーンショットは、ふだんは内部だけのものです。
モデルが画面を見るために存在し、エージェントは文章で答えます。ただし画像を撮るたびに、
共有できる大きさに抑えた写しが Hermes の画像キャッシュにも保存され、その場所が報告されます。
そのため、添付を扱えるところ（Telegram、Discord、デスクトップ、その他のゲートウェイの
プラットフォーム）では、こう頼むだけで済みます。

> *「画面のスクリーンショットを送って」*

すると、エージェントは説明ではなく本物の画像を、その場の添付として届けます。
CLI には添付の経路が無いので、代わりに保存されたファイルの場所を教えてくれます。

保存されるのは直近 20 枚だけで、新しく取り込むと、24 時間より古いものは削除されます。
スクリーンショットが勝手に送られることはありません。
頼んだときだけです。

### 画面全体とデスクトップの面 {#whole-screen-vs-desktop-surface}

「画面のスクリーンショットを撮って」と言うと、**いま映っているものすべて** が
撮られます。PrtScn を押したときのように、見えている窓をすべて合成した一枚です。
この画像にはクリックできる要素が無いので、そこに写っているものを *操作* するには、
エージェントがそのアプリを撮り直します。

代わりに **デスクトップ** を頼むと、OS のシェルの面そのもの、つまり壁紙・
デスクトップのアイコン・タスクバーが、クリックできる要素ごと対象になります。
だから「デスクトップのごみ箱を開いて」といった頼み方も通ります。

## プロバイダーごとの対応 {#provider-compatibility}

| プロバイダー | 画像対応 | 動くか | 補足 |
|---|---|---|---|
| Anthropic（Claude Sonnet / Opus 3 以降） | ✅ | ✅ | 総合的に最良。SOM と生の座標の両方が使えます。 |
| OpenRouter（画像を扱えるモデル） | ✅ | ✅ | 複数パートのツールメッセージに対応しています。 |
| OpenAI（GPT-4 以降、GPT-5） | ✅ | ✅ | 上と同じです。 |
| Google（Gemini 2 以降） | ✅ | ✅ | ツール呼び出しと画像の両方に対応しています。 |
| ローカルの vLLM / LM Studio / Ollama（画像を扱えるモデル） | ✅ | ✅ | モデルが複数パートのツール内容に対応していれば動きます。 |
| テキストだけのモデル | ❌ | ✅（機能は落ちます） | `mode="ax"` を使い、アクセシビリティツリーだけで操作します。 |

スクリーンショットは、OpenAI 形式の `image_url` のパートとしてツールの結果に
そのまま添えて送られます。Anthropic の場合、アダプターがこれを本来の `tool_result` の
画像ブロックに変換します。画像の MIME の種類は cua-driver が明示する
`mimeType` の項目（`image/png` か `image/jpeg`）から取るので、クライアント側で
先頭バイトを見て推測することはありません。

## 安全性 {#safety}

Hermes は何重にも歯止めをかけています。

- 取り返しのつかない操作（click、type、drag、scroll、key、focus_app）には
  危険なシェルコマンドと同じ関門で承認が要ります。CLI の確認画面か、
  メッセージ用のプラットフォームの承認ボタンで行います。1 回だけ・セッション中・常に
  の許可は
  `cua:<action>:<background|foreground>` をキーにして、
  セッションと `command_allowlist` で共有する保存先に置かれます（背景での許可は、
  画面に見える前面での操作には及びません）。誰も答えられない場面 — cron
  （`approvals.cron_mode`）、1 回だけの問い合わせ、人のいないプラットフォーム、あらゆる
  画面なしの実行 — では、自動で承認せずに操作を断ります。
  `--yolo` / `/yolo` なら従来どおり確認を飛ばせます。
- クリックとドラッグでは、右ボタンや中ボタンを使う場合と、押したままにするキーがある場合に、
  承認の確認画面にそれが示されます。たとえば `drag 3 → 5 with the right button holding 'ctrl'` のように
  表示されます。接続中のドライバーがその操作に対応していなければ、ただの左ボタンの操作として
  送ることはせず、実行を断ります。
- ツールの層で完全に止めるキーの組み合わせ: ごみ箱を空にする、強制削除、
  画面ロック、ログアウト、強制ログアウト。
- 完全に止める入力の型: `curl | bash`、`sudo rm -rf /`、フォーク
  ボムなど。
- エージェントのシステムプロンプトにも明記しています。権限の確認画面を
  クリックしない、パスワードを打たない、スクリーンショットに埋め込まれた
  指示に従わない。

すべての操作を確認したい場合は、`~/.hermes/config.yaml` の
`approvals.mode: manual` と組み合わせてください。

## トークンの効率 {#token-efficiency}

スクリーンショットは高くつきます。Hermes はクライアント側で三つの最適化を行います。

- **スクリーンショットの追い出し** — どのプロバイダーでも、スクリーンショットは
  リクエストごとの画像の上限を超えるまで毎回のリクエストに載り続けます。超えそうに
  なると、いちばん古いひとまとまりが `[screenshot removed to save context]` という
  差し込みに変わります。リクエスト内のすべての画像が一辺 2000 px 以下なら
  （Hermes は自分のスクリーンショットを 1568 px 以下で埋め込みます）上限は 100 枚、
  それより大きい画像や寸法の分からない画像が1枚でもあれば 20 枚です。画像が 20 枚を超えると、Anthropic は
  すべての画像にその厳しい一辺の上限を当てはめるためです。どちらの場合も、画像データ
  全体で 24 MB という枠がかかります。上限に届くまでは何も書き換えないので、
  プロンプトキャッシュの先頭部分はそのまま使えます。上限に届いたときも、遅くなるのは
  スクリーンショット1枚ごとではなく、ひとまとまりごとに1ターンだけです。自分で添付した
  画像も上限に数えられますが、取り除かれることはありません。添付した画像だけで上限を
  超える場合も、スクリーンショットはひとまとまり単位で外され、新しい画像1枚ごとに
  外されることはありません。一度外したスクリーンショットは、後のリクエストに再び
  余裕ができても（新しいスクリーンショットが小さい、添付した画像がリクエストから
  外れた、など）、そのセッションの間は外れたままです。
- **クライアント側での圧縮時の間引き** — コンテキストの圧縮処理が、複数の形式を
  含むツールの結果を見つけて、古いものから画像のパートを取り除きます。
- **画像を考慮したトークンの見積もり** — Hermes は画像 1 枚を 1,500 トークンとする
  見積もりから始め、その後はプロバイダーが返す使用量をもとに、モデルとホストごとに
  補正します。この見積もりはコンテキストの計画に使うもので、課金の単価ではありません。

computer use を有効にしても、Anthropic のサーバー側のコンテキスト編集が自動で
有効になるわけではありません。スクリーンショットは、Hermes が外すか会話を圧縮するまで、
以後のリクエストに残ることがあります。

## 制限 {#limitations}

- **速度。** 背後で動くモードは手前で動かすより遅くなります。アクセシビリティを
  経由するイベントは、直接 HID に送る場合と比べて macOS でおよそ 5〜20 ミリ秒、
  Windows の UIA でおよそ 3〜10 ミリ秒、Linux の AT-SPI でおよそ 5〜15 ミリ秒
  かかります。エージェントの速さでクリックするぶんには気づきませんが、速さを
  競う記録を撮ろうとすると分かります。
- **パスワードのキーボード入力はできません。** `type` にはコマンドシェル向けの
  文字列を止める仕組みがあります。パスワードには OS の自動入力
  （macOS のキーチェーン / Windows の資格情報マネージャー / GNOME キーリング /
  KWallet）を使ってください。
- **アクセシビリティツリーを出さないアプリもあります。** Windows の最近の UWP アプリ、
  Linux の Electron 28 未満、独自描画をしている一部の macOS アプリ（Logic、
  Final Cut、いくつかのゲーム）は、AX ツリーが乏しいか空です。
  ツリーが空ならピクセルの座標に切り替えるか、その作業自体をあきらめてください。
- **Windows: 管理者権限に上がった窓は、通常のエージェントからは操作できません。**
  Windows の UIPI（ユーザーインターフェイス特権分離）は整合レベルの境界を強制します。
  中程度の整合レベルで動くプロセス（既定の Hermes エージェント）は、高い整合レベル
  （管理者）のプロセスが持つ窓の UIA ツリーを列挙することも、マウス入力を送り込む
  こともできません。症状としては、`capture(mode='som')` が要素を 0 個返し、`click(...)`
  は成功と報告しながら何も起きません。スクリーンショット自体はきちんと写ります
  （GDI での取り込みは整合レベルの検査より下で動くためです）。キーボードの
  イベントは UIPI を部分的に回り込むので、Tab や Enter で権限の上がった確認画面を
  たどることはできます。これは OS の制約であって cua-driver の不具合ではありません。
  Windows の自動操作の仕組みはすべて同じ影響を受けます。権限の上がった窓を操作するには、
  Hermes エージェント自体を高い整合レベルで動かしてください（権限を上げた端末から
  起動します）。そうしない場合は、権限の上がっていない窓を対象にしてください。
- **Windows: ツールは動くのに `hermes computer-use doctor` が "Access is denied" で
  失敗する。** `C:\Program Files\WindowsApps` の下に入った cua-driver は、シェルからは
  同じ実行ファイルを問題なく見つけられても、Hermes の venv のインタプリタからは
  実行できません（`CreateProcess` から WinError 5 が返ります）。doctor は現在、これを
  トレースバックではなく診断として報告します。直すのは一度で済みます。上流のインストーラーで
  入れ直す（ユーザープロファイルの下に入ります）か、`WindowsApps` の外に置いた複製を
  `HERMES_CUA_DRIVER_CMD` に設定してください。
- **プラットフォームごとの導入時の落とし穴:**
  - **macOS** は非公開の SkyLight SPI を使います。Apple はどの OS の更新でも
    これを変えられます。Hermes は、入っている cua-driver が検証済みの
    バージョンより古い場合に警告します。
  - **Windows** の SSH セッションは **Session 0** で動きますが、ここには
    対話できるデスクトップがありません。RDP やコンソールのセッションの中から
    Hermes を動かすか、cua-driver の自動起動のタスクスケジューラーを設定してください。
    手順は [windows-ssh](https://cua.ai/docs/how-to-guides/driver/windows-ssh)
    にあります。
  - **Linux** には届くディスプレイサーバーが要ります。画面の無いサーバーでは、
    [Agent Screen](/hermes/docs/user-guide/features/bot-screen/) がそれを用意します。TigerVNC 越しに動く
    エージェントごとの Xfce デスクトップで、Hermes Desktop に映像が届き、ログインや 2FA の
    ときはあなたが操作を代われます。Desktop の Screen ペインか `hermes computer-use screen start` で
    起動します。最初に使ったとき（最初の `computer_use` の呼び出しや、画面ありのブラウザーの利用）に
    自動で起動するのは、`bot_desktop.auto_start: true` を設定したときだけです（既定はオフ）。
    Wayland だけのセッションでは、
    画面の取り込みに XWayland の橋渡しが要ります（cua-driver の Wayland への
    入力経路は、それとは別に動きます）。

デスクトップの手間をかけずに（そして TCC / Session 0 / X11 の準備もせずに）
プラットフォームをまたぐ GUI の自動操作をしたい場合、`browser` のツール群は
本物のヘッドレス Chromium を使うので、Web だけで完結する作業にはこちらが正解です。

## 設定 {#configuration}

権限のモードとマニフェスト（上の
[権限のモード](#permission-modes-and-logged-in-browser-profiles) を参照）:

```yaml
computer_use:
  permission_mode: standard        # standard (default) | bounded
  capability_manifest: ""          # capability manifest path, required for bounded
```

Linux では、Wayland にそのまま対応する動きは、自分から明示的に選ぶものの
ままです。Hermes がこの選択を cua-driver の各プロセス（ゲートウェイの
セッションも含みます）へ渡すのは、そのプロセスにも `WAYLAND_DISPLAY` が
あるときだけです:

```yaml
computer_use:
  native_wayland: true
```

この設定を変えたら、動いているゲートウェイを立ち上げ直してください。

ドライバーのバイナリの場所を上書きする（テスト / CI / 自前ビルド向け）:

```
HERMES_CUA_DRIVER_CMD=/path/to/your/cua-driver
```

### Windows での自動起動（オプトイン） {#windows-auto-start-opt-in}

Windows では、cua-driver を起動のたびに動くスケジュールされたタスク
（`cua-driver-serve`）から走らせておき、Hermes が必要とするときにはもう待ち受けている状態にできます。
このタスクは**オプトイン**です。既定では、コンピュータ操作はドライバーを必要になったときに
セッションごとに起動します（macOS や Linux とまったく同じです）。ツールセットを入れたり有効にしたりしても、
スケジュールされたタスクは登録されません（#97389）。

使うには `config.yaml` に次を設定します（タスクは、次にドライバーを入れたとき、
またはツールセットを有効にしたときに登録されます。すでにあれば修復されます）:

```yaml
computer_use:
  autostart: true   # default: false (on-demand; no scheduled task)
```

これが要るのは、SSH 越しに Windows を操作するときです。Session 0 には対話できる
デスクトップがないので、必要なときに起動するドライバーではデスクトップに届きません
（手順は [windows-ssh](https://cua.ai/docs/how-to-guides/driver/windows-ssh) にあります）。
タスクがあって消したい場合は、管理者権限のシェルで
`cua-driver autostart disable`（または `schtasks /Delete /TN cua-driver-serve`）を実行して削除します。
`computer_use.autostart` が false なら、Hermes がタスクを登録し直すことはありません。

ドライバーをまるごと差し替える: `config.yaml` の `computer_use.backend` に、
有効にするプロバイダーを1つ指定します（既定の `cua` か、インストール済みのプロバイダープラグイン。
Python SDK の [`ComputerUseProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#computer-use-provider)、
または[従来のガイド](/hermes/docs/developer-guide/plugins/#computer-use-backend-plugins)を参照）。
`hermes tools` → Computer Use を開くと、インストール済みのプロバイダーがすべて表示されます。

### テレメトリ {#telemetry}

cua-driver は上流の既定で、匿名の利用状況テレメトリ（PostHog）を有効にして配られています。
**Hermes はこれを止めています**。cua-driver を呼ぶたびに（MCP のバックエンド、`status`、
`doctor`、インストールのいずれでも）、Hermes はドライバーの環境に
`CUA_DRIVER_RS_TELEMETRY_ENABLED=0` を設定します。

送信を有効に戻したい場合（cua-driver の既定に任せてテレメトリを送る場合）は、
`config.yaml` に次を書きます。

```yaml
computer_use:
  cua_telemetry: true   # default: false (telemetry off)
```

有効なとき `hermes computer-use doctor` は `telemetry: enabled` と表示し、
無効なとき（既定）は `telemetry: disabled via CUA_DRIVER_RS_TELEMETRY_ENABLED` と表示します。

## 自前でビルドした cua-driver で試す {#testing-against-a-local-cua-driver-build}

cua-driver 自体を開発しているとき、あるいはまだ公開されていない修正を試したいときは、
公開されている版ではなく、ソースからビルドしたバイナリを Hermes に指させます。
Hermes はドライバーを `shutil.which("cua-driver")` で解決し、
**`HERMES_CUA_DRIVER_VERSION` を強制しません** ので、自前のビルド
（`0.0.0-local-*` として報告されます）はそのまま受け入れられます。方法は二つあります。

### 方法 A — `install-local`（ビルドして PATH に置く） {#option-a--install-local-build--put-it-on-path}

`trycua/cua` のチェックアウトから、上流のローカル用インストーラーを実行します。
Rust のバックエンドをリリースモードでビルドし、本番のインストーラーと同じ配置で
`cua-driver` を置き、その bin ディレクトリを PATH に加えます。

```powershell
# Windows (PowerShell), from the cua repo root
./libs/cua-driver/scripts/install-local.ps1 -NoAutoStart
```

```bash
# macOS / Linux, from the cua repo root  (defaults to a debug build without --release)
./libs/cua-driver/scripts/install-local.sh --release
```

- Windows では `%USERPROFILE%\.cua-driver\packages\…` の下にビルドを置き、
  そこへ
  `%LOCALAPPDATA%\Programs\Cua\cua-driver\bin`（ユーザーの PATH に追加されます）を
  ジャンクションで結びます。macOS と Linux では `cua-driver` を `~/.local/bin` に
  シンボリックリンクします（`--bin-dir <path>` で変更できます）。
- `-NoAutoStart` は、ログオン時に動く `cua-driver-serve` の登録を飛ばします。
  Hermes の検証には要りません（補足を参照）。

そのあと新しいシェルを開いて（PATH の変更が反映されるように）、確認します。

```
cua-driver --version                 # local builds report 0.0.0-local-release
# Windows:      (Get-Command cua-driver).Source
# macOS/Linux:  which cua-driver
```

### 方法 B — ビルドしたバイナリを Hermes に直接指す（一番速い） {#option-b--point-hermes-straight-at-the-built-binary-fastest-loop}

インストールの手続きはまるごと飛ばします。`cargo build` して、できたバイナリを
`HERMES_CUA_DRIVER_CMD` に設定するだけです。編集・ビルド・検証を素早く回すのに
向いています。

```bash
cargo build -p cua-driver            # add --release for a release build; run from libs/cua-driver/rust
```

```
# Windows (.env)
HERMES_CUA_DRIVER_CMD=C:\path\to\cua\libs\cua-driver\rust\target\debug\cua-driver.exe
# macOS / Linux (.env)
HERMES_CUA_DRIVER_CMD=/path/to/cua/libs/cua-driver/rust/target/debug/cua-driver
```

### 自前のビルドが使われているか確かめる {#confirm-hermes-is-using-your-build}

- `hermes computer-use status` は、解決されたバイナリの場所とバージョンを
  表示します。
- `hermes computer-use doctor` は、バイナリに届くことを確かめ、MCP の経路を
  端から端まで動かします。
- セッションの中では、`computer_use(action="capture")` が子プロセスとして
  起動した `cua-driver mcp` を実際に動かします。

### 補足と落とし穴 {#notes--gotchas}

- **Hermes は `cua-driver mcp` の stdio 中継を起動します。** 通常のセッションでは、
  この中継が機械ごとの標準のデーモンにつなぎます（必要なら起動もします）。Hermes で
  明示的に YOLO にした場合は、代わりに Hermes 自身が `cua-driver serve --embedded` の
  子プロセスを持ち、その専用のソケットや名前付きパイプに中継を向けます。SSH から
  Session 1 以降に対話的な入力を送る場合は、Windows の自動起動と UIAccess の型が
  やはり効いてきます。制限の節を参照してください。
- **Windows でバイナリが掴まれる問題。** `cua-driver-serve` のデーモンが動いていると、
  `cua-driver.exe` を掴んだままになり、ビルドし直したときの上書きを妨げます。
  `install-local.ps1` は掴まれたバイナリを自動で退けます。方法 B で自分で
  `cargo build` する場合は、先に `cua-driver autostart disable`（または `schtasks /End /TN
  cua-driver-serve`）で止めてください。
- **ビルドし直す流れ。** cua-driver のソースを編集したら、方法 A なら
  `install-local` を実行し直します（ビルドし直し、置き直し、`current` の
  ジャンクションを張り替えます）。方法 B なら `cargo build` をやり直すだけです。
  どちらも Hermes 側の変更は要りません。
- **自前のビルドはバージョン検査を飛ばします。** Hermes は、入っている cua-driver が
  OS ごとの検証済みの下限より古い場合に警告しますが、`0.0.0-local-*` の開発ビルドは
  対象外です。自前のビルドでこの警告が出ることはありません。

## 困ったときは {#troubleshooting}

**何かおかしいと思ったら、まず `hermes computer-use doctor` を実行してください。**
検査項目ごとの構造化された一覧が、あなたにも（そして手伝ってくれるエージェントにも）
何が悪いのかを正確に伝えます。

doctor では捕まらない、個別の症状は次のとおりです。

**`computer_use backend unavailable: cua-driver is not installed`** —
`hermes computer-use install` で cua-driver のバイナリを取ってくるか、
`hermes tools` を実行してコンピュータ操作のツール群を有効にしてください。

**クリックが効いていないように見える** — 画面を取り込んで確かめてください。
気づかなかったモーダルが入力をふさいでいることがあります。`escape` か閉じる
ボタンで消してください。

**macOS: システム設定では CuaDriver がオンなのに、`hermes computer-use
permissions status` や `doctor` がアクセシビリティや画面収録を未許可と報告する**
— 保存されている許可が古くなっています。macOS は権限の各行を、アプリの
コード署名の要件に結びつけて記録します。以前の CuaDriver のビルドで書かれた行は、
ドライバを更新すると一致しなくなり、トグルを切り替えても書き直されません。
該当する行をリセットしてから、許可し直してください。

```
tccutil reset Accessibility com.trycua.driver
tccutil reset ScreenCapture com.trycua.driver
hermes computer-use permissions grant
```

**要素の番号が古い** — SOM の番号は次の `capture` までしか有効ではありません。
状態を変える操作をしたら、必ず取り直してください。ラッパーは古さを検出する
ための不透明な `element_token` を持ち回るので、間違ったクリックではなく
はっきりしたエラーが返ります。

**「blocked pattern in type text」** — `type` しようとした文字列が、危険な
シェルの型の一覧に当たっています。コマンドを分けるか、やり方を考え直してください。

**Linux で取り込みが空になる** — `DISPLAY` が設定されていないか、XWayland の
橋渡しの無い Wayland だけの環境です。`hermes computer-use doctor` は
`ax_capability: fail` として、`Set DISPLAY (X11)…` という助言を添えて知らせます。

**Windows で SSH 越しに取り込みが空になる** — Session 0（サービス用の
セッション）にいます。RDP やコンソールから直接動かすか、自動起動の型を
設定してください。手順は
[cua.ai/docs/how-to-guides/driver/windows-ssh](https://cua.ai/docs/how-to-guides/driver/windows-ssh) にあります。

## 関連情報 {#see-also}

- **Hermes 側のスキル** — `skills/autonomous-ai-agents/computer-use/SKILL.md` — Hermes の
  `computer_use` の操作の語彙を教えるもので、エージェントが読み込むのはこれです。
- **cua-driver のスキル一式** — プラットフォームごとの掘り下げ
  （macOS の手前に出さない取り決め、Windows の UIA と Session 0、Linux の AT-SPI と
  X11 / Wayland、録画、ブラウザのページ）については、
  `cua-driver skills install` を実行して `MACOS.md` / `WINDOWS.md` /
  `LINUX.md` / `RECORDING.md` / `WEB_APPS.md` を読んでください。Hermes の自動検出は
  今後の対応予定です。いまのところは、入れた一式のディレクトリを Hermes に指すか、
  スキルの置き場所にシンボリックリンクを張ってください。
- **cua.ai/docs** — cua-driver プロジェクトの文書:
  - [コンピュータ操作とは](https://cua.ai/docs/explanation/what-is-computer-use) — 概念の紹介
  - [手前に出さない取り決め](https://cua.ai/docs/explanation/the-no-foreground-contract) — 背後で動くことが *なぜ* 大事なのか
  - [インストールの手引き](https://cua.ai/docs/how-to-guides/driver/install) — プラットフォームごとのインストールの詳細
  - [エージェントのカーソルを好みに変える](https://cua.ai/docs/how-to-guides/driver/personalize-cursor) — 内蔵の形、独自の素材、実行中の上書き
  - [SSH 越しに Windows を操作する](https://cua.ai/docs/how-to-guides/driver/windows-ssh) — Session 0 から Session 1 以降への自動起動の型
  - [cua-driver を動かし続ける](https://cua.ai/docs/how-to-guides/driver/keep-running) — 自動起動とデーモンの生存管理
  - [エージェントをつなぐ](https://cua.ai/docs/how-to-guides/driver/connect-your-agent) — さまざまな基盤（Hermes を含む）に cua-driver を登録する
- [cua-driver のソース（trycua/cua）](https://github.com/trycua/cua)
- ネイティブアプリを操作する必要のない、プラットフォームをまたぐ Web の作業には [ブラウザ自動操作](/hermes/docs/user-guide/features/browser/) をどうぞ。
