---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "画像の貼り付けと視覚認識"
description: "クリップボードの画像を Hermes CLI に貼り付けて、マルチモーダルな画像解析を行います。"
upstream_path: user-guide/features/vision.md
upstream_blob: bf8f313420084f6de1bfad1f11bedb7b906ddbbe
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/vision
---

# 画像の貼り付けと視覚認識 {#vision--image-paste}

Hermes Agent は**マルチモーダルな視覚認識**に対応しています。クリップボードの画像をそのまま CLI に貼り付けて、解析や説明、その画像を使った作業をエージェントに頼めます。画像は base64 でエンコードしたコンテンツブロックとしてモデルへ送られるため、画像を扱えるモデルならどれでも処理できます。

:::tip
Portal を契約していれば、画像を扱えるモデル（Claude、GPT-5、Gemini）が同じカタログに並びます。追加の認証情報は要りません。[Nous Portal](/hermes/docs/integrations/nous-portal/) を参照してください。
:::

## 仕組み {#how-it-works}

1. 画像をクリップボードにコピーします（スクリーンショット、ブラウザ上の画像など）
2. 下記のいずれかの方法で添付します
3. 質問を入力して Enter を押します
4. 入力欄の上に `[📎 Image #1]` というバッジで画像が表示されます
5. 送信すると、画像は視覚認識用のコンテンツブロックとしてモデルへ渡ります

送信前に複数の画像を添付できます。添付するたびにバッジが1つ増えます。`Ctrl+C` を押すと添付した画像をすべて取り消せます。

画像は日時を入れたファイル名の PNG として `~/.hermes/images/` に保存されます。

## 貼り付けの方法 {#paste-methods}

どの方法で添付できるかは、使っているターミナル環境によって変わります。どこでも全部が使えるわけではないので、以下に全体像をまとめます。

### `/paste` コマンド {#paste-command}

**明示的に画像を添付したいときの、もっとも確実な手段です。**

```
/paste
```

`/paste` と入力して Enter を押すと、Hermes がクリップボードの画像を探して添付します。ターミナルが `Cmd+V`/`Ctrl+V` を横取りしている場合や、画像だけをコピーしていてブラケットペーストのテキストが一切届かない場合でも、この方法なら安全です。

### Ctrl+V / Cmd+V {#ctrlv--cmdv}

Hermes は貼り付けを段階的な流れとして扱うようになりました。
- まず通常のテキスト貼り付け
- ターミナルがテキストをうまく渡せなかった場合は、OS のクリップボードや OSC52 によるテキスト取得
- クリップボードや貼り付けた内容が画像・画像のパスだと判明したら画像として添付

そのため、macOS のスクリーンショットの一時パスや `file://...` 形式の画像 URI を貼り付けると、入力欄に文字列として残らず、そのまま画像として添付されます。

:::warning
クリップボードに**画像しか入っていない**（テキストがない）場合、ターミナルは画像のバイナリをそのまま送れません。明示的に画像を添付する手段として `/paste` を使ってください。
:::

### VS Code / Cursor / Windsurf 向けの `/terminal-setup` {#terminal-setup-for-vs-code--cursor--windsurf}

macOS のローカル環境で VS Code 系のエディタに内蔵されたターミナルから TUI を動かしている場合、複数行入力や取り消し・やり直しの挙動を揃えるために、Hermes が推奨の `workbench.action.terminal.sendSequence` キーバインドを入れてくれます。

```text
/terminal-setup
```

`Cmd+Enter` や `Cmd+Z`、`Shift+Cmd+Z` をエディタ側が横取りしているときにとくに役立ちます。実行するのは手元のマシンだけにしてください。SSH 接続先で実行してはいけません。

## 環境ごとの対応状況 {#platform-compatibility}

| 環境 | `/paste` | Cmd/Ctrl+V | `/terminal-setup` | 補足 |
|---|:---:|:---:|:---:|---|
| **macOS Terminal / iTerm2** | ✅ | ✅ | n/a | もっとも快適です。OS のクリップボードとスクリーンショットのパス解決が効きます |
| **Apple Terminal** | ✅ | ✅ | n/a | Cmd+←/→/⌫ が横取りされる場合は Ctrl+A / Ctrl+E / Ctrl+U で代用します |
| **Linux X11 デスクトップ** | ✅ | ✅ | n/a | `xclip` が必要です（`apt install xclip`） |
| **Linux Wayland デスクトップ** | ✅ | ✅ | n/a | `wl-paste` が必要です（`apt install wl-clipboard`） |
| **WSL2（Windows Terminal）** | ✅ | ✅ | n/a | `powershell.exe` を使うので追加インストールは不要です |
| **VS Code / Cursor / Windsurf（手元）** | ✅ | ✅ | ✅ | Cmd+Enter や取り消し・やり直しを揃えたいなら推奨です |
| **VS Code / Cursor / Windsurf（SSH）** | ❌² | ❌² | ❌³ | 代わりに手元のマシンで `/terminal-setup` を実行します |
| **SSH 接続のターミナル（すべて）** | ❌² | ❌² | n/a | 接続先から手元のクリップボードは読めません |

² 下の [SSH とリモート接続](#ssh--remote-sessions) を参照してください
³ このコマンドは手元のエディタのキーバインドを書き換えるものなので、接続先で実行するものではありません

## 環境ごとの準備 {#platform-specific-setup}

### macOS {#macos}

**準備は不要です。** Hermes は macOS に最初から入っている `osascript` でクリップボードを読みます。速度を上げたい場合は `pngpaste` を入れておくこともできます。

```bash
brew install pngpaste
```

### Linux（X11） {#linux-x11}

`xclip` を入れます。

```bash
# Ubuntu/Debian
sudo apt install xclip

# Fedora
sudo dnf install xclip

# Arch
sudo pacman -S xclip
```

### Linux（Wayland） {#linux-wayland}

最近の Linux デスクトップ（Ubuntu 22.04 以降、Fedora 34 以降）は、既定で Wayland を使っていることが多いです。`wl-clipboard` を入れます。

```bash
# Ubuntu/Debian
sudo apt install wl-clipboard

# Fedora
sudo dnf install wl-clipboard

# Arch
sudo pacman -S wl-clipboard
```

:::tip Wayland かどうかを確かめる方法
```bash
echo $XDG_SESSION_TYPE
# "wayland" = Wayland, "x11" = X11, "tty" = no display server
```
:::

### WSL2 {#wsl2}

**追加の準備は要りません。** Hermes は `/proc/version` を見て WSL2 を自動で判別し、`powershell.exe` 経由で .NET の `System.Windows.Forms.Clipboard` から Windows 側のクリップボードを読みます。これは WSL2 の Windows 連携に最初から備わっている仕組みで、`powershell.exe` は既定で使えます。

クリップボードのデータは base64 にした PNG として標準出力でやり取りするので、パスの変換や一時ファイルは必要ありません。

:::info WSLg での注意
WSLg（GUI 対応の WSL2）を使っている場合、Hermes はまず PowerShell 経路を試し、駄目なら `wl-paste` に切り替えます。WSLg のクリップボード連携は画像を BMP でしか扱えないため、Hermes が Pillow（入っていれば）か ImageMagick の `convert` コマンドで BMP を PNG に自動変換します。
:::

#### WSL2 のクリップボードが読めるか確認する {#verify-wsl2-clipboard-access}

```bash
# 1. Check WSL detection
grep -i microsoft /proc/version

# 2. Check PowerShell is accessible
which powershell.exe

# 3. Copy an image, then check
powershell.exe -NoProfile -Command "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Clipboard]::ContainsImage()"
# Should print "True"
```

## SSH とリモート接続 {#ssh--remote-sessions}

**SSH 越しでは、クリップボードからの画像貼り付けは十分に機能しません。** SSH で接続すると、Hermes CLI は接続先のマシンで動きます。クリップボードを扱うツール（`xclip`、`wl-paste`、`powershell.exe`、`osascript`）は、自分が動いているマシン、つまり接続先サーバーのクリップボードを読むので、手元のクリップボードにある画像には届きません。

テキストならターミナルの貼り付けや OSC52 で橋渡しできることもありますが、画像のクリップボードや手元のスクリーンショットの一時パスは、Hermes が動いているマシンに紐づいたままです。

### SSH での回避策 {#workarounds-for-ssh}

1. **画像ファイルを転送する** — 画像を手元に保存し、`scp` や VSCode のファイルツリー（ドラッグ＆ドロップ）などで接続先へ送ります。あとはパスで指定すれば使えます。*（`/attach <filepath>` コマンドは今後のリリースで用意する予定です。）*

2. **URL を使う** — その画像がネット上にあるなら、メッセージに URL を貼るだけで済みます。エージェントは `vision_analyze` を使って、画像の URL を直接見に行けます。

3. **X11 転送を使う** — `ssh -X` で接続して X11 を転送します。こうすると接続先の `xclip` が手元の X11 クリップボードを読めます。手元で X サーバーが動いている必要があります（macOS なら XQuartz、Linux の X11 デスクトップなら標準で入っています）。大きな画像では遅くなります。

4. **メッセージングサービスを使う** — Telegram、Discord、Slack、WhatsApp から Hermes へ画像を送ります。これらは画像のアップロードを自前で扱うので、クリップボードやターミナルの制約を受けません。

## ターミナルが画像を貼り付けられない理由 {#why-terminals-cant-paste-images}

ここはよく誤解されるところなので、技術的な背景を説明します。

ターミナルは**文字を扱う**ための仕組みです。Ctrl+V（または Cmd+V）を押すと、ターミナルエミュレーターは次のように動きます。

1. クリップボードから**テキスト**を読む
2. [ブラケットペースト](https://en.wikipedia.org/wiki/Bracketed-paste)のエスケープシーケンスで囲む
3. ターミナルの文字列の流れに乗せてアプリへ送る

クリップボードに画像しかない（テキストがない）場合、ターミナルには送るものがありません。画像のバイナリを送るための標準的なエスケープシーケンスは存在しないので、ターミナルは何もしません。

そのため Hermes は、貼り付けイベントから画像を受け取るのではなく、クリップボードの確認を別に行っています。OS のツール（`osascript`、`powershell.exe`、`xclip`、`wl-paste`）を子プロセスとして直接呼び出し、独自にクリップボードを読んでいます。

## 対応モデル {#supported-models}

画像の貼り付けは、画像を扱えるモデルならどれでも使えます。画像は OpenAI の視覚認識用コンテンツ形式に沿って、base64 のデータ URL として送られます。

```json
{
  "type": "image_url",
  "image_url": {
    "url": "data:image/png;base64,..."
  }
}
```

GPT-4 Vision、画像対応の Claude、Gemini、OpenRouter 経由で提供されるオープンソースのマルチモーダルモデルなど、最近のモデルはたいていこの形式に対応しています。

## 画像の振り分け（画像対応モデルとテキスト専用モデル） {#image-routing-vision-capable-vs-text-only-models}

CLI のクリップボード、ゲートウェイ（Telegram や Discord の写真）、その他どの入口から画像が添付されても、Hermes はいま使っているモデルが実際に画像を扱えるかどうかで送り方を振り分けます。

| 使っているモデル | 画像の扱われ方 |
|---|---|
| **画像対応**（GPT-4V、画像対応の Claude、Gemini、Qwen-VL、MiMo-VL、DeepSeek Flash / V4.1-Flash など） | 上記のプロバイダー標準の画像形式で、**画像そのもの**として送られます。テキストに要約する段階は挟みません。 |
| **テキスト専用**（DeepSeek V4 Pro、DeepSeek V3、小さめのオープンソースモデル、画像非対応の古いチャット用エンドポイント) | 補助ツールの `vision_analyze` を経由します。補助の画像モデルが画像を説明し、その文章が会話に差し込まれます。 |

この切り替えに設定は要りません。Hermes がプロバイダーのメタデータからいまのモデルの能力を調べ、適切な経路を自動で選びます。Nous Portal 経由で提供されるモデルの場合、このメタデータとは Portal 自身のモデル一覧にある、画像入力に対応しているかどうかの印のことです。実際の使い心地としては、会話の途中で画像対応モデルとそうでないモデルを行き来しても、手順を変えずに画像がそのまま扱えます。テキスト専用モデルには、受け取れずに弾くしかないマルチモーダルなデータではなく、画像について筋の通った文脈が渡ります。

自動の判断を上書きしたい場合は、`config.yaml` で `agent.image_input_mode` を設定します。

| 値 | 動作 |
|-------|----------|
| `auto`（既定） | モデルが画像対応を申告していれば画像そのものを、そうでなければ `vision_analyze` による説明を使います。`auxiliary.vision` を明示的に設定した場合（`provider` を `auto` 以外にした、あるいは `model` / `base_url` を指定した場合）も、主モデルが画像対応であっても説明の経路が選ばれます。 |
| `native` | カタログ上はテキスト専用となっていても、常に画像そのものを添付します。 |
| `text` | 常に `vision_analyze` の説明を経由し、主モデルへのリクエストには画像そのものを添付しません。 |

この設定が効くのは、テキストは受け付けるのに画像そのものは拒むバックエンドを使うときです（たとえば `openai-codex` のアカウントで、バックエンドが画像リクエストに `server_error` を返す場合など）。主モデルはそのままに、`auxiliary.vision` を別の画像対応プロバイダーとモデルに向けてください（`auxiliary.vision.provider: auto` のままだと、説明役として同じ主モデルが再び自動選択されてしまいます）。これだけで `auto` のまま説明の経路へ切り替わりますし、`agent.image_input_mode: text` を書けば同じ選択を明示できます。

説明を担当する補助モデルは `auxiliary.vision` の下で設定できます。[補助モデル](/hermes/docs/user-guide/configuration/#auxiliary-models)を参照してください。

### 音声ファイルと動画 {#audio-files-and-videos}

音声をそのまま受け取れるモデル（たとえば OpenAI API、Codex のサブスクリプション、Nous Portal、OpenRouter で使う GPT-6.3 Astra）には、添付した音声ファイルが本物の音声として渡されます。言葉だけでなく、声の調子や音楽、背景の音も聞き取れます。ボイスメモは、これまでどおり文字起こしを通ります。

動画の送り方は、プロバイダーが何を受け付けるかによって変わります。

| モデルと経路 | Hermes が送るもの |
|-----------------|-------------------|
| 動画入力への対応を示しているモデル（Nous Portal、OpenRouter、または互換 API で使う Gemini、Qwen、MiMo、Kimi、GLM など） | 動画ファイルを、音声付きで送ります |
| OpenAI API で使う GPT-6.3 Astra | 動画への参照を送ります。Astra が必要な時間の範囲、フレームレート、サイズを指定し、Hermes が手元のマシンにあるファイルからそのコマと音声を切り出します |
| 画像を扱えるそのほかのモデル（Codex のサブスクリプションや Nous Portal で使う Astra を含む） | 等間隔に取り出した最大 32 枚の時刻付きのコマを送ります。モデルが音声を受け取れる場合は、動画の音声も付けます |

プロバイダーはリクエストのサイズに上限を設けています（Nous Portal では 10 MB）。そのため、上限より大きい動画や MP4 ではない動画は、収まるように再エンコードしてから送られます。長すぎて、実用になる画質では収まらない動画は、コマとして送られます。1 つのリクエストに複数の動画が入る場合は、いちばん新しいものが優先されます。プロバイダーがファイルを拒否した場合、Hermes はコマに切り替えて送り直します。自分で追加したモデルを動画対応として扱うには、`models:` の項目で `supports_video: true` と `supports_vision: true` を設定します。

どの経路を使うかは、`config.yaml` の 2 つのキーで選びます。使える値は `agent.image_input_mode` と同じです。

| キー | `auto`（既定） | `native` | `text` |
|-----|------------------|----------|--------|
| `agent.audio_input_mode` | モデルが音声入力に対応していると分かれば（`supports_audio` による上書き、Nous Portal のカタログ、または models.dev）、音声のまま渡します | 常に音声を添付します | 文字起こしやメディア用のツールが使えるよう、ファイルの場所を示す注記を残します |
| `agent.video_input_mode` | モデルが画像をそのまま受け取れるとき、上の表に示した形で動画を添付します | 常に動画を添付します | `video_analyze` が使えるよう、ファイルの場所を示す注記を残します |

音声は、WAV か MP3 でなければ MP3 に変換されます。20 分を超える録音は添付されません。モデルの上限が 1 件あたり 20 分のためで、その理由は利用者に伝えられます。自分で追加したモデルを音声対応として扱うには、`models:` の項目で、`supports_vision` と並べて `supports_audio: true` を設定します。

### `vision_analyze` も同じ二段構え {#vision_analyze-has-the-same-dual-behavior}

`vision_analyze` ツール自体も同じ振り分けに従います。いま使っている主モデルが画像対応で、**かつ**そのプロバイダーがツールの結果に画像を含められる場合（現在は Anthropic、OpenAI、Azure-OpenAI、Gemini 3.x 系）、`vision_analyze` は補助の説明役を飛ばして、画像そのものをマルチモーダルなツール結果として返します。主モデルは次のターンで画像をそのまま見ることになり、補助への呼び出しも、要約による情報の目減りも、余分な待ち時間もありません。例外が1つあり、いまのユーザーメッセージにすでに画像として添付されているものは埋め込み直しません。その場合の `vision_analyze` は「画像はすでに文脈にあります」という短い文章を返します（`region` を渡して一部を拡大する場合は、切り出した部分が埋め込まれます）。

テキスト専用の主モデル（またはツール結果に画像を載せられないプロバイダー）では、`vision_analyze` は従来の経路に戻ります。設定した補助の画像モデルに説明を依頼し、その説明を文章として返します。どちらの場合も呼び出し方は同じで、実行時にどちらの経路を通るかをツールが判断します。

画像をモデルに渡すほかのツールも、すべて同じ判断に従います。ブラウザのスクリーンショット、`computer_use` の画面の取り込み（主モデルが画像をそのまま受け取れない場合は、補助の画像モデルが説明します）、[MCP の画像の結果](/hermes/docs/user-guide/features/mcp/#image-results)です。ですから、`agent.image_input_mode: text` にすれば、これらすべてで画像そのものがモデルに渡らなくなります。

### Responses 系バックエンドでの SVG など非ラスター画像 {#svg-and-other-non-raster-images-on-responses-backends}

Responses 形式のバックエンド（たとえば `openai-codex`）は、埋め込みの JPEG、PNG、GIF、WebP しか受け付けません。それ以外の `data:image/*` が混ざると**リクエスト全体**が拒否され、しかもその部分は履歴に残るので、以降のターンも同じように失敗し続けます。Hermes は送信の段階でこれを処理します。埋め込みの **SVG** は、変換ツールが入っていれば PNG に描き起こされるので（`cairosvg`、`svglib`+`reportlab`、`rsvg-convert`、`inkscape` のいずれか。`vision_analyze` が使うものと同じ任意の依存関係です）、モデルは絵をそのまま見られます。変換ツールがない場合、SVG や BMP・TIFF といった対応外の埋め込み形式は、短い文章（`[image omitted: image/svg+xml is not a supported image format]`）に置き換えられ、同じメッセージ内の有効な画像はそのまま送られます。

### 1 リクエストあたりの画像枚数の上限 {#per-request-image-count-limits}

エンドポイントによっては、1 つのリクエストに載せられる画像の枚数に上限があります。vLLM の `--limit-mm-per-prompt`、SGLang、画像を 1 枚しか受け取らない Ollama のモデル、DeepInfra、Fireworks（60 枚）、DashScope（データ URI で 250 個）、そして多くの OpenAI 互換ゲートウェイがこれにあたります。会話全体がターンのたびに送り直されるため、何も対処しなければ、上限を超えたセッションでは、それ以降のメッセージがテキストだけのものも含めてすべて失敗してしまいます。

画像が多すぎるという理由でプロバイダーがリクエストを拒否すると、Hermes はエラーから上限の枚数を読み取ります（エラーに枚数が書かれていなければ、拒否された枚数を半分にし、必要ならさらに半分にします）。そのうえで、**いちばん古い**画像から順にそのリクエストから外し、送り直します。上限はそのプロバイダーとモデルの組み合わせについてセッションが終わるまで記憶されるので、以降のターンでは送信前に枚数が減らされ、同じ理由で拒否されることはありません。いちばん新しいメッセージの画像は必ず残ります。外された画像はリクエストの中で短い注記に置き換えられ、保存されたセッションの履歴にはすべての画像が残ります。いちばん新しいメッセージだけでプロバイダーが受け付ける枚数を超えている場合は、送り直さずに、すぐエラーを表示します。

### 埋め込んだ画像はセッションに残り続ける: `vision.embed_target_bytes` と `vision.max_calls_per_image` {#native-embeds-ride-the-session-visionembed_target_bytes-and-visionmax_calls_per_image}

`vision_analyze` が画像そのものを返すと、その画像はツール結果に焼き込まれ、以降そのセッションの API 呼び出しのたびに毎回送り直されます。この繰り返しのコストを抑えるために、`config.yaml` に2つの設定があります。

```yaml
vision:
  embed_target_bytes: 262144   # per-embed byte budget; clamped 64 KiB..4 MiB (default 256 KB)
  max_calls_per_image: 3       # unset = 3 inside delegated subagents, unlimited for the main agent
```

- **`embed_target_bytes`** — 上限を超える画像（または横幅が 1568 px を超える画像）は、収まるサイズの JPEG に縮小されます。256 KB なら普通のスクリーンショットを安く扱えますが、表がぎっしり写ったスマートフォンのスクリーンショットだと、このサイズでは読めなくなることがあります。モデルが図を「読めない」と言い続けるようなら、たとえば `1048576` まで上げてください。ブラウザのスクリーンショットを画像のまま渡す場合も、同じ上限が使われます。
- **`max_calls_per_image`** — **同じ**画像（その一部を切り出したものを含みます。ローカルのパスは解決後のパスで比較します）を、1セッションで何回まで埋め込めるかです。上限に達すると、ツールは埋め込みの代わりに `"vision_analyze refused: this image has already been loaded into context N time(s) …"` を返すので、モデルはすでに見えているものから答えることになります。設定しない場合、上限（3回）がかかるのは `delegate_task` で委任したサブエージェントだけです。サブエージェントは自動で動き、途中で CLI から方向を修正できないため、読み込み直しのループが起きて5ファイルで 158 回も呼び出した例があります。すべてのセッションに上限をかけたいなら数値を、どこでも無制限にしたいなら `0` を設定してください。

### 続くターンでの画像: `vision.replay_recent_images` {#images-in-follow-up-turns-visionreplay_recent_images}

セッションのデータベースは、ユーザーのメッセージをテキストとして保存し、添付した画像1枚ごとに `[screenshot]` という行を1つ残します。履歴をデータベースから組み立て直すターン（`X-Hermes-Session-Id` でセッションを続ける [API サーバー](/hermes/docs/user-guide/features/api-server/) へのリクエストすべて、`hermes chat --resume`、ゲートウェイの再起動）では、以前はモデルにこの差し込みだけが見えていました。そのため、1つ前のメッセージで送った写真について続けて質問しても、モデルは推測で答えていました。

モデルが画像をそのまま受け取れる場合（[画像の振り分け](#image-routing-vision-capable-vs-text-only-models)を参照）、Hermes は利用者が送った画像のうち直近のものを、元のメッセージに入れたまま送り直すようになりました。

```yaml
vision:
  replay_recent_images: 3   # default; 0 = never re-send earlier images
```

- 送り直す画像のデータは、添付された画像ごとに Hermes がエージェントの Hermes ホーム内の `cache/documents/native-inputs/` にもともと保存している写しから取ります。データベースとセッションのメッセージ API はテキストのままです。ハードリンクを使えるファイルシステムでは、新しい添付ファイルに `/home/alex/.hermes/cache/documents/files/blue-river-fox.png` のような短い絶対パスも付きます。これは同じファイルの別名で、2 つ目の写しではありません。モデルは、このパスをそのままツールやスクリプトに渡せます。名前が重なったときは、単語が 1 つ足されます。短いパスは添付ファイルと同時に期限切れになり、小さな名前の予約が残るので、別のファイルに使い回されることはありません。以前の添付ファイルと、ハードリンクを使えないファイルシステムでは、元のパスのままです。キャッシュをマウントせず、ファイルを 1 つずつ同期するリモートのバックエンドでは、名前ごとに 1 回ずつ、添付ファイルが 2 回転送されることがあります。
- エージェントが自分で開いた画像（`vision_analyze` が画像のまま返した結果や、ブラウザのスクリーンショット）も、同じフォルダーに保存され、送り直されます。これらの画像には、直近の枚数による絞り込みは適用されません。1 つのターンの中と同じリクエストの上限に収まる範囲で、すべて送り直されます。そのため、次のメッセージを送ってもプロンプトキャッシュは有効なままです。チャットで添付した画像と同じように、下で説明する 24 時間の掃除で削除されます。
- 送り直すメッセージは、その画像を最初に運んだリクエストとバイト単位で同じなので、プロバイダーのプロンプトキャッシュは有効なままです。古い画像はひとまとまりずつ対象から外れます。既定の 3 では、新しいほうから 3〜5 枚の画像を送り直し、新しい画像が3枚増えるたびに、いちばん古いひとまとまりをまとめて外します。以前のメッセージを書き換えるのは、新しい写真のたびではなく、ひとまとまりにつき多くても1回です。対象から外れた画像が戻ってくることはありません。
- 送り直せるのは、保存してある写しがまだ残っている画像だけです。ゲートウェイでは、チャットで添付した画像の写しは、メディアキャッシュの保持期間（24 時間）を過ぎると削除されます。そのため、1日以上たってから続けて質問すると、モデルにはまた `[screenshot]` が見えます。この削除はセッションの途中で起きることもあり、その場合はリクエストが1回だけ変わります。API サーバーに送った画像は、それを運んだ API リクエストの記録と一緒に残り、この 24 時間ごとの掃除では削除されません。
- 対象から外れた画像、リモートの URL で送った画像（期限切れになることがあり、そうなると以降のターンがすべて失敗するため）、保存した写しが無くなっていたり変わっていたりするファイルは、`[screenshot]` のテキストのままです。
- `agent.image_input_mode: text` のとき、または画像をそのまま扱えないモデルでは、何も送り直しません。0 以上の整数でない値を設定すると、警告をログに出して送り直しを無効にします。

### 続くターンでの音声ファイルと動画 {#audio-files-and-videos-in-follow-up-turns}

添付した音声ファイルや動画も、モデルがその種類の入力を受け取れる場合は、同じように保存してある写しから送り直されます。送り直しの対象になるのは、音声や動画を含むメッセージのうちいちばん新しいものだけで、`replay_recent_images` の設定は影響しません。Hermes が開くのは、そのチャット自体が添付として記録したファイルだけです。メッセージにパスやラベルを文字で入力しても、何も開かれません。それより古い音声や動画、または写しが無くなったもの（約 24 時間後）については、その内容が見えないことと、ファイルがあった場所がモデルに伝えられます。続けて質問したいときは、もう一度添付してください。

大きな動画は、リクエストに収まるように一度だけ再エンコードされます。その写しは元の動画が残っているあいだ保存されます。そのため、以降のリクエストでも同じバイト列が繰り返され、プロンプトキャッシュは有効なままです。
