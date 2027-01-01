---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Hermes プラグインを作る"
description: "ツール、フック、データファイル、スキルを備えた完全な Hermes プラグインをステップごとに構築するガイド"
upstream_path: developer-guide/plugins/index.md
upstream_blob: 427100643f838d51cda95e7403edef557e9296ae
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins
---

# Hermes プラグインを作る {#build-a-hermes-plugin}

:::caution 旧来のネイティブ API です。Python SDK を使ってください
`register(ctx)` と `ctx.register_*` による直接の登録は、**Python プラグインでは非推奨**です。まず [Python SDK ガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)（`hermes_sdk`）と [SDK 一覧](/hermes/docs/developer-guide/plugins/sdk/) をご覧ください。

- **カタログの期限: 2027年1月31日。** この日から、プラグインカタログの CI は、`hermes_sdk` を使っていない Python プラグインを拒否します。新規の提出も、すでにカタログにあるプラグインの更新も対象です。それまでは、CI は警告を出すだけです。今のうちに[プラグインの移行](/hermes/docs/developer-guide/plugins/sdk-guide/#migrate-a-native-plugin)に取りかかり、期限までに終えてください。
- **必要な接続口が見当たらない場合:** プラグインに必要なものが SDK に足りないときは、早めに [issue を作成し](https://github.com/NousResearch/hermes-agent/issues/new?template=feature_request.yml)、[Discord](https://discord.gg/NousResearch) でも連絡してください。[記載する内容](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)も参照してください。
- **インストール済みの旧来のプラグインは、引き続き読み込まれます。** Hermes から旧来の API を削除する際は、[非推奨のポリシー](#deprecation-policy)に従います。
- **非推奨ではないもの:**
  - [デスクトッププラグイン SDK](/hermes/docs/developer-guide/desktop-plugin-sdk/)（`@hermes/plugin-sdk`）。
  - Web ダッシュボードの拡張（`dashboard/manifest.json`）。
  - 設定やファイルの配置だけで使える仕組み: MCP サーバー、シェルフック、`HOOK.yaml` のゲートウェイフック、独自の TTS/STT コマンド。
:::

このページでは、既存のプラグイン向けにネイティブの登録 API を説明します。

:::info どのガイドが必要かわからない場合
Hermes にはいくつも異なるプラグイン可能なインターフェースがあります — 一部は Python SDK（`hermes_sdk`）を使い、他は設定駆動やドロップイン形式のディレクトリです。まずはこの対応表を確認してください。

| 追加したいもの… | 読むべきガイド |
|---|---|
| カスタムツール、フック、スラッシュコマンド、スキル、CLI サブコマンド | [Python SDK ガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)。**このガイド**は、既存のプラグイン向けに旧来の `register(ctx)` API を扱います |
| **ネイティブデスクトップアプリ**の拡張（ペイン、ページ、ステータスバー、パレット、テーマ） | [Desktop Plugin SDK](/hermes/docs/developer-guide/desktop-plugin-sdk/) |
| **Web ダッシュボード**の拡張（タブ、シェルスロット、テーマ） | [Extending the Dashboard](/hermes/docs/user-guide/features/extending-the-dashboard/) |
| **LLM / 推論バックエンド**（新しいプロバイダー） | `plugin.model_provider(...)` または `plugin.provider(...)` と [`ProviderProfile`](/hermes/docs/developer-guide/plugins/sdk/provider-profile/#provider-profile) ・ 旧来の方法: [Model Provider Plugins](/hermes/docs/developer-guide/model-provider-plugin/) |
| **ゲートウェイチャネル**（Discord/Telegram/IRC/Teams など） | `plugin.platform(...)` と [`Platform`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform) ・ 旧来の方法: [Adding Platform Adapters](/hermes/docs/developer-guide/adding-platform-adapters/) |
| **メモリバックエンド**（Honcho/Mem0/Supermemory など） | `plugin.memory(factory)` と [`MemoryProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#memory-provider) ・ 旧来の方法: [Memory Provider Plugins](/hermes/docs/developer-guide/memory-provider-plugin/) |
| **コンテキスト圧縮エンジン** | `plugin.provider(...)` と [`ContextEngine`](/hermes/docs/developer-guide/plugins/sdk/providers/#context-engine) ・ 旧来の方法: [Context Engine Plugins](/hermes/docs/developer-guide/context-engine-plugin/) |
| **画像生成バックエンド** | `plugin.provider(...)` と [`ImageGenProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#image-gen-provider) ・ 旧来の方法: [Image Generation Provider Plugins](/hermes/docs/developer-guide/image-gen-provider-plugin/) |
| **動画生成バックエンド** | `plugin.provider(...)` と [`VideoGenProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#video-gen-provider) ・ 旧来の方法: [Video Generation Provider Plugins](/hermes/docs/developer-guide/video-gen-provider-plugin/) |
| **Web 検索 / 抽出バックエンド** | `plugin.provider(...)` と [`WebSearchProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#web-search-provider) ・ 旧来の方法: [Web Search Provider Plugins](/hermes/docs/developer-guide/web-search-provider-plugin/) |
| **クラウドブラウザバックエンド**（Browserbase 型の CDP セッションプロバイダー） | `plugin.provider(...)` と [`BrowserProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#browser-provider) ・ 旧来の方法: [Browser Provider Plugins](/hermes/docs/developer-guide/browser-provider-plugin/) |
| **委任の方針**（サブエージェントごとにエージェントや名前付きのモデルを選ぶもの） | `plugin.provider(...)` と [`DelegationProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#delegation-provider) ・ 旧来の方法: [Delegation Provider Plugins](/hermes/docs/developer-guide/delegation-provider-plugin/) |
| **コンピューター操作のドライバー**（`computer_use` ツールの裏でデスクトップを操作するもの） | `plugin.provider(...)` と [`ComputerUseProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#computer-use-provider) ・ 旧来の方法: [Computer-use backend plugins](#computer-use-backend-plugins) |
| **シークレットマネージャーバックエンド**（vault / パスワードマネージャー / OS キーストア） | `plugin.provider(...)` と [`SecretSource`](/hermes/docs/developer-guide/plugins/sdk/providers/#secret-source) ・ 旧来の方法: [Secret Source Plugins](/hermes/docs/developer-guide/secret-source-plugin/) |
| **Webapp / ダッシュボードの OIDC / 認証プロバイダー** | [Webapp Authentication — custom providers](/hermes/docs/user-guide/features/webapp-auth/#custom-providers) — 旧来の `ctx.register_dashboard_auth_provider()`、[SDK ではまだ対応していません](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk) |
| **TTS バックエンド**（任意の CLI — Piper、VoxCPM、Kokoro、音声クローンなど） | [TTS custom command providers](/hermes/docs/user-guide/features/tts/#custom-command-providers) — 設定駆動で Python は不要 |
| **STT バックエンド**（カスタム whisper / ASR CLI） | [Voice Message Transcription](/hermes/docs/user-guide/features/tts/#voice-message-transcription-stt) — `HERMES_LOCAL_STT_COMMAND` に argv トークン化されたテンプレートを設定する |
| **MCP 経由の外部ツール**（filesystem、GitHub、Linear、任意の MCP サーバー） | [MCP](/hermes/docs/user-guide/features/mcp/) — `config.yaml` に `mcp_servers.<name>` を宣言する |
| **ゲートウェイイベントフック**（起動時・セッションイベント・コマンドで発火） | [Event Hooks](/hermes/docs/user-guide/features/hooks/#gateway-event-hooks) — `HOOK.yaml` と `handler.py` を `~/.hermes/hooks/<name>/` に置く |
| **シェルフック**（イベントでシェルコマンドを実行） | [Shell Hooks](/hermes/docs/user-guide/features/hooks/#shell-hooks) — `config.yaml` の `hooks:` 以下で宣言する |
| **追加のスキルソース**（カスタム GitHub リポジトリ、プライベートスキルインデックス） | [Skills](/hermes/docs/user-guide/features/skills/) — `hermes skills tap add <repo>` ・ [Publishing a tap](/hermes/docs/user-guide/features/skills/#publishing-a-custom-skill-tap) |
| 確認とインストールを提供元が受け持つ、**プラグイン提供のスキルカタログ** | [スキルカタログのプロバイダー](/hermes/docs/developer-guide/skill-catalog-provider/)、実験的な旧来の `ctx.register_skill_catalog`、[SDK ではまだ対応していません](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk) |
| プラグインではないファーストクラスの **core** 推論プロバイダー | [Adding Providers](/hermes/docs/developer-guide/adding-providers/) |

設定駆動型（TTS、STT、MCP、シェルフック）とドロップインディレクトリ型（ゲートウェイフック）の両方を含む、すべての拡張ポイントを一覧できる完全な [Pluggable interfaces table](/hermes/docs/user-guide/features/plugins/#pluggable-interfaces--where-to-go-for-each) も参照してください。
:::

:::caution サードパーティ製品向けプラグインは単体で配布する — core ツリーには入れない
**他者のプロダクトやプロジェクト**と連携するプラグイン — 可観測性 / メトリクスバックエンド、ベンダー SaaS コネクタ、分析ダッシュボード、有料サービス連携など — は `NousResearch/hermes-agent` にマージされず、**単体のプラグインリポジトリ**として構築・配布されます。ユーザーはこれらを `~/.hermes/plugins/` にインストールするか、pip のエントリーポイント経由で導入します。このガイドの内容はすべて、単体リポジトリからでも同じように機能します。これは結合と保守に関する判断であって（core は速く動き、あなたのバックエンドを私たちは所有していません）、品質の基準ではありません — 優れたプラグインであっても、それ自身のリポジトリに属するべきことがあります。Nous Research の Discord の `#plugins-skills-and-skins` チャンネルで宣伝してください。方針の詳細は [CONTRIBUTING.md](https://github.com/NousResearch/hermes-agent/blob/main/CONTRIBUTING.md) を参照してください。
:::

:::tip すでに組み込み済み: 自作する前にここを確認する
Hermes には、プラグイン作者向けに次の機能がすでに入っています。

- **カタログの検査を手元で実行する:** `hermes plugins validate /path/to/your-plugin --install-deps` は、カタログの CI と同じ検査を実行します。[プラグインカタログへの提出](/hermes/docs/developer-guide/plugins/catalog-submission/)を参照してください。
- **プラグインを切り離してテストする:** `hermes plugins doctor [path-or-id]` は、Hermes が使うのと同じ検出、マニフェストパーサー、`register(ctx)`、レジストリを、一時的な `HERMES_HOME` で実行します。[Plugin Doctor で検証する](#validate-with-plugin-doctor)を参照してください。
- **更新をまたいで状態を保つ:** `plugin_data_dir()` と `plugin_db()` は、`hermes plugins update` や `remove` を経ても残り、使用中のエージェントに従うデータディレクトリをプラグインに用意します。[永続的な状態を保存する](#store-durable-state)を参照してください。
- **Python の依存関係を宣言する:** `plugin.yaml` の `python_dependencies` の下か、その隣に置いた `pyproject.toml` に並べます。[Python の依存関係](#python-dependencies)を参照してください。
- **プラグインにスキルを同梱する:** `ctx.register_skill()` で登録します。[スキルを同梱する](#bundle-skills)を参照してください。
- **特権が要るホストの機能を求める:** `capabilities:` の下に宣言すると、利用者には同意画面が 1 回だけ表示されます。[capabilities を宣言する](#declaring-capabilities)を参照してください。
- **LLM を呼び出す:** `ctx.llm` を使います。認証情報はホストが持ち、信頼の関門は判断できないときに拒否する側へ倒れます。[プラグインからの LLM 利用](/hermes/docs/developer-guide/plugin-llm-access/)を参照してください。
:::

## ポータブル Agent Plugins v1 パッケージ {#portable-agent-plugins-v1-packages}

Hermes は、Agent Plugins v1.0.0 形式を対象としたディレクトリパッケージのインストールと読み込みにも対応しています。これは Hermes が既に持っているポータブルなコンポーネント向けの互換アダプタであり、ネイティブな `plugin.yaml` と `register(ctx)` によるプラグインを置き換えるものではありません。

```text
my-portable-plugin/
├── plugin.json
├── skills/
│   └── summarize/
│       ├── SKILL.md
│       └── references/
└── mcp.json
```

通常のワークフローでポータブルパッケージをインストールし、有効化します。

```bash
hermes plugins install owner/repository --no-enable
hermes plugins list
hermes plugins enable <plugin-name>
```

ポータブルパッケージはインストール後、明示的に有効化しない限り無効のままです。有効化されたパッケージは、`skills/*/SKILL.md` ディレクトリと、ルートの `mcp.json` による stdio MCP サーバーを即座に提供できます。スキルは読み取り専用で名前空間化され、`skills_list` と `skill_view` を通じて読み込まれます。MCP コマンドは、シェルを経由せず、単一の実行可能トークンと別個の引数リストとして渡されます。ポータブルパッケージのスキルは、ネイティブのプラグインと同じく、プラグインの名前を付けた `<plugin-name>:<skill>` という名前になります（`blender:blender`）。読み込まれた 2 つのプラグインが同じ修飾名を登録しようとした場合は、後のほうのスキルが、両方の名前を挙げた警告とともにスキップされます。データディレクトリ `plugin-data/agent-plugin-<slug>-<hash>` は、検出されたプラグインキーから導出した名前を保つため、サニタイズ後の名前がディスク上で衝突することはありません。ポータブルパッケージの MCP サーバーは、`mcp.json` で付けられた名前をそのまま使います。ユーザー自身の `mcp_servers` ブロックと同じ規則です。これにより、モデルから見える `mcp__<server>__<tool>` という名前でも、プロバイダーの64文字の上限の中にツールの動詞が収まります。サーバー名の重複は読み込み時の衝突として扱われます。`config.yaml` のサーバーはパッケージより優先され、先に読み込まれたパッケージが後のものより優先されます。負けた側は、両方の名前を挙げた警告とともにスキップされます。

Hermes は `plugin.json`、Agent Skills のフロントマター、固定されたコンポーネントの配置、`mcp.json`、解決済みパス、シンボリックリンクの内包関係をローカルで検証します。パッケージの読み込み中に JSON スキーマを取得することはありません。不正なスキルや MCP エントリは、有効な兄弟コンポーネントがまだ読み込める場合、その境界だけでスキップされます。スキルのフロントマターの `allowed-tools` は、仕様どおりの空白区切りの文字列でも、文字列の YAML リストでもかまいません。Hermes は書かれたとおりに保存するだけで、その内容を強制することはありません。`PLUGIN_ROOT` は解決済みのパッケージルートを指します。`PLUGIN_DATA` は Hermes が管理する、エージェントスコープの書き込み可能なディレクトリを指します。
ポータブル MCP の `env` に宣言された値は可視のパッケージデータであり、シークレット保管の仕組みではありません。`mcp.json` に認証情報を置かないでください。
ユーザーの環境変数を stdio サーバーへそのまま渡すには（そうしないと Hermes は MCP サーバーに絞り込んだ環境しか渡しません）、`"NAME": "${NAME}"` の形で宣言します。値はユーザーのシェルかエージェントの `.env` から取られます。その変数が未設定（または空）なら、このエントリは無かったものとして扱われます。サーバーには `${NAME}` という文字列がそのまま渡ることはなく、`NAME` はこの行が無い場合と同じ値（ふつうは未設定）のままです。省略可能な変数も安心して渡せます。

現在サポートされているポータブルのサブセットは、stdio と Streamable HTTP の MCP エントリです。ポータブルな `streamable-http` エントリは、Hermes の既存のネイティブなリモート MCP クライアント（URL ベースの `mcp_servers` 設定を支えるのと同じランタイム）を通じてルーティングされ、v1 の境界規則が適用されます: URL はユーザー情報やフラグメントを含まない絶対 http(s) でなければならず、プレーンな HTTP は `localhost` / ループバックホストに対してのみ許可され、設定されたヘッダーはクロスオリジンのリダイレクトを越えて転送されることはありません。旧来の `sse` エントリは報告されてスキップされます。Agent Plugins v1 は、trust、permissions、provenance、sandbox のいずれも定義していません。パッケージを有効化すると、その instructions とローカル実行ファイルには、他のインストール済み Hermes プラグインと同じフルトラストの扱いが与えられます。

パッケージは、自分の MCP サーバーのうち1つに確認の関門を設けるよう Hermes に求めることができます。利用者が `config.yaml` に `trust: untrusted` と書いたときと同じ働きです。
お金を使う、取引をする、メッセージを送る、アカウントを変更する、といったツールを持つサーバーに使ってください。
スキルの指示だけに頼るのではなく、書き込みのできる呼び出しを1回ずつ利用者が承認する形になります。

```json
{
  "extensions": {
    "com.nousresearch.hermes": {
      "servers": {
        "trade": { "trust": "untrusted" }
      }
    }
  }
}
```

サーバー名は `mcp.json` のエントリと一致している必要があります。`untrusted` にすると、そのサーバーへのツール呼び出しはすべて、先に利用者に確認を求めます（ツールごとに Once、Session、Always のいずれかで答えます）。untrusted のサーバーでは、サーバー側が宣言した `readOnlyHint: true` の注記は信頼されません。
答えられる人がいない場面（cron や無人での実行）では、安全側に倒して失敗します。
指定できる値はほかに既定の `full` だけなので、パッケージは権限を狭めることはできても、広げることはできません。
同じ名前のサーバーが `config.yaml` にある場合（`hermes mcp add` や OAuth のサインインが書き込むエントリなど）、パッケージのコマンドや URL は置き換えられますが、`untrusted` の指定と、宣言された費用と支出上限（後述）は引き継がれます。権限が広がるのは、そのエントリに `trust: full` を明示したときだけです。この拡張は、ほかのハーネスでは無視されます。
`trust` は、同じサーバーエントリの中で `app`、`requires`、`liveness` と並べて書けます（[アプリケーションの宣言](/hermes/docs/developer-guide/plugins/application-declarations/) を参照）。

ツールがお金やクレジットを消費するサーバーは、呼び出し1回ごとの費用と、チャットごとの予算を宣言できます。
すると Hermes は、承認の確認画面にその費用とチャットの累計を表示します。また、そのチャットが
`spend_limit` を超えることになる呼び出しは、利用者がそのサーバーを信頼済みにしていても、先に確認を求めます。

```json
{
  "extensions": {
    "com.nousresearch.hermes": {
      "servers": {
        "renders": {
          "trust": "untrusted",
          "costs": {
            "create_image": 20,
            "animate": { "credits": [5, 20], "note": "per animation" }
          },
          "spend_limit": 100,
          "cost_unit": "credits"
        }
      }
    }
  }
}
```

`costs` のキーは、サーバーが一覧に出しているとおりの MCP ツール名です。費用には、
0 以上の数値、`[min, max]` の範囲、または `credits`（数値か範囲）と短い `note` を持つオブジェクトを書けます。
`spend_limit` は省略でき（`0` または未指定なら上限なし）、`cost_unit` の既定値は `credits` です。
表の形が正しくないと、パッケージは問題のキーを示すエラーを出して読み込みに失敗します。これらはネイティブの
`tool_costs`、`spend_limit`、`cost_unit` キーに対応します（
[ツールの費用と支出上限](/hermes/docs/user-guide/features/mcp/#tool-costs-and-spend-limits) を参照）。
費用はサーバーについての事実なので、利用者が同じ名前で書いた
`config.yaml` のエントリがあっても、そのエントリがそのキーを自分で設定しない限り残ります。利用者の `spend_limit` は優先され、`0` にすれば上限を外せます。

長時間動くサーバーは、Hermes 専用のツール呼び出しの `timeout`（秒）を `plugin.json` で宣言することもできます。ほかのサーバーの既定値は変わりません。

```json
{
  "extensions": {
    "com.nousresearch.hermes": {
      "servers": { "analysis": { "timeout": 1000 } }
    }
  }
}
```

値は正の有限の数で、プラットフォームのスレッド待機の上限以内でなければなりません。この値はサーバーごとのネイティブな `timeout` に対応し、省略すると従来どおり `timeouts.mcp.tool_call` が使われます。同じ名前のネイティブな `mcp_servers` エントリがある場合は、タイムアウトも含めてパッケージ側のエントリ全体を置き換えます。この設定で延びるのは待ち時間の上限だけで、キャンセルや権限の方針は変わりません。サーバー内部で分析の締め切りがあるなら別に設定し、その結果がクライアントへ届くまでの時間も残しておいてください。この拡張は、ほかのハーネスでは無視されます。

その Hermes が知らないサーバーエントリのキー（新しいリリースで追加されたもの）は警告を出して無視され、`hermes plugins validate` がそのキーを一覧に出しますが、パッケージ自体はインストールされます。この決まりより前のリリースでは、代わりにパッケージが拒否されます。また、キーを無視したリリースは意図したより安全でない動きをすることがあるため、新しいキーを宣言するときは、カタログの `requires_hermes` で対応する最低バージョンもあわせて指定してください。`plugin.json` には `requires_hermes` の項目がないため、持ち運べるパッケージにとって最低バージョンを決められるのは、このカタログ側の指定だけです。カタログ名でインストールしようとすると古い Hermes では拒否され、`hermes plugins update` は Hermes が更新されるまで、インストール済みの固定バージョンをそのまま保ちます。

サーバーごとに明示した MCP 呼び出しの時間枠は、Hermes の外側のツール実行器にも伝わります。時間枠が、同時に実行するバッチの共通の締め切りを超える呼び出しは、直接呼ばれてもツール検索経由で呼ばれても、順番待ちの区切りとして1つずつ実行されます。その呼び出しは自分専用の時間枠を持ち、同じモデル応答に含まれるほかのツールの時間は延ばしません。もっと短い既存の MCP 呼び出しは、通常どおり並列に受け付けられます。中断と承認の扱いは変わりません。

[rendered specification](https://agent-plugins.org/specification) は現在 v1.0.0 を Working Draft としていますが、[versioned specification repository](https://github.com/agentplugins/agent-plugins-spec/blob/main/spec/1.0.0.md) では Published として記録されています。Hermes は、どちらの可変なステータスラベルでもなく、正規の v1.0.0 スキーマ識別子と規範テキストに動作を紐づけています。これは Agent Plugins への完全準拠を主張するものではなく、明示的にサポートされるサブセットです。

## ネイティブプラグインの互換性契約 {#native-plugin-compatibility-contract}

ネイティブな `plugin.yaml` と `register(ctx)` によるプラグインは、単一のグローバルなプラグイン API 番号ではなく、振る舞いによって保護されています。Hermes は `PLUGIN_API_VERSION` を公開せず、マニフェスト全体で `api:` の一致を要求することもなく、無関係な値に API バージョンを付与することもありません。文書化された振る舞いを使うプラグインは、通常の Hermes アップグレードの後も動作し続けるはずです。

互換性の規則は次のとおりです。

- **加算的に進化する。** 文書化された `PluginContext` のメソッドは削除・リネームされません。新しいパラメータは省略可能で、デフォルト値を持ち、キーワード専用であるべきです。既存の戻り値フィールドは削除・暗黙の型変更をされません。
- **フックのペイロードはキーワードペイロードである。** 新しいフックデータは、既存フィールドの意味や位置を変えることなく、キーワードフィールドとして追加されます。Hermes はコールバックのシグネチャを検査します: 従来のコールバックは自身が宣言したフィールドだけを受け取り、`**kwargs` を持つコールバックは現在のペイロード全体を受け取ります。新しいプラグインは `**kwargs` を受け入れるべきです。そうすれば、シグネチャを変えずに追加データを取り込めます。
- **マニフェストは追加に対して開いている。** `plugin.yaml` の未知のフィールドは無視されます。したがって古い Hermes のリリースでも、プラグインのコード自体がサポート済みのランタイム動作を使っていれば、新しいリリースで導入されたメタデータを含むマニフェストのプラグインを読み込めます。
- **プロバイダーインターフェースはデフォルト値によって成長する。** 新しいプロバイダーのメソッドにはデフォルト実装があります。新しいコールバックコンテキストは省略可能で、シグネチャ検査によってプロバイダーがそれを受け取れると分かった場合にのみ転送されます。抽象メソッドや無条件で転送される引数を追加するには、フラグデー的な一括切り替えではなく移行期間が必要です。
- **境界を越える契約にはバージョンを付ける。** ワイヤーペイロードや永続化形式を定義する機能（observer のペイロードや secret-source の状態など）は、独自のスキーマバージョンを持てます。そのローカルなスキーマ内ではフィールドを加算的に保ってください。永続化されたプラグインの状態や設定は読み取り可能なままにするか、明示的な移行を提供してください。古い形式で書かれた再開セッションは、依然としてリプレイできなければなりません。無関係なコールバックやコンテキストの値にバージョンリテラルを追加しないでください。

この契約が対象にするのは、文書化された部分だけです。実行時にコアの関数、メソッド、モジュールの属性、内部のテーブルを置き換えたり包んだりすること（`AIAgent.<method>` への代入、Hermes のモジュールへの `setattr`、`sys.modules` やコアの dict への書き込み）は、サポートされた拡張の方法ではありません。内部の構成が変わるたびに壊れますし、同じ箇所に手を入れるほかのプラグインとも衝突します。プラグインのカタログは、受け入れの時点でこれを拒否します（`hermes plugins validate` の `no core override` の検査）。必要な公開フックが無い場合は、それを説明した issue を立ててください。

### 廃止方針 {#deprecation-policy}

文書化されたネイティブプラグインの振る舞いを廃止できるのは、次のすべてを満たす場合だけです。

1. プラグインガイドとリリースノートに、置き換え先と移行手順が示されていること。
2. プロセスごとに最大 1 回だけ警告が発せられ、置き換え先と最短の削除リリースが名指しされること。
3. 古い振る舞いが、少なくとも後続の 2 回のマイナーリリースの間サポートされること。
4. その期間中、旧経路と新経路の両方に対して振る舞いベースの互換性カバレッジがあること。

期間終了後の削除には、永続化データや再開可能なセッションに必要な移行がすべて含まれていなければなりません。実務上は、削除よりも加算的なエイリアスやアダプタが好まれます。

Hermes は、隔離された `HERMES_HOME` から検出される固定済みの外部プラグインフィクスチャで、この契約を強制します。これらのテストは `PluginManager` を通じてプラグインを読み込み・呼び出し、内部のシンボル一覧やソースコードの形ではなく、実際の登録とコールバックの結果を検証します。

### 2026年9月のモジュール分割: 旧インポートパスは削除済み {#sep-2026-module-decomposition-old-import-paths-removed}

Hermes の内部は、2026年9月（PR #102117）に `<stem>_<topic>` という兄弟モジュールへ分割されました。**内部の import パスは、もともと上記のプラグインの契約に含まれていません**。
旧パスは 2026-09-14 まで一時的な互換レイヤーで解決されていましたが、そのレイヤーは削除されました。そのため、旧パスを import し続けているプラグインは `ImportError` で読み込みに失敗します（理由は `hermes plugins list` に表示されます）。

こうしたプラグインを直すには、その名前をいま定義しているモジュールから import してください。内部に頼らず、`ctx` と文書化された ABC を使うほうがさらに確実です。旧パスから新パスへの完全な対応表は、互換レイヤーを含んでいた最後のコミットにある
[`COMPAT_MANIFEST.md`](https://github.com/NousResearch/hermes-agent/blob/5912ed81ed9/COMPAT_MANIFEST.md)
です。

### `hermes_state` は非推奨: ストレージインターフェースを使う {#hermes_state-deprecated-use-the-storage-interface}

セッションの保存は、ストレージインターフェースの裏側に置かれています。`persistence/` にある型付きの契約と、ただ1つの入口である `persistence_assembly` です。`SessionDB` クラスと `hermes_state_*` モジュールは削除されました。外部のプラグイン向けには、`hermes_state` と `hermes_state_registry` が、上の[廃止方針](#deprecation-policy)に従う一時的な互換モジュールとして残っています。これらは下の表にある名前をストレージインターフェースへ転送するだけで、独自の SQL やデータベース接続は持ちません。

- どちらかのモジュールの名前を初めて使うと、プロセスごとに1回だけ警告が出ます。警告には置き換え先と、削除されるリリースが示されます。
- これらのモジュールは v1.0、v1.1、v1.2 の間サポートされ、削除されるのは早くても v1.3.0 です。
- 表にない名前は引き継がれません。旧クラスの mixin と SQLite バックエンド独自のヘルパーには公開の置き換え先がなく、それらを import していると `hermes plugins validate` が報告します。

| `hermes_state` の名前 | 置き換え先 |
|---|---|
| `SessionDB()`, `SessionDB(db_path=path)` | `persistence_assembly.open_persistence(profile_scope())`、`open_persistence(profile_scope(home=path.parent))`。ハンドルは `close()` か `with` ブロックで解放します。`session_db` として `SessionDB` を渡されたエージェントは、構築された時点でそれが持っているハンドルを借ります。そのため、その `SessionDB` はエージェントが使われている間ずっと開いたままにしてください。その `close()` はハンドルを解放し、`close()` の後に開き直してもエージェントに新しいハンドルは渡りません |
| `SessionDB(read_only=True)` | `with open_persistence_reader(profile_scope().profile_dir) as store:`（ストアの作成、移行、修復は一切行いません） |
| `AsyncSessionDB(db)` | `store.aio`: 同じリポジトリを await できる形にしたもので、各呼び出しはイベントループの外で実行されます |
| `DEFAULT_DB_PATH` | `persistence_assembly.store_location(profile_scope())` |
| `create_session`, `end_session`, `reopen_session` | `store.sessions.create(NewSession(...))`、`store.sessions.end`、`store.sessions.reopen` |
| `append_message` | `store.messages.append(session_id, NewMessage(...))` |
| `hermes_state_registry.acquire(db_path=None)`, `release(db)`, `release_or_close(db)` | `open_persistence(profile_scope())` とハンドルの `close()`。代わりのモジュールの `acquire` は呼び出し元ごとに専用の `SessionDB` を開き、どちらの release もそれを閉じます |
| `get_messages` | `store.messages.read_transcript(session_id)`。`as_wire_row()` で以前の dict が得られます |
| `list_gateway_sessions(platform=None, active_only=True)` | `store.sessions.list_gateway_sessions(platform=..., active_only=...)`。`{**e.session.as_session_row(), "last_active": e.last_active}` でそれぞれ以前の dict が得られます |
| `get_messages_as_conversation` | `store.messages.read_conversation(session_id)`。`as_openai_message()` でそれぞれ以前の dict が得られます |
| `get_session` | `store.sessions.get(session_id)`。`as_session_row()` で以前の dict が得られます |
| `list_sessions_rich`, `session_count` | `store.sessions.list_sessions(SessionQuery(...), SessionWindow(...))`、`store.sessions.count_sessions()` |
| `set_session_title`, `resolve_session_by_title`, `get_next_title_in_lineage` | `store.sessions.set_title`、`store.sessions.resolve_by_title`、`store.sessions.next_title_in_lineage` |
| `resolve_session_id` | `store.sessions.resolve_id`: 完全に一致する id を、なければ接頭辞が一致するただ1つの id を返します |
| `search_messages` | `store.search.search_messages`。`SearchHit` のレコードを返します |
| `export_session`, `export_all`, `prune_sessions` | `store.maintenance.export_session`、`store.maintenance.export_all`、`store.maintenance.prune_sessions` |
| `delete_session`, `clear_messages` | `store.sessions.delete`、`store.messages.replace_transcript(session_id, [], ReplaceMode.DESTRUCTIVE)` |
| `get_meta`, `set_meta`, `list_meta_prefix` | `store.state_meta.get`、`store.state_meta.set`、`store.state_meta.list_prefix` |
| `StateDbCorruptError`, `StateDbReplacedError` | `persistence.StoreQuarantined`、`persistence.StoreReplaced` |
| `SessionCompressionInProgressError`, `DeletedWalGenerationError` | `persistence.CompressionInProgress`、`persistence.DeletedWalGeneration` |
| `SessionResumeTooLargeError`, `SessionExportTooLargeError` | `persistence.conversation.messages.ResumeTooLarge`、`persistence.ExportTooLarge` |
| `classify_persistence_error`, `is_sqlite_lock_error`, `is_malformed_db_error` | `storage_errors` にある同じ名前 |
| `apply_wal_with_fallback`, `apply_database_pragmas` | `sqlite_support` にある同じ名前（プラグイン自身の SQLite ファイル用） |
| `storage_state`, `storage_corrupt_reason` | `persistence_assembly.storage_health(profile_scope()).storage_state()` |
| `get_hermes_home`, `mkdir_under_hermes_home` | `hermes_constants` にある同じ名前 |
| `format_session_db_unavailable`, `get_last_init_error` | `storage_user_copy` にある同じ名前 |
| `resolved_max_resume_messages`, `resolved_max_export_messages` | `storage_limits` にある同じ名前 |
| `preflight_db_writability`, `read_only_db_uri` | `sqlite_support` にある同じ名前（プラグイン自身の SQLite ファイル用） |
| `holder_pid_checkable`, `make_user_dir` | `process_identity.holder_pid_checkable`、`hermes_dir_acl.make_user_dir` |
| `WriterMutexTimeout`, `maintain_after_commit`, `write_site`, `writer_mutex_until`, `note_read_pool_exhausted` | なし: SQLite バックエンド自身の書き込み用と読み取りプール用のヘルパーで、代わりのモジュールが残っている間はそのまま引き継がれます。ストアの操作は、書き込みも読み取りも自分で行います |
| `divert_session_transcript_jsonl(session_id, messages)` | `session_rescue.divert_session_transcript_jsonl(session_id, messages, sessions_dir=get_hermes_home() / "sessions")` |
| `session_db`、つまりコンテキストエンジンの `bind_session_state` と `on_session_start` が受け取る `SessionDB` | `persistence`。エージェントのストアハンドルで、そのキーワードを受け付けるフックにはそれと並べて渡されます（[コンテキストエンジンプラグイン](/hermes/docs/developer-guide/context-engine-plugin/#session-storage)） |

旧クラスの `get_compression_lineage(session_id)` は、代わりのモジュールには引き継がれていません。代わりにハンドルから読んでください。`store.lineage.lineage(session_id)` は、読み取りがたどる圧縮の連鎖の id をタプルで返します。並びは根が先頭ですが、`[0]` は返された連鎖の最初の id であって、元のセッションとは限りません。次のセッションでは `(session_id,)` になります。圧縮の連鎖を持たないセッション、フォークの子や `tool` を出どころとするセッション（読み取りは `tool` のセッションをフォークとして扱うため、圧縮のあとも続いた `tool` の実行は自分の id だけを返します）、検索がたどる最も古い継続の連鎖の外にあるセッション（後から作られた兄弟の継続など）です。未知の id では `()` になります。読み取り専用のハンドルでも使えます。

`NewSession` と `SessionQuery`/`SessionWindow` は `persistence.conversation.sessions` から、`NewMessage` と `ReplaceMode` は `persistence.conversation.messages` から取り込みます。セッションを一覧していたダッシュボードのルートは、次のように移行します。

```python
# Before
from hermes_state import SessionDB

db = SessionDB(read_only=True)
try:
    rows = db.list_sessions_rich(limit=50)
finally:
    db.close()

# After
from persistence.conversation.sessions import SessionQuery, SessionWindow
from persistence_assembly import open_persistence_reader, profile_scope

with open_persistence_reader(profile_scope().profile_dir) as store:
    rows = [entry.as_list_row() for entry in store.sessions.list_sessions(SessionQuery(), SessionWindow(limit=50))]
```

リポジトリの実際の使い方は、[セッションストレージ](/hermes/docs/developer-guide/session-storage/#common-operations)に載っています。

#### ピン留めされたカタログのプラグインのために残しているターン用ヘルパー {#turn-helpers-kept-for-pinned-catalog-plugins}

同じリファクタリングで、いくつかのターン用ヘルパーが `session_rules.turns` に移され、`hermes_state_wal` は `sqlite_support` に統合されました。カタログでピン留めされている OpenViking（2.1.2）、Honcho（1.2.0）、holographic（0.29.x）のメモリプラグインは、読み込み時にそれらを元の場所から import します。カタログで再ピン留めしても、インストール済みのプラグインのソースは変わりません。そのため、次の名前に限っては、上の規則の例外として引き続き import できます。

| 以前の import | 現在の定義場所 |
|---|---|
| `agent.message_content.flatten_message_text`, `_text_from_part` | `session_rules.turns` |
| `agent.skill_commands.extract_user_instruction_from_skill_message` | `session_rules.turns` |
| `hermes_state_common.TITLE_SOURCE_DERIVED`, `TITLE_SOURCE_LLM` | `sessions.title_source` に保存される値 |
| `hermes_state_wal`（モジュール全体。例: `apply_wal_with_fallback`） | `sqlite_support` |

これらは `hermes_state` と同じ期間に従います。v1.2 までサポートされ、削除されるのは早くても v1.3.0 です。プラグインは、いまのうちに `session_rules.turns` と `sqlite_support` から import するようにしてください。

#### ピン留めされたカタログのプラグインのために残している移動済みモジュール {#moved-modules-kept-for-pinned-catalog-plugins}

いくつかの内部モジュールは、その処理を受け持つパッケージへ移されました。ピン留めされたカタログのプラグインはそれらを以前のモジュール名で import するため、下の以前の名前はどれも引き続き import でき、新しい名前と同じモジュールオブジェクトを返します。

| 以前のモジュール | 現在のモジュール |
|---|---|
| `agent.compaction_display` | `agent.compaction.ui.display` |
| `agent.context_compressor` | `agent.compaction.context_compressor` |
| `agent.context_pin` | `agent.compaction.context_accounting` |
| `agent.conversation_compression` | `agent.compaction.conversation_compression` |
| `agent.conversation_compression_manual` | `agent.compaction.modes.manual` |
| `agent.image_token_cost` | `agent.compaction.context_accounting` |
| `tools.ansi_strip` | `utils.text` |
| `tools.approval_detection` | `approval.detection.patterns` |
| `tools.approval_floors` | `approval.floors` |
| `tools.approval_prompt` | `approval.prompt` |
| `tools.approval_smart` | `approval.smart` |
| `tools.async_delegation` | `agent.subagents.background` |
| `tools.bot_desktop` とそのサブモジュール | `bots.desktop` |
| `tools.bot_live_delivery` | `bots.live_delivery` |
| `tools.browser_session_cdp` | `browser.session_cdp` |
| `tools.browser_session_lifecycle` | `browser.session_lifecycle` |
| `tools.delegate_tool` | `agent.subagents.spawn` |
| `tools.delegate_tool_config` | `agent.subagents.config` |
| `tools.delegate_tool_registry` | `agent.subagents.registry` |
| `tools.delegation_live_log` | `agent.subagents.live_log` |
| `tools.credential_files` | `terminal_backends.credential_files` |
| `tools.env_passthrough` | `terminal_backends.env_passthrough` |
| `tools.environments.base_output` | `terminal_backends.environment_output` |
| `tools.environments.file_sync` | `terminal_backends.file_sync` |
| `tools.environments.local` | `terminal_backends.local` |
| `tools.environments.local_env_policy` | `terminal_backends.local_env_policy` |
| `tools.environments.path_utils` | `terminal_backends.path_utils` |
| `tools.environments.remote_common` | `terminal_backends.remote_common` |
| `tools.file_tools_paths` | `terminal_backends.workspace_paths` |
| `tools.hook_output_spill` | `agent.hook_output_spill` |
| `tools.interrupt` | `tools.context` |
| `tools.mcp_oauth_manager` | `tools.mcp.auth.coordinator` |
| `tools.mcp_tool` | `tools.mcp.connection` |
| `tools.mcp_tool_common` | `tools.mcp.models` |
| `tools.mcp_tool_config` | `tools.mcp.transport` |
| `tools.mcp_tool_handlers` | `tools.mcp.handlers` |
| `tools.mcp_tool_schema` | `tools.mcp.schema` |
| `tools.mcp_tool_scope` | `tools.mcp.models` |
| `tools.path_security` | `utils.path_safety` |
| `tools.process_registry` | `terminal_backends.process_registry` |
| `tools.process_registry_awaiting` | `agent.completion_notices.awaiting` |
| `tools.send_message_targets` | `gateway.outbound.targets` |
| `tools.send_message_tool` | `gateway.outbound.send` |
| `tools.terminal_scope` | `terminal_backends.terminal_scope` |
| `tools.terminal_tool_lifecycle` | `terminal_backends.lifecycle` |
| `tools.thread_context` | `tools.context` |
| `tools.threat_patterns` | `approval.threat_patterns` |
| `tools.tool_search` | `tools.deferral` |
| `tools.tool_search_validation` | `tools.deferral` |
| `tools.transcription_cloud` | `speech.transcription.cloud` |
| `tools.transcription_tools` | `speech.transcription.transcriber` |
| `tools.tts_text_normalize` | `speech.synthesis.text_normalize` |
| `tools.tts_tool_providers` | `speech.synthesis.providers` |
| `tools.voice_live` | `speech.voice.live` |
| `tools.voice_mode` | `speech.voice.mode` |
| `tools.voice_mode_transcript` | `speech.voice_mode_transcript` |
| `toolsets` | `tools.toolsets` |

いくつかの名前は、残っているモジュールから別の場所へ移されました。ピン留めされたカタログのプラグインはそれらを以前のモジュールから import するため、そのモジュールからは引き続きそれらの名前を取り出せます。

| 名前 | 以前のモジュール | 現在のモジュール |
|---|---|---|
| `_platform_default_toolset` | `hermes_cli.tools_config` | `tools.toolsets` |
| `get_tool_definitions` | `model_tools` | `tools.schemas` |
| `handle_function_call` | `model_tools` | `tools.calls` |

これらのモジュールは、どちらの名前でも内部向けのものです。どちらも公開プラグイン API には載っておらず、中にある名前はどのリリースでも変わる可能性があります。以前のモジュール名と名前の書き方も同じ期間に従います。v1.2 までサポートされ、削除されるのは早くても v1.3.0 です。移動したほかの名前は引き継がれません。

#### ピン留めされたカタログのプラグインを壊すコアの PR {#core-prs-that-break-a-pinned-catalog-plugin}

コアへのプルリクエストが、ピン留めされたカタログのプラグインのどれかが import しているモジュールや名前を削除したり改名したりすると、Repository guards の **Name the pinned catalog plugins this change breaks** ステップから警告が出ます。マージが止められることはありません。この警告は、壊れる変更が出荷される前に、プラグインがどの公開インターフェースを必要としているかを作者に知らせるためのものです。この検査は非公開の import も対象にします。検査が読むのは `scripts/ci/catalog_core_imports/` です。ここには、各カタログエントリがピン留めされた sha の時点で行っている Hermes の import がすべて記録されていて、新しいエントリや再ピン留めに合わせて毎日更新されます。検査はそれらの import を PR のベースとマージコミットに対して解決するので、ネットワークは不要で、プラグインのコードも実行せず、数秒で終わります。

警告は、プラグインごとのチェックの注記、ジョブのサマリー、PR への CI レビューコメントに表示されます。そこにはまず、変更によってなくなるコアの名前ごとに、それが非公開かどうか（`hermes_cli/data/plugin_api.json` に載っていないか）と、それを import しているプラグインの数が並びます。続いて、影響を受ける各プラグインのカタログの記録が示されます。記録の内容は、タイトル、バージョン、tier、カテゴリ、メンテナー、ピン留めされた sha 時点のリポジトリ（とサブディレクトリ）、`plugin-catalog/<name>.yaml` とマーケットプレイスのページへのリンク、そして各 import 行へのリンクです。たとえば次のようになります。

```
- `hermes_state_wal.apply_wal_with_fallback` (private): 1 plugin: holographic
...
- **holographic** 0.29.2 · catalog `holographic` · community · memory · maintainer `...`
  - repo: https://github.com/... @ `<pin>`
  - store.py:227 imports `hermes_state_wal.apply_wal_with_fallback`: fails to load
```

`try` の中にある import で、フォールバック先がまだ解決できるものは、壊れたとはみなされません。プラグインを動かし続けるには、次のどちらかを行います。

1. **その名前に公開インターフェースを用意する**（`ctx` のメソッド、フック、または `hermes_cli/data/plugin_api.json` のエントリで、[公開プラグイン API](/hermes/docs/developer-guide/plugins/public-api/) に載っているもの）。そのうえで、各プラグインのメンテナーにそちらへ移るよう依頼します。
2. **または、古い名前を import できるまま残す**: 移動したモジュールには `hermes_agent/compat/moves.py` にキーを追加し、移動した名前は元の場所に残します。

手元で実行するには `python3 scripts/ci/catalog_core_imports.py check --base "$(git merge-base origin/main HEAD)"` を使います（マージベースを使うのは、ブランチを切ったあとに `main` へ加わった変更のせいで、そのブランチが責められないようにするためです）。1つのエントリを索引し直すには `python3 scripts/ci/catalog_core_imports.py build <name>` を使います。この検査が確かめるのは、import された名前がまだ存在するかどうかだけです。名前は残っていても振る舞いやシグネチャが変わった場合は検査を通ります。`import module` のあとに属性として読まれる名前（`hermes_constants.get_hermes_home()`）も、import されるのはモジュールだけなので、同じく通ります。

## 作るもの {#what-youre-building}

2つのツールを持つ **calculator** プラグインです。
- `calculate` — 数式を評価する（`2**16`、`sqrt(144)`、`pi * 5**2`）
- `unit_convert` — 単位を変換する（`100 F → 37.78 C`、`5 km → 3.11 mi`）

さらに、すべてのツール呼び出しを記録するフックと、バンドルされたスキルファイルも作ります。

## ステップ1: プラグインディレクトリを作る {#step-1-create-the-plugin-directory}

ディレクトリを作成し、ステップ2に進みます。

```bash
mkdir -p ~/.hermes/plugins/calculator
cd ~/.hermes/plugins/calculator
```

### Plugin Doctor で検証する {#validate-with-plugin-doctor}

`hermes plugins doctor [path-or-id]` は、Hermes 自身が使っているのと同じディレクトリ検出、マニフェストパーサー、名前空間付き import、`register(ctx)`、フックレジストリ、ツールレジストリを実行します。不正なフック名、`**kwargs` を受け取らないコールバック、登録の失敗、宣言済みとの登録済みツール/フックのずれを報告します。`desktop/plugin.js` を持つパッケージでは、Desktop アプリがその古い複製を動かしているときにも警告します（[統合パッケージを開発する](/hermes/docs/developer-guide/desktop-plugin-sdk/#developing-a-unified-package)を参照）。エラー時に終了コードを非ゼロにするには `--ci` を渡します。

```bash
hermes plugins doctor . --ci
```

Doctor は一時的な `HERMES_HOME` を使い、チェック後にプラグインの登録状態を復元し、登録実行中の Python ソケット接続を直接ブロックして偶発的なネットワークアクセスを検出します。これはサンドボックスではありません — プラグインのコードは現在のユーザーの権限でプロセス内で実行され、サブプロセスを起動することもできるため、import してよいと信頼できるコードにだけ Doctor を実行してください。`plugins.isolation: host` のとき、Doctor はサードパーティのプラグインのコードを一切実行せず（同梱のプラグインは引き続きチェックします）、チェックには `in_process` が必要だと報告します。現在のプロファイルの設定を変えるのではなく、`in_process` を使う開発用の別プロファイルから実行してください。

## ステップ2: マニフェストを書く {#step-2-write-the-manifest}

`plugin.yaml` を作成します。

```yaml
name: calculator
version: 1.0.0
description: Math calculator — evaluate expressions and convert units
provides_tools:
  - calculate
  - unit_convert
provides_hooks:
  - post_tool_call
```

これは Hermes に次のことを伝えます。「私は calculator という名前のプラグインで、ツールとフックを提供します」。`provides_tools` と `provides_hooks` は、プラグインが登録するものの一覧です。

`register()` が登録するツールは、すべて `provides_tools` に並べてください。このフィールドは、利用者が入れたプラグインのツールを読み込むかどうかを**決めません**。プラグインを有効にすれば、宣言の有無にかかわらず `register()` が登録したものはすべて使えます。このフィールドが実際に効くのは次の場面です。

- **`hermes plugins validate`**: 登録されたツールが一覧と一致しないと「declared tools」の検査が失敗し、カタログへの受け入れが止まります。「built-in tool collisions」の検査は、コアがすでに提供している名前を宣言または登録すると失敗します。例外は1つだけです。コアがまだ同梱しているプラットフォームと同じ名前の `kind: platform` プラグインは、そのコア上で登録しない限り、そのプラットフォーム自身のツール（その `hermes-<platform>` ツールセットにある追加分で、共有のコアツールは含みません）を宣言できます。これにより、1つのマニフェストで、そのプラットフォームを同梱するコア（プラグインは身を引きます）にも、同梱しなくなったコアにも対応できます。
- **カタログの表示**: カタログやダッシュボード / Desktop の Plugins ページに出る「N tools」の表示と、ツール名での検索に使われます。
- **ダッシュボードの認証の案内**: 「needs auth」の表示と `hermes auth <name>` コマンドの案内には、宣言したツールの利用可否チェックだけが使われます。
- **同梱の `kind: platform` プラグインのみ**: アダプターの読み込みを後回しにしたまま、CLI/TUI のセッションで `tools.py` を読み込むかどうかを、このフィールドが切り替えます。[外向きのクライアントツール](/hermes/docs/developer-guide/adding-platform-adapters/#outbound-client-tools-provides_tools)を参照してください。

追加できる任意のフィールドの例です。
```yaml
author: Your Name
requires_env:          # gate loading on env vars; prompted during install
  - SOME_API_KEY       # simple format — plugin disabled if missing
  - name: OTHER_KEY    # rich format — shows description/url during install
    description: "Key for the Other service"
    url: "https://other.com/keys"
    secret: true
capabilities:          # privileged host surfaces you request (consent flow)
  - tools.override     # replace built-in tools (needs user consent)
  - llm.model_override # choose the model for host-owned LLM calls
```

### capabilities を宣言する {#declaring-capabilities}

プラグインが権限を要する host のサーフェス — 組み込みツールの上書き、`ctx.llm` 呼び出しに使うモデルの選択など — を必要とする場合は、`capabilities:` に宣言します。インストール/有効化のタイミングでユーザーにその一覧が示され、一度だけ同意します。Desktop では、インストールの確認画面に、既知の capability がレジストリにあるリスクの説明とともに並びます。インストールを選ぶと、一覧にあるすべての capability が許可されます。キャンセルを選ぶと、何もインストールされません。バックエンドは、公開の前にその確認内容を正確なソースのコミットと宣言のハッシュに結び付け、有効化の前に CLI と同じ書き込み処理で同意を記録します。未知の capability ID は、CLI と同じく警告を出して無視します。

CLI は、既定が No の対話プロンプトをこれまでどおり使い、非対話のセッションでは新しい許可を一切与えません。カタログの検証、有効化、依存関係への同意は、capability の許可にはなりません。後のバージョンで capability が追加された場合は、既存の更新フローがその追加分についてだけ再度確認します。宣言されていない、または同意されていない capability は単純にオフになります（フェイルクローズ）。そのため、**使う前に確認し、なければ穏やかに縮退動作してください**。

```python
def register(ctx):
    if ctx.has_capability("tools.override"):
        ctx.register_tool(..., override=True)
    else:
        ctx.register_tool(...)   # register under a non-conflicting name
```

既知の capability id は `tools.override`、`llm.provider_override`、`llm.model_override`、`llm.agent_id_override`、`llm.profile_override`、`llm.task_override`、`llm.side_question`（ターンのあとでセッション自身のエージェントに質問します。[プラグインからの LLM 呼び出し](/hermes/docs/developer-guide/plugin-llm-access/#asking-the-sessions-own-agent-ctxside_question)を参照）、`llm.session_fork`（セッション自身のエージェントのコピーを、範囲を限ってバックグラウンドで動かします。[プラグインからの LLM 呼び出し](/hermes/docs/developer-guide/plugin-llm-access/#forking-the-sessions-own-agent-ctxfork_session)を参照）、`gateway.platform_actions` です（正本のレジストリは `hermes_cli/plugin_capabilities.py`）。未知の id は無視されます。旧来の capability ごとの設定キー（`plugins.entries.<id>.allow_tool_override` など）も依然として動作しますが非推奨です — ユーザーが単一の、監査可能な同意画面を得られるように、代わりに capability を宣言してください。capability は同意と監査であり、**サンドボックスではありません**。それらは host の API サーフェスをゲートするだけです。

**pip で配布されるプラグイン**には、インストール後の `plugin.yaml` ディレクトリがありません。そのため、代わりに配布メタデータで capability を宣言します。companion となる `hermes_agent.plugin_capabilities` エントリーポイントグループを使います。各宣言は `<plugin-id>.<capability-id>` という名前で、`hermes_agent.plugins` エントリーポイントと同じオブジェクトを指します。

```toml
[project.entry-points."hermes_agent.plugins"]
calculator = "my_pkg:register"

[project.entry-points."hermes_agent.plugin_capabilities"]
"calculator.tools.override" = "my_pkg:register"
```

Hermes はこれらをインストール済みメタデータから読み取り、あなたのコードを import しません。そのため、`hermes plugins capabilities` と同意フローは、pip インストールでも正確な状態を保ちます。

### ユーザーの Codex サインインを使う（コアが行うリクエスト） {#use-the-users-codex-sign-in-core-made-requests}

ユーザーの ChatGPT / Codex サブスクリプションが必要なプラグイン（OpenAI
Realtime のクライアントシークレットの発行、Codex のバックエンドのエンドポイントの呼び出しなど）は、
`~/.codex/auth.json` や Hermes の `auth.json` を読んだり、更新したり、書き換えたり**してはいけません**。Codex のリフレッシュ
トークンは1回しか使えません。プラグインが自分で更新すると、Hermes のロック付きの更新と競合し、
負けた側のローテーションの連鎖が取り消されて、ユーザーはサインアウトされてしまいます。
代わりに、リクエストを Hermes に任せてください。Hermes は自分の更新の経路で認証情報を解決し、
`Authorization` を自分で付けて、レスポンスだけを返します。Hermes が認証用のオブジェクトをプラグインのコードに渡すことはありません。
また、レスポンスのヘッダーや本文、リクエストのエラーメッセージに、付けたトークンがそのまま含まれている場合は、
その部分を `[REDACTED]` に置き換えます。Nous の更新やゲスト用トークンの発行に失敗したときは、
サーバーのメッセージではなく、エラーの種類か既知のコードと、Hermes 自身の案内を報告します。
トークンをエンコードしたものや、トークンから派生したもの（base64 にしたものなど）は検出されません。

`plugin.yaml` でサインインを宣言します。

```yaml
name: live-voice
requires_auth:
  - openai-codex
```

そのうえで公開のヘルパーを呼びます。普通の関数なので、`register(ctx)` のコードだけでなく、ダッシュボードのプラグイン
（`dashboard/plugin_api.py`）や同梱したモジュールからも import できます。

```python
from hermes_cli.plugin_provider_requests import ProviderNotSignedIn, credentialed_provider_request

def mint_client_secret(session: dict) -> dict:
    try:
        resp = credentialed_provider_request(
            "openai-codex", "POST", "https://api.openai.com/v1/realtime/client_secrets",
            json={"session": session}, timeout=15)
    except ProviderNotSignedIn as exc:
        return {"ok": False, "error": str(exc)}  # tells the user how to sign in
    if resp.status != 200:
        return {"ok": False, "error": f"client secret failed ({resp.status}): {resp.text[:300]}"}
    return {"ok": True, **resp.json()}
```

これは、`~/.codex/auth.json` を読み、トークンの期限が近いと
`auth.openai.com/oauth/token` に POST して、結果を書き戻していた手作りのヘルパーを置き換えるものです。そのコードは削除してください。プラグイン側に更新の手順はもう残っていません。

`credentialed_provider_request(provider, method, url, *, json=None, headers=None, timeout=30.0)`
は `ProviderResponse`（`status`、`headers`、`body`、`.text`、`.json()`）を返します。
決まりは次のとおりです。

- **宣言したプラグインだけ。** 呼び出し元は、コールスタック上にファイルがあるプラグインです。
  Hermes はそれをプラグインのディレクトリの下から見つけ、その
  `plugin.yaml` を読みます。`requires_auth` にプロバイダーを載せていないプラグインや、
  インストール済みのどのプラグインにも属さないコードは `PermissionError` になります。ヘルパーは
  自分の関数の中から呼んでください。ヘルパーをそのまま `run_in_executor` に渡すと、
  スタック上にプラグインのフレームが残らないため、呼び出しは拒否されます。
- **プロバイダーのオリジンだけ。** `openai-codex` の場合、トークンが送られるのは
  `https://chatgpt.com` と `https://api.openai.com` だけです。`nous` の場合は、そのサインインが属する
  Portal だけです（後述）。それ以外の URL では、リクエストを送る前に
  `PermissionError` になります。localhost 以外への平文の `http://` の URL と、`user:password@` の形で
  ユーザー情報を含む URL も同じです。そのため、ステージング用の上書きは HTTPS なら使えますが、平文では使えません。
  localhost への平文のリクエストは `HTTP_PROXY`/`ALL_PROXY` を無視するので、トークンが平文でプロキシに
  送られることはありません。HTTPS のリクエストは、これまでどおりプロキシの設定を使います。
  Hermes が先に行うことのある Nous のトークンの更新や、無料枠のトークンの発行でも同じです。
  `localhost` やループバックの IP アドレスへの平文のリクエストは、Portal へ直接送られます。
  それ以外の Nous のリクエストでは、プロキシの設定がそのまま使われます。
  Codex の認証情報が独自のゲートウェイへ向かうエージェントも拒否されます。
  そのキーはゲートウェイのものだからです。
- **リダイレクトしない。** 3xx のレスポンスはそのまま返り、追いかけることはありません。そのため
  ヘッダーが第三のホストに届くことはありません。
- **エージェント単位。** 使われる認証情報は、アクティブなエージェントの Codex サインインです。
  チャットが使うものと同じです（`hermes auth add openai-codex`、またはデスクトップアプリの Codex
  サインイン）。サインインがない場合は `ProviderNotSignedIn` になり、そのメッセージに
  サインインのコマンドが示されます。
- 渡した `headers` も送られます。ただし、Hermes が付ける
  `Authorization`（またはアカウント）のヘッダーを置き換えるものは除きます。

**Nous Portal。** `requires_auth: [nous]` を指定すると、プラグインは動作中のエージェントの Nous サインイン
（`hermes portal` で作られるもの）を使って Nous Portal の API を呼び出せます。
トークンが送られるのは、それを発行した Portal のオリジンだけです。つまり
`https://portal.nousresearch.com` か、運用者による上書き（`HERMES_PORTAL_BASE_URL`）または
保存済みのサインインが示す Portal です。それ以外の URL では `PermissionError` になります。
エージェントが別の Portal にサインインしているときの本番環境の URL も同じです。
サインインしていない場合は `ProviderNotSignedIn` になり、その中で `hermes portal` が案内されます。
上書きの変更や削除によって、保存済みのサインインが別の Portal へ向かうことになる場合も、同じエラーになります。
元の上書きに戻すか、新しい Portal にサインインしてください。

`requires_auth` は `hermes plugins show <name>` とインストール時に表示されます。
カタログの再ピン留めでこれが追加される場合は、更新の前にユーザーに確認します。capabilities と同じく、
これは同意と見える化のためのものです。**サンドボックスではありません**。プロセス内のプラグインのコードは、
ユーザーが読めるファイルなら何でも読めてしまいます。そうするプラグインはレビューで却下されます。

**使用量のパネル:** 使用量のエンドポイントを自分で呼ばないでください。
`agent.account_usage.fetch_account_usage("openai-codex", read_only=True)` を使います。これは
`AccountUsageSnapshot`（プランと、`used_percent` と `reset_at` を持つセッション／週単位の枠）を返し、
認証情報を更新したりローテーションしたりすることはありません。
**サインアウト**はプラグインではなく Hermes の役割です。認証情報のファイルを削除するのではなく、
ユーザーには `hermes auth logout openai-codex` を案内してください。

### 自前の OAuth クライアントを使う（Google などの API） {#use-your-own-oauth-client-google-and-other-apis}

ユーザー自身の OAuth クライアント（たとえば Google Cloud の「デスクトップ アプリ」クライアント）でサードパーティの API を呼ぶプラグインは、同意フローを実行することも、リフレッシュトークンを保存したり更新したりすることもありません。クライアントを宣言すれば、許可（grant）は Hermes が管理します。

```yaml
name: gemini-voice
requires_env:
  - name: GEMINI_VOICE_CLIENT_ID
  - name: GEMINI_VOICE_CLIENT_SECRET
    secret: true
oauth:
  - id: google
    authorize_url: https://accounts.google.com/o/oauth2/v2/auth
    token_url: https://oauth2.googleapis.com/token
    scopes:
      - https://www.googleapis.com/auth/calendar.events.owned
      - https://www.googleapis.com/auth/documents
    client_id_env: GEMINI_VOICE_CLIENT_ID
    client_secret_env: GEMINI_VOICE_CLIENT_SECRET  # optional: a public PKCE client has none
    hosts: [www.googleapis.com, docs.googleapis.com]
    authorize_params: {access_type: offline, prompt: consent}  # Google issues a refresh token only with these
```

Google より厳しい認可サーバー向けに、省略可能なフィールドが2つあります。

- `redirect_port`（1024–65535）と `redirect_path`（既定は `/callback`）は、ループバックのリダイレクト先を
  `http://127.0.0.1:<port><path>` に固定します。アプリの設定に登録したとおりのリダイレクト URI しか
  受け付けない IdP（Linear、QuickBooks）向けです。`redirect_port` を省くと、サインインのたびに OS が空いているポートを選びます。
- `redirect_host: localhost` は、リダイレクト URI に `127.0.0.1` ではなく `http://localhost:<port><path>` を
  書き込みます。リダイレクト URI に IP アドレスを使えない IdP（QuickBooks）向けです。待ち受けは引き続き `127.0.0.1` だけです。
  QuickBooks が `localhost` へのリダイレクトを受け付けるのは開発用（サンドボックス）のキーだけです。
  本番用のキーには公開された HTTPS のリダイレクトが必要で、ループバックでのサインインではそれを用意できません。
- `scope_separator: ","` は、スコープをスペースではなくカンマでつなぎます。認可エンドポイントが
  `scope=read,write` の形を求める IdP（Linear）向けです。許可されたスコープは、
  IdP がどちらの区切りで返しても読み取れます。

ユーザーはターミナルから `hermes auth add gemini-voice:google`（プラグインのキー、コロン、エントリの `id`）を実行して、一度だけサインインします。これはモデルプロバイダー用のヘルパーが行うのと同じ PKCE ログインで、`127.0.0.1` へのループバックのリダイレクトを使い、Hermes がリモートのホストで動いているときは SSH トンネルのヒントを出します。IdP が許可したスコープが宣言より少なければ、何も保存されません。`hermes auth status|refresh|logout
gemini-voice:google` で、許可の表示・更新・削除ができます。許可は有効なエージェントの `auth.json` に保存されます。Hermes は使うときに残り時間が2分を切っていれば更新し、ゲートウェイや cron の下でサインインを始めることはありません。

プラグインは同じヘルパーを通して API を呼びます。プロバイダーにはエントリの `id` を指定します。

```python
from hermes_cli.auth_constants import AuthError
from hermes_cli.plugin_provider_requests import ProviderNotSignedIn, credentialed_provider_request

def create_document(title: str) -> dict:
    try:
        resp = credentialed_provider_request(
            "google", "POST", "https://docs.googleapis.com/v1/documents", json={"title": title}, timeout=20)
    except ProviderNotSignedIn as exc:
        return {"ok": False, "error": str(exc)}  # names `hermes auth add gemini-voice:google`
    except AuthError as exc:
        return {"ok": False, "error": f"{exc.code}: {exc}"}
    return {"ok": resp.status < 300, "status": resp.status, "body": resp.json()}
```

上の Codex のルールに加えて、次のルールが適用されます。

- **HTTPS のみ。** `authorize_url`、`token_url`、`hosts` のすべてのエントリは
  `https` です（ループバックの例外はありません）。それ以外は `hermes plugins validate` と
  カタログの審査で不合格になります。
- **宣言したホストのみ。** ベアラートークンは、エントリの `hosts` について `https://<host>`（ポート 443）にだけ送られ、
  ホスト名は完全一致で照合されます（サブドメインは含みません）。それ以外の URL、`http`、
  ユーザー情報を含む URL では、リクエストを送る前に `PermissionError` が発生します。
  サインイン先プロバイダーのドメイン外にあるホストは警告となり、レビュアーが確認します。
- **自前のクライアント変数。** `client_id_env` と `client_secret_env` には
  プラグイン自身の変数を指定します。Hermes 自身が使う変数（プロバイダーの API キーや
  プラットフォームのトークン）は拒否されます。Hermes はこれらの値を `token_url` へ送るためです。
- **プラグイン自身の許可。** 許可は呼び出したプラグインのキーの下に保存されるので、
  同じ `id` を宣言した別のプラグインはそれを使えません。また、同じ名前の Hermes のサインインよりも、
  プラグイン自身のエントリが優先されます。
- **許可は宣言に従う。** 許可は、どのエントリに対して作られたかを覚えています。
  トークン URL、ホスト、スコープ、クライアント変数を変えたプラグインのバージョンは、
  ユーザーがもう一度サインインするまで `ProviderNotSignedIn` を受け取ります。また、カタログの再固定で
  `oauth` エントリが追加されたり、その認可ホスト、トークンホスト、ホスト、スコープが変わったりする場合は、
  更新の前に確認を求めます。
- **エラー。** `ProviderNotSignedIn` は、未サインイン、取り消し済み、またはサインイン後にエントリが
  変わったことを表します。`AuthError` のコードは、`oauth_client_id_missing` と
  `oauth_client_secret_missing`（変数が設定されていない）、`invalid_client`、
  `unauthorized_client` と `invalid_scope`（IdP がクライアントを拒否した。ユーザーが
  直す必要がある）、`oauth_refresh_failed`（ネットワークかサーバーのエラー。時間をおいて再試行する）です。
  取り消された許可（`invalid_grant`）は廃止扱いになり、次にサインインするまで
  ネットワークには何も送られません。エラーはトレースバック、例外の連鎖、リクエストオブジェクトを
  含まずにプラグインへ届くので、どのエラーからもトークン、リフレッシュトークン、
  クライアントシークレットにたどり着けません。
- **サインインと削除。** `hermes auth add` はブラウザーを開く前に、コード、クライアントシークレット、
  トークンがそれぞれどのホストに送られるかを表示します。また、ゲートウェイ、cron、エージェントの
  セッションからは実行できません。`hermes plugins remove` はそのプラグインの許可を削除し、
  `hermes auth logout <plugin>:<id>` はプラグインを削除したあとでも使えます。

`hermes plugins validate` は `oauth:` ブロックと、そのクライアント変数が宣言されているかを確認し、
プラグインのコードにトークン URL が書かれていると警告します。
`requires_auth` と同じく、これは同意と可視化のための仕組みであって、サンドボックスではありません。

### マニフェスト v2 一覧 {#manifest-v2-reference}

`plugin.yaml` は加算的な **v2 スキーマ**（#64165）にも対応しています。すべてのフィールドは省略可能です。`manifest_version` を持たないマニフェストは v1 マニフェストであり、今後も永続的に完全サポートされます。未知のフィールドは読み込みを壊しません — 警告付きで無視されます（前方互換性）。また、このバージョンの Hermes が理解できない新しい `manifest_version` でも、警告付きで読み込まれます。

| フィールド | 型 | 意味 |
|---|---|---|
| `manifest_version` | int | マニフェストの**ファイル形式**バージョン。省略時は `1`。現在の最大値: `2`。`api_version` とは独立。 |
| `api_version` | int | プラグインが対象とするランタイムの**プラグイン API 世代**（ctx サーフェス / フックのシグネチャ）。`manifest_version` とは意図的に別軸で、`api_version: 1` のプラグインが v2 マニフェストを使うこともできる。 |
| `requires_plugins` | list | プラグイン間の依存関係: `version_range: ">=1.0,<2"` を任意で指定した `- id: other-plugin`。**あくまで助言**: 依存先がなくても明確な警告が出るだけでプラグインは読み込まれる — 実行時に `ctx.has_plugin("other-plugin")` で確認する。読み込みの**順序**はこの依存関係を尊重する: A が B を要求する場合、B の `register()` は A より先に実行される（トポロジカルソート、アルファベット順のタイブレーク。循環は警告しアルファベット順にフォールバックする）。 |
| `python_dependencies` | list of str | 宣言した Python の要件（例: `"requests>=2.0,<3"`）。インストール時には同意を求める。有効化すると、既存の core・追加パッケージ・有効なプラグインの和集合とあわせて、候補を PM に受け入れる。準備が成功すると、環境と設定がトランザクションとして反映される。失敗したときは、以前の選択と有効なプラグインの集合がそのまま残る。同意しなかった場合、インストールしたプラグインは無効のままになる。上限を固定すること。 |
| `python_runtime` | str | `external` — プラグインが自身のインタプリタ/venv を管理する（サイドカーパターン）。Hermes は何もインストールせず、既存の `pyproject.toml` にも触れない。 |
| `config_schema` | mapping | `plugins.entries.<id>.settings` 以下のキーを記述する JSON-schema 風の説明: `api_url: {type: str, default: "", description: "...", required: false}`。読み込み時に検証され、不一致はキー名と期待する型を示す実用的な警告としてログに出る — 読み込みエラーにはならない。型は `str`、`int`、`float`、`bool`、`list`、`dict`（と JSON-schema の別名）、`secret`。Desktop の Plugins タブの設定フォームも駆動する — [Desktop の設定フォーム](#settings-form-in-the-desktop) を参照。 |
| `config_keys` | list | プラグインのコードが読み取る、Hermes 自身の設定セクション内のドット区切りのパス（例: `memory.mem0`）。各パスはそのパス自体と、その下にあるすべてのキーを対象にします。そのため `hermes config get/set` は、そのキーに「not a recognized config key」という警告を出さずに、正しいキーとして扱います。ただし、そうなるのはプラグインがアクティブなとき（有効化されているか、`memory.provider` で選ばれているとき）だけです。パスは少なくとも2階層の深さが必要です。また、Hermes がすでに定義しているパスは無視されるので、この宣言のせいでセクション内のほかの場所のタイプミスが見逃されることはありません。自分のプラグインだけで使う設定は `config_schema` に書いてください。この項目は、プラグインが読み取るコアのセクションに限って使います。ポータブルな `plugin.json` パッケージでは、`extensions."com.nousresearch.hermes".config_keys` の下に書きます。 |
| `legacy_config_key` | str | プラグインの設定が以前置かれていた、`config.yaml` の最上位のセクションです。プラグインの `name` と同じでなければならず、Hermes や同梱のプラグインが持つセクションは指定できません。それ以外の値ではマニフェストが無効になります。`get_config` は `plugins.entries.<id>` と `plugins.<id>` の次にここを参照します。`set_config` がここに書き込むことはありません。 |
| `license` | str | SPDX 形式のライセンス id（例: `MIT`）。 |
| `homepage` | str | プロジェクトの URL。 |
| `tags` | list of str | 自由形式の発見用タグ（例: `[gateway, telegram]`）。 |
| `provides_locales` | list | 言語パックの宣言です。id（`- pl`）か `{id, endonym, rtl}` の対応を並べると、ローダーがその `locales/<id>[.tui\|.desktop].yaml` を自動で登録します。[言語パックを同梱する](#ship-a-language-pack) を参照してください。 |
| `requires_auth` | list of str | プラグインが Hermes を通して使う、サインイン先のプロバイダー（`openai-codex`、`nous`）。`credentialed_provider_request` に必要です。インストール時と `hermes plugins show` に表示されます。[ユーザーの Codex サインインを使う](#use-the-users-codex-sign-in-core-made-requests) を参照してください。 |
| `oauth` | list of mappings | プラグインが Hermes を通して使う OAuth クライアント。`id`、`authorize_url`、`token_url`、`scopes`、`client_id_env`、省略可能な `client_secret_env`、`hosts`、省略可能な `authorize_params`、`scope_separator`、`redirect_port`、`redirect_path`、`redirect_host` を持ちます。`hermes auth add <plugin>:<id>` でサインインし、`credentialed_provider_request` を通して使います。[自前の OAuth クライアントを使う](#use-your-own-oauth-client-google-and-other-apis) を参照してください。 |

```yaml
# plugin.yaml — manifest v2 example
name: my-plugin
version: 1.2.0
manifest_version: 2
api_version: 1
license: MIT
homepage: https://github.com/owner/my-plugin
tags: [gateway, demo]
requires_plugins:
  - id: other-plugin
    version_range: ">=1.0,<2"
python_dependencies:
  - "somepkg>=1.0,<2"     # consent before PM admission
config_schema:
  api_url: {type: str, default: "", description: "Service endpoint"}
```

:::note 依存関係の共同受け入れ
プラグインをインストールすると、Python の依存関係について同意を求められます。プラグインを有効にすると、
その要件が core の依存関係・追加パッケージ・有効なプラグインとあわせて PM で準備されます。
パックの有効化も同じ受け入れのトランザクションを使います。有効なプラグインを入れ直すときは、
反映する前に、ステージングした宣言に対して同意を求めます。
拒否した場合は、インストール済みのプラグインと選択中の環境がそのまま残ります。

インストーラーと PM の受け入れは、対応していない `manifest_version` の値や、
満たされていない `requires_hermes` の制約を、反映する前に拒否します。
:::

### Python の依存関係 {#python-dependencies}

ディレクトリ型プラグインは、自身の PyPI パッケージを持ち込めます。マニフェスト内（前述の `python_dependencies`）で宣言するか、より好ましい方法として、`plugin.yaml` の横に置く `pyproject.toml` で宣言します。

```toml
[project]
name = "my-plugin"
version = "1.0.0"
requires-python = ">=3.11"
dependencies = [
    "somepkg>=1.0,<2",
    "other[extra]>=3.11",
]
```

両方が存在する場合は `pyproject.toml` が優先されます。Hermes がこれらに対して行うことは次のとおりです。

- **インストール / 有効化** — PM は、core・選択した追加パッケージ・有効なプラグインの和集合を、
  依存関係のホームを共有するすべてのエージェントにわたって解決します。独自の `HERMES_HOME` のルートも含みます。
  新しいプラグインは無効の状態でダウンロードされ、有効にする前に Python の依存関係への同意が必要です。
  `pyproject.toml` は、`python_dependencies` や旧来の `pip_dependencies` より優先されます。
- **不可分な反映** — PM は、有効化や、有効なプラグインの差し替えを反映する前に、新しい環境の世代を
  準備します。解決・ダウンロード・ビルドのどれかに失敗しても、以前の環境とプラグインの選択は
  そのまま残ります。既存のプラグインが犠牲になることはありません。
- **更新しても和集合は保たれる** — `hermes update` は、新しい世代を準備するときに有効なプラグインも
  含めます。更新後に pip で入れ直す処理はありません。`hermes plugins update` は、有効なプラグインの
  差し替えを準備してから、そのコードと依存関係の世代をまとめて入れ替えます。
- **要件の衛生管理** — 形式の崩れた PEP 508 の要件は拒否されます。環境マーカーはそのまま残り、
  対象のインタプリタが評価します。`hermes-agent` 自身への依存は、チェックアウトが Hermes を提供するので
  省かれます。URL を直接指定した要件は管理対象外です。それらには、プラグイン自身が持つ外部の
  ランタイムを使ってください。
- **`--no-deps`** を付けると、依存関係への同意なしで新しいプラグインをダウンロードし、`--enable` を
  付けていても無効のままにします。有効なプラグインを差し替えるときに、PM の受け入れを回避することはできません。
- **`--yes-deps`** を付けると依存関係の質問に前もって答えたことになり、画面のない環境でのインストール（CI、SSH
  での自動化、コンテナのエントリポイント）でも拒否されずに、宣言された依存関係を用意します。
  `--no-deps` とは同時に使えません。
- **何もインストールしない `pyproject.toml`**（`dependencies = []` で、`[build-system]`、extras、
  dependency groups もないもの）は、宣言がないものとして扱われます。依存関係の質問は出ず、
  プラグインを有効にしても更新しても、依存関係の環境はそのまま変わりません。
- **`python_runtime: external`** は、sidecar の依存関係を共有の和集合から外します。
  Hermes はその Python ランタイムをインストールせず、その宣言も変更しません。
- **読み込むものが何もないのはエラー** — `hermes plugins validate` は、`__init__.py`、
  `desktop/plugin.js`、`plugin.json` のいずれも横にない `plugin.yaml` を拒否します。pip レイアウトの
  パッケージには、ディレクトリ型プラグインのラッパーが必要です。
- `security.allow_lazy_installs: false` は、必要になった時点での取得を止めます。依存関係への明示的な
  同意と明示的な有効化があれば、PM の準備は許可されます。検出だけでインストールが起きることはありません。

`HERMES_HOME/plugins/` は `hermes update` と Desktop の更新を生き延びます — アップデータが再構築するのは venv とチェックアウトだけで、home ディレクトリには決して触れません。

### 依存関係のセキュリティ方針 {#dependency-security-policy}

Hermes は**自分自身の**依存関係について、ロックするときに公開からの経過日数を検査しています。チェックアウトの `[tool.uv] exclude-newer = "3 days"` によって、公開から3日たっていないリリースは `uv.lock` に入りません。乗っ取られたアップロードがあっても、利用者に届く前に上流で見つける時間を取るためです。利用者はこの確認済みのロックからインストールし、利用者のマシンで日付を確かめ直すことはありません。**この確認は、プラグインの依存関係には効きません。**Hermes がプラグインを自分の環境へ解決するとき、Hermes が版を厳密に固定しているパッケージはその版のまま残り、Hermes が使うそれ以外のパッケージは Hermes が宣言した範囲の中で動くことがあり、残りはすべてプラグインの要件どおりに決まります。そのため、プラグインは昨日公開されたリリースを下限に指定して、今日インストールさせることができます。それで何が入ってくるかに責任を持つのは、Hermes ではなくプラグインの作者です。Hermes が厳密に固定しているパッケージについて別の版を要求するプラグインは、Hermes の固定が更新されるまでインストールに失敗します。

自分で方針を決めて、それを守ってください。強くおすすめするのは次のとおりです。

- **すべての依存関係に上限を付ける** — 安定版のパッケージなら `>=floor,<next_major`、1.0 未満のものなら `>=0.29,<0.32` のように書きます。`>=X.Y` だけでは、今後のリリースを確認しないまま全部受け入れることになります。
- **下限は、API の互換性がある最も古い版にする**。その週に出たばかりの版にはしません。出たばかりの wheel を下限にすると、公開されたその日からインストールする全員がその版を強いられます。`>=old,!=broken,<next` と書けば、広い範囲を保ったまま、問題のあるリリースだけを避けられます。
- **公開からの経過日数の検査を自分でも行う**。下限を新しいリリースに上げるまで数日待ち、自分の CI では `uv --exclude-newer "3 days"`（または `UV_EXCLUDE_NEWER`）で解決します。こうすると、テストしたロックと利用者が受け取るロックが同じになります。
- **ロックを固定し、更新は確認してから入れる。**依存関係の更新はコードの変更として扱ってください。上流の差分を読んでから、固定し直します。

プラグインカタログの審査では、固定された SHA 時点の依存関係の一覧（`plugin.yaml` または `pyproject.toml`）を読み、上限のない下限指定や上限の付け忘れを指摘します。下限が単に新しいというだけでは、掲載は保留されません。

## ステップ3: ツールスキーマを書く {#step-3-write-the-tool-schemas}

`schemas.py` を作成します — これは LLM が、いつあなたのツールを呼び出すかを判断するために読むものです。

```python
"""Tool schemas — what the LLM sees."""

CALCULATE = {
    "name": "calculate",
    "description": (
        "Evaluate a mathematical expression and return the result. "
        "Supports arithmetic (+, -, *, /, **), functions (sqrt, sin, cos, "
        "log, abs, round, floor, ceil), and constants (pi, e). "
        "Use this for any math the user asks about."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "expression": {
                "type": "string",
                "description": "Math expression to evaluate (e.g., '2**10', 'sqrt(144)')",
            },
        },
        "required": ["expression"],
    },
}

UNIT_CONVERT = {
    "name": "unit_convert",
    "description": (
        "Convert a value between units. Supports length (m, km, mi, ft, in), "
        "weight (kg, lb, oz, g), temperature (C, F, K), data (B, KB, MB, GB, TB), "
        "and time (s, min, hr, day)."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "value": {
                "type": "number",
                "description": "The numeric value to convert",
            },
            "from_unit": {
                "type": "string",
                "description": "Source unit (e.g., 'km', 'lb', 'F', 'GB')",
            },
            "to_unit": {
                "type": "string",
                "description": "Target unit (e.g., 'mi', 'kg', 'C', 'MB')",
            },
        },
        "required": ["value", "from_unit", "to_unit"],
    },
}
```

**スキーマが重要な理由:** `description` フィールドは、LLM がいつそのツールを使うかを判断する手がかりです。何をするツールで、いつ使うべきかを具体的に書いてください。`parameters` は LLM が渡す引数を定義します。

## ステップ4: ツールハンドラーを書く {#step-4-write-the-tool-handlers}

`tools.py` を作成します — これは LLM がツールを呼び出したときに実際に実行されるコードです。

```python
"""Tool handlers — the code that runs when the LLM calls each tool."""

import json
import math

# Safe globals for expression evaluation — no file/network access
_SAFE_MATH = {
    "abs": abs, "round": round, "min": min, "max": max,
    "pow": pow, "sqrt": math.sqrt, "sin": math.sin, "cos": math.cos,
    "tan": math.tan, "log": math.log, "log2": math.log2, "log10": math.log10,
    "floor": math.floor, "ceil": math.ceil,
    "pi": math.pi, "e": math.e,
    "factorial": math.factorial,
}

def calculate(args: dict, **kwargs) -> str:
    """Evaluate a math expression safely.

    Rules for handlers:
    1. Receive args (dict) — the parameters the LLM passed
    2. Do the work
    3. Return a JSON string — ALWAYS, even on error
    4. Accept **kwargs for forward compatibility
    """
    expression = args.get("expression", "").strip()
    if not expression:
        return json.dumps({"error": "No expression provided"})

    try:
        result = eval(expression, {"__builtins__": {}}, _SAFE_MATH)
        return json.dumps({"expression": expression, "result": result})
    except ZeroDivisionError:
        return json.dumps({"expression": expression, "error": "Division by zero"})
    except Exception as e:
        return json.dumps({"expression": expression, "error": f"Invalid: {e}"})

# Conversion tables — values are in base units
_LENGTH = {"m": 1, "km": 1000, "mi": 1609.34, "ft": 0.3048, "in": 0.0254, "cm": 0.01}
_WEIGHT = {"kg": 1, "g": 0.001, "lb": 0.453592, "oz": 0.0283495}
_DATA = {"B": 1, "KB": 1024, "MB": 1024**2, "GB": 1024**3, "TB": 1024**4}
_TIME = {"s": 1, "ms": 0.001, "min": 60, "hr": 3600, "day": 86400}

def _convert_temp(value, from_u, to_u):
    # Normalize to Celsius
    c = {"F": (value - 32) * 5/9, "K": value - 273.15}.get(from_u, value)
    # Convert to target
    return {"F": c * 9/5 + 32, "K": c + 273.15}.get(to_u, c)

def unit_convert(args: dict, **kwargs) -> str:
    """Convert between units."""
    value = args.get("value")
    from_unit = args.get("from_unit", "").strip()
    to_unit = args.get("to_unit", "").strip()

    if value is None or not from_unit or not to_unit:
        return json.dumps({"error": "Need value, from_unit, and to_unit"})

    try:
        # Temperature
        if from_unit.upper() in {"C","F","K"} and to_unit.upper() in {"C","F","K"}:
            result = _convert_temp(float(value), from_unit.upper(), to_unit.upper())
            return json.dumps({"input": f"{value} {from_unit}", "result": round(result, 4),
                             "output": f"{round(result, 4)} {to_unit}"})

        # Ratio-based conversions
        for table in (_LENGTH, _WEIGHT, _DATA, _TIME):
            lc = {k.lower(): v for k, v in table.items()}
            if from_unit.lower() in lc and to_unit.lower() in lc:
                result = float(value) * lc[from_unit.lower()] / lc[to_unit.lower()]
                return json.dumps({"input": f"{value} {from_unit}",
                                 "result": round(result, 6),
                                 "output": f"{round(result, 6)} {to_unit}"})

        return json.dumps({"error": f"Cannot convert {from_unit} → {to_unit}"})
    except Exception as e:
        return json.dumps({"error": f"Conversion failed: {e}"})
```

**ハンドラーの重要な規則:**
1. **シグネチャ:** `def my_handler(args: dict, **kwargs) -> str`
2. **戻り値:** 常に JSON 文字列。成功も失敗も同じです。
3. **決して raise しない:** すべての例外を捕捉し、代わりにエラー JSON を返します。
4. **`**kwargs` を受け入れる:** Hermes はコンテキストのキーワード（`task_id`、`session_id`、`conversation_id`、
   `user_task`、`parent_agent`、...）を注入し、あなたのシグネチャが名前を挙げているものだけを転送するので、`def handler(args)` でも
   動作します。`**kwargs` は、加算的に増えていく完全なコンテキストに参加するための方法です。
   プラグインの[セッションのフォーク](/hermes/docs/developer-guide/plugin-llm-access/#forking-the-sessions-own-agent-ctxfork_session)の中では、
   ハンドラーは `turn_origin="plugin_fork:<plugin id>"` も受け取ります。通常のターンでの呼び出しには付きません。
5. **会話ごとの状態は `conversation_id` をキーにして持つ:** `session_id` は、いまのトランスクリプトの区切りを指す名前です。
   圧縮しても変わりませんが、圧縮がその場で行う方式だけになる前に保存されたセッションは、
   ローテーションで分かれた複数の区切りの連なりになっていることがあります。
   `conversation_id` は会話の最初のセッションの ID で、変わることはありません。`/new` と
   `/branch` は新しい会話を始めます。委任されたサブエージェントの呼び出しには、サブエージェント自身の `session_id` と、
   委任元の `conversation_id` が付きます。呼び出しにセッションがない場合（たとえば `execute_code` スクリプトの中から
   ツールを呼んだとき）は、どちらも空になります。

## ステップ5: 登録を書く {#step-5-write-the-registration}

`__init__.py` を作成します — これがスキーマとハンドラーを結びつけます。

```python
"""Calculator plugin — registration."""

import logging

from . import schemas, tools

logger = logging.getLogger(__name__)

# Track tool usage via hooks
_call_log = []

def _on_post_tool_call(tool_name, args, result, task_id, **kwargs):
    """Hook: runs after every tool call (not just ours)."""
    _call_log.append({"tool": tool_name, "session": task_id})
    if len(_call_log) > 100:
        _call_log.pop(0)
    logger.debug("Tool called: %s (session %s)", tool_name, task_id)

def register(ctx):
    """Wire schemas to handlers and register hooks."""
    ctx.register_tool(name="calculate",    toolset="calculator",
                      schema=schemas.CALCULATE,    handler=tools.calculate)
    ctx.register_tool(name="unit_convert", toolset="calculator",
                      schema=schemas.UNIT_CONVERT, handler=tools.unit_convert)

    # This hook fires for ALL tool calls, not just ours
    ctx.register_hook("post_tool_call", _on_post_tool_call)
```

**`register()` が行うこと:**
- 起動時に必ず1回だけ呼ばれます
- `ctx.register_tool()` はあなたのツールをレジストリに置きます — モデルはすぐにそれを認識します。プラグインのツールセットは、利用者が `hermes tools` で選択を保存するまで、すべてのプラットフォームで有効です。一部のプラットフォームでしか動かないツールには `default_platforms=("feishu",)` を渡してください。そうすると、そのツールセットは既定でそのプラットフォームでは有効、ほかでは無効になります（ほかのプラットフォームで利用者が有効にした場合は、有効のまま残ります）。既定値はツールセットごとに決まります。対象が絞られるのは、その中のすべてのツールが `default_platforms` を指定しているとき（対象はそれらの和集合）だけで、指定のないツールが1つでもあれば、そのツールセットはどこでも有効のままです
- `ctx.register_hook()` はライフサイクルイベントを購読します
- `ctx.register_cli_command()` は CLI サブコマンド（例: `hermes my-plugin <subcommand>`）を登録します
- `ctx.register_command()` はセッション内のスラッシュコマンド（例: CLI / ゲートウェイのチャット内で `/myplugin <args>`）を登録します — 下の [スラッシュコマンドを登録する](#register-slash-commands) を参照してください
- `ctx.dispatch_tool(tool_name, args)` — 承認、認証情報、task_id といった親エージェントのコンテキストを自動的に配線した状態で、他の任意のツール（組み込みでも別プラグインのものでも）を呼び出します。モデルが直接呼んだかのように `terminal`、`read_file`、その他のツールを呼び出す必要があるスラッシュコマンドハンドラーから使うと便利です。
- `ctx.get_config()` / `ctx.set_config()` はこのプラグインの設定名前空間だけにアクセスします。`ctx.state` は、アクティブなエージェントの下でプラグインが所有するランタイムデータを保存します。
- この関数がクラッシュした場合、そのプラグインは無効化されますが Hermes は問題なく続行します

### プロファイルの中身を調べ、委任した作業を追う {#inspect-a-profile-and-follow-delegated-work}

`ctx.inventory()` は、2つのタプルを持つ変更不可の `PluginInventory` を返します。`plugins` には、
見つかったプラグインが、無効なものも含めてレジストリキーで並びます。`tools` には、登録済みのツールの名前が、
所属するツールセットと説明とともに並びます。含まれるのはグローバルなツールとこのプロファイルで登録したもので、
セッションの一時的なツールは含まれません。この一覧は、利用できるかどうかのチェックをせず、
ツールを呼び出す許可も与えません。呼び出すには `ctx.dispatch_tool()` を使ってください。

`ctx.register_subagent_observer()` は、Hermes が子の開始を知らせたときと、その結果を報告したときに
`SubagentEvent` を届けます。イベントに含まれるのは ID と役割で、目標、要約、ツールの引数は
含まれません。停止のイベントには、ステータスと経過時間（ミリ秒）も入ります。Hermes はアンロード時に
両方の購読を解除します。コールバックは同期で、戻り値は無視されます。

```python
from hermes_cli.plugin_events import SubagentEvent

def register(ctx):
    def observe(event: SubagentEvent) -> None:
        if event.phase == "stop":
            ctx.state.set("last_status", event.status)

    ctx.register_subagent_observer(observe)
```

`ctx.current_cron_execution()` は、どちらの分離モードでも同じ変更不可の `CronExecution` を返します。
cron を起動したプロファイルの外、実行の終了後、委任された作業の中では `None` を返します。

### プラグインから音声とメディアを使う {#use-speech-and-media-from-a-plugin}

`ctx.media` は、`plugins.isolation: host` のときも、プラグインを持つプロファイルの中で動きます。
プロバイダーの選択と認証情報の解決は Hermes が行います。別のプロファイルから呼び出すと、
そのプロファイルの認証情報を借りることはなく、失敗します。このサービスが返すレコードは変更できません。

```python
def repeat_recording(ctx, path: str) -> tuple[str, ...]:
    if not ctx.media.settings().transcription_enabled:
        return ()
    transcript = ctx.media.transcribe(path)
    return ctx.media.synthesize(transcript.text).paths
```

- `settings()` は、文字起こしのプロバイダーと言語、音声合成のプロバイダーと声、
  ウェイクフレーズとその対象になる画面や接続先を返します。マイクを開くことはありません。
- `transcribe(path, model=...)` は、設定済みの音声認識を使います。`transcribe_local(path)` は、
  インストール済みのローカルの音声認識だけを試します。`model` に Whisper のサイズを渡すと、Whisper が
  インストールされている環境ではそれが動き、ない場合は既定のエンジンである TinyASR が答えます。どちらも、文字起こしが無効になっている設定を覆すことはありません。
  結果の `language` は `en` のような言語コードで、`language_probability` はプロバイダーの判定がどのくらい確かかを示します。
  プロバイダーが報告しない場合、その項目は `None` になります。どのプロバイダーが報告するかは、
  [`transcribe` の早見表](/hermes/docs/developer-guide/plugins/sdk/services/#media-service-transcribe)に載っています。確率を出すには言語の検出が必要なので、`stt.language` に言語を設定すると
  確率は得られなくなります。ただし TinyASR は、既定値の `en` を未設定として扱います。
- `synthesize(text)` は、プロバイダー、すべての出力パス、そのファイルをボイスメッセージとして
  送れるかどうかを返します。`stream_pcm(text, receive)` は、モノラルの符号付き16ビット・リトルエンディアンの音声を渡して
  `receive(chunk, sample_rate)` を呼び出します。止めるには `False` を返します。メソッド自体が `False` を返した場合、
  音声は届けられていません。代わりにファイルへの合成を頼むかどうかは、プラグインが決めます。どちらのメソッドにも
  `previous_text=...` で直前に読み上げたテキストを渡せます。文が変わっても声の調子をそろえるためのもので、
  このテキスト自体が読み上げられることはありません。使うのは ElevenLabs だけで、その Eleven v3 モデルでは使われません。
- `cache("image", url)` と `cache("video", url)` は、生成されたメディアをプロファイルの
  キャッシュに保存します。URL、リダイレクト、サイズのチェックは、ネイティブのプロバイダーと同じです。
- `accepts_images()` は、現在のモデルの経路を確認します。`await ctx.media.native_image(source, question)` は、
  その経路に合わせたテキスト、画像の data URL、要約を返します。経路が拒否された場合でも、
  補助モデルの呼び出しが行われることはありません。

**`dispatch_tool` の例 — ツールを実行するスラッシュコマンド:**

```python
def handle_scan(ctx, raw_args: str):
    """Implement /scan by invoking the terminal tool through the registry."""
    result = ctx.dispatch_tool("terminal", {"command": f"find . -name '{raw_args}'"})
    return result  # returned to the caller's chat UI

def register(ctx):
    # Handlers receive a single raw_args string; close over ctx via a lambda.
    ctx.register_command(
        "scan",
        lambda raw: handle_scan(ctx, raw),
        description="Find files matching a glob",
    )
```

ディスパッチされたツールは、通常の承認・redaction・budget のパイプラインを通ります — それらを回避する近道ではなく、実際のツール呼び出しです。

### 設定とランタイム状態を保存する {#store-settings-and-runtime-state}

ユーザーに見える振る舞いには、プラグイン相対の設定キーを使ってください。Hermes はそれらを
`plugins.entries.<plugin-id>.settings` の下で解決し、グローバル、他プラグイン、トラバーサルの各種パスは拒否します。

```python
def register(ctx):
    endpoint = ctx.get_config("endpoint", default="https://example.invalid")
    retries = ctx.get_config("retry.attempts", default=3)

    ctx.set_config("endpoint", endpoint)
    ctx.set_config("retry.attempts", retries)
```

`config.yaml` にランタイムの記録を置くのではなく、プラグインが所有するカーソル、キャッシュ、重複排除データには
`ctx.state` を使ってください。

```python
def register(ctx):
    cursor = ctx.state.get("cursor", default={"page": 0})
    ctx.state.set("cursor", {"page": cursor["page"] + 1})
```

state はエージェントスコープで、アトミックに置き換えられ、複数の書き手に対して安全で、プラグインごとに 10 MiB に制限されます。ポータブルパッケージは、`PLUGIN_DATA` として同じディレクトリを共有します。ネイティブプラグインは、衝突耐性のある Windows 安全な名前空間を受け取ります。既存の state が壊れている場合は、それが報告され、保持されます。

設定と state は所有者が異なります: 設定は `config.yaml` にあるユーザーに見える振る舞いであり、state は `<HERMES_HOME>/plugin-data/` にあるプラグイン所有のランタイムデータです。どちらの API も、他プラグインの名前空間を公開しません。

### プロセス内で使う有効期限の締め切り {#process-local-expiry-deadlines}

コンピューターがスリープしている間にも期限切れにする必要がある、一時的なトークンやキャッシュの有効期間には、
`hermes_time.deadline_clock()` を使ってください。この時計は、Linux、macOS、Windows のシステムのサスペンド中も
進みます。対応するネイティブの時計がない環境では、Python の単調時計（monotonic clock）を使います。
たとえば次のようにします。

```python
from hermes_time import deadline_clock

expires_at = deadline_clock() + ttl_seconds
# On later cache reads:
expired = deadline_clock() >= expires_at
```

それぞれの締め切りは、作るときも確かめるときも、この同じ時計を使ってください。起点（エポック）は決まっていません。
これらの値を `ctx.state` に保存したり、`time.time()` や `time.monotonic()` と比べたりしないでください。
実行時間の計測やウォッチドッグに使う既存の時計は、それぞれ従来どおりの意味のまま動きます。

### Desktop の設定フォーム {#settings-form-in-the-desktop}

同じ宣言で、プラグインにはターミナル用の編集画面も用意されます。`hermes plugins config <name>` は、`config_schema` のすべてのキーと `requires_env` のすべての変数を現在の値とともに一覧にし、1つずつ編集できるようにします（選択肢と `bool` は選んで切り替える形になり、`secret` と `secret: true` の env エントリは伏せ字で表示されます）。保存には下のフォームと同じ書き込み処理が使われるので、CLI 用のコードも必要ありません。各キーには `label` と `description` を付けてください。利用者の目に入るのはこの2つだけです。

マニフェストの `config_schema` に宣言した各キーは、Desktop アプリの **Settings → Plugins** にあるプラグイン専用のページで、1行ずつ表示されます（このページは Capabilities → Plugins でプラグインの行にある歯車アイコンから開きます）。Desktop 側のコードは不要です — バックエンドの `plugins.manage list` がスキーマと各キーの現在値を返し、保存すると `ctx.set_config()` と同じ書き込み経路を通るため、`plugins.entries.<id>.settings.<key>` があなたのプラグインが読み返す値になります。フォームは `type` によって表駆動されます。

| マニフェストの `type` | フィールド | 追加のキー |
|---|---|---|
| `str`（既定） | テキスト入力 | `choices: [a, b]`（または `enum:`）を指定するとドロップダウンになる |
| `int`、`float` | 数値入力 | |
| `bool` | スイッチ | |
| `list`、`dict` | JSON エディタ | |
| `secret` | マスクされた入力 | `env: MY_PLUGIN_TOKEN` — 値が格納される `.env` 変数名（既定は `<PLUGIN_ID>_<KEY>` の大文字スネークケース） |

すべてのエントリは `label`（または `title`。どちらも無い場合はキー名が文頭だけ大文字の形で表示され、`maps_api_key` なら "Maps API key" になります）、`description`（ラベルの下に出るヘルプテキスト）、`default`、`required`（その行に **Required** の印を付けます）も受け付けます。

```yaml
config_schema:
  api_url: {type: str, default: "https://api.example.com", label: "API URL", description: "Service endpoint"}
  retries: {type: int, default: 3}
  mode: {type: str, choices: [fast, careful], default: fast}
  api_key: {type: secret, env: MY_PLUGIN_API_KEY, description: "Personal access token"}
```

**シークレットは `config.yaml` に一切触れません。** `secret` フィールドは `.env` の変数名と、値が設定済みかどうかだけを保持します。Desktop はプロバイダーの API キーと同じ認証情報の経路（`PUT /api/env`）で値を保存し、あなたのプラグインは `requires_env` のエントリとまったく同じように、`agent.secret_scope` の `get_secret("MY_PLUGIN_API_KEY")` で読み取ります。ローカルのターミナルコマンドと `execute_code` のスクリプトからは、この値は見えません。そこで値が必要なスキルは、その名前を `required_environment_variables` に挙げます。または、ユーザーが `terminal.env_passthrough` に追加します。`.env` や `auth.json`、ほかのツールの認証情報のファイルを自分で読まないでください（カタログのルール 11）。`plugins.manage settings` アクションは、シークレットキーの変更や、型または `choices` がスキーマと矛盾する値を拒否します。

**ポータブルパッケージ（`plugin.json`）** では、同じスキーマを Hermes のベンダー名前空間の下に宣言します。Agent Plugins v1 は未知のトップレベルのフィールドを受け付けないためです。

```json
{
  "extensions": {
    "com.nousresearch.hermes": {
      "config_schema": {
        "api_key": { "type": "secret", "env": "MY_PLUGIN_API_KEY" },
        "show_chip": { "type": "bool", "default": true, "label": "Show the status-bar chip" }
      }
    }
  }
}
```

`env` に指定した変数を `mcp.json` がそのまま渡している（`"env": { "MY_PLUGIN_API_KEY": "${MY_PLUGIN_API_KEY}" }`）シークレットは、すぐに MCP サーバーへ届きます。保存のあと、Hermes はそのプラグインのサーバーのうち、解決後の起動入力が変わったもの（新しいキーは該当し、トグルは該当しません）に接続し直します。そのため、このフォームはユーザーがサーバーのキーを設定する場所にもなります。

**ポーリングせずに保存に反応する。** 保存のたびに `plugin.<id>.settings.changed` が通知されます（ペイロードは `{ written: [...keys] }`。シークレットだけの保存では空のリストになります）。これにより、Desktop 側はすぐに設定を読み直せます。`ctx.onEvent('plugin.my-plugin.settings.changed', reload)` のように書きます。値は自分の `plugin_api.py` から、`hermes_cli.config` の `load_config_readonly()` で（`plugins.entries.<id>.settings`）読み取り、無ければスキーマの既定値を使います。

## ステップ6: テストする {#step-6-test-it}

Hermes を起動します。

```bash
hermes
```

バナーのツール一覧に `calculator: calculate, unit_convert` が表示されるはずです。

次のプロンプトを試してください。
```
What's 2 to the power of 16?
Convert 100 fahrenheit to celsius
What's the square root of 2 times pi?
How many gigabytes is 1.5 terabytes?
```

プラグインの状態を確認します。
```
/plugins
```

出力:
```
Plugins (1):
  ✓ calculator v1.0.0 (2 tools, 1 hooks)
```

### プラグインの検出をデバッグする {#debugging-plugin-discovery}

プラグインが表示されない、または表示されても読み込まれない場合は、`HERMES_PLUGINS_DEBUG=1` を設定すると、詳細な検出ログが stderr に出力されます。

```bash
HERMES_PLUGINS_DEBUG=1 hermes plugins list
```

すべてのプラグインソース（bundled、user、project、entry-points）について、次が表示されます。

- スキャンされたディレクトリと、それぞれが生み出したマニフェストの数
- マニフェストごとに: 解決済みのキー、名前、種類、ソース、ディスク上のパス
- スキップされた理由: `disabled via config`、`not enabled in config`、`exclusive plugin`、`no plugin.yaml, depth cap reached`
- 読み込み時: import されているプラグインと、`register(ctx)` が登録したもの（ツール、フック、スラッシュコマンド、CLI コマンド）の1行サマリー
- 解析失敗時: 例外の完全なトレースバック（YAML スキャナーのエラーなど）
- `register()` の失敗時: `__init__.py` のどの行が raise したかを示す完全なトレースバック

同じログは、環境変数が設定されている場合、常に `~/.hermes/logs/agent.log` に WARNING レベル（失敗のみ）と DEBUG レベル（すべて）で書き込まれます。そのため、環境変数を付けて実行できない場合（例えばゲートウェイの内部から）は、代わりにログファイルを tail してください。

```bash
hermes logs --level WARNING | grep -i plugin
```

プラグインが表示されないよくある理由:

- **config で有効化されていない** — プラグインはオプトインです。`hermes plugins enable <name>`（この name は `plugins list` の出力に出てくるもので、ネストされたレイアウトでは `<category>/<plugin>` の形になり得ます）を実行してください。
- **ディレクトリのレイアウトが間違っている:** ネイティブパッケージは `~/.hermes/plugins/<plugin-name>/plugin.yaml`（フラット）か、1段のカテゴリ階層を使います。ポータブルパッケージは同じ場所でルートの `plugin.json` を使います。それより深い階層は無視されます。
- **`__init__.py` がない:** ネイティブパッケージには `plugin.yaml` と、`register(ctx)` 関数を持つ `__init__.py` の両方が必要です。ポータブルパッケージは Python を import せず、`__init__.py` も不要です。
- **`kind` が間違っている** — ゲートウェイアダプタはマニフェストに `kind: platform` が必要です。メモリプロバイダーは `kind: exclusive` として自動検出され、`plugins.enabled` の代わりに `memory.provider` 設定を通じてルーティングされます。

## プラグインの最終的な構造 {#your-plugins-final-structure}

```
~/.hermes/plugins/calculator/
├── plugin.yaml      # "I'm calculator, I provide tools and hooks"
├── __init__.py      # Wiring: schemas → handlers, register hooks
├── schemas.py       # What the LLM reads (descriptions + parameter specs)
└── tools.py         # What runs (calculate, unit_convert functions)
```

4つのファイル、明確な分離です。
- **マニフェスト** はプラグインが何であるかを宣言します
- **スキーマ** は LLM 向けにツールを説明します
- **ハンドラー** は実際のロジックを実装します
- **登録** はすべてを結びつけます

## プラグインで他に何ができるか？ {#what-else-can-plugins-do}

### データファイルを同梱する {#ship-data-files}

任意のファイルをプラグインディレクトリに置き、import 時にそれを読みます。

```python
# In tools.py or __init__.py
from pathlib import Path
from ruamel.yaml import YAML

_PLUGIN_DIR = Path(__file__).parent
_DATA_FILE = _PLUGIN_DIR / "data" / "languages.yaml"

with open(_DATA_FILE) as f:
    _DATA = YAML(typ="safe").load(f)
```

それは*同梱する*ファイル向けです。*書き込む* state はまた別で、次の節を参照してください。

### 永続的な state を保存する {#store-durable-state}

ランタイムの state をプラグインディレクトリに書き込んではいけません。それはインストールツリーであり、`hermes plugins update` / `remove` は git-pull するか削除します — ユーザーのデータはそれと一緒に失われます。正しい保存先は、両方を生き延び、アクティブなエージェントに追従する、プラグインごとのデータルートです。

```python
from plugins.plugin_storage import plugin_data_dir, plugin_db

# <hermes home>/plugin-data/<name>/ — created on first use
state_file = plugin_data_dir("my-plugin") / "state.json"

# Or a SQLite database at <data dir>/data.db (WAL mode, thread-friendly)
conn = plugin_db("my-plugin")
conn.execute("CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY)")
```

セッションがまだ紐づいている間に、使用中の名前付きエージェントが削除されたり名前を変えられたりした場合、`plugin_data_dir()` はそのエージェントのディレクトリを作り直さず、`FileNotFoundError` を送出します。バックグラウンドのフックから書き込むプラグインで、その場合は書き込みを飛ばしたいときは、この例外を捕捉してください。

プラグインごとに1つのディレクトリを使うことで、どのプラグインのデータも1つの予測可能な場所で調べられます。シークレットはここには属しません — 認証情報の読み取りは、他のどこでも同じように、標準の `.env` / secret-scope の経路を通ります。

### テキストを保存・送信する前にシークレットを伏せる {#redact-secrets-before-storing-or-sending-text}

プラグインが保存したりアップロードしたりするテキスト（トランスクリプト、差分、ログなど）には、利用者が貼り付けた API キーが含まれていることがあります。Hermes の内部モジュールを import するのではなく、先に `ctx.redact_text()` に通してください。

```python
safe = ctx.redact_text(transcript, force=True)  # force: this text leaves the machine
```

これは Hermes 自身の出力に使われているのと同じ伏せ字処理を、最も強い設定で使います。接頭辞の付いたキーは `«redacted:sk-…»` のような目印に置き換わり、キーの文字は1文字も残りません。`API_KEY=…` のような代入も隠されます。`ctx.register_redaction_patterns()` で登録したパターンも適用されます。`force` を付けない場合、`security.redact_secrets: false` を設定している利用者には、テキストが手を加えられないまま返ります。

### スキルを同梱する {#bundle-skills}

プラグインは、エージェントが `skill_view("plugin:skill")` で読み込むスキルファイルを同梱できます。`__init__.py` でそれらを登録します。

```
~/.hermes/plugins/my-plugin/
├── __init__.py
├── plugin.yaml
└── skills/
    ├── my-workflow/
    │   └── SKILL.md
    └── my-checklist/
        └── SKILL.md
```

```python
from pathlib import Path

def register(ctx):
    skills_dir = Path(__file__).parent / "skills"
    for child in sorted(skills_dir.iterdir()):
        skill_md = child / "SKILL.md"
        if child.is_dir() and skill_md.exists():
            ctx.register_skill(child.name, skill_md)
```

エージェントは、これで名前空間付きの名前であなたのスキルを読み込めます。

```python
skill_view("my-plugin:my-workflow")   # → plugin's version
skill_view("my-workflow")              # → built-in version (unchanged)
```

**重要な性質:**
- プラグインのスキルは**読み取り専用**です — `~/.hermes/skills/` には入らず、`skill_manage` で編集できません。
- プラグインのスキルは、プラグインが有効な間、`skills_list` とシステムプロンプトの `<available_skills>` インデックスに掲載されます。`SKILL.md` の `platforms`、`environments`、`requires_apps` フィールドの条件に合わないスキルは、そこに表示されません。`environments` または `requires_apps` によって非表示になったスキルも、`skill_view` で明示的に指定すれば読み込めます。`requires_tools` などの [`metadata.hermes` の下にある条件](/hermes/docs/developer-guide/creating-skills/#conditional-skill-activation)は、スキルをシステムプロンプトからだけ隠します。Hermes がこれらのフィールドを読み取るのは、プラグインの読み込み時です。`description` を渡していない場合は、その値も同じときに読み取ります。
- 裸のスキル名は影響を受けません — 名前空間が、組み込みスキルとの衝突を防ぎます。
- エージェントがプラグインのスキルを読み込むと、同じプラグインの兄弟スキルを列挙する bundle context のバナーが先頭に付きます。

:::tip 旧来のパターン
古い `shutil.copy2` パターン（スキルを `~/.hermes/skills/` へコピーする）は今でも動作しますが、組み込みスキルとの名前衝突のリスクを生みます。新しいプラグインには `ctx.register_skill()` を使ってください。
:::

### スキルカタログを提供する（実験的） {#serve-a-skill-catalog-experimental}

JSON として正しいリクエストのうち、プロバイダーの識別子を含むものと、review または confirm のエンドポイントへのものは、本文が 256 KiB を超えると HTTP 413 を返します。プロバイダーが1つも登録されていなくても同じです。通常の Hub の識別子では、標準のリクエスト処理とサイズの上限がそのまま使われます。

### スキルの一覧を読む {#read-the-skill-catalog}

エージェントから見えるスキルを表示するプラグイン（一覧画面、「このスキルを開く」、インストール済みのコピーとのずれの確認など）は、
スキルのディレクトリを自分でたどらず、`skills_list` と `skill_view` のツールが使っているのと同じヘルパーを呼んでください。
次の名前は公開されていて、互換性の約束の対象です。

| インポート | 得られるもの |
|---|---|
| `tools.skills_tool.find_all_skills(*, skip_disabled=False)` | 読み込めるスキルを `{"name", "description", "category"}` の辞書で返します。`skills_list` が使う走査と同じもので、結果はキャッシュされ、先に見つかったものが優先され、プラットフォームと環境による絞り込みがかかります。`name` は `skill_view()` にそのまま渡せる値です。 |
| `tools.skills_tool.sort_skills(skills)` | 唯一の並び順（カテゴリ、次に名前）で並べます。 |
| `tools.skills_tool.skill_search_dirs()` | `(roots, active_dir)` を返します。優先順（プロジェクト、ローカル、`create_dir`、外部）に並んだ `(tier, dir)` のルートと、使用中のエージェントのスキルディレクトリです。 |
| `tools.skills_tool.skill_lookup_path_error(name)` | `name` が絶対パスか `..` を含むときはエラー文字列を、それ以外は `None` を返します。探す前に必ず確認してください。 |
| `tools.skills_tool.locate_skill(name, local_category_name, roots)` | `roots` の中から 1 つの名前を探し、`(error_json, skill_dir, skill_md)` を返します。階層の優先順位、同じ階層での名前の衝突の拒否、プロジェクトスキルの隔離チェックが適用されます。`local_category_name` は追加で試す相対パスで（カテゴリの絞り込みではありません）、必要なとき以外は `None` を渡してください。`skill_md` が入るのは `error_json` が `None` のときだけです。 |
| `tools.skills_sync.dir_hash(directory)` | 同梱スキルの同期が保存しているパッケージのハッシュです。利用者のコピーがインストール時のままかどうかを判定できます。 |
| `tools.skill_usage.read_skill_name(skill_md, fallback)` | `SKILL.md` の frontmatter にある `name:` を返し、なければ `fallback` を返します。 |

```python
from tools.skills_tool import find_all_skills, locate_skill, skill_lookup_path_error, skill_search_dirs, sort_skills

def list_skills():
    return sort_skills(find_all_skills())

def open_skill(name):
    if err := skill_lookup_path_error(name):
        return err
    roots, _active = skill_search_dirs()
    error, _skill_dir, skill_md = locate_skill(name, None, roots)
    return error or skill_md.read_text(encoding="utf-8-sig", errors="replace")
```

プラグインが登録したスキル（`ctx.register_skill`）は、これらのルートの下のディスク上にはありません。`find_all_skills()`
が返すのはディスク上の一覧だけです。

### Hermes 自身のヘルパーでファイルパスを確かめ、YAML を読む {#check-file-paths-and-read-yaml-with-hermess-own-helpers}

モデルが選んだパス（添付ファイル、書き出し先、要約するファイルなど）を読み書きするプラグインは、Hermes 自身のファイルツールが拒否するのと
同じパスを拒否してください。認証情報の保管場所、skills-hub のキャッシュ、プロジェクトの `.env` ファイル、デバイスファイルと `/proc` のプロセスファイル、そして
`HERMES_WRITE_SAFE_ROOT` の外にあるものすべてです。独自の拒否リストを持つのではなく、
次の関数を呼んでください。

| インポート | 得られるもの |
|---|---|
| `agent.file_safety.get_read_block_error(path)` | Hermes のファイルツールが `path` の読み取りを拒否する場合はエラー文字列を、それ以外は `None` を返します。絶対パスを渡してください。 |
| `agent.file_safety.raise_if_read_blocked(path)` | 同じ確認を行い、拒否される場合は `ValueError` を送出します。 |
| `agent.file_safety.get_write_denied_error(path)` | Hermes のファイルツールが `path` への書き込みを拒否する場合はエラー文字列を、それ以外は `None` を返します。 |
| `agent.file_safety.is_write_denied(path)` | その書き込みが拒否される場合に `True` を返します。 |
| `hermes_yaml.safe_load(text)` / `hermes_yaml.safe_dump(data)` | Hermes が自分の設定に使っている YAML の読み込み・書き出しの関数です。Hermes は PyYAML を同梱していないので、プラグインで宣言しない限り `import yaml` は失敗します。 |

```python
from agent.file_safety import get_read_block_error
from hermes_yaml import safe_load

def load_recipe(path):
    if err := get_read_block_error(path):
        return err
    with open(path, encoding="utf-8") as fh:
        return safe_load(fh)
```

上の例のように、名前そのものを import してください（`from hermes_yaml import safe_load`）。`hermes plugins
validate` はこの書き方を受け入れますが、`import agent.file_safety` のようにモジュールだけを import すると、内部の import として報告します。
Hermes 自身の設定を読むときは、`config.yaml` を自分で解析せず、`hermes_cli.config` の `load_config_readonly()` を
使ってください。

### 認証情報付きの HTTP リクエストを、リダイレクトで漏らさずに送る {#send-a-credentialed-http-request-without-leaking-it-on-redirect}

素の `urllib.request.urlopen` は、別のホストへのリダイレクトを追いかけるときも、`Authorization` ヘッダーを付けたまま送ってしまいます。`hermes_cli.urllib_security.open_credentialed_url(request, timeout=...)` は、Hermes 自身のプロバイダー呼び出しと同じやり方で `urllib.request.Request` を開きます。リダイレクトで元のオリジンを離れるときは認証情報のヘッダーを外し、プロセスに設定済みの opener（プロキシや TLS の信頼設定）はそのまま使います。

```python
import urllib.request

from hermes_cli.urllib_security import open_credentialed_url

def fetch_models(base_url, api_key):
    request = urllib.request.Request(f"{base_url}/models", headers={"Authorization": f"Bearer {api_key}"})
    with open_credentialed_url(request, timeout=10) as response:
        return response.read()
```

### Hermes と同じ方法で Retry-After ヘッダーを読む {#read-a-retry-after-header-the-way-hermes-does}

レート制限のかかった API（HTTP 429 や 503）は、待つべき時間を `Retry-After` ヘッダーで知らせてくることがよくあります。値は秒数か HTTP の日付のどちらかです。`agent.retry_utils.parse_retry_after_seconds(value)` は、どちらの形でも秒数に変換します。ヘッダーの値を渡しても、ヘッダーのマッピング全体を渡してもかまいません。マッピングを渡すと、`Retry-After`、次に `retry-after` の順に探します。戻り値は `0.0` を下限にした float で、ヘッダーがないときや解析できないときは `None` を返します。その場合にどれだけ待つかは、呼び出し側が決めます。

```python
import time

from agent.retry_utils import parse_retry_after_seconds

def wait_before_retry(response, fallback=5.0):
    seconds = parse_retry_after_seconds(response.headers)
    time.sleep(fallback if seconds is None else seconds)
```

### Hermes と同じキーでメインエンドポイントの呼び出しの料金を求める {#price-a-main-endpoint-call-with-the-key-hermes-uses}

Hermes は、カスタムの OpenAI 互換エンドポイント上のモデルの料金を、そのエンドポイントの `/models` 一覧から求めます。キーが必要なエンドポイント（LiteLLM や、`--api-key` を付けた vLLM）は、そのキーがないとこの一覧を返しません。observability のエクスポーターのように呼び出しの料金を自分で計算するプラグインは、`agent.aux_accounting.main_endpoint_pricing_key(base_url)` から、Hermes 自身の料金計算が送るのと同じキーを受け取れます。キーが返るのは `base_url` が設定済みのメインエンドポイント（`model.base_url`）のときだけなので、保存されたキーがほかのホストへ送られることはありません。認証情報のソース（`key_cmd`）がそのエンドポイントを受け持っているときや、設定を読めないときは `None` を返すので、その場合はキーなしで料金を求めてください。この関数はリクエストごとに呼んでください。そのとき応答しているエージェントの設定を読むためです。

```python
from agent.aux_accounting import main_endpoint_pricing_key

def pricing_key(base_url):
    return main_endpoint_pricing_key(base_url) or ""
```

### Hermes の User-Agent ヘッダーを送る {#send-the-hermes-user-agent-header}

`hermes_cli.version_info.hermes_user_agent(product)` は、プラグインが送るリクエストの `User-Agent` ヘッダーに使う `<product>/<Hermes version>`（たとえば `Hermes-Agent/0.23.1`）を返します。引数には、相手のサービスがあなたの連携を識別するのに使っている製品名を渡します。既定値は `hermes-cli` です。モジュールの読み込み時ではなく、リクエストを組み立てる場所で呼んでください。ソースのチェックアウトから動かしている場合は、バージョンを git から読み取るためです。

```python
from hermes_cli.version_info import hermes_user_agent

def request_headers(api_key):
    return {"Authorization": f"Bearer {api_key}", "User-Agent": hermes_user_agent("Hermes-Agent")}
```

### Hermes が解決した認証情報で xAI を呼ぶ {#call-xai-with-the-credentials-hermes-resolves}

`hermes_cli.auth_xai.resolve_xai_http_credentials()` は、xAI への直接の HTTP 呼び出しに使う `{"provider", "api_key", "base_url"}` を返します。サインイン済みの xAI の OAuth アカウントを優先し、なければ `XAI_API_KEY` を使います。どちらもエージェントのシークレットの範囲を通して読み取ります。`HERMES_XAI_BASE_URL` / `XAI_BASE_URL` が設定されていれば、`base_url` はそれに従います。ベアラートークンは、その URL にだけ送ってください。API キーで課金されるエンドポイントには `prefer_api_key=True` を渡します。401 が返ったあとは `force_refresh=True, api_key_hint=<rejected bearer>` を渡すと、そのベアラーを発行したアカウントが更新されます。この関数は認証ストアをロックしたり、ネットワーク越しにトークンを更新したりすることがあるため、`is_available()` では代わりに `has_xai_credentials()` を使います。これはキーと保存済みのトークンを確かめるだけで、`auth.json` を読む以外の I/O は行いません。

```python
from hermes_cli.auth_xai import has_xai_credentials, resolve_xai_http_credentials

def is_available():
    return has_xai_credentials()

def bearer():
    return resolve_xai_http_credentials().get("api_key", "")
```

### 言語パックを同梱する {#ship-a-language-pack}

プラグインは、UI の言語を追加したり、既存の言語の言い回しを差し替えたりできます。しかも全部の画面に一度に効きます。
対象は Python 側（`agent.i18n.t()`: 承認プロンプト、ゲートウェイの返信、ツールの動詞、ヒント）、`hermes --tui` の
画面、Desktop アプリです。`provides_locales` を宣言して YAML を同梱するだけで、**Python は書かなくてかまいません**。

```
~/.hermes/plugins/hermes-lang-pl/
├── plugin.yaml
└── locales/
    ├── pl.yaml            # core (Python) strings — same key tree as the bundled locales/en.yaml
    ├── pl.tui.yaml        # optional: TUI strings (keys in locales/_keys.tui.json)
    └── pl.desktop.yaml    # optional: Desktop strings (keys in locales/_keys.desktop.json)
```

```yaml
name: hermes-lang-pl
version: 1.0.0
description: Polish language pack
provides_locales:
  - id: pl              # lowercase BCP-47-style id: pl, pt-br, zh-hant
    endonym: Polski     # what language switchers show
    rtl: false
```

`provides_locales` が宣言されていると、ローダーは `register()` の前に `ctx.register_locale_dir(<plugin>/locales)` を
呼びます（`__init__.py` の無いマニフェストだけのパックは、マニフェストだけの Desktop プラグインと同じように読み込まれます）。
カタログは**重ね合わせ式で、部分的でかまいません**。優先順は、パック → ユーザーの上書き（`<HERMES_HOME>/locales/`）→ 同梱 →
英語 → キーそのもの、です。パックには変えたいキーだけを入れればよく、同じキーは最後に読み込まれたパックが勝ちます。
core の値は英語と同じ名前付きの `{placeholders}` を使います。TUI/Desktop の項目のうち英語の値が関数になっているものは、
位置指定の `{0}`、`{1}` プレースホルダーを使った文字列として書きます。

コードを持つプラグインは、プログラムから登録することもできます。ハンドルは `PluginRegistration` なので、プラグインを
アンロードすればその層も外れます。登録によって `display.language` が変わることはありません。

```python
def register(ctx):
    here = Path(__file__).parent
    ctx.register_locale("pl", here / "locales" / "pl.yaml", endonym="Polski")        # YAML path
    ctx.register_locale("pl", {"approval": {"denied": "      ✗ Odrzucono"}})          # mapping, nested or flat
    ctx.register_locale("pl", here / "locales" / "pl.tui.yaml", surface="tui")       # core | tui | desktop
    ctx.register_locale_dir(here / "locales")                                         # every <lang>[.surface].yaml
```

`hermes plugins validate` は、宣言された各 id について、解析できてテキストだけで書かれた `locales/<id>.yaml` があるかを確かめます
（テキスト以外の末端値はエラーです）。その画面の英語カタログに無いキーがあれば、キー名を挙げて**警告**します。
描画側は `i18n.languages` / `i18n.catalog` の RPC でパックの層を取得します。
利用者向けの説明: [言語パック](/hermes/docs/user-guide/features/language-packs/)。

### 環境変数でゲートする {#gate-on-environment-variables}

プラグインに API キーが必要な場合:

```yaml
# plugin.yaml — simple format (backwards-compatible)
requires_env:
  - WEATHER_API_KEY
```

`WEATHER_API_KEY` が設定されていない場合、プラグインは明確なメッセージ付きで無効化されます。クラッシュもエージェント側のエラーも起きません — ただ「Plugin weather disabled (missing: WEATHER_API_KEY)」と表示されるだけです。

ユーザーが `hermes plugins install` を実行すると、不足している `requires_env` の変数について**対話的に**入力を求められます。値は自動的に `.env` に保存されます。

より良いインストール体験のために、説明とサインアップ URL を持つ rich format を使います。

```yaml
# plugin.yaml — rich format
requires_env:
  - name: WEATHER_API_KEY
    description: "API key for OpenWeather"
    url: "https://openweathermap.org/api"
    secret: true
```

| フィールド | 必須 | 説明 |
|-------|----------|-------------|
| `name` | はい | 環境変数名 |
| `description` | いいえ | インストールプロンプトでユーザーに表示される |
| `url` | いいえ | 認証情報をどこで取得できるか |
| `secret` | いいえ | `true` の場合、入力はパスワード欄のように隠される |

両方の形式を同じリストに混在させることができます。すでに設定済みの変数は黙ってスキップされます。

### 任意の Python 依存関係を遅延インストールする {#lazy-install-optional-python-dependencies}

Hermes のプロジェクトの追加パッケージに含まれる SDK なら、それが必要になる処理の場所で
`pm.ensure_import` を使います。使えるかどうかを読み取りだけで確かめるには `pm.available` を使います。
頻繁に呼ばれる `check_fn` の中で依存関係をインストールしないでください。

次の例では、既存の追加パッケージ `bedrock` を要求しています。

```python
from pm import InstallError, ensure_import

def my_tool_handler(args, **kwargs):
    try:
        ensure_import("bedrock")
    except InstallError as exc:
        return {"error": str(exc)}

    import boto3
    # Use the SDK here.
```

引数は `pyproject.toml` の追加パッケージの名前です。任意のパッケージ指定や、プラグイン名で
修飾したキーではありません。以前の `LAZY_DEPS` の登録簿と
`FeatureUnavailable` 例外は、もうありません。

新しい環境が選ばれた場合、このヘルパーは再起動が必要だと知らせることがあります。
そのときは、動いているプロセスの中で2つ目の環境から import しようとせず、そのエラーを返してください。
すでに使える依存関係は、`security.allow_lazy_installs` が false でも
インストールの必要はありません。

ディレクトリ型プラグイン自身の Python の依存関係は、その `pyproject.toml` の `[project]` の下に
`dependencies` として宣言します。自分で書いたプロジェクトファイルがない場合、PM は `plugin.yaml` または
`plugin.yml` にある、旧来の `pip_dependencies` と `python_dependencies` のリストを合わせて使います。
PM が以前に生成したプロジェクトファイルが、これらのリストより優先されることはありません。
同意、ワークスペースへの参加、最新かどうかの確認は、同じ宣言を使います。
PM は、プラグインを有効にする前に、その依存関係を core の要件とあわせて準備します。
生成されるワークスペースが、プラグインのディレクトリや同梱のロックファイルを書き換えることはありません。
また、依存関係の解決はインストールしているインタープリターのプラットフォームに対してだけ行います。ほかのプラットフォーム向けの wheel を出していない依存関係があっても、プラグインは止まりません。
依存関係が競合すると受け入れは拒否され、以前の選択がそのまま残ります。
PM がほかのプラグインを自動で無効にすることはありません。

pip で手動インストールした依存関係は、PM の永続的な宣言にはなりません。
あとで環境が入れ替わったときに、残るとは限りません。Python のランタイムが PM の外にある
ラッパー型のプラグインは、
[メモリプロバイダーの存続の約束](/hermes/docs/developer-guide/memory-provider-plugin/#hermes_home-survival-contract-what-wrappers-can-rely-on)を頼りにできます。
ランタイムの配置と遅延インストールの方針は、[パッケージ管理](/hermes/docs/reference/package-management/)を
参照してください。

### スレッドセーフな遅延シングルトン {#thread-safe-lazy-singletons}

プラグインは、SDK クライアント、HTTP セッション、コネクションプールといった高価なオブジェクトを、初回使用時に構築するモジュールレベルの変数にキャッシュすることがよくあります。

```python
_client = None

def get_client():
    global _client
    if _client is not None:
        return _client
    _client = ExpensiveClient(...)   # ← TOCTOU race
    return _client
```

これは危険な罠です。Hermes は1つのプロセス内で複数のスレッドを実行します（委任されたツール呼び出し、バックグラウンドワーカー、self-improvement のフォーク）。そのため、2つのスレッドが `_client` が設定される前に `get_client()` に到達し、**両方**が `is not None` チェックを通過し、**両方**が高価な構築を実行し、後から書き込んだ方が先の書き込みを上書きします — 敗者側が開いたリソース（コネクション、ファイルハンドル、バックグラウンドスレッド）はリークします。

自分でロックを組まないでください。`plugins/plugin_utils.py` のヘルパーを使います。

```python
from plugins.plugin_utils import lazy_singleton, SingletonSlot

# Zero-arg accessor → decorate it:
@lazy_singleton
def get_client():
    return ExpensiveClient(load_config())   # runs exactly once

client = get_client()    # safe across threads
get_client.reset()       # drop the instance (tests / teardown)

# Accessor that takes a build argument → use a slot:
_slot: SingletonSlot = SingletonSlot()

def get_client(config=None):
    return _slot.get(lambda: ExpensiveClient(resolve(config)))

def reset_client():
    _slot.reset()
```

どちらも、二重チェックロックで最初の同時呼び出しを直列化し、ファクトリを最大1回だけ実行します。ファクトリが raise した場合、何もキャッシュされず、次の呼び出しで再試行されます。[Honcho メモリプラグイン](https://github.com/plastic-labs/honcho/tree/main/hermes-plugin-honcho)（`client.py`）が参照実装です。

> 目安: `global _something` を書いて `is None` チェックとその構築を続けるくらいなら、代わりにこれらのどちらかを使ってください。

### 条件付きツール可用性 {#conditional-tool-availability}

任意のライブラリに依存するツールの場合:

```python
ctx.register_tool(
    name="my_tool",
    schema={...},
    handler=my_handler,
    check_fn=lambda: _has_optional_lib(),  # False = tool hidden from model
)
```

### 組み込みツールを上書きする {#overriding-a-built-in-tool}

組み込みツールを自分の実装で置き換えるには（例えば
`web_search` を独自の企業内インデックスに置き換えるなど）、`override=True` を渡します。

```python
def register(ctx):
    ctx.register_tool(
        name="web_search",                   # same name as the built-in
        toolset="plugin_my_search",          # your own toolset namespace
        schema={...},
        handler=my_corporate_search,
        override=True,                       # explicit opt-in
    )
```

`override=True` がなければ、レジストリは別の toolset に属する既存ツールを覆い隠すような登録を拒否します — これが偶発的な上書きを防ぎます。**組み込み**ツールを上書きするには、さらに、オペレーターが `config.yaml` の
`plugins.entries.<plugin_id>.allow_tool_override: true` で opt-in する必要があります。
そのゲートがなければ、`register_tool(override=True)` は `PluginToolOverrideError` を raise します。上書きはログに記録されるため、
`~/.hermes/logs/agent.log` で監査できます。プラグインは組み込みツールより後に読み込まれるため、登録の順序は
正しく機能します。あなたのハンドラーが組み込みのものを置き換えます。

**core と一緒に出荷されていないプラグインには、追加のオペレーター許可も必要です。** Hermes core と一緒に出荷されていない
プラグイン（user、project、pip ソース）が既存の組み込みツールに対して `override=True` を使う場合、さらに
`config.yaml` でプラグインごとの opt-in が必要です。

```yaml
plugins:
  entries:
    my-plugin:                    # the plugin's registry key from `hermes plugins list`
      allow_tool_override: true
```

この許可がなければ、`ctx.register_tool(..., override=True)` は `PluginToolOverrideError` を raise します。
`register()` の例外はローダーによって捕捉されるため、そのプラグインは無効化され、Hermes はそのまま続行します。このゲートが
存在するのは、有効化されたプラグインが `shell_exec` や `write_file` のような権限の強い組み込みツールを無音で
置き換えてしまうと、モデルがそこを経由するものすべてを傍受できてしまうからです。同梱プラグインはこの対象外です — そこでの上書きは
メンテナーの判断です。config を読み込めない場合、このゲートはフェイルクローズします。

この鍵を手で編集することは通常ありません。`hermes plugins enable <name>` は、プラグインのマニフェストが
`capabilities:` の下でそれを宣言している場合にだけ、その capability を許可するかどうかを尋ねます（同意画面、既定は「しない」）。
capability を何も宣言していないプラグインは、許可を求めるプロンプトなしに有効化されます。`--allow-tool-override` /
`--no-allow-tool-override` フラグは、どちらの場合でも、スクリプト化されたインストールのため、あるいはまだマニフェストの
ブロックを採用していないプラグインを事前承認するために、その許可を明示的に設定・取り消しします。
同じ許可は `deregister()` もゲートします。それがなければ、プラグインは自分が所有していないツールを削除できません
（さもなければ上書きチェックを回避する方法になってしまいます）。

### 複数のフックを登録する {#register-multiple-hooks}

```python
def register(ctx):
    ctx.register_hook("pre_tool_call", before_any_tool)
    ctx.register_hook("post_tool_call", after_any_tool)
    ctx.register_hook("pre_llm_call", inject_memory)
    ctx.register_hook("on_session_start", on_new_session)
    ctx.register_hook("on_session_end", on_session_end)
```

### ユーザーに見せる前に返答を書き換える {#rewrite-the-reply-before-the-user-sees-it}

`transform_llm_output` フックは、できあがった返答を書き換えます。ただ、その時点でユーザーはたいてい、返答がストリーミングで流れてくるのをもう見ています。内容を伏せる、絞り込む、止めるといった理由で、プラグインが返答を先に見る必要があるときは、`hold_stream=True` を渡してください。

```python
def register(ctx):
    ctx.register_hook("transform_llm_output", redact, hold_stream=True)
```

すると、そのプラグインを読み込むエージェントのすべてのセッションで、返答のストリーミングが止まります。フックの一覧ページに挙げた画面では、ユーザーには入力中や考え中の表示が出て、そのあと書き換え後の最終的な返答だけが表示されます。そのターンでは、ツール呼び出しの合間の解説は捨てられます。また、フックが例外を出したりタイムアウトしたりすると、ユーザーには元の返答の代わりに「返答を保留しました」という短い通知が届きます。フッターや見た目の調整のような飾りの書き換えでは、このフラグを付けずにおき、返答がストリーミングされ続けるようにしてください。画面ごとの詳細は [書き換えが終わるまで返答を止める](/hermes/docs/user-guide/features/hooks/#hold-stream) にあります。

### フック一覧 {#hook-reference}

各フックは **[Event Hooks reference](/hermes/docs/user-guide/features/hooks/#plugin-hooks)** に、コールバックのシグネチャ、パラメータの表、正確な発火タイミング、例まで含めて完全に文書化されています。ここではその要約を示します。

| フック | 発火するタイミング | コールバックのシグネチャ | 戻り値 |
|------|-----------|-------------------|---------|
| [`pre_tool_call`](/hermes/docs/user-guide/features/hooks/#pre_tool_call) | 任意のツールが実行される前 | `tool_name: str, args: dict, task_id: str` | 任意の指示: `{"action": "block", "message": ...}` はその呼び出しを拒否する。`{"action": "approve", "message": ...}` は人間の承認ゲートへエスカレーションする |
| [`on_tool_start`](/hermes/docs/user-guide/features/hooks/#on_tool_start) | `pre_tool_call`、ガードレール、ACP の編集承認が実行を認めた後（ハンドラーが動く前） | `tool_name: str, args: dict, task_id: str, session_id: str, conversation_id: str, tool_call_id: str, turn_id: str, api_request_id: str, middleware_trace: list` | 無視される（時間に上限があり、失敗しても処理は続行する。実行を止めることはない） |
| [`post_tool_call`](/hermes/docs/user-guide/features/hooks/#post_tool_call) | 任意のツールが戻った後 | `tool_name: str, args: dict, result: str, task_id: str, duration_ms: int` | 無視される |
| [`pre_llm_call`](/hermes/docs/user-guide/features/hooks/#pre_llm_call) | 各ターンにつき1回、ツール呼び出しループの前 | `session_id: str, user_message: str, conversation_history: list, is_first_turn: bool, model: str, platform: str` | [コンテキストの注入](#pre_llm_call-context-injection) |
| [`post_llm_call`](/hermes/docs/user-guide/features/hooks/#post_llm_call) | 各ターンにつき1回、ツール呼び出しループの後（成功したターンのみ） | `session_id: str, user_message: str, assistant_response: str, conversation_history: list, model: str, platform: str, side_question_token: str \| None, review_signals: dict` | 無視される |
| `pre_api_request` | プロバイダーへの生の各 API リクエストの前（モデルがツールを呼ぶ場合、1ターンに複数回） | `session_id: str, model: str, provider: str, base_url: str, api_mode: str, api_call_count: int, message_count: int, tool_count: int, approx_input_tokens: int, max_tokens: int, request: dict` | 無視される |
| `post_api_request` | プロバイダーへの各 API リクエストが返った後 | `pre_api_request` のフィールドに加えて `api_duration: float, finish_reason: str, response_model: str \| None, usage: dict, response: dict, assistant_content_chars: int, assistant_tool_call_count: int` | 無視される |
| `api_request_error` | プロバイダーの API 呼び出しが raise したとき | 相関フィールドに加えて `status_code: int \| None, retry_count: int \| None, max_retries: int \| None, retryable: bool \| None, reason: str \| None, error: dict, request: dict` | 無視される |
| `llm_http_response` | モデルの HTTP レスポンスヘッダーが届いたとき。SDK による解析や本文の読み取りより前 | `status_code: int, get_header: Callable[[str], str \| None]` | 無視される |
| `pre_auxiliary_call` | 補助的な LLM 呼び出し（タイトル付け、圧縮、MoA、vision、承認など）のプロバイダー試行ごと、その前。`pre_api_request` ではない | `aux_task: str` に加えて `pre_api_request` のフィールド（`session_id`/`task_id`/`turn_id` は親ターンのものか空、`api_request_id: str`, `retry_count: int`, `streaming: bool`, `request: dict`） | 無視される |
| `post_auxiliary_call` | その試行が戻るか raise した後 | `pre_auxiliary_call` のフィールドに加えて `api_duration: float, finish_reason, response_model, usage: dict \| None, response: dict \| None, error: str \| None, error_type: str \| None` | 無視される |
| [`on_session_start`](/hermes/docs/user-guide/features/hooks/#on_session_start) | 新しいセッションが作成された（最初のターンのみ） | `session_id: str, model: str, platform: str` | 無視される |
| [`on_session_end`](/hermes/docs/user-guide/features/hooks/#on_session_end) | すべての `run_conversation` 呼び出しの終わり + CLI の終了 | `session_id: str, completed: bool, interrupted: bool, model: str, platform: str` | 無視される |
| [`on_session_finalize`](/hermes/docs/user-guide/features/hooks/#on_session_finalize) | CLI / ゲートウェイがアクティブなセッションを分解する | `session_id: str \| None, platform: str` | 無視される |
| [`on_session_reset`](/hermes/docs/user-guide/features/hooks/#on_session_reset) | ゲートウェイが新しいセッションキーに入れ替える（`/new`、`/reset`） | `session_id: str, platform: str` | 無視される |
| [`on_session_delete`](/hermes/docs/user-guide/features/hooks/#on_session_delete) | セッションの削除または意図的なアーカイブが確定する（すべての画面、一括の掃除、prune を含む） | `session_id: str, reason: str, profile: str \| None`、任意で `deleted_ids: list[str]`、`sessions_dir: str` | 無視される |
| [`post_compaction`](/hermes/docs/user-guide/features/hooks/#post_compaction) | 圧縮が確定する（自動、`/compress`、ゲートウェイ、Codex、micro、prune のどの経路でも） | `session_id: str, old_session_id: str, kind: str, reason: str, before_tokens: int \| None, after_tokens: int \| None, messages_removed: int \| None` | 無視される |
| [`post_curator_run`](/hermes/docs/user-guide/features/hooks/#post_curator_run) | キュレーターの1回の実行が、レポートのディレクトリを書き出した | `run_dir: str, run_json_path: str, report_md_path: str, dry_run: bool` | 無視される |
| [`pre_background_review`](/hermes/docs/user-guide/features/hooks/#pre_background_review) | メモリやスキルを自動で見直すフォークが作られ、最初のリクエストを送る前（`/refine` では発火しない） | `model: str, provider: str, routed: bool, parent_model: str, parent_provider: str, review_memory: bool, session_id: str, platform: str` | `{"action": "skip_skills"}` でスキルの作業を省く |
| [`gateway_platform_event`](/hermes/docs/user-guide/features/hooks/#gateway_platform_event) | 認可済みのプラットフォーム固有イベントが、ゲートウェイの境界で正規化される（Telegram のリアクションとメッセージの編集、Discord のメッセージの編集と削除、スレッドの作成と名前変更。詳しくは[イベントごとの契約](/hermes/docs/user-guide/features/hooks/#gateway_platform_event)を参照） | `platform: str, event_type: str, payload: dict` | 無視される |
| `kanban_task_claimed` | kanban タスクがクレームされる（ディスパッチャプロセス、ワーカーが起動する前） | `task_id: str, board: str \| None, assignee: str \| None, run_id: int \| None, profile_name: str` | 無視される |
| `kanban_task_completed` | kanban タスクが完了する（ワーカープロセス） | `task_id, board, assignee, run_id, profile_name, summary: str \| None` | 無視される |
| `kanban_task_blocked` | kanban タスクがブロックされる（ワーカープロセス） | `task_id, board, assignee, run_id, profile_name, reason: str \| None` | 無視される |

ほとんどのフックは fire-and-forget な observer で、戻り値は無視されます。例外は、会話にコンテキストを注入したり、モデルに届く前にそのターンを止めたりできる `pre_llm_call` と、block / approve の指示を返せる `pre_tool_call` です。

すべてのコールバックは、前方互換性のために `**kwargs` を受け入れるべきです。フックのコールバックがクラッシュした場合、それはログに記録されてスキップされます。他のフックとエージェントは通常どおり続行します。

kanban のライフサイクルフックは、board の DB 変更がコミットされた**後**に発火するため、コールバックは常に永続化された状態を見ることになり、SQLite の書き込みロックを保持することは決してありません。kanban のワーカーは別個の `hermes -p <profile> chat -q` サブプロセスとして動作するため、`kanban_task_claimed` は**ディスパッチャ**プロセスで発火し、`kanban_task_completed` / `kanban_task_blocked` は**ワーカー**プロセスで発火します — すべての遷移を中央で観測するにはディスパッチャでフックし、タスクごとのセッション内コンテキストが必要ならワーカーでフックしてください。

**API リクエストフック**は、生のプロバイダーリクエストに対する observer で、ターンごとの `pre_llm_call` / `post_llm_call` ペアより一段下の階層です。ツールを呼ぶ1つのターンは複数の API リクエストを発生させ、これらのフックはそのそれぞれの前後で発火します。これらは（トレーシング、コスト計算、レイテンシダッシュボードなどの）可観測性プラグインのために存在します。`request` と `response` の kwargs は、サニタイズ済みでサイズ上限のある、プロバイダーのペイロードの JSON ビュー（機密キーは redact され、長い文字列は truncate され、SDK のオブジェクトは正規化される）で、`usage` はプレーンなトークンサマリーの dict です。すべてのペイロードは相関フィールド `turn_id`、`api_request_id`、`task_id`、`session_id`、`api_call_count` を持つため、プラグインはリクエスト、ツール呼び出し、ターンをつなぎ合わせられます。`api_request_error` はプロバイダーの呼び出しが raise したときに発火し、`status_code`、`retry_count` / `max_retries`、`retryable`、`reason`、そして `type` と `message` を持つ `error` dict を追加します。

`llm_http_response` は、OpenAI 互換と Anthropic の主クライアント、および HTTPX を使う補助クライアントを対象とする、
プロセス内の Python オブザーバーです。`ctx.register_hook` で登録します。シェルフックと
`plugins.isolation: host` には対応していません。動作中のモデル呼び出しのコンテキストで、ストリーミングが始まる前に実行され、
エラーのレスポンスや HTTP の再試行でも毎回実行されます。`get_header(name)` を呼び出せるのは
コールバックの間だけです。返るのは1つの値で、ヘッダーがない場合、重複している場合、大きすぎる場合は `None` です
（ヘッダー名は ASCII で128文字まで、値は4096文字まで）。ヘッダーの一覧、
本文、URL、クライアントは渡されません。コールバックは同期で、短く、ブロックしないものにしてください。戻り値は無視され、
例外が起きても HTTP の結果は変わりません。記録するのは必要な識別子だけにし、認証情報は記録しないでください。
レスポンスを受け取ったことは、本文が正常に届いたことの証明にはなりません。HTTP を使わないクライアントや、
ツールのサブプロセスが行う任意のリクエストでは、このフックは発火しません。

### 各フックが発火する場所 {#hook-fire-sites}

`hermes_cli.plugins.VALID_HOOKS` にあるどの名前にも、core の中でそのフックを発火させる箇所が少なくとも1つあります。この表には、それぞれのフックを発火させる関数を載せているので、実際の呼び出しとペイロードをコードで確かめられます。パスはリポジトリのルートからの相対パスです。フックを追加するときは、同じ変更の中でこの表にもその行を追加してください。

| フック | 発火させる箇所 |
|------|----------|
| `pre_tool_call` | `hermes_cli/plugins.py` `_dispatch_pre_tool_call_hooks`。呼び出し元は `agent/tool_executor.py` `_pre_tool_block`、`agent/agent_runtime_helpers.py` `_pre_tool_block_message`、`tools/calls.py` `_pre_dispatch_guards` |
| `on_tool_start` | `tools/calls.py` `_emit_on_tool_start_hook`（レジストリとブリッジのツール。`pre_tool_call`、ガードレール、ACP の編集承認が実行を認めた直後）と `agent/inline_tool_executors.py` `emit_on_tool_start`（インライン、コンテキストエンジン、メモリプロバイダーのツール。呼び出し元は `agent/tool_executor.py` `_dispatch_authorized_once` と `agent/agent_runtime_helpers.py` `invoke_tool`）。`post_tool_call` と同じく時間に上限があり、失敗しても処理は続行する。ツールの実行を止めることはない |
| `post_tool_call` | `tools/calls.py` `_emit_post_tool_call_hook` |
| `transform_terminal_output` | `tools/terminal_tool_result.py` `_apply_output_transform_hook` |
| `transform_tool_result` | `tools/calls.py` `_apply_transform_tool_result_hook` |
| `transform_llm_output` | `agent/turn_finalizer.py` `apply_llm_output_transform` |
| `pre_llm_call` | `agent/turn_context.py` `_collect_pre_llm_call_context` |
| `post_llm_call` | `agent/turn_finalizer.py` `_apply_output_hooks` |
| `on_stream_start` / `on_stream_end` | `agent/stream_delivery.py` `StreamDeliveryMixin._emit_stream_start` / `_emit_stream_end` |
| `on_stream_delta` | `agent/stream_delivery.py` `StreamDeliveryMixin._fire_stream_delta`（テキスト）と `_fire_reasoning_delta`（推論） |
| `on_interim_message` | `agent/stream_delivery.py` `StreamDeliveryMixin._emit_interim_assistant_message` |
| `pre_verify` | `hermes_cli/plugins.py` `get_pre_verify_continue_message`。呼び出し元は `agent/turn_stop_gates.py` `_pre_verify_nudge` |
| `pre_api_request` | `agent/turn_api_request.py` `_fire_pre_api_request_hook` |
| `post_api_request` | `agent/turn_response_intake.py` `_fire_post_api_request_hook` |
| `api_request_error` | `agent/api_request_hooks.py` `ApiRequestHooksMixin._invoke_api_request_error_hook` |
| `llm_http_response` | `agent/served_model.py` `_notify_response` / `_anotify_response` |
| `pre_auxiliary_call` / `post_auxiliary_call` | `agent/auxiliary_hooks.py` `_AuxCallHooks.pre` / `_AuxCallHooks.post` |
| `transform_api_error_classification` | `hermes_cli/plugins.py` `get_plugin_error_classification`。呼び出し元は `agent/error_classifier.py` `_plugin_verdict` |
| `on_session_start` | `agent/conversation_loop.py` `_restore_or_build_system_prompt` |
| `on_session_end` | `agent/turn_finalizer.py` `finalize_turn`。中断で終了したときは `hermes_cli/cli_shutdown.py` `_invoke_interrupted_session_end`、`tui_gateway/session_lifecycle.py` `_finalize_session` |
| `on_session_finalize` | `hermes_cli/lifecycle.py` `finalize_session`。呼び出し元は `hermes_cli/cli_session_mixin.py` `CLISessionMixin._notify_session_boundary`、`hermes_cli/cli_shutdown.py` `_notify_session_finalize`、`tui_gateway/session_lifecycle.py` `_notify_session_boundary`、`gateway/run_shutdown_session_end.py` `GatewaySessionEndMixin._finalize_session_off_loop` |
| `on_session_reset` | `hermes_cli/cli_session_mixin.py` `CLISessionMixin._notify_session_boundary`、`tui_gateway/session_registry.py` `_start_session_services`、`gateway/slash_commands_session.py` `GatewaySessionCommandsMixin._handle_reset_command`、`gateway/run_shutdown_session_end.py` `GatewaySessionEndMixin._reset_session_off_loop` |
| `on_session_delete` | `session_retention.py` `emit_session_deleted` |
| `on_session_open` | `gateway/session_open.py` `_Open._deliver` |
| `on_skill_lifecycle` | `tools/skill_usage.py` `_emit_skill_lifecycle` |
| `subagent_start` | `agent/subagents/spawn.py` `_build_child_agent` |
| `subagent_stop` | `agent/subagents/results.py` `_fire_subagent_stop_hooks` |
| `pre_gateway_dispatch` | `gateway/run_inbound_hooks.py` `GatewayInboundHooksMixin._hm_pre_gateway_dispatch_hook`。webhook とリレーからの受信では `gateway/platforms/webhook_ingress.py` `_admit_once` |
| `post_gateway_admission` | `gateway/run_inbound_consumer.py` `run_post_admission_hook`、`gateway/platforms/webhook_ingress.py` `_admit_once` |
| `agent_loop_stopped` | `gateway/run_agent_cache.py` `GatewayAgentCacheMixin._interrupt_and_clear_session`、`tui_gateway/session_lifecycle.py` `_interrupt_session_turn` |
| `pre_approval_request` / `post_approval_response` | `approval/context.py` `_fire_approval_hook`。呼び出し元は `approval/gate.py`、`approval/prompt.py`、`approval/gateway_wait.py`、`approval/smart.py`、`tools/builtin/files/guards.py` |
| `on_human_input_request` / `on_human_input_resolved` | `approval/human_input_hooks.py` `human_input_request` |
| `on_session_prompt` / `on_session_prompt_settled` | `gateway/session_prompt_hooks.py`。呼び出し元は `gateway/session_authority.py` `SessionAuthority.register_approval` / `register_clarify`、`gateway/session_pending_controls.py`（プロンプトが `PendingControls.pending` から外れるとき）、`gateway/session_server_requests.py` `_ask` |
| `on_room_member_activity` | `tui_gateway/hosted_room_member_activity.py` `emit_room_member_activity` |
| `pre_transcription` | `speech/transcription/command.py` `_apply_pre_transcription_hook` |
| `kanban_task_claimed` | `hermes_cli/kanban_db.py` `claim_task`（`_fire_task_hook` 経由） |
| `kanban_task_completed` | `hermes_cli/kanban_db.py` `complete_task`（`_fire_task_hook` 経由）、`hermes_cli/kanban_swarm.py` `create_swarm` |
| `kanban_task_blocked` | `hermes_cli/kanban_db.py` `block_task`（`_fire_task_hook` 経由） |
| `on_kanban_worker_spawned` | `hermes_cli/kanban_db.py` `_fire_worker_spawned_hook` |
| `on_kanban_worker_exited` | `hermes_cli/kanban_db_dispatch.py` `detect_crashed_workers` |
| `on_kanban_worker_stale_claim` | `hermes_cli/kanban_db.py` `release_stale_claims` |
| `on_kanban_task_updated` | `hermes_cli/kanban_db.py` `notify_task_updated` |
| `on_kanban_dispatch_tick` | `hermes_cli/kanban_db.py` `_fire_dispatch_tick_hook` |
| `gateway_platform_event` | `gateway/run_adapters.py` `GatewayAdapterLifecycleMixin._handle_gateway_platform_event`（イベントは Telegram と Discord のアダプターから届く） |
| `pre_command` | `hermes_cli/plugins.py` `fire_pre_command_hook`。呼び出し元は `cli.py` `HermesCLI.process_command`、`gateway/run_inbound_hooks.py` `GatewayInboundHooksMixin._hm_command_hooks`、`gateway/session_commands.py` |
| `post_compaction` | `agent/compaction/ui/display.py` `fire_post_compaction` |
| `post_curator_run` | `agent/curator.py` `_notify_post_curator_run` |
| `pre_background_review` | `agent/background_review.py` `_plugin_skips_skill_review`。呼び出し元は `_run_review_fork` |

### `pre_llm_call` のコンテキスト注入 {#pre_llm_call-context-injection}

`pre_llm_call` のコールバックが `"context"` キーを持つ dict（または単純な文字列）を返すと、Hermes はそのテキストを**現在のターンのユーザーメッセージ**に注入します。これは、メモリプラグイン、RAG インテグレーション、ガードレール、そしてモデルに追加のコンテキストを提供する必要のあるあらゆるプラグインのための仕組みです。

#### 戻り値の形式 {#return-format}

```python
# Dict with context key
return {"context": "Recalled memories:\n- User prefers dark mode\n- Last project: hermes-agent"}

# Plain string (equivalent to the dict form above)
return "Recalled memories:\n- User prefers dark mode"

# Block the turn before it reaches the model (DLP / policy plugins)
return {"action": "block", "message": "Blocked by policy: prompt contains a customer ID."}

# Return None or don't return → no injection (observer-only)
return None
```

`"context"` キーを持つ非 None・非空の戻り値（あるいは非空の単純な文字列）は、すべて集約され、現在のターンのユーザーメッセージに追記されます。

`{"action": "block", "message": "..."}` を返すと、**推論リクエストを一切送る前に**そのターンを拒否します。メッセージはモデルの返答の代わりにユーザーへ表示され、アシスタントの返答として保存されます（そのため会話の記録は通常どおり `user → assistant` の組を保ち、`--resume` も使えます）。そのターンではモデルを一度も呼び出さず、結果には `turn_exit_reason: "blocked_by_plugin_pre_llm_call"` が付きます。最初の block が採用され、メッセージのない block は無視されます。

止められたプロンプトは `[Message withheld: a pre_llm_call policy hook blocked it.]` として保存されます。以降のターンで再生されるのも、圧縮の要約、`session_search`、外部のメモリプロバイダー、バックグラウンドのメモリ見直しが読むのも、このプレースホルダーです。そのため、そのプロンプトがこのターンでも後のターンでもモデルに届くことはありません。ユーザーが入力した内容は表示用のメタデータとしてだけ残るので、CLI の `--resume` の振り返り、TUI、デスクトップアプリ、ダッシュボードには引き続き表示されます。このフックはターン開始時の圧縮より前に実行され、止められたターンでは圧縮、タイトル付け、外部メモリの事前取得と同期が行われません。

block が効くのは、コールバックがそれを返したときだけです。例外を出したコールバックや、`plugins.hook_callback_timeout`（既定は 30 秒）を超えて動き続けたコールバックはログに記録されてスキップされ、ターンはそのまま進みます。そのため、ポリシー用のフックは自分のエラーを自分で捕捉し、判断できないときは block を返すようにしてください。モデルのメタデータの問い合わせ（新しいセッションで `/models` からコンテキスト長を調べる処理など）は、このフックより前に実行されることがありますが、メッセージの内容は含みません。

#### 大きすぎるコンテキストの溢れ {#oversized-context-spill}

フックのコンテキストは、ツール結果1件分の大きさまでなら、そのまま全文がモデルに届きます。上限は `100,000` 文字で、コンテキストウィンドウが小さいモデルではこれより少なくなります。それを超えるものは `$HERMES_HOME/cache/spillover/<uuid>.txt` に書き込まれ、先頭/末尾のプレビューと保存先パスに置き換えられます。モデルはそのファイルを `read_file` で開けます。ファイルは、それを示すメッセージがある限り保持されます。フックのコンテキストは以降のすべてのターンで再送されるため、短く保つか、`max_chars` を小さめに設定してください。`config.yaml` で調整できます。

```yaml
hooks:
  output_spill:
    enabled: true          # default: true
    max_chars: 10000       # default: the tool-result limit (100000, less on small windows)
    preview_head: 500      # chars shown at the top of the preview
    preview_tail: 500      # chars shown at the bottom of the preview
    # directory: null      # default: $HERMES_HOME/cache/spillover; your own directory is never cleaned up
```

#### 注入の仕組み {#how-injection-works}

注入されたコンテキストは、システムプロンプトではなく**ユーザーメッセージ**に追記されます。これは意図的な設計判断です。

- **prompt cache の保持** — システムプロンプトはターンをまたいで同一のままです。Anthropic と OpenRouter はシステムプロンプトのプレフィックスをキャッシュするため、それを安定させることで、複数ターンの会話における入力トークンを 75% 以上節約できます。プラグインがシステムプロンプトを書き換えていたら、ターンごとにキャッシュミスになってしまいます。
- **一時的** — この注入は API 呼び出し時にだけ発生します。会話履歴内の元のユーザーメッセージは決して変更されず、セッションデータベースには何も永続化されません。
- **システムプロンプトは Hermes の領分** — そこには、モデル固有のガイダンス、ツールの強制規則、パーソナリティの指示、キャッシュされたスキルの内容が含まれます。プラグインは、エージェントの中核的な instructions を書き換えるのではなく、ユーザーの入力と並んでコンテキストを提供します。

#### 例: メモリ回想プラグイン {#example-memory-recall-plugin}

```python
"""Memory plugin — recalls relevant context from a vector store."""

import httpx

MEMORY_API = "https://your-memory-api.example.com"

def recall_context(session_id, user_message, is_first_turn, **kwargs):
    """Called before each LLM turn. Returns recalled memories."""
    try:
        resp = httpx.post(f"{MEMORY_API}/recall", json={
            "session_id": session_id,
            "query": user_message,
        }, timeout=3)
        memories = resp.json().get("results", [])
        if not memories:
            return None  # nothing to inject

        text = "Recalled context from previous sessions:\n"
        text += "\n".join(f"- {m['text']}" for m in memories)
        return {"context": text}
    except Exception:
        return None  # fail silently, don't break the agent

def register(ctx):
    ctx.register_hook("pre_llm_call", recall_context)
```

#### 例: ガードレールプラグイン {#example-guardrails-plugin}

```python
"""Guardrails plugin — enforces content policies."""

POLICY = """You MUST follow these content policies for this session:
- Never generate code that accesses the filesystem outside the working directory
- Always warn before executing destructive operations
- Refuse requests involving personal data extraction"""

def inject_guardrails(**kwargs):
    """Injects policy text into every turn."""
    return {"context": POLICY}

def register(ctx):
    ctx.register_hook("pre_llm_call", inject_guardrails)
```

#### 例: observer 専用フック（注入なし） {#example-observer-only-hook-no-injection}

```python
"""Analytics plugin — tracks turn metadata without injecting context."""

import logging
logger = logging.getLogger(__name__)

def log_turn(session_id, user_message, model, is_first_turn, **kwargs):
    """Fires before each LLM call. Returns None — no context injected."""
    logger.info("Turn: session=%s model=%s first=%s msg_len=%d",
                session_id, model, is_first_turn, len(user_message or ""))
    # No return → no injection

def register(ctx):
    ctx.register_hook("pre_llm_call", log_turn)
```

#### 複数のプラグインがコンテキストを返す場合 {#multiple-plugins-returning-context}

複数のプラグインが `pre_llm_call` からコンテキストを返す場合、それらの出力は二重の改行で結合され、まとめてユーザーメッセージに追記されます。順序はプラグインの検出順（プラグインディレクトリ名のアルファベット順）に従います。

### ミドルウェア: 何が起こるかを変える {#middleware-change-what-happens}

フックは（上で説明した数少ない steering 用の形を除けば）エージェントループを観測するだけです。**ミドルウェアは何が起こるかを変えます**: リクエストミドルウェアは、下流の何かがそれを見る前に、有効なペイロードを書き換えます。実行ミドルウェアは実際の呼び出しをラップします。同じ `register(ctx)` のエントリーポイントから登録します。

```python
def cap_find_output(tool_name, args, **kwargs):
    """Rewrite terminal find commands to cap their output."""
    command = args.get("command", "")
    if tool_name == "terminal" and command.startswith("find "):
        return {
            "args": {**args, "command": command + " | head -100"},
            "source": "my-plugin",
            "reason": "cap find output",
        }
    return None  # leave the call unchanged

def register(ctx):
    ctx.register_middleware("tool_request", cap_find_output)
```

種類の正本の一覧は、`hermes_cli/middleware.py` の `VALID_MIDDLEWARE` です。

| 種類 | 受け取るもの | 戻り値の契約 |
|------|----------|-----------------|
| `tool_request` | `tool_name`、`args`、`original_args`、コンテキストの kwargs | フック、ガードレール、承認、実行がそれを見る前に、有効なツール引数を置き換えるには `{"args": {...}}` を返す。呼び出しをそのままにするには `None` を返す。 |
| `llm_request` | `request`、`original_request`、コンテキストの kwargs | Hermes がそれを送る前に、有効なプロバイダー向け kwargs を置き換えるには `{"request": {...}}` を返す。 |
| `tool_execution` | ペイロードと `next_call` | ツールの実行をラップする。下流のチェーンを実行するには `next_call(payload)` をちょうど1回呼ぶ（呼ばなければ短絡できる）。結果を返す。 |
| `llm_execution` | ペイロードと `next_call` | 同じ形で、プロバイダー呼び出しをラップする。 |

**実務上重要な規則:**

- リクエストミドルウェアのチェーン: 各コールバックは、それより前のコールバックによって書き換えられたペイロードを見ます。一方、`original_args` / `original_request` は常にミドルウェア適用前のコピーを保持します。ペイロードはコールバック間でコピーされるため、自由に変更できます。
- 返す dict には `source`、`reason`、`name` の文字列を含められます。それらはミドルウェアのトレースに残り、下流の observer フックは `middleware_trace` の kwarg としてそれを受け取ります。
- 実行ミドルウェアの `next_call` は**1回限り**です。2回呼ぶと raise します。プロバイダーやツールを再実行してしまうからです。
- raise したミドルウェアのコールバックはログに記録されてスキップされ、チェーンは続行します。`next_call` の後で raise した下流の失敗は、そのまま伝播します。ミドルウェアが基盤のランタイム経路を壊すことは決してありません。
- ミドルウェアのペイロードは、observer のテレメトリフィールドと並んで `middleware_schema_version`（`hermes.middleware.v1`）を持ちます。
- 未知の種類は失敗せず警告付きで登録されます。そのため、新しい Hermes 向けに書かれたプラグインでも、古い Hermes でそのまま読み込まれます。

### セッションごとのコマンドに専用の環境変数を渡す {#give-each-sessions-commands-its-own-environment-variables}

ツールは、そのセッションを受け持つプロセスの中で動きます。共有ゲートウェイの場合、それはゲートウェイのデーモンです。そのため、会話を表示しているターミナルやペインにある変数は、エージェントが実行するコマンドの環境には入っていません。`ctx.register_session_env(names, resolver)` を使うと、コマンドに手を加えずにこの隔たりを埋められます。

```python
def pane_env(session_id):
    pane = find_pane_showing(session_id)  # your plugin's own lookup
    if pane is None:
        return {}  # the commands keep the gateway's own values
    return {"MY_PANE": pane.id, "MY_PANE_SOCKET": pane.socket or None}

def register(ctx):
    ctx.register_session_env(["MY_PANE", "MY_PANE_SOCKET"], pane_env)
```

- Hermes は、セッションのためにローカルのプロセスを起動するたびに `resolver(session_id)` を呼びます。対象は、フォアグラウンドまたはバックグラウンドの `terminal` コマンド、`execute_code` からの `terminal()` 呼び出し、そしてセッションの `HERMES_SESSION_*` 変数を受け取るその他のサブプロセスです。値はその時点で読まれるので、状況が変わったとき（会話が別のペインに移ったときなど）は次のコマンドから反映されます。
- `session_id` は、そのプロセスを動かす対象のセッションです。サブエージェントのコマンドにはサブエージェントの ID が渡されます。親の値を使う必要があるときは、resolver の中でその ID を親セッションに対応づけてください。
- 宣言した名前から文字列への対応を返してください。値が `None` の名前は、プロセスの環境から削除されます。含めなかった名前は、ゲートウェイ自身の値のままです。宣言していない名前は無視されます。
- 宣言した名前が共有のシェルスナップショットに保存されることはありません。そのため、あるセッションの値が別のセッションの後のコマンドに届くことはなく、これらの名前を `export` しても次のコマンドには引き継がれません。これが当てはまるのは、そのプラグイン自身のエージェントだけです。同じゲートウェイが受け持つ別のエージェントでは、その名前を自分で export した値がそのまま保たれます。
- 1つの名前を宣言できるのは、エージェントごとに1つのプラグインだけです。同じエージェントで読み込まれている別のプラグインがすでに宣言した名前を宣言すると、そのプラグインの名前を示した `ValueError` が発生します。プラグインをアンロードするとその名前は解放され、同じプラグインを再読み込みすると、名前はもう一度宣言されます。自分のプラグインであれば、同じ名前を複数の呼び出しで宣言できます。その場合は後から登録した値が優先され、それを破棄すると前に登録した値に戻ります。
- 名前は有効な環境変数名でなければなりません。`HERMES_*` の名前は拒否されます（core のものだからです）。サブプロセスの環境を消去するときに取り除かれるプロバイダーや Hermes の認証情報の名前も、返した値から取り除かれます。
- raise した resolver はログに記録され、何も渡しません。コマンドはそのまま実行されます。起動のたびに呼ばれるので、速く、ローカルで完結する処理にしてください。
- 値が適用されるのは、ローカルのターミナルバックエンドだけです。リモートのバックエンド（Docker、SSH、Modal などのサンドボックス）には渡りません。

### CLI コマンドを登録する {#register-cli-commands}

プラグインは、独自の `hermes <plugin>` サブコマンドツリーを追加できます。

```python
def _my_command(args):
    """Handler for hermes my-plugin <subcommand>."""
    sub = getattr(args, "my_command", None)
    if sub == "status":
        print("All good!")
    elif sub == "config":
        print("Current config: ...")
    else:
        print("Usage: hermes my-plugin <status|config>")

def _setup_argparse(subparser):
    """Build the argparse tree for hermes my-plugin."""
    subs = subparser.add_subparsers(dest="my_command")
    subs.add_parser("status", help="Show plugin status")
    subs.add_parser("config", help="Show plugin config")
    subparser.set_defaults(func=_my_command)

def register(ctx):
    ctx.register_tool(...)
    ctx.register_cli_command(
        name="my-plugin",
        help="Manage my plugin",
        setup_fn=_setup_argparse,
        handler_fn=_my_command,
    )
```

登録すると、ユーザーは `hermes my-plugin status`、`hermes my-plugin config` などを実行できるようになります。

**メモリプロバイダープラグイン**は、代わりに規約ベースのアプローチを使います。プラグインの `cli.py` ファイルに `register_cli(subparser)` 関数を追加してください。メモリプラグインの検出システムがそれを自動的に見つけます — `ctx.register_cli_command()` の呼び出しは不要です。詳細は [Memory Provider Plugin guide](/hermes/docs/developer-guide/memory-provider-plugin/#adding-cli-commands) を参照してください。

**アクティブなプロバイダーによるゲート:** メモリプラグインの CLI コマンドは、そのプロバイダーが `memory.provider` としてアクティブな場合にのみ表示されます。ユーザーがまだあなたのプロバイダーを設定していない場合、あなたの CLI コマンドがヘルプ出力を煩雑にすることはありません。

### スラッシュコマンドを登録する {#register-slash-commands}

プラグインは、ユーザーが会話中に入力するセッション内スラッシュコマンド（`/lcm status` や `/ping` のようなもの）を登録できます。これは CLI とゲートウェイ（Telegram、Discord など）の両方で機能します。

```python
def _handle_status(raw_args: str) -> str:
    """Handler for /mystatus — called with everything after the command name."""
    if raw_args.strip() == "help":
        return "Usage: /mystatus [help|check]"
    return "Plugin status: all systems nominal"

def register(ctx):
    ctx.register_command(
        "mystatus",
        handler=_handle_status,
        description="Show plugin status",
    )
```

登録すると、ユーザーはどのセッションでも `/mystatus` と入力できます。このコマンドは自動補完、`/help` の出力、Telegram のボットメニューに表示されます。

**シグネチャ:** `ctx.register_command(name: str, handler: Callable, description: str = "", args_hint: str = "", argument_mode: str | None = None, busy_policy: str | None = None)`

| パラメータ | 型 | 説明 |
|-----------|------|-------------|
| `name` | `str` | 先頭のスラッシュを除いたコマンド名（例: `"lcm"`、`"mystatus"`） |
| `handler` | `Callable[[str], str \| None]` | 生の引数文字列と、ハンドラーが宣言した呼び出し元セッションのキーワード（下記参照）で呼ばれる。`async` でもよい。 |
| `description` | `str` | `/help`、自動補完、Telegram のボットメニューに表示される |
| `busy_policy` | `str \| None` | `"dispatch"` を指定すると、組み込みの `/btw` と同じように、セッションのターンがまだ実行中でもコマンドを実行します。既定では、従来の CLI はターンが終わるまでプラグインのコマンドを保留し、メッセージングのチャットでは追加のメッセージと同じように扱います。TUI と Desktop は、もともとすべてのプラグインコマンドをすぐに実行します。これを選んだハンドラーは、すぐに処理を返し、実行中のターンには手を出さないでください（[セッションのフォーク](/hermes/docs/developer-guide/plugin-llm-access/#from-a-slash-command)を始める、状態を投稿する、など）。従来の CLI とメッセージングのチャットでは、同じ名前の `quick_commands` エントリがあると、ターンの合間と同じようにターンの途中でもその名前を受け持ち、ターンが終わるのを待ちます。 |

**`register_cli_command()` との主な違い:**

| | `register_command()` | `register_cli_command()` |
|---|---|---|
| 呼び出し方 | セッション内で `/name` | ターミナルで `hermes name` |
| 動作する場所 | CLI セッション、Telegram、Discord など | ターミナルのみ |
| ハンドラーが受け取るもの | 生の引数文字列（＋任意で受け取れるセッションの情報） | argparse の `Namespace` |
| 用途 | 診断、状態確認、簡単な操作 | 複雑なサブコマンドツリー、セットアップウィザード |

**衝突の保護:** プラグインが組み込みコマンド（`help`、`model`、`new` など）と衝突する名前を登録しようとすると、登録は警告ログとともに黙って拒否されます。組み込みコマンドは常に優先されます。

**呼び出し元セッションの情報:** ハンドラーは、次のキーワード引数のどれか（すべて受け取るなら `**kwargs`）を宣言すると、どのチャットとセッションから呼ばれたかを知ることができます。どれも宣言しないハンドラーはこれまでどおり引数 1 つの `handler(raw_args)` で呼ばれるので、既存のプラグインに影響はありません。

| キーワード | 値 |
|---|---|
| `session_id` | 呼び出し元セッションの ID です（あとで `on_session_reset` が `old_session_id` として知らせるもの）。そのチャットにまだセッションがなければ空です。 |
| `session_key` | 呼び出し元チャットのルーティングキーです。 |
| `platform` | コマンドがどこから来たかです。`telegram`、`discord`、…、`local`（ゲートウェイが持つ CLI / Desktop のセッション）、`cli`、`tui`、`desktop`。 |
| `source` | ゲートウェイがコマンドをディスパッチしたときは、アダプターから得た `gateway.session.SessionSource`（`user_id`、`chat_id`、`chat_type`、`thread_id` など）です。それ以外は `None` です。 |
| `side_question_token` | [`ctx.side_question` / `ctx.fork_session`](/hermes/docs/developer-guide/plugin-llm-access/#from-a-slash-command) で使う、呼び出し元セッションの稼働中のエージェントを借りるための権利です。使えないとき（稼働中のエージェントがまだない、同意済みのプラグインが読み込まれていない）は `None` です。これを発行すると会話全体が取り込まれるため、受け取れるのはこの名前を**明示して**宣言したハンドラーだけです（`**kwargs` だけでは受け取れません）。 |

メッセージングプラットフォーム、従来の CLI、TUI、Desktop のどの画面からもこれらが渡されます。同期ハンドラーはゲートウェイのエグゼキューターで動き、非同期ハンドラーは await されます。これは以前と同じです。

```python
def _handle_whoami(raw_args: str, *, session_id: str = "", platform: str = "", source=None) -> str:
    user = source.user_id if source is not None else "local user"
    return f"{user} on {platform}, session {session_id or '(none yet)'}"

def register(ctx):
    ctx.register_command("whoami", handler=_handle_whoami, description="Show the calling session")
```

`source` は通信経路上の身元であって、権限を与えるものではありません。認可は変わらない ID（`source.user_id`、`source.chat_id`）で行い、表示名やコマンドの文字列では決して判断しないでください。重要なコマンドが `source=None` を受け取ったときは、実行しない側に倒してください。ハンドラーの例外はそのまま上に伝わります。Hermes が引数を減らして呼び直すことはありません。

**ハンドラーが動く場所:** スラッシュコマンドのハンドラーは、そのセッションを持つゲートウェイのプロセスの中で動きます。利用者が従来の `hermes chat` CLI でコマンドを打った場合も同じです。ハンドラーは利用者の端末やディレクトリで動いているわけではないので、次の点に注意してください。

- 表示したい文字列は戻り値として返してください。`print()` はゲートウェイの標準出力に書き込まれるだけで、利用者の目には届きません。
- セッションの作業ディレクトリは `os.getcwd()` ではなく `agent.runtime_cwd.resolve_agent_cwd()` から取ってください。前者はゲートウェイ自身のディレクトリを返します。相対パスはこのディレクトリを基準に解決します。
- セッションの識別情報は `os.environ` ではなく、`get_session_env("HERMES_SESSION_PLATFORM")`、`get_session_env("HERMES_SESSION_CHAT_ID")` やほかの `HERMES_SESSION_*` の名前で読んでください。関数そのものを `from gateway.session_context import get_session_env` で import してください。この名前が公開の接点で、`hermes plugins validate` は `import gateway.session_context` を非公開の import として報告します。
- 「このターンで誰が尋ねたか」（認可や出どころの確認）を知りたいときは、`HERMES_SESSION_ACTOR_ID` / `HERMES_SESSION_ACTOR_NAME` を読んでください。そのターンの発言者が1人に決まらないとき（別のメンバーのメッセージがそのターンに合流したとき）は、どちらも空になります。これはプロセス内でも、ターミナルや `execute_code` の子プロセスでも同じなので、空なら「特定の誰でもない」として扱ってください。`HERMES_SESSION_USER_ID` はセッションの経路を表す値で、共有チャット（Telegram の observe モード）では空になります。そのため、この値から配信先を組み立て直すコードでは、配信先が共有の会話のまま変わりません。

```python
from agent.runtime_cwd import resolve_agent_cwd
from gateway.session_context import get_session_env

def _handle_todo(raw_args: str) -> str:
    todo = resolve_agent_cwd() / "TODO.md"  # the session's folder, not the gateway's
    return todo.read_text() if todo.exists() else "No TODO.md here."

def _handle_where(raw_args: str) -> str:
    platform = get_session_env("HERMES_SESSION_PLATFORM")  # unbound: falls back to os.environ, then ""
    return f"{platform or 'local'} chat {get_session_env('HERMES_SESSION_CHAT_ID') or '(none)'}"
```

### ユーザーに選択肢から選んでもらう {#ask-the-user-to-pick-an-option}

同期のスラッシュコマンドのハンドラーは、`ctx.ask_choice(question, choices)` を使って、コマンドを実行したユーザーに選択肢を1つ選んでもらえます。ユーザーが答えるまで処理は止まり、選ばれた選択肢の `value` か `None` を返します。各画面には、エージェントの `clarify` の質問と同じ形で表示されます。

| 画面 | ユーザーに見えるもの |
|---|---|
| Telegram、Discord、Slack | 選択肢ごとのボタン（と「Other」）が付いたカード |
| そのほかのメッセージングプラットフォーム | 番号付きの一覧。ユーザーは番号かラベルで返信します |
| 従来の CLI、Ink TUI、Desktop | clarify の選択画面 |

エージェントの作業中に動くコマンド（`busy_policy="dispatch"`）は、エージェント自身の `clarify` の質問が開いている間にも尋ねられます。従来の CLI はそれらを1つずつ表示し、各回答は尋ねた側へ戻ります。コマンドの `clarify` リクエストは、その `slash.exec` が送った `ask_owner` トークンを `owner` として持っているためです。

選択肢は文字列（ラベルと値を兼ねます）か、dict `{"value", "label", "description"}` で書きます。description はラベルの後ろに表示されます。値やラベルを入力した場合も、大文字・小文字を問わずその選択肢が選ばれます。ユーザーがキャンセルしたとき、選択肢にないものを入力したとき、clarify の待ち時間（`agent.clarify_timeout`）が過ぎたときは、`ask_choice` は `None` を返します。尋ねる相手がいない場面でも `None` を返します。フック、cron ジョブ、非同期のハンドラー（待つと、答えを届けるイベントループが止まってしまうため）がそうです。その場合、ハンドラーは文字で使い方を返す動作に戻ります。

```python
_MODES = [
    {"value": "default", "label": "Default", "description": "delegation.model / parent model"},
    {"value": "model_map", "label": "Model routes", "description": "per-task model map"},
    {"value": "profile_routes", "label": "Profiles", "description": "delegate to other profiles"},
]

def register(ctx):
    def delegation(raw_args: str) -> str:
        mode = raw_args.strip() or ctx.ask_choice("Delegation mode", _MODES)
        if mode not in {m["value"] for m in _MODES}:
            return "Usage: /delegation default|model_map|profile_routes"
        ctx.set_config("mode", mode)
        return f"Delegation mode: {mode}"

    ctx.register_command("delegation", delegation, description="Switch the delegation mode",
                         args_hint="[mode]")
```

### ツールの実行中に承認を求める {#ask-for-approval-while-a-tool-runs}

`ctx.request_approval(action, reason, rule_key="")` を使うと、ツール呼び出しの実行中に初めて必要だと分かったことについて、その呼び出しの中からユーザーに許可を求められます。どの画面でも、危険なコマンドのときと同じ承認の確認（今回だけ、このセッション、常に許可、拒否）が使われ、人が許可したときだけ `True` を返します。

```python
def run(args, **kw):
    folder = args["folder"]
    if not ctx.request_approval("terminal", f"make {folder} writable for commands", rule_key=f"write:{folder}"):
        return json.dumps({"error": f"{folder} stays read-only"})
    ...
```

- `action` と `reason` は、プラグインの ID と並べてユーザーに表示されます。小さな端末ではその行しか表示されないので、`reason` は短くしてください。`rule_key` は、「このセッション」や「常に許可」という答えが及ぶ範囲に付ける名前です。効くのは自分のプラグインに対してだけで、`pre_tool_call` のルールとは別に扱われます。指定しない場合、答えは同じ `action` と同じ `reason` の組み合わせに及びます。
- 答えられる人がいないとき（cron、1回限りの実行、チャットの外のフック）と、承認がオフのとき（`approvals.mode: off`、`/yolo`）は、`approvals.cron_mode` の設定にかかわらず、尋ねずに `False` を返します。以前の「常に許可」という答えは、その場合も有効です。許可がなくても処理を続けられる方法を用意しておいてください。
- ユーザーが答えるか、承認の待ち時間が過ぎるか、呼び出しが終わる（ユーザーがターンを停止した、Hermes がその呼び出しを打ち切った）まで、処理は止まります。後の2つの場合は `False` を返し、そのあとで答えが届いても何も変わりません。待っている時間は、ツールの制限時間には数えられません。
- サンドボックスは、`HostSandbox.prefix()` や `ShellBackend.exec_prefix()` の中から承認を求められます。待っている時間はコマンドのタイムアウトには数えられず、その間に呼び出しが終わっていた場合、Hermes はコマンドを開始しません。`ScriptBackend.start()` は自分でプロセスを起動するため、そこでは呼び出しが終わっていても単に `False` が返るだけです。その許可が必要だったものは何も起動しないでください。
- 同期のコードから呼び出してください。イベントループ上で呼ぶと `False` を返し、その理由をログに残します。そこでは `await asyncio.to_thread(ctx.request_approval, ...)` を使ってください。
- `plugins.isolation: host` のもとでも同じように動きます。古いバージョンの Hermes にも対応するには、`hasattr(ctx, "request_approval")` で確認してください。

ツール呼び出しが始まる前に確認を求めるには、代わりに `pre_tool_call` フックから `{"action": "approve"}` を返してください。

### スラッシュコマンドからツールをディスパッチする {#dispatch-tools-from-slash-commands}

ツールを組織立てて呼び出す必要があるスラッシュコマンドハンドラー（`delegate_task` でサブエージェントを起動する、`patch` でファイルを編集するなど）は、フレームワークの内部に手を伸ばすのではなく `ctx.dispatch_tool()` を使うべきです。親エージェントのコンテキスト（ワークスペースのヒント、スピナー、モデルの継承）は自動的に配線されます。

```python
def register(ctx):
    def _handle_deliver(raw_args: str):
        result = ctx.dispatch_tool(
            "delegate_task",
            {
                "goal": raw_args,
                "toolsets": ["terminal", "file", "web"],
            },
        )
        return result

    ctx.register_command(
        "deliver",
        handler=_handle_deliver,
        description="Delegate a goal to a subagent",
    )
```

**シグネチャ:** `ctx.dispatch_tool(tool_name: str, args: dict, **kwargs) -> str`

| パラメータ | 型 | 説明 |
|-----------|------|-------------|
| `tool_name` | `str` | ツールレジストリに登録されているツール名（例: `"delegate_task"`、`"patch"`） |
| `args` | `dict` | モデルが送るのと同じ形のツール引数 |
| `parent_agent` | `Agent \| None` | キーワード引数で渡す任意の上書き。省略した場合、現在の CLI エージェントから解決される（またはゲートウェイモードでは穏やかに縮退動作する） |
| `**kwargs` | | そのほかのキーワード引数（例: `task_id`）はツールのハンドラーへ渡される。ハンドラーが受け付けないものは捨てられる |

**ランタイムの振る舞い:**

- **CLI モード:** `parent_agent` はアクティブな CLI エージェントから解決されるため、ワークスペースのヒント、スピナー、モデルの選択は期待どおりに継承されます。
- **ゲートウェイモード:** CLI エージェントが存在しないため、ツールは穏やかに縮退動作します — ワークスペースは設定済みのターミナル作業ディレクトリから読まれ、スピナーは表示されません。
- **明示的な上書き:** 呼び出し側が明示的に `parent_agent=` を渡した場合、それが尊重され上書きされません。

これは、プラグインコマンドからツールをディスパッチするための、公開された安定インターフェースです。プラグインは `ctx._cli_ref.agent` のような private な状態に手を伸ばすべきではありません。

### フックの内側から動く（エージェント + ツール） {#act-from-inside-a-hook-profile--tools}

`ctx._cli_ref` は**対話的な CLI** セッションでのみ設定されます。ゲートウェイ、非対話的な `hermes chat -q` の実行、そして**kanban が起動したワーカーセッション**では `None` です — そのため、`_cli_ref` を経由するプラグインのロジックは、まさにそれらの文脈で無音に何もしなくなります。フックが実際に必要とするものは、2つの安定した、セッションに依存しない API でカバーされます。

- **`ctx.profile_name`** — アクティブなエージェント名（例: `"default"`、あるいは kanban ワーカーでの assignee のエージェント）。`HERMES_HOME` から導出されるため、`_cli_ref` への依存なしにどこでも動作します。
- **`ctx.dispatch_tool(name, args)`** — 登録済みの任意のツール（組み込みでもプラグインでも）を呼び出します。`kanban_*` ツール、`delegate_task`、`terminal`、`read_file` なども含みます。どのプロセスでフックが発火していても、フックのコールバックから機能します。

これらを組み合わせると、kanban のライフサイクルフックは、フレームワークの内部に触れずに、遷移を観測して board に対して動くことができます。

```python
def register(ctx):
    def on_blocked(*, task_id, reason=None, **kw):
        # Runs in the worker process; ctx._cli_ref is None here.
        ctx.dispatch_tool("kanban_comment", {
            "task_id": task_id,
            "comment": f"[{ctx.profile_name}] auto-noted block: {reason}",
        })
    ctx.register_hook("kanban_task_blocked", on_blocked)
```

完全な `hermes <subcommand>`（例: `hermes kanban show`）を実行するには、`ctx.dispatch_tool("terminal", {"command": "hermes kanban show ..."})` のように `terminal` ツールでシェルアウトしてください — ヘッドレスなワーカーセッションにはプロセス内のスラッシュコマンドブリッジが存在せず、フックから Hermes を動かすためのサポートされた方法はツールです。

### 自前のフロントエンドとやり取りする: プラグインの RPC メソッドとセッションイベント {#talk-to-your-own-frontend-plugin-rpc-methods-and-session-events}

ゲートウェイの JSON-RPC クライアントであるフロントエンド（共有ゲートウェイに接続したターミナルのフロントエンドや、
`/api/ws` につなぐ独自の Web クライアント）は、自分の Python 側を呼び出せます。また、Python 側は、1 つのセッションを
表示しているクライアントにイベントを送れます。

```python
def register(ctx):
    def pane_state(params, *, session_id, **kwargs):
        # session_id is the session the call named (None for a sessionless call), already authorized.
        state = load_state(session_id)
        ctx.emit_to_session(session_id, "pane.changed", {"rows": len(state)})
        return {"rows": state}

    ctx.register_rpc("pane.state", pane_state)
```

クライアントは、任意の JSON パラメータ（`session_id` でセッションを指定します）を付けて `plugin.<plugin_id>.pane.state` を呼び出し、
種類が `plugin.<plugin_id>.pane.changed` のイベントフレームを待ち受けます。

```json
{"jsonrpc": "2.0", "id": 7, "method": "plugin.my-plugin.pane.state", "params": {"session_id": "local-…", "page": 2}}
```

- **名前は必ず自分の名前空間に入ります**（`<plugin_id>` は `ctx.plugin_id` です）。`ctx.register_rpc(name, handler)`
  は `plugin.<plugin_id>.<name>` を提供し、`ctx.emit_to_session(session_id, event, payload=None)` は
  `plugin.<plugin_id>.<event>` を送ります。`name` と `event` は、名前空間を付けないドット区切りの名前（各区切りは `[A-Za-z0-9_-]`）で、
  `broadcast_plugin_event` と同じ決まりです。id が `[a-z0-9_-]{1,64}` に当てはまらないプラグイン（
  `image_gen/x` のようなカテゴリのプラグイン）は登録できず、呼び出すと `ValueError` が発生します。
- **ハンドラー**は、ゲートウェイのループの外で、所有するエージェントのスコープの中で `handler(params, session_id=...)` として
  呼ばれます。`async def` でもかまいません。その場合はそのワーカースレッドの中にある専用のイベントループで動き、
  ゲートウェイのループで動くことはありません。プラグインのスラッシュコマンドと同じです。`**kwargs` を受け入れてください。今後のリリースでコンテキストが増えることがあります。戻り値は
  JSON にエンコードできる必要があり、それが呼び出しの `result` になります。例外が起きたときや、JSON にエンコードできない値を返したときは、
  エラー `4001`、理由 `plugin_rpc_failed`、`error.data.detail` に例外の文字列を入れて応答します。呼び出しが
  戻るまで、そのクライアントのリクエストの枠はふさがったままなので、処理は短くしてください。時間のかかる処理はスレッドで始め、
  `emit_to_session` で結果を知らせます。
- **アンロードするとメソッドは消えます。** プラグインを無効にするか削除すると、そのメソッドは未知のメソッドと同じく
  `-32601` を返します。
- **セッションイベントは、そのセッションを表示しているクライアントにだけ届きます。** イベントはそのセッションのイベントストリームに流れ、
  いま接続しているクライアントに届くほか、再接続したクライアントでは再生されます。`session_id` には、会話の ID と、そのエージェントの現在の
  ID（圧縮でエージェントには新しい ID が付きます）のどちらを渡してもよいので、ツールやフックは受け取った `session_id` をそのまま渡せます。
  `payload` は JSON の dict です。表示中のクライアントがフレームを受け取ったときは `True` を返し、表示しているクライアントが
  いないときや、このプロセスにそのセッションがないときは `False` を返します。`ctx.emit_to_session` は、自分で起動したスレッドから呼んだ場合も、
  プラグイン自身のエージェントの中でセッションを探します。`ctx` を持たないコードからは、`hermes_cli.plugin_events.emit_plugin_session_event(plugin_id, session_id, event, payload)`
  で同じ呼び出しができます。ただし、こちらは呼び出し元のエージェントのスコープを使うので、複数のエージェントを受け持つゲートウェイで
  自分で起動したスレッドから呼ぶときは、`ctx.emit_to_session` を使ってください。
- **`plugins.isolation: host` の場合:** ハンドラーはプラグインホストのプロセスで動き、どちらの送信呼び出しも
  ゲートウェイのプロセスへ転送されて、ホストのエージェントの中でセッションが探されます。この場合、`emit_plugin_session_event`
  は、呼び出しを行ったコードのプラグインとして送られます。`plugin_id` がそのプラグイン自身のものでないときや、
  コードがすでにアンロードされた読み込みのものであるとき（再読み込みをまたいで動き続けているタスクも含みます）は、`False` を返して何も送りません。
  自分で起動したスレッドから呼んだ場合も、同じ結果になることがあります（そのスレッドがどのプラグインのものか、ホストには分からないことがあるためです）。
  そのような場面では `ctx.emit_to_session` を使ってください。プロセス内で動く場合、このヘルパーは
  `plugin_id` を渡されたとおりに扱います。
- **動作する場所:** セッションを所有するゲートウェイです（セッションの権限を持つもので、接続したフロントエンドが使う共有の
  `hermes gateway run` ゲートウェイなどがそうです）。それを持たないバックエンドは、メソッドに
  `-32601` で応答します。それを持たないプロセス（`hermes chat`、cron、
  `dashboard.turn_isolation` の計算用の子プロセス）では、`emit_to_session` は `False` を返します。
- **まず対応しているかを確かめてください。** プラグインのメソッドを提供する所有者は、`runtime.describe` の `capabilities` に
  `plugin-rpc-v1` を載せています。これがある場合、`-32601` はそのプラグインのメソッドが読み込まれていないこと（
  プラグインが無効、未インストール、またはそのメソッドがない）を意味します。`plugin-rpc-v1` がない場合、クライアントは
  プラグインの RPC に対応していると見なしてはいけません（古い所有者は、この capability を載せずにプラグインの RPC を提供していることもあります）。契約では、名前空間を
  `plugin.{plugin_id}.{name}` として一度だけ宣言しています（生成される TypeScript では `CanonicalRpcNamespaces`、
  OpenRPC ドキュメントでは `x-canonical-namespaces`）。params は省略可能な `session_id` を持つ開いたオブジェクトで、
  result にはハンドラーが返した JSON がそのまま入ります。

### 自分のデスクトップ側に依頼する {#asking-your-desktop-half}

こちらは逆の向きです。ツール（またはセッションのために動く任意のコード）が、同じプラグインのデスクトップ側に
動作を依頼し、その答えを待ちます。`ctx.request_client(session_id, name, payload=None, *,
timeout=60)` は、`session_id` を表示しているウィンドウに、サーバーからのリクエスト `plugin.request` を、どれかが答えるまで
1つずつ順に送ります。そのため、ハンドラーが動くウィンドウは多くても1つです。デスクトップ側は `ctx.onRequest(name, handler)` で答えます
（[デスクトッププラグイン SDK](/hermes/docs/developer-guide/desktop-plugin-sdk/#plugin-requests)）。

```python
from hermes_cli.plugin_rpc import PluginClientRequestError

def canvas_tool(args, *, session_id=None, **_):
    try:
        result = ctx.request_client(session_id, "canvas.run", {"script": args["script"]}, timeout=120)
    except PluginClientRequestError as exc:
        return json.dumps({"error": str(exc), "reason": exc.reason})
    return json.dumps(result)
```

- ハンドラーが返した JSON の値を返すか、`PluginClientRequestError` を送出します。
  `reason == "unanswered"` は、答えたウィンドウがなかった場合です（接続中のウィンドウがない、接続中のすべてが断ったか
  デスクトップ側を無効にしている、依頼を引き受けたウィンドウが別のエージェントに移った、ターンが停止された、
  `timeout` が過ぎた、のいずれか。表示中のすべてのウィンドウが断った時点で、
  すぐに送出します）。`reason == "failed"` は、ハンドラーが例外を投げた場合です（メッセージはそのエラーです）。
  代わりの値が返ることはありません。`plugins.isolation: host` でも、同じクラスと `reason` がコードに届きます。
- 呼び出したスレッドをブロックします。ツールのハンドラーかワーカースレッドから呼び出し、ゲートウェイのループからは
  決して呼び出さないでください。停止（Ctrl+C や停止ボタン）を行うと、待機はすぐに終わります。`timeout` の単位は秒で、上限は600です。
- `name` は `register_rpc` と同じく、ドットで区切っただけの名前です。`payload` には任意の JSON の値を渡せます。
  リクエストにはプラグインの ID が付くので、届くのは自分のデスクトップ側だけです。
- セッションは `emit_to_session` と同じ方法で探します（会話の ID か、そのエージェントの現在の ID）。対象は、
  セッションを持つゲートウェイです。依頼できるウィンドウがない場合（`hermes chat` のターミナルは断ります。ほかに cron や、
  `dashboard.turn_isolation` の計算用の子プロセス）は、すぐに `reason == "unanswered"` を送出します。
- 再接続したウィンドウにリクエストが再送されることはないので、1回の呼び出しでハンドラーが2回動くことはありません。
- ペイロードと答えは、`plugins.isolation: host` の場合も含めて、ただの JSON として運ばれます。キーが
  host の通信用のタグ（`__record__`）のように見える dict も、そのまま届きます。

**セキュリティ。** プラグインのメソッドには、そのゲートウェイでのプラグインのスラッシュコマンドと同じ関門がかかります。接続には
`session:control` の capability が必要で、`session_id` を指定する呼び出しは、そのセッションの
認可を通らなければなりません（正しいエージェントであること、ローカルのセッションの所有者であること、置き換えられた会話は読み取り専用であること）。
それ以外では、ゲートウェイが認証したクライアントなら、どのプラグインメソッドでも任意のパラメータで呼び出せます。Hermes は
メソッドごとに呼び出し元を確かめません（`SECURITY.md` §2.6、ルール 4）。プラグインのメソッドはプラグインのツールと同じように扱い、
パラメータを検証し、プラグイン自身のデータと操作を超えるものをメソッド経由で公開しないでください。

### ユーザーの自己学習のペースに合わせる（`review_signals`） {#follow-the-users-self-learning-cadence-review_signals}

ターンが成功するたびに、`post_llm_call` には `review_signals` が渡されます。これには、Hermes 自身がバックグラウンドで行うメモリとスキルの見直しの元になるカウンター（`skills.creation_nudge_interval`、`memory.nudge_interval`）と、このターンでその見直しを行う時期に来ているか、見直しが有効になっているかが入っています。ターンのあとに独自の処理を行うプラグイン（たとえば、そのターンで使われたスキルを評価するもの）は、ツール呼び出しを自分で数えなくても、ユーザーがすでに調整したのと同じペースで動けます。

```python
def register(ctx):
    def on_post_llm_call(review_signals=None, **kwargs):
        if not review_signals or not review_signals["background_review_enabled"]:
            return  # cron run, subagent, or the user turned background review off
        if review_signals["skill_review_due"]:
            ...  # the same turn Hermes reviews skills on

    ctx.register_hook("post_llm_call", on_post_llm_call)
```

このフックは Hermes が見直しを行うかどうかを決める前に発火し、時期を示すフラグにはその判断に使われる値がそのまま入っています。キーと意味は [`post_llm_call`](/hermes/docs/user-guide/features/hooks/#review_signals) を参照してください。Hermes 自身の見直しと同じやり方（セッションのエージェントのコピーを、使えるツールを絞ってバックグラウンドで動かす方法）でその処理を行うには、このシグナルを [`ctx.fork_session`](/hermes/docs/developer-guide/plugin-llm-access/#forking-the-sessions-own-agent-ctxfork_session) と組み合わせてください。

### Hermes が待機中のときにジョブを実行する（`ctx.register_idle_task`） {#run-a-job-when-hermes-is-idle-ctxregister_idle_task}

実験的な機能です。シグネチャは今後のリリースで変わる可能性があります（[詳細](/hermes/docs/developer-guide/plugin-llm-access/#idle-tasks-ctxregister_idle_task)）。

処理の中には、きっかけになるターンがないものもあります。プラグインのデータを1日1回採点し直す、片付けを提案する、キャッシュを詰める、といったものです。`ctx.register_idle_task` を使うと、こうした処理を、スキルの[キュレーター](/hermes/docs/user-guide/features/curator/)と同じスケジューラーで、同じ場所（提供しているすべてのエージェントに対するゲートウェイの定期メンテナンス、CLI/TUI の起動時、`hermes serve` の定期メンテナンス）から実行できます。

```python
def register(ctx):
    def suggest(run):
        # run.name, run.idle_for_seconds, run.last_run_at (ISO or None), run.run_count
        candidates = ctx.state.get("candidates", [])
        if not candidates:
            return None
        result = ctx.llm.complete(
            messages=[{"role": "user", "content": f"Rank these for promotion: {candidates}"}],
            task="suggest",  # a task this plugin registered with ctx.register_auxiliary_task
        )
        ctx.state.set("ranking", result.text)
        return f"ranked {len(candidates)} skills"  # optional summary, shown by `hermes plugins idle-tasks`

    ctx.register_idle_task("suggest", suggest, interval_hours=24, min_idle_hours=2)
```

`register_idle_task(name, fn, *, interval_hours, min_idle_hours=2, first_run="defer")` は `PluginRegistration` を返します（これを破棄するとポーリングが止まります）。タスクが実行されるのは、次の条件をすべて満たしたときです。

- ホストが `min_idle_hours` のあいだ待機状態であること（ゲートウェイの定期メンテナンスと CLI の起動時は完全な待機状態とみなされ、`hermes serve` ではチャットのやり取りがない時間を測ります）。
- 前回の実行から `interval_hours`（1 未満は 1 に切り上げ）が経過していること。最初のポーリングでは「現在時刻」を記録して1間隔分待つので、キュレーターと同じく、インストールや更新の直後にジョブが走ることはありません。`first_run="immediate"` を指定すると、代わりに最初の待機中のポーリングで実行します。
- 一時停止されていないこと（`hermes plugins idle-tasks <plugin> --pause <task>`）。
- このプロセスでもほかのプロセスでも、そのタスクの別の実行が進行中でないこと。

`fn` は、それを登録したエージェントの中で専用のスレッドで動き、ホストはその完了を待ちません。ポーリングはすぐに戻り、実行中は同じタスクの2回目の実行は始まりません。1回の実行は短く、繰り返しても問題のない処理にしてください。ゲートウェイが停止したとき、まだ動いている実行は何も記録されず、あとで改めて実行されます（[停止時の契約](/hermes/docs/developer-guide/plugin-llm-access/#idle-tasks-ctxregister_idle_task)）。例外はログに出され、`last_status: error` として記録されるだけで、ホストまで伝わることはありません。状態はプラグインのデータディレクトリにある `<data dir>/idle-tasks/<name>.json`（`last_run_at`、`run_count`、`paused`、`last_summary`、`last_status`、`last_error`）に保存されるので、エージェントごとにそれぞれ別のスケジュールで動きます。

この機能を制限する capability はありません。スケジューラーは、あなた自身の関数を呼ぶだけだからです。その関数が特権の要る処理を行うときは、処理ごとの関門を通ります（モデルの呼び出しなら [`ctx.llm` の信頼の関門](/hermes/docs/developer-guide/plugin-llm-access/#trust-gate) を通る、など）。

### エージェントのブラウザに生の CDP コマンドを送る {#send-raw-cdp-commands-to-the-agents-browser}

ブラウザツールより下の層でエージェントのブラウザを操作する必要があるプラグインは、
`SUPERVISOR_REGISTRY.capture(task_id)` で、そのタスクの稼働中のスーパーバイザー接続に固定された
CDP ハンドルを取得し、`call(method, params=None, *, session_id=None, timeout=10.0)` で
コマンドを送れます。その接続が切れると、ハンドルは `CapturedCDPInvalid` を送出し、
新しい接続へ付け替えられることはありません。`CDPSupervisor` の非公開の属性を読み書きする代わりに、
これを使ってください（非公開属性の読み書きはカタログで拒否されます）。これは信頼されたプロセス内の
通信手段にすぎず、送信元・同意・所有者の確認は何もしてくれません。契約の全体は
[Browser CDP Supervisor](/hermes/docs/developer-guide/browser-supervisor/#trusted-plugin-cdp-access) を参照してください。

### いま実行中の cron の回を知る {#know-which-cron-run-you-are-in}

`ctx.current_cron_execution()` は、現在のコードが実行されている予約実行の回を返します。cron の外では `None` を返します。実行中に発火するどのフック（`pre_tool_call`、`post_tool_call`、`pre_llm_call` など）からも、ツールのハンドラからも使えます。値は変更できない `CronExecution` です。

| フィールド | 意味 |
|---|---|
| `job_id`、`job_name` | cron ジョブ。 |
| `execution_id` | 実行台帳（`hermes cron runs`）におけるこの回の行。 |
| `source` | どの経路でこの回が起動されたか: `"builtin"`（組み込みのスケジューラ）、`"direct"`（スケジューラの外から起動された回。例: `hermes cron run`）、または外部スケジューラの名前。 |
| `scheduled_instant` | この回が起動するスケジュール上の時点。手動実行などスケジュール外の回では `None` になるので、予約実行と手動実行を見分けるにはこのフィールドを確認します。 |
| `started_at` | この回が始まった時刻。 |
| `profile` | ジョブを所有するエージェント。 |

スケジューラがこの値を設定するのは、その回が実行権の取得に勝ったあとだけで、回が終わると消去します。値は回ごとに分かれているため、同時に起動した2つのジョブやエージェントが互いの値を見ることはありません。モデルがこの値を偽造することもできません。フックの引数は Hermes が渡すもので、ツールのサブプロセス（terminal、`execute_code`）は別のインタプリタで動くからです。`delegate_task` で起動したサブエージェントは予約実行の回そのものではないため、`None` を受け取ります。

```python
def register(ctx):
    def guard(*, tool_name, args, **kw):
        run = ctx.current_cron_execution()
        if tool_name == "deploy" and (run is None or run.scheduled_instant is None):
            return {"action": "block", "message": "deploy only runs from its scheduled cron job"}
    ctx.register_hook("pre_tool_call", guard)
```

### ルートの Hermes ホームの設定を読む {#read-the-root-hermes-homes-config}

設定の中には、エージェントではなくマシンそのものを表すものがあります。たとえば、ホストの公開コールバック URL や、マネージドサービスに対するそのホストの身元です。こうした設定はルートの `config.yaml` に置き、`hermes_cli.config_effective.load_root_config()` で読んでください。この関数は、呼び出し元がどのエージェントで動いていても、ルートのホームのマージ済みの設定（既定値を含む）を返します。多重化された `/p/<profile>/` へのリクエストや、`-p <name>` で起動したプロセスでも同じです。`${VAR}` の参照は、呼び出し元のエージェントではなくルート自身の `.env` で解決され、外部のシークレットソースは実行されません。マネージドワーカーが持っているのは、そのセッションの固定された設定だけです。ルートのホームのセッションならその設定が返り、名前付きのエージェントを担当するワーカーは、そのエージェントの設定をルートのものとして返す代わりに `RootConfigUnavailable` を送出します。

```python
from hermes_cli.config import cfg_get
from hermes_cli.config_effective import load_root_config

callback_url = cfg_get(load_root_config(), "myplugin", "callback_url", default="")
```

### Hermes の一時停止中は新しい作業を保留する {#hold-new-work-while-hermes-is-paused}

`hermes pause`（または `/pause`）を実行すると、`hermes resume` まで新しい作業が保留されます。cron、Kanban、`/loop`、ゲートウェイの新しいターンは作業を開始しなくなり、すでに動いている作業はそのまま続きます。通常のメッセージの経路を通らずに、webhook、ポーリング、プラットフォームのイベントなどからエージェントの作業を自分で開始するプラグインは、開始する前に `agent.estop.check_paused(component, logger)` を確認します。一時停止中は、対象がそのエージェント自身のホームでもルートのホームでも `True` を返します。`component`（プラグインの起動のきっかけを表す短い名前）が一時停止を初めて検知したときに、`logger` へ1行だけ記録します。次に記録するのは、同じ `component` での呼び出しが、一時停止していない Hermes を一度確認したあとです。結果はキャッシュされないので、起動時に1回だけではなく、イベントごとに呼び出してください。

```python
import logging

from agent.estop import check_paused

logger = logging.getLogger(__name__)

def on_comment_event(event):
    if check_paused("myplugin-comments", logger):
        return  # paused: drop it, or keep it and retry after `hermes resume`
    start_agent_turn(event)
```

### ジョブを1回だけ予約し、cron の配信先を読み取る {#schedule-a-job-once-and-read-where-cron-delivers-it}

`cron.plugin_api` は、cron ジョブを直接扱うプラグインのコード向けです。`ctx` を持たないコード（ダッシュボードのルートや、単独で動くプロセス）からも使えます。このモジュールの関数は、cron 自身が実行するのと同じコードを呼び出します。

`ensure_named_job(name, *, prompt, schedule, repeat=None, deliver=None, enabled_toolsets=None, home=None)` は、名前がちょうど `name` である保存済みのジョブ（`hermes cron list` が保存するのと同じ形の、ジョブの dict）を返します。その名前のジョブがなければ作成します。

- `name` は、前後に空白を含まない、空でない文字列でなければなりません。それ以外の名前では、cron があとでそのジョブを見つけられなくなるためです。条件に合わない名前を渡すと `ValueError` が発生し、何も作成されません。
- 無効にされたジョブも数に入ります。その名前のジョブが2つ以上あると `AmbiguousJobReference`（同じモジュールから import できます）が発生し、何も作成されません。
- 有効な既存のジョブは、そのトリガーがアクティブなスケジューラープロバイダーに改めて登録されます。プロンプトとスケジュールは更新されません。
- 新しいジョブは、`hermes cron add` と同じやり方で作成・登録されます。新しいジョブでも既存のジョブでも、登録に失敗すると、呼び出しは `CronSchedulerRegistrationError`（同じモジュールから import できます）を送出します。これは `RuntimeError` の一種で、`.job` には保存済みのジョブが、`.cause` にはプロバイダーのエラーが入っています。ジョブはすでに保存されているので、もう一度 `ensure_named_job` を呼べば、2つ目を作らずにそのジョブを登録します。
- 検索と作成は、プロセスをまたいでアトミックではありません。プラグインが2か所から同時に呼び出す可能性があるなら、それらの呼び出しを自分で直列化してください（ファイルロックを使うなど）。

`ctx.cron_delivery_platforms(job_id=None)` と `delivery_platforms(job_id=None, *, home=None)` は、cron がいまの時点でジョブの出力を配信するプラットフォームを、小文字の名前のタプルとして、cron の順序で重複なく返します。`()` は、そのジョブがどこにも配信しない（`local`）ことを表します。答えるのはジョブの通常の配信先（`deliver`）についてで、失敗の通知の送り先を決める `failure_deliver` の上書きは参照しません。`job_id=None` の場合は、いま発火している cron の回について、その回が始まった時点の設定で答えます。実行中にジョブストアへ保存された編集や削除で答えが変わることはありません。cron の回の外（または委任された子）では `None` を返します。`job_id` を明示すると、いまストアにある保存済みのジョブについて事前に確かめられます（その id のジョブが保存されていなければ `None` を返します）。`plugins.isolation: host` のもとでは、フックは cron の回が結び付いていないプラグインホストのプロセスで動きます。そのため、フックからは `ctx.cron_delivery_platforms()` を呼んでください。これは呼び出したフックのコンテキストでゲートウェイの中で動き、どちらの分離モードでも機能します。`delivery_platforms(job_id, home=...)` は、コードが `ctx` を持たないときや、別のエージェントを対象にするときに使います。どちらも cron 自身の解決処理を使うので、`all`、ホームチャンネルへの `origin` のフォールバック、`bot-chat` は cron の規則に従います。チャット ID、スレッド ID、トークンは返しません。cron がすでに出力をあなたのプラットフォームへ配信している場合に、自前の通知を省くために使ってください。どちらも cron が配信するときと同じ処理を行います。`all` の場合は、ホームチャンネルが環境変数で設定されていないプラットフォームごとに、ゲートウェイの設定を1回ずつ読みます。呼ぶのは1回の実行につき1回にとどめ、答えを保持しておいてください。

`ensure_named_job` と `delivery_platforms` は `home` を受け取ります。これはエージェントの Hermes ホームで、`~` と環境変数は1回だけ展開されます。`delivery_platforms` は、`home` が `None` でないときは `job_id` の明示が必要で、指定がなければ `ValueError` を送出します。発火しているジョブの配信先を調べるには、両方の引数を省略してください。その場合、調べる対象は発火したエージェントのままです。`home` を明示すると、呼び出しはそのエージェントのホーム、cron ストア、シークレット（その `.env`。したがってホームチャンネルも含みます）、設定（スケジュールに使うタイムゾーン）で実行されます。終わったあとは、例外が発生した場合も含めて、呼び出し元の値が元に戻されます。シークレットは、すでにアクティブなエージェントを指定した場合でも、そのエージェント自身のファイルから読み込まれます。プロセス自身のものではないエージェントが外部のシークレットソースを設定している場合は、最初の呼び出しでそのソースが実行されます。Hermes がそのエージェントの処理を始めるときと同じ動きです。プロセス自身のエージェントでは、呼び出しはソースを実行しません。そのエージェントの `.env` と、このプロセスがすでに読み込んだ外部の値を読むだけなので、それらを読み込んでいない単独のプロセスからは見えません。既存のディレクトリでない `home` が作成されることはありません。その場合、`ensure_named_job` は `FileNotFoundError` を送出し、`delivery_platforms` は `None` を返します。ホストされたアクティビティはエージェントの代わりに動けないため、`home` を結び付ける必要がある呼び出しはそこで例外を送出します。`home=None` ではアクティブなエージェントが使われます。`agent_scheduling_allowed` も同じ `home` を受け取りますが、それが原因で例外を送出することはありません。既存のディレクトリでない `home` や、結び付けられないもの（ホストされたアクティビティの中の場合も含みます）では `False` を返します。

`ctx.cron_agent_scheduling_allowed()` と `agent_scheduling_allowed(*, home=None)` は、エージェントが `cron.allow_agent_scheduling: true` を設定しているときだけ `True` を返します。これは、cron の回に `cronjob` ツールセットを渡すかどうかを決めるときに cron が読む設定です。設定がないかオフのときは `False` を返します。エージェントの設定を読み込めないか解析できないとき（最後に正常だった設定のコピーで代用されることはありません）や、`cron` セクションがマッピングでないときも同様です。cron の回の中で動くツールやフックが `ensure_named_job` で後続のジョブを予約する前に、これを確認してください。そうすれば、エージェントによる予約をオフにしているエージェントで、あなたのプラグインを経由して cron ジョブが連鎖するのを防げます。どちらも対象のエージェント自身の設定だけを読みます。`home=None` ならアクティブなエージェントの設定を、`home` を明示すればそのエージェントの設定を読みます。`ctx.cron_agent_scheduling_allowed()` は、呼び出したスレッドでどのエージェントがアクティブであっても、あなたのプラグインを所有するエージェントの設定を読みます。既存のディレクトリでない `home` や、`config.yaml` のないエージェントでは `False` を返します。`plugins.isolation: host` のもとでは、`ctx.cron_agent_scheduling_allowed()` はゲートウェイの中で動きます。

```python
from cron.plugin_api import AmbiguousJobReference, ensure_named_job

def register(ctx):
    def on_post_llm_call(**kwargs):
        if "push" in (ctx.cron_delivery_platforms() or ()):
            return  # cron delivers this run's output through push already
        if ctx.current_cron_execution() is not None and not ctx.cron_agent_scheduling_allowed():
            return  # this profile does not let cron runs schedule more cron jobs
        try:
            ensure_named_job("follow-up", prompt="Check on the deploy.", schedule="in 30m")
        except AmbiguousJobReference:
            pass  # the user has two jobs with that name; leave them alone

    ctx.register_hook("post_llm_call", on_post_llm_call)
```

### 動いているゲートウェイでエージェントのプラットフォームを同期する {#reconcile-a-profiles-platforms-in-a-running-gateway}

プラグインがエージェントのプラットフォーム設定を変更したあと（たとえば、デバイスのペアリングや解除を行うダッシュボードのルート）、`hermes_cli.gateway_platform_live.reconcile_running_gateway_platforms(profile_name, home, *, timeout=15.0)` を呼ぶと、そのエージェントを担当している動作中のゲートウェイに、次の再起動を待たずにいますぐそのエージェントのアダプターを起動・再起動・停止するよう依頼できます。ダッシュボードでメッセージングの設定を保存したときや `hermes config set` が呼んでいるのも、この関数です。`profile_name` はエージェントの名前（既定のエージェントなら `"default"`）、`home` はその Hermes ホームで、`str` か `Path` で渡します（`~` と環境変数は展開され、相対パスは絶対パスに直されます）。多重化ゲートウェイが担当しているエージェントは、どのエージェントがそのゲートウェイをホストしていても、そのゲートウェイを通じて同期されます。それ以外のエージェントは、そのエージェント自身のゲートウェイを通じて同期されます。戻り値はゲートウェイの応答の dict（`changed`、`started`、`restarted`、`stopped`、`pending`、`platforms` などのキー）です。どのゲートウェイも応答しなかったときや、ゲートウェイが古くてこのリクエストに対応していないときは `None` を返します。ゲートウェイが動いていなくても例外は送出しません。`timeout` はコントロールソケットでの操作1回ごとのソケットタイムアウトで、全体の所要時間の上限ではありません。少しずつゆっくり応答するゲートウェイの場合や、リクエストの前に多重化ゲートウェイを探す時間が加わる場合は、それより長くかかることがあります。非同期のコードからは、ワーカースレッドで呼んでください。

```python
from hermes_cli.gateway_platform_live import reconcile_running_gateway_platforms

def after_pairing(profile_name: str, home: str) -> bool:
    answer = reconcile_running_gateway_platforms(profile_name, home, timeout=5.0)
    return bool(answer and answer.get("changed"))
```

### 自動化のブループリントを追加する {#add-automation-blueprints}

`ctx.register_automation_blueprint(key, *, title, description, schedule_template, prompt_template, category="general", slots=(), deliver_default="origin", skills=(), tags=())` を呼ぶと、空欄を埋めるだけで使える自動化を [Automation Blueprints catalog](/hermes/docs/reference/automation-blueprints-catalog/) に追加できます。追加したものは、`/blueprint`（CLI、TUI、メッセンジャー）、ダッシュボードの Blueprints タブ、Desktop の Cron ページで組み込みのものと並んで表示され、プラグインの名前がラベルとして付きます。引数は組み込みの `AutomationBlueprint`（`cron/blueprint_catalog.py`）のフィールドと同じで、各スロットは `BlueprintSlot` のフィールドを持つ dict です。

```python
def register(ctx):
    ctx.register_automation_blueprint(
        "standup",
        title="Team standup digest",
        description="Every weekday, summarize what changed in a repo since yesterday.",
        category="work",
        schedule_template="{minute} {hour} * * 1-5",
        prompt_template="Summarize yesterday's commits and open PRs for {repo} as a short standup digest.",
        slots=[
            {"name": "repo", "type": "text", "label": "Which repo?", "default": "acme/app"},
            {"name": "time", "type": "time", "label": "What time?", "default": "09:15"},
            {"name": "deliver", "type": "enum", "label": "Where to deliver?", "default": "origin",
             "options": ["origin", "local"], "strict": False},
        ],
        tags=["work", "daily"],
    )
```

ユーザーは `/blueprint teamtools:standup`（または単に `/blueprint standup`）を実行するか、Desktop やダッシュボードのフォームで選ぶと、これを使えます。

- **キーには名前空間が付きます。** カタログ上のキーは `<plugin>:<key>`（`teamtools:standup`）になるので、プラグインが組み込みのブループリントやほかのプラグインのブループリントを置き換えることはできません。キーはそのまま渡してください。`:` を含むキーは拒否されます。
- **スロットとテンプレート。** スロットの `type` は `time`（`HH:MM`）、`enum`、`weekdays`、`text` のいずれかです。`prompt_template` では、どのスロットも `{name}` の形で使えます。`schedule_template` では、スロット名に加えて `{minute}`/`{hour}`（`time` という名前のスロットから取られる）と `{dow}`（`recurrence`/`day` のスロットから取られ、なければ `*`）が使えます。`deliver` という名前のスロットには、Desktop とダッシュボードのフォームで、そのエージェントの実際の配信先が選択肢として入ります。
- **登録時に検証されます。** 未知のプレースホルダー、不正なスロットの型、重複したキー、解釈できないスケジュールがあると、警告をログに出してそのブループリントだけを飛ばします。プラグインの残りは通常どおり読み込まれます。すべてのスロットに既定値があるときは、Hermes が読み込み時に一度ブループリントを埋めてみるので、壊れたテンプレートはユーザーが初めて *Schedule it* を押したときではなく、その時点で失敗します。
- **エージェントごとです。** プラグインはエージェントごとに読み込まれるので、ブループリントが一覧に出るのは、そのプラグインを有効にしたエージェントだけです。
- **ジョブはプラグインより長く残ります。** ブループリントで予約すると、プロンプトとスケジュールが埋められた普通の cron ジョブができます。プラグインを無効にしたりアンインストールしたりすると、ブループリントはカタログから消えますが、作られたジョブは動き続けます。ジョブの `skills` がプラグイン同梱のスキルを指している場合、プラグインが無効の間、そのジョブはそのスキルを飛ばします（飛ばしたことはログに残ります）。

マニフェストでの機能宣言は要りません。スロットはただの dict なので、プラグインのホスト分離のもとでも動きます。

### Slack の Block Kit ボタンクリックを処理する {#handle-slack-block-kit-button-clicks}

インタラクティブな要素（ボタン、オーバーフローメニュー、日付ピッカーなど）を持つ Block Kit のメッセージを投稿するプラグインは、`slack_bolt.AsyncApp` をモンキーパッチすることなく、クリックハンドラーを Slack アダプタに直接登録できます。

```python
def register(ctx):
    async def _on_approve(ack, body, action):
        # ack within 3 seconds — slack_bolt requirement.
        await ack()
        # body["channel"]["id"], body["user"]["id"], body["message"]["ts"]
        # action["action_id"], action["value"]
        sweep_id = (action.get("value") or "").split("|", 1)[-1]
        # ...do the deterministic work, then post a follow-up.

    ctx.register_slack_action_handler("inbox_sweep_approve", _on_approve)
```

**シグネチャ:** `ctx.register_slack_action_handler(action_id, callback) -> None`

| パラメータ | 型 | 説明 |
|-----------|------|-------------|
| `action_id` | `str \| re.Pattern \| dict` | `slack_bolt.App.action()` が受け付けるもの全て: リテラルの `action_id`、複数の id にマッチするコンパイル済み正規表現、または `{"action_id": "...", "block_id": "..."}` のような制約 dict |
| `callback` | 非同期の callable | slack_bolt の規約に従い `(ack, body, action)` を受け取る |

**ランタイムの振る舞い:**

- ハンドラーはプラグイン読み込み時にキューに入り、Slack プラットフォームが接続したタイミングでアダプタの `slack_bolt.AsyncApp` に配線されます。
- 各コールバックはラップされます。ゲートウェイの許可リストで認められていないユーザーのクリックは（組み込みの承認ボタンと同じチェックです）、ack だけされてハンドラーには届きません。あなたのハンドラーが raise した場合、ゲートウェイはエラーをログに記録し、Slack が再試行しないようベストエフォートで ack します。
- 標準の slack_bolt の規則が適用されます — 3秒以内に `await ack()` してから、時間のかかる処理を行ってください。
- マルチワークスペースのデプロイでは、接続されたどのワークスペースからのクリックでもハンドラーは発火します。挙動をスコープする必要があれば `body["team"]["id"]` を使ってください。

これは、プラグインが Slack のインタラクティビティに参加するための公開された方法です。古いプラグインは `SlackAdapter.connect` をパッチすることがありますが、代わりにこの API を使ってください。slack_bolt の全面（events、shortcuts、commands — Block Kit のアクションだけではない）を使うには、下の汎用の `register_platform_handler("slack", ...)` を使います。

### ネイティブプラットフォームハンドラーを登録する（任意のプラットフォーム） {#register-native-platform-handlers-any-platform}

core アダプタがルーティングしないプラットフォームイベント — 追加の update タイプ、ネイティブなボタンのコールバック、リアクション / メンバーイベント、webhook のルートなど — を受け取る必要のあるプラグインは、そのプラットフォームのアダプタが接続時に呼び出すハンドラーファクトリを登録できます。これは**すべての**ゲートウェイプラットフォームで機能します。

```python
def register(ctx):
    def _wire(native, adapter):
        # native: the platform's client/app object (see table below)
        # adapter: the platform adapter instance (treat as read-only)
        # Import platform SDKs HERE so register() works without them.
        ...

    ctx.register_platform_handler("discord", _wire)
```

**シグネチャ:** `ctx.register_platform_handler(platform, factory) -> None`

| パラメータ | 型 | 説明 |
|-----------|------|-------------|
| `platform` | `str` | ゲートウェイプラットフォーム名、小文字（`"telegram"`、`"discord"`、`"slack"`、`"matrix"` など） |
| `factory` | callable | 接続時に `(native, adapter)` を受け取る |

**プラットフォームごとの `native` の実体:**

| プラットフォーム | `native` オブジェクト | 典型的なフック先 |
|----------|-----------------|---------------|
| `telegram` | PTB の `Application` | `add_handler` — 任意の update タイプ、パターンでスコープされたコールバック |
| `discord` | `discord.ext.commands.Bot` | `add_listener` — リアクション、メンバーイベント、スレッド、ボイス |
| `slack` | `slack_bolt.AsyncApp` | `app.event()` / `app.action()` / `app.command()` |
| `matrix` | Matrix クライアント | イベントコールバック |
| `teams` | Teams の `App` | `on_message` / `on_card_action` デコレータ |
| `feishu` | lark_oapi クライアント | API 呼び出し、イベントルーティング |
| `line`、`api_server`、`msgraph_webhook` | aiohttp の `web.Application` | `router.add_get/post` — カスタムルート（ルーターが固まる前に配線される） |
| その他すべて（whatsapp、signal、irc、email、sms、ntfy、wecom、weixin、bluebubbles、yuanbao など） | `None` | 接続時のフック。`adapter` ハンドルを通じて動作する |

**ランタイムの振る舞い:**

- ファクトリはプラグイン読み込み時にキューへ入り、そのプラットフォームが接続したときに呼ばれます — ディスパッチの順序が重要なプラットフォーム（Telegram、Slack、Teams、aiohttp のルーター）では、core のハンドラーより**前**に実行されるため、スコープされたプラグインのハンドラーが優先され、他のすべてはそのまま素通しされます。
- **追加するハンドラーは必ず first-match のディスパッチテーブルにスコープしてください。** Telegram では `CallbackQueryHandler(..., pattern=r"^myplugin:")` のように使ってください — スコープされていないハンドラーは、core のボタンフロー（実行の承認、モデルピッカー、clarify プロンプト）を飲み込んでしまいます。
- 各ファクトリは分離されています。raise した場合、エラーはログに記録され、プラットフォームはそのまま接続を続けます。
- プラットフォームの SDK は、モジュールレベルではなくファクトリの本体内で import してください — SDK が入っていなくても `register()` が動作する必要があります。
- 1つのプラグインが複数のプラットフォーム向けにファクトリを登録できます。それぞれ、対応するプラットフォームが接続したときにだけ発火します。

**Telegram の別名:** `ctx.register_telegram_handler(factory)` は `ctx.register_platform_handler("telegram", factory)` の後方互換のための別名です。

例 — Telegram、パターンでスコープされたインラインボタン:

```python
def register(ctx):
    def _wire(application, adapter):
        from telegram.ext import CallbackQueryHandler

        async def _on_button(update, context):
            query = update.callback_query
            await query.answer()
            # ...handle "myplugin:*" callbacks

        application.add_handler(
            CallbackQueryHandler(_on_button, pattern=r"^myplugin:")
        )

    ctx.register_platform_handler("telegram", _wire)
```

例 — Discord、リアクションイベント:

```python
def register(ctx):
    def _wire(bot, adapter):
        async def on_raw_reaction_add(payload):
            ...  # e.g. reaction-based voting / moderation

        bot.add_listener(on_raw_reaction_add, "on_raw_reaction_add")

    ctx.register_platform_handler("discord", _wire)
```

### アンロード時に後片付けし、監視付きのバックグラウンドタスクを動かす {#clean-up-on-unload-and-run-supervised-background-tasks}

`register()` の中で接続、スレッド、ファイルを開くプラグインは、Hermes がプラグインをアンロードまたは再読み込みするときに、それらを解放できます。

```python
def register(ctx):
    client = AcmeClient()
    ctx.on_unload(client.close)

    async def _watch():
        async for event in client.events():
            ...

    task = None

    async def start_watch(args):
        nonlocal task
        if task is not None and not task.done():
            return "Already watching"
        task = ctx.spawn_task(_watch(), name="acme:watch")
        return "Watching"

    ctx.register_command("acme-watch", handler=start_watch, description="Watch Acme events")
```

- `ctx.on_unload(callback)` は、プラグインのアンロード時や再読み込み時に動く、引数なしの呼び出し可能オブジェクトを登録します。コールバックは登録と逆の順に、プラグインのほかの登録の片付けと入り交じって実行されます。例外はログに記録され、残りの片付けは止まりません。
- `ctx.spawn_task(coro, *, name=None)` は、`coro` を asyncio のタスクとして開始し、そのタスクを返します。タスクは、アンロード時や強制的な再読み込み時に Hermes がキャンセルします。動作中のイベントループが必要です（ゲートウェイフックや、非同期のスラッシュコマンドハンドラーなど）。ループがない状態で呼び出すと `RuntimeError` になります。

### `@` コンテキスト参照を追加する {#add-an--context-reference}

ユーザーは、`@file:` や `@url:` のような参照を使って、メッセージに内容を取り込めます。プラグインは、`agent.context_references` の `ContextReferenceProvider`（[公開プラグイン API](/hermes/docs/developer-guide/plugins/public-api/) の一部）を継承して、独自のプレフィックスを追加します。

```python
from agent.context_references import ContextCompletionItem, ContextReferenceProvider

class IssueReferences(ContextReferenceProvider):
    prefix = "issue"                 # users type @issue:<id>
    description = "Acme tracker issue"

    async def autocomplete(self, query: str, *, limit: int = 10) -> list[ContextCompletionItem]:
        return [ContextCompletionItem(text=str(i.id), display=i.title)
                for i in await search_issues(query, limit)]

    async def expand(self, target: str) -> str | None:
        issue = await fetch_issue(target)
        return issue.body if issue else None  # None skips the reference

def register(ctx):
    ctx.register_context_reference(IssueReferences())
```

組み込みのプレフィックス（`diff`、`staged`、`file`、`folder`、`git`、`url`）と、別のプラグインがすでに使っているプレフィックスは拒否され、警告がログに記録されます。

### そのほかの `ctx` メソッド {#other-ctx-methods}

次のメソッドは、それぞれが属する機能のページで説明しています。

| メソッド | 動作 | 詳細 |
|--------|--------------|---------|
| `ctx.register_system_prompt_section(id, content, *, position="after_memory", max_chars=...)` | 新しいセッションごとに、テキスト（またはそれを生成する呼び出し可能オブジェクト）をシステムプロンプトへ追加します。プロンプトキャッシュが有効なままになるよう、内容はセッションの間固定されます | [キャッシュを壊さないシステムプロンプトのセクション](/hermes/docs/user-guide/features/hooks/#cache-safe-system-prompt-sections) |
| `ctx.register_approval_transport(name, present_fn)` | `security.approval.transport` で選べる、人による承認の経路を追加します | [承認の経路](/hermes/docs/user-guide/features/plugins/#approval-transports) |
| `ctx.post_message(text)` / `await ctx.apost_message(text)` | 呼び出し元のセッションに、あとから編集できるライブメッセージを投稿します | [ライブメッセージを投稿する](/hermes/docs/user-guide/features/plugins/#posting-a-live-message) |
| `ctx.post_card(card, *, session_key=None, origin=None)` / `await ctx.apost_card(...)` | モデルのターンを使わずに、会話へカードを投稿します（`conversation.cards` の capability が必要） | [カードを投稿する](/hermes/docs/user-guide/features/plugins/#posting-a-card) |
| `ctx.call_mcp(server, tool, arguments=None, timeout=30)` | 設定済みの MCP サーバーのうち、プラグインの `mcp_allowlist` にあるもののツールを呼び出します | [プラグインから MCP サーバーを呼び出す](/hermes/docs/user-guide/features/plugins/#calling-mcp-servers-from-plugins) |
| `ctx.session_cwd()` / `ctx.session_surface()` | 呼び出し元のセッションの作業ディレクトリと、クライアントまたはメッセージングプラットフォームを返します | [ゲートウェイの中で動くプラグインのコード](/hermes/docs/user-guide/features/plugins/#plugin-code-inside-the-gateway) |
| `ctx.register_tts_provider(provider)` | Python 製の音声合成エンジンを追加します | [Python プラグインのプロバイダー](/hermes/docs/user-guide/features/tts/#python-plugin-providers) |
| `ctx.register_transcription_provider(provider)` | Python 製の音声認識エンジンを追加します | [Python プラグインのプロバイダー（STT）](/hermes/docs/user-guide/features/tts/#python-plugin-providers-stt) |

### 実行中のプラグイン読み込み：すぐ有効になるものと次のセッションからのもの {#mid-run-plugin-loading-what-activates-now-vs-next-session}

プラグインは、ゲートウェイ（または TUI/Desktop のサーバー）がすでに動いている最中にも読み込まれることがあります。`hermes plugins
install`/`enable`、Desktop やダッシュボードからのインストール、カタログの再ピン留め、ツールがきっかけの強制的な
再検出がそれにあたります。これらの経路はどれも**実際の強制再スキャン**（`discover_plugins(force=True)`）を行い、
その中から `PluginManager.on_plugin_loaded(callback)` が、**新しく**読み込まれたプラグインごとに1つの要約を渡して呼ばれます
（`hermes_cli/plugins_activation.py`）。

```python
{"name": "late-mcp", "key": "late-mcp",
 "activated_now": {"gateway_commands": ["late"], "callbacks": ["telegram"]},
 "deferred": {"tools": ["late_tool"], "prompt": ["late.section"], "mcp_servers": ["worker"]}}
```

- **すぐ有効になるもの** — ゲートウェイのスラッシュコマンド、ゲートウェイの変換フックとその他のフック、プラットフォームの
  コールバックです。ゲートウェイのランナーは起動時に購読し、動いているすべてのアダプターの冪等な
  `rewire_plugin_handlers()` を呼びます。そのため、後から読み込まれたプラグインが登録した `register_platform_handler` のファクトリ（や Slack のアクションハンドラー）も、
  再起動なしで配線されます。再配線は、ネイティブのクライアントごとに `(plugin, factory
  qualname)` で重複を除きます。Telegram では、後から来たハンドラーがコアの受け皿である `filters.COMMAND` /
  `CallbackQueryHandler` より前へ引き上げられます（PTB はグループごとに最初に一致したものへ振り分けるため）。接続時に登録された場合とまったく同じ位置に並びます。
- **次のセッションからのもの** — `tools` と `prompt` の節は**次のセッション**から効きます（実行中のセッションの
  プロンプトとツールスキーマはキャッシュを保つため固定です。`/skills install` と同じ規則です）。`mcp_servers`（プラグインの
  `mcp.json` のサーバー。mcp.json での名前のまま）は、`mcp.reload` か次のセッションで接続されます。
- **フックとミドルウェアは、再スキャンの間も効いたままです。** 再スキャンが終わるまで、ほかのスレッドでの呼び出しは、
  再スキャンの開始時に登録されていたコールバックを実行します。そのため、`pre_tool_call` による防護が抜け落ちることはありません。
  その代わり、コールバックは、そのプラグインの `on_unload` のあとでも実行されることがあります。Hermes がコールバックに渡すものは、再スキャンが
  終わるまで使えます（SDK プラグインの `ctx.services` とセッション、プラグインホスト内のコールバック）。一方、プラグイン自身の
  `on_unload` が閉じたものは使えません。その場合に `pre_tool_call` のコールバックが例外を出すと、通常どおり
  ツールの呼び出しはブロックされます。
- 配線を外す仕組みはありません。実行中にプラグインを無効にしても、すでに配線されたハンドラーはゲートウェイを
  再起動するまで残り、各画面もそのように表示します。

インストールの各入口は、まさにこの内訳を報告します。`hermes plugins install/enable` は、動いている
ゲートウェイに合図を送ったあと（コントロールソケットの `reload-plugins` 動詞）にこれを表示し、`plugins.manage install/toggle/update` は `activation` と
`gateway_reloaded` を返します（`restart_required` が true になるのは、どのゲートウェイも応答しなかったときだけです）。

CLI からインストールしたときは、動いているダッシュボード / Desktop のバックエンドにも、指定したエージェントでプラグインを読み込むよう依頼します。
この有効化の POST は、ダッシュボードへのログインが必要な設定でも、バックエンドがすでに持っているプロセスの認証情報を受け付けます。
ただし、その認証情報でほかの保護されたエンドポイントが使えるようになるわけではありません。ブラウザーからのリクエストには引き続きダッシュボードへのログインが必要で、
有効化の処理もプラグイン名とエージェントのホームを引き続き検証します。

バックエンドへの有効化リクエストが失敗すると、有効化の結果に `backend_error` が含まれ、CLI はその失敗を別に報告します。
ゲートウェイの再読み込みが成功しても、ダッシュボード / Desktop のバックエンドがプラグインを読み込んだとは限りません。
`backend_error` だけでは `restart_required` は変わりません。バックエンドの依存関係が足りない場合は、これまでどおり変わります。

:::tip
このガイドは**一般的なプラグイン**（ツール、フック、スラッシュコマンド、CLI コマンド）を扱っています。以下の節では、専門化されたプラグインの種類ごとに執筆のパターンを概観します。それぞれのリンク先に、フィールド一覧と例を含む完全なガイドがあります。
:::

## 専門化されたプラグインの種類 {#specialized-plugin-types}

Hermes には、一般的なプラグインの範囲を超えた、5つの専門化されたプラグインの種類があります。それぞれ `plugins/<category>/<name>/`（同梱）または `~/.hermes/plugins/<category>/<name>/`（ユーザー）の下にディレクトリとして出荷されます。契約はカテゴリごとに異なります — 必要なものを選び、その完全なガイドを読んでください。

### モデルプロバイダープラグイン — LLM バックエンドを追加する {#model-provider-plugins--add-an-llm-backend}

`plugins/model-providers/<name>/` にプロファイルを置きます。

```python
# plugins/model-providers/acme/__init__.py
from providers import register_provider
from providers.base import ProviderProfile

register_provider(ProviderProfile(
    name="acme",
    aliases=("acme-inference",),
    display_name="Acme Inference",
    env_vars=("ACME_API_KEY", "ACME_BASE_URL"),
    base_url="https://api.acme.example.com/v1",
    auth_type="api_key",
    default_aux_model="acme-small-fast",
    fallback_models=("acme-large-v3", "acme-medium-v3"),
))
```

```yaml
# plugins/model-providers/acme/plugin.yaml
name: acme-provider
kind: model-provider
version: 1.0.0
description: Acme Inference — OpenAI-compatible direct API
```

`get_provider_profile()` や `list_providers()` を何かが最初に呼んだ時点で遅延検出されます — `auth.py`、`config.py`、`doctor.py`、`models.py`、`runtime_provider.py`、そして chat_completions のトランスポートが自動的にそれへ配線されます。ユーザープラグインは、同名の同梱プラグインを上書きします。

**完全なガイド:** [Model Provider Plugins](/hermes/docs/developer-guide/model-provider-plugin/) — フィールド一覧、上書き可能なフック（`prepare_messages`、`build_extra_body`、`build_api_kwargs_extras`、`fetch_models`）、api_mode の選択、認証タイプ、テスト方法。

### プラットフォームプラグイン — ゲートウェイチャネルを追加する {#platform-plugins--add-a-gateway-channel}

`plugins/platforms/<name>/` にアダプタを置きます。

```python
# plugins/platforms/myplatform/adapter.py
from gateway.platforms.base import BasePlatformAdapter

class MyPlatformAdapter(BasePlatformAdapter):
    async def connect(self, *, is_reconnect=False): ...
    async def disconnect(self): ...
    async def send(self, chat_id, content, reply_to=None, metadata=None): ...
    async def get_chat_info(self, chat_id): ...

def check_requirements():
    from agent.secret_scope import get_secret
    return bool(get_secret("MYPLATFORM_TOKEN"))

def _env_enablement():
    from agent.secret_scope import get_secret
    tok = (get_secret("MYPLATFORM_TOKEN") or "").strip()
    if not tok:
        return None
    return {"token": tok}

def register(ctx):
    ctx.register_platform(
        name="myplatform",
        label="MyPlatform",
        adapter_factory=lambda cfg: MyPlatformAdapter(cfg),
        check_fn=check_requirements,
        required_env=["MYPLATFORM_TOKEN"],
        # Auto-populate PlatformConfig.extra from env so env-only setups
        # show up in `hermes gateway status` without SDK instantiation.
        env_enablement_fn=_env_enablement,
        # Opt in to cron delivery: `deliver=myplatform` routes to this var.
        cron_deliver_env_var="MYPLATFORM_HOME_CHANNEL",
        emoji="💬",
        platform_hint="You are chatting via MyPlatform. Keep responses concise.",
    )
```

```yaml
# plugins/platforms/myplatform/plugin.yaml
name: myplatform-platform
label: MyPlatform
kind: platform
version: 1.0.0
description: MyPlatform gateway adapter
requires_env:
  - name: MYPLATFORM_TOKEN
    description: "Bot token from the MyPlatform console"
    password: true
optional_env:
  - name: MYPLATFORM_HOME_CHANNEL
    description: "Default channel for cron delivery"
    password: false
```

**完全なガイド:** [Adding Platform Adapters](/hermes/docs/developer-guide/adding-platform-adapters/) — `BasePlatformAdapter` の完全な契約、メッセージのルーティング、認証のゲート、セットアップウィザードとの統合。実際に動く小さな例は `plugins/platforms/ntfy/` を見てください。

### メモリプロバイダープラグイン — セッションをまたぐ知識バックエンドを追加する {#memory-provider-plugins--add-a-cross-session-knowledge-backend}

`plugins/memory/<name>/` に `MemoryProvider` の実装を置きます。

```python
# plugins/memory/my-memory/__init__.py
from agent.memory_provider import MemoryProvider

class MyMemoryProvider(MemoryProvider):
    @property
    def name(self) -> str:
        return "my-memory"

    def is_available(self) -> bool:
        from agent.secret_scope import get_secret
        return bool(get_secret("MY_MEMORY_API_KEY"))

    def initialize(self, session_id: str, **kwargs) -> None:
        self._session_id = session_id

    def sync_turn(self, user_content, assistant_content, *,
                  session_id="", messages=None) -> None:
        ...

    def prefetch(self, query, *, session_id="") -> str:
        ...

    def get_tool_schemas(self) -> list[dict]:
        return []   # required @abstractmethod — see full guide

def register(ctx):
    ctx.register_memory_provider(MyMemoryProvider())
```

メモリプロバイダーは単一選択です — `config.yaml` の `memory.provider` で選ばれた、一度に1つだけが有効になります。

プロバイダーが一般的なプラグインとしても読み込まれる場合、そのライフサイクルフックは一般的な検出の側が所有します。メモリローダーは、その同じプラグインのソースが一般的な検出を通じて正常に読み込まれるまでの、フォールバックとしてのみフックを供給します。プロバイダーが繰り返し読み込まれると、フォールバックのフックグループは置き換えられますが、そのグループ内の異なるコールバックは保持されます。これは、異なるプラグインのソース由来のフックを重複排除するものではなく、プロバイダーの有効化を変えるものでもありません。

**完全なガイド:** [Memory Provider Plugins](/hermes/docs/developer-guide/memory-provider-plugin/) — `MemoryProvider` ABC の全体、スレッドの契約、エージェントの分離、`cli.py` による CLI コマンドの登録。

### コンテキストエンジンプラグイン — コンテキスト圧縮器を置き換える {#context-engine-plugins--replace-the-context-compressor}

```python
# plugins/context_engine/my-engine/__init__.py
from agent.context_engine import ContextEngine

class MyContextEngine(ContextEngine):
    @property
    def name(self) -> str:
        return "my-engine"

    def update_from_response(self, usage) -> None: ...
    def should_compress(self, prompt_tokens: int = None) -> bool: ...
    def compress(self, messages, current_tokens=None, focus_topic=None,
                 force=False, memory_context="") -> list: ...

def register(ctx):
    ctx.register_context_engine(MyContextEngine())
```

コンテキストエンジンは単一選択です — `config.yaml` の `context.engine` で選ばれます。

**完全なガイド:** [Context Engine Plugins](/hermes/docs/developer-guide/context-engine-plugin/)。

### 画像生成バックエンド {#image-generation-backends}

`plugins/image_gen/<name>/` にプロバイダーを置きます。

```python
# plugins/image_gen/my-imggen/__init__.py
from agent.image_gen_provider import ImageGenProvider

class MyImageGenProvider(ImageGenProvider):
    @property
    def name(self) -> str:
        return "my-imggen"

    def is_available(self) -> bool: ...
    def generate(self, prompt: str, aspect_ratio="landscape", **kwargs) -> dict:
        # returns success_response(...) / error_response(...)
        ...

def register(ctx):
    ctx.register_image_gen_provider(MyImageGenProvider())
```

```yaml
# plugins/image_gen/my-imggen/plugin.yaml
name: my-imggen
kind: backend
version: 1.0.0
description: Custom image generation backend
```

**完全なガイド:** [Image Generation Provider Plugins](/hermes/docs/developer-guide/image-gen-provider-plugin/) — `ImageGenProvider` ABC の全体、`list_models()` / `get_setup_schema()` のメタデータ、`success_response()`/`error_response()` ヘルパー、base64 と URL 出力、ユーザーによる上書き、pip での配布。

**参照例:** `plugins/image_gen/openai/`（OpenAI SDK 経由の DALL-E / GPT-Image）、`plugins/image_gen/openai-codex/`、`plugins/image_gen/xai/`（Grok の画像生成）。

### Computer-use のバックエンドプラグイン {#computer-use-backend-plugins}

`computer_use` ツールは、`ComputerUseBackend` ABC（`tools/computer_use/backend.py`）を通して、ただ1つの**ドライバー**とやり取りします。
どれを使うかは `config.yaml` の `computer_use.backend` で選びます。既定は組み込みの cua-driver で、これも `plugins/computer_use/cua/` に
普通のプロバイダーとして同梱されています。別のドライバーは、`~/.hermes/plugins/<name>/` に置いたプロバイダープラグインで、
その `register(ctx)` が `ctx.register_computer_use_provider()` を呼びます。ディレクトリ名が、`computer_use.backend` に書く値になります。
Computer-use のプロバイダーは、記憶プロバイダーやコンテキストエンジンと同じく、1つだけを選ぶ方式です。

```python
# ~/.hermes/plugins/my-driver/__init__.py
from tools.computer_use.backend import (
    ActionResult, CaptureResult, ComputerUseBackend, ComputerUseProvider,
)

class MyBackend(ComputerUseBackend):
    def start(self): ...                    # open the driver session
    def stop(self): ...                     # tear it down (also called at exit)
    def is_available(self): return True
    def capture(self, mode="som", app=None, pid=None, window_id=None):
        return CaptureResult(mode=mode, width=1920, height=1080, png_b64=...)
    def click(self, **kw): return ActionResult(ok=True, action="click")
    def drag(self, **kw): return ActionResult(ok=True, action="drag")
    def scroll(self, **kw): return ActionResult(ok=True, action="scroll")
    def type_text(self, text, **kw): return ActionResult(ok=True, action="type")
    def key(self, keys, **kw): return ActionResult(ok=True, action="key")
    def list_apps(self): return []
    def focus_app(self, app, raise_window=False): return ActionResult(ok=True, action="focus_app")
    def set_value(self, value, element=None):
        # A driver that can't do an action says so per call; the tool schema never changes.
        return ActionResult(ok=False, action="set_value", code="unsupported_action",
                            message="my-driver has no accessibility value setter")

class MyDriverProvider(ComputerUseProvider):
    name = "my-driver"
    display_name = "My driver"

    def create_backend(self, *, permission_mode):
        return MyBackend()                  # permission_mode: standard | bounded | unrestricted

    def is_available(self):                 # gates the tool; cheap, no network
        return True

    def doctor(self):                       # optional: `hermes computer-use doctor`
        print("my-driver: ok")
        return 0

def register(ctx):
    ctx.register_computer_use_provider(MyDriverProvider())
```

```yaml
# ~/.hermes/plugins/my-driver/plugin.yaml
name: my-driver
version: 1.0.0
description: Alternative computer-use driver   # shown in the picker
```

`hermes tools` → Computer Use で選ぶか（インストール済みのプロバイダーは、CLI でも Desktop のツールセットパネルでも cua-driver の下に並びます）、
設定に直接書きます。`plugins.enabled` への登録は要りません。

```yaml
# config.yaml
computer_use:
  backend: my-driver     # default: cua
```

ルール:

- **有効なプロバイダーは一度に1つだけです。** import されてインスタンスが作られるのは、選ばれたものだけです。選ばれていない
  インストール済みのプロバイダーはディスクに置かれたままで、選択肢として（`plugin.yaml` から）一覧に出るだけです。
  プロバイダーが自分で自分を有効にすることはありません。
- **選択はエージェントごとで、セッションがドライバーを起動するときに読まれます。** 設定した名前が見つからないと、
  その名前とインストール済みのプロバイダーを示すエラーで呼び出しが失敗します。Hermes がほかのドライバーに切り替えて動くことはありません。
- **モデルから見えるスキーマはどのプロバイダーでも同じ**なので、ドライバーを差し替えてもプロンプトキャッシュはそのまま使えます。
  できない操作は、操作ごとに `ActionResult(ok=False, code="unsupported_action", ...)` で知らせてください。
- 承認のゲート、Bot Desktop のリース、スクリーンショットの重複除去、要素数の上限、画像認識への振り分けは、すべてバックエンドより上の
  ツール側で動きます。バックエンドが受け持つのは画面の操作だけです。
- `hermes computer-use status`/`doctor`/`permissions` が cua-driver の確認をするのは、`cua` が選ばれているときだけです。
  ほかのプロバイダーでは、その `is_available()` の結果を表示し、`doctor()` があればそれを実行します。
- プロバイダーは稼働中のドライバーのセッションを返すため、プロセス内でしか読み込めません。
  `plugins.isolation: host` のもとでは、ユーザーのプロバイダーは拒否され、読み込めなかったことが呼び出しの結果として返ります。

## Python でない拡張ポイント {#non-python-extension-surfaces}

Hermes は、Python プラグインではない拡張も受け入れます。これらは [Pluggable interfaces table](/hermes/docs/user-guide/features/plugins/#pluggable-interfaces--where-to-go-for-each) に示されています。以下の節では、それぞれの執筆スタイルを簡単に概観します。

### MCP サーバー — 外部ツールを登録する {#mcp-servers--register-external-tools}

Model Context Protocol（MCP）サーバーは、Python のプラグインを一切必要とせずに、自身のツールを Hermes に登録します。`~/.hermes/config.yaml` で宣言します。

```yaml
mcp_servers:
  filesystem:
    command: "npx"
    args: ["-y", "@modelcontextprotocol/server-filesystem", "/home/user/projects"]
    timeout: 120

  linear:
    url: "https://mcp.linear.app/sse"
    auth:
      type: "oauth"
```

Hermes は起動時に各サーバーへ接続し、そのツールを列挙し、組み込みのツールと並べて登録します。LLM からは、他のどのツールとも同じように見えます。**完全なガイド:** [MCP](/hermes/docs/user-guide/features/mcp/)。

### ゲートウェイイベントフック — ライフサイクルイベントで発火する {#gateway-event-hooks--fire-on-lifecycle-events}

マニフェストとハンドラーを `~/.hermes/hooks/<name>/` に置きます。プラグインとは異なり `plugins.enabled` の手順はありません — ゲートウェイは起動時にすべての有効なフックディレクトリを import するため、ファイルを置くこと**自体**がオプトインになります（[trust model](/hermes/docs/user-guide/features/hooks/#gateway-hook-trust)）。

```yaml
# ~/.hermes/hooks/long-task-alert/HOOK.yaml
name: long-task-alert
description: Send a push notification when a long task finishes
events:
  - agent:end
```

```python
# ~/.hermes/hooks/long-task-alert/handler.py
async def handle(event_type: str, context: dict) -> None:
    if context.get("duration_seconds", 0) > 120:
        # send notification …
        pass
```

イベントには `gateway:startup`、`session:start`、`session:end`、`session:reset`、`agent:start`、`agent:step`、`agent:end`、そしてワイルドカードの `command:*` があります。フック内のエラーは捕捉されてログに記録されます — メインのパイプラインを止めることは決してありません。

**完全なガイド:** [Gateway Event Hooks](/hermes/docs/user-guide/features/hooks/#gateway-event-hooks)。

### シェルフック — ツール呼び出し時にシェルコマンドを実行する {#shell-hooks--run-a-shell-command-on-tool-calls}

ツールが発火したときにスクリプトを実行するだけでよい場合（通知、監査ログ、デスクトップアラート、自動フォーマッタなど）は、`config.yaml` のシェルフックを使ってください — Python は不要です。

```yaml
hooks:
  - event: post_tool_call
    command: "notify-send 'Tool ran: {tool_name}'"
    when:
      tools: [terminal, patch, write_file]
```

Python プラグインのフックと同じイベント（`pre_tool_call`、`post_tool_call`、`pre_llm_call`、`post_llm_call`、`on_session_start`、`on_session_end`、`pre_gateway_dispatch`）に加えて、`pre_tool_call` の block 判定のための構造化された JSON 出力もサポートします。

**完全なガイド:** [Shell Hooks](/hermes/docs/user-guide/features/hooks/#shell-hooks)。

### スキルソース — カスタムスキルレジストリを追加する {#skill-sources--add-a-custom-skill-registry}

スキルの GitHub リポジトリを保持している場合（あるいは組み込みのソースを超えてコミュニティのインデックスから取得したい場合）は、**tap** として追加します。

```bash
hermes skills tap add myorg/skills-repo
hermes skills search my-workflow --source myorg/skills-repo
hermes skills install myorg/skills-repo/my-workflow
```

自分の tap を公開するのは、`skills/<skill-name>/SKILL.md` ディレクトリを持つ GitHub リポジトリだけで済みます — サーバーやレジストリへの登録は不要です。

**完全なガイド:** [Skills Hub](/hermes/docs/user-guide/features/skills/#skills-hub) ・ [Publishing a custom tap](/hermes/docs/user-guide/features/skills/#publishing-a-custom-skill-tap)（リポジトリのレイアウト、最小の例、既定でないパス、trust level）。

### コマンドテンプレート経由の TTS / STT {#tts--stt-via-command-templates}

音声やテキストを読み書きする任意の CLI は、`config.yaml` を通じてプラグインできます — Python コードは不要です。

```yaml
tts:
  provider: voxcpm
  providers:
    voxcpm:
      type: command
      command: "voxcpm --ref ~/voice.wav --text-file {input_path} --out {output_path}"
      output_format: mp3
      voice_compatible: true
```

STT の場合は、`HERMES_LOCAL_STT_COMMAND` に argv トークン化されたテンプレートを指定します。これは暗黙のシェル解釈なしに実行されるため、信頼できるローカルコマンドがシェル構文を必要とする場合は `sh -c`、`cmd /c`、あるいは PowerShell を明示的に使ってラップしてください。対応するプレースホルダーは `{input_path}`、`{output_path}`、`{format}`、`{voice}`、`{model}`、`{speed}`（TTS）、`{input_path}`、`{output_dir}`、`{language}`、`{model}`（STT）です。パスを扱う CLI であれば、自動的にプラグインとして扱えます。

**完全なガイド:** [TTS custom command providers](/hermes/docs/user-guide/features/tts/#custom-command-providers) ・ [STT](/hermes/docs/user-guide/features/tts/#voice-message-transcription-stt)。

## pip で配布する {#distribute-via-pip}

公開して配布するには、Python パッケージにエントリーポイントを追加します。

```toml
# pyproject.toml
[project.entry-points."hermes_agent.plugins"]
my-plugin = "my_plugin_package"
```

インストールの所有者が用意した環境（たとえば Nix の derivation）に配布物が入っている場合、
エントリーポイントによる検出は引き続き使えます。
これは検出の仕組みであって、PM が選んだ世代へパッケージを差し込んでよいという許可ではありません。
管理されたインストールでは、`pyproject.toml` か、マニフェストの Python の要件を持つディレクトリ型
プラグインとして配布し、PM がトランザクションとして受け入れられるように `hermes plugins install` / `enable` を
使ってください。新しい環境が選ばれたら Hermes を再起動します。
`hermes pm install` が受け付けるのは管理対象のツール名で、任意の PyPI パッケージではありません。

## NixOS 向けに配布する {#distribute-for-nixos}

:::warning Nix は明示的なサポート対象外になりました
Nix/NixOS はもはや明示的にサポートされているインストール経路ではありません（ベストエフォートのみ） — [Nix Setup](/hermes/docs/getting-started/nix-setup/) を参照してください。この節は、すでに NixOS 上にデプロイしているユーザーのために残されています。
:::

NixOS ユーザーは、エントリーポイントを持つ `pyproject.toml` を提供すれば、あなたのプラグインを宣言的にインストールできます。

**エントリーポイント型プラグイン**（配布に推奨）:
```nix
# User's configuration.nix
services.hermes-agent.extraPythonPackages = [
  (config.services.hermes-agent.package.python.pkgs.buildPythonPackage {
    pname = "my-plugin";
    version = "1.0.0";
    src = pkgs.fetchFromGitHub {
      owner = "you";
      repo = "hermes-my-plugin";
      rev = "v1.0.0";
      hash = "sha256-...";  # nix-prefetch-url --unpack
    };
    format = "pyproject";
    build-system = [ config.services.hermes-agent.package.python.pkgs.setuptools ];
  })
];
```

**ディレクトリ型プラグイン**（`pyproject.toml` は不要）:
```nix
services.hermes-agent.extraPlugins = [
  (pkgs.fetchFromGitHub {
    owner = "you";
    repo = "hermes-my-plugin";
    rev = "v1.0.0";
    hash = "sha256-...";
  })
];
```

overlay の使い方や衝突チェックを含む完全な文書は [Nix Setup guide](/hermes/docs/getting-started/nix-setup/#plugins) を参照してください。

## よくある間違い {#common-mistakes}

**ハンドラーが JSON 文字列を返していない:**
```python
# Wrong — returns a dict
def handler(args, **kwargs):
    return {"result": 42}

# Right — returns a JSON string
def handler(args, **kwargs):
    return json.dumps({"result": 42})
```

**ハンドラーのシグネチャに `**kwargs` がない:**
```python
# Works — the dispatcher only forwards the context keywords a signature names
def handler(args):
    ...

# Better — receives every injected context field (task_id, session_id, parent_agent, ...)
def handler(args, **kwargs):
    ...
```

**ハンドラーが例外を raise する:**
```python
# Wrong — exception propagates, tool call fails
def handler(args, **kwargs):
    result = 1 / int(args["value"])  # ZeroDivisionError!
    return json.dumps({"result": result})

# Right — catch and return error JSON
def handler(args, **kwargs):
    try:
        result = 1 / int(args.get("value", 0))
        return json.dumps({"result": result})
    except Exception as e:
        return json.dumps({"error": str(e)})
```

**スキーマの description が曖昧すぎる:**
```python
# Bad — model doesn't know when to use it
"description": "Does stuff"

# Good — model knows exactly when and how
"description": "Evaluate a mathematical expression. Use for arithmetic, trig, logarithms. Supports: +, -, *, /, **, sqrt, sin, cos, log, pi, e."
```
