---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "音声モード"
description: "Hermes Agent とリアルタイムで音声のやりとりをする — CLI、Telegram、Discord（DM、テキストチャンネル、ボイスチャンネル）"
upstream_path: user-guide/features/voice-mode.md
upstream_blob: 9d43180ac30698418f20efc26fa7ba1cfb4cda14
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/voice-mode
---

# 音声モード {#voice-mode}

Hermes Agent は、CLI とメッセージ系のサービスの両方で音声のやりとりに対応しています。マイクで話しかけ、返事を音声で聞き、Discord のボイスチャンネルでは会話をそのまま続けられます。

推奨設定や実際の使い方を含む、手順に沿った導入の解説は [Hermes で音声モードを使う](/hermes/docs/guides/use-voice-mode-with-hermes/)をご覧ください。

手を使わずに会話を始めたい場合、つまり「hey hermes」（言葉は自由に決められます）と声をかけて CLI・TUI・デスクトップアプリで新しい音声セッションを開く方法は、[ウェイクワード](/hermes/docs/user-guide/features/wake-word/)をご覧ください。

## 前提 {#prerequisites}

音声機能を使う前に、次がそろっているか確認してください。

1. **Hermes Agent が導入済みであること** — インストールスクリプト経由（[インストール](/hermes/docs/getting-started/installation/)を参照）
2. **LLM の提供元が設定してあること** — `hermes model` を実行するか、使いたい提供元の資格情報を `~/.hermes/.env` に書きます
3. **基本の設定が動いていること** — 音声を有効にする前に `hermes` を実行し、文字のやりとりで返事が返ることを確かめます

:::tip
`~/.hermes/` ディレクトリと既定の `config.yaml` は、`hermes` を最初に実行したときに自動で作られます。手で作る必要があるのは、API キーを入れる `~/.hermes/.env` だけです。
:::

:::tip Nous Portal ならどちらもまかなえます
有料の [Nous Portal](/hermes/docs/user-guide/features/tool-gateway/) 契約なら、LLM（手順2）**と** Tool Gateway 経由の OpenAI TTS の両方が使えます。OpenAI のキーを別に用意する必要はありません。新規に導入する場合は、`hermes setup --portal` が一度に両方を整えます。
:::

## 全体像 {#overview}

| 機能 | 使える場所 | 説明 |
|---------|----------|-------------|
| **対話型の音声** | CLI | Ctrl+B で録音を開始。話し終わりを自動で検出して返事をします |
| **自動の音声返信** | Telegram、Discord | 文字の返事と一緒に、読み上げた音声を送ります |
| **ボイスチャンネル** | Discord | ボットが通話に参加し、話し声を聞き取り、返事を声で返します |

## 必要なもの {#requirements}

### Python パッケージ {#python-packages}

音声の提供元は `hermes tools` で設定します。組み込み機能に必要なもので足りないものは PM を通して入ります。
ただし、`security.allow_lazy_installs` の設定と、対象の環境が依存パッケージに対応しているかどうかに左右されます。
選んだ依存パッケージの環境が変わったら、Hermes を再起動してください。

同梱版のアプリには、対応するエンジンの依存パッケージが入っています。Docker には選び抜いた一部だけが入っていて、
その場でのインストールは無効になっています。署名済みの中身やシステムの Python を pip で書き換えないでください。
手作業で開発環境を作る場合は、
[開発環境の準備](/hermes/docs/developer-guide/contributing/#development-setup)で必要な追加指定を選んでください。

| 追加指定 | パッケージ | 必要になる場面 |
|-------|----------|-------------|
| `voice` | `sounddevice`, `numpy` | CLI のマイク入力と再生 |
| `whisper` | `faster-whisper` | 任意で使う Whisper のモデル |
| `messaging` | `discord.py[voice]`, `python-telegram-bot`, `aiohttp` | Discord と Telegram のボット |
| `tts-premium` | `elevenlabs` | ElevenLabs の TTS 提供元 |

手元での音声認識に追加指定は要りません。そのためのエンジンである TinyASR が、どの環境の Hermes にも付属しています。
任意で使う Whisper のモデルは、Intel 版 macOS では使えず、Windows ARM64 では `base` だけが使えます。
`all` の追加指定は、すべての音声エンジンや呼びかけ検出エンジンを含むという意味ではありません。

NeuTTS は別の任意のランタイムで、最初に使うときにモデルを取得します。
その依存パッケージを署名済みのアプリやシステムの Python に入れないでください。

:::info
`discord.py[voice]` は **PyNaCl**（音声の暗号化用）と **opus のバインディング**を自動で入れます。Discord のボイスチャンネルに対応するには、これが必要です。
:::

### システム側の依存 {#system-dependencies}

```bash
# macOS
brew install portaudio ffmpeg opus
brew install espeak-ng   # for NeuTTS

# Ubuntu/Debian
sudo apt install portaudio19-dev ffmpeg libopus0
sudo apt install espeak-ng   # for NeuTTS
```

| 依存 | 役割 | 必要になる場面 |
|-----------|---------|-------------|
| **PortAudio** | マイク入力と音声の再生 | CLI の音声モード |
| **ffmpeg** | 音声形式の変換（MP3 → Opus、PCM → WAV） | すべての環境 |
| **Opus** | Discord の音声コーデック | Discord のボイスチャンネル |
| **espeak-ng** | 発音記号への変換基盤 | 手元で動かす NeuTTS |

### API キー {#api-keys}

`~/.hermes/.env` に書き足します。

```bash
# Speech-to-Text — local provider needs NO key at all
# The local engine comes with Hermes; no STT API key is needed.
GROQ_API_KEY=your-key                 # Groq Whisper — fast, free tier (cloud)
VOICE_TOOLS_OPENAI_KEY=your-key       # OpenAI Whisper — paid (cloud)

# Text-to-Speech (optional — Edge TTS and NeuTTS work without any key)
ELEVENLABS_API_KEY=***           # ElevenLabs — premium quality
# VOICE_TOOLS_OPENAI_KEY above also enables OpenAI TTS
```

:::tip
音声モードは、音声認識について **API キーなし**で動きます。お使いの言語に合った手元用のモデル（およそ 35 MB）は、最初に使うときに自動で取得されます。
:::

最初の取得は、ふつう `huggingface.co` から行われます。お使いのネットワークからこのホストにつながらない場合は、Hermes を起動するシェルやサービスで、つながるミラーを環境変数として設定してください。

```bash
HF_ENDPOINT=https://your-hugging-face-mirror.example
HF_HUB_DISABLE_XET=1
```

Xet を無効にしておくと、ミラーを使うときに、Xet が別に持つ CAS のホストで認証に失敗するのを避けられます。モデルが一度キャッシュされたあとは、Hermes はオンラインで版を確かめずに、そのスナップショットを読み込みます。

---

## CLI の音声モード {#cli-voice-mode}

音声モードは、従来の **CLI**（`hermes chat`）と **TUI**（`hermes --tui`）のどちらでも使えます。動きは同じで、スラッシュコマンドも、無音の検出も、幻聴のような文字列を除く仕組みも変わりません。共有のゲートウェイにつながった TUI は、返事が完成してから読み上げます（従来の CLI は最初の 1 文から話し出します）。この読み上げは、`voice.auto_tts` を設定してあれば `/voice on` でオンになり、`/voice tts` で切り替えられます。読み上げの途中で録音キーを押すと、そこで止まります。TUI ではさらに、異常終了時の詳しい記録を `~/.hermes/logs/` へ書き出します。珍しい音声基盤で押しながら話す機能が失敗したとき、黙って消えるのではなく、呼び出しの経路まで含めて報告できます。

### すぐに使い始める {#quick-start}

CLI を起動して音声モードを有効にします。

```bash
hermes                # Start the interactive CLI
```

そのうえで、CLI の中で次のコマンドを使います。

```
/voice          Toggle voice mode on/off
/voice on       Enable voice mode
/voice off      Disable voice mode
/voice tts      Toggle TTS output
/voice status   Show current state
```

### 仕組み {#how-it-works}

1. `hermes` で CLI を起動し、`/voice on` で音声モードを有効にします
2. **Ctrl+B を押す** — 短い音（880Hz）が鳴り、録音が始まります
3. **話す** — 入力の大きさが `● [▁▂▃▅▇▇▅▂] ❯` のように表示されます
4. **話し終える** — 3秒間の無音で、録音が自動的に止まります
5. **2回の音**（660Hz）が鳴り、録音の終了を知らせます
6. 音声が Whisper で文字に起こされ、エージェントへ送られます
7. TTS が有効なら、エージェントの返事が読み上げられます
8. 録音が**自動で再開**します。キーを押さずにそのまま話せます

この繰り返しは、録音中に **Ctrl+B** を押す（続けて録音する状態を抜けます）か、3回続けて発話が検出されないまで続きます。

:::tip
録音に使うキーは、`~/.hermes/config.yaml` の `voice.record_key` で変えられます（既定は `ctrl+b`）。
:::

### マイクとスピーカーを選ぶ {#choosing-the-microphone-and-speaker}

音声モードは、既定ではシステムの標準の入力装置と出力装置を使います。別のものを選ぶには、`/voice status` を実行します。使用中の装置が表示され、すべての音声装置が番号付きで一覧になります。そのうえで、`~/.hermes/config.yaml` にどちらかの装置、または両方を設定します。

```yaml
voice:
  input_device: "USB Microphone"   # device number, or part of its name; null = system default
  output_device: 3                 # used for beeps, the thinking sound and spoken replies
```

この設定は、従来の CLI、TUI、デスクトップの音声の取り込み（音声入力と Voice Chat）で、押しながら話す録音、読み上げ中の割り込みの聞き取り、全二重の聞き取りに効きます。デスクトップでは、`input_device` は、ブラウザが一覧に出す装置と、ID の完全一致か名前の一部で照合されます。`/voice status` に出る数字の装置 ID が使えるのは、CLI と TUI だけです。つながっていないマイクを指定している場合は、知らせを出したうえで、システムの標準の装置に戻ります。Linux でシステムの標準が仮想の装置になっている場合は、この設定をしてください。アプリは仮想の出力先のモニターからは録音できず、無音しか聞き取れないためです。どれも装置本来のサンプルレートで録音するので、16 kHz を受け付けないマイクでも動きます。設定した名前に合う装置がなければ、`/voice status` に `NOT FOUND` と理由が表示されます。ウェイクワードには、専用の `wake_word.input_device` があります。macOS では、Hermes は `afplay` で音を鳴らします（PortAudio で出力すると、メディアライブラリの許可を求める画面が出るためです）。そのため `output_device` は録音にしか効きません。それ以外の環境では、MP3/OGG の返事を ffmpeg でデコードするので、選んだスピーカーから再生されます。

### CLI で使う Grok Voice {#grok-voice-in-the-cli}

`voice.voice_chat_mode: grok-live` にすると、従来の CLI（`hermes chat`）の `/voice on` は、押しながら話す機能の代わりに、xAI の Grok Voice とのライブ通話を開きます。エンジンも人格も引き継ぎ用のツールも、[デスクトップのライブエンジン](#desktop-live-voice-engines-gpt-live-grok-voice-gemini-live-elevenlabs-realtime)と同じです。会話そのもの（あいさつ、お礼、「聞こえてる?」、進行中の作業の様子）は Grok が受け持ちます。質問や依頼はどれも、開いているセッションでの通常の Hermes のターンになり（そのツール、承認、記憶を使います）、Hermes の答えが一語一句そのまま読み上げられます。話した言葉（`🎙`）と音声側の発言（`🔊`）は、その場で表示されます。

```yaml
voice:
  voice_chat_mode: grok-live   # auto stays on push-to-talk in the CLI
  grok_live:
    voice: ara                 # ara | eve | rex | sal | leo
    full_duplex: false         # true = mic stays hot while it speaks (wear headphones)
    idle_pause_seconds: 120    # pause listening after this much silence (0 = never)
```

使うには、xAI の認証情報（`XAI_API_KEY`、`hermes auth add xai`、または `voice.grok_live.api_key`）と、追加機能の `voice`（sounddevice、numpy、websockets）が必要です。聞き取りは続いたままになります。**Ctrl+B** で一時停止と再開ができ（読み上げも文の途中で止まります）、何も動いていない通話で Ctrl+C を押すと通話が終わり、止めるための言葉を言うと音声会話が終わります。通話につながらないとき（認証情報がない、キーが拒否された）は、理由を伝えたうえで、押しながら話す方式に戻ります。`auto` では、CLI は押しながら話す方式のままです。更新しただけで従量課金のライブ通話が動き出すことがないようにするためです。TUI（`hermes --tui`）も、押しながら話す方式のままです。

### 返事のしかたの指示 {#response-guidance}

返事が読まれるのではなく聞かれる場合、Hermes はそのメッセージだけに短い注記を添え、声に出して答えるときのように返すようモデルに伝えます。内容は、短い文で 1〜3 文にする、マークダウン・箇条書き・表・コードブロックを使わない、数値はそれぞれ 1 つの単位系で 1 回だけ言う、URL を読み上げない（長い内容は「詳しくはチャットにあります」とする）、これからすることを予告しない（待ち時間は音声での受け答えがすでに補っています）、答えから話し出す、というものです。対象は次のとおりです。

- CLI、TUI、デスクトップの音声会話で、声で話したターン
- 返事が音声で送られるメッセージアプリのチャット（`/voice tts`、ボイスメッセージに対する `/voice on`、またはチャットに `/voice` のモードが設定されていないときの `voice.auto_tts`）

文字で入力したターンと、テキストだけのチャットは変わりません。注記はシステムプロンプトではなく利用者のメッセージに添えられるので、プロンプトキャッシュには影響しません。音声入力を文字入力と同じように扱いたい場合は、注記をオフにします。

```yaml
voice:
  concise_responses: false
```

音声認識、言語のヒント、編集できる文字起こし、TTS、ツールの利用、`auxiliary.voice_chat` のモデルの経路、会話の履歴は、これによって変わりません。

デスクトップの音声会話で、モデルが何も言わないうちに黙ってしまうと（ツールが動き出したとき、またはおよそ 0.7 秒たったとき）、Hermes 自身が短い一言（"Checking that now."、"Working on it."、"One moment."）を話すので、聞こえていることが分かります。この一言は、会話の開始時に（TTS の提供元や声を変えたあとにも）設定中の TTS の声で作っておくので、合成を待たずにすぐ再生されます。一言の言語は、アプリの表示言語にかかわらず、あなたが話している言語に合わせます（アプリの対応言語とイタリア語が対象です）。話すのは 1 ターンに 1 回までで、モデルが話し出したあとには決して入りません。その一言のあと、返事がないままツールが 4 秒を超えて動き続けると、何をしているかを伝える短い途中経過（"Searching the web."、"Reading that page."、"Running a command."、"Still working on it."）が、最大で 10 秒に 1 回入ります。話しかければ、ほかの返事と同じように止まります。長い答えは全部は読み上げられません。Voice Chat は最初のおよそ 60 語（箇条書きなら前置きと最初の項目、表やコードなら前置き）を話し、そのあと "The full answer is in the chat." と言います。ライブエンジンも同じように区切り、最後は音声側が 1〜2 文で締めくくります（「あと 3 つあります。比較の全体はチャットにあります」）。ターンの実行中に話しかけても、その作業は無駄になりません。ついでの質問（「12 の 2 乗は?」）や「調子はどう?」は、実行中のターンに注記として渡され、エージェントは短い 1 文で答えて作業を続けます。ターンを中断するのは、取り消しの言葉（"stop"、"cancel that"、"never mind"）だけです。エージェントの実行基盤が出す状態の行（"Operation interrupted: …"）が読み上げられることはありません。読み上げに失敗したとき（たとえば TTS の提供元がキーを拒否したとき）は、音声の表示欄にその旨（"Can't speak replies: ElevenLabs rejected the key."）が出て、返事はテキストとしてチャットに残ります。

### 音声での話し方の指示 {#voice-instructions}

すべての音声会話で Hermes にどう話してほしいかを、自分の言葉で伝えられます。この指示は、声で話した各ターンに添えられます（上の「返事のしかたの指示」のあとに入るので、食い違うときはこちらが優先されます）。また、すべてのライブエンジン（GPT-Live、Grok Voice、Gemini Live、ElevenLabs Realtime）の人格にも加えられます。文字で入力したメッセージには渡されません。

```yaml
voice:
  instructions: "I speak English, sometimes Indonesian. Always reply in English."
```

答えに使う言語、どこまで詳しく読み上げてほしいか、名前の読み方などを書くのに使ってください。`voice.instructions` は `concise_responses: false` でも有効です。`voice.gpt_live.instructions`、`voice.grok_live.instructions`、`voice.gemini_live.instructions`、`voice.elevenlabs_live.instructions` は、エンジンごとの追加分として引き続き使えます。デスクトップアプリでは、どちらの設定も **Settings → Voice → Conversation** にあります。

### 無音の検出 {#silence-detection}

2段階の判定で、話し終わりを見分けます。

1. **発話の確認** — RMS のしきい値（200）を超える音が 0.3 秒以上続くのを待ちます。音節のあいだの短い落ち込みは無視します
2. **終わりの判定** — 発話が確認できたあと、3.0 秒の無音が続いた時点で処理に移ります

まったく発話が検出されない場合は、15 秒で録音が自動的に止まります。

`silence_threshold` と `silence_duration` はどちらも `config.yaml` で変えられます。録音の開始・終了の音は `voice.beep_enabled: false` で消せます。

### 声で音声チャットを終える {#ending-a-voice-chat-by-voice}

**「stop」**とだけ言うと、手を使わずに音声での会話を終えられます。一致の判定はあえて厳しくしてあり、発話全体（大文字小文字は区別せず、前後の句読点は無視）が設定した言葉と一致する必要があります。そのため「stop doing that and try X instead」のような文は、これまでどおりエージェントに届きます。言葉の一覧は `config.yaml` の `voice.stop_phrases` で変えられます（例: `["stop", "goodbye hermes"]`）。`[]` にすると無効になります。言葉はどの言語でもかまいません（例: `stt.language: ru` と合わせて `["отбой", "стоп"]`）。デスクトップアプリも同じ一覧に従います。`voice.stop_phrases` を既定のままにしているあいだは、英語の言い回しもいくつか追加で受け付けます（「goodbye」「never mind」「cancel」など）。一覧を自分で書き換えると、それらは置き換えられます。音声チャットは、無音の周期が3回続いた場合（発話が検出されない場合）にも自動で終わります。

音声チャット中に終了の言葉だけを**入力した**場合も、どの画面（CLI、TUI、デスクトップ）でも同じ扱いになります。そのメッセージはエージェントへ送られず、音声チャットを終わらせます。音声チャットの外で入力した「stop」は、ふつうのメッセージです。

### 部屋の雑音はターンになりません {#room-noise-is-not-a-turn}

Whisper やクラウドの音声認識エンジンは、誰も話していない録音に対しても、文章を書き出してしまうことがよくあります。手を使わずに話せるようマイクが開いているとき（デスクトップの Voice Chat、CLI と TUI の音声モード、Discord のボイスチャンネル）、Hermes はまず、手元用のエンジンに付属する発話の検出器で録音を確かめます。これは、どのエンジンが文字起こしをする場合でも同じです。話し声の入っていない録音は破棄され、Hermes はそのまま聞き取りを続けます。設定は何も要りません。検出器（およそ 6 MB）と、マシンに入っていなければ `ffmpeg` も、最初に必要になったときに裏側で取得されます。ただし、話し相手のエージェントで `security.allow_lazy_installs` がオフになっている場合は取得されません。

- 録音が破棄されるのは、「誰も話していない」とはっきり判定されたときだけです。検出器がない場合や、2 秒以内に判定できない場合は、いつもどおり文字起こしされます。
- 自分で終わらせたターン（録音キー、Voice Chat のボタン、ミュート）は、必ず文字起こしされます。音声入力、ボイスメモ、音声ファイルも同じです。
- テレビの音声やほかの人の話し声も話し声なので、ターンになることがあります。部屋を離れるときは、マイクをミュートにするか、通話を終えてください。

### その場で文字起こし（逐次の音声認識） {#live-transcription-streaming-stt}

`stt.streaming: true` にすると、話し終えてからではなく、話しているあいだに文字起こしが進みます。話している途中の文字が見えるようになり（従来の CLI と TUI では入力欄のプレースホルダーに、Desktop では音声入力の小さな表示に出ます）、ファイルを丸ごと送り終えるのを待たずに、話し終えた時点で文字起こしができあがります。

```yaml
stt:
  provider: openai        # or xai, elevenlabs
  streaming: true
  openai:
    streaming_model: gpt-live-transcribe   # the default; the one OpenAI model that streams text mid-utterance
```

| 提供元 | 逐次の接続先 | 補足 |
|---|---|---|
| `openai` | Realtime の文字起こしセッション | 自分の `OPENAI_API_KEY` が必要です。Nous が管理する音声のゲートウェイは、ファイルの文字起こしにしか対応していません |
| `xai` | `wss://api.x.ai/v1/stt` | `XAI_API_KEY` が必要です（逐次の音声認識では、Grok の OAuth ログインは使いません） |
| `elevenlabs` | Scribe v2 realtime | `ELEVENLABS_API_KEY` |
| プラグイン | `TranscriptionProvider.streaming_capable` | プラグインは `open_stream_session()` で対応を表明します |

その場での文字起こしが使えるのは、CLI と TUI の音声モード、Desktop の音声入力です。ローカルの文字起こし、Groq、Mistral、DeepInfra、Gemini は、これまでどおりファイルを送る方法を使います。逐次のセッションを開けなかったり、録音の途中で失敗したりした場合は、Hermes がいつもどおり録音を文字起こしします。そのため、この設定を有効にしても、録った音声が失われることはありません。

**デスクトップの Voice Chat** は、`stt.streaming` がなくても独自に逐次処理を行います。`voice.streaming_stt`（既定は `auto`）は、上の STT の提供元に逐次の接続と認証情報があれば、声で話した各ターンを逐次送ります。そのため、話し終わるころには文字起こしができています。`on` にすると音声入力も逐次になり、`off` にすると Voice Chat は録音した音声を送る方法に戻ります。逐次処理のあいだ、話し終わりとみなすまでの待ち時間は、その場の文字起こしに合わせて変わります。話した内容が言い終わったように読めるとき（文末の句読点、質問、命令）は `voice.endpoint_ms`（既定は `600`）、言いよどんでいるとき（"and"、"um"、"the"、または単独の "stop"）は最長で `voice.endpoint_max_ms`（既定は `1400`）です。`voice.silence_duration` を変更してある場合は、これまでどおりその固定の待ち時間になります。止めるための言葉でチャットが終わるのは、そのあとに何も続かないときだけです。"Stop. Actually, what time is it in Tokyo?" と言えば、返事を中断して新しい質問をします。

**話している最中の言葉の表示（デスクトップ）。** Voice Chat、ライブ通話、音声入力では、話している内容がその場で、音声の操作ボタンの上に控えめな斜体で表示されます。横にはマイクの小さな波形も出ます。この言葉は表示だけのものです。エージェントに届く文字起こしは表示がないときと同じで、メッセージ（または通話の "You said" の行）がチャットに現れた瞬間に消えます。表示の元になるのは次のとおりです。ライブエンジンでは、エンジン自身の文字起こしを使います（GPT-Live と Grok は話している最中に届きます。Gemini Live は話し終わってから文字起こしを送るので、話している間は波形を表示します）。Voice Chat と逐次の音声入力では、上の STT の接続を使います。逐次の接続がない提供元では、それまでに話した内容をホストがおよそ 0.7 秒ごとに文字起こしし直します。この文字起こしのやり直しは、`voice.streaming_stt` が `off` でないかぎり、ローカルの Whisper（`local`、`local_command`）ではオンです（かかるのは CPU だけで、7〜13 秒の文なら最終的な文字起こしのおよそ 4〜8 倍の CPU を使います）。有料の一括処理の API では、やり直すたびに音声の分が改めて請求されます（最終的な文字起こしの分数のおよそ 2〜4 倍）。そのため、逐次処理を自分で有効にしたとき（`voice.streaming_stt: on`、音声入力なら `stt.streaming: true`）だけ動きます。

### 逐次読み上げ {#streaming-tts}

TTS が有効なとき、エージェントは文章を生成しながら**一文ずつ**返事を読み上げます。返事が出そろうのを待つ必要はありません。これは**すべての TTS 提供元**で動きます。

1. 文字の断片をためて、まとまった文（最短 20 文字）にします
2. Markdown の記法、絵文字、`<think>` のかたまりを取り除きます
3. 文ごとにその場で音を鳴らします。分割した PCM を扱える提供元（ElevenLabs、OpenAI）は生の音声をそのまま流し、最初の一語までがいちばん短くなります。それ以外の提供元（既定の Edge を含む）は、文ができあがるたびに合成して鳴らします

同じ流れが、従来の CLI、TUI、デスクトップアプリで動きます。デスクトップの音声会話では、モデルが返事を生成するそばから、その文章が返事ごとの読み上げ用 WebSocket へ**そのまま**流し込まれます。読み上げが生成に重なり、返事ごとに1つの接続と1つの音声の時計だけで進むので、文ごとに接続が途切れることはありません。

### デスクトップから離れた場所へつなぐ場合: クライアント直結の音声（経由地を最も少なくする道） {#desktop-remote-client-direct-voice-lowest-hop-path}

Hermes Desktop が**離れた場所のマシン**につながっているとき、音声をマシン経由で中継する必要はまったくありません。音声セッションの開始時に、デスクトップは認証済みの REST の窓口（`GET /api/audio/voice-config`）を通じて、いま使っているエージェントの STT/TTS 設定（提供元、モデル、言語や声、資格情報）をマシンから受け取り、そのうえで提供元を**直接**呼びます。

- **口述筆記・音声入力:** マイクの録音はデスクトップからエージェントの STT 提供元へ直接届きます。出来上がった*文字*は、プロンプトとしてマシンへ送られます。Voice Chat の録音はマシンにも送られますが、[誰かが話したかどうか](#room-noise-is-not-a-turn)を確かめるためだけに使われます。接続が遅くても、話した言葉がそれを待つことはありません。
- **読み上げの返事:** 返事の文章はチャット用の接続を通じてすでにデスクトップへ流れているので、デスクトップはエージェントの TTS 提供元で手元で合成して鳴らします。マシンとの接続に、読み上げの返事の音声が乗ることはありません。

クライアント側で設定するものはありません。提供元とキーについては、話し相手になっているエージェントが唯一の正本で、マシンが自分で処理した場合とまったく同じです。キーはセッションのあいだだけデスクトップのメモリに置かれ、クライアントのディスクへ書かれることはありません。

マシン上でしか動けない提供元（ローカルの文字起こし、`edge` の TTS、コマンド型の提供元、プラグイン）は、自動的に中継の道（`/api/audio/transcribe` と読み上げ用の WebSocket）に戻ります。この窓口を持たない古い基盤も同様です。Webapp（デスクトップの画面をブラウザで開いたもの）は、常に中継を使います。ブラウザのタブからは、オリジンをまたぐリクエストを受け付けない提供元（Nous が管理する音声など）を呼べないうえ、キーもホスト側に置いたままになるからです。すべての提供元で中継を使わせたい場合は、**Settings → Voice → Conversation → Call Voice Providers Directly** をオフにするか、次のように設定します。

```yaml
voice:
  client_direct: false
```

クライアント直結に対応している通信の形は、OpenAI（Nous が管理する音声を含む）、Groq、Mistral、DeepInfra の OpenAI 互換の形、xAI Grok の STT、そして ElevenLabs の STT と TTS です。OAuth で設定した xAI は中継のままになります（OAuth の認証情報はサーバー側で更新されるためです）。

### デスクトップ: ライブ音声エンジン（GPT-Live、Grok Voice、Gemini Live、ElevenLabs Realtime） {#desktop-live-voice-engines-gpt-live-grok-voice-gemini-live-elevenlabs-realtime}

上で説明した処理をつなげる流れは、デスクトップの音声会話を組み立てる方法の 1 つです。ほかの方法では、STT → ターン → TTS というつながり全体を、**音声から音声へ直接やりとりする全二重のモデル 1 つ**（「口」）に置き換え、Hermes は「頭脳」のままでいます。ライブモデルは話しながら聞き、割り込みや周りの雑音も自分でさばきます。こちらが話している間は静かにしていて（「うんうん」といった相づちは打たず、文の途中で間が空いても依頼の終わりとは見なしません）、受け持つのは会話そのものだけです。具体的には、あいさつ、お礼、「聞こえてる?」、「どこまで進んだ?」（別の作業を始めず、作業の進み具合から答えます）、どの依頼のことかの確認です。質問や依頼（事実、計算、すでに話したことへの続きの質問、ツールやファイル、アカウント、アプリ、記憶、最新の情報が必要なこと、作業の開始や方向づけ）はどれも Hermes に*任せる*ので、1 つの頭脳が自分の記憶とツールを使って答えます。待っている間は、すぐに返る受け答えが間をつなぎます。Hermes はいつもどおり答えます。セッションで選んでいるモデルとプロバイダー、すべてのツール、記憶、承認を使います。

| エンジン | `voice_chat_mode` | 必要なもの | Hermes の答えの読み上げ方 |
|---|---|---|---|
| OpenAI GPT-Live（Nous のクレジットでは `gpt-live-1.2`、キーでは `gpt-live-1.1`、WebRTC） | `gpt-live` | ChatGPT へのサインイン（`hermes auth add openai-codex`）か OpenAI の API キー（`OPENAI_API_KEY` / `VOICE_TOOLS_OPENAI_KEY` / `voice.gpt_live.api_key`）、またはその両方。もしくは有料の Nous アカウント | 音声側が話します。Hermes の言い回し、名前、数値を保つよう指示されています。ChatGPT ではプランの音声の利用枠、キーでは 1 分あたり $0.05、Nous のクレジットでは秒単位で請求されます |
| xAI Grok Voice（`wss://api.x.ai/v1/realtime`） | `grok-live` | SuperGrok / X Premium+ へのサインイン（`hermes auth add xai-oauth`）、`XAI_API_KEY`、または `voice.grok_live.api_key` | 届いた順に、一語一句そのまま読み上げます |
| Google Gemini Live（制限付きの WebSocket） | `gemini-live` | `GEMINI_API_KEY` / `GOOGLE_API_KEY` / `voice.gemini_live.api_key` | 音声側が話します。一語一句そのまま言うよう指示されています |
| ElevenLabs Realtime（`wss://api.elevenlabs.io/v1/convai/realtime`、OpenAI Realtime プロトコル） | `elevenlabs-live` | `ELEVENLABS_API_KEY`（ElevenLabs の TTS/STT が使うキー）または `voice.elevenlabs_live.api_key` | 各文を一語一句そのまま言うよう音声側に求めます。1 分あたり $0.08 とモデルのトークン代がかかり、ElevenLabs のプランのクレジットから支払われます。通話は ElevenLabs の 1 セッション 10 分の上限で終わり、その知らせに **Call again** が表示されます |

```yaml
voice:
  voice_chat_mode: auto         # auto (new installs) | chained | gpt-live | grok-live | gemini-live | elevenlabs-live
  greeting: true                # the voice says "Hey, what can I do?" when a call connects
  gpt_live:
    auth: auto                  # auto (ChatGPT sign-in, then the API key, then a paid Nous account last) | subscription | api_key | nous
    model: ""                   # unset: gpt-live-1.2 on Nous credits, gpt-live-1.1 on an OpenAI key; a set model
                                #   (gpt-live-1.2 | gpt-live-1.1 | gpt-live-1, deprecated) applies to both; a
                                #   ChatGPT sign-in always runs gpt-live-1.1-codex
    voice: cedar                # cedar, marin, quartz, ripple, vesper, willow, stone, gleam, meridian, …
    instructions: ""            # optional extra persona sentences (tone, pace, language)
  grok_live:
    auth: auto                  # auto (SuperGrok / X Premium+ sign-in first, then the API key) | subscription | api_key
    model: grok-voice-latest
    voice: ara                  # ara, eve, rex, sal, leo
    instructions: ""
  gemini_live:
    model: gemini-3.8-live      # any bidiGenerateContent model your key lists
    voice: Kore                 # Kore, Laomedeia, Puck, Charon, Aoede, …
    instructions: ""
    google_search: false        # let Gemini ground answers itself instead of asking Hermes
    turn_detection: balanced    # patient | balanced | snappy
  elevenlabs_live:
    model: eleven_realtime_v1_mini  # eleven_realtime_v1_mini (fastest) | eleven_realtime_v1_max (reasons first)
    voice: brian                # an ElevenLabs Realtime voice name
    instructions: ""
```

`auto` は、GPT-Live、Grok Voice、Gemini Live の順に見て、**話している相手のプロファイルで**キーが見つかった最初のエンジンを使います。どれも見つからなければ、処理をつなげるモードに戻ります。有料の利用権がある Nous アカウントにサインインすると GPT-Live が使えるようになるので、ChatGPT へのサインインも OpenAI のキーもない場合（または、それらで通話を受けられない場合）、`auto` は Nous のクレジットで GPT-Live を使います。Nous にサインインすると、文字起こしと読み上げの既定が Nous になるのと同じです。ElevenLabs Realtime が `auto` で選ばれることはありません（読み上げのためだけに ElevenLabs のキーを持っているプロファイルが多いためです）。使うときは明示的に選んでください。新しく導入した場合の既定は `auto` です。エンジンを一度も選んでいない既存の設定は、更新時に `chained` に固定されるので、頼んでいないのにライブ音声モデルの課金が始まることはありません。入力欄の音声メニューには、すべてのエンジンと、`auto` ならどれを選ぶかが表示され、キーのないものは灰色になります。Settings → Voice → **Call Type** も同じ切り替えです。デザインが新しくなった Desktop と Webapp では、**Call Type** の下の行に、通話ボタンで何が始まるかが表示されます。エンジンの **Set up** を選ぶと、通話の種類を変えずに、そのエンジンのアカウント、モデル、声、指示を確認できます。設定済みのエンジンは自動で開き、音声の設定を検索すると、その設定があるエンジンが開きます。明示的に選んだエンジンにキーがないときは、知らせを出したうえで、処理をつなげるモードに戻ります。キーがあっても、提供元が受け付けるとは限りません。`auto` で選ばれたエンジンがセッションを拒んだとき（キーの拒否、利用権のないアカウント、提供元の障害）、その通話はキーのある次のエンジンへ、それもなければ処理をつなげるモードへ移り、どのエンジンをなぜ使ったかが 1 回知らされます。自分で明示的に選んだエンジンが入れ替わることはありません。失敗したときは、提供元が示した理由とともに知らされます。

Grok Voice、Gemini Live、ElevenLabs Realtime は、自分の xAI、Google、ElevenLabs のアカウントで動きます。GPT-Live は、自分の ChatGPT へのサインインか OpenAI のキー、または有料の Nous アカウントのクレジットで動きます（[Nous のクレジットで使う GPT-Live](#gpt-live-on-nous-credits)を参照）。処理をつなげる流れは、Nous だけで動きます（Nous が管理する文字起こしと読み上げを使います）。音声メニューでは、認証情報のないエンジンに、その提供元のキーの位置で **Settings → Providers → API keys** を開く行が付きます。GPT-Live と Grok Voice には、サインインの行も付きます。

#### サブスクリプションか API キーか {#subscription-or-api-key}

GPT-Live と Grok Voice は、個人向けサブスクリプションへのサインイン（GPT-Live は ChatGPT、Grok Voice は `hermes auth add xai-oauth` で使う SuperGrok / X Premium+）でも、自分の API キーでも動きます。どちらを使うかは、エンジンごとに `voice.gpt_live.auth` と `voice.grok_live.auth` で選びます。

| `auth` | 使うもの | 認証情報で通話を受けられないとき（拒否、利用枠の使い切り、キーの拒否、サーバーエラー、接続なし） |
|---|---|---|
| `auto`（既定） | 先にサインイン、次に API キー。GPT-Live では最後に有料の Nous アカウント | 通話は次の認証情報（分単位で請求される API キー。GPT-Live ではさらに、秒単位で請求される Nous のクレジット）へ移り、その旨が知らされます |
| `subscription` | サインインだけ | 通話は始まりません。知らせに **Use <vendor> API key** が表示され、選ぶとエンジンが `api_key` に切り替わります |
| `api_key` | API キーだけ（`voice.<engine>.api_key`、なければ環境変数や Keys ページのキー） | 提供元のエラー |
| `nous`（GPT-Live だけ） | Nous のクレジットだけ | gateway が示した理由（下を参照） |

`auth: auto`（既定）では、GPT-Live はまず自分の認証情報を、ChatGPT へのサインイン、OpenAI のキーの順に使い、Nous アカウント（有料の利用権）は最後に使います。先の認証情報で通話を受けられないとき（ChatGPT が拒否した、音声の利用枠を使い切った、OpenAI がキーを拒否した、割り当てがなくなった、サーバーエラー、接続なし）、通話は次の認証情報へ移り、両方の名前と理由が知らされます。そのため、ChatGPT のプランやキーを使っている人は、自分の認証情報が失敗しても、Nous のクレジット（秒単位の請求）で話し続けられます。最後の認証情報である Nous でも通話を受けられなければ、gateway が示した理由とともに通話は失敗します。明示的に選んだものが移ることはありません。`auth: subscription`、`api_key`、`nous` は理由を示して失敗します。`api_key` で OpenAI のキーが拒否された場合も、知らされるだけで、別のものに置き換わることはありません。

デスクトップアプリの **Settings → Voice → Conversation** では、エンジンの選択欄の下に、各ライブエンジンのサインインとキーの状態（接続済みかどうかと、**Sign in** と **Add API key** のボタン）、上で説明した選択、次の通話で使われる認証情報が表示されます。状態を返す API も、エンジンごとに同じ内容（`auth`、`credentials.subscription`、`credentials.api_key`、`source`）を返しますが、認証情報そのものは決して返しません。Gemini Live にはサブスクリプションの選択肢がありません。Live API を含む Google のプランがないためで（ほかのアプリで使える Google AI のプランは、テキストのモデルだけの試験提供です）、必ず Gemini の API キーが必要です。ElevenLabs Realtime も同じく ElevenLabs の API キーだけで動き、そのプランのクレジットに請求されます。

**デスクトップと Hermes は一緒に更新してください。** 音声エンジン、エンジンごとのサインインとキーの行、`auth` の選択は、手元かリモートかにかかわらず、アプリの接続先である Hermes のバックエンドが提供します。バックエンドがアプリより古いと、エンジンの選択欄の下にアカウントの行が出ず、そのバックエンドがまだ知らないエンジン（ElevenLabs Realtime など）を始めることもできません。そのマシンで `hermes update` を実行してください。

仕組み: 提供元のキーがマシンの外に出ることはありません。GPT-Live では、デスクトップからの WebRTC の offer をマシンがセッションと交換します（`POST /api/audio/voice-live/session`）。Grok Voice、Gemini Live、ElevenLabs Realtime では、人格と引き継ぎ用のツール（`ask_hermes`、`steer_hermes`、`cancel_hermes`）を固定した短期間だけ有効なトークンをマシンが発行し、デスクトップがそのトークンで提供元に接続します。音声ボタンにマウスを重ねた時点でトークンを先に取りにいくので、通話はそれを待たずに始まります。任された作業は、それぞれ開いているチャットでの通常のターンになります（吹き出しには話した内容が表示されます。直近の音声のやりとりは、システムプロンプトではなく、ターンごとの注記としてモデルへの入力に添えられるので、返事は読み上げやすい文章になります）。`steer_hermes` は、すでに動いているターンの向きを変えます。音声側は、引き継ぐときに内容を短く言い直して受け答えし（"I'll grab the top three stories from Hacker News."）、Hermes が作業している間も会話を続けます。雑談は自分で受け持ち、ついでの質問は、その作業を止めたりやり直したりせずに Hermes へ渡します（音声側は受け答えだけをします）。GPT-Live では質問が実行中の作業に注記として加わり、Grok Voice、Gemini Live、ElevenLabs Realtime では作業の結果が出た直後に質問します。変更や取り消しは、声に出して確認します。ツールの動きは控えめな文脈として音声側に渡されるので、尋ねれば何が起きているかを教えてくれます。誰も話さないまま作業が 12 秒続くと、その文脈から短い途中経過が 1 回読み上げられます。その後は最大で 20 秒に 1 回で、こちらが話している間には決して入りません。答えは 1 文ずつ流れて返ってきますが、話をさえぎることはありません。こちらが話している間や、いま尋ねたことに音声側が答えている間は、答えの残りは静かになるまで待ちます（その間に新しいことを頼んだ場合は、破棄されます）。通話を切っても、任せたターンは止まりません。チャットの中で最後まで進みます。ターンが止まって質問（確認の質問）をしたり、許可（コマンド、フォルダー、サイトの承認）を求めたりするとき、デスクトップの音声会話では、ライブでも処理をつなげる方式でも、1 回だけ声に出して尋ねます（"Which table should I book? Your options: 1, 7 pm; 2, 8 pm." / "Hermes wants to run …. Should it go ahead? Say yes or no."）。次に話した言葉がその答えになります。選択肢は名前か順番（"the second one"、"option 3"、"the last"）で、承認は "yes / go ahead" か "no / don't" で答えます。画面のカードも、いつもどおり使えます。止めるための言葉を言うと会話が終わります。

ChatGPT のサブスクリプションで使う GPT-Live: OpenAI のキーがない場合、GPT-Live は、そのプロファイルの ChatGPT へのサインイン（ChatGPT のモデルが使うものと同じ）を使い、`gpt-live-1.1-codex`（Codex アプリが送る ID）として動きます。接続には ChatGPT 自身の音声通話用のエンドポイントを使います。音声メニューの "Sign in with ChatGPT" の行から、そのサインインを始められます。`auth: auto` では、OpenAI のキーがあってもサインインのほうを使います。ChatGPT で通話を受けられないとき、つまり拒否されたとき、プランの週ごとの音声の利用枠を使い切ったとき（ChatGPT が 429 "Voice is unavailable until usage resets…" を返します）、エラーになったりつながらなかったりしたときは、キーが（有料の Nous アカウントなら、その次に Nous のクレジットが）引き継ぎます。このエンドポイントには専用の声の一覧（`sol`、`arbor`、`breeze`、`cove`、`ember`、`juniper`、`maple`、`spruce`、`vale`）があります。`cedar` のように API でしか使えない `voice.gpt_live.voice` は指定から外され、ChatGPT の既定の声で話します。状態を返す API は、どの認証情報を使っているかを知らせます（`source`: `voice.gpt_live.api_key`、`OpenAI API key`、`ChatGPT subscription`、`Nous subscription` のいずれか）。

#### Nous のクレジットで使う GPT-Live {#gpt-live-on-nous-credits}

有料の利用権（サブスクリプションか購入したクレジット）がある Nous アカウントにサインインしていると、GPT-Live は Nous のツール gateway（`tool-gateway.<your tool gateway domain>/api/passthrough/openai-live`）を通して動き、Nous のクレジットに秒単位で請求されます。ChatGPT へのサインインも OpenAI のキーも要りません。`voice_chat_mode: auto` と `voice.gpt_live.auth: auto`（どちらも既定）で、ChatGPT へのサインインも OpenAI のキーもない場合は、サインインするとすぐに、通話ボタンで Nous の GPT-Live が始まるようになり、Settings → Voice では GPT-Live に *Ready: signed in to Nous* と表示されます。どちらかがある場合はそちらが先に使われ、それで通話を受けられないときに Nous が引き受けます。自分で選んだものは、そのまま残ります。`chained` に固定した設定、別のエンジン、`auth: subscription`/`api_key` が、サインインによって変わることはありません。無料の Nous アカウントでは使えず、通話ボタンは Voice Chat（Nous の文字起こしと読み上げ）のままです。セッションはキーで開くものと同じ API のセッションで、`voice.gpt_live.model` で別のモデルを指定しないかぎり `gpt-live-1.2` で動きます（`cedar` や `marin` などの API の声、同じ `session.*` のデータチャネルのイベント、クライアントへの委任も同じです）。Nous のログイン情報は、キーと同じようにマシンに残ります。通話を切ると、マイクと音声がすぐに止まり、セッションに終了を伝え、通話を開いたときの Nous のログイン情報を使って gateway に 1 回だけ終了を依頼します（そのため、通話中に Nous アカウントを切り替えても、きちんと終わります）。gateway が確認を返さなかった終了の依頼は、やり直しません。閉じられていないセッションは gateway 自身がおよそ 5 分以内に精算するので、終了の依頼が届かなくても、余分な請求は長くて数分ぶんです。期限の切れた Nous のログインは、通話の開始時に更新されるものとして表示されます（状態の確認で更新されることはありません）。通話はログインを更新し、有料の利用権がないアカウントだと分かれば、その旨を伝えます。クレジットが残っているかぎり、セッションの長さに決まった上限はありませんが、OpenAI は 1 つのセッションを 2 時間で終了します。`gpt-live-1.2` はライブ映像も受け取れますが、Nous の gateway はまだその分を請求できないため、映像を含む通話を拒否します。Hermes の通話は音声だけです。

gateway が通話を拒否したときは、理由が知らされます。**402** は Nous のクレジットがなくなった状態です（補充するか、OpenAI のキーを追加してください）。**403** はアカウントに有料の利用権がない状態です（無料のアカウントでは使えません）。**429** はアカウントで開いているライブ通話が多すぎる状態です。状態を返す API は、`credentials.nous`（有料の Nous アカウントで GPT-Live を動かせること）と、次の通話で使われる場合は `source: "Nous subscription"` を返しますが、トークンは決して返しません。

これらのモードで使えないもの: 文字起こしと読み上げのために Nous が管理する音声の中継（Nous のクレジットで使う GPT-Live は、gateway の専用の経路を使います）、CLI/TUI（`/voice` は処理をつなげる流れのままです）、`tts` ツール（引き続き `tts.provider` を使います）。

### 音声会話のモデル {#voice-chat-model}

話しかけたターンは、文字で入力するときとは別の（たいていはもっと速い）モデルで動かせます。設定するのは補助モデルの `voice_chat` 枠です。Desktop なら Settings → Models → Auxiliary models、ターミナルなら `hermes model` → Auxiliary models、または config.yaml で設定します。

```yaml
auxiliary:
  voice_chat:
    provider: openrouter          # "auto" = the session's model (default)
    model: google/gemini-3-flash-preview   # empty with a provider = that provider's fast model
    reasoning_effort: none        # default: reasoning off on voice turns ("" = the session's)
```

音声のターンでは、既定で推論（reasoning）がオフになります。枠を `auto` のままにして、セッションのモデルが答える場合も同じです。声での返事は、じっくり考えることより速さのほうが大切だからです。推論をオフにできないモデル（gpt-6-astra、思考が必須の Claude、カタログで必須と示されている経路）では、代わりに受け付けられる最も低いレベルが使われます。実行時にオフの指定を拒んだ経路は記録され、次の音声のターンではそれを踏まえて動きます。GPT-Live、Grok Voice、Gemini Live が作業を Hermes に渡すと、その作業は同じ推論の強さで、セッション自身のモデルを使って動きます（音声会話用のモデルは決して使いません）。次に文字で入力したターンでは、またセッションの推論の強さが送られます。

その代わりにかかる費用もあります。Anthropic のネイティブ API では、思考の設定が違う音声のターンと文字入力のターンが別々のメッセージキャッシュの名前空間を使うため、切り替えるたびに会話の先頭部分を書き直します。好きなレベルを指定することもできます。`""` にすると、音声のターンと任せた作業でもセッションの思考の設定を引き継ぎます（キャッシュの名前空間は 1 つになりますが、返事は遅くなります）。

この設定は、処理をつなげる方式のすべての音声ターンに効きます。CLI と TUI の音声モード、Desktop の音声会話、メッセージングプラットフォームのボイスメモが対象です。音声のターンでもツールはすべて使えます。変わるのは答えるモデルだけです。次に文字で送ったメッセージはセッションのモデルに戻り、ターンのあとのメモリやスキルの見直しもセッションのモデルで動きます。使用量は `voice_chat` タスクとして記録されるので、セッションのモデルは選んだものから変わりません。

音声のモデルのせいで会話の圧縮（compaction）が起きることはありません。会話がすでにそのモデルのコンテキストウィンドウより大きいときは、そのターンだけセッションのモデルで動き、その旨が1回だけ知らされます。ライブ音声エンジンはこの枠を使いません。ライブ音声エンジンでは音声の層そのものがすでに速いモデルで、実際の作業はセッションのモデルに任せているからです。

### 割り込み {#barge-in}

エージェントの応答中、どの時点でも割り込めます。話し終えた瞬間から返事の再生が終わるまで、マイクは開いたままです（同時に双方向）。

- **考えている最中に口を挟む** — 続けて話す音声モードでは、LLM が生成しているあいだ（まだ音が鳴っていないあいだ）に話すと、進行中の応答が中断され、割り込んだ内容が次のメッセージになります。実行中の応答に文字を打ち込んだときと同じです。
- **かぶせて話す** — エージェントの返事が鳴っているあいだに話すと、話し始めた瞬間に再生が止まり、話した内容が送られます。検出の仕組みは、応答の始まりにある*静かな部屋*を基準に雑音の水準を測ります（再生中の音を基準にはしません）。そのためスピーカーの音に耳をふさがれることがなく、ふつうの話し声で確実に反応します。
- **文字を打つ、または録音キーを押す** — 新しいメッセージを送るか、押しながら話すキーを押すと、どの画面でも再生がすぐ止まります。
- **「stop」と言う** — 終了の言葉は両方の段階で効きます。生成中なら応答を中断したうえで音声チャットを終わらせ、再生中なら読み上げを止めて会話を終わらせます。

調整（config.yaml）: `voice.barge_in: false` で無効になります。`voice.barge_in_threshold_multiplier`（既定は `3.0`）は、静かな部屋の水準に対する発話の反応しやすさを決めます。値を小さくするほど敏感になります。デスクトップアプリは再生中の反応のしきい値にもこの値を掛けるので、音の小さい Bluetooth ヘッドセットで返事をさえぎれない場合は、たとえば `1.5` にできます。`voice.barge_in_grace_seconds`（既定は `0.5`）は、再生が始まった直後の誤反応を抑えます。`HERMES_VOICE_DEBUG=1` を設定すると、ブロックごとの発話検出の診断（測った基準値、RMS、反応の判断）が標準エラー出力へ流れ、その場で調整できます。

エージェントは割り込まれたことを**理解します**。次のメッセージに、読み上げていた返事が途中で切れたという短い注記が付くので、何も知らないまま進むのではなく、自然に反応したり（「失礼な！」）、続きから話し直したりできます。

### 幻聴のような文字列を除く仕組み {#hallucination-filter}

Whisper は、無音や周囲の雑音から、ありもしない文章（「Thank you for watching」「Subscribe」など）を作ってしまうことがあります。エージェントは、複数の言語にまたがる既知の 26 の言い回しと、繰り返しの変種を捉える正規表現で、これらを取り除きます。

---

## ゲートウェイ経由の音声返信（Telegram と Discord） {#gateway-voice-reply-telegram--discord}

メッセージ用のボットをまだ用意していない場合は、それぞれの手引きをご覧ください。
- [Telegram の設定手引き](/hermes/docs/user-guide/messaging/telegram/)
- [Discord の設定手引き](/hermes/docs/user-guide/messaging/discord/)

ゲートウェイを起動して、メッセージのサービスにつなぎます。

```bash
hermes gateway        # Start the gateway (connects to configured platforms)
hermes gateway setup  # Interactive setup wizard for first-time configuration
```

### Discord: チャンネルと DM {#discord-channels-vs-dms}

ボットは Discord で2つのやりとりの形に対応します。

| 形 | 話しかけ方 | メンションの要否 | 準備 |
|------|------------|-----------------|-------|
| **ダイレクトメッセージ（DM）** | ボットのプロフィールを開いて「メッセージ」 | 不要 | そのまま使えます |
| **サーバーのチャンネル** | ボットがいるテキストチャンネルで入力 | 必要（`@botname`） | ボットをサーバーに招待しておく必要があります |

**DM（個人で使うならこちらがおすすめ）:** ボットとの DM を開いて入力するだけです。@メンションは要りません。音声返信もすべてのコマンドも、チャンネルと同じように動きます。

**サーバーのチャンネル:** ボットは @メンションされたときだけ返事をします（例: `@hermesbyt4 hello`）。メンションの候補からは、同じ名前のロールではなく、**ボットのユーザー**を選んでください。

:::tip
サーバーのチャンネルでメンションを不要にするには、`~/.hermes/.env` に次を書き足します。
```bash
DISCORD_REQUIRE_MENTION=false
```
あるいは、特定のチャンネルだけメンションなしで返事をするように設定します。
```bash
DISCORD_FREE_RESPONSE_CHANNELS=123456789,987654321
```
:::

### コマンド {#commands}

次は Telegram と Discord（DM とテキストチャンネル）の両方で使えます。

```
/voice          Toggle voice mode on/off
/voice on       Voice replies only when you send a voice message
/voice tts      Voice replies for ALL messages
/voice off      Disable voice replies
/voice status   Show current setting
```

### 動作の種類 {#modes}

| 種類 | コマンド | 動き |
|------|---------|----------|
| `off` | `/voice off` | 文字のみ（既定） |
| `voice_only` | `/voice on` | 音声メッセージを送ったときだけ、返事を読み上げます |
| `all` | `/voice tts` | すべてのメッセージに対して返事を読み上げます |

音声モードの設定は、ゲートウェイを再起動しても引き継がれます。

### 送り先ごとの届き方 {#platform-delivery}

| 送り先 | 形式 | 備考 |
|----------|--------|-------|
| **Telegram** | 音声メッセージの吹き出し（Opus/OGG） | チャットの中でそのまま再生できます。必要に応じて ffmpeg が MP3 → Opus に変換します |
| **Discord** | 標準の音声メッセージの吹き出し（Opus/OGG） | 人が送った音声メッセージと同じように再生できます。吹き出しの API が失敗した場合は、ファイル添付に切り替わります |

---

## Discord のボイスチャンネル {#discord-voice-channels}

いちばん没入感のある音声機能です。ボットが Discord のボイスチャンネルに参加し、話し声を聞き取り、文字に起こし、エージェントで処理し、返事をそのボイスチャンネルで読み上げます。

### 準備 {#setup}

#### 1. Discord ボットの権限 {#1-discord-bot-permissions}

文字のやりとり用に Discord のボットをすでに用意してある場合（[Discord の設定手引き](/hermes/docs/user-guide/messaging/discord/)を参照）、音声の権限を追加する必要があります。

[Discord Developer Portal](https://discord.com/developers/applications) を開き、自分のアプリケーション → **Installation** → **Default Install Settings** → **Guild Install** と進みます。

**いまの文字用の権限に、次を追加します。**

| 権限 | 役割 | 必要か |
|-----------|---------|----------|
| **Connect** | ボイスチャンネルに参加する | 必要 |
| **Speak** | ボイスチャンネルで TTS の音声を鳴らす | 必要 |
| **Use Voice Activity** | 発話しているかどうかを検出する | 推奨 |

**更新後の権限の数値:**

| 段階 | 数値 | 含まれるもの |
|-------|---------|----------------|
| 文字のみ | `309237763136` | View Channels、Send Messages、Read History、Embeds、Attachments、Threads、Reactions、Create Public Threads |
| 文字 + 音声 | `309240908864` | 上記すべて + Connect、Speak |

更新した権限の URL で**ボットを招待し直します**。

```
https://discord.com/oauth2/authorize?client_id=YOUR_APP_ID&scope=bot+applications.commands&permissions=309240908864
```

`YOUR_APP_ID` は、Developer Portal で確認できる自分の Application ID に置き換えます。

:::warning
すでに参加しているサーバーにボットを招待し直すと、ボットが外れることなく権限だけが更新されます。データも設定も失われません。
:::

#### 2. 特権が要るゲートウェイインテント {#2-privileged-gateway-intents}

[Developer Portal](https://discord.com/developers/applications) を開き、自分のアプリケーション → **Bot** → **Privileged Gateway Intents** で、3つすべてを有効にします。

| インテント | 役割 |
|--------|---------|
| **Presence Intent** | ユーザーがオンラインかどうかを検出する |
| **Server Members Intent** | `DISCORD_ALLOWED_USERS` のユーザー名を数値の ID に対応づける（条件による） |
| **Message Content Intent** | チャンネルの文字メッセージの中身を読む |

**Message Content Intent** は必須です。**Server Members Intent** が必要なのは、`DISCORD_ALLOWED_USERS` にユーザー名を書いている場合だけです。数値のユーザー ID を使っているなら、無効のままで構いません。ボイスチャンネルでの SSRC とユーザー ID の対応づけは、音声用 WebSocket で届く Discord の SPEAKING オペコードから得られるので、Server Members Intent は**必要ありません**。

#### 3. Opus コーデック {#3-opus-codec}

ゲートウェイを動かす機械に、Opus コーデックのライブラリを入れておく必要があります。

```bash
# macOS (Homebrew)
brew install opus

# Ubuntu/Debian
sudo apt install libopus0
```

ボットは、次の場所からコーデックを自動で読み込みます。
- **macOS:** `/opt/homebrew/lib/libopus.dylib`
- **Linux:** `libopus.so.0`

#### 4. 環境変数 {#4-environment-variables}

```bash
# ~/.hermes/.env

# Discord bot (already configured for text)
DISCORD_BOT_TOKEN=your-bot-token
DISCORD_ALLOWED_USERS=your-user-id

# The local engine comes with Hermes; no STT API key is needed.
# GROQ_API_KEY=your-key            # Alternative: cloud-based, fast, free tier

# TTS — optional. Edge TTS and NeuTTS need no key.
# ELEVENLABS_API_KEY=***      # Premium quality
# VOICE_TOOLS_OPENAI_KEY=***  # OpenAI TTS / Whisper
```

### ゲートウェイを起動する {#start-the-gateway}

```bash
hermes gateway        # Start with existing configuration
```

数秒のうちに、ボットが Discord でオンラインになります。

### コマンド {#commands}

ボットがいる Discord のテキストチャンネルで、次を使います。

```
/voice join      Bot joins your current voice channel
/voice channel   Alias for /voice join
/voice leave     Bot disconnects from voice channel
/voice status    Show voice mode and connected channel
```

:::info
`/voice join` を実行する前に、自分がボイスチャンネルに入っている必要があります。ボットは、あなたがいるのと同じ通話に参加します。
:::

### 仕組み {#how-it-works}

ボットがボイスチャンネルに参加すると、次のように動きます。

1. 参加者ごとの音声を、それぞれ独立して**聞き取ります**
2. **無音を検出します** — 0.5 秒以上の発話のあと 1.5 秒の無音が続くと、処理が始まります
3. Whisper の音声認識（手元、Groq、OpenAI のいずれか）で**文字に起こします**
4. エージェントの処理の流れ（セッション、ツール、記憶）を**ひととおり通します**
5. TTS でボイスチャンネルに返事を**読み上げます**

### ボイスチャンネルで使う Grok Voice {#grok-voice-in-voice-channels}

`voice.grok_live.discord: true` にすると、`/voice join` は、録音 → STT → エージェント → TTS の流れの代わりに Grok Voice を通話に入れます。Grok Voice はチャンネルで会話し、実際の作業は、結び付けられたテキストチャンネルのセッションのターンとして Hermes に渡し、Hermes の答えを話します。参加したときの返信には、どちらの方式が動いているかが示されます。通話の途中で Grok Voice が完全に使えなくなった場合は、テキストチャンネルに注記を残して、従来の文字起こしに戻ります。

```yaml
voice:
  grok_live:
    discord: true
    require_wake_name: auto      # auto: with 2+ people in the call, start or end with a wake name
    wake_names: []               # extra names; the bot's own name and "Hermes" always count
    discord_text_mirror: false   # true: also post Hermes' answers to the text channel
```

チャンネルに 2 人以上いるときは、呼びかけの名前で始まるか終わる発言（"Hermes, check the build"）だけが作業を始められるので、横の会話で作業が始まることはありません。引き継ぎは、既定では音声だけで行われます（テキストチャンネルに `[Voice]` の書き写しやツールの途中経過の吹き出しは出ません）。どちらの場合も、セッションの履歴には全文が残ります。この機能には、通話のときに自動で導入される音声ミキサーと、ゲートウェイのホストに置いた xAI の認証情報が必要です。

### テキストチャンネルとの連携 {#text-channel-integration}

ボットがボイスチャンネルにいるあいだは、次のようになります。

- 文字起こしがテキストチャンネルに出ます: `[Voice] @user: what you said`
- エージェントの返事は、チャンネルに文字で送られると同時に、通話でも読み上げられます
- 対象のテキストチャンネルは、`/voice join` を実行したチャンネルです
- 別のテキストチャンネルで `/voice join` を実行すると、対象がそのチャンネルへ移ります。移る前に拾った発話は、文字起こしの途中でも、まだ話し終わっていなくても破棄され、新しいチャンネルには投稿されません

### 自分の声を拾わない仕組み {#echo-prevention}

ボットは TTS の返事を鳴らしているあいだ、音声の聞き取りを自動で止めます。自分が出した音を聞き取って処理し直すことがありません。

### 使える人の制限 {#access-control}

音声でやりとりできるのは、`DISCORD_ALLOWED_USERS` か `DISCORD_ALLOWED_ROLES` で許可された人だけです。ロールは、話す人が話すたびに確認します。それ以外の人の音声は、黙って無視されます。

```bash
# ~/.hermes/.env
DISCORD_ALLOWED_USERS=284102345871466496
```

---

## 設定の早見表 {#configuration-reference}

### config.yaml {#configyaml}

```yaml
# Voice recording (CLI)
voice:
  record_key: "ctrl+b"            # Key to start/stop recording
  max_recording_seconds: 120       # Maximum recording length (CLI, TUI, Desktop); 0 = no limit
  auto_tts: false                  # Enable automatic spoken replies in gateway chats
  auto_tts_mode: "all"             # "all" (legacy default) | "voice_only"
  concise_responses: true          # Brief, speakable replies when the reply is heard (CLI, TUI, Desktop, messaging)
  instructions: ""                 # Your own words for every voice conversation (spoken turns + every live engine)
  beep_enabled: true               # Play record start/stop beeps
  beep_volume: 0.3                 # Beep loudness, 0.0-1.0 (also the thinking sound's)
  thinking_sound: true             # Soft bubble sound while the agent works
  silence_threshold: 200           # RMS level (0-32767) below which counts as silence
  silence_duration: 3.0            # Seconds of silence before auto-stop
  streaming_stt: "auto"            # Desktop Voice Chat live STT: auto | on (also dictation) | off
  endpoint_ms: 600                 # Desktop Voice Chat hold once the live transcript reads finished
  endpoint_max_ms: 1400            # ...and while it trails off ("and", "um")
  stop_phrases: ["stop"]           # Saying exactly one of these ends the voice chat; [] disables

# Speech-to-Text
stt:
  enabled: true                     # set to false to skip auto-transcription —
                                    # the gateway still caches the audio file and
                                    # passes its path to the agent as part of the
                                    # inbound message, useful for custom pipelines
                                    # (diarization, alignment, archival, etc.).
                                    # When enabled, the agent gets the quoted
                                    # transcript followed by a
                                    # "[User sent audio: <path>]" line, so the
                                    # recording stays reachable after STT succeeds
  provider: "local"                  # "local" (free) | "groq" | "openai" | "mistral" | "xai" | "elevenlabs" | "deepinfra" | "gemini"; unset = autodetect
  language: "en"                     # global hint for every provider; set "" to auto-detect
  local:
    model: "tinyasr"                 # tinyasr, or a Whisper size: tiny, base, small, medium, large-v3, turbo
    language: ""                     # optional ISO-639-1 hint; blank = detected per clip (Whisper: stt.language)
  groq:
    language: ""                     # optional ISO-639-1 hint; blank = stt.language, then HERMES_LOCAL_STT_LANGUAGE, then auto-detect
  elevenlabs:
    model_id: "scribe_v2"            # scribe_v2 | scribe_v1
    language_code: ""                # ISO-639-3 hint ("eng", "spa"); blank = stt.language
    tag_audio_events: false          # mark (laughter), (applause) ... in the transcript
    diarize: false                   # label who is speaking
  # model: "whisper-1"              # Legacy: used when provider is not set

# Text-to-Speech
tts:
  provider: "edge"                 # "edge" (free) | "elevenlabs" | "openai" | "neutts" | "minimax" | "mistral" | "gemini" | "xai" | "deepinfra" | "kittentts" | "piper"
  edge:
    voice: "en-US-AriaNeural"      # 322 voices, 74 languages
  elevenlabs:
    voice_id: "pNInz6obpgDQGcFmaJgB"    # Adam
    model_id: "eleven_multilingual_v2"   # or eleven_v3, eleven_flash_v2_5, ... (Desktop Settings → Voice accepts any model id)
  openai:
    model: "gpt-4o-mini-tts"
    voice: ""                      # unset: marin (gpt-*-tts on OpenAI / Nous), alloy (tts-1, custom base_url)
    instructions: "Speak warmly and conversationally, at a natural, relaxed pace."  # gpt-*-tts models only
    base_url: "https://api.openai.com/v1"  # optional: override for self-hosted or OpenAI-compatible endpoints
    # The `text_to_speech` tool accepts an optional per-call `instructions`
    # argument (tone, emotion, pacing, accent, whispering) that is forwarded
    # to `gpt-4o-mini-tts` and to OpenAI-compatible voice-design servers
    # (e.g. Qwen3-TTS-VoiceDesign via oMLX). See OpenAI's voice-design guide:
    # https://platform.openai.com/docs/guides/text-to-speech
  neutts:
    ref_audio: ''
    ref_text: ''
    model: neuphonic/neutts-air-q4-gguf
    device: cpu
  deepinfra:
    model: ""                      # blank = the first text-to-speech model DeepInfra lists
    voice: "default"
```

提供元ごとの言語設定を空にしておくと、環境変数を見る前に、全体の `stt.language` の値（既定は `"en"`）が使われます。自動で言語を判定する条件や、コマンド型の基盤での制限については、[STT の言語の決まり方](/hermes/docs/user-guide/configuration/#speech-to-text-stt)をご覧ください。

### 環境変数 {#environment-variables}

```bash
# Speech-to-Text providers (local needs no key)
# The local engine comes with Hermes; no STT API key is needed.
GROQ_API_KEY=...                    # Groq Whisper (fast, free tier)
VOICE_TOOLS_OPENAI_KEY=...         # OpenAI Whisper (paid)

# STT advanced overrides (optional)
STT_GROQ_MODEL=whisper-large-v3-turbo    # Override default Groq STT model
STT_OPENAI_MODEL=whisper-1               # Override default OpenAI STT model
GROQ_BASE_URL=https://api.groq.com/openai/v1     # Custom Groq endpoint
STT_OPENAI_BASE_URL=https://api.openai.com/v1    # Custom OpenAI STT endpoint

# Text-to-Speech providers (Edge TTS and NeuTTS need no key)
ELEVENLABS_API_KEY=***             # ElevenLabs (premium quality)
# VOICE_TOOLS_OPENAI_KEY above also enables OpenAI TTS

# Discord voice channel
DISCORD_BOT_TOKEN=...
DISCORD_ALLOWED_USERS=...
```

### 音声認識の提供元の比較 {#stt-provider-comparison}

| 提供元 | モデル | 速さ | 品質 | 費用 | API キー |
|----------|-------|-------|---------|------|---------|
| **手元** | `base` | 速い（CPU/GPU 次第） | 良い | 無料 | 不要 |
| **手元** | `small` | ふつう | より良い | 無料 | 不要 |
| **手元** | `large-v3` | 遅い | 最良 | 無料 | 不要 |
| **Groq** | `whisper-large-v3-turbo` | とても速い（およそ 0.5 秒） | 良い | 無料枠あり | 必要 |
| **Groq** | `whisper-large-v3` | 速い（およそ 1 秒） | より良い | 無料枠あり | 必要 |
| **OpenAI** | `whisper-1` | 速い（およそ 1 秒） | 良い | 有料 | 必要 |
| **OpenAI** | `gpt-4o-transcribe` | ふつう（およそ 2 秒） | 最良 | 有料 | 必要 |
| **OpenAI** | `gpt-transcribe` | 速い | 最良 | 有料（1分 0.0045 ドル） | 必要 |
| **Mistral** | `voxtral-mini-latest` | 速い | 良い | 有料 | 必要 |
| **xAI** | `grok-voice-transcribe-2.0` | 速い | 最良 | 有料（バッチで1時間 0.10 ドル） | 必要 |

提供元の優先順（自動で切り替わります）: **local** > **groq** > **openai**

### 長い録音とアップロードの上限 {#long-recordings-and-upload-limits}

クラウドの提供元には、1 回のリクエストで送れる大きさに上限があります。OpenAI と Groq は 25 MB、Mistral は 500 MB（60 分）、xAI は 500 MB、Gemini は 70 MB、ElevenLabs は 5 GB 弱です。OpenAI の一部のモデルには、1 回のリクエストで扱える長さの実質的な上限もあります。`gpt-4o-transcribe` と `gpt-4o-mini-transcribe` はおよそ 7.5 分（出力が 2,000 トークンまでのため）、`whisper-1` は 10 分です（各リクエストが既定の 60 秒のタイムアウト内に終わるようにするため）。ボイスメモ、音声の添付ファイル、音声モードの録音が、使っている提供元の上限を超えると、Hermes はまず小さな 16 kHz モノラルの AAC に変換し直します。たいていの録音は、これで 1 回のリクエストに収まります。それでも大きすぎる場合は、Hermes が話の切れ目で分割し、順番に文字起こしして文章をつなぎます。ローカルの提供元にはアップロードの上限がなく、分割もしません。どちらの手順にも ffmpeg が必要です。

### 読み上げの提供元の比較 {#tts-provider-comparison}

| 提供元 | 品質 | 費用 | 応答の速さ | キーの要否 |
|----------|---------|------|---------|-------------|
| **Edge TTS** | 良い | 無料 | およそ 1 秒 | 不要 |
| **ElevenLabs** | とても良い | 有料 | およそ 2 秒 | 必要 |
| **OpenAI TTS** | 良い | 有料 | およそ 1.5 秒 | 必要 |
| **NeuTTS** | 良い | 無料 | CPU/GPU 次第 | 不要 |

NeuTTS は、上に挙げた `tts.neutts` の設定のかたまりを使います。

`openai` の場合、`text_to_speech` ツールは任意の `instructions`
という引数を受け取り、`gpt-4o-mini-tts` の声づくりの機能（口調、
感情、話す速さ、なまり、ささやき）を引き出せます。この項目は
`tts.openai.base_url` でつないだ OpenAI 互換の声づくりのサーバー
（例: oMLX 経由の Qwen3-TTS-VoiceDesign）にも渡されます。

---

## 困ったときは {#troubleshooting}

### 「No audio device found」（CLI） {#no-audio-device-found-cli}

PortAudio が入っていません。

```bash
brew install portaudio    # macOS
sudo apt install portaudio19-dev  # Ubuntu
```

Linux のデスクトップで Docker の中の Hermes を動かしている場合、コンテナからホスト側の音声の窓口にも届く必要があります。PulseAudio や PipeWire に対応した設定については、[Docker の音声の橋渡し](/hermes/docs/user-guide/docker/#optional-linux-desktop-audio-bridge)の説明をご覧ください。

### Discord のサーバーのチャンネルでボットが返事をしない {#bot-doesnt-respond-in-discord-server-channels}

サーバーのチャンネルでは、既定でボットへの @メンションが必要です。次を確認してください。

1. `@` を入力し、同じ名前の**ロール**ではなく、**ボットのユーザー**（#付きの識別子があるもの）を選ぶ
2. あるいは DM を使う。メンションは要りません
3. あるいは `~/.hermes/.env` に `DISCORD_REQUIRE_MENTION=false` を設定する

### ボットが通話に参加するが、声を聞き取ってくれない {#bot-joins-vc-but-doesnt-hear-me}

- 自分の Discord のユーザー ID が `DISCORD_ALLOWED_USERS` に入っているか確認します
- Discord でミュートになっていないか確認します
- ボットが音声を対応づけるには Discord からの SPEAKING イベントが必要です。参加してから数秒のうちに話し始めてください

### 声は届いているのに返事がない {#bot-hears-me-but-doesnt-respond}

- 音声認識が使えるか確かめます。`hermes tools` を実行して Speech-to-Text を選ぶ（ローカルならキー不要）か、`GROQ_API_KEY` / `VOICE_TOOLS_OPENAI_KEY` を設定します
- LLM のモデルが設定され、つながる状態か確認します
- ゲートウェイの記録を見ます: `tail -f ~/.hermes/logs/gateway.log`

### 文字では返事をするが、ボイスチャンネルで話さない {#bot-responds-in-text-but-not-in-voice-channel}

- TTS の提供元が失敗している可能性があります。API キーと利用枠を確認してください
- Edge TTS（無料、キー不要）が既定の代わりの選択肢です
- 記録に TTS のエラーが出ていないか確認します

### Whisper がでたらめな文字を返す {#whisper-returns-garbage-text}

幻聴のような文字列を除く仕組みが、ほとんどの場合を自動で捉えます。それでもありもしない文字起こしが出る場合は、次を試してください。

- もっと静かな場所で使う
- 設定の `silence_threshold` を調整する（大きくすると反応しにくくなります）
- 別の音声認識モデルを試す
