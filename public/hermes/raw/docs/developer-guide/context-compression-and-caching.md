---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "コンテキストの圧縮とキャッシュ"
description: ""
upstream_path: developer-guide/context-compression-and-caching.md
upstream_blob: 6c8a4b60f26b40eaa05c416e3fb0bd2e6557fdd3
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/context-compression-and-caching
---

# コンテキストの圧縮とキャッシュ {#context-compression-and-caching}

Hermes Agent は二重の圧縮システムと Anthropic のプロンプトキャッシュを使い、
長い会話でもコンテキストウィンドウの消費を効率よく管理します。

ソースファイル: `agent/context_engine.py`（ABC）、`agent/context_compressor.py`（既定のエンジン）、
`agent/prompt_caching.py`、`gateway/run_turn_hygiene.py`（セッションの衛生管理）、`agent/compression_facade.py`（`_compress_context` を検索してください）

## Bedrock のコンテキストウィンドウのキャッシュ {#bedrock-context-window-cache}

`agent/model_metadata.py` での Bedrock のコンテキスト解決は、次の優先順位に従います。

- **明示的な上書きが勝ちます。** 設定されたコンテキスト長は、キャッシュ・プローブ・静的な表よりも優先されます。
- **プロバイダーが確認した上限は残り続けます。** プローブの成功や、プロバイダーのエラーから学習した上限は、静的な表より小さい値であっても正式なものとして扱われます。圧縮側も再起動後に同じ値を使います。
- **古いエントリは検証し直します。** 以前の単一値のエントリには出どころの記録がなく、プローブの結果かフォールバック値かのどちらでもありえます。値の大きさからはどちらかを判別できません。
- **プローブに失敗したときは、その時点の表を使い、保存はしません。** 失敗にはメモリ上で5分のクールダウンがあり、Hermes home・エンドポイント・モデル・リージョンの単位で分かれています。期限が切れるか、キャッシュを明示的に無効化すれば、もう一度試せます。

キャッシュの場所は、いま使っている Hermes home の下の `context_length_cache.yaml` のままです。`context_lengths` は古い読み手のために単一値を保持します。追加された `bedrock_confirmed_v1` のマップが、確認済みのキーそれぞれを正確な値と結び付け、同じ書き込みの中でまとめて保存します。一般の書き込みが入ると、そのキーの出どころは消えます。古い書き手はこの追加のマップを落とすことがあり、その場合はもう一度上げ直したときに検証がやり直されます。バージョンを下げても読めますが、解決の規則は古い側のものに戻ります。

`xai.grok-4.6`（`global.` と `us.` の推論プロファイルを含む）の静的なフォールバック値は 500,000 トークンで、[AWS のモデルカード](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-xai-grok-4-6.html) に基づきます。これは Bedrock に固有の値であり、xAI の API を直接使うときのウィンドウではありません。既存の圧縮の規則はそのまま適用されます。出力用の確保もトークン数の上限の明示もない場合、小さいウィンドウ向けの 75% というしきい値の下限が効いて、このウィンドウでは 375,000 トークンで圧縮が発動します。

## 差し替え可能なコンテキストエンジン {#pluggable-context-engine}

コンテキスト管理は `ContextEngine` の ABC（`agent/context_engine.py`）の上に構築されています。組み込みの `ContextCompressor` が既定の実装ですが、プラグインで別のエンジン（たとえば Lossless Context Management）に差し替えられます。

```yaml
context:
  engine: "compressor"    # default — built-in lossy summarization
  engine: "lcm"           # example — plugin providing lossless context
```

エンジンが担うのは次の役割です。
- 圧縮をいつ実行するかの判断（`should_compress()`）
- 圧縮の実行（`compress()`）
- 必要に応じて、エージェントが呼び出せるツールの提供（たとえば `lcm_grep`）
- API レスポンスからのトークン使用量の追跡

どのエンジンを使うかは `config.yaml` の `context.engine` で設定します。解決の順序は次のとおりです。
1. `plugins/context_engine/<name>/` ディレクトリを確認する
2. 一般のプラグインシステムを確認する（`register_context_engine()`）
3. 組み込みの `ContextCompressor` にフォールバックする

プラグインのエンジンが**自動で有効になることはありません** — 利用者が `context.engine` にプラグイン名を明示的に設定する必要があります。既定の `"compressor"` は常に組み込みのものを使います。

設定は `hermes plugins` → Provider Plugins → Context Engine から行うか、`config.yaml` を直接編集してください。

コンテキストエンジンのプラグインを作る方法は [コンテキストエンジンプラグイン](/hermes/docs/developer-guide/context-engine-plugin/) を参照してください。

## 二重の圧縮システム {#dual-compression-system}

Hermes には、それぞれ独立して動く 2 つの圧縮の層があります。

```
                     ┌──────────────────────────┐
  Incoming message   │   Gateway Session Hygiene │  Fires at 85% of context
  ─────────────────► │   (pre-agent, rough est.) │  Safety net for large sessions
                     └─────────────┬────────────┘
                                   │
                                   ▼
                     ┌──────────────────────────┐
                     │   Agent ContextCompressor │  Fires at 50% of context (default)
                     │   (in-loop, real tokens)  │  Normal context management
                     └──────────────────────────┘
```

### 1. ゲートウェイのセッション衛生管理（しきい値 85%） {#1-gateway-session-hygiene-85-threshold}

`gateway/run_turn_hygiene.py` にあります（`Session hygiene` を検索してください）。これは**安全網**にあたるもので、
エージェントがメッセージを処理する前に動きます。ターンとターンのあいだにセッションが
大きくなりすぎたとき（たとえば Telegram / Discord で夜のあいだに溜まった場合）に、API の失敗を防ぎます。

- **しきい値**: モデルのコンテキスト長の 85% で固定
- **トークンの取得元**: まず直前のターンで API が実際に報告したトークン数、次にセッション行に
  保存された使用量アンカー（実測値と、それ以降に追加された分の差分。ゲートウェイを
  再起動しても残ります）、そのうえでようやく文字数ベースの
  ざっくりした推定値（`estimate_messages_tokens_rough`）を使います
- **発動条件**: `len(history) >= 4` かつ圧縮が有効なときだけ
- **目的**: エージェント自身の圧縮機構をすり抜けたセッションを拾うこと

ゲートウェイ側の衛生管理のしきい値は、エージェントの圧縮機構より意図的に高く設定されています。
これを 50%（エージェントと同じ値）にしたところ、長いゲートウェイセッションでは
毎ターン早すぎる圧縮が起きてしまいました。

### 2. エージェントの ContextCompressor（しきい値 50%、設定可能） {#2-agent-contextcompressor-50-threshold-configurable}

`agent/context_compressor.py` にあります。これが**主となる圧縮システム**で、
エージェントのツールループの内側で動き、API が報告する正確な
トークン数を参照できます。

#### トークンの数え方: プロバイダーのアンカーと、明示的な推定値へのフォールバック {#token-accounting-provider-anchors-and-explicit-heuristic-fallbacks}

圧縮の判定を行う場所（ターン開始時の事前チェック、アイドル時、API 呼び出し前の圧力判定、ツール実行後）は
いずれもまず**使用量アンカー**（`agent/usage_anchor.py`）に問い合わせます。これはプロバイダーが最後に返した
プロンプトと出力のトークン数に、そのレスポンス以降に追加されたメッセージ「だけ」のざっくりした推定値を
足したものです。アンカーは内容のフィンガープリントで課金対象のやり取りを特定するため、ゲートウェイが毎ターン
DB から履歴を読み直しても壊れません。またセッション行に保存されるので、新しいプロセス（`--resume`、
デスクトップのターンごとの `serve`）でも、保存されたやり取りが一致しているかぎり復元されます。
圧縮、セッションのリセット、Codex ネイティブの圧縮では、このアンカーはクリアされます。

内蔵エンジンの**ターン開始時と API 呼び出し前のしきい値判定**では、アンカーがない場合（最初のリクエスト、
巻き戻しや編集後の再送信）に、コンテキスト全体のざっくりした推定値がしきい値を超えていると、プロバイダーの
証拠を**1 リクエストだけ待ちます**（`should_defer_preflight_to_real_usage`）。これはコンテキストウィンドウ
全体以上の推定値になった場合も同じです。推定値が大きいことは、そのリクエストが失敗する証拠にはなりません。
モデルを切り替えた直後は古い使用量が破棄され、最初のリクエストも新しいプロバイダーが判定します。本当に
大きすぎるリクエストであれば、反応的な復旧に入る前に 1 回だけ拒否されることがあります。

待つことは、機能を止めることではありません。レスポンスが使用量を返さなければ、これまでどおり推定値による
フォールバックが使えます。すでにしきい値を超えている実測値や、プロバイダーが実際にあふれを示した場合も、
これまでどおり圧縮できます。圧縮直後のラッチは 1 回のレスポンスを待ち、そのレスポンスが使用量を含まなくても
解除されます。復旧の回数は圧縮の試行回数の上限と進捗なしの検査で抑えられていて、いつまでも再送信を
繰り返すことはありません。

これは**実測値だけを使う方針**ではありませんし、#104462 が求めた「推定値を一切使わない」という文字どおりの
受け入れ条件を満たすものでもありません。次の方針はこれまでと変わりません。

- アンカーには、プロバイダーが返したプロンプトと出力のトークン数に加えて、**追加されたメッセージの
  ざっくりした差分**が入ります（最初に追加されるアシスタントの発言は、すでに出力側の使用量に含まれています）。
  そのため、大きなツール実行結果があると、推定した差分だけでしきい値を越えることは今もあります。境界の
  フィンガープリントは、前半全体・モデル・ツール・システムプロンプトまでを対象にはしていません。
- 任意で有効にするアイドル時の圧縮は、独自の下限とクールダウンを持ち、アンカーのない圧力に対しても動きます。
  しきい値判定の「1 リクエストだけ待つ」仕組みとは別物です。
- エージェント手前のゲートウェイ衛生管理は、履歴のざっくりした推定によるフォールバックと、メッセージ数の
  安全弁を持ち続けます。再生ハーネスの `gateway` の形はやり取りの辞書を読み直すだけで、この別建ての
  衛生管理の方針を動かすわけでは**ありません**。
- ツール実行後に使用量が得られなかった場合のフォールバック、細かい圧縮、要約と末尾の大きさの決定、刈り込み、
  あふれの進捗確認は、今もローカルの推定値を使います。ネイティブの圧縮は、プロバイダー固有の担当範囲と
  チェックポイントのラッチをそのまま持ちます。

プロバイダーのトークン数え上げ用エンドポイントの利用は、引き続き見送っています。ここに残る推定値をなくすには、
方針としての決断が要ります。ここに書いたフォールバックを動き続けるための仕組みとして受け入れるか、
プロバイダーの証拠に置き換えたうえで、使用量を返さないプロバイダーでの振る舞いを決めるかです。アンカーのない
保守処理をすべて止めれば同じことになる、というわけではありません。

`evals/token_accounting/replay_gates.py` は、ウィンドウ内とウィンドウ超過での水増し、実測値がしきい値を
超えたときの制御、再読み込みと復元でのアンカー、ローカル HTTP でのあふれと使用量なしからの復旧を、実際に
圧縮を走らせつつ要約文だけは固定して確認します。これは処理の流れを台本どおりに確かめるもので、ベンダーの
トークナイザーや課金の裏付けではありません。

プロバイダー側の不透明なデータは、バイト数で値段を付けることはありません（ネイティブ圧縮のチェックポイント 1 つだけで
500 万文字になることもあります）。再送される**推論**は、それを生み出したターンでプロバイダーが報告した推論トークン数で
値段を付けます。アシスタントの各行がその数（`display_metadata.reasoning_tokens`）を持っていて、ローカルの推定
（事前チェックの発動判定、末尾の予算の計算、ゲートウェイの衛生管理）はどれもその分を計上します。プロバイダーは再送分を、
その数のとおり入力として課金します。同じリクエストを推論ありとなしで送り比べた実地の A/B では、gpt-5.6-sol は報告 2,765 に対して
課金が +2,767、grok-4.7 は報告 73 に対して +76、claude-opus-5.5 は報告 3,959 に対して +3,959 で、読める形の要約は
約 1,016 でした。圧縮のチェックポイントは今も 0 として扱われ、値段が付くのは実際の使用量が判明したときだけです。
この数が記録されるようになる前に保存された行は、暗号文の長さからプロバイダーごとに見積もった値にフォールバックします。

画像のトークン数は、ベンダーの計算式ではなく**プロバイダーの使用量から学習した**1 枚あたりのコスト
（`agent/image_token_cost.py`）で計算します。直前のアンカーからの差分に N 枚の画像が入っているレスポンスでは、
実際の `prompt_tokens` とテキストのみの見積もりとの差が N × そのプロバイダーの単価にあたります。
この値は `model@host` ごとに `~/.hermes/cache/image_token_costs.json` に保存され、ターンごとに固定されるので、
発動判定の推定、末尾の予算の計算、ゲートウェイの衛生管理がすべて同じ数字を使います。画像を含む最初のターンより前は、
一律 1,500 という既定値を使います。

#### 失敗後のクールダウンと、プロバイダーが示したあふれ {#failure-cooldown-and-provider-proven-overflow}

要約の試行が失敗したり止まったりすると、そのセッションに**失敗クールダウン**が設定されます
（60 秒 → 300 秒 → 900 秒と段階的に伸び、`compression.context_timeout_seconds` より
短くなることはありません。`state.db` に保存されます）。クールダウン中は、
しきい値による通常の圧縮は先送りされます。要約のバックエンドが壊れているときに、
毎ターン再実行してしまわないためです。タイムアウトと停止は 1 つのカウンターで段を上げます。
`finish_reason=length` で終わった要約（出力の上限に達したもので、会話の記録は残ります）は、
同じ 60 秒 → 300 秒 → 900 秒の段を、専用のカウンターで上がります。こうしておかないと、
たとえばクールダウンが切れたあとに非同期の委任の完了が届いたときなど、あとのターンが
同じ上限に達するリクエストを 30 秒おきに出し直してしまいます（#69637）。JSON のデコード、
閉じたストリーム、中身が空、といった失敗は 30 秒の一定のクールダウンのままです。
ただし次の 3 つの経路は、それでも実際に試行します。

- 手動の `/compress`（`force=True`） — クールダウンを解除して再試行します。
- 主経路が止まったあと、同じターンのうちに `fallback_chain` が行う再試行 —
  取り消された主経路自身の停止クールダウンで、これを止めてしまってはいけません（`bypass_cooldown`）。
  この固定された経路の要約の呼び出しが失敗しても、compress() は決め打ちの
  代わりの要約をそのまま確定させます（既定は `abort_on_summary_failure: false`）。
  このときログには「recovered」ではなく「committed a deterministic fallback summary」と出ます。
- **停止が続いたときは決め打ちの代替へ** — 1 回目の停止では会話の記録をそのまま残し、
  クールダウンを仕掛けたうえで、それが切れたら LLM の経路にもう一度やらせます。
  停止の種類の失敗がまだ段に残っている状態（`_consecutive_timeout_failures >= 1`）で
  その経路が*また*止まった場合、やり直しの段の最後は決め打ちの段になります。
  要約の LLM を飛ばして（`DETERMINISTIC_SUMMARY_ROUTE` の固定）ワーカーをもう一度動かし、
  いつものリース・フェンス・ウォーターマークの流れを通して、決め打ちの代わりの要約を確定させます。
  要約の呼び出しが失敗したときと同じ落とし方で、「圧縮しないまま進む」として同じ静かな詰まりに
  毎ターン入り直すのをやめるということです（#112420）。
  `abort_on_summary_failure: true` のときは、これまでどおり中断します（何も捨てません）。
  圧縮が確定すると圧縮の担当が結び直され、段の回数も戻るので、圧縮の 1 周ごとに
  LLM の経路には停止 1 回分の猶予が与えられます。ターンをまたぐ間隔や再起動後の間隔は、
  これまでどおり保存されたクールダウンの行が決めます。
- **要約のプロバイダーが混み合っているときは中断し、会話の記録を残す** — 要約の呼び出しが
  プロバイダーの過負荷のエラー（`overloaded`、`at capacity`、HTTP 529）で失敗し、
  メインモデルでの 1 回だけの再試行も失敗した場合、compress() は決め打ちの代わりの要約を
  確定させずに中断し、会話の記録をそのまま残します。警告にはその過負荷が出て
  （`failure_class=summary_overload_failure`）、空きが戻ったら `/compress` でもう一度試せます。
  認証や利用量、ネットワーク、中身が空の失敗も、もともと同じように中断します。*長引く*過負荷は
  段階が上がります（#123167）。1 つのセッションで過負荷による中断が 3 回続くと、過負荷は
  中断の理由として扱われなくなり、compress() は決め打ちの代わりの要約を確定させます
  （`failure_class=summary_overload_degraded`）。失うのは中ほどの範囲に限られ、会話の記録が
  膨らみ続けて `compression_exhausted` に至り、ゲートウェイの自動リセットでセッションを
  丸ごと失うよりはましだからです。要約が 1 回成功するとこの回数は戻ります。
  `abort_on_summary_failure: true` のときは、これまでどおり毎回中断します。
- **プロバイダーが示したあふれ** — プロバイダー自身がコンテキスト長のエラーでリクエストを拒否した場合、
  復旧の処理はクールダウンを解除しないまま、回数を区切って 1 回だけ無視します
  （`max_compression_attempts`）。ここで先送りするとセッションが行き詰まります。毎ターン
  プロバイダーに跳ね返され、次の失敗でクールダウンがさらに伸びてしまうからです（#100661）。
  その試行も失敗した場合は、通常どおりクールダウンが記録されます。

#### 試行ごとの記録 {#attempt-telemetry}

結果を返した `compress_context` の呼び出しは、どれも中身を含まない INFO 行を 1 行ログに出します。
形は `context compression attempt telemetry: {...}` で、ロガーは
`agent.conversation_compression` です。メッセージの本文、要約の本文、
注目する話題、エラーメッセージは決して含みません。

- `trigger_source` は、その試行が走った理由です。値は `manual`、`idle`、
  `turn_start_threshold`、`engine_preflight`、`pre_api`、`post_tool`、
  `gateway_hygiene`、`overflow` のどれかです。ラベルを渡さない自動の呼び出し元では
  `auto` になります。試行が始まる前に断られた場合（プールが埋まっていたとき）は
  `unknown` になります。
- `route` は、手元の圧縮器なら `hermes`、Codex のスレッドが圧縮を受け持つなら
  `codex_app_server` です。
- `commit_status` は `committed`、`aborted`、`failed`、`skipped`、`blocked` のどれかです。
  `blocked` の試行は自動の安全装置に断られたもので、その `failure_class` が
  どの安全装置かを示します（`blocked:cooldown`、`blocked:structural_backoff`、
  `blocked:ineffective`）。セッションの貸し出し（lease）の下では、`session_ownership_lost`
  （`skipped`）は別の経路がすでにセッションを切り替えたことを、
  `session_ownership_unreadable` / `cooldown_state_unreadable`（`aborted`）は
  その状態を読めなかったことを表します。`empty_transcript`（`aborted`）は、
  エンジンがメッセージを 1 件も返さず、何も確定しなかったことを表します。
- `attempt_id` はこの試行の名前、`session_id` は試行を始めたときのセッションです。
  試行がその後、切り替わった子セッションに乗り移った場合や、より新しい試行（止まったときの
  代替）が始まって巻き戻った場合でも変わりません。
  圧縮器が動く前に止まった試行や、状態を巻き戻した試行は、
  `method: none` を記録し、トークン数は出しません。前の試行の数字を流用することはありません。
- `method` は、要約をどう作ったかを示します。値は `llm_summary`、
  `aux_fallback_main`（要約用のモデルが失敗し、メインのモデルが書いたもの）、
  `deterministic_fallback`（決まった目印による要約。`items_dropped` は置き換えた
  メッセージの数）、`provider`（Codex）、`none` のどれかです。
- `messages_before` / `messages_after` と `tokens_before` / `tokens_after` /
  `tokens_reclaimed` は、確定の境界を越えた会話の記録を表します。
  `/compress here N` で残した末尾の行や、境界の目印も含みます。
  断られた候補や巻き戻された候補は会話の記録に届いていないので、その記録には
  `messages_after`、`tokens_after`、`tokens_reclaimed`、
  `items_dropped` がありません。
  `token_count_method: estimate_rough` は、これらがメッセージだけを対象にした
  大まかな推定値（システムプロンプトとツールのスキーマは除く）であることを示し、同じ条件で
  比べられるようにしています。`tool_results_pruned` と `reasoning_items_pruned` は、
  要約の前後に走った決め打ちの削除処理の回数です。

任意で有効にする共有指標 `hermes.compression.count` は、大まかなきっかけ
（`auto`、`manual`、`overflow`）だけを持ち、手元の圧縮器が実際に動かした試行だけを数えます。
断られた試行と Codex に回った試行は、ログの行にしか出ません。
NeMo Relay の実行環境が動いているときは、同じ記録に、細かな圧縮の処理と確定した先回りの削除を加えたものが、
`hermes.compaction` の印としても出力されます
（[NeMo Relay の共有指標](/hermes/docs/developer-guide/relay-shared-metrics/#compaction-marks)を参照）。

## 設定 {#configuration}

圧縮に関する設定はすべて、`config.yaml` の `compression` キーの下から読み込まれます。

```yaml
compression:
  enabled: true              # Enable/disable compression (default: true)
  threshold: 0.50            # Fraction of context window (default: 0.50 = 50%)
  # model_thresholds:        # Per-model threshold overrides (substring match,
  #   "glm-5.2": 0.40        # longest key wins). See "Per-model threshold
  #   "claude-sonnet": 0.35  # overrides" below.
  target_ratio: 0.20         # How much of threshold to keep as tail (default: 0.20)
  tail_mode: lean            # Tail retention policy: lean | legacy (default: lean)
  protect_last_n: 20         # Minimum protected tail messages (default: 20)
  min_tail_user_messages: 1  # Real user messages guaranteed in the tail (default: 1)
  codex_gpt55_autoraise: true  # gpt-5.5 on Codex OAuth: raise trigger to 85% (default: true)
  codex_gpt55_autoraise_notice: true  # Show the one-time autoraise notice (default: true)
  codex_app_server_auto: native  # native|hermes|off for Codex app-server thread compaction
  codex_responses_native: auto  # Official Codex subscriptions by default; false disables native compaction
  codex_responses_compact_threshold: null  # Server trigger, used only when native compaction is active
  in_place: true             # Compact on the same session id, no rotation (default: true)
  prepare_ahead: true        # Prepare the next summary in the background (default: true)

# Summarization model/provider configured under auxiliary:
auxiliary:
  compression:
    model: null              # Override model for summaries (default: auto-detect)
    provider: auto           # Provider: "auto", "openrouter", "nous", "main", etc.
    base_url: null           # Custom OpenAI-compatible endpoint
```

### 各パラメータの詳細 {#parameter-details}

| パラメータ | 既定値 | 範囲 | 説明 |
|-----------|---------|-------|-------------|
| `threshold` | `0.50` | 0.0-1.0 | プロンプトのトークン数が `threshold × context_length` 以上になると圧縮が発動します（512K 未満のウィンドウでは 0.75 が下限になります） |
| `threshold_tokens` | `null` | int または `null` | 発動点に対する任意の絶対値の上限です。設定すると、割合による発動点とこのトークン数の、低いほうで圧縮が走ります。`null` にすると割合だけで判断します |
| `model_thresholds` | `{}` | マップ | モデルごとに `threshold` を上書きします。キーはモデル名に対する部分一致で判定され、最も長く一致したものが勝ちます。`"<provider>:<substring>"` の形のキーは、そのプロバイダーのときだけ効きます。さらに小さいコンテキスト向けの下限がその上に適用されます（後述） |
| `target_ratio` | `0.20` | 0.10-0.80 | 末尾を保護するためのトークン予算を決めます: `threshold_tokens × target_ratio`（legacy モードのみ。`lean` は独自の上限を使います） |
| `tail_mode` | `lean` | `lean`, `legacy` | 末尾をどれだけ残すかの方針です。`legacy` は `target_ratio` の大きさの末尾をそのまま残します（大きなウィンドウのモデルでは 10 万トークン以上になります）。`lean` は`2.5% × context window` を上限つきで残し（下限 1 万、上限 2 万 5 千）、代わりに要約の側で話の続きを引き継ぎます。具体的には、識別子を保った詳しいセッションログ（同じ 1 回の要約リクエストで生成されます。lean の圧縮は 1 回の試行につき補助 LLM をちょうど 1 回だけ呼びます）、機械的に抽出したアンカーの索引（PR 番号、SHA、パス、エラー文字列 — 正規表現で取り出し、言い換えは一切しません）、実際の利用者のメッセージをすべて原文のまま引用したもの（新しいものから予算の範囲で）、そして要約で消えた内容にエージェントが再びアクセスできる `session_search` の復元ポインタです。大きすぎる領域は追加の呼び出しを起こさず、要約への入力へ均等にサンプリングされます（省略箇所には明示的な印が入ります）。50 万トークンの実セッションでの結果は、残るのが約 16 万 2 千に対して約 4 万 9 千で、復元と組み合わせたときの再現率はより高くなりました（`evals/compaction/results/` を参照）。lean の末尾に含まれる古いツール結果は、復元ポインタだけを持つ 1 行のスタブに縮められます |
| `protect_last_n` | `20` | ≥1 | 常に保持される直近メッセージの最小数 |
| `min_tail_user_messages` | `1` | ≥1 | 圧縮されない末尾に必ず残る、実際の（対応が必要な）利用者メッセージの最小数です。`1` は従来どおり直近の利用者メッセージ 1 件をアンカーにする挙動で、既定値は動作を変えません。たとえば `3` に上げると、かさばるツール出力が末尾のトークン予算を埋めていても、直近 3 回分の実際の利用者のやり取りが原文のまま残ります。中身のないプラットフォームの反響、圧縮の引き継ぎ、合成された継続の行は N に数えません。この保証は末尾のトークン予算より優先され、アンカーが区切り位置を手前に引き戻した結果、末尾が予算を超えることがあります |
| `protect_first_n` | `3` | （ハードコード） | システムプロンプトと最初のやり取りは常に保持されます |
| `idle_compact_after_seconds` | `0` | ≥0 秒 | 任意設定: この秒数だけ間が空いたあとにセッションを再開したとき、先に圧縮します（0 で無効）。空いた時間は、そのターンより前にあるやり取りの記録のうち、最も新しい行から測ります。ゲートウェイでは、キャッシュの期限際を調べる走査（30 秒ごと）（`gateway/run_watchers_idle.py`。`idle` をきっかけとするキャッシュ期限際のジョブ）でも、すべての経路でこれをバックグラウンドで実行します。チャンネルごとに設定するには `channel_overrides.<id>.idle_compact_after_seconds` を使います。コンテキストが threshold × target_ratio 以下ならスキップし、クールダウン・連続実行防止・ロックの各ガードには従います |
| `codex_gpt55_autoraise` | `true` | bool | ChatGPT Codex の OAuth 経路で gpt-5.4/5.5/5.6 と gpt-6 Astra を使うとき、発動点を 85% に引き上げます（後述）。`false` にすると全体の `threshold` のままになります |
| `codex_gpt55_autoraise_notice` | `true` | bool | Codex の gpt-5.5 で自動引き上げが起きたときの一度きりの通知を表示します。`false` にすると 85% への引き上げは残したまま、案内だけを出さなくなります |
| `codex_app_server_auto` | `native` | `native`, `hermes`, `off` | Codex app-server のセッションにおけるスレッド圧縮のモードです（後述） |
| `codex_responses_native` | `auto` | `auto`、`true`、`false` | 公式の Codex OAuth で、サーバー側の圧縮を自動で求めます。`true` にすると、条件に合うほかの Responses の経路でも有効になり、`false` にすると無効になります。ローカルの圧縮は、予備として引き続き使えます。 |
| `codex_responses_compact_threshold` | `null` | `null` または正の整数 | サーバー側の圧縮の発動点です。**ネイティブ圧縮が効いているときだけ**読まれ、ローカルの圧縮がいつ走るかは変えません。ローカルの発動点は `threshold`（割合）を `threshold_tokens` で頭打ちにしたものです。`null` の場合は、解決済みのローカルの圧縮発動点に 8,192 トークンの余裕を持たせた値に従います。正の整数を指定すると絶対値として扱われ、必要なときだけ下方向に丸められます。不正な値は自動の挙動になります。使えるローカルの発動点がない場合、自動モードは `200000` にフォールバックします |
| `in_place` | `true` | bool | 新しいセッションに切り替えず、同じセッション ID のまま圧縮します（後述） |
| `prepare_ahead` | `true` | bool | 発動点が近づいたら次の要約をバックグラウンドで書いておき、それがまだ同じメッセージを対象にしていれば、次の自動の圧縮か、引数なしの `/compress` で差し込みます（後述） |

キャッシュの期限際での圧縮は、プロンプトキャッシュのライフサイクル（`agent/prompt_cache_lifecycle/`。設定キーはありません。後述のプロンプトキャッシュを参照）のステップ 2 にあたります。どの圧縮の経路も、先に要約し、そのあとで保管します。`CompactionWindowMixin._plan_compaction_window`（`agent/context_compressor_window.py`）は何も書き込まず、境界を決めるだけです。`summary_view` は、範囲内のツール結果を元の形に戻して要約役に渡します（`clarify` の結果は絞り込んだ 1 行のままで、古いヘッドレス時代の案内はそこで落ちます）。`_commit_window` は要約ができてから初めて動きます。`tools.results.archive_compaction_drops` が、削除されたり短くされたりした元の結果をそれぞれバイト単位でそのまま `cache/pruned/` に書き出し（短い結果や重複した文字列の結果も含みます）、スタブにそのファイルを指させます。`_offload_window_results` は範囲内の結果を丸ごと保管し、lean モードでは末尾の古くなった結果を縮めます。先回りの処理（`agent/prepared_compaction.py`）は `summary_view` の行を要約するだけで何も書き込まず、保管は差し込む側の `compress()` が行います。要約が中断した場合は何も保管しません。書き込みに失敗した場合は、その結果を丸ごと残したまま圧縮を進めます。サンドボックス化されたバックエンドでは、スタブにはサンドボックスの側から読めるパスを記します（`tools.results._archive_stub_path`。`cache/pruned` は `credential_files._CACHE_DIRS` に含まれているので、docker ではこのフォルダーがバインドマウントされ、modal/ssh/daytona/vercel_sandbox では同期されます）。ただのスタブを残すのは、このフォルダーを公開しないバックエンド（プラグインやホスト型のスコープで、`_archive_backend()` が None になるもの）だけです。

### その場での圧縮（安定した単一のセッション ID） {#in-place-compaction-single-stable-session-id}

`compression.in_place: true`（既定値）では、圧縮は**同じセッション ID の上で、生きているメッセージ一覧を書き換えます**。システムプロンプトが組み直され、要約された中間部分が差し込まれ、圧縮前のやり取りは同じ ID のもとでソフトにアーカイブされます（セッションストア上は `active=0, compacted=1`）。これらは `session_search` から引き続き検索でき、復元も可能で、削除されることはありません。`parent_session_id` の連鎖も `name #N` の番号の振り直しもなく、1 つの会話は生涯を通じて 1 つの永続的な ID を保ちます。これによって、セッションのローテーションに起因する不具合の一群（`/goal` の状態が失われる、セッションが孤立する、境界をまたいだ検索が抜ける）が解消しました。

利用する側は、セッション ID の差分を見るのではなくモードを見ます。

- `session:compress` イベントは `in_place: true/false` と `old_session_id` を持ちます（その場での圧縮では古い ID が存在しないため、空文字列になります）。
- ゲートウェイは ID の変化の差分ではなく、エージェント側のローテーションに依存しない `_last_compaction_in_place` フラグを見て、やり取りの扱いを引き直します。

`in_place: false` にすると、従来のローテーションする経路に戻ります。この場合、圧縮のたびに新しいセッション ID が作られ、`parent_session_id` で前のものとつながります。

正規の `/compress` も、そのセッションで固定された `compression.in_place` と
`min_tail_user_messages` の設定を使います。その場で圧縮するモードでは、いまの物理的なやり取りの記録を論理的に保管（ソフトアーカイブ）し、
ローテーションするモードでは後継のセッションを公開します。どちらのモードでも、論理上の受け付けの持ち主と、
これまでに発行した入力の ID は変わりません。やり取りの記録、世代、リビジョン、再試行の受領記録はまとめて確定します。
セーフモードのセッションでは、エージェントの圧縮設定ではなくコードの既定値を使います。

### 補助モデルでの実現可能性と、末尾をどれだけ残すか {#auxiliary-feasibility-and-tail-retention}

補助側の圧縮モデルが小さいと、実際に圧縮が始まる点は下がりますが、選ばれる末尾の方針そのものは変わりません。`lean` モードでは、末尾を選ぶための予算は**メインモデルのコンテキストウィンドウ**を基準にしたままです。その 2.5% を取り、10K〜25K トークンの範囲に収めたうえで、そのウィンドウの 20% を超えないようにします（10K の下限だけでも 16K のローカルウィンドウの 61% にあたるので、この上限がないと小さいモデルでは「保護された」末尾がリクエスト全体になり、圧縮しても何も取り戻せませんでした）、要約の最低予算 2K を超える部分で見て、圧縮の発動点の半分を超えないようにもします（そうしないと、1M のウィンドウで `threshold_tokens` が 12K のとき 25K の末尾が残り、毎回の圧縮が発動点を上回ったままになって「かえって増える」として拒否されていました）。たとえばメインが 1M、補助が 512K のモデルなら、実現可能性の判定で発動点が 850K から 512K へ下がっても、末尾の予算は 25K のままです。明示的に `legacy` を指定した場合は、代わりに `threshold_tokens × target_ratio` を計算し直します（512K × 0.20 で 102,400 トークン）。これらは末尾を選ぶための予算であって、圧縮後のコンテキスト全体に対する厳密な上限ではありません。保護されたメッセージ、境界の位置合わせ、要約、アンカーの分だけトークンが増えることがあります。

下げられた発動点は圧縮側にとって動かない上限として残るので、同じモデルのウィンドウが直されても（プロバイダーから報告された上限や、大きくなったローカルのウィンドウでも）そのまま保たれます。メインで動かすものが変わったとき — `/model`、フォールバックの発動、主モデルへの復帰 — は、補助モデルをその場で測り直します。新しいウィンドウでの最初の圧縮より前にもう一度発動点を抑え込むか、補助モデルが収まるようになっていればメインモデル自身の値に戻します。

### モデルごとのしきい値の上書き {#per-model-threshold-overrides}

`compression.model_thresholds` を使うと、いま動いているモデルに応じて
圧縮の発動点を変えられます。コンテキストウィンドウが大きく異なるモデルを
切り替えて使うときに便利です（たとえば 1M のモデルは遅めに圧縮してよく、
128K のモデルは早めに圧縮すべきです）。

```yaml
compression:
  threshold: 0.50
  model_thresholds:
    "glm-5.2": 0.40
    "glm-5.2-1M": 0.25
    "claude-sonnet": 0.35
    "openai-codex:astra": 0.85   # only on the Codex OAuth route (272K cap)
```

解決のルールは次のとおりです。

- キーはモデル名に対して**部分一致**で判定され、**最も長く一致したキーが勝ちます**
  （モデル `glm-5.2-1M` では `glm-5.2-1M` が `glm-5.2` に勝ちます）。
- キーは `"<provider>:<substring>"` の形で**プロバイダーを限定**できます
  （たとえば `"openai-codex:astra": 0.85`）。限定付きのキーは、そのセッションの
  プロバイダーがその経路のときだけ一致します。したがって、同じ名前のモデルが別の場所
  （OpenRouter、Nous、OpenAI 直結）で違うウィンドウとして提供されている場合は、全体の `threshold` のままです。
  長さの比較にはモデル名の部分だけを使うので、900K のモデルを選ぶ場面では `"astra-900k"` が
  `"openai-codex:astra"` に勝ちます。部分が同じ文字列なら、限定付きのキーが限定なしのキーに勝ちます。
- どのキーも一致しない場合（またはマップが空の場合）は、全体の `threshold` が使われます。
- 上書きは `/model` で切り替えるたびに再判定されます。一致するキーのないモデルに切り替えると、
  全体の `threshold` に戻ります。
- **小さいコンテキスト向けの下限は、上書きの上にさらに適用されます**（引き上げ方向のみ）。
  コンテキストウィンドウが 512K 未満のモデルには `0.75` の下限がかかるため、下限より低い
  上書きは `0.75` まで引き上げられます。一方、下限より高い上書き（たとえば `0.80`）は
  そのまま採用されます。

プラグインのコンテキストエンジンも、同じ解決ロジックを
`from agent.context_compressor import resolve_model_threshold` で再利用できます。
`update_model()` を上書きするエンジンは自前の圧縮方針を持つため、
このマップを無視してもかまいません。

### Codex の gpt-5.x / Astra におけるしきい値の自動引き上げ {#codex-gpt-5x--astra-threshold-autoraise}

ChatGPT Codex の OAuth バックエンドは、gpt-5.4 / 5.5 / 5.6 と gpt-6 Astra のコンテキストウィンドウを
**272K** に固定しています（同じ名前でも、OpenAI の直接 API と OpenRouter では 1.05M、
一部の再販業者経由ではそれより小さいウィンドウになります）。既定の 50% で発動させると、圧縮は約 136K で走ることになり、
モデルが実際に使えるウィンドウの半分しか活かせません。経路が Codex の
OAuth（`provider: openai-codex`）で、モデルがこれらの系統のとき（Astra は名前に `astra` を含むものが
すべて当てはまります。任意で選ぶ `-900k` の選択肢は、すでに広いウィンドウが開いているので対象外です）、
Hermes は発動点を **85%**（約 231K）へ引き上げ、無効化のコマンドを添えた案内を表示します。
案内はエージェントごとに 1 回だけ表示されます。`$HERMES_HOME` の下のマーカー
（`.codex_gpt55_autoraise_notice`）に実行済みであることが記録されるため、エージェントやセッションの
初期化が繰り返されても（たとえばゲートウェイへの受信メッセージごとに）再表示されません。引き上げ後の
しきい値があとで変わった場合は、もう一度だけ通知します。影響を受けるのはこの経路だけで、
他のプロバイダーの同じモデルは全体の `threshold` のままです。全体の値に戻すには次のようにします。

```bash
hermes config set compression.codex_gpt55_autoraise false
```

85% への引き上げは残したまま、一度きりの案内だけを隠すには次のようにします。

```bash
hermes config set compression.codex_gpt55_autoraise_notice false
```

### Codex の大きなコンテキスト向け `-900k` 選択肢（任意） {#codex-large-context--900k-picker-variants-opt-in}

ChatGPT Codex のバックエンドは、gpt-5.4、gpt-5.6（Sol / Terra / Luna）、GPT-6（Sol / Terra / Luna）系について
272K（GPT-6.1 Sol / Terra と GPT-6.2 Sol では 500K）のウィンドウを*表向きには*示していますが、実際には ChatGPT のサブスクリプション
アカウントで約 911K の入力トークンを受け付けます（2026 年 8 月に実地で確認）。Hermes は
基本の名前については**表向きの 272K を既定のまま**にしています。ウィンドウが大きいと
1 リクエストあたりのトークンが増え、サブスクリプションの利用枠を大きく消費するため、
大きいウィンドウはあくまで任意で選ぶものとしています。

大きいウィンドウを使うには、`/model` で `-900k` の付いた選択肢を明示的に選んでください
（たとえば `gpt-6.2-sol-900k`。デスクトップアプリでは、モデルの「オプション」の中にコンテキストの切り替えとして表示されます）。
どのモデルにこの選択肢が付くかは、アカウントのカタログで決まります。表示されている名前のうち、その行で公開されている `max_context_window` が
`context_window` より大きいものすべてが対象で（`agent/model_metadata.py::codex_extended_window`）、カタログは
資格情報と接続先ごとに読み取ります。カタログを読めない場合は既知の一覧（gpt-6.2 Sol / Astra、gpt-6.1 Sol / Terra、
gpt-6 Sol / Luna / Astra、gpt-5.6 Sol / Terra / Luna、gpt-5.4）が使われるので、保存済みの `-900k` の選択もそのまま使えます。
これらは Hermes 側の別名で、バックエンドへモデル ID を送る前に接尾辞は
取り除かれ、料金と使用量の計算では元のモデルとして扱われます。本当に 272K で固定されている
名前（gpt-5.5、gpt-5.4-mini）には `-900k` の選択肢はありません。認証済みの Codex の
カタログが、基本の名前に対して 900K を下回る `max_context_window` を公開している場合
（たとえば 872K）、`-900k` の選択肢はその実際の最大値のほうに解決されます。900K は
接続できないときのフォールバックとして残り、公開された最大値が 900K を超えていても
それ以上には上がりません。

圧縮のしきい値はウィンドウに従います。基本の名前（272K）には上で説明した **85% の
自動引き上げ**が適用され、`-900k` の選択肢では全体の
`compression.threshold`（既定の 50%、約 450K）がそのまま使われます。自動引き上げは
小さいウィンドウを無駄にしないための仕組みなので、900K のウィンドウには必要ありません。

### Codex app-server のスレッド圧縮 {#codex-app-server-thread-compaction}

Codex app-server のセッション（`api_mode: codex_app_server` — codex の CLI / エージェントの
実行環境）は、他のどの経路とも異なります。codex のエージェント側が背後のスレッドの
コンテキストを持っているため、Hermes の補助的な要約機構ではそれを縮められません。
ローカルの写しを書き換えても、実際のスレッドはコンテキストの強制リセットまで
際限なく伸び続けます。この実行環境では、代わりに app-server 自身の仕組みを通して圧縮します。

- 手動の圧縮（`/compress`）は app-server にスレッドの圧縮を依頼し
  （`thread/compact/start`）、圧縮のターンが終わるまで待ちます。
- 自動の圧縮は `compression.codex_app_server_auto` で制御します。既定の `native` では
  app-server がいつ圧縮するかを決め、Hermes はその結果として起きた圧縮のイベント
  （圧縮回数のカウンタ、セッションのイベント）を記録します。`hermes` に設定すると
  Hermes の圧縮しきい値が app-server の圧縮を起動し、`off` にすると Hermes からの
  自動圧縮を完全に止めます（codex 自身がネイティブに圧縮することはあります）。
- Hermes から始めた圧縮（手動でも自動でも）のあと、Hermes は、そのスレッドの次の実際のターンが
  使用量を報告するまで待ち、それまでは自分のしきい値で次の圧縮を始めません。圧縮のターン自身が
  報告する使用量は、圧縮後のスレッドではなく、古い履歴か推定値を表しているためです。実測値を
  報告する前に止められたり失敗したりしたターンでは、待ちが続きます（codex が圧縮後に出す推定値
  `inputTokens=0` だけの場合も、報告なしとして扱います）。最後の報告がその推定値のまま完了したターンや、
  `turn/completed` が届く前にターンの期限で受け入れた返答（使用量は「ない」のではなく「不明」です）でも、
  同じように待ちが続きます。使用量をまったく報告せずに完了したターンや、コンテキストウィンドウのあふれが
  起きた場合は、待ちが終わります。あふれは、codex が型付きのエラー（`contextWindowExceeded`）で示しても、
  エラーの文面で触れるだけでも同じ扱いです。スレッドやセッションが置き換わると（スレッドの引退、
  プロンプトやプロバイダーの変更、`/new`）、待ちは、その対象だった圧縮とともに破棄されます。待ちを
  終わらせるのは Hermes 自身なので、プラグインのコンテキストエンジンが追跡する必要はありません。
  ゲートウェイの衛生管理にあるメッセージ数の絶対的な上限は、これまでどおり適用されます。

この実行環境では Hermes のローカルのやり取りが書き換えられることはありません。state.db には
圧縮の境界が記録され、見えているやり取りはそのまま残ります。Codex OAuth の
チャットセッションでは、次に説明する Responses の別の仕組みを使い、Hermes の要約は
予備に回ります。

### Responses のネイティブ圧縮 {#native-responses-compaction}

OpenAI の Responses API はサーバー側での圧縮に対応しています。リクエストに
`context_management: [{type: "compaction", compact_threshold: N}]` が含まれていて、
組み立てられた入力が N トークンを超えると、サーバーは古いコンテキストを不透明で
暗号化された `compaction` の出力項目にまとめます。Hermes はその項目を、
アシスタントメッセージがもともと持っている再送用の付随データに取り込み、以降の
ターンで送り返して、削られた履歴の代わりにします。クライアント側で要約を作らずに
長い文脈を思い出せるうえ、ZDR とも相性がよい方式です（`store: false` で、
`previous_response_id` を使いません）。

`compression.codex_responses_native` の既定値は `auto` です。Hermes は、モデルの切り替えやフォールバックのあとも含めて、
使っている経路をリクエストごとに確認します。

- **Codex サブスクリプションの OAuth**: Hermes は、新しく出たモデルや `-900k` の選択用の別名も含め、
  すべてのモデルで圧縮を求めます。これには、プロバイダーが `openai-codex` であることと、
  接続先が公式の `https://chatgpt.com/backend-api/codex` であることの
  両方が必要です。プロキシでは、このモデルを問わない動作を有効にできません。
- **OpenAI の直接 API**: `true` の指定が必要です。対象は gpt-5.6 系だけです。`api.openai.com` では、
  gpt-5.1 と gpt-5.2 が `context_management` を明示的に拒否せず、HTTP 500 を返したり
  止まったりしたことがあります。

すでに設定してある `true` と `false` は、そのまま残ります。以前のインストーラーは、利用者が選んでいなくても
`false` を書き込んでいました。条件に合うチャットでは、Hermes が一度だけ
お知らせを出します。新しい既定値を使うには、gateway のホストで、使用中のプロファイルに対して
`hermes config set compression.codex_responses_native auto` を実行します。Hermes の要約を使い続けるなら、`false` の
ままにしておきます。`compression.enabled: false` にすると自動の圧縮が全面的に無効になり、
`compression.checkpoint_required: true` にすると圧縮の主導権は Hermes に残ります。

圧縮を求めても、チェックポイントが必ず返るとは限りません。サーバーが何も返さなければ、
Hermes はローカルのしきい値に達した時点でローカルで圧縮できます。サーバーが
圧縮のフィールドを明示的に拒否した場合、Hermes はその経路のネイティブ圧縮を無効にし、
フィールドなしで 1 回だけ再試行します。タイムアウトと 5xx エラーは、通常の
リトライの処理に従います。条件に合わない経路へ切り替えると、リクエストのフィールドも
チェックポイントの再送も止まります。Codex のモデルを切り替えても、別のモデルで作られた
チェックポイントを再送できるようにはなりません。

`compression.codex_responses_compact_threshold` が読まれるのは、
ネイティブ圧縮が効いている間だけです。それ以外では、ローカルの圧縮は `threshold` と
`threshold_tokens` だけで発動します。既定では `codex_responses_compact_threshold: null` となっていて、
ネイティブのしきい値は解決済みのローカルの発動点から導かれます。たとえばローカルの発動点が
765,000 なら 756,808 が選ばれます。200,000 のように絶対値で固定したい場合は正の整数を
設定してください。不正な値の場合は自動の挙動になります。使えるローカルの発動点がない場合、
自動モードは 200,000 を使います。プロバイダー側の最小値は 1,024 トークンなので、
ローカルの発動点が極端に小さくこの下限以下になる場合は、ネイティブが必ず先に走るという
順序を保てません。

### 計算される値（200K のコンテキストのモデルを既定値で使う場合） {#computed-values-for-a-200k-context-model-at-defaults}

```
context_length       = 200,000
threshold_tokens     = 200,000 × 0.50 = 100,000
tail_token_budget    = 100,000 × 0.20 = 20,000
max_summary_tokens   = min(200,000 × 0.05, 12,000) = 10,000
```

:::note しきい値はメインのモデルのコンテキストウィンドウから決まります
`threshold_tokens` は `threshold × context_length`（`compression.threshold_tokens` を設定している場合は、そのうえでその上限がかかります）であり、この `context_length` は
**メインのエージェントのモデル**のコンテキストウィンドウです。補助モデルや要約モデルのものでは
決してありません。262,144 トークンのモデルで既定の `0.50` を使うと、しきい値は
`262,144 × 0.50 = 131,072` になります。この数字がよくある「128K コンテキスト」に近いのは
割合から生じた偶然であって、補助モデルのウィンドウが発動点になっているわけではありません。
補助モデルのコンテキストウィンドウは別の話です。それが要約を作れるかどうかにどう影響するかは、
後述の「要約モデルのコンテキスト長」の注意を参照してください。圧縮がいつ走るかとは関係ありません。
:::

## 圧縮のアルゴリズム {#compression-algorithm}

`ContextCompressor.compress()` メソッドは、4 つの段階からなるアルゴリズムで進みます。

### 段階 1: 古いツール結果の削除（安価で、LLM を呼びません） {#phase-1-prune-old-tool-results-cheap-no-llm-call}

保護対象の末尾の外にある古いツール結果（200 文字を超えるもの）は、次の文字列に置き換えられます。
```
[Old tool output cleared to save context space]
```

これは安価な下準備で、冗長なツールの出力（ファイルの中身、ターミナルの出力、検索結果）から
かなりのトークンを節約できます。

モデルがまだ応答していないツールの回（ツールの実行直後に圧縮が走った場合。その後に `/steer` の
メッセージが届いていてもいなくても同じです）は、テキストの結果をそのままの形で、画像の結果も欠けずに
末尾に残します。モデルが自分で求めた出力を使えるようにするためです。ただし、その 1 回だけで
入力の予算（コンテキストウィンドウから出力用の確保分を引いたもの）の 20% を超える回は要約されることがあり、
古い画像も外されて、圧縮で空きを作れるようにします。

#### 圧縮をまたいだ読み込み済みスキル {#loaded-skills-across-a-compaction}

スキルの指示がいつまでもそのまま残るわけではありませんが、消えたときには必ずモデルに伝わります。
圧縮の処理で差し替えられたり要約で消えたりした `skill_view` の結果には、大きさにかかわらず
`[SKILL_PRUNED: content lost in compression; reload with skill_view(name='…')]` が付き、要約の
`## Pruned Skills` にそのスキルが一つずつ並びます。圧縮後のやり取りのどこかにこの印が残っている限り、引き継ぎの要約の末尾には
`## Skill Safety Rule` が付き、そのスキルに頼る前に読み込み直すようモデルに伝えます。新しいセッションのシステムプロンプトにこの規則が入ることはありません。最初の圧縮より前には印が存在しえないからです。`/skill-name` でその場に読み込んだスキル、バンドル、
重ねて呼び出したスキル、ゲートウェイのチャンネルで自動的に読み込んだスキルも、そのターンが要約されるときに同じ印が付きます。
要約には、スキルの本文ではなく、そのターンで打ち込まれたとおりの文（`/skill-name do X`）が引用されます。
境界のあとで読み込み直せば、スキルの全文がまた返ります。`-s` や
`skills.auto_load` で前もって読み込んだスキルはシステムプロンプトの中にあり、圧縮されることはありません。

### 段階 2: 境界の決定 {#phase-2-determine-boundaries}

```
┌─────────────────────────────────────────────────────────────┐
│  Message list                                               │
│                                                             │
│  [0..2]  ← protect_first_n (system + first exchange)        │
│  [3..N]  ← middle turns → SUMMARIZED                        │
│  [N..end] ← tail (by token budget OR protect_last_n)        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

末尾の保護は**トークン予算に基づきます**。末尾から前へたどりながらトークンを積み上げ、
予算を使い切った時点で止めます。この予算と、行をまるごと含めるときに予算を超えてよい 1.5 倍の
ゆるい上限は、どのモデルでもコンテキストウィンドウの 20% までに抑えられます。そのため `protect_last_n` が
*最小数*として働くのは小さな件数の下限（8 行）までで、圧縮の余地を残せないほどの末尾を強制することは
ありません。この上限を超えてよいのは、必須のアンカーである最後の利用者メッセージと最後のアシスタント
メッセージ、そして分割できないツールの組だけです。

境界は tool_call と tool_result の組を分断しないように調整されます。
`_align_boundary_backward()` メソッドが連続するツール結果をさかのぼって
親のアシスタントメッセージを探し、組をひとまとまりのまま保ちます。

### 段階 3: 構造化された要約の生成 {#phase-3-generate-structured-summary}

:::warning 要約モデルのコンテキスト長
要約に使うモデルのコンテキストウィンドウは、メインのエージェントのモデルと**同じか、それ以上**の大きさが必要です。中間部分は丸ごと、1 回の `call_llm(task="compression")` の呼び出しで要約モデルへ送られます。要約モデルのコンテキストのほうが小さいと、API はコンテキスト長のエラーを返します。`_generate_summary()` がそれを捕まえ、警告を記録して `None` を返します。すると圧縮機構は中間のやり取りを**要約なしで**捨ててしまい、会話の文脈が黙って失われます。圧縮の質が落ちる原因としては、これが最もよくあるものです。
:::

中間のやり取りは、構造化されたテンプレートを使って補助の LLM で要約されます。

```
## Goal
[What the user is trying to accomplish]

## Constraints & Preferences
[User preferences, coding style, constraints, important decisions]

## Progress
### Done
[Completed work — specific file paths, commands run, results]
### In Progress
[Work currently underway]
### Blocked
[Any blockers or issues encountered]

## Key Decisions
[Important technical decisions and why]

## Relevant Files
[Files read, modified, or created — with brief note on each]

## Next Steps
[What needs to happen next]

## Critical Context
[Specific values, error messages, configuration details]
```

要約に使える分量は、圧縮する内容の量に応じて増減します。
- 計算式: `content_tokens × 0.20`（`_SUMMARY_RATIO` という定数）
- 最小: 2,000 トークン
- 最大: `min(context_length × 0.05, 12,000)` トークン

### 段階 4: 圧縮後のメッセージの組み立て {#phase-4-assemble-compressed-messages}

圧縮後のメッセージ一覧は次のようになります。
1. 先頭のメッセージ（初回の圧縮時は、システムプロンプトに注記が追加されます）
2. 要約のメッセージ（同じ役割が連続してしまわないよう、role を選びます）
3. 末尾のメッセージ（そのまま）

対応相手を失った tool_call と tool_result の組は、`_sanitize_tool_pairs()` が整理します。
- 削除された呼び出しを参照しているツール結果 → 削除されます
- 結果が削除されてしまったツール呼び出し → スタブの結果が差し込まれます

### 繰り返しの再圧縮 {#iterative-re-compression}

2 回目以降の圧縮では、前回の要約が LLM に渡され、ゼロから要約し直すのではなく
**更新する**よう指示されます。これによって、複数回の圧縮をまたいでも情報が保たれます。
項目は「In Progress」から「Done」へ移り、新しい進捗が追加され、
古くなった情報は取り除かれます。

このために、圧縮機構のインスタンスの `_previous_summary` フィールドが
直前の要約の文面を保持しています。決まった手順で作る代替の要約もここに保存されます。
それがいまの会話記録に残る引き継ぎになるためです。

### すぐに埋まり直すときの一時停止 {#rapid-refill-pause}

システムプロンプト、ツールのスキーマ、そのまま残す末尾だけですでにしきい値に近いと、
圧縮してもしきい値をわずかに下回るだけで、1〜2 回の呼び出しでまた埋まって
しまうことがあります。空きがしきい値の 10% 未満しかできず（プロバイダーが報告した実際の
プロンプトのトークン数で判断します）、3 回以内の呼び出しでまたしきい値を超える圧縮が 3 回続くと、
自動の圧縮は一時停止します。このとき Hermes は一度だけ警告を出し、これ以上減らせない下限を示したうえで、
範囲を絞った要約のための `/compress <topic>` か、`/new` を勧めます。一時停止の対象は、
見送ってもよい圧縮だけです。プロバイダーが実際にあふれを返したときの復旧と、手動の
`/compress` は引き続き動きます。大きな入力が 1 つ加わったために埋まり直した場合（添付ファイルのように、
1 ステップでしきい値の 25% 以上になるもの）は、一時停止の回数に数えず、
回数をリセットすることもありません。十分な空きを作れた圧縮があれば、一時停止は解けます。この状態は
メモリ上にだけあるので、作り直されたエージェントは一時停止していない状態から動きます（`agent/compaction/context_compressor_refill.py`）。

### ターン内で収束しないときの一時停止 {#in-turn-convergence-pause}

1 つのターンで、しきい値に収まる量より多くのツール出力を同時に見なければならないことがあります。たとえば、
64K のウィンドウで 8K トークンのファイルを 6 つ扱う場合です。すると、要約のたびにそのいくつかが抜け落ち、モデルが
読み直し、埋まり直したことで次の要約が走るため、そのターンはいつまでも答えにたどり着きません。どの要約も
空きは十分に作るので、すぐに埋まり直すときの一時停止ではこれを検出できません。そこで `agent/turn_compaction_guard.py` は、
進み具合をツール出力で判断します。このターンで見たツール出力を 1 行ずつ正規化してフィンガープリントを取り（保持する数には
上限があります）、出力のほとんどがすでに見た内容だった周回のあとに、見送ってもよい圧縮（API 呼び出し前またはツール実行後）が
来ると、1 回の空振りと数えます。引数が同じ、または少し違うだけの読み直しは、同じ行を返すからです。
本当に新しい出力があった周回では回数が戻るので、前に進んでいる長いターンが
一時停止することはありません。空振りが 2 回続くと、警告を 1 回出したうえで、見送ってもよい圧縮をそのターンの残りのあいだ
一時停止し、作業に必要な内容が残りのウィンドウを使えるようにします。要約を見送るのは、
リクエストと出力の上限を合わせてもモデルのウィンドウに収まるあいだだけです。それを超えた場合（またはウィンドウの大きさが不明な場合）は、
見送ってもよい要約もこれまでどおり走ります。そのため、拒否せずに切り詰めるプロバイダーが、
途中で切れたプロンプトをもとに答えることはありません。プロバイダーが実際にあふれを返したときの復旧と、
手動の `/compress` は引き続き動きます。また、利用者のターンごとに、ループの状態に新しい検査役が用意されます。
作業に必要な内容がウィンドウ全体より大きい場合は、この一時停止では解決しません。

### 先回りして準備する圧縮 {#prepared-compaction}

`compression.prepare_ahead` が有効なとき（既定で有効です。エージェントの構築時に読まれるので、変更は次のセッションか、
ゲートウェイのエージェントが作り直されたときから効きます）、`agent/prepared_compaction.py` が
発動点に達する前に次の要約を書いておきます。プロバイダーが最後に報告したプロンプトのトークン数が
発動点（`threshold_tokens`）の手前 12% 以内に入ると、ターンのループがバックグラウンドの処理を 1 回だけ始めます。
始めるのは、ツールの一括実行の前か、ターンの終わりです。cron の実行、委任された子エージェント、1 回きりのセッション
（`hermes chat -q`、`-z`）では、エージェントがターンとともに終わるので、ターンの終わりの処理は行いません。
この処理は `compress()` と同じ範囲を計画し（`_plan_compaction_window`）、圧縮機構と範囲内のメッセージの写しに対して
同じ `_generate_summary` を呼びます。そのため、圧縮するまでは、実際の会話記録・システムプロンプト・
プロンプトキャッシュには手を付けません。処理は圧縮 1 回につき 1 回です。要約を持っているあいだは、
プロンプトがどれだけ大きくなっても次の処理は始まりません。

次にしきい値による自動の圧縮が走るとき、または引数なしの手動の `/compress` を実行したとき、完成した要約がまだ同じメッセージを対象にしていれば、
`compress()` はそれを差し込みます。条件は、同じセッションであること、先頭の境界が変わっていないこと、
その境界までのメッセージの構造（役割、ツール呼び出しの ID と名前、ツール結果の ID）が同じであることで、
各メッセージは永続的な `message_uid` によって裏付けられます。保存済みのメッセージの本文、ツールの引数、
ツールの本体は比べません。LLM を使わない削除処理やプラグインがその場で書き換えるうえ、要約は同じメッセージを
説明したままだからです。片方に uid のないメッセージ（呼び出し元が渡し、保存されることのない `conversation_history`）は
本文で比べます。ほかに別のメッセージと見分ける手段がないためです。メッセージが抜けたり差し込まれたりした場合や、
範囲内への巻き戻しや分岐（新しい `message_uid`）があった場合は、不一致として扱います。一致したときは、要約が
`[head, candidate boundary)` を受け持ち、それより後のメッセージは、処理の開始後にどれだけ届いていても、すべて
末尾として残します。lean モードでのツールのスタブ化のような末尾の規則も、それらに対して働きます。新しく計画し直した
場合の区切り位置は関係ありません。区切りが手前に動いても（削除処理で末尾の行が軽くなった、ツールの組の位置合わせ）
後ろに動いても、要約を捨てることはありません。準備した要約は圧縮 1 回につき 1 つで、作り直さないからです。
この処理は末尾を十分に取ったうえで自分の範囲を計画しているので、末尾が空になることはありません。要約の置き場所と
役割の交互の扱いは、通常の段階 4 の組み立てどおりです。差し込んだあとの圧縮機構は、その場で呼んだ場合と同じ状態に
なります。要約モデルが失敗してメインモデルで立て直した処理は、その代替の状態を引き継ぎ（以降の圧縮はメインモデルを使い、
利用者にはモデルが壊れているという警告が出ます）、試行ごとの記録にはこの処理の補助呼び出しが `prepared_summary: true` 付きで入ります。

完成した候補はどれも合わないものの、まだ動いている処理なら合う、という場合、次のリクエストがその出力の上限と合わせてもまだ
ウィンドウに収まるなら、ターンのループは今回の圧縮を見送ります。ここでいう出力の上限とは、設定した `max_tokens` だけを
指すのではなく、同じモデルと設定で組み立てた直前のリクエストに使われた上限か、プラグインがそれより高くした上限のことです。
組み立てたリクエストは、送信する前にもう一度確認します。収まらない場合、圧縮は同じ要約をもう一度書くのではなく
その処理を待ちます。処理がストリームで返す断片ごとに、待っている圧縮の進捗フックが呼ばれるので、ホストのアイドル監視は
この待ち時間をその場での要約のストリームと同じように扱います。また、llama.cpp のサーバーがこの処理のプロンプトを
読み込むのにかかる時間は、その場で呼んだときと同じようにホストの期限を後ろへずらします。待つのは、ホストの期限
（期限がなければ圧縮用の補助呼び出しのタイムアウト）まで、取り消されるまで、またはセッションの境界でその処理が
捨てられるまでで、その後はその場で要約します。

引数なしの手動の `/compress`（注目する話題も `here [N]` も付けないもの）も、同じ確認と、上限のある同じ待ち方を経て
この要約を受け取ります。まさにこの圧縮のために準備したものだからです。メッセージングのゲートウェイは
使い捨てのエージェントで圧縮するので、`_run_manual_compression_outcome`（メッセージングの `/compress`、キャッシュの期限切れによる圧縮、アイドル時の
圧縮）は、まずキャッシュにある動作中のエージェントの準備済みの状態をそのエージェントに渡します（`prepared_compaction.hand_over`）。
これは hygiene の処理と同じです。

それ以外はすべて、このフラグがないときとまったく同じようにその場で実行します。候補がない場合、候補や動いている処理が
もう合わない場合、`/compress <focus>`（`focus_topic`）、`/compress here [N]`（そのまま残す末尾があるとき、`compress_context` が
`fresh_summary` を渡します）、プロバイダーのあふれからの復旧、そしてメモリの
プロバイダーが要約に文脈を加える圧縮です（そうした圧縮が最初に起きた時点で、そのエージェントでは以降の処理も止まります。
どうせ捨てられるからです）。圧縮やセッションの境界（`/resume` や `/branch` で別のセッション ID に結び直す場合を含む）に
追い越された処理は取り消されます。結果を公開することはできず、要約のストリームは最後まで課金されるのではなく閉じられます。
失敗した処理はそれ以降の処理を一時停止させますが、実際の圧縮機構の失敗クールダウンを仕掛けることはありません。

完成した要約は、チャットを閉じても残ります。エージェントが解放されたとき（ゲートウェイのキャッシュやアイドルによる
追い出し、巻き戻し、CLI / TUI / Desktop の終了時やゲートウェイの停止時の `close()`）、セッションが終わったとき、利用者が
別のチャットに切り替えたとき（`/resume`、`/branch`）、圧縮機構が別のセッションに結び直されたときは、要約とその範囲、
差し込みの確認に使うメッセージの指紋が、セッションの行に保存されます（`model_config` のキー `_prepared_compaction_summary`、
`prepared_compaction.SAVED_SUMMARY_KEY`）。保存には、圧縮機構に結び付いたストア、つまり持ち主の
プロファイルのストアを使います。そのセッションの次のエージェント（`--resume` や、追い出しのあとのゲートウェイでの作り直し）は、これを
一度だけ読み込んで行から削除し、次の自動の圧縮で、上の規則に従って差し込みます。
会話記録がもう一致しない場合（巻き戻し、分岐、編集、短縮）は、最初のツールの一括実行か圧縮のときの
確認で断ります。`/new` と `/reset` は要約を捨て、離れるセッションに
保存してあった写しも削除します。動いている途中の処理は、これまでどおり閉じるときに取り消されます。置き換える範囲より
小さくならない要約（範囲がまだ小さかったときに計画したもの）は、決して差し込みません。差し込んでも、会話記録が
増えるとして確定の時点で断られ、空回りを防ぐ遮断機構の回数に数えられてしまうからです。その場合の圧縮は、
新しく計画した範囲をその場で要約します。処理のログ行には `session=<id>` が付き、任意で有効にする
共有指標は、採用と、処理と差し込みのすべての結果を数えます（`hermes.prepared_compaction.count`。共有指標のガイドを参照）。
プラグインのコンテキストエンジン、Codex app-server のセッション、Responses のネイティブ圧縮、細かい圧縮は、
先回りの準備の対象外です。

## 圧縮前後の例 {#beforeafter-example}

### 圧縮前（45 メッセージ、約 95K トークン） {#before-compression-45-messages-95k-tokens}

```
[0] system:    "You are a helpful assistant..." (system prompt)
[1] user:      "Help me set up a FastAPI project"
[2] assistant: <tool_call> terminal: mkdir project </tool_call>
[3] tool:      "directory created"
[4] assistant: <tool_call> write_file: main.py </tool_call>
[5] tool:      "file written (2.3KB)"
    ... 30 more turns of file editing, testing, debugging ...
[38] assistant: <tool_call> terminal: pytest </tool_call>
[39] tool:      "8 passed, 2 failed\n..."  (5KB output)
[40] user:      "Fix the failing tests"
[41] assistant: <tool_call> read_file: tests/test_api.py </tool_call>
[42] tool:      "import pytest\n..."  (3KB)
[43] assistant: "I see the issue with the test fixtures..."
[44] user:      "Great, also add error handling"
```

### 圧縮後（25 メッセージ、約 45K トークン） {#after-compression-25-messages-45k-tokens}

```
[0] system:    "You are a helpful assistant...
               [Note: Some earlier conversation turns have been compacted...]"
[1] user:      "Help me set up a FastAPI project"
[2] assistant: "[CONTEXT COMPACTION] Earlier turns were compacted...

               ## Goal
               Set up a FastAPI project with tests and error handling

               ## Progress
               ### Done
               - Created project structure: main.py, tests/, requirements.txt
               - Implemented 5 API endpoints in main.py
               - Wrote 10 test cases in tests/test_api.py
               - 8/10 tests passing

               ### In Progress
               - Fixing 2 failing tests (test_create_user, test_delete_user)

               ## Relevant Files
               - main.py — FastAPI app with 5 endpoints
               - tests/test_api.py — 10 test cases
               - requirements.txt — fastapi, pytest, httpx

               ## Next Steps
               - Fix failing test fixtures
               - Add error handling"
[3] user:      "Fix the failing tests"
[4] assistant: <tool_call> read_file: tests/test_api.py </tool_call>
[5] tool:      "import pytest\n..."
[6] assistant: "I see the issue with the test fixtures..."
[7] user:      "Great, also add error handling"
```

## プロンプトキャッシュ（Anthropic） {#prompt-caching-anthropic}

ソース: `agent/prompt_caching.py`

会話の前半部分をキャッシュすることで、複数ターンの会話における入力トークンの費用を
約 75% 削減します。Anthropic の `cache_control` のブレークポイントを使います。

### 方式: system_and_3 {#strategy-system_and_3}

Anthropic は 1 リクエストあたり最大 4 つの `cache_control` ブレークポイントを認めています。Hermes は
「system_and_3」という方式を使います。

```
Breakpoint 1: System prompt           (stable across all turns)
Breakpoint 2: 3rd-to-last non-system message  ─┐
Breakpoint 3: 2nd-to-last non-system message   ├─ Rolling window
Breakpoint 4: Last non-system message          ─┘
```

### 仕組み {#how-it-works}

`apply_anthropic_cache_control()` はメッセージをディープコピーしたうえで、
`cache_control` の目印を差し込みます。

```python
# Cache marker format
marker = {"type": "ephemeral"}
# Or for 1-hour TTL:
marker = {"type": "ephemeral", "ttl": "1h"}
```

目印の付け方は、内容の種類によって変わります。

| 内容の種類 | 目印を置く場所 |
|-------------|-------------------|
| 文字列の内容 | `[{"type": "text", "text": ..., "cache_control": ...}]` に変換されます |
| リストの内容 | 最後の要素の辞書に追加されます |
| None / 空 | `msg["cache_control"]` として追加されます |
| ツールのメッセージ | `msg["cache_control"]` として追加されます（Anthropic のネイティブ API のみ） |

### キャッシュを意識した設計の指針 {#cache-aware-design-patterns}

1. **システムプロンプトを安定させる**: システムプロンプトはブレークポイント 1 にあたり、
   すべてのターンでキャッシュされます。会話の途中で書き換えないでください（圧縮が注記を追加するのは
   初回の圧縮のときだけです）。

2. **メッセージの順序が効いてくる**: キャッシュに当たるには先頭からの一致が必要です。途中で
   メッセージを追加したり削除したりすると、それ以降のキャッシュがすべて無効になります。

3. **圧縮とキャッシュの関係**: 圧縮したあと、圧縮された領域のキャッシュは無効になりますが、
   システムプロンプトのキャッシュは残ります。3 件の移動窓によって、1〜2 ターンで
   キャッシュが効く状態に戻ります。

4. **TTL の選び方**: 既定は `auto` です。ターンの合間に利用者が離席するような、人のペースで進む
   セッションでは `1h`、機械のペースで進むセッションでは `5m` になります。どこでも同じ段を
   使いたい場合は、`5m` か `1h` に固定してください。

5. **モデルの同一性もキャッシュのキーの一部です**: プロバイダー側のキャッシュは、リクエストを
   処理するモデル（およびアカウント / API キー）に紐づいています。会話の途中でモデルが変わると
   — 明示的な `/model` の切り替え、主モデルからのフォールバック、資格情報プールが別のアカウントへ
   切り替わった場合など — 次のリクエストはキャッシュに一切当たらず、会話全体を割引のない
   入力価格で読み直すことになります。これはプロバイダーのキャッシュの仕組みそのものによるもので、
   Hermes 側で避けられるものではありません。`/model`、フォールバックのプロバイダー、
   資格情報プールについての利用者向けドキュメントに費用の注意があるのはこのためです。
   セッションの途中でモデルや資格情報を黙って入れ替えるような機能は追加しないでください。

### プロンプトキャッシュを有効にする {#enabling-prompt-caching}

プロンプトキャッシュは、次の条件がそろうと自動的に有効になります。
- モデルが Anthropic の Claude 系である（モデル名から判定します）
- プロバイダーが `cache_control` に対応している（Anthropic のネイティブ API か OpenRouter）

```yaml
# config.yaml — TTL is configurable: "auto" (default), "5m", or "1h"
prompt_caching:
  cache_ttl: "auto"
```

`"auto"` は、`agent/agent_init.py::_init_prompt_cache_config` の中で `agent/prompt_caching.py::auto_cache_ttl_for_source` を通じてセッションごとに 1 回だけ決まります。人が操作するペースの呼び出し元では `1h`、`MACHINE_PACED_SOURCES`（subagent、cron、oneshot、webhook、kanban、api、api_server、tool、batch、curator）では `5m` になります。`auto` のもとでは、サイドエージェント（`side_agent=True`: `/background`、`/btw`、`/refine`）は `5m` を使い、別のモデルへ回されたバックグラウンドのレビューや `/btw` の分岐も、委任された子エージェントと同じく `5m` に抑えられます。補助の呼び出しやスタブの呼び出し（`configured_cache_ttl()`）は、`auto` を `5m` として扱います。

プロンプトキャッシュのライフサイクル（`agent/prompt_cache_lifecycle/`。設定キーはありません。`__init__` が窓口、`replay.py` が再送の形と上限、`economics.py` が `evaluate_economics`、`warmer.py` が制御役、`edge.py` が `EdgeDecision` と `human_paced`、そして圧縮と退避の判定を受け持ちます）は、エージェントごとに 1 つの制御役（`PromptCacheWarmer`。`get_prompt_cache_warmer` から得ます）で、共有の時計（`agent/prompt_cache_clock.py`。TTL の唯一の出どころ）に従って動きます。時計は API の仕様に従います（`classify_route`、2 種類）。`cache_control` の目印が付いたリクエストは、どの通信方式やゲートウェイを通っても `anthropic_spec` です（5m / 1h は求められたとおりに宣言し、`route_ttl_ceiling` で頭打ちにします）。目印のないリクエストは、プロバイダーのプロファイルが `prompt_cache_spec` で宣言した仕様に従います（`prompt_caching.declared_cache_spec`。外部プロセスのプロバイダーの裏で動く Claude Code のように、実行環境が自分で目印を付けるため、ペイロードからは判別できない場合に使います）。目印のない `anthropic_spec` の経路で段を裏付けるのは、返答に含まれる書き込みの内訳だけです。返答に段が示されていなければ、期間は `unknown` のままです（`runtime_tier_unreported`）。それ以外のキャッシュされるリクエストは、ベンダーやモデルの世代にかかわらずすべて `openai_spec` です（宣言は `30m` で、読み込みがあると `max(existing, read + 30m)` まで延びます）。段から外れるのは期限の見積もりだけです（`_estimated_end`）。`prompt_cache_retention: 24h` を付けて送ったリクエストは、`guaranteed_until` を 30m（温め直しの期限）に保ちつつ、`estimated_until` を `read + 24h` にします。また `is_local_endpoint` のホストは、確度が分かった状態で `estimated_until=None` になります。そのため、どちらも時計の上で冷えたとして刈り込まれることはありませんが、`route_changed` と圧縮による退避は引き続き行われます（chatgpt.com の Codex は保持期間のフィールドを取り除くので、30m のままです）。`prompt_cache_spec` を宣言した経路には、ローカル向けの規則を当てはめません。`process://<name>` のベース URL は、ドメインの付かないローカルのホストに見えますが、その裏にあるキャッシュはホスト型の API のものだからです。宣言のないプロセスの経路は `estimated_until=None` のままです。推測した 30m の更新をもとに冷えたとみなして刈り込むと、まだ温かい 1h の Claude のエントリまで退避してしまったためです（#163323）。`prompt_cache_markers_from_catalog=True` を持つプロバイダーのプロファイル（Nous）では、その `/models` カタログが目印を付けるモデルを選びます（`prompt_caching.catalog_cache_markers`。`cache_write` の料金があれば目印を付けます）。`agent/prompt_cache_routes.py` はセッションをまたぐ層です。`prompt_cache_clock._learn` は時計に取り込んだすべてのレスポンスから `observe` に材料を渡し（間隔 = 送信時刻から直前のイベントの `sent_at` を引いたもので、その段と照らし合わせます）、`PromptCacheWarmer.start` / `_refresh` が `learned_window` を適用し、`prompt_caching.learned_or_catalog_markers` によって、学習した目印の好みがカタログより優先されます。規則が成り立つには、`MIN_SAMPLES` 個の異なるセッションから、一致する標本が `MIN_SAMPLES` 個必要です（`observe(session_id=...)`）。`_learn` は、上流がキャッシュしたときと異なる返答を飛ばします。学習した寿命は `longest_hit`（刈り込まれる `hit_gaps` とは別に保持します）を超えていなければならず、学んだ事実は `EXPIRY_SECONDS` を過ぎると失効します。ファイルは、呼び出しのたびに解決される `get_hermes_home()` の下に置かれます。料金の計算では、1h の書き込みに固定の 2 倍ではなく、カタログの `cache_write_1h`（なければ単一の書き込み料金）を使います。`cache_warming_delay_s`（TTL の 5/6 で、期限の少なくとも 10 秒前）の時点で、一度だけ判断します。まず**温め直す**（直前のリクエストを `replay_output_cap(model)` で再送します。OpenAI の GPT-5 / o シリーズでは 1 か 16 です。アイドル中の延命のための再送（keep-alive）は、利用者のメッセージ 1 件につき最大 `WARM_BUDGET`=3 回までです。`agent._executing_tools` が立っているあいだは、延命はその実行の分として記録されます（`tool_warms` / `tool_spent_usd`）。これは回数に数えず、そのツール待ちの支出に対する `evaluate_economics` の「書き直し 1 回分」の上限だけで抑えます。返答をまだ生成している最中のリクエストにも、同じ記録の仕方を当てはめます。`build_api_request` は `record_attempt_sent` の直後に `start_in_flight` を起動します。これはそのリクエストを再送する実行（`awaiting_reply`）で、その期間は今回の送信の時点から、リクエストが求める段で始まり、`route_ttl_ceiling` で頭打ちにします（`_in_flight_window`。`cache_control` の目印が付いたリクエストは、時計の Anthropic 仕様の規則と同じように自分の段を宣言します。自動のキャッシュでは、まず時計の上に確認済みまたは宣言済みのイベントが必要です）。大きさはペイロードから見積もり（`_request_tokens`）、延命のたびにエージェントの `_prompt_cache_attempt` の送信時刻を先へ進める（`_carry_renewal`）ので、返答は最新の更新の時点を起点に時計へ取り込まれます。返答が届くと `start` がこれに取って代わり、再試行では作り直し、`end_turn` で取り消します。キャッシュに当たらなかった回は `_miss_streak` に数えます。ただし、`prompt_cache_clock.response_upstream`（ゲートウェイの上流のフィールド、なければレスポンス ID の系統。Nous では `chatcmpl` か `gen` か）が、前半部分をキャッシュした返答と異なる場合や、安定したシステムとツールの前半部分の半分をまだ読めていた場合は数えません。本当に当たらなかった回が `REAL_MISSES_TO_STOP`=2 回（または種類を問わず `ANY_MISSES_TO_STOP`=3 回）続くと `_missed_route` が立ち（`_disable_warming`）、`start` はそのセッションのその経路での以降の起動をすべて断ります（`WARMING_DISABLED`。`/context` には `warming_off` と表示されます）。再試行した外れの書き直し分は、金額の上限に計上しません。`_MISSED_ROUTES` はこれをセッション ID ごとに保持し、エージェントを作り直しても残し、圧縮でできた子にも引き継ぎます。これを解除するのは、経路の切り替えか `/new`（`reset_session_state`。予算とラッチも捨てます）だけです。アイドル中の予算は、`_user_turn_count` をキーにした 1 つの `_Budget` オブジェクトで、そのターンのすべての実行が共有します。延命はそれぞれ受け付けの時点（`_admit`）で予算から確保され、`_record` で実際に課金された額と突き合わされるので、途中で差し替えられた実行も数に入ります。外れ、3 回目の延命、金額の上限のいずれかで予算は終わり（`_end_budget`。どの場合もステップ 2 / 3 が判断します）、その後のツールの回の返答が、終わった予算をターンの最後のプロンプトまで持ち越します（`_carry_ended_budget`）。再送にはクライアントごとに上限を設けます。`replay_cap_honoured` は OpenAI / Anthropic の SDK はそのまま認め、それ以外のクライアントは `effective_output_cap` を通す場合だけ認めます（ネイティブの Gemini は思考ありのリクエストを 65,535 まで引き上げるので、温め直しません）。`bounded_chat_replay` は、Gemini の長い出力向けの `max_output_tokens` のような `extra_body` の出力上限を取り除きます）。次に**圧縮する**（予算を使い終えていること、段を問わず確認済みまたは宣言済みのウィンドウがあること、コンテキストが `threshold_tokens` の `COMPACT_CONTEXT_FRACTION` 以上であること、そして増加の歯止め。キャッシュが温かいかどうかは確かめません。要約は新しい補助リクエストだからです）。どちらでもなければ**期限切れとして退避する**（アイドル中で、キャッシュが確実に冷えていて、ひと続きの間に 1 回だけ。担当側が `turn_proactive_prune.offload_cold_history` を実行します）。`PromptCacheWarmer.claim_edge(*, releasing=False, now=None) -> "compact" | "offload" | None` が、warmer のロックのもとでステップ 2 / 3 を判断して確定させます（`edge_decision(...)` は読み取り専用の `EdgeDecision(action, compact, offload)` です）。担当側はその結果をジョブに引数として渡します。圧縮のあとは、次の利用者メッセージが来るまで何も送りません。予算は、`WARM_BUDGET` 回の延命、外れ、担当側によるエージェントの解放のうち、最も早いもので終わります。`claim_edge(releasing=True)` は解放の瞬間に同じ判定を行い、動いている実行を取り消します。期限を過ぎていれば、解放時には代わりに退避します。ステップ 4（冷えた状態からの復帰）は `agent/turn_proactive_prune.turn_start_cold_prune` です。`prompt_cache_clock.prompt_cache_is_cold`（すべての刈り込みと退避が使う、ただ 1 つの「冷えている」の判定）は `route_changed` のときにも True を返すので、`/model` やフォールバックで切り替えると、新しい経路での最初のリクエストの前に退避します。`turn_proactive_prune.route_change_offload` はリクエストを組み立てるたびにその前に動くので、ターンの途中でフォールバックにより再開した場合も退避します（実行中のターンが短くされることはありません）。採算の条件（`evaluate_economics`）は次のとおりです。読み込みの費用に、再送の実際の出力上限（`replay_output_cap`。GPT-5 / o シリーズでは 16）とリクエストごとの手数料を足したものが、それによって防げる書き直しの費用を下回ること。1 つの予算の合計が書き直し 1 回分以内であること。料金が分かっていること。前半部分が `MIN_CACHEABLE_PREFIX_TOKENS` 以上であること。金額の下限はありません。`write-on-hit` は延命の再送からだけ学習します。人が相手のチャットでの `auto` の段は `prompt_cache_lifecycle/tier.py` が受け持ちます。`adaptive_start_tier` は 1h が選ばれる場合も 5m から始め（`_cache_ttl_adaptive`）、`maybe_upgrade_cache_tier`（ターン開始時、`_user_turn_count += 1` のあと）は、このひと続きの間に引き受けたキャッシュ期限際の圧縮が確定したとき（時計が `compacted` / `session_rotated` を示します）か、時計に保証が残っておらず、最後にキャッシュに触れてから（延命も含みます。まだ返答待ちの延命は、その送信の時点から数えます。`warmer.cache_touch_snapshot` は、返答を時計に取り込む処理が取るのと同じロックのもとで、時計と返答待ちの印を読みます。延命が返答待ちのあいだ、`prompt_cache_is_cold` は False を返します）`UPGRADE_AFTER_SECONDS` より長くたっているときだけ、`_cache_ttl` を 1h に切り替えます（そのため、温かい前半部分の上で目印が変わることはありません。Nous Portal では、温かい 5m のエントリの上に 1h のリクエストを送るとプロンプト全体が 2 倍の料金で書き直され、1h の延命は 5m のエントリを読むだけになります）。引き上げはセッション ID ごとに保持され（圧縮の境界では `carry_cache_tier`）、`requested_ttl` が 1h の保存された時計からも導き直されます。引き上げの前でも、アイドル中の延命は 5m の期間で行われます。

- 起動: `turn_response_check.check_api_response` は、各レスポンスを時計に取り込んだあとで `start_prompt_cache_warming` を呼びます。`turn_api_request.build_request_payload` はその実行を取り消します（本物のリクエストがエントリを更新するためです）。`conversation_loop.run_conversation` はターンを抜けるたびに `end_turn_prompt_cache_warming` を呼びます。`human_paced` のエージェントは予算を持ち続け、アイドル中に温め直します。サブエージェント、サイドエージェント（`/bg`、`/btw`）、キャッシュをそろえるための分岐（`_skip_prompt_cache_warming`）、`MACHINE_PACED_SOURCES` は止まります。
- ステップ 2 / 3 の担当: `CHECK_INTERVAL_SECONDS` ごとに `claim_edge()` を確認し、`compress_now(..., trigger="cache_expiry")`（通常の圧縮モデルを使います。きっかけが `force` ではないので、用意済みの `prepare_ahead` の要約があれば再利用します）か、冷えたときの退避を実行します。担当するのは `tui_gateway/session_reaper.py`（定期処理と回収処理が、最大 3 つのデーモンのワーカーにジョブを積みます。`_cache_expiry_submit`。プロファイルの範囲はセッションごとで、判断の結果に応じて圧縮か `_offload_expired_cache` を選びます）と、`GatewaySessionWatchersMixin._compact_idle_sessions_before_cache_expiry`（同じ間隔で動く専用の `_cache_edge_watcher` から呼ばれ、300 秒ごとの定期の後片付けからは呼ばれません。後片付けの処理では、エントリの期限を過ぎてから動いてしまっていたためです。圧縮が確定すると、圧縮後の大きさとキャッシュが冷えたことを、そのセッションを見ている側に知らせます（`session_usage.publish_compacted_context`）。`hermes chat --cli` も受け持ち、その `GatewayAgent` のターンはゲートウェイの中で動きます。期限の来たものを探す処理は `asyncio.to_thread` で動きます。読み込みから確定まで `claim_gate` を保持し、`_profile_scope_for_source` を使い、切り離された Desktop のチャットは `route_entry` で扱い、ジョブはセッションごとに上限を設けます）です。どの担当も、圧縮のあとには何も送りません。解放の担当: `GatewayAgentCacheMixin._sweep_idle_cached_agents` と `_enforce_agent_cache_cap` は、追い出す各エージェントを `GatewaySessionWatchersMixin._compact_then_release` に渡します（解放の確定は `asyncio.to_thread` の中で行います。期限の来たチャットは圧縮か退避のジョブを実行し、そのあとエージェントはちょうど 1 回だけ解放されます。タスクの完了時のコールバックと、終了時の `run_watchers.drain_pending_cache_releases` によるものです）。TUI の回収処理（`_reap_idle_sessions`、`_enforce_session_cap`）は `_compact_then_close` を通ります（圧縮か退避を行い、まだ回収できる状態なら閉じます）。積まれた TUI のジョブのうち、そのあいだにチャットが閉じられたものは `_manual_compress_turn` で断られます（`_closing`）。
- 保管: `_plan_compaction_window` は何も書き込みません（先回りの処理も、ツールの一括実行もすべて、これを通して計画します）。`compress()` は要約ができたあとで 1 回だけ保管します（`_commit_window`）。`_assemble_with_archive_list` は、置き換えた行が参照していた `cache/pruned` のファイルのうち、残した行と要約の本文が参照していないものすべてを、`ARCHIVE_LIST_HEADING` の一覧として付け足します。こうして、`referenced_archive_refs`（保持期間の掃除）がそれぞれのファイルを引き続き見つけられるようにします。
- 料金: 延命の返答は、`record_response_usage` がループ内のレスポンスに値段を付けるのと同じように、そのリクエスト自身が宣言した段で値段を付けます（`prompt_cache_clock.request_write_tier` + `turn_usage.with_write_tier`）。そのため、段の内訳がない OpenRouter の 1h の書き込みは、入力の 2 倍で課金されます。
- 安全装置: 各延命は起動時に `context_witness` に結び付けられ、送信の前と、返答を時計に取り込む前にもう一度確かめられます。`_admit` は、`cancel` が取るのと同じロックのもとでの唯一の受け付け口です。リセットの世代番号と `session_totals_lock` が累計を守ります。送信のたびに、前後を `pre/post_auxiliary_call`（`aux_task="cache_warm"`）で挟みます。`evaluate_economics` は、読み込みの費用がそれで防げる書き直しの費用より安いことを求め、アイドル中の予算（または 1 回のツール待ち）で課金される合計をその書き直し分より下に抑えます。キャッシュの料金が分からない場合は起動しません。予算方式の思考は決して再送しません。使用量は、起動時に記録したセッションと経路に計上し、セッションの累計にだけ取り込みます。圧縮機構や使用量アンカーに取り込むことはありません。

CLI は起動時にキャッシュの状態を表示します。
```
💾 Prompt caching: ENABLED (Claude via OpenRouter, 1h TTL)
```

## コンテキストの逼迫に関する警告 {#context-pressure-warnings}

途中段階でコンテキストの逼迫を知らせる警告は廃止されました（`agent/turn_iteration_prep.py` の反復回数の予算に関する箇所を参照してください。そこには「途中段階の逼迫の警告は出さない — 複雑な作業でモデルが早々に『あきらめる』原因になったため」と記されています）。圧縮は、プロンプトのトークン数が設定された `compression.threshold`（既定 50%）に達した時点で、事前の警告なしに走ります。ゲートウェイのセッション衛生管理は、モデルのコンテキストウィンドウの 85% で二次的な安全網として働きます。
