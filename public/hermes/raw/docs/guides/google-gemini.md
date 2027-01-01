---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Hermes Agent と Gemini"
description: "Google AI Ultra プランか Gemini API キーを使って、Hermes Agent で Google の Gemini モデルを動かす方法。設定、モデル、思考レベル、月ごとの利用枠、リモートでの SSH サインイン、データの扱いに関する規約まで"
upstream_path: guides/google-gemini.md
upstream_blob: 052772cdf1332ef2a69721d596721becc4e597cf
sources:
  - https://hermes-agent.nousresearch.com/docs/guides/google-gemini
---

# Hermes Agent と Gemini {#hermes-agent-with-gemini}

Hermes Agent では、**Google の Gemini モデル**を 2 通りの方法で使えます。

1. **Google AI Ultra プラン** — 個人の Google アカウントでサインインし、対象の Gemini モデルをプランの利用枠の範囲で動かします。Google Cloud プロジェクトや API キーは要りません。
2. **Gemini API キー** — Google AI Studio の API キー（または Vertex AI のエクスプレスモードのキー）をつなぎます。使った分だけの従量課金になり、有料サービスとしてのデータの扱いが適用され、Gemini と Gemma のすべてのモデルを使えます。

サービスアカウントやアプリケーションのデフォルト認証情報（ADC）を使って、企業として Google Cloud で課金したい場合は、[Google Vertex AI のガイド](/hermes/docs/guides/google-vertex/)を見てください。

:::info 公式の `google` プラグインで提供されます
Gemini への対応（`gemini` と `google-ai-ultra` のプロバイダ。別名の `google`、`google-gemini`、`google-ai-studio` も含みます）は、公式の `google` プラグインとして提供され、プラグインのリリースごとに更新されます。新しくインストールした環境には最初から入っており、すでに Gemini を使っている環境は自動で移行されます。`hermes model` に Google が出てこない場合は、次のコマンドでインストールしてください。

```bash
hermes plugins install google
```
:::

## 認証方法を選ぶ {#choose-an-authentication-path}

| 項目 | Google AI Ultra プラン | Gemini API キー |
|---|---|---|
| **サインイン / 認証情報** | システムのブラウザで `Sign in with Google (AI Ultra)` | [Google AI Studio](https://aistudio.google.com/apikey) で発行した `GOOGLE_API_KEY` または `GEMINI_API_KEY` |
| **課金** | 対象となる [Google AI Ultra](https://ai.dev/ultra) の契約に含まれる（Google Cloud プロジェクトは不要） | 課金を有効にした Google Cloud プロジェクトでの従量課金 |
| **データの扱い** | [Gemini API の無料サービス向け規約（Unpaid Services Terms）](https://ai.google.dev/gemini-api/terms#unpaid-services) — プロンプト、コードの文脈、ツール呼び出し、出力が、モデルの改善と人によるレビューのために記録される。ゼロデータ保持（Zero Data Retention）では**ない** | 課金を有効にしたプロジェクトでは [Gemini API の有料サービス向け規約（Paid Services Terms）](https://ai.google.dev/gemini-api/terms) |
| **モデル** | 対応するリリース版モデル（`Gemini 4 Hydrogen`、`Gemini 4 Neon`、`Gemini 4 Carbon`、`Gemini 3.5 Flash-Lite`、`Gemini Flash-Lite (Latest)`） | 長いデコードを含め、Gemini と Gemma のすべてのモデル |
| **利用枠** | サードパーティのアプリで、対応するすべての Gemini モデルが共有する月ごとの利用枠が含まれる（AI Studio や Antigravity とは別枠）。キャッシュされた入力トークンは割引される | プロジェクト単位の API のレート制限 |
| **セッションの有効期間** | 7 日ごとにサインインし直す | キーを入れ替えるか無効にするまで |

---

## 方法 1: Google AI Ultra プラン {#option-1-google-ai-ultra-plan}

個人の Google アカウントを使い、**Google AI Ultra プラン**の範囲で Hermes Agent から Gemini モデルを動かします。サインインのやり取りもモデルへのリクエストも、すべてお使いのマシンと Google のあいだで直接行われます。

:::info データに関する規約
Google AI Ultra プランを使ったリクエストには、Google の [Gemini API の無料サービス向け規約（Unpaid Services Terms）](https://ai.google.dev/gemini-api/terms#unpaid-services)が適用されます。この規約のもとでは、プロンプト、文脈、出力が、モデルの改善と人によるレビューのために記録されることがあります（ゼロデータ保持はありません）。有料サービスとしてのデータの扱いが必要な場合や、機密性の高いコードベースを扱う場合は、課金を有効にした Google Cloud プロジェクトで [Gemini API キー](#option-2-gemini-api-key)を使うか、[Google Vertex AI](/hermes/docs/guides/google-vertex/) を使ってください。
:::

### 事前に必要なもの {#prerequisites}

- 個人の Google アカウントで契約中の **Google AI Ultra**（[Google AI のプランを見る](https://ai.dev/ultra)）。Ultra 以外の契約（Google AI Pro など）では、プランでのサインインは使えません。
- Hermes Agent のインストール（CLI、TUI、Hermes Desktop のいずれか）。

### 手元でサインインする（CLI と Desktop） {#sign-in-locally-cli-and-desktop}

**CLI / TUI:**

```bash
hermes model
# 1. Choose "Google (Google AI Ultra plan or Gemini API key)"
# 2. Select "Sign in with Google (AI Ultra)"
# 3. Complete sign-in in your system browser and approve consent
# 4. Hermes connects your Google AI Ultra plan and preselects Gemini 4 Hydrogen
```

続けてチャットを始めます。

```bash
hermes chat
```

**Hermes Desktop:**

**Settings → Providers → Accounts** を開き（初回設定の途中なら **Other providers** を展開し）、**Sign in with Google (AI Ultra)** を選びます。システムのブラウザで Google の同意画面が開きます。アクセスを許可すると、Hermes は **Google AI Ultra plan** の下につないだメールアドレスを表示し、使っているあいだは **Using your Google AI Ultra plan** と表示します。

:::info セキュリティと 7 日間のセッション有効期間
- **認証情報の保存:** Hermes は、使える場合は OS の認証情報の保管庫（macOS のキーチェーン、Windows の資格情報マネージャー、Linux の Secret Service）に認証情報を保存します。画面のない Linux ホスト、WSL、キーリングのないコンテナでは、プロジェクトの作業フォルダの外にある `0600` のファイルに保存します。認証情報は、エージェントが起動するシェルのサブプロセスには渡されず、ログからも消されます。
- **7 日ごとの更新:** Google AI Ultra プランのサインインで得た許可は、サインインから **7 日**で切れ、裏で自動更新されることはありません。7 日分の許可が切れると、Hermes は期限切れの許可を消し、もう一度サインインするよう求めます。
:::

### リモートの VM、コンテナ、SSH 先でサインインする {#sign-in-on-remote-vms-containers-and-ssh-hosts}

手元にブラウザのないリモートの Linux VM、クラウドの開発用マシン、WSL 環境、コンテナで Hermes を動かしている場合は、必ず**リモートのマシン自身から**サインインを始めてください。

:::warning ノートパソコンから認証情報をコピーしないでください
ノートパソコンでサインインしてから、認証情報のファイルを `scp` などでリモートの VM へコピーするのは絶対にやめてください。サインインの認証情報は、登録した端末に暗号的に結び付けられているため、別のマシンからコピーした認証情報は Google に拒否されます。サインインは必ずリモートのホストで始めてください。
:::

次のどちらかの方法を選びます。

#### 方法 A: SSH のポート転送（おすすめ） {#method-a-ssh-port-forwarding-recommended}

1. リモートのホストで Google のサインインを始めます（`hermes model` → **Google (Google AI Ultra plan or Gemini API key)** → **Sign in with Google (AI Ultra)**）。Hermes はローカルのループバックのポート（`127.0.0.1:<port>`）で待ち受け、認可用の URL とポート番号を表示します。
2. ノートパソコンで別のターミナルを開き、そのポートをそのままリモートのホストへ転送します。

   ```bash
   ssh -N -L <port>:127.0.0.1:<port> user@remote-vm
   ```

3. 表示された認可用の URL をノートパソコンのブラウザで開き、同意します。`127.0.0.1:<port>` へのリダイレクトが SSH を通ってリモートの VM に届き、Hermes がそこでやり取りを完了します。

#### 方法 B: コールバック URL を手で貼り付ける {#method-b-manual-callback-url-paste}

SSH のトンネルを開けない場合（たとえば Web のターミナルや制限のあるネットワーク）は、次のようにします。

1. 上と同じようにリモートのホストで Google のサインインを始め、表示された認可用の URL をコピーします。
2. その URL を手元のブラウザで開き、同意します。
3. ブラウザは `http://127.0.0.1:<port>/...` へリダイレクトされ、接続を拒否されたというエラーページが出ます。待ち受けているのはリモートのホストなので、これは想定どおりです。
4. **ブラウザのアドレスバーにある URL 全体**（`?code=...&state=...` のクエリパラメータを含む）をコピーし、リモートのターミナルの入力欄に貼り付けます。Hermes が `state` を確かめ、リモートのホストでサインインを完了します。

### リリース版モデルと思考レベル（Google AI Ultra プラン） {#release-models-and-thinking-levels-google-ai-ultra-plan}

**Google AI Ultra プラン**では、Gemini のリリース版モデルファミリー 4 つ（モデル ID は 5 つ）を使えます。モデルファミリーごとに、対応する `thinking_level` の値とおすすめの既定値が決まっています。

| モデル | モデル ID | 対応する `thinking_level` の値 | 既定値 | コンテキスト枠と利用枠 |
|---|---|---|---|---|
| **Gemini 4 Hydrogen** *（既定）* | `gemini-4-hydrogen` | `low`, `medium`, `high`, `xhigh` | `high` | 合計 1,048,576（出力は最大 65,536）· 月ごとの共有枠 |
| **Gemini 4 Neon** | `gemini-4-neon` | `low`, `medium`, `high`, `xhigh` | `high` | 合計 1,048,576（出力は最大 65,536）· 月ごとの共有枠 |
| **Gemini 4 Carbon** | `gemini-4-carbon` | `low`, `medium`, `high` | `medium` | 合計 1,048,576（出力は最大 65,536）· 月ごとの共有枠 |
| **Gemini 3.5 Flash-Lite** | `gemini-3.5-flash-lite` | `minimal`, `low`, `medium`, `high` | `low` | 入力 1,048,576 / 出力 65,536 · 月ごとの共有枠 |
| **Gemini Flash-Lite (Latest)** | `gemini-flash-lite-latest` | `minimal`, `low`, `medium`, `high` | `low` | 入力 1,048,576 / 出力 65,536 · 月ごとの共有枠 |

これらのモデルの主なポイントです。

- **セッションの既定モデル:** 新しいセッションは、`Gemini 4 Hydrogen`（`gemini-4-hydrogen`）の `high` で始まります。
- **思考レベルの段階:** `Gemini 4 Hydrogen` と `Gemini 4 Neon` は 4 段階です（`high` がバランス型、`xhigh` が最大の推論で、`minimal` には対応していません）。`Gemini 4 Carbon` は 3 段階です（`medium` がバランス型、`high` が最大の推論で、`minimal` と `xhigh` には対応していません）。`Gemini 3.5 Flash-Lite` と `Gemini Flash-Lite (Latest)` は、`minimal`（思考なし）、`low`（既定）、`medium`、`high` に対応しています（`xhigh` には対応していません）。
- **裏で動く作業:** セッションのタイトルや要約といった軽い作業は、Hermes が Flash-Lite（`gemini-3.5-flash-lite` / `gemini-flash-lite-latest`）に回します。大きな Gemini 4 の推論モデルより、月ごとの共有枠の消費が少なくて済みます。
- **できること:** 状態を持たないストリーミングでのツールのやり取り、署名付きの推論ステップの再送、画像・PDF・音声・動画をそのまま含めた入力、サーバー側の `code_execution` と `url_context`、4,096 トークン以上で自動的に働く暗黙のプレフィックスキャッシュに対応しています。ユーザーごとの利用枠では使えない機能（Google 検索によるグラウンディング、サーバー側の Deep Research、File Search、画像生成、TTS）には `Gemini API key` が必要です。

### 月ごとの利用枠、リセット、代わりの手段 {#monthly-allowance-reset-and-fallbacks}

- **共有の月ごとの利用枠:** Google AI Ultra プランには、Hermes Agent やそのほかの参加しているサードパーティのアプリで Gemini 4 モデルを試すための、月ごとの別枠のボーナスが含まれています。対応するすべての Gemini のリリース版モデルが、この 1 つの共有枠を使います。これは Google AI Studio や Antigravity で使える上限とは別です。
- **利用枠に数えられるもの:** 入力トークン、キャッシュされた入力トークン（割引した率で）、出力トークン、思考のトークンが数えられます。大きな推論モデルほど、小さなモデルより早く枠を使います。残りの枠を前もって調べる方法はありません（残量計はありません）。上限に達したことは、共有の月ごとの枠が HTTP `429` を返したときに分かります。
- **月ごとの持ち回りのリセット:** 月ごとの利用枠は、太平洋時間の午前 0 時ではなく、アカウントごとの 1 か月の期間に合わせて自動で戻ります。
- **月ごとの利用枠に達したとき（`429`）:**
  - Hermes は、その Google アカウントで対応しているすべての Gemini モデルをきれいに止めます。自動でやり直したり、黙ってプロバイダを切り替えたりはしません。
  - Google がリセットの時期を知らせてくれた場合はリセットまでの残り時間を表示し、中断せずに続けられるように **`Use a Gemini API key`**（[Google AI Studio](https://aistudio.google.com/apikey)。Google AI Ultra の契約者は、[Google AI Studio で毎月の Gemini API クレジットを受け取る](https://aistudio.google.com/learn/use-google-ai-plan-credits-in-ai-studio)こともできます）を示します。
  - 対応するすべての Gemini モデルが 1 つの月ごとの枠を共有しているので、別の Gemini モデルに切り替えても `429` が返ります。月ごとの利用枠の通知には、上位プランへのリンクは出ません。リセットを待つか、`Gemini API key` に切り替えてください。プランの利用枠について詳しくは、Google の[利用者向けガイド](https://ai.dev/connect)を見てください。
- **1 分ごとの瞬間的な上限:** 短い 1 分あたり（RPM）の上限はモデルファミリーごとにかかり、月ごとの利用枠とは別です。Hermes は少し待ってから自動でやり直し、月ごとの利用枠による停止の表示は出しません。
- **プランの対象外（`403` / `402`）:** Google アカウントに有効な Google AI Ultra の契約がない場合（または 7 日分の許可の途中で契約が切れたり下位プランになったりした場合）、Hermes は **`Upgrade to Google AI Ultra`**（[https://ai.dev/ultra](https://ai.dev/ultra)）か **`Gemini API key`** を案内します。

### アカウントの管理: サインアウトと接続解除の違い {#managing-your-account-sign-out-vs-disconnect}

Hermes は、手元でのサインアウトと、Google アカウントのアクセス権の取り消しを分けて扱います。

| 操作 | CLI コマンド | 何をするか |
|---|---|---|
| **`Sign out on this device`** | `hermes auth logout google-ai-ultra` | このマシンにあるトークンと、端末に結び付いた署名用の鍵だけを消します。ほかにサインインした端末はつながったままです。 |
| **`Disconnect Google Account`** | `hermes auth disconnect google-ai-ultra` | Google 側で許可を取り消し、このマシンの認証情報を消します。 |

つながっているアプリは、いつでも [Google アカウントの接続済みアプリ](https://myaccount.google.com/connections)で確認したり取り消したりできます。そこで取り消した内容は、次にトークンが更新されるときに反映されます。

:::note 手元のデータは消えません
Google アカウントからサインアウトしたり接続を解除したりしても、消えるのは認証情報だけです。手元の Hermes のセッション、メモリ、スキル、設定ファイルは消えません。これらは別に管理されています。
:::

### フォークと再配布 {#forks-and-redistributions}

公式の Hermes のビルドでの Google サインインには、Nous Research が登録したクライアントを使っています。Hermes Agent のオープンソースのフォークや再配布版は、自分で Google Cloud のクライアントを登録する必要があり、Nous Research のクライアント ID を使い回してはいけません。フォーク独自のクライアントは、Google が承認しない限り Google AI Ultra プランを使えません。それまでのあいだも、そのビルドの利用者は [Gemini API キー](#option-2-gemini-api-key)を使えます。

---

## 方法 2: Gemini API キー {#option-2-gemini-api-key}

**有料サービスとしてのデータの扱い**、Google Cloud での従量課金、長いデコード（64K トークンを超える出力）、Google AI Ultra プランの 4 つのリリース版ファミリー以外のモデルが必要なときは、Google AI Studio の **Gemini API キー**（または Vertex AI のエクスプレスモードのキー）を使います。

### 事前に必要なもの {#prerequisites}

- **Gemini API キー** — [aistudio.google.com/apikey](https://aistudio.google.com/apikey) で作成します。
- **課金を有効にした Google Cloud プロジェクト** — エージェントとして使うなら強くおすすめします。Hermes はユーザーの 1 往復ごとに何度もモデルを呼ぶため、Gemini API の無料枠の割り当てでは長時間のセッションには足りません。
- 公式の `google` プラグイン（最初から入っています）を含む **Hermes のインストール** — ネイティブの Gemini プロバイダに追加の Python パッケージは要りません。

:::tip 環境変数の名前
`~/.hermes/.env` に `GOOGLE_API_KEY` か `GEMINI_API_KEY` を設定します。`gemini` プロバイダでは Hermes がどちらの名前も見に行きます。
:::

### クイックスタート（Gemini API キー） {#quick-start-gemini-api-key}

```bash
# Add your Gemini API key
echo "GOOGLE_API_KEY=..." >> ~/.hermes/.env

# Select Gemini as your provider
hermes model
# → Choose "Google (Google AI Ultra plan or Gemini API key)" → "Gemini API key"
# → Hermes checks your key tier and shows Gemini models
# → Select a model

# Start chatting
hermes chat
```

`~/.hermes/config.yaml` を直接書き換えたい場合は、Gemini ネイティブ API のベース URL を指定します。

```yaml
model:
  default: gemini-3.8-flash
  provider: gemini
  base_url: https://generativelanguage.googleapis.com/v1beta
```

そして `~/.hermes/.env` はこうなります。

```bash
GOOGLE_API_KEY=...
```

### Gemini ネイティブ API {#native-gemini-api}

おすすめのエンドポイントはこちらです。

```text
https://generativelanguage.googleapis.com/v1beta
```

Hermes はこのエンドポイントを検出するとネイティブの Gemini アダプタを使い、内部のメッセージとツールのやり取りを Gemini ネイティブのスキーマ（Gemini 3 以降は [Interactions API](#interactions-api)、それより前のモデルは `generateContent`）へ直接変換します。

- `messages[]` → Gemini の `contents[]`
- システムプロンプト → Gemini の `systemInstruction`
- ツールのスキーマ → Gemini の `functionDeclarations`
- ツールの実行結果 → Gemini の `functionResponse` パート
- ストリーミング応答 → Hermes のやり取り用のストリームチャンクへ

ツールのパラメータで `"type": ["number", "null"]` のように型を配列で書いたものは、Gemini のスカラー型と `nullable` を組み合わせた形へ変換されます。複数の型を並べたユニオンは、入れ子のプロパティや配列の要素も含めて、`anyOf` ですべての候補を残します。これは自動で行われ、MCP サーバーやプロバイダの設定を変える必要はありません。

:::note ツールのやり取りでの thought signature
Gemini 3 と Gemini 4 でツールを使うとき、Hermes は推論と関数呼び出しのステップに付く thought signature を保持し、次の往復で送り直します。これにより、複数手順にわたるエージェントの流れが正しく続きます。
:::

### ネイティブのエンドポイントを使う {#prefer-the-native-endpoint}

Google は OpenAI 互換のエンドポイントも公開しています。

```text
https://generativelanguage.googleapis.com/v1beta/openai/
```

Hermes のエージェントセッションでは、上に挙げた Gemini ネイティブのエンドポイントを選んでください。OpenAI 互換のエンドポイントは、どうしても OpenAI API との互換性が必要なときには役に立ちます。

以前に `GEMINI_BASE_URL` を `/openai` の URL に設定していた場合は、削除するか次のように書き換えます。

```bash
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
```

Google のホストのルートだけを書いたベース URL は、自動で整えられます。URL が API のバージョンの区切り（`v1beta`、`v1alpha`、`v1`、...）で終わっていなければ、Hermes が `/v1beta` を足すので、`GEMINI_BASE_URL=https://generativelanguage.googleapis.com` と書いても、`/v1beta` まで書いたときと同じように動きます。同じ整え方は Gemini の TTS のベース URL（`tts.gemini.base_url`）にも当てはまります。チャットの要求がネイティブの Gemini の経路を通るのは、ベース URL が `generativelanguage.googleapis.com` か、下で説明する Vertex AI のエクスプレス用のホストを指しているときだけです。ほかのホストにあるプロキシは OpenAI 互換のエンドポイントとして扱われるので、`/openai` の形の URL で設定してください。

### Interactions API {#interactions-api}

Google AI Studio では、Hermes は Gemini 3 以降のモデル（と `gemini-*-latest` のエイリアス）を、Google がこれらのモデル向けにすすめている [Interactions API](https://aistudio.google.com/docs/interactions-overview) を通して送ります。それより前の Gemini と Gemma のモデルは `generateContent` を使います。

どちらの API を使うかは、すべてのモデルまとめてでも、モデルごとにでも、自分で選べます。

```yaml
providers:
  gemini:
    gemini_api: generate_content    # every Gemini model
    models:
      gemini-3.8-flash:
        gemini_api: interactions    # except this one
```

どの設定にも `interactions`、`generate_content`、`auto`（既定値。上で説明した振り分けです）のいずれかを指定します。モデルごとの設定は、プロバイダ全体の設定より優先されます。変更は次のリクエストから反映され、起動し直す必要はありません。

Hermes は Interactions を状態を持たない形（`store: false`）で呼び出します。つまり、サーバー側のインタラクションの状態（`previous_interaction_id`）を使わずに毎回のリクエストで会話の履歴を送り、プロンプトのキャッシュも `generateContent` と同じように働きます。データの保持と記録は、[Gemini API の利用規約](https://ai.google.dev/gemini-api/terms)のもとで、お使いの枠によって決まります（課金を有効にした API キーには有料サービス向けの規約、無料枠のキーと Google AI Ultra プランでのサインインには無料サービス向けの規約）。API キーで `store: false` の例外になるのは長いデコード（Gemini 4 で推論の強さが `xhigh` 以上のとき）です。Google は何回かに分けたこうした応答を、保存されたインタラクションからしか続けられないため、これらのリクエストでは `store: true` を設定します。その場合、Google は標準の期間（有料枠では 55 日、無料枠では 1 日）だけデータを保持します。Interactions が使えるのは AI Studio のホスト（`generativelanguage.googleapis.com`）だけです。Vertex AI のエクスプレスやプロキシのベース URL では、常に `generateContent` が使われます。

### Vertex AI のエクスプレスモードのキー {#vertex-ai-express-mode-keys}

Google は、Google AI Studio と Vertex AI のエクスプレスモードの **どちらにも** `AQ.…` で始まるキーを出しています（従来の `AIza…` という AI Studio の形式は、順次なくなっていく予定です）。そのため、キーの頭の文字を見ても、どちらのサービス向けかは分かりません。Hermes がキーの形で経路を切り替えることはありません。どちらへ行くかを決めるのは、設定したベース URL です。既定の AI Studio のホストを使うなら、`GEMINI_API_KEY` を設定して `GEMINI_BASE_URL` は設定しないままにします。Vertex AI のエクスプレスモードのキーを使うなら、`GEMINI_BASE_URL` に `https://aiplatform.googleapis.com` を設定してください（`/v1beta1` はあってもなくても構いません）。Hermes が `publishers/google` の形まで補います。どちらのサービスも、自分向けのキーしか受け付けません。`403 PERMISSION_DENIED` が返るときは、たいていキーとホストの組み合わせが食い違っています。Hermes は、もう一方のサービスの名前を挙げた案内を添えます。ほかのホストを指すベース URL（プロキシなど）が書き換えられることはありません。エクスプレスのキーは、サービスアカウントや ADC を使う [Vertex AI プロバイダ](/hermes/docs/guides/google-vertex/)とは別のもので、そちらは API キーを必要としません。

`global` のロケーションでしか提供されていないモデル（Gemini 4 Argon）には、ロケーションを付けないエクスプレスのホストからは届きません。このホストは `us-central1` へつながるためです。こうしたモデルを使うときは、ベース URL をプロジェクト付きの形 `https://aiplatform.googleapis.com/v1beta1/projects/<project>/locations/global` にしてください。Hermes が同じように `…/publishers/google` の形まで補います。

:::warning すでにエクスプレスのキーを使っている方への注意
以前の Hermes は `AQ.` という頭の文字を見分けて、そうしたキーを自動で `aiplatform.googleapis.com` へ振り向けていました。そのため、案内も「`GEMINI_API_KEY` にエクスプレスのキーを入れて、`GEMINI_BASE_URL` は設定しないまま」というものでした。この自動の振り向けはなくなりました。`GEMINI_BASE_URL` を設定していないと、チャットも `hermes doctor` も読み上げも、すべて AI Studio のホストへ向かうので、Vertex のエクスプレスのキーではそこで `403 PERMISSION_DENIED` が返ります。`~/.hermes/.env` に `GEMINI_BASE_URL=https://aiplatform.googleapis.com` を一度書き加えて（あるいはプロバイダ側の `base_url` を設定して）、起動し直してください。
:::

### 使えるモデル（Gemini API キー） {#available-models-gemini-api-key}

`hermes model` の選択画面には、Hermes のプロバイダ登録簿で管理している Gemini モデルが並びます。`Gemini API key` でよく選ばれるのは次のものです。

| モデル | ID | 補足 |
|---|---|---|
| Gemini 4 Neon | `gemini-4-neon` | 1M のコンテキスト枠を持つ Gemini 4 モデル。1 回のリクエストで 64K まで出力でき（長いデコードなら最大 1M）、思考レベル `xhigh` も使える。有料枠のみ |
| Gemini Helium | `gemini-helium` | 1M のコンテキストウィンドウ。思考レベルは `minimal` から `xhigh` まで（既定は `high`）。一時的な別名は `gemini-4-helium` |
| Gemini 4 Hydrogen | `gemini-4-hydrogen` | 日々のコーディングやエージェント作業に向いた、速い Gemini 4 モデル。枠と長いデコードは Argon と同じで、さらに思考レベル `xhigh` も使える。無料枠と有料枠のどちらでも使える |
| Gemini 4 Carbon | `gemini-4-carbon` | いちばん強力な推論モデル。1 往復あたりの思考は Argon より多く、枠、長いデコード、料金は Argon と同じ。有料枠のみ |
| Gemini 4 Argon | `gemini-4-argon` | 看板の推論モデル。入力と出力で共有する 1M の枠を持ち、長いデコードで最大 1M トークンまで出力できる |
| Gemini 3.8 Flash | `gemini-3.8-flash` | 長い工程のエージェント作業やコーディングに向いた、おすすめの既定の Flash |
| Gemini 3.7 Flash | `gemini-3.7-flash` | 速度・性能・画像などの理解のバランスが良いモデル |
| Gemini 3.1 Pro Preview | `gemini-3.1-pro-preview` | 推論・数学・コーディング向けのモデル |
| Gemini 3.5 Flash-Lite | `gemini-3.5-flash-lite` | 軽い作業向けの、いちばん速く安い選択肢 |

:::warning Gemini 2.5 の提供終了（12 月 1 日）
Google は **12 月 1 日**に Gemini 2.5 のチャットモデルの提供を終了します。`config.yaml` や補助的な処理の上書き設定でまだ Gemini 2.5 のモデルを指定している場合は、現在の後継モデルへ移してください。

- `gemini-2.5-pro` → `gemini-3.8-flash`（または `gemini-4-hydrogen` / `gemini-4-carbon`）
- `gemini-2.5-flash` → `gemini-3.5-flash-lite`（または `gemini-3.8-flash`）
:::

使えるモデルは時期によって変わります。モデルが消えていたり、手元のキーで有効になっていなかったりしたら、もう一度 `hermes model` を実行して、その時点の一覧から選び直してください。

:::info モデル ID
Google を直接使うときは、`google/gemini-3.8-flash` のような OpenRouter 形式の ID ではなく、`gemini-3.8-flash` や `gemini-4-hydrogen` のような Gemini ネイティブのモデル ID を使ってください。
:::

### Gemini 4 の推論の強さと長いデコード（API キー） {#gemini-4-reasoning-effort-and-long-decode-api-key}

`Gemini API key` では、Gemini 4 Argon と Gemini 4 Carbon は常に思考します。Hermes は推論の強さ（`/reasoning`、`agent.reasoning_effort`）を `thinkingLevel` へ次のように割り当てます。

| Hermes の推論の強さ | `thinkingLevel` | 出力全体の上限 |
|---|---|---|
| `none`, `minimal`, `low` | `low`（`none` のときは思考を表示しない） | 1 回のリクエストの上限 |
| `medium`（Google の既定値） | `medium` | 1 回のリクエストの上限 |
| `high` | `high` | 1 回のリクエストの上限 |
| `xhigh` | `high` | 262,144 トークン（長いデコード） |
| `max`, `ultra` | `high` | 1,048,576 トークンから入力分を引いた量（長いデコード） |

Gemini 4 Hydrogen と Gemini 4 Neon には、4 段階目のレベル `xhigh` があります。Hydrogen と Neon では、推論の強さが `xhigh`、`max`、`ultra` のとき、Hermes は `xhigh` を送ります。出力全体の上限は上の表と同じです。Google が Hydrogen と Neon に設定している既定のレベルは `high` です。

Gemini Helium（`gemini-helium`、一時的な別名は `gemini-4-helium`）は、`minimal`、`low`、`medium`、`high`（Google の既定）、`xhigh` の 5 段階に対応しています。Argon、Carbon、Hydrogen、Neon は `minimal` を受け付けず `low` にとどまりますが、Helium では、Hermes は `none` と `minimal` を `minimal` に対応づけ（`none` のときは思考を表示しません）、`xhigh`、`max`、`ultra` には `xhigh` を送ります。

長いデコードを使わない場合、1 回のリクエストは、ストリーミングなら 65,536 トークン（ストリーミングでなければ 32,768 トークン）を出力したところで止まります。この数には思考の分も含まれます。`xhigh` か `max` のときは、Hermes が `maxOutputTokens` を引き上げます。さらに、リクエストが 1 回分の上限に達してもまだ予算が残っているとき（`finishReason: CONTINUATION`）は、Google の `continuationToken` を付けて同じリクエストを送り直し、モデルが書き終えるまで続けます。こうして何回かに分けた応答は、1 つの返答にまとめられます。

複数回に分けたときの使用量は、Google の課金と同じ数え方で報告されます。送り直すたびにプロンプトとそれまでの出力をもう一度読み込むので、入力の合計は実際のコンテキストよりはるかに大きくなります。Hermes は料金をこの合計で計算しますが、コンテキストの圧縮とコンテキストの残量表示には最初の 1 回目のプロンプトの大きさを渡します。そのため、長いデコードを使った 1 往復が原因で圧縮が早まることはありません。長いデコードが動くのは、API キーで使うネイティブのエンドポイント（AI Studio と Vertex AI のエクスプレスモード）だけです。Google の `/openai` 互換エンドポイント、OpenRouter、[Vertex AI プロバイダ](/hermes/docs/guides/google-vertex/)では、1 回のリクエストの上限で止まります。

### latest のエイリアス {#latest-aliases}

Google は Gemini のモデルファミリーについて、追従して動くエイリアスを公開しています。`gemini-pro-latest`、`gemini-flash-latest`、`gemini-flash-lite-latest` を使うと、Hermes の設定を書き換えなくても、Google 側で中身のモデルが自動で新しくなります。ただし、新しいモデルの料金が変わると、API キーで支払う金額にも影響することがあります。

| エイリアス | 現在指しているもの | 補足 |
|---|---|---|
| `gemini-pro-latest` | 最新の Gemini Pro モデル | Google が現時点で標準としている Pro を使いたいときに |
| `gemini-flash-latest` | 最新の Gemini Flash モデル | Google が現時点で標準としている Flash を使いたいときに |
| `gemini-flash-lite-latest` | 最新の Gemini Flash-Lite モデル | Google AI Ultra プランと Gemini API キーのどちらでも使える |

```yaml
model:
  default: gemini-pro-latest
  provider: gemini
  base_url: https://generativelanguage.googleapis.com/v1beta
```

毎回きっちり同じ結果を再現したいなら、`gemini-4-hydrogen` や `gemini-3.8-flash` のように明示的なモデル ID を選んでください。

### Gemini API 経由の Gemma {#gemma-via-the-gemini-api}

Google は Gemma のモデルも Gemini API から公開しています（`Gemini API key` のみで、Google AI Ultra プランでは使えません）。Hermes はこれらを Google のモデルとして認識しますが、処理量がとても小さい Gemma は既定の選択画面から隠しています。長く動かすエージェントのセッションに、評価用のモデルをうっかり選んでしまわないようにするためです。

評価に使いやすい ID には次のものがあります。

| モデル | ID | 補足 |
|---|---|---|
| Gemma 4 31B IT | `gemma-4-31b-it` | 大きめの Gemma。互換性や品質を確かめるのに向く |
| Gemma 4 26B A4B IT | `gemma-4-26b-a4b-it` | 使えるときは、動作パラメータの少ない小さめの派生版 |

これらは Gemini API のキーで試せる評価用の選択肢と考えるのが良いでしょう。Google の Gemma API は無料枠だけの提供で、上限も本番向けの Gemini モデルに比べて低いため、Hermes のエージェントを継続的に動かすなら、有料の Gemini モデル、自前で立てた環境、あるいは十分な割り当てのある別のプロバイダへ移るのが普通です。

Gemma 4 は既定で思考し、受け付ける思考レベルは 2 つだけです。Hermes は `/reasoning none`、`minimal`、`low`、`medium` を、思考のトークンを使わない `minimal` に割り当て、`high` 以上を `high` に割り当てます。

選択画面に出てこない Gemma を使いたいときは、直接指定します。

```yaml
model:
  default: gemma-4-31b-it
  provider: gemini
  base_url: https://generativelanguage.googleapis.com/v1beta
```

---

## 会話の途中でモデルを切り替える {#switching-models-mid-session}

会話の最中に `/model` コマンドを使うと、設定済みのプロバイダにあるモデルを切り替えられます。

```text
/model gemini-4-hydrogen
/model gemini-4-neon
/model gemini-4-carbon
/model gemini-3.5-flash-lite
/model gemini-flash-lite-latest
/model gemini-3.8-flash
```

Google をまだ設定していない場合は、いったんセッションを抜けて先に `hermes model` を実行してください。`/model` は設定済みのプロバイダとモデルのあいだで切り替えるだけで、新しくサインインを始めたり、新しい API キーを聞いたりはしません。

## 診断 {#diagnostics}

```bash
hermes doctor
```

doctor は、Google のサインインの認証情報か `GOOGLE_API_KEY` / `GEMINI_API_KEY` を解決できるか、そして設定したプロバイダが使える状態かを確認します。

## ゲートウェイ（メッセージのやり取り） {#gateway-messaging-platforms}

Gemini は Hermes のゲートウェイが対応するすべてのサービス（Telegram、Discord、Slack、WhatsApp、LINE、Feishu など）で動きます。**Google AI Ultra プラン**か **Gemini API キー**のどちらかを先に設定したら、あとはいつもどおりゲートウェイを起動します。

```bash
hermes gateway setup
hermes gateway start
```

ゲートウェイは `config.yaml` を読み、同じ Gemini の設定をそのまま使います。

## うまくいかないとき {#troubleshooting}

### Google AI Ultra プランで月ごとの利用枠に達した（`429`） {#monthly-allowance-reached-on-google-ai-ultra-plan-429}

サードパーティのアプリで使える Google AI Ultra の月ごとの利用枠に達しています。対応するすべての Gemini モデルがこの共有の月ごとの枠を使うので、Google AI Ultra プランのまま別の Gemini モデルに切り替えても `429` が返ります。次のいずれかで対応してください。

- 月ごとの利用枠が持ち回りでリセットされるのを待つ
- **`Gemini API key`**（[aistudio.google.com/apikey](https://aistudio.google.com/apikey)）に切り替えて、中断せずに続ける（Google AI Ultra の契約者は、[Google AI Studio で毎月の Gemini API クレジットを受け取る](https://aistudio.google.com/learn/use-google-ai-plan-credits-in-ai-studio)こともできます）

### プランが対象外（`403` / `402`） {#plan-not-eligible-403--402}

Google AI Ultra プランでのサインインには、サインインした個人の Google アカウントで **Google AI Ultra** を契約中であることが必要です。契約が別のプランだったり、切れていたり、7 日分の許可の途中で下位プランになったりした場合は、[https://ai.dev/ultra](https://ai.dev/ultra) から上位プランにするか、代わりに **`Gemini API key`** を設定してください。

### 7 日でセッションが切れた {#session-expired-after-7-days}

Google AI Ultra プランの許可はサインインから 7 日で切れ、裏で自動更新されることはありません。もう一度 `hermes model` → **Google (Google AI Ultra plan or Gemini API key)** → **Sign in with Google (AI Ultra)** を実行する（または Hermes Desktop の設定からサインインし直す）と、さらに 7 日間使えるようになります。

### 認証情報をリモートの VM にコピーしたらサインインに失敗する {#sign-in-fails-after-copying-credentials-to-a-remote-vm}

認証情報は、サインインを完了したマシンに結び付いています。リモートの VM にコピーした認証情報のファイルを消し、[SSH のポート転送か、コールバック URL の手での貼り付け](#sign-in-on-remote-vms-containers-and-ssh-hosts)を使って、リモートのホストで直接サインインしてください。

### 地域が対応していない（`400`） {#region-not-supported-400}

Gemini API はすべての地域で使えるわけではありません。[Google の対応地域](https://ai.google.dev/gemini-api/docs/available-regions)で、お住まいの場所が対応しているか確かめてください。

### 「Gemini native client requires an API key」と出る {#gemini-native-client-requires-an-api-key}

`Gemini API key` の方法を使っているときに、Hermes が使える API キーを見つけられませんでした。次のどちらかを `~/.hermes/.env` に追加してください。

```bash
GOOGLE_API_KEY=...
# or
GEMINI_API_KEY=...
```

そのあと、もう一度 `hermes model` を実行します。

### 「This Google API key is on the free tier」と出る {#this-google-api-key-is-on-the-free-tier}

Hermes は設定のときに Gemini の API キーを調べます。ツールの利用、やり直し、履歴の圧縮、補助的な処理などで何度もモデルを呼ぶため、無料枠の割り当てはエージェントの数往復で尽きてしまうことがあります。

キーがひもづいている Google Cloud プロジェクトで課金を有効にし、必要ならキーを作り直してから、もう一度 `hermes model` を実行してください。対象となる契約があるなら、**Google AI Ultra プラン**でサインインする方法もあります。

### 「404 model not found」と出る {#404-model-not-found}

選んだモデルが、そのアカウント、地域、キーでは使えません。もう一度 `hermes model` を実行し、その時点の一覧から対応しているモデルを選んでください。

### `hermes model` に Gemma のモデルが出てこない {#gemma-model-is-not-shown-in-hermes-model}

Hermes は処理量の小さい Gemma を既定で選択画面から隠しています。`Gemini API key` であえて試したい場合は、`~/.hermes/config.yaml` にモデル ID を直接書いてください。

### Gemma で「429 quota exceeded」と出る {#429-quota-exceeded-on-gemma}

Gemini API から使える Gemma は評価には便利ですが、Gemini API の無料枠の上限は低めです。互換性の確認までにとどめ、続けてエージェントを動かすなら有料の Gemini モデル、Google AI Ultra プラン、または別のプロバイダに切り替えてください。

### OpenAI 互換のエンドポイントが設定されている {#openai-compatible-endpoint-is-configured}

`~/.hermes/.env` に次の行がないか確認します。

```bash
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
```

ネイティブのエンドポイントに書き換えるか、この上書き自体を消します。

```bash
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
```

### ツール呼び出しがスキーマのエラーで失敗する {#tool-calling-fails-with-schema-errors}

Hermes を新しくしてから `hermes model` を実行し直してください。ネイティブの Gemini アダプタは、Gemini の厳しめな関数宣言の形式に合わせてツールのスキーマを整えます。古いビルドや独自のエンドポイントでは、これが行われないことがあります。

## 関連 {#related}

- [AI プロバイダ](/hermes/docs/integrations/providers/)
- [Google Vertex AI](/hermes/docs/guides/google-vertex/) — Google Cloud のサービスアカウントや ADC を使って Gemini を使う
- [設定](/hermes/docs/user-guide/configuration/)
- [予備のプロバイダ](/hermes/docs/user-guide/features/fallback-providers/)
- [AWS Bedrock](/hermes/docs/guides/aws-bedrock/) — AWS の認証情報を使ったクラウド側のネイティブ連携
