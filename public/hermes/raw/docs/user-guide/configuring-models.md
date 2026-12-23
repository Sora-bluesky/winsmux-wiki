---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "モデルの設定"
description: ""
upstream_path: user-guide/configuring-models.md
upstream_blob: 403bf192ad6a4edc40ceb55eeb263021b91c9061
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/configuring-models
---

# モデルの設定 {#configuring-models}

Hermes には、モデルを割り当てる枠が 2 種類あります。

- **メインモデル** — エージェントが考えるのに使うモデルです。利用者のメッセージ、ツール呼び出しの繰り返し、逐次表示される応答は、すべてこのモデルを通ります。
- **補助モデル** — エージェントが脇に逃がす仕事です。コンテキストの圧縮、画像の解析、承認の判定、セッション名の生成、`/review` によるレビュー、音声チャットの返答などが該当します。それぞれに専用の枠があり、個別に上書きできます。ダッシュボードに表示される枠は、[補助モデルを決める](#setting-auxiliary-models)にまとめています。

このページでは、その両方をダッシュボードから設定する方法を説明します。設定ファイルや CLI のほうがよければ、末尾の[別のやり方](#alternative-methods)へ飛んでください。クラウドの提供元ではなく自分のマシンでモデルを動かしたい場合は、[ローカルモデル](/hermes/docs/user-guide/local-models/)をご覧ください。

:::tip いちばん手早い道: Nous Portal
[Nous Portal](/hermes/docs/user-guide/features/tool-gateway/) では、1 つの契約で 300 を超えるモデルが使えます。まっさらな環境なら `hermes setup --portal` を実行すれば、ログインと Nous のプロバイダ設定が 1 つのコマンドで済みます。何がつながったかは `hermes portal info` で確認できます。

- Portal の契約者は、**トークン課金のプロバイダが 10% 引き** になります。
:::

:::note `model:` の書式 — 空文字列とマッピング
入れたばかりの環境では、同梱の既定の設定が `model: ""` になっています（「まだ設定していない」という意味の空文字列の目印です）。`hermes setup` か `hermes model` を初めて実行すると、このキーはその場で `provider`・`default`・`base_url`・`api_mode` を子に持つマッピングへ書き換えられます。これがこのページや [`profiles.md`](/hermes/docs/user-guide/profiles/) / [`configuration.md`](/hermes/docs/user-guide/configuration/) で示している形です。`config.yaml` に空文字列が残っているのを見かけたら、`hermes model` を実行する（あるいはダッシュボードの **Change** を押す）と、Hermes が辞書の形に書き直してくれます。
:::

## Models のページ {#the-models-page}

ダッシュボードを開き、サイドバーの **Models** をクリックします。画面は 2 つに分かれています。

1. **Model Settings** — 上のパネルで、ここで各枠にモデルを割り当てます。
2. **Usage analytics** — 選んだ期間にセッションを動かしたモデルを順位付きのカードで並べ、トークン数・費用・対応機能のバッジを表示します。

![モデルページの全体像](https://hermes-agent.nousresearch.com/docs/img/docs/dashboard-models/overview.png)

いちばん上のカードが **Model Settings** のパネルです。メインの行には、新しいセッションでエージェントが立ち上げるモデルが常に表示されます。**Change** をクリックすると選択画面が開きます。

## メインモデルを決める {#setting-the-main-model}

Main model の行で **Change** をクリックします。

![モデル選択ダイアログ](https://hermes-agent.nousresearch.com/docs/img/docs/dashboard-models/picker-dialog.png)

選択画面は 2 列になっています。

- **左** — 認証が通っているプロバイダです。設定済みのプロバイダ（API キーを入れた、OAuth を済ませた、独自のエンドポイントとして定義した）だけが並びます。使いたいプロバイダが見当たらない場合は、**Keys** に行って認証情報を追加してください。
- **右** — 選んだプロバイダ向けに厳選したモデルの一覧です。ここに並ぶのは Hermes がそのプロバイダで推奨するエージェント向けのモデルで、`/models` の生の一覧ではありません（OpenRouter だと 400 以上のモデルが並び、音声合成・画像生成・並べ替え用のものまで混ざります）。

絞り込みの入力欄に文字を入れると、プロバイダ名・スラッグ・モデル ID で絞れます。

モデルを選んで **Switch** を押すと、Hermes が `~/.hermes/config.yaml` の `model` の節に書き込みます。**これが効くのは新しいセッションだけ** で、すでに開いているチャットのタブは、始めたときのモデルのまま動き続けます。いま開いているチャットをその場で切り替えたい場合は、その中で `/model` スラッシュコマンドを使ってください。

### サブスクリプションでの速度と、拡張コンテキスト {#subscription-speed-and-extended-context}

**Persistent** は、GPT-6.3 Astra（拡張コンテキストのオプションを含む）で、明示的に選んだときだけ使われるモードです。推論の強さのメニューで選ぶか、対応している Codex サブスクリプションまたは OpenAI Responses への直接の経路で `/reasoning persistent` を使います。**Max** と違い、Astra は期限に向けて1つの仕事に取り組み続けられます。[OpenAI の Responses API](https://developers.openai.com/api/docs/guides/persistent-reasoning) では最長24時間まで使えます。モデルがそれより早く終えることもあり、Hermes の反復回数の上限も引き続き適用されます。長い仕事では、使うトークンが増えることがあります。このモードをやめるには、`/reasoning high` のように決まった強さを選んでください。

速度は推論の深さ（reasoning effort）とは別の設定です。対応しているサブスクリプションのモデルでは、**Fast** を選ぶと Priority を、**Ultrafast** を選ぶと Ultrafast 枠を要求します。片方を選ぶともう片方は解除されます。選んだ速度はモデルごとに記憶され、新しいチャットにも引き継がれます。エージェントの既定値は **Settings → Model → Main model → Speed**（`agent.service_tier`: `normal`、`fast`、`ultrafast` のいずれか）にあり、Ultrafast はそれを提供するモデルにだけ表示されます。サブスクリプションの場合は、アカウントの Codex カタログがそのモデルに Ultrafast を載せているときだけ表示されます。古い設定が残っている場合は **Use standard speed** で解除できます。リクエストが受け付けられても、要求した枠で OpenAI が処理したとは限りません。

常に速さを優先するのではなく時間を区切りたい場合は、`/fast auto` を使うと、各ターンの最初の `agent.fast_auto_seconds` 秒間だけ高速になります。`/fast cold` では、それまでの会話がないときに限り、その時間だけ高速になります。この時間が過ぎると、新しいリクエストは標準の速度になります。

Hermes は、アカウントの Codex カタログでより大きな最大ウィンドウが公開されているモデル（`max_context_window` が `context_window` より大きいもの）すべてに、`-900k` の選択肢（たとえば **GPT-6.2 Sol-900k**）を作ります。そのため、新しいモデルにも Hermes を更新しなくてもこの選択肢が付きます。カタログを読み取れない場合は、既知のモデルの一覧（GPT-6.2 Sol と Astra、GPT-6.1 Sol と Terra、GPT-6 と GPT-5.6 の各ティア）に切り替えます。CLI、TUI、メッセージングの `/model` のモデル選択では、これが独立した 1 行として並びます。デスクトップアプリではモデルは 1 つだけ表示され、その **Options** の中に、Thinking、Fast、Daybreak と並んで **900K context** のスイッチが出ます（ラベルには 872K のように、アカウントで実際に使える量が表示されます）。サブエージェントの経路を編集する画面では、**Context: Standard / Extended** として選べます。`-900k` という接尾辞は手元でコンテキストの大きさを選ぶためのもので、OpenAI に送るモデル ID からは取り除かれます。Hermes は使えるコンテキストの上限をアカウントのカタログにある最大値までに抑えます。Codex が自分の予約分を差し引いた結果、実際に使えるコンテキストをもっと小さく報告することもあります。新しいモデルが出てこない場合は **Refresh models** を使ってください。モデルの取得に失敗したときは、互換性のための短期間だけ有効な手がかりを使い、それを取得に成功したアカウントのカタログとしてキャッシュすることはありません。

### セッションの途中での切り替えと、コンテキストの警告 {#mid-session-switches-and-context-warnings}

**動いているセッションの中で** モデルを切り替えると（Herm の TUI のモデル選択、`hermes` CLI、Telegram / Discord の `/model`）、Hermes は **次のメッセージ** が新しいモデルのウィンドウに対して **事前のコンテキスト圧縮** を走らせることになるかを見積もります。そのセッションがすでにモデルの圧縮しきい値に近い、または超えている場合（[コンテキストの圧縮](/hermes/docs/user-guide/configuration/#context-compression)を参照）、切り替えの応答に警告が付きます。高価なモデルの通知に使われるのと同じ `warning_message` の経路です。切り替え自体はすぐ反映され、圧縮は **切り替えたあとの最初の利用者メッセージ** で、モデルが答える前に走ります。

:::warning 途中で切り替えるとプロンプトキャッシュが失われます
プロンプトのキャッシュはリクエストを処理するモデルに紐づいています。そのため会話の途中でモデルが変わると — 明示的な `/model` での切り替えでも、[自動の切り替え](/hermes/docs/user-guide/features/fallback-providers/)でも、[認証情報プール](/hermes/docs/user-guide/features/credential-pools/)による別アカウントへの持ち回りでも — 次のメッセージは会話全体を、キャッシュ時の割引価格（およそ 75〜90% 引き）ではなく、入力トークンの正規料金で読み直すことになります。長いセッションでは、この一度きりの読み直しが、2 つのモデルのトークン単価の差をはるかに上回ることがあります。必要なときは切り替えて構いませんが、会話の早いうちか、新しいセッションを始めた直後にするのがおすすめです。

明示的に `/model` で切り替えると、エージェントが自分の動いているモデルを把握できるよう、システムプロンプトの中の `Model:`（と `Provider:`）の行も書き換わります。これは意図した一度きりの変更です。切り替え後の最初のリクエストだけがキャッシュされた先頭部分を一度外し、システムプロンプトより後ろはバイト単位で同じままです。自動の切り替えでは、同じ行をメモリー上でだけ書き換えます。保存されたセッションは元のモデルの表記のままなので、元のモデルに戻ったときは、バイト単位で同じプロンプトがそのまま使われます。
:::

この一度きりの読み直しの費用があるため、動いているセッションがすでに大きなコンテキストを抱えている場合（既定は **100,000 トークン**。プロバイダーが直近に課金したプロンプトの大きさで測ります）、Hermes はセッションの途中での切り替えを反映する前に **明示的な確認** を求めます。この確認は、高価なモデルやデータ学習の警告と同じ選択時の確認プロンプトで、動いているセッションを切り替えるすべての場面に出ます。CLI と TUI の `/model` コマンドと選択画面、そしてエージェントが動いているチャットでゲートウェイに打ち込んだ `/model` です。`config.yaml` で調整したり無効にしたりできます。

```yaml
model:
  # Ask before mid-session switches when the session exceeds this many
  # context tokens (the next reply re-reads them uncached). 0 disables.
  switch_context_confirm_tokens: 100000
```

いま使っているモデルを選び直したときは確認が出ません（キャッシュは温まったままです）。また、コンテキストを測っていないセッション（新しいセッションや、動いているセッションではない画面）は対象外です。

### 無人運転とデータ学習の料金帯 {#unattended-data-training-tiers}

末尾に `-contributor` が付いたモデル（たとえば `muse-spark-1.2-contributor`、`muse-spark-1.3-contributor`）が安いのは、提供元があなたのプロンプトと応答を学習に使う可能性があるからです。対話的にモデルを選ぶときは、必ず確認の問いかけが出ます。Kanban のワーカーや cron のエージェントのように、対話しない起動経路では、その問いかけができないため、安全側に倒して起動を止めます。

無人で動かす仕事のデータが学習に使われても構わないなら、了解した旨を残しておきます。

```bash
hermes config set security.allow_data_training_tiers_noninteractive true
```

それでも Hermes は、無人で起動するたびにデータ方針の警告全文と、了解を示すキーの名前を出力します。ワーカーのログに記録が残るようにするためです。この設定は、高価なモデルの警告やプロバイダの経路に関する警告を承認するものではありませんし、対話時の確認の代わりにもなりません。取り消すには `hermes config unset security.allow_data_training_tiers_noninteractive` を実行します。

## 補助モデルを決める {#setting-auxiliary-models}

**Show auxiliary** をクリックすると、補助の仕事ごとに 1 行ずつ枠が現れます（プラグインが枠を追加することもあります）。

![補助モデルのパネルを開いたところ](https://hermes-agent.nousresearch.com/docs/img/docs/dashboard-models/auxiliary-expanded.png)

補助の仕事はどれも既定が `auto` で、Hermes はその仕事にもメインモデルを使おうとします。その経路が使えない場合や、容量に類する失敗が起きた場合、`auto` はまず仕事ごとの `auxiliary.<task>.fallback_chain` をたどり、次にメインの `fallback_providers` / `fallback_model` の連鎖をたどります。設定していないプロバイダを推測で使うことはありません。メインのプロバイダを選んでいて切り替え先を宣言していない場合、その脇の仕事は、たまたまログインしている別のアカウントに課金されるのではなく、警告を出したうえで飛ばされます（Hermes 組み込みの探索の連鎖が動くのは、メインのプロバイダがまったく選ばれていないときだけです）。脇の仕事に安いモデルや速いモデルを使いたいときは、その仕事だけ上書きしてください。

### よくある上書きの型 {#common-override-patterns}

| 仕事 | 上書きしたくなる場面 |
|---|---|
| **Title Gen** | セッション名を付ける速さや費用のほうが、メインモデルとそろえることより大事なとき。実績のある軽量モデルを固定するか、`auxiliary.title_generation.prefer_fast_model: true` にして、プロバイダの高速な料金帯を Hermes に選ばせます。 |
| **Vision** | メインモデルが画像に対応していないとき。`google/gemini-3.5-flash-lite` や `gpt-4o-mini` を指定します。 |
| **Compression** | コンテキストをまとめるだけのために Opus や M2.7 で推論トークンを燃やしているとき。速いチャットモデルなら 50 分の 1 の費用で同じ仕事をこなします。 |
| **Approval** | `approval_mode: smart` のとき。速くて安いモデル（haiku、flash、gpt-5-mini）が、危険の少ないコマンドを自動承認してよいか判断します。ここに高価なモデルを置くのは無駄です。 |
| **Review** | `/review` でレビューを担当するサブエージェントです。`auto` ではメインモデルを使います。レビューには別の（多くはより強力な）モデルを固定するのも手です。詳しくは[レビュー用のモデル](/hermes/docs/user-guide/features/delegation/#review-model)をご覧ください。 |
| **MCP** | MCP のツールの振り分けです。たいてい `auto` のままで十分です。 |
| **Voice Chat** | 音声チャットで声に出して返す返答です。メインモデルより速いモデルを指定します。音声でのやり取りでは既定で推論が切られています（`""` にするとセッションの思考の設定を引き継ぎ、Anthropic のキャッシュを文字入力のターンと共有したままにできます）。GPT-Live、Grok、Gemini のライブ音声がこのモデルを使うことはありませんが、そこから仕事を委任するときは、この枠の推論の強さを使います。詳しくは[音声チャットのモデル](/hermes/docs/user-guide/features/voice-mode/#voice-chat-model)をご覧ください。 |
| **Triage Specifier** | Kanban の仕分け役（`hermes kanban specify`）を担当します。ざっくり 1 行で書かれた話を、具体的な仕様に膨らませます。安くて有能なモデルが向いています。 |
| **Kanban Decomposer** | Kanban のタスク分解を担当します。仕分けされたタスクを、専門エージェント向けの子タスクの網に分けます。 |
| **Profile Describer** | エージェントの説明文の生成（`hermes profile describe --auto` やダッシュボードの自動生成ボタン）を担当します。短く安く済む呼び出しです。 |
| **Curator** | スキルの使われ方を見直す curator の処理を担当します。推論モデルだと数分かかることがあるので、安めの補助モデルにする価値がしばしばあります。 |

ダッシュボードに出てこない仕事も含め、`config.yaml` で指定できる補助モデルのほかの設定については、[補助モデル](/hermes/docs/user-guide/configuration/#auxiliary-models)をご覧ください。

### 仕事ごとの上書き {#per-task-override}

補助の行で **Change** をクリックします。同じ選択画面が開き、動きも同じです。プロバイダとモデルを選んで Switch を押します。行の表示が `auto (use main model)` から `provider · model` に変わります。

### すべて auto に戻す {#reset-all-to-auto}

いじりすぎてやり直したくなったら、補助の欄の上にある **Reset all to auto** をクリックします。すべての枠がメインモデルを使う状態に戻ります。

## 「Use as」のショートカット {#the-use-as-shortcut}

このページのモデルカードには、どれにも **Use as** のドロップダウンが付いています。これがいちばん速い道で、利用状況の欄で見かけたモデルを選び、**Use as** をクリックすれば、メインの枠か特定の補助の仕事にワンクリックで割り当てられます。

![「Use as」ドロップダウン](https://hermes-agent.nousresearch.com/docs/img/docs/dashboard-models/use-as-dropdown.png)

ドロップダウンの中身は次のとおりです。

- **Main model** — メインの行で Change をクリックするのと同じです。
- **All auxiliary tasks** — このモデルを、このページにある補助の枠すべてに一度で割り当てます。脇の仕事を全部まとめて安い軽量モデルに寄せたいときに便利です。
- **仕事ごとの項目** — Vision、Review、Compression などです。それぞれの仕事にいま割り当てられているモデルには `current` の印が付きます。

いま何かに割り当てられているカードには `main` または `aux · <task>` のバッジが付くので、過去に使ったモデルのどれがどこで使われているか、ひと目で分かります。

## `config.yaml` に何が書かれるか {#what-gets-written-to-configyaml}

ダッシュボードから保存すると、Hermes は `~/.hermes/config.yaml` に次のように書き込みます。

**メインモデル:**
```yaml
model:
  provider: openrouter
  default: anthropic/claude-opus-4.7
  base_url: ''        # cleared on provider switch
  api_mode: chat_completions
```

**補助の上書き（例 — 画像解析を gemini-flash にする）:**
```yaml
auxiliary:
  vision:
    provider: openrouter
    model: google/gemini-3.5-flash-lite
    base_url: ''
    api_key: ''
    timeout: 120
    extra_body: {}
    download_timeout: 30
```

**補助が auto のとき（既定）:**
```yaml
auxiliary:
  compression:
    provider: auto
    model: ''
    base_url: ''
    # ... other fields unchanged
```

`provider: auto` と `model: ''` の組み合わせは、その仕事にメインモデルを使うよう Hermes に伝えます。それでいて、メインの経路が補助の呼び出しをさばけない場合は、切り替えの方針にきちんと従います。

仕事ごとの切り替え連鎖は任意で、同じ補助の仕事の下に書きます。

```yaml
auxiliary:
  title_generation:
    provider: auto
    model: ''
    fallback_chain:
      - provider: openrouter
        model: inclusionai/ring-2.6-1t:free
```

`fallback_chain` がない場合、`auto` は最上位の `fallback_providers` の連鎖を使います。それもなく、メインのプロバイダが呼び出しをさばけない場合、その仕事は警告を出したうえで飛ばされます。Hermes が、ログイン済みのほかのプロバイダへ流れることはありません。

## プロバイダごとのリクエストの調整 {#per-provider-request-options}

プロバイダの項目（`providers:` の辞書の中の `providers.<name>`、あるいは以前の形式である `custom_providers` の一覧の要素）には、Hermes とエンドポイントのやり取りを調整する設定を書けます。

**`extra_headers`** — そのプロバイダのベース URL へ向かうすべての LLM リクエストに付ける、追加の HTTP ヘッダーのマッピングです。URL やプロファイルの既定値、利用者によるヘッダーの上書きよりもあとに適用されるので、認証情報の入れ替えやクライアントの作り直しをまたいでも残ります。Cloudflare Access のサービストークン、プロキシの認証、独自のベアラー方式などに使えます。

```yaml
providers:
  my-gateway:
    api: https://llm.internal.example.com/v1
    api_key: sk-...
    extra_headers:
      CF-Access-Client-Id: "xxxx.access"
      CF-Access-Client-Secret: "yyyy"
```

ヘッダーの値は認証情報を含むのが普通なので、Hermes は決してログに残しません。`extra_headers` が効くのは OpenAI 互換の経路と `anthropic_messages` の経路です（メインのクライアント、`/model` による切り替え、クライアントの作り直し、補助的なクライアントのいずれにも効きます）。`bedrock_converse` では使われません。設定する理由として多いのは、SDK の既定の `User-Agent` を拒む WAF の背後に中継があるときです（403 で「Your request was blocked」と返る、あるいはブラウザ向けの確認ページが返るケースです）。Hermes はこの種の 403 を、API キーの拒否ではなくファイアウォールや CDN による遮断として報告します。

**`session_affinity_header`** — そのプロバイダへのすべてのリクエストに Hermes の会話 ID を載せる、ヘッダーの「名前」です（`chat_completions`、`anthropic_messages`、`codex_responses` でのメインのやり取りに加え、圧縮やタイトル生成といった補助的な呼び出しにも付きます）。設定しない限り無効で、求められてもいないエンドポイントへ Hermes がセッションの識別子を送ることはありません。状態を持つバックエンドの前に立つ、セッションを意識したプロキシ（LiteLLM の `x-litellm-session-id`、自前で立てた Claude / OpenAI のゲートウェイなど）は、これがないとエージェントのループを結び付ける手がかりを持てず、ほとんどのリクエストを新しい会話として扱い、毎回の応答で履歴全体を上流へ送り直してしまいます。値の中身に意味はなく、1 つの会話の間は（圧縮をまたいでも）変わらず、会話ごとに異なります。

```yaml
providers:
  my-proxy:
    api: http://127.0.0.1:4000/v1
    api_key: sk-...
    session_affinity_header: x-litellm-session-id
```

**`discover_models`** — `false` にすると（既定は `true`）、エンドポイントの `/models` 一覧への問い合わせを省き、その項目に書いた `models` だけを使います。モデル一覧の応答が遅い、当てにならない、余計なものが多いゲートウェイで便利です。

```yaml
providers:
  my-gateway:
    api: https://llm.internal.example.com/v1
    discover_models: false
    models:
      - my-finetune-v2
      - my-finetune-v1
```

探索を切ると、モデルの選択画面（`hermes model`、`/model`）は、その場で問い合わせる代わりに、設定に書いた一覧を表示します。

**`openai_native_compaction`** — この機能は、会話の内容を預けても構わないと信頼できる OpenAI 互換のエンドポイントに対してだけ `true` にしてください。ネイティブの圧縮は、そのプロバイダに設定された `base_url` へ内容を送ります。

```yaml
providers:
  trusted-proxy:
    api: https://llm.internal.example.com/v1
    capabilities:
      openai_native_compaction: true
```

リクエストを受け取ってから初めて素のモデル名を解決するゲートウェイでは、
モデルごとの `prompt_caching` の設定で、その名前にプロンプトキャッシュの
目印を付けるよう指定します。

```yaml
providers:
  model-proxy:
    api: https://gateway.example.com/v1
    transport: openai_chat  # or anthropic_messages
    models:
      fable:
        context_length: 1000000
        prompt_caching: true
```

Hermes はこの宣言を、プロバイダの経路と実行時のモデル ID に厳密に突き合わせます。
名前を書き換えたり、プロバイダ名・ホスト名・モデルの系統から対応可否を推測したり
することはありません。目印の書き方は、設定した transport に従います。
`openai_chat` は OpenAI 互換の外側に置く形、`anthropic_messages` はネイティブの
ブロック内に置く形です。あるモデルでキャッシュの目印を明示的に切りたい場合は
`prompt_caching: false` を指定します。省いた場合、Hermes は通常どおり
プロバイダとモデルの対応状況を自分で判定します。

OpenAI 互換のサーバーの中には、答えの全文を `reasoning` フィールドに入れ、
`content` を空のまま返すものがあります。たいていのプロバイダはそこに表に出さない思考過程を
入れるので、Hermes は既定では reasoning を返答として表示せず、代わりにやり直します。
使っているサーバーのパーサーが本当に最終的な答えを `reasoning` に入れる場合は、
`answer_in_reasoning` でそのモデルを対象に加えてください。

```yaml
providers:
  local-vllm:
    api: http://127.0.0.1:8000/v1
    models:
      my-reasoner:
        answer_in_reasoning: true
```

プロバイダのすべてのモデルを対象にするには、プロバイダ単位の
`capabilities:` ブロックにこの指定を書きます（`capabilities: {answer_in_reasoning: true}`）。Hermes は
CLI でも TUI でもゲートウェイでも、毎ターン、使っている経路でこの指定を読み直します。そのため
`/model` で同じプロバイダの別のモデルに切り替えても効いたままです。フォールバック先やほかのプロバイダには
引き継がれません。OpenRouter の経路は、この指定があっても信用されません。

:::note 以前の形式
古い設定では、最上位に `custom_providers:` の一覧を使っていました（`api` ではなく `base_url` を書く形です）。いまも動きますし、`hermes update` の際に `providers:` の辞書へ自動で移行されます（設定の v12）。
:::

### Nous Portal: Claude をどの経路で運ぶか {#nous-portal-which-wire-carries-claude}

Nous Portal は `anthropic/*` のモデルを 2 つの経路で提供しています。OpenAI 互換の `/v1/chat/completions` と、Anthropic Messages のネイティブ経路である `/v1/messages` です。どちらを使うかは `nous.anthropic_wire` で選びます。

```yaml
nous:
  anthropic_wire: chat     # default. "native" = the Anthropic Messages wire; "auto" = decide per session
```

いまのところ既定は `chat` です。輸送路としては、ネイティブのほうが優れています（署名付きの思考ブロックがそのまま通り、`cache_control` の適用範囲もネイティブに扱えます）。ただし Portal が OpenRouter 経由で配信している経路では、ツール呼び出しを並行して回すときに、連続した呼び出しの 14〜20% で前のターンのプロンプトキャッシュが書き直されており、これは並列に広げたときのキャッシュ書き込み料金の 15〜20% にあたります。同じ試験で chat の経路は 0 でした。もう一度ネイティブを使いたい場合は `native` を指定してください（たとえば Portal 側の修正が出たあとに）。影響を受けるのは `anthropic/*` のモデルだけで、Nous のそれ以外はすでに chat/completions を使っています。

`auto` は、Portal が同じモデルを複数の上流から提供している場合のためのものです。セッションは chat で始まり、Hermes は最初の呼び出しにどの上流が応答したかを読み取って、ネイティブでも問題ないと分かっている上流のときだけ、そのセッションをネイティブへ切り替えます（切り替えは呼び出しの合間に起きるので、処理中の応答も、温まったキャッシュも失われません）。いまのところ問題なしと確認できた上流はないため、`auto` は `chat` とまったく同じ動きをします。設定を変えるのではなく実測で切り替えられるように、という趣旨で用意されています。

## いつ反映されるか {#when-does-it-take-effect}

- **CLI**（`hermes chat`）: 次に `hermes chat` を実行したときです。
- **ゲートウェイ**（Telegram、Discord、Slack など）: 次の *新しい* セッションからです。既存のセッションはモデルを保ちます。すべてのセッションに反映させたい場合は、ゲートウェイを再起動してください（`hermes gateway restart`）。
- **ダッシュボードのチャットタブ**（`/chat`）: 次に新しい PTY を開いたときです。いま開いているチャットはモデルを保つので、その中で `/model` を使ってその場で切り替えてください。

設定の変更が、動いているセッションのプロンプトキャッシュを無効にすることはありません。これは意図した動作です。セッションの中でメインモデルを入れ替えるとキャッシュの作り直しが必要になるため（システムプロンプトにモデル固有の内容が含まれます）、それはチャット内の `/model` スラッシュコマンドを明示的に使ったときだけに限っています。

## 困ったときは {#troubleshooting}

### 選択画面に「No authenticated providers」と出る {#no-authenticated-providers-in-the-picker}

Hermes は、使える認証情報があるプロバイダしか一覧に出しません。サイドバーの **Keys** を確認してください。API キー、成功した OAuth、独自エンドポイントの URL のいずれかが見えるはずです。使いたいプロバイダがなければ、`hermes setup` を実行してつなぐか、**Keys** で環境変数を追加してください。

### 動いているチャットでメインモデルが変わらない {#main-model-didnt-change-in-my-running-chat}

そういう動作です。ダッシュボードが書くのは `config.yaml` で、これを読むのは新しいセッションです。いま開いているチャットは生きているエージェントのプロセスなので、起動時のモデルのまま動き続けます。そのセッションだけを切り替えたい場合は、チャット内で `/model <name>` を使ってください。

### 補助の上書きが「効いていない」 {#auxiliary-override-didnt-take-effect}

確認する点が 3 つあります。

1. **新しいセッションを始めましたか?** 既存のチャットは設定を読み直しません。
2. **`provider` が `auto` 以外になっていますか?** 欄が `auto` のままなら、その仕事はまだメインモデルを使っています。**Change** をクリックして、実在のプロバイダを選んでください。
3. **そのプロバイダの認証は通っていますか?** ある仕事に `minimax` を割り当てても MiniMax の API キーがない場合、Hermes が自分の判断で別のプロバイダに切り替えることはありません。その仕事に `fallback_chain` を設定していればそれを試し、なければ仕事は `Provider 'minimax' is set in config.yaml but no API key was found. Set the MINIMAX_API_KEY environment variable, or switch to a different provider with hermes model.` のようなエラーで失敗します。認証情報を追加するか、`fallback_chain` を設定するか（[フォールバックプロバイダ](/hermes/docs/user-guide/features/fallback-providers/)を参照）、その仕事に別のプロバイダを選んでください。

### モデルを選んだのに、プロバイダまで変わってしまった {#i-picked-a-model-but-hermes-switched-providers-on-me}

OpenRouter（や、そうしたまとめ役のサービス）では、素のモデル名はまずそのサービスの *中で* 解決されます。そのため OpenRouter 上の `claude-sonnet-4` は `anthropic/claude-sonnet-4.6` になり、認証は OpenRouter のままです。一方、Anthropic の認証で `claude-sonnet-4` と打った場合は `claude-sonnet-4-6` のままです。思いがけずプロバイダが変わったように見えたら、いまのプロバイダが想定どおりか確かめてください。選択画面では、ダイアログの上部に現在のメインが必ず表示されます。

## 別のやり方 {#alternative-methods}

### CLI のスラッシュコマンド {#cli-slash-command}

`hermes chat` のセッションの中で使います。

```
/model gpt-5.4 --provider openrouter             # session-only
/model gpt-5.4 --provider openrouter --global    # also persists to config.yaml
/model claude-opus-4.6 --once                    # next turn only, then auto-restores
```

`--global` は、ダッシュボードの **Change** ボタンと同じことをしたうえで、動いているセッションもその場で切り替えます。

`--once` は 1 ターンだけ切り替え、そのあと元のモデルに戻します。成功しても、失敗しても、途中で中断しても同じです。何も保存されないので、ターンの途中でゲートウェイを再起動すると元のモデルで戻ってきます。難しい問いを 1 回だけ高価なモデルに投げたいとき（「ここだけ Opus に聞く」）や、使い捨ての質問を安いモデルに落としたいときに便利です。

:::note プロンプトキャッシュの費用
1 ターンだけの切り替えは、プロバイダのプロンプトキャッシュの前置き部分を 2 回壊します（切り替えるときと、戻すときです）。前置きをキャッシュするプロバイダ（Anthropic、OpenAI）で長いセッションを続けていると、次のターンで入力の料金を丸ごと払い直すことになります。`--once` が得なのは短いセッションや、安いモデルから高価なモデルへ上げる場合です。長く高価なセッションの中でちょっと脇道の質問をすると、節約分より高くつくことがあります。
:::

### 独自の別名 {#custom-aliases}

よく使うモデルに自分で短い名前を付けておき、動いているセッションのなかで `/model <alias>` と打つか、起動時に `hermes chat --model <alias>` と指定して呼び出せます。書き方は 2 通りあり、どちらでも同じことができるので、自分のやり方に合うほうを選んでください。

**正式な書き方（最上位の `model_aliases:`）** — プロバイダと base_url まで細かく指定できます。

```yaml
# ~/.hermes/config.yaml
model_aliases:
  fav:
    model: claude-sonnet-4.6
    provider: anthropic
  grok:
    model: grok-4.6
    provider: x-ai
```

独自のエンドポイントを指す別名には、そのエンドポイントの認証情報も持たせられます。
`api_key`（値をそのまま書くか、`"${VAR}"` の形で参照します）か `key_env`
（環境変数の名前）のどちらかを使います。両方を書いた場合は `api_key` が勝ちます。

```yaml
model_aliases:
  theta:
    model: theta-1
    provider: custom
    base_url: "https://theta.example.com/v1"
    key_env: THETA_API_KEY        # or: api_key: "${THETA_API_KEY}"
```

どちらも書かなかった場合、キーは別名の **ホスト名** から決まります。
`ollama.com` のエンドポイントなら `OLLAMA_API_KEY`、`api.deepseek.com` なら
`DEEPSEEK_API_KEY`、という具合です。切り替える前にたまたま有効だった
プロバイダから引き継ぐことは決してないので、別名に切り替えたせいで、ある
プロバイダの秘密が別のプロバイダのホストへ送られることはありません。

**短い文字列の書き方（`model.aliases.<name>: provider/model`）** — `hermes config set` はスカラー値を書き込むほか、いまでは 1 行で書いた一覧やマッピングも解釈できるため、シェルから扱いやすい形です。ただしこの短い書き方では、独自の `base_url` は持たせられません。

```bash
hermes config set model.aliases.fav anthropic/claude-opus-4.6
hermes config set model.aliases.grok x-ai/grok-4.6
```

> `hermes config set` は、1 行で書いた **一覧やマッピング**（JSON / YAML のフロー形式）も受け付けます。シェルがそのまま渡せるように引用符で囲んでください。
>
> ```bash
> hermes config set platform_toolsets.line '["clarify", "file", "web"]'
> hermes config set display.tool_progress_overrides '{"terminal": "off"}'
> ```

どちらの書き方も、同じ読み込み処理（`hermes_cli/model_switch.py`）に渡ります。同じ名前がある場合、`model_aliases:` に書いた項目が `model.aliases:` の項目より優先されます。

あとはチャットで `/model fav` や `/model grok` と打つだけです。利用者が付けた別名は、組み込みの短い名前（`sonnet`、`kimi`、`opus` など）を覆い隠します。詳しくは[独自のモデル別名](/hermes/docs/reference/slash-commands/#custom-model-aliases)の一覧を参照してください。

### `hermes model` のサブコマンド {#hermes-model-subcommand}

```bash
hermes model            # Interactive provider + model picker (the canonical way to switch defaults)
```

`hermes model` は、プロバイダを選び、認証を済ませ（OAuth ならブラウザが開き、API キーのプロバイダならキーの入力を求められます）、そのプロバイダの厳選された一覧から具体的なモデルを選ぶまでを案内します。選んだ内容は `~/.hermes/config.yaml` の `model.provider` と `model.default` に書かれます。新しいモデルを保存すると、続いて推論の強さを決める手順に進みます（`minimal` から `ultra` までの段階、**Disable reasoning**、または今の値を保つ **Skip**）。選んだ値は `agent.reasoning_effort` に書かれます。カタログで推論の調整ができないとされているモデルでは、この手順は飛ばされます。プロバイダの一覧には、強さだけを変える **Reasoning effort for the current model...** の行もあります。

**Configure auxiliary models...** を選ぶと、仕事ごとに脇で使うモデルの選択画面（画像の読み取り、圧縮、承認、委任など）が開きます。どの仕事でも、プロバイダ → モデルを選んだ最後に同じ強さの手順が続き、`auxiliary.<task>.reasoning_effort`（委任なら `delegation.reasoning_effort`）に保存されます。ここには、段階の判断をプロバイダに任せる **Provider default** の行が加わります。設計上 `reasoning_effort` のキーを持たない仕事（MoA の枠、記憶検索の問い合わせの書き換え）では、この手順は飛ばされます。

選択画面を出さずにプロバイダやモデルを一覧したい場合は、ダッシュボードか、後述の REST エンドポイントを使ってください。いま CLI が実際に使う設定を確かめるには `hermes config get model --json` と `hermes status` を実行します。

### 設定ファイルを直接編集する {#direct-config-edit}

`~/.hermes/config.yaml` を編集して、それを読むものを再起動します。設定の全体像は[設定の一覧](/hermes/docs/user-guide/configuration/)を参照してください。

### REST API {#rest-api}

ダッシュボードは 3 つのエンドポイントを使っています。スクリプトから操作したいときに便利です。

```bash
# List authenticated providers + curated model lists
curl -H "X-Hermes-Session-Token: $TOKEN" http://localhost:PORT/api/model/options

# Read current main + auxiliary assignments
curl -H "X-Hermes-Session-Token: $TOKEN" http://localhost:PORT/api/model/auxiliary

# Set the main model
curl -X POST -H "Content-Type: application/json" -H "X-Hermes-Session-Token: $TOKEN" \
  -d '{"scope":"main","provider":"openrouter","model":"anthropic/claude-opus-4.7"}' \
  http://localhost:PORT/api/model/set

# Override a single auxiliary task
curl -X POST -H "Content-Type: application/json" -H "X-Hermes-Session-Token: $TOKEN" \
  -d '{"scope":"auxiliary","task":"vision","provider":"openrouter","model":"google/gemini-3.5-flash-lite"}' \
  http://localhost:PORT/api/model/set

# Assign one model to every auxiliary task
curl -X POST -H "Content-Type: application/json" -H "X-Hermes-Session-Token: $TOKEN" \
  -d '{"scope":"auxiliary","task":"","provider":"openrouter","model":"google/gemini-3.5-flash-lite"}' \
  http://localhost:PORT/api/model/set

# Reset all auxiliary tasks to auto
curl -X POST -H "Content-Type: application/json" -H "X-Hermes-Session-Token: $TOKEN" \
  -d '{"scope":"auxiliary","task":"__reset__","provider":"","model":""}' \
  http://localhost:PORT/api/model/set
```

セッショントークンは、あらかじめ指定しない限り、サーバーを再起動するたびに新しくなります。決まったトークンでスクリプトから操作するには、`HERMES_DASHBOARD_SESSION_TOKEN=<token>`（または `file:<path>`）を付けてダッシュボードを起動してください。ダッシュボードのどのページにも、このトークンは含まれていません。
