---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "ウェイクワード"
description: "手を使わずに済む Hey Hermes のウェイクワード — 話しかけるだけで音声対話が始まる、Hey Siri と同じ感覚で"
upstream_path: user-guide/features/wake-word.md
upstream_blob: 18d994f24a0ceb7ba03acf172933a91f700d4316
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/wake-word
---

# ウェイクワード（「Hey Hermes」） {#wake-word-hey-hermes}

ウェイクワードは、CLI・TUI・デスクトップアプリのどれでも Hermes を手ぶらで使える相棒に変えます。設定をひとつ入れておくと、Hermes は
背後で合図の言葉に耳をすませます。それを口にすると Hermes は新しい対話を始め、マイクを開き、
いつもの[音声のしくみ](/hermes/docs/user-guide/features/voice-mode/)であなたの用件を受け取り、
返事をします。「Hey Siri」や「Alexa」とまったく同じです。どの場所が聞き役になるかは
`surface` で選べます。

聞き取りは**すべて端末の中**で行われます。ずっと動いている聞き役が見ているのは合図の言葉だけで、
実際にエージェントへ用件を話しかけるまで、音声がマシンの外に出ることはありません。

## 動きかた {#how-it-works}

1. `wake_word.enabled: true` にする（または `/wake on` を実行する）と、軽い合図の言葉の
   検出器が、設定した入力機器で耳をすませます。`wake_word.input_device` を設定していない場合は
   プロセスの既定のマイクを使います。
2. 合図の言葉が聞こえると検出器はいったん自分を止め（マイクを手放し）、新しい
   対話を始めて、音声の無音判定を使って発話をひとつ録音します。
3. 話した内容は文字に起こされてエージェントに送られます。返事が終わると、
   聞き役は自動で再開し、次の合図を待ちます。

この機能は**既定では切ってあります**。自分で入れるまで、何も聞いていません。

デスクトップアプリでは、手ぶらでの音声会話は
**「stop」と言うだけ**（「never mind」「goodbye」「cancel」「that's all」でも）で終わらせられます。
その言葉はエージェントに送られず、会話を閉じます。発話まるごとが
終わりの言葉と一致したときだけ反応するので、「stop the docker container」のような本当の用件はいつもどおり通ります。

デスクトップアプリでは、合図の言葉のあと、発話ひとつで終わりにはなりません。通話ボタンと同じ
手ぶらでの音声会話が始まるので、続けて質問するときに「Hey Hermes」をもう一度言う必要はありません。
合図の言葉で始まった会話は、誰も話さない時間が約 30 秒続くと自動で終わり、聞き役は
次の合図を待つ状態に戻ります。Hermes が作業している時間や話している時間は、この秒数に入りません。
これにより、誤って反応したときにマイク（リアルタイムの音声エンジンを使っている場合は、
料金のかかる通話も）が開いたままになるのを防ぎます。通話ボタンで自分から始めた会話には
この制限がなく、自分で終わらせるまで続きます。

## 離れた場所のデスクトップ（手元で音を拾う） {#remote-desktop-client-capture}

デスクトップアプリが**離れた場所**の Hermes（たとえば画面のない Docker ホストや
別の部屋のマシン）につながっているとき、その先にはたいてい**マイクがありません**。
すると向こう側の PortAudio が失敗し、「ウェイクワード用のマイクを開けませんでした」という
メッセージが出ます。

Hermes はこの場合のために、**手元で音を拾う**やり方を用意しています。

1. デスクトップは `capture: client` でウェイクワードを構えます（つないだ先に入力機器がない
   ときは自動でこうなります。下の設定で明示することもできます）。
2. 選んだウェイクワードのエンジンは変わらず**つないだ先で**動きます（同じエンジン、同じモデルです）。
3. デスクトップは**手元の Mac／PC のマイク**を開き、16 kHz モノラルの int16 に変換して、
   短い音のかたまりを `wake.feed` の RPC で送り続けます。
4. 検出できたら、つないだ先はいつもどおり `wake.detected` を出し、デスクトップは手元のマイクで
   ふだんの音声のしくみを動かします。

```yaml
wake_word:
  enabled: true
  capture: auto    # auto | local | client
  # auto   — local PortAudio unless the desktop arms with client_capture
  # local  — always open the backend mic (CLI/TUI default)
  # client — always expect wake.feed PCM from the desktop (remote-friendly)
```

デスクトップの画面からは `wake.start` に必ず `client_capture: true` が渡るので、マイクのない
離れた先でも自動的に手元で拾う形で構えます。CLI と TUI は、`capture: client` を自分で
指定しない限り、その場のマイクを使い続けます。

プライバシーについて: 手元で拾う場合、合図の言葉の音声データは認証済みの
デスクトップ↔バックエンド間の WebSocket（対話の残りと同じ通り道）を流れます。とはいえ検出のために
音声が外部のウェイクワード API へ送られることはありません。エンジンは、つないだ先のプロセスの中で完結します。

## エンジン {#engines}

| エンジン | 費用 | API キー | 備考 |
|--------|------|---------|-------|
| **openWakeWord** | 無料 | 不要 | `pyopen-wakeword` を通した TFLite です。**「hey hermes」**用のモデルが含まれています。自作のモデルには `.tflite` ファイルが必要です。Intel の macOS とネイティブの Windows ARM64 では使えません。 |
| **sherpa** | 無料 | 不要 | 打ち込んだ言葉をそのまま検出できる、語彙の縛りがない方式です。初回の利用時に英語のモデルを落としてきます。ネイティブの Windows ARM64 に対応しています。 |
| **Porcupine** | 無料枠／有料 | `PORCUPINE_ACCESS_KEY` | Picovoice のエンジンです。組み込みのキーワードと自作の `.ppn` ファイルが使えます |

既定のプロバイダーは **`auto`** です。環境が対応しているエンジンのうち、
**openWakeWord → sherpa → Porcupine** の順で最初のものを選びます。ここでいう環境は
Python のバックエンドが動いている側で、離れたデスクトップのクライアント側ではありません。

- **ネイティブの Windows ARM64 と Intel の macOS:** sherpa（無料、キー不要）。
- **Windows x64、Apple Silicon、対応している Linux:** openWakeWord
  （無料、キー不要）。

プロバイダーを明示した場合は、その環境が対応していなくても、そのまま選ばれ続けます。
Hermes は黙ってエンジンを切り替えず、必要なものが足りないというエラーを出します。
すでに明示してある設定が移し替えられることはありません。自動で選ばせたい場合は
`hermes config set wake_word.provider auto` を実行してください。ウェイクワードの検出は、
有効にするまで**オフ**のままです。

既定の合図の言葉の表示名は**「hey hermes」**です。openWakeWord 向けには、学習済みの
TFLite モデルが Hermes に含まれています。
`pyopen-wakeword` のパッケージには共通で使う特徴抽出のモデルが入っているので、
このエンジンは起動するときにモデルを落としてきません。

選んだエンジンが入っていない場合は、ウェイクワードの検出を有効にしたときに、Hermes が
そのエンジンの PM の追加パッケージを要求します。このインストールは `security.allow_lazy_installs` で制御します。
依存関係の環境が新しくなった場合は、エンジンを読み込む前に Hermes の再起動が必要になることがあります。
パッケージ版のビルドには、その対象環境で使えるエンジンの依存関係が含まれています。

`pyopen-wakeword` の macOS 向け
wheel は `universal2` と表示されていますが、中身は ARM64 専用のライブラリです。そのため Hermes は、
Intel の Mac とネイティブの Windows ARM64 ではこのエンジンを候補から外します。
どちらの環境でも、sherpa ならキーなしで検出できます。

Porcupine の既定のキーワードは「hey hermes」ではなく**「jarvis」**です。`phrase` の設定は
表示名にすぎず、検出する言葉を変えるには、組み込みのキーワードを選ぶか自作の
`.ppn` モデルを用意してください。アクセスキーは
[console.picovoice.ai](https://console.picovoice.ai) で取得し、`PORCUPINE_ACCESS_KEY` を
`config.yaml` ではなくエージェントの `.env` に保存します。

対応している `pyopen-wakeword` の wheel は、macOS 15 以降の Apple Silicon、
glibc 2.35 以降の Linux、Windows x64 向けです。この条件はこのエンジンに限った話で、
Hermes のすべての機能に当てはまるわけではありません。Termux の core/ACP パッケージには、
このウェイクワードの仕組みは含まれていません。

## さっそく動かす {#quick-start}

```bash
# In an interactive `hermes` session:
/wake on        # start listening (installs the engine on first use)
/wake status    # show phrase, provider, and state
/wake off       # stop listening
```

デスクトップアプリでは、入力欄のマイクにカーソルを重ね、そこから広がって出てくる耳を押します。
ウェイクワードが聞き取りを続けている間、耳は塗りつぶしで表示されます。

この切り替えがそのまま設定になります。`/wake` でもデスクトップの耳のボタンでも、入れたり切ったりすると
`~/.hermes/config.yaml` の `wake_word.enabled` に書き込まれるので、選んだ状態は次に立ち上げても残ります。
オンにしたときに設定が書き込まれるのは、ゲートウェイの聞き取りが実際に始まってからです。始められないとき
（聞き取れる言葉がない、エンジンが失敗した、別の画面向けに限定されている、別の画面が使用中）は、
設定ファイルは元のまま残ります。デスクトップアプリが自分で音声を取り込む場合は、そのあとでマイクを開きます。
そのため、マイクが許可されていなかったり見つからなかったりしても、設定はオンのまま残ります。スイッチにエラーが
表示されるので、そこでオフにできます。準備をしている間に別の画面がウェイクワードをオフにすると、あとから選んだ
ほうが優先され、聞き取りは止まります。設定を書き込めないとき（設定ファイルが読み取り専用の場合など）は、
このセッションの間はウェイクワードがオンのままになり、保存できなかったことがスイッチに表示され、
次に準備し直すときにもう一度保存を試みます。手で書き換えることもできます。

```yaml
wake_word:
  enabled: true
```

## 設定 {#configuration}

```yaml
wake_word:
  enabled: false
  surface: auto               # eligible surface: "auto" | "cli" | "tui" | "gui"
  input_device: null           # PortAudio input index or device-name substring; null = process default
  capture: auto               # auto | local | client — where PCM is captured (see Remote desktop)
  provider: auto              # auto | openwakeword | sherpa | porcupine (requires an access key)
  phrase: "hey hermes"        # cosmetic label only — detection is keyed by the model/keyword below
  sensitivity: 0.6            # 0.0-1.0 — higher = stricter (fewer false triggers), consistent across all engines
  confirmation_frames: 3      # openWakeWord only — consecutive over-threshold frames required to fire
  start_new_session: true     # start a fresh session on wake vs. continue the current one
  openwakeword:
    model: hey_hermes         # bundled default, or an absolute path to a custom .tflite
  porcupine:
    keyword: jarvis           # built-in keyword OR path to a custom .ppn
```

`sensitivity` と `start_new_session` は3つのエンジンすべてに効きます。sherpa では、
`phrase` が検出する言葉を決めます。openWakeWord と Porcupine では `phrase` は表示名で、
検出する言葉はそれぞれのモデルかキーワードで決まります。

`input_device` は、聞き役の PortAudio（`sounddevice`）のストリームにそのまま渡されます。
数値の機器番号か、他と紛れない機器名の一部を指定してください。この設定が変えるのは
ウェイクワードで音を拾う先だけで、デスクトップの押しっぱなし録音は今までどおりデスクトップアプリ側のマイクを使います。

### まわりの話し声で誤って反応するのを減らす {#reducing-false-triggers-on-ambient-speech}

openWakeWord は短い（約 80ms）音のかたまりを1つずつ採点するため、まわりの会話に混じった
音の切れ端が、たまたま1つのかたまりだけしきい値を超えて、意図せず反応してしまうことがあります。
これを抑える調整が2つあります。

- **`confirmation_frames`**（既定値 `3`、openWakeWord のみ） — 反応するまでに、しきい値を超えた
  かたまりが*連続で*いくつ必要かを決めます。本物の
  「hey hermes」なら高い点数が何かたまりも続きますが、まわりの物音は1つだけ跳ね上がって終わります。
  騒がしい部屋でまだ誤って反応するなら上げてください（`4`〜`5` など）。代わりに数十ミリ秒だけ反応が遅れます。`1` にすると、
  最初のかたまりで反応する昔の振る舞いに戻ります。
- **`sensitivity`**（既定値 `0.6`） — 検出のしきい値で、`0.0`〜`1.0` の範囲です。
  大きいほど厳しくなります（誤って反応しにくくなります）。この向きは
  **どのエンジンでも**同じで、openWakeWord ではかたまりごとの生の点数のしきい値に、
  sherpa ではキーワードのしきい値に対応し、Porcupine では内部で反転させて「大きいほど厳しい」を守っています。既定の `0.6` は
  openWakeWord の甘い `0.5` という基準より上に置いてあります。この基準のままだと「hey hor」のような
  惜しい聞き違いまで通っていました。まだ誤って反応するなら `0.8` の方へ、本物の「hey hermes」を
  取りこぼすなら下げてください。

`sherpa` と `porcupine` のエンジンは、言葉ぜんたいを内部で読み解くので、1つのかたまりだけ跳ね上がる
問題がありません。そのため `confirmation_frames` は無視されます（`sensitivity` は効きます）。

プロバイダー名 `openwakeword` は、現在は
[pyopen-wakeword](https://github.com/rhasspy/pyopen-wakeword) を選びます。その wheel には
TFLite のライブラリと共通の特徴抽出モデルが含まれています。Hermes は既定で同梱の
`hey_hermes.tflite` モデルを使います。ONNX のウェイクワードモデルと
`inference_framework` の設定には、もう対応していません。

### 使う場所（CLI、TUI、GUI） {#surfaces-cli-tui-gui}

ウェイクワードは Hermes の3つの場所すべてで使えます。`surface` は、そのうちどれが聞き役になり、
反応したときに新しい対話を開くかを決めます。

| `surface` | 振る舞い |
|-----------|----------|
| `auto`（既定） | 手元のすべての場所が候補になり、最初に構えたものが聞き役になります。 |
| `cli` | 昔ながらの `hermes` CLI だけ。 |
| `tui` | `hermes --tui` だけ。 |
| `gui` | デスクトップアプリだけ。 |

検出は端末の中で、マイク1本で行われるので、聞き役になれるのは同時に1つだけです。Hermes を
別々のプロセスで立ち上げている場合も同じです。いったん決まった聞き役は動きません。
最初に名乗り出たものが、止まるか、切断されるか、そのプロセスが終わるまで聞き役を持ち続けます。Hermes が
黙って別の場所へ役を移すことはありません。最初に名乗り出た者勝ちではなく決め打ちにしたいときは、`surface` を設定してください。
TUI とデスクトップの画面は同じ Python のバックエンド（`tui_gateway`）を共有していて、
検出はサーバー側で動き、用件を録音している間はマイクを音声の取り込みに譲ります。

## 別の言葉を使う {#using-a-different-phrase}

openWakeWord と sherpa では、「Hey Hermes」が既定の検出する言葉です。
Porcupine は代わりに設定したキーワード（既定は「jarvis」）を使います。
別の言葉で呼びたいときは、対応している環境なら、語彙の縛りがない
エンジンを使うのがいちばん手軽です。

### 案A — sherpa（どんな言葉でも、学習なし） {#option-a--sherpa-any-phrase-zero-training}

使いたい言葉を打ち込むだけです。その場で分解されるので、「hey coder」でも
「computer」でも「wake up neo」でも構いません。

```yaml
wake_word:
  enabled: true
  provider: sherpa
  phrase: "hey coder"        # detection key — just type your phrase
```

小さな英語の検出モデル（約 13 MB）が、初回の利用時に一度だけ落ちてきます。エージェントごとに
別の言葉を設定できるので、動かしているエージェントすべてに「hey <エージェント名>」を割り当てられます。

### 特定のエージェントを呼び起こす（デスクトップ） {#waking-a-specific-profile-desktop}

sherpa のエンジンなら、聞き役ひとつでどのエージェントでも呼び起こせます。設定で
`wake_word.enabled: true` になっているエージェントは、自動で登録されます。言葉を設定していない場合は
`hey <profile name>` が既定になります（既定のエージェントは `hey hermes`）。既定のエージェントは、
別のエージェントを画面に出しているときにしかウェイクワードをオンにしたことがなくても、自分の言葉に応えます。
ほかのエージェントの聞き役から "hey hermes" が届かないようにするには、既定のエージェント自身の設定で
`wake_word.enabled: false` にしてください。聞き取りの準備ができたときにどのエージェントが画面に出ていても、
言葉の振り分け先は同じです。大文字と小文字、空白、互換文字の違いも区別しません
（"Hey  Hermes" も全角の "Ｈey Hermes" も "hey hermes" と同じです）。各エージェントの言葉とオン・オフの設定は、
読み込み済みの設定から取るので、`${VAR}` の値（そのエージェントの `.env` のもの）や管理者が決めた設定も反映されます。
2 つのエージェントが同じ言葉を使おうとした場合は、エージェントが自分で設定した言葉が、既定の言葉
（`hey <name>`、または既定のエージェントの `hey hermes`）より優先されます。設定した言葉どうし、
または既定の言葉どうしなら、プロファイルの順で先のエージェントが優先され、既定のエージェントが先頭になります。
どのエージェントが聞き取りを始めたかは関係ありません。キーワードのモデルがつづれない言葉
（アクセント付きの文字やラテン文字以外を含むものなど）も飛ばされます。聞き取れない言葉は、すべて
ゲートウェイのログに名前が出ます。デスクトップアプリのウェイクワードのスイッチにも、"'Hey Team'
is also set for b; it opens a" や "The wake model can't recognise 'Hey José' (Hermes)" のように表示されます。
聞き取れる言葉が 1 つもなければ、聞き取りは始まらず、スイッチに理由が並びます。`wake.status` と `wake.start` は、
これらを `unheard` に入れて返します。それぞれに `cannot_spell` か `taken_by` という `reason`
（と、その言葉を使い続けるエージェント）が付きます。あるエージェントの言葉を口にすると、
デスクトップアプリはそのエージェントへその場で切り替わり、そこで新しい対話を開いて、
手ぶらでの音声を始めます。

- 「hey hermes」→ 既定のエージェント
- 「hey coder」→ `coder` のエージェント
- 「hey trader」→ `trader` のエージェント

聞き役になっているエージェントの設定で `wake_word.profile_routing: false` にすると、この振り分けをやめて
自分の言葉（自分で設定していなければ `hey <its name>`）だけを聞くようになります。CLI と TUI はエージェント1つで動くので、
別のエージェントの言葉が聞こえたときは、切り替えのコマンド（`hermes -p <profile>`）を表示するだけで振り分けはしません。

名前は英語の下位語の音として照合されます。はっきりした2音節以上の名前を使った
2語の言葉がいちばんうまくいきます。とても短い名前、英語らしくない発音、似た響きの名前を持つエージェントが2つある場合は
精度が落ちるので、必要ならエージェントごとに `sensitivity` を調整してください。

### 案B — openWakeWord（無料、学習済みモデル） {#option-b--openwakeword-free-trained-model}

別の言葉を使うには、openWakeWord 対応の TFLite モデルを手に入れるか学習させてください。
そのモデルの絶対パスを設定に書きます。openWakeWord に付属している次の名前は、ファイルがなくても
使えます: `okay_nabu`、`hey_jarvis`、`hey_mycroft`、`alexa`、`hey_rhasspy`。
ファイルが見つからないか壊れている場合、ウェイクワードはオフのままになり、
どのパスを読み込めなかったのかを Hermes が知らせます。

```yaml
wake_word:
  enabled: true
  provider: openwakeword
  phrase: "computer"
  openwakeword:
    model: /absolute/path/to/computer.tflite
```

学習の参考になる場所です。

- [openWakeWord](https://github.com/dscripka/openWakeWord)
- [2026 年版の学習用 Colab](https://github.com/alfiedennen/openwakeword-colab-2026)

:::tip 特徴のある言葉を選ぶ
ふだんの会話とぶつからない言葉ほど、うまく働きます。あまり使われない単語で2音節のもの
（「hermes」はこれに当てはまります）は、「hello」や「stop」のようなありふれた言葉より優れています。
:::

### 案C — Porcupine（自作のキーワードをすぐ作る） {#option-c--porcupine-custom-keyword-in-seconds}

[Picovoice Console](https://console.picovoice.ai/) で「Hey Hermes」のキーワードを作り、
`.ppn` を落として、次のように設定します。

```yaml
wake_word:
  enabled: true
  provider: porcupine
  phrase: "hey hermes"
  porcupine:
    keyword: ~/.hermes/wakewords/hey_hermes.ppn
```

アクセスキーは `~/.hermes/.env` に書きます。

```bash
PORCUPINE_ACCESS_KEY=your-key-here
```

## 必要なもの {#requirements}

- 使えるマイクと、`sounddevice` ＋ `numpy` の音声まわり一式（声の機能と共通です）。
- 話した用件を文字に起こす提供元。手元で動く `faster-whisper` ならそのまま使えます。
  提供元の全一覧は [声で話す](/hermes/docs/user-guide/features/voice-mode/) を見てください。
- 返事を読み上げる提供元（既定の `edge-tts` はキーなしで動きます）。ウェイクワードの流れは
  最初から最後まで手ぶらなので、文字起こしと読み上げの両方が整うまで切り替えは構えるのを断ります。`hermes tools` の Voice の節で設定できます。
- ウェイクワードのエンジンの依存（自動で入るか、`hermes-agent[wake]` で入ります）。

聞き役が立ち上がらないときは、`/wake status` が何が足りないかをそのまま教えてくれます。

### 「聞いています」と出るのに反応しない（macOS） {#listening-but-never-wakes-macos}

macOS は、マイクの利用許可を**プロセスごと**に与えます。デスクトップアプリで文字起こしが動いているのは
*画面側*にマイクの許可があることの証拠でしかありません。ウェイクワードの聞き役は Python の
*バックエンド*で動くので、そちらにも別に許可が要ります。許可がないと、CoreAudio はバックエンドに
「動いている」ストリームを渡しはするものの、そこには無音しか流れてきません。だから耳は聞いているように見えるのに
言葉には一度も反応しません。Hermes はこれを見つけます（`/wake status` に
「mic delivers only silence」と出て、デスクトップでは折りたたまれた音声メニューの開くボタンにも同じ手がかりが出ます）。
直しかたは、システム設定 → プライバシーとセキュリティ → マイク で Hermes の
バックエンド（ターミナル、`python`、Hermes などの名前で並んでいます）を有効にし、そのうえで
ウェイクワードを切って入れ直すことです。

### 「聞いています」と出るのに無音しか届かない（Windows） {#listening-but-receives-silence-windows}

デスクトップの押しっぱなし録音と、ウェイクワードで音を拾う道筋は別物です。
押しっぱなし録音はデスクトップアプリのブラウザ側で音を拾い、
ウェイクワードの聞き役は Python のバックエンドで PortAudio のストリームを開きます。片方は動いているのに、
もう片方は無音の、あるいは使えない Windows の入力を選んでしまうことがあります。

`/wake status` は、選ばれている入力機器と Windows の音声ホスト API を教えてくれます。
無音だと報告されたら、`wake_word.input_device` にちゃんと動く PortAudio の入力の
番号か、他と紛れない名前を設定して、ウェイクワードを入れ直してください。

```bash
hermes config set wake_word.input_device "Microphone Array"
```

プロセスの既定に戻すには `null` を使います。

```bash
hermes config set wake_word.input_device null
```

## 注意と限界 {#notes--limits}

- **手元の場所だけ。** ウェイクワードが動くのは CLI、TUI、デスクトップの画面 —
  つまり手元のマイクがある場所です。マイクを持たないメッセージの窓口（Telegram、Discord など）では動きません。
- **マイクは一度に1つ。** 検出器は用件を録音している間はマイクを手放し、その発話が終わると
  また受け取ります。音声の取り込みと取り合いになることはありません。
- **プライバシー。** 合図の言葉の検出は端末の中で完結します。誤って反応するなら `sensitivity` を上げ、
  なかなか気づかないなら下げてください。
