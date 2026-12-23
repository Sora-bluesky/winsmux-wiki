---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "AWS Bedrock"
description: "Hermes Agent を Amazon Bedrock で使う — ネイティブの Converse API、Anthropic SDK 経由の振り分け、Bedrock Mantle 経由の OpenAI モデル、IAM 認証、Guardrails、クロスリージョン推論"
upstream_path: guides/aws-bedrock.md
upstream_blob: aee0b9d19bf31d105ff4f08142217c333b89939f
sources:
  - https://hermes-agent.nousresearch.com/docs/guides/aws-bedrock
---

# AWS Bedrock {#aws-bedrock}

このページの Python 依存関係のコマンドは、
[PM で準備したソースのチェックアウト](/hermes/docs/reference/package-management/#developer-workflow)を前提にしています。
依存関係を変えたら、チェックアウトを有効化し直して Hermes を再起動してください。

Hermes Agent は Amazon Bedrock をネイティブのプロバイダーとして扱います。そのため Bedrock のエコシステムをそのまま使えます。IAM 認証、Guardrails、クロスリージョン推論プロファイル、そしてすべての基盤モデルが対象です。

Hermes は、モデルの系統ごとに最も適した API へ振り分けます。

| モデルの系統 | 使う API | 理由 |
|---|---|---|
| Anthropic Claude | Anthropic SDK（`AnthropicBedrock`） | プロンプトキャッシュ、思考の予算、状況に応じた思考など、Converse では使えない機能があるため |
| OpenAI GPT-6（Astra、Sol、Luna）、GPT-6.1（Sol、Terra）、GPT-5.6（Sol、Terra、Luna）、GPT-5.5、GPT-5.4 を素の `openai.*` ID で指定した場合 | Bedrock Mantle の **OpenAI Responses** エンドポイント（`bedrock-mantle.<region>.api.aws/openai/v1`） | Bedrock Mantle は、そのリージョン内で使う素の ID を受け付けます。`bedrock-runtime` は受け付けません |
| 同じ OpenAI のモデルを `us.` または `global.` の推論プロファイル ID で指定した場合 | ネイティブの **Converse API**（`bedrock-runtime`） | クロスリージョンのプロファイルは `bedrock-runtime` にしかありません。モデルカードでも、そこでは Converse が対応済みと書かれています |
| それ以外すべて（Nova、DeepSeek、Llama、GPT-OSS など） | ネイティブの **Converse API**（`bedrock-runtime`） | Guardrails、推論プロファイル、逐次配信など Bedrock の機能を一通り使えるため |

3 つの経路はどれも同じ AWS の認証情報チェーンとリージョンの決め方を共有するので、別々に設定する必要はありません。Mantle のエンドポイントへのリクエストは、`AWS_BEARER_TOKEN_BEDROCK` が設定されていればそれで認証され、なければ通常の boto3 の認証情報チェーンを使って SigV4 で署名されます。

ネイティブの Claude の経路では、`AWS_BEARER_TOKEN_BEDROCK` が IAM のキーや `AWS_PROFILE` よりも優先されます。複数のエージェントを扱うゲートウェイでは、この選択に有効なエージェントの認証情報が使われます。そのエージェントにベアラートークンがなければ、起動時の環境にベアラートークンがあっても、そのエージェントに設定された IAM の認証情報が使われます。単独で実行する場合、ベアラートークンが設定されていなければ、通常の AWS の認証情報チェーンがそのまま使われます。この仕組みは、コンテキストの圧縮やタイトルの生成など、補助的な Claude の呼び出しにも適用されます。

## 事前に必要なもの {#prerequisites}

- **AWS の認証情報** — [boto3 の認証情報チェーン](https://boto3.amazonaws.com/v1/documentation/api/latest/guide/credentials.html)が対応しているものならどれでも使えます。
  - IAM インスタンスロール（EC2・ECS・Lambda なら設定は不要です）
  - `AWS_ACCESS_KEY_ID` と `AWS_SECRET_ACCESS_KEY` の環境変数
  - SSO や名前付きプロファイルを使う場合の `AWS_PROFILE`
  - ローカル開発なら `aws configure`
- **boto3** — `cd ~/.hermes/hermes-agent && python -c "import pm; pm.sync_venv(['bedrock'], explicit=True)"` を実行すると入ります。
- **IAM の権限** — 最低限、次のものが必要です。
  - 推論のための `bedrock:InvokeModel` と `bedrock:InvokeModelWithResponseStream`
  - モデル検出のための `bedrock:ListFoundationModels` と `bedrock:ListInferenceProfiles`
  - `bedrock:GetInferenceProfile`（`model.default` にアプリケーション推論プロファイルの ARN を指定する場合だけ必要です。包まれているモデルからコンテキストウィンドウの大きさを決めるために使います）

:::tip EC2 / ECS / Lambda
AWS 上で動かすなら、`AmazonBedrockFullAccess` を付けた IAM ロールをアタッチするだけで済みます。API キーも `.env` の設定も要りません。Hermes がインスタンスロールを自動で見つけます。
:::

## すぐ使い始める {#quick-start}

```bash
# Install with Bedrock support
cd ~/.hermes/hermes-agent && python -c "import pm; pm.sync_venv(['bedrock'], explicit=True)"

# Select Bedrock as your provider
hermes model
# → Choose "More providers..." → "AWS Bedrock"
# → Select your region and model

# Start chatting
hermes chat
```

## 設定 {#configuration}

`hermes model` を実行したあと、`~/.hermes/config.yaml` は次のような内容になります。

```yaml
model:
  default: us.anthropic.claude-sonnet-4-6
  provider: bedrock
  base_url: https://bedrock-runtime.us-east-2.amazonaws.com

bedrock:
  region: us-east-2
```

### リージョン {#region}

AWS のリージョンは次のいずれかの方法で指定します（上にあるものほど優先されます）。

1. `config.yaml` の `bedrock.region`
2. 環境変数 `AWS_REGION`
3. 環境変数 `AWS_DEFAULT_REGION`
4. 既定値の `us-east-1`

### Mantle での Ultrafast {#ultrafast-on-mantle}

**`us-east-1` の Mantle で使う GPT-6.1 Sol** に限り、CLI とメッセージングゲートウェイのターンを組み立てる処理が、
既存の `agent.service_tier: ultrafast` 設定に対応しています。

```yaml
model:
  provider: bedrock
  default: openai.gpt-6.1-sol
bedrock:
  region: us-east-1
agent:
  service_tier: ultrafast
```

こう設定すると、`https://bedrock-mantle.us-east-1.api.aws/openai/v1` にある既存の Responses 経路を通して
`service_tier: "ultrafast"` が送られます。この経路に決まった場合は、CLI で `/fast ultrafast` も使えます。
既定のティアで使うには `agent.service_tier: normal` を設定してください（項目ごと省いてもかまいません）。
これまでのベアラートークンや IAM 署名の経路は変わりません。
Ultrafast は自分で選んで有効にする有料のオプションで、ただの `/fast fast` が Ultrafast を指すわけではありません。

- **対象範囲：** 有効になるのは、この Mantle エンドポイント上の `openai.gpt-6.1-sol` だけです。
  このモデルでは、Priority、Flex、Reserved や、auto/cold の高速ウィンドウは有効になりません。
- **ランタイムのプロファイル：** AWS は `us.openai.gpt-6.1-sol` と `global.openai.gpt-6.1-sol` についても、
  Responses 経由の Ultrafast を案内しています。ただし Hermes は、これらの ID を引き続き Converse 経由で送ります。
  この設定でそれらの Ultrafast の経路が有効になることはなく、使う API が切り替わることも、
  Ultrafast が Converse の `serviceTier` に置き換えられることもありません。
- **ほかの入口：** この設定で、速度を選ぶピッカーやゲートウェイの `/fast` コマンドに Bedrock の Ultrafast が加わるわけではありません。
  `request_overrides` を組み立てずに `service_tier` だけを設定するコンストラクターでは、これまでの制限がそのまま残ります。
- **サービス側の動き：** ティアを指定しても、実際にそのティアで処理されたことや、アカウントで使えることの証明にはなりません。
  プロバイダーからの応答を確認してください。この連携の検証には、AWS での実際の推論は使っていません。

料金と提供状況については、[AWS の Sol のサービスティアに関するドキュメント](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-openai-gpt-6-1-sol.html#model-card-openai-gpt-6-1-sol-tiers)を見てください。
Mantle の Responses ではガードレールが適用されません。
ティアを指定したいというだけの理由で、ガードレールに頼っているワークロードを Converse から切り替えないでください。

### Guardrails {#guardrails}

すべてのモデル呼び出しに [Amazon Bedrock Guardrails](https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html) を適用するには、次のように書きます。

```yaml
bedrock:
  region: us-east-2
  guardrail:
    guardrail_identifier: "abc123def456"  # From the Bedrock console
    guardrail_version: "1"                # Version number or "DRAFT"
    stream_processing_mode: "async"       # "sync" or "async"
    trace: "disabled"                     # "enabled", "disabled", or "enabled_full"
```

ガードレールは、Converse の経路では `guardrailConfig` として、Claude の経路では Anthropic Bedrock SDK 経由の InvokeModel ヘッダーとして渡されます（そのためプロンプトキャッシュと思考はそのまま使えます）。ガードレールに引っかかったリクエストは、モデルの文章としてではなく、内容フィルターによる拒否として返ってきます。`stream_processing_mode` が効くのは Converse だけです。

AWS は、素の `openai.gpt-*` ID が使う Mantle の Responses エンドポイントにはガードレールを適用しません（[AWS のドキュメント](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-mantle.html)）。ガードレールが必要な場面では、`us.` や `global.` の OpenAI 推論プロファイルのように、Converse から提供されるモデルを選んでください。

### モデルの自動検出 {#model-discovery}

Hermes は Bedrock のコントロールプレーン経由で、使えるモデルを自動的に見つけます。この動きは次のように調整できます。

```yaml
bedrock:
  discovery:
    enabled: true
    provider_filter: ["anthropic", "amazon"]  # Only show these providers
    refresh_interval: 3600                     # Cache for 1 hour
```

### プロンプトキャッシュ（cachePoint） {#prompt-caching-cachepoint}

Hermes は Bedrock の **Converse API** 経路で、システムプロンプト・ツール定義・最新メッセージのあとに `cachePoint` マーカーを差し込み、プロンプトキャッシュを自動で効かせます。ただし `cachePoint` ブロックに対応していないモデルへ送ると `ValidationException` が返るため、マーカーを付けるのは動作が確認済みの許可リストにあるモデル（Anthropic Claude と Amazon Nova のモデル ID）だけです。知らないモデルにはキャッシュマーカーを付けません。Claude のモデルは通常 AnthropicBedrock SDK の経路を通り、そちらは独自のプロンプトキャッシュを持っています。Converse の `cachePoint` 経路が受け持つのは Nova と、ベアラートークンを使う Claude のフォールバックです。設定は不要で、キャッシュの読み書きは使用量の集計に現れます。

### コンテキストウィンドウの実測 {#context-window-probing}

コンテキストウィンドウが Hermes の静的な一覧に載っていないモデルについては、わざと大きすぎるリクエストを決まった段階（およそ 130 万トークンと 220 万トークン）で送り、Bedrock の長さ検証エラーに含まれる `maximum` の値を読み取って、実際の上限を調べられます。こうして得た値は静的な一覧と同じメタデータキャッシュに入ります。古いキャッシュがモデルの実際のウィンドウより小さい値を報告している場合（たとえば 100 万トークンのウィンドウが正式提供される前に作られた項目など）は、自動的に破棄されて大きいほうの既知の値が使われます。

Anthropic・OpenAI・xAI のモデルで静的な一覧に行がない場合、Hermes は汎用のモデルカタログ（`agent/model_metadata.py`）にあるそのモデル系統のウィンドウを使います。これにより、Bedrock 用の一覧が更新される前でも、新しいティアに実際のウィンドウが割り当てられます。ほかのベンダーのカタログの行は、ベンダーに直接つないだ場合のウィンドウで、Bedrock で提供される値を超えることがあります（Llama 3 8B は Bedrock では 8K です）。そのため、それらのモデルにはカタログの値を流用しません。

どこにも情報がないモデルには、Hermes は 128,000 トークンの予備値を使い、そのモデル名を示す WARNING をログに出します。バナー、ステータスバー、`/usage`、`/model`、ゲートウェイのセッション行では、このウィンドウに `fallback` と表示され、検出した上限と取り違えないようになっています。`config.yaml` の `model.context_length`（または `model_overrides.bedrock.<model id>.context_window`）に、そのモデルの実際のウィンドウの大きさを設定してください。

**アプリケーション推論プロファイル。** `arn:aws:bedrock:us-west-2:123456789012:application-inference-profile/abcdef123456` のような ARN はモデル名を含まないため、実測でも静的な一覧でも大きさを決められません。Hermes はその ARN のリージョンで `bedrock:GetInferenceProfile` を呼び、プロファイルが包んでいるモデルからウィンドウの大きさを決めます（Claude Sonnet 4.6 を包んでいるプロファイルなら 100 万トークン）。この権限がない場合は既定の 128,000 トークンが適用され、どのプロファイルかを示す WARNING が出ます。どちらの場合も `model.context_length` を明示すれば上書きできます。

## 使えるモデル {#available-models}

Bedrock のモデルは、オンデマンド呼び出しでは**推論プロファイル ID** を使います。`hermes model` のピッカーがこれを自動で表示し、おすすめのモデルが上に並びます。

| モデル | ID | 備考 |
|-------|-----|-------|
| Claude Sonnet 4.6 | `us.anthropic.claude-sonnet-4-6` | おすすめ。速度と能力のバランスが最も良い |
| Claude Opus 4.6 | `us.anthropic.claude-opus-4-6-v1` | 最も高性能 |
| Claude Haiku 4.5 | `us.anthropic.claude-haiku-4-5-20251001-v1:0` | Claude の中で最速 |
| OpenAI GPT-6 Astra | `openai.gpt-6-astra` | OpenAI でいちばん高性能なモデル。ウィンドウは 1,050,000 トークン |
| OpenAI GPT-6.1 Sol | `openai.gpt-6.1-sol` | ウィンドウは 100 万トークン。Mantle のリージョン内アクセスは `us-east-1` だけです |
| OpenAI GPT-6.1 Terra | `openai.gpt-6.1-terra` | バランス型の Terra ティア。ウィンドウは 1,050,000 トークン |
| OpenAI GPT-6 Sol | `openai.gpt-6-sol` | コーディングやエージェント的な作業向け。ウィンドウは 1,050,000 トークン |
| OpenAI GPT-6 Luna | `openai.gpt-6-luna` | 範囲を絞った大量の作業向け。ウィンドウは 1,050,000 トークン |
| OpenAI GPT-5.6 Sol | `openai.gpt-5.6-sol` | ウィンドウは 1,050,000 トークン |
| OpenAI GPT-5.6 Terra | `openai.gpt-5.6-terra` | バランス型。ウィンドウは 1,050,000 トークン |
| OpenAI GPT-5.6 Luna | `openai.gpt-5.6-luna` | 高速で安価。ウィンドウは 1,050,000 トークン |
| OpenAI GPT-5.5 | `openai.gpt-5.5` | Mantle のみ。推論プロファイルはありません |
| OpenAI GPT-5.4 | `openai.gpt-5.4` | ウィンドウは 1,050,000 トークン |
| Amazon Nova Pro | `us.amazon.nova-pro-v1:0` | Amazon の主力 |
| Amazon Nova Micro | `us.amazon.nova-micro-v1:0` | 最速・最安 |
| DeepSeek V3.2 | `deepseek.v3.2` | 性能の高いオープンモデル |
| Llama 4 Scout 17B | `us.meta.llama4-scout-17b-instruct-v1:0` | Meta の最新モデル |

:::info クロスリージョン推論
`us.` で始まるモデルはクロスリージョン推論プロファイルを使い、AWS の複数リージョンにまたがって容量に余裕を持たせ、障害時は自動で切り替わります。`global.` で始まるモデルは、世界中の利用可能なリージョンへ振り分けられます。

OpenAI のモデルには、エンドポイントの形が 2 つあります。素の `openai.*` ID はリージョン内で使う形で、Hermes は設定したリージョンにある Bedrock Mantle の Responses エンドポイントへ送ります。`us.openai.*` と `global.openai.*` の ID はクロスリージョンの推論プロファイルで、Hermes はほかの推論プロファイルと同じく、Converse API を通して `bedrock-runtime` へ送ります。モデルがどのプロファイルを持ち、Mantle がどのリージョンで提供しているかは、AWS の各モデルカードに載っています。
:::

## 会話の途中でモデルを切り替える {#switching-models-mid-session}

会話中に `/model` コマンドを使います。

```
/model us.amazon.nova-pro-v1:0
/model deepseek.v3.2
/model us.anthropic.claude-opus-4-6-v1
```

## 診断 {#diagnostics}

```bash
hermes doctor
```

doctor は次の点を調べます。

- AWS の認証情報が使える状態か（環境変数・IAM ロール・SSO）
- `boto3` が入っているか
- Bedrock API に到達できるか（ListFoundationModels）
- 自分のリージョンで使えるモデルがいくつあるか

## ゲートウェイ（メッセージングの各サービス） {#gateway-messaging-platforms}

Bedrock は Hermes のゲートウェイが対応するすべてのサービス（Telegram・Discord・Slack・Feishu など）で使えます。プロバイダーとして Bedrock を設定したうえで、いつもどおりゲートウェイを起動してください。

```bash
hermes gateway setup
hermes gateway start
```

ゲートウェイは `config.yaml` を読み、同じ Bedrock プロバイダーの設定を使います。

## うまくいかないとき {#troubleshooting}

### 「No API key found」「No AWS credentials」と出る {#no-api-key-found--no-aws-credentials}

Hermes は次の順に認証情報を探します。

1. `AWS_BEARER_TOKEN_BEDROCK`
2. `AWS_ACCESS_KEY_ID` と `AWS_SECRET_ACCESS_KEY`
3. `AWS_PROFILE`
4. EC2 のインスタンスメタデータ（IMDS）
5. ECS のコンテナ認証情報
6. Lambda の実行ロール

どれも見つからない場合は、`aws configure` を実行するか、実行中のインスタンスに IAM ロールをアタッチしてください。

### 「Invocation of model ID ... with on-demand throughput isn't supported」と出る {#invocation-of-model-id--with-on-demand-throughput-isnt-supported}

素の基盤モデル ID ではなく、**推論プロファイル ID**（`us.` または `global.` で始まるもの）を使ってください。たとえば次のようになります。

- ❌ `anthropic.claude-sonnet-4-6`
- ✅ `us.anthropic.claude-sonnet-4-6`

### 「ThrottlingException」と出る {#throttlingexception}

Bedrock のモデルごとのレート上限に達しています。Hermes は間隔を空けながら自動で再試行します。上限を上げたい場合は、[AWS Service Quotas コンソール](https://console.aws.amazon.com/servicequotas/)から引き上げを申請してください。

## AWS へのワンクリック展開 {#one-click-aws-deployment}

CloudFormation を使って EC2 上に自動で構築したい場合はこちらです。

**[sample-hermes-agent-on-aws-with-bedrock](https://github.com/JiaDe-Wu/sample-hermes-agent-on-aws-with-bedrock)** — VPC・IAM ロール・EC2 インスタンスを作り、Bedrock の設定まで自動で済ませます。どのリージョンにもワンクリックで展開できます。
