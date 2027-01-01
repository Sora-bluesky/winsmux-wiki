---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "フォールバックプロバイダー"
description: "メインのモデルが使えなくなったとき、控えの LLM プロバイダーへ自動で切り替わるように設定します。"
upstream_path: user-guide/features/fallback-providers.md
upstream_blob: 4ed1fb2aca42c83af0afb4490d2cfbf0745c5eb4
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/fallback-providers
---

# フォールバックプロバイダー {#fallback-providers}

Hermes Agent には、プロバイダー側で問題が起きてもセッションを止めないための仕組みが 3 層あります。

1. **[認証情報プール](/hermes/docs/user-guide/features/credential-pools/)** — *同じ*プロバイダーの複数の API キーを順に使い回します（最初に試されます）
2. **メインモデルのフォールバック** — メインのモデルが失敗したときに、*別の* provider:model へ自動で切り替えます
3. **補助タスクのフォールバック** — 画像認識や圧縮といった脇のタスクについて、独立にプロバイダーを解決します

認証情報プールは同一プロバイダー内でのキーの持ち回り（たとえば OpenRouter のキーを複数持つ場合）を担当します。このページで扱うのは、プロバイダーをまたぐフォールバックです。どちらも任意の機能で、互いに独立して動きます。

## メインモデルのフォールバック {#primary-model-fallback}

メインの LLM プロバイダーでエラーが起きたとき — レート制限、サーバー過負荷、認証失敗、接続断など — Hermes は会話を失うことなく、セッションの途中で控えの provider:model のペアへ自動的に切り替えられます。

### 設定 {#configuration}

いちばん簡単なのは、対話式のマネージャーを使う方法です。

```bash
hermes fallback
```

`hermes fallback` は `hermes model` と同じプロバイダー選択画面をそのまま使います。プロバイダーの一覧も、認証情報の入力も、検証のしかたも同じです。連鎖の管理には `add`、`list`（別名 `ls`）、`remove`（別名 `rm`）、`clear` のサブコマンドを使い、連鎖が正しく動くかどうかは `check` で確かめます（[連鎖の確認](#checking-the-chain)を参照）。変更内容は `config.yaml` のトップレベルにある `fallback_providers:` のリストへ保存されます。

YAML を直接書きたい場合は、`~/.hermes/config.yaml` のトップレベルに `fallback_providers` のリストを追加します。

```yaml
fallback_providers:
  - provider: openrouter
    model: anthropic/claude-sonnet-4
```

各エントリーには `provider` と `model` の両方が必要です。どちらかが欠けているエントリー（および `custom/my-model` のような文字列だけのエントリー）は無視されます。その際 Hermes は、無視したエントリーを 1 つずつ挙げた警告を 1 回だけログに残します。また、`hermes fallback list` / `hermes fallback check` では、そうしたエントリーが位置（`fallback_providers[1]`）と欠けているキーで示されます。エントリーに書かれた値そのものが表示されることはありません。

レート制限の応答が制限の解ける時刻を示している場合、メインはちょうどその時刻まで控えに回されます（何も示さないプロバイダーには、60 秒から 4 時間まで伸びていく指数的な待ち時間が適用されます）。必要なら、メインがすぐに使えるようになるときは切り替えないようにもできます。

```yaml
fallback:
  min_switch_reset_seconds: 120   # 0 (default) = always switch
```

| キー | 初期値 | 効果 |
|-----|---------|--------|
| `fallback.min_switch_reset_seconds` | `0`（無効） | レート制限を受けたメインが示した解除までの時間がこの秒数より短い場合、控えには切り替えません。代わりに、再試行の待ち時間でその間をやり過ごします。 |
| `fallback.on_usage_window` | `false`（無効） | Nous のプランで一定期間ごとの利用上限に達したとき（HTTP 402 `usage_window_and_credits_exhausted`）は、通常そこでターンが終わります。別のモデルを選ぶかどうかは利用者が決めることだからです。`true` にすると、この 402 でもレート制限のときと同じように `fallback_providers` を順にたどります。メインはプランの上限がリセットされるまで使われず、その後また使われるようになります。人が見ていないゲートウェイのチャンネルや cron ジョブで役立ちます。 |

Gemini の控えのエントリーは `gemini`、`google`、`google-gemini`、`google-ai-studio` のどれでも書けます
（公式の `google` プラグインが提供します。新しく導入した環境には既定で入っています。無ければ
`hermes plugins install google` を実行してください）。Google 純正の API エンドポイントでは、いずれも純正の Gemini クライアントを使い、
`generationConfig.thinkingConfig` の読み替えも行われます。OpenAI 互換の独自ベース URL を指定した場合は、
これまでどおり互換クライアントのほうを使います。

:::note `fallback_model` と `fallback_providers` の違い
`fallback_providers`（複数形・リスト）が現行の設定の形で、複数の控えを順に試せます。`fallback_model`（単数形）は控えを 1 つだけ指定する古いキーです。Hermes は後方互換のためにこちらも今なお尊重しますが、`hermes fallback` が書き込むのは現行の `fallback_providers` キーで、書き込みのときに古い設定を移行します。両方が設定されている場合は `fallback_providers` が優先されます。
:::

### 連鎖の確認 {#checking-the-chain}

`hermes fallback check` を使うと、エージェントのセッションを起動しなくても、フォールバックの切り替えが各エントリーまで進んだときにそのエントリーが動くかどうかを確かめられます。

```bash
hermes fallback check            # static: resolve each entry and its credentials, no inference
hermes fallback check --live     # also send one minimal request per entry, in parallel
hermes fallback check --live --json
```

各エントリーは、フォールバックの切り替えが解決するときとまったく同じやり方で解決されます（その `provider`、`model`、`base_url` と `api_key`/`key_env`）。連鎖を順にたどることはしないので、あるエントリーの問題が別のエントリーに隠れて見えなくなることはありません。`--live` は、静的な確認で準備ができているエントリーごとに、そのプロバイダー自身の API（OpenAI 互換、Anthropic Messages、Codex Responses、Bedrock、ACP）を通じて短い補完のリクエストを 1 回送ります。再試行はしません（SDK の再試行は切ってあります。ストリーミングを拒む Anthropic のエンドポイントに対しては、アダプターがいつも行う非ストリーミングでの再送が 1 回だけ行われます）。別のプロバイダーが代わりに答えることもありません。空の応答や壊れた応答、状態が `failed`/`cancelled` の応答、選択肢にエラーを報告している応答（OpenRouter の `finish_reason: "error"`）は失敗として数えます（トークン上限に達した `incomplete` は、答えたものとして数えます）。HTTP 200 の本文に載せて中継されたプロバイダーのエラーは、そこに書かれたリクエストエラーと同じように報告されます。プロバイダーが別のモデルを報告した場合、そのエントリーは `model_mismatch` として失敗します（要求したモデルの日付付きスナップショット、たとえば `gpt-4o` に対する `gpt-4o-2024-08-06` は一致として数えます）。報告されたモデルが何の裏付けにもならない場合は、モデルの確認を飛ばします。Anthropic Messages と Codex Responses のアダプターは実際に応答したモデルを明かさず、Azure はデプロイ名ではなく元のモデルを報告し、ルーターのメタモデル（`openrouter/auto`、`@preset/...`、`<model>@preset/...`）は自分が選んだモデルの名前で答え、Bedrock の ARN はそのまま返ってこず、ローカルやプライベートネットワークのサーバー（llama.cpp、LM Studio、Ollama、LAN 内のマシン）は仮の名前を報告することが多いからです。ライブのリクエストのタイムアウトは、プロバイダーに `request_timeout_seconds` が設定されていればその値（切り替えのときと同じです）、なければ 30 秒です。ストリーミングのリクエストでは、このタイムアウトは答え全体ではなく、1 回ごとの読み取りに適用されます。Bedrock（AWS SDK の認証情報チェーン）や外部プロセスのプロバイダーは、静的な確認に通っても経路が解決できるというだけの意味です。実際に動くことを確かめるには `--live` を使ってください。静的モードは推論のリクエストを送りませんが、認証情報はセッションと同じやり方で解決するので、期限の近い OAuth トークンが更新されて保存されることがあります。`provider: auto`（呼び出しごとにバックエンドを選ぶ）や `provider: moa`（複数のモデルへ振り分けるプリセット）のエントリーは決まった 1 つの経路ではないため、ライブのリクエストは送られず、静的な確認の判定のままになります。ライブのリクエストは、フォールバックの切り替えが組み立てるのと同じクライアントへ送られます。Nous と Codex のエントリーでは、切り替えのときと同じく、そのクライアントが保存済みのログイン情報を使います。

準備ができていないエントリーが 1 つでもあると、コマンドは終了ステータス 1 で終わります。そのため、cron ジョブや CI でこの結果を通過の条件にできます。`--json` を付けると、`profile`、`live`、`ready`、`checked_at`、`dropped_entries`（書かれているのに連鎖が無視するエントリーそれぞれの位置と理由）と、エントリーごとの結果（`provider`、`model`、`base_url`、`api_mode`、`auth_source`、`configured`、`auth_ready`、`inference_ready`、`latency_ms`、`model_returned`、`error_class`、`error`、`ready`、`status`）を出力します。`status` は `ready`、`ready (static)`、`config`、`auth`、`model_mismatch`、`live_response`（使える補完が含まれていない応答）、またはリクエストが失敗した場合の `live_<reason>`（`live_auth`、`live_timeout`、`live_rate_limit`、`live_model_not_found` など）のいずれかです。認証情報が表示されることはなく、プロバイダーのエラー文は伏せ字にされます。別のプロファイルの連鎖を確かめるには `hermes -p <profile> fallback check` を使います。

### 対応プロバイダー {#supported-providers}

| プロバイダー | 値 | 必要なもの |
|----------|-------|-------------|
| AI Gateway | `ai-gateway` | `AI_GATEWAY_API_KEY` |
| OpenRouter | `openrouter` | `OPENROUTER_API_KEY` |
| Nous Portal | `nous` | `hermes setup --portal`（新規）または `hermes auth add nous`（OAuth） |
| OpenAI Codex | `openai-codex` | `hermes model` → **ChatGPT または Codex のサブスクリプション**（ChatGPT OAuth） |
| Anthropic | `anthropic` | `ANTHROPIC_API_KEY` または Claude Code の認証情報 |
| z.ai / GLM | `zai` | `GLM_API_KEY` |
| Kimi / Moonshot | `kimi-coding` | `KIMI_API_KEY` |
| MiniMax | `minimax` | `MINIMAX_API_KEY` |
| MiniMax（中国） | `minimax-cn` | `MINIMAX_CN_API_KEY` |
| DeepSeek | `deepseek` | `DEEPSEEK_API_KEY` |
| NVIDIA NIM | `nvidia` | `NVIDIA_API_KEY`（任意: `NVIDIA_BASE_URL`） |
| GMI Cloud | `gmi` | `GMI_API_KEY`（任意: `GMI_BASE_URL`） |
| Upstage Solar | `upstage`（別名 `solar`） | `UPSTAGE_API_KEY`（任意: `UPSTAGE_BASE_URL`） |
| StepFun | `stepfun` | `STEPFUN_API_KEY`（任意: `STEPFUN_BASE_URL`） |
| Ollama Cloud | `ollama-cloud` | `OLLAMA_API_KEY` |
| Google AI Studio（公式の `google` プラグイン） | `gemini` | `GOOGLE_API_KEY`（別名: `GEMINI_API_KEY`） |
| xAI（Grok） | `xai`（別名 `grok`） | `XAI_API_KEY`（任意: `XAI_BASE_URL`） |
| xAI Grok OAuth（SuperGrok） | `xai-oauth`（別名 `grok-oauth`） | `hermes model` → xAI Grok OAuth（ブラウザーでログイン。SuperGrok のサブスクリプションが必要） |
| AWS Bedrock | `bedrock` | 標準の boto3 認証（`AWS_REGION` と `AWS_PROFILE` または `AWS_ACCESS_KEY_ID`） |
| Qwen Portal（OAuth） | `qwen-oauth` | 提供終了。既存の `~/.qwen/oauth_creds.json` のトークンのみ使えます（任意: `HERMES_QWEN_BASE_URL`） |
| MiniMax（OAuth） | `minimax-oauth` | `hermes model`（MiniMax ポータルの OAuth） |
| OpenCode Zen | `opencode-zen` | `OPENCODE_ZEN_API_KEY` |
| CommandCode | `commandcode`（別名 `commandcode-chat`。Claude を使う場合は `commandcode-anthropic`） | `COMMANDCODE_API_KEY` |
| OpenCode Go | `opencode-go` | `OPENCODE_GO_API_KEY` |
| Kilo Code | `kilocode` | `KILOCODE_API_KEY` |
| Ramp Router | `router` | `RAMP_ROUTER_API_KEY` |
| Xiaomi MiMo | `xiaomi` | `XIAOMI_API_KEY` |
| Arcee AI | `arcee` | `ARCEEAI_API_KEY` |
| GMI Cloud | `gmi` | `GMI_API_KEY` |
| Nebius Token Factory | `nebius-token-factory` | `NEBIUS_API_KEY` |
| Alibaba / DashScope | `alibaba` | `DASHSCOPE_API_KEY` |
| Alibaba Coding Plan | `alibaba-coding-plan` | `ALIBABA_CODING_PLAN_API_KEY`（`DASHSCOPE_API_KEY` にフォールバックします） |
| Kimi / Moonshot（中国） | `kimi-coding-cn` | `KIMI_CN_API_KEY` |
| StepFun | `stepfun` | `STEPFUN_API_KEY` |
| Tencent TokenHub | `tencent-tokenhub` | `TOKENHUB_API_KEY` |
| Tencent TokenPlan | `tencent-tokenplan` | `TOKENPLAN_API_KEY` |
| Microsoft Foundry | `azure-foundry` | `AZURE_FOUNDRY_API_KEY` と `AZURE_FOUNDRY_BASE_URL` |
| LM Studio（ローカル） | `lmstudio` | `LM_API_KEY`（ローカルなら不要）と `LM_BASE_URL` |
| ローカルの llama.cpp（Hermes が管理） | `llamacpp`（別名 `llama.cpp`、`llama-cpp`） | Hermes が管理するローカルのモデルサーバー（Desktop の **Settings → Providers → Local models**）。`base_url` は要りません。サーバーが動いていなければこの項目は飛ばされます。Hermes がローカルのモデル名を別のプロバイダーへ送ることはありません |
| Hugging Face | `huggingface` | `HF_TOKEN` |
| 独自エンドポイント | `custom` | `base_url` と `key_env`（下記参照） |
| Mixture of Agents のプリセット | `moa`（`model` にプリセット名） | 取りまとめ役に認証情報が設定してある MoA のプリセット。フォールバックではプリセット全体（参照役と取りまとめ役）が動きます。取りまとめ役だけではありません |

### 独自エンドポイントへのフォールバック {#custom-endpoint-fallback}

OpenAI 互換の独自エンドポイントを使う場合は、`base_url` と、必要に応じて `key_env` を追加します。

```yaml
fallback_providers:
  - provider: custom
    model: my-local-model
    base_url: http://localhost:8000/v1
    key_env: MY_LOCAL_KEY            # env var name containing the API key
```

### フォールバックが働く条件 {#when-fallback-triggers}

メインのモデルが次のかたちで失敗したとき、フォールバックが自動的に動きます。

- **レート制限**（HTTP 429） — 再試行を使い切ったあと
- **サーバーエラー**（HTTP 500、502、503） — 再試行を使い切ったあと
- **認証失敗**（HTTP 401、403） — ただちに（再試行しても意味がないため）
- **見つからない**（HTTP 404） — ただちに
- **不正な応答** — API が壊れた応答や空の応答を繰り返し返したとき。HTTP 200 で返ってきた本文でも、アシスタントの発言がルーターの `Connect timeout, please try again later.` だけで、生成したトークンが 0 なら、これも不正として数えます（ストリーミングかどうかを問わず、主となるやり取りでも、反復上限のまとめでも、補助的な呼び出しでも同じです）。そのため、そのまま答えとして見せずに再試行します。ストリーミング中の拒否（モデルが拒否用のチャンネルで理由を添えて断ること）は空の応答ではなく、最終結果の `content_filter` として扱われます。そのため再試行はせず、そのまま表示します。Anthropic 本来の通信では `stop_reason: refusal` が本文なしで届きます。Hermes はその応答の `stop_details` にある理由（区分と、あれば説明）を拒否のメッセージとログの行（`native_stop_reason=… stop_details=…`）に載せます。

作動すると、Hermes は次の順に処理します。

1. 控えのプロバイダーの認証情報を解決します（`key_cmd` を使う名前付きの独自プロバイダーも含みます）
2. 新しい API クライアントを組み立てます。タイムアウトやリクエスト用クライアントの作り直しをまたいで、動的な認証情報の取得元は保たれます
3. モデル・プロバイダー・クライアントをその場で差し替えます
4. 控えのモデルに合わせて推論の深さを取り直します（そのモデルの `agent.reasoning_overrides` の項目、なければ全体の `agent.reasoning_effort`）
5. 再試行のカウンターをリセットし、会話を続けます

切り替えは途切れません。会話の履歴もツール呼び出しもコンテキストもそのまま保たれます。エージェントは中断したところから、モデルだけを変えて続きを進めます。

CLI、TUI、Desktop、メッセージングプラットフォームのどの画面でも、切り替えが起きたその時点で、控えのモデルが答え始める前に知らせが表示されます。たとえば `⚠️ Model fallback: qwen4-max via alibaba could not respond (rate limit: HTTP 429: quota exceeded); using grok-5 via xai.` のような形です。括弧の中には、プロバイダー自身が返したエラーが短く縮めて表示されます。秘密の情報は伏せ字になります。チャットの準備中に切り替えが決まった場合（メッセージを送る前にメイン側の認証情報で失敗した場合）は、そのターンの始めに知らされます。この知らせは表示のためだけのもので、モデルが読む会話に入ることはありません。ほかの警告と同じく、`display.suppress_warning_notifications` を有効にしていると表示されません。利用者のメッセージなしで動くバックグラウンドのターン（バックグラウンドのプロセスが終わったときや、プラグインの定期チェックなど）では表示されません。そうしたターンの多くは返答なしに終わるためです。その場合も、切り替えはログに記録されます。次にメッセージを送ったときにまだ控えのモデルが答えている場合（クォータのエラーでは、クールダウンの間は控えのまま動きます）、そのターンでは処理が始まる前に知らせが表示されます。

同じ取り直しは、最初のリクエストの前にメインのプロバイダーの認証が失敗して CLI が**起動時に**フォールバックしたときにも起きます。控えのモデルには、メイン側のものではなく、そのモデル自身に設定された深さが渡ります。`hermes chat --reasoning <level>` を明示している場合は、この起動時の切り替えをまたいでも保たれます。その実行についての利用者の意図だからです。

:::warning フォールバックはプロンプトキャッシュを捨てます
プロンプトキャッシュは、そのリクエストを処理するモデル（そして多くのプロバイダーではアカウント）に紐づいています。フォールバックが働くと、新しい provider:model にはその会話のキャッシュされた前半部分がありません。そのため次のリクエストでは履歴全体を読み直すことになり、約 75〜90% 割り引かれたキャッシュ料金ではなく、入力トークンの正規の料金がかかります。ターンが終わってメインへ戻るときも同じで、メインに戻った最初のリクエストもやはり全文の読み直しになります（メイン側のキャッシュの有効期限が切れていなければ別です）。これは避けられません。障害の最中でも動き続けるための代価です。ただ、プロバイダーの間を行き来する長いセッションが、動かずにいるセッションよりはっきり高くつくのはこのためです。
:::

:::info セッション単位ではなくターン単位
フォールバックは**ターン単位**です。新しいユーザーメッセージごとに、メインのモデルに戻った状態から始まります。ターンの途中でメインが失敗した場合、フォールバックはそのターンにだけ働きます。次のメッセージでは、Hermes はもう一度メインを試します。1 つのターンの中でフォールバックが働くのは最大 1 回までで、控えのほうも失敗した場合は通常のエラー処理（再試行、そのあとエラーメッセージ）に移ります。こうすることで、ターン内で切り替えが連鎖するのを防ぎつつ、メインのモデルには毎ターン新しい機会を与えられます。

このターン単位の再試行は**リセット時刻を見ています**。メイン側の認証情報がレート制限のリセット時刻を返していて、それがまだ来ていない場合（Claude Pro/Max の 5 時間枠や Codex の週次上限といったサブスクリプションの枠は、これを時間単位や日単位で返します）、Hermes は失敗が分かっている再試行を飛ばし、リセットが過ぎるまで控えのまま動きます。1 ターンあたり 2 回の無駄なプロバイダー切り替え（と 2 回のプロンプトキャッシュ破棄）を避けるためです。リセット時刻を過ぎた瞬間から、次のターンは自動的にメインへ戻ります。リセット時刻を過ぎるとメインは次の再試行の対象に戻りますが、それは再試行を予定に入れるものでも、立て直しを約束するものでもありません。リセット時刻を伴わない一時的な 429 は、だんだん間隔を広げるクールダウンを使います。

切り替えのときにこのクールダウンが設定されると、フォールバックの知らせにおおよその残り時間が添えられます。たとえば `Primary retry eligible in ~60 s; recovery is not guaranteed.` のような形です。レート制限以外の理由による切り替えと、すでにプロバイダーをまたいだ控えで動いている状態からの切り替えでは、新しいメインのクールダウンは知らされません。
:::

### 例 {#examples}

**Anthropic ネイティブの控えに OpenRouter を置く:**
```yaml
model:
  provider: anthropic
  default: claude-sonnet-4-6

fallback_providers:
  - provider: openrouter
    model: anthropic/claude-sonnet-4
```

**OpenRouter の控えに Nous Portal を置く:**
```yaml
model:
  provider: openrouter
  default: anthropic/claude-opus-5.5

fallback_providers:
  - provider: nous
    model: anthropic/claude-sonnet-5.5
```

**クラウドの控えにローカルのモデルを置く:**
```yaml
fallback_providers:
  - provider: custom
    model: llama-3.1-70b
    base_url: http://localhost:8000/v1
    key_env: LOCAL_API_KEY
```

**控えに Codex OAuth を置く:**
```yaml
fallback_providers:
  - provider: openai-codex
    model: gpt-6-sol
```

### フォールバックが効く場所 {#where-fallback-works}

| 場面 | フォールバック対応 |
|---------|-------------------|
| CLI のセッション（対話形式と `hermes -z` の一回きりの実行） | ✔（主プロバイダーの資格情報や残量が足りずに起動したとき、セッションの途中、そしてチャットを開いたまま連鎖を足したり直したりしたときは次のやり取りから効きます） |
| メッセージングゲートウェイ（Telegram、Discord など） | ✔ |
| デスクトップアプリや TUI のチャット | ✔（チャットを開いたまま連鎖を足したり直したりしたときは、次のやり取りから効きます） |
| サブエージェントへの委任 | ✔（`delegation.fallback_providers` が設定されていればそれを使います。設定がなければ、モデルを固定していない子だけが親の連鎖を引き継ぎます。`[]` で無効にできます） |
| cron ジョブ | ✔（固定していないジョブは設定済みの連鎖を引き継ぎます。自分の provider/model/base_url を持つジョブは、その連鎖へ切り替わることはありません） |
| `provider: auto` の補助タスク | ✔（タスクごとのフォールバックを試し、次にメインのフォールバック連鎖、それから組み込みの補助用探索へ進みます） |

:::tip
メインのフォールバック連鎖には環境変数がありません。設定は `config.yaml` か `hermes fallback` だけで行います。これは意図的な設計です。フォールバックの設定は熟慮のうえで決めるものであって、シェルに残った古い export に上書きされてよいものではないからです。
:::

---

## 補助タスクのフォールバック {#auxiliary-task-fallback}

Hermes は脇のタスクに、別の軽量なモデルを使います。タスクごとに独自のプロバイダー解決の連鎖があり、それがそのまま組み込みのフォールバックとして働きます。

### 独立にプロバイダーを解決するタスク {#tasks-with-independent-provider-resolution}

| タスク | 何をするか | 設定キー |
|------|-------------|-----------|
| 画像認識 | 画像の解析、ブラウザーのスクリーンショット | `auxiliary.vision` |
| 圧縮 | コンテキスト圧縮の要約 | `auxiliary.compression` |
| MCP | MCP の補助的な処理 | `auxiliary.mcp` |
| 承認 | コマンド承認の賢い判定 | `auxiliary.approval` |
| タイトル生成 | セッションのタイトルの要約 | `auxiliary.title_generation` |
| レビュー | `/review` のレビュー担当サブエージェント（1 回の LLM 呼び出しではなく、エージェントまるごと） | `auxiliary.review` |
| トリアージの仕様化 | `hermes kanban specify` とダッシュボードの ✨ ボタン。一行のトリアージ用タスクを実際の仕様へ膨らませます | `auxiliary.triage_specifier` |

### 自動判定の連鎖 {#auto-detection-chain}

タスクのプロバイダーが `"auto"`（既定値）になっている場合、Hermes はまずその補助タスクにメインのプロバイダーとメインのモデルを試します。その経路が使えないか、あとで容量系のエラーで失敗した場合、Hermes は利用者が設定したフォールバックの方針に従い、そこで止まります。

```text
Main provider + main model → auxiliary.<task>.fallback_chain →
fallback_providers / fallback_model → skip the task (warn)
```

課金や使用量で失敗したときに一時的に外されるのは、失敗したその独自エンドポイントだけで、補助タスクの健全性のクールダウンの間だけです。`custom` として登録された経路がまとめて外れるわけではありません。ベース URL の違う健全なローカルのエンドポイントは、引き続き控えとしても、そのあとの自動の割り振りの先としても選ばれます。同じ独自エンドポイントの別名どうしは、健全性の状態を共有します。組み込みのプロバイダーは、これまでどおりアカウントを共有する形の健全性の確認を行います。

タスクごとの連鎖がいちばん的確なので、書かれていればそれが優先されます。トップレベルの `fallback_providers` の連鎖はメインのエージェントが使うのと同じ方針なので、無料のみ・同一プロバイダーのみといったフォールバックの決まりごとも、`auto` の補助タスクにそのまま適用されます。

**組み込みのテキスト用探索連鎖（圧縮、タイトル生成など）:**

```text
OpenRouter → Nous Portal → Custom endpoint → Codex OAuth →
API-key providers (z.ai, Kimi, MiniMax, Xiaomi MiMo, Hugging Face, Anthropic) → give up
```

**組み込みの画像認識用探索連鎖:**

```text
Main provider (if vision-capable) → OpenRouter → Nous Portal →
Codex OAuth → Anthropic → Custom endpoint → give up
```

これらの組み込みの連鎖が動くのは、**メインのプロバイダーが選ばれていないときだけ**です（`model.provider: auto` または未設定）。メインのプロバイダーを選んだあとは、メインの経路が使えず `fallback_chain` / `fallback_providers` も無い場合、補助タスクは警告を出して飛ばされます。たまたまログインしている別のプロバイダーを推測して使うことはしません。期限切れの xAI や Codex のセッションが、知らないうちに Nous Portal や OpenRouter の残高で課金されることがあってはならないからです。フォールバックが必要なら宣言してください。

### 補助プロバイダーの設定 {#configuring-auxiliary-providers}

タスクはそれぞれ独立に `config.yaml` で設定できます。

```yaml
auxiliary:
  vision:
    provider: "auto"              # auto | openrouter | nous | codex | main | anthropic
    model: ""                     # e.g. "openai/gpt-4o"
    base_url: ""                  # direct endpoint (takes precedence over provider)
    api_key: ""                   # API key for base_url

  compression:
    provider: "auto"
    model: ""
    fallback_chain:              # optional, task-specific fallback policy
      - provider: openrouter
        model: inclusionai/ring-2.6-1t:free

  mcp:
    provider: "auto"
    model: ""
```

上のタスクはどれも同じ **provider / model / base_url** のかたちに従います。各タスクは自前の `fallback_chain` を宣言することもできます。省略した場合、`provider: auto` はトップレベルの `fallback_providers` の連鎖を使います（組み込みの探索連鎖が使われるのは、メインのプロバイダーが選ばれていないときだけです）。

コンテキスト圧縮は `auxiliary.compression` の下で設定します。

```yaml
auxiliary:
  compression:
    provider: main                                    # Same provider options as other auxiliary tasks
    model: google/gemini-3-flash-preview
    base_url: null                                    # Custom OpenAI-compatible endpoint
```

メインのフォールバック連鎖はこう書きます。

```yaml
fallback_providers:
  - provider: openrouter
    model: anthropic/claude-sonnet-4
    # base_url: http://localhost:8000/v1             # Optional custom endpoint
```

補助・圧縮・フォールバックの 3 つは、どれも同じ考え方で動きます。`provider` で誰にリクエストを処理させるかを選び、`model` でどのモデルを使うかを選び、`base_url` で独自のエンドポイントを指す（こちらはプロバイダーの指定を上書きします）というかたちです。

### 補助タスクで指定できるプロバイダー {#provider-options-for-auxiliary-tasks}

ここに挙げる選択肢が使えるのは `auxiliary:`、`compression:`、`fallback_providers:` のエントリーだけです。トップレベルの `model.provider` に `"main"` を指定することは**できません**。独自エンドポイントを使いたい場合は、`model:` のセクションで `provider: custom` を指定してください（[AI プロバイダー](/hermes/docs/integrations/providers/)を参照）。

| プロバイダー | 説明 | 必要なもの |
|----------|-------------|-------------|
| `"auto"` | 動くものが見つかるまで順に試します（既定値） | プロバイダーが少なくとも 1 つ設定されていること |
| `"openrouter"` | OpenRouter を強制します | `OPENROUTER_API_KEY` |
| `"nous"` | Nous Portal を強制します | `hermes auth` |
| `"codex"` | Codex OAuth を強制します | `hermes model` → ChatGPT または Codex のサブスクリプション |
| `"main"` | メインのエージェントが使っているプロバイダーをそのまま使います（補助タスク専用） | メインのプロバイダーが有効に設定されていること |
| `"anthropic"` | Anthropic ネイティブを強制します | `ANTHROPIC_API_KEY` または Claude Code の認証情報 |
| `"llamacpp"` | Hermes が管理するローカルの llama.cpp サーバーを強制します | ローカルのモデルサーバーが動いていること。止まっているときも、ローカルのモデル名が別のプロバイダーへ送られることはありません |

### エンドポイントの直接指定 {#direct-endpoint-override}

どの補助タスクでも、`base_url` を設定するとプロバイダーの解決を丸ごと飛ばして、そのエンドポイントへ直接リクエストを送ります。

```yaml
auxiliary:
  vision:
    base_url: "http://localhost:1234/v1"
    api_key: "local-key"
    model: "qwen2.5-vl"
```

`base_url` は `provider` より優先されます。認証には設定された `api_key` が使われます。未設定の場合に代わりに `OPENAI_API_KEY` が使われるのは、送り先が OpenAI のホスト（`*.openai.com`、`*.openai.azure.com`）か、そのキーと組になっている `OPENAI_BASE_URL` とまったく同じ URL のときだけです。独自エンドポイントに `OPENROUTER_API_KEY` が流用されることは**ありません**。

---

## 補助タスクの容量エラーによるフォールバック {#auxiliary-capacity-error-fallback}

補助タスクのプロバイダーを明示的に指定した場合（たとえば `auxiliary.vision.provider: glm`）、Hermes はそれを利用者の希望として扱います。ただし、そのプロバイダーが**容量エラー**（HTTP 402 の支払い要求、HTTP 429 の日次クォータ枯渇、接続失敗）によってリクエストを物理的に処理できないときは、黙って失敗するのではなく、次の層をたどってフォールバックします。

1. **一次の補助プロバイダー** — 利用者が設定したもの（常に最初に試されます）
2. **`auxiliary.<task>.fallback_chain`** — タスクごとの上書きリスト（書いていれば）
3. **メインエージェントのプロバイダーとモデル** — 最後の安全網（連鎖を書いていなくても常に試されます）
4. **警告して再送出** — すべての層が失敗した場合、Hermes は WARNING レベルで `Auxiliary <task>: ... all fallbacks exhausted` を記録し、元のエラーを再送出します

一時的な HTTP 429 のレート制限（`Retry-After: ...`）は容量の問題ではなくリクエスト側の制約として扱われます。明示的なプロバイダー指定が尊重され、フォールバックのはしごは**動きません**。明示指定の門をくぐり抜けるのは、日次・月次のクォータ枯渇、支払いエラー、接続失敗だけです。

**明示したプロバイダーで認証エラー（HTTP 401）が起きた場合**は、手順 2 だけをたどります。`auxiliary.<task>.fallback_chain` を書いていれば、その項目を順に試します（連鎖の途中の項目がリクエストの最中に落ちた場合は、次の項目へ引き継ぎます）。メインエージェントのモデルと自動判定の連鎖は参照しません。そのタスクをそれらに任せると宣言していないからです。連鎖がなければ、従来どおり認証エラーでそのタスクは失敗します。認証は認証情報の単位で効くので、同じプロバイダー名の連鎖の項目は飛ばされます。ただし、その項目が独自の `api_key` または `key_env` で別のアカウントを指定している場合は飛ばされません。別のプロバイダーを指定する方法でも構いません（`providers:` に立てた別の項目も、別のプロバイダーとして数えます）。

`provider: auto` を使っている（補助プロバイダーを明示していない）場合は、手順 2〜3 の代わりに従来の自動判定の連鎖が走ります。その最初の一歩がすでにメインエージェントのモデルなので、`auto` の利用者は設定ゼロで同じ結果を得られます。

### 任意: タスクごとのフォールバック連鎖 {#optional-per-task-fallback-chain}

「まずメインエージェントのモデル」とは違う順番にしたい場合は、`fallback_chain` を明示的に設定します。各エントリーには少なくとも `provider` が必要で、`model`、`base_url`、`api_key` は任意です。

```yaml
auxiliary:
  vision:
    provider: glm
    model: glm-4v-flash
    fallback_chain:
      - provider: openrouter
        model: google/gemini-3.8-flash
      - provider: nous
        model: anthropic/claude-sonnet-5.5

  compression:
    provider: openrouter
    fallback_chain:
      - provider: openai-api
        model: gpt-4o-mini
        timeout: 240            # optional — this candidate's own deadline (seconds)
```

フォールバックを効かせるために `fallback_chain` を設定する必要は**ありません**。メインエージェントによる安全網は設定の有無にかかわらず動きます。既定とは違う順番にしたいときにだけ使ってください。

`fallback_chain` の各エントリーは、自分の `timeout`（秒）を宣言することもできます。宣言しない場合、控えの候補はタスク全体のタイムアウトを引き継ぎますが、その値は一次のプロバイダーに合わせて調整されているかもしれません。エントリーごとに `timeout` を書けば、遅くても確実な控え（たとえば大きなコンテキストを扱う要約器）に、一次側の時計で打ち切られることなく必要な時間を与えられます。

### フォールバックを引き起こすプロバイダーのクォータエラー {#provider-quota-errors-that-trigger-fallback}

Hermes は次のものを、402 のクレジット枯渇と同等の容量問題として扱います（一時的なレート制限としては扱いません）。

- Bedrock / LiteLLM: `Too many tokens per day`、`daily limit`、`tokens per day`
- Vertex AI / GCP: `quota exceeded`、`resource exhausted`、`RESOURCE_EXHAUSTED`
- 汎用: `daily quota`、`quota_exceeded`

使っているプロバイダーが日次クォータ枯渇を別の文言で返していて、Hermes がフォールバックしない場合、それは不具合です。エラー文字列をそのまま添えて issue を立ててください。

---

## コンテキスト圧縮のフォールバック {#context-compression-fallback}

コンテキスト圧縮は、要約をどのモデルとプロバイダーに任せるかを `auxiliary.compression` の設定ブロックで決めます。

```yaml
auxiliary:
  compression:
    provider: "auto"                              # auto | openrouter | nous | main
    model: "google/gemini-3-flash-preview"
```

:::info 古い設定の移行
`compression.summary_model` / `compression.summary_provider` / `compression.summary_base_url` を使っている古い設定は、最初の読み込み時に `auxiliary.compression.*` へ自動的に移行されます（設定バージョン 17）。
:::

圧縮に使えるプロバイダーが 1 つもない場合、Hermes はセッションを落とすのではなく、要約を作らずに会話の途中のターンを捨てます。

---

## 委任時のプロバイダー上書き {#delegation-provider-override}

`delegate_task` で立ち上がったサブエージェントは、親エージェントのメインのフォールバック連鎖を引き継ぎます。そのうえで、コストを抑えるためにサブエージェントだけ別の provider:model のペアへ回すこともできます。

```yaml
delegation:
  provider: "openrouter"                      # override provider for all subagents
  model: "google/gemini-3-flash-preview"      # override model
  # base_url: "http://localhost:1234/v1"      # or use a direct endpoint
  # api_key: "local-key"
```

設定の詳細は[サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/)を参照してください。

---

## cron ジョブのプロバイダー {#cron-job-providers}

固定していない cron ジョブは、設定された `fallback_providers` の連鎖（または旧来の `fallback_model`）を引き継ぎます。実行の前に主プロバイダーの認証情報が解決できなかった場合も、実行の途中でプロバイダーがエラーを返した場合も同じです。自分のプロバイダー・モデル・エンドポイントに固定したジョブは、引き継ぎ**ません**。その経路が失敗すれば、実行は失敗します（同じプロバイダーの[認証情報プール](/hermes/docs/user-guide/configuration/#credential-pool-strategies)での巡回は引き続き効きます）。これは、固定した[委任](/hermes/docs/user-guide/features/delegation/)の子の振る舞いと同じです。cron ジョブを固定するには、そのジョブ自身に `provider` と `model` の上書きを設定します。

```python
cronjob(
    action="create",
    schedule="every 2h",
    prompt="Check server status",
    provider="openrouter",
    model="google/gemini-3-flash-preview"
)
```

あるジョブでフォールバックを使い続けたい場合は、固定せずに、代わりに `cron.model` / `cron.model_provider` でモデルを選びます。詳しくは[定時タスク（cron）](/hermes/docs/user-guide/features/cron/#provider-recovery)を参照してください。

---

## まとめ {#summary}

| 機能 | フォールバックの仕組み | 設定場所 |
|---------|-------------------|----------------|
| メインエージェントのモデル | config.yaml の `fallback_providers`。エラー時にターン単位で切り替わり、毎ターン、メインに戻ります | `fallback_providers:`（トップレベルのリスト） |
| 補助タスク全般 — auto の利用者 | 容量エラー時に自動判定の連鎖をひととおり実行します（まずメインエージェントのモデル、次にプロバイダーの連鎖） | `auxiliary.<task>.provider: auto` |
| 補助タスク全般 — プロバイダー明示 | 容量エラーのとき `fallback_chain`（設定していれば）→ メインエージェントのモデル → 警告して送出。認証エラー（401）は `fallback_chain` だけをたどります | `auxiliary.<task>.fallback_chain` |
| 画像認識 | 上記の多層方式に加え、OpenRouter への内部的な再試行 | `auxiliary.vision` |
| コンテキスト圧縮 | 上記の多層方式。どの層も使えない場合は要約なしに劣化します | `auxiliary.compression` |
| MCP の補助処理 | 上記の多層方式 | `auxiliary.mcp` |
| 承認の判定 | 上記の多層方式 | `auxiliary.approval` |
| タイトル生成 | 上記の多層方式 | `auxiliary.title_generation` |
| トリアージの仕様化 | 上記の多層方式 | `auxiliary.triage_specifier` |
| 委任 | `delegation.fallback_providers` が書かれていればそれを使います。書かれていなければ、モデルを固定していない子だけが親の連鎖を引き継ぎます | `delegation.provider` / `delegation.model` / `delegation.fallback_providers` |
| cron ジョブ | 固定していないジョブは設定された `fallback_providers` の連鎖を引き継ぎます。自分の `provider` / `model` / `base_url` を持つジョブは、その連鎖へ切り替わることはありません | ジョブごとの `provider` / `model`、または `cron.model` / `cron.model_provider` |
