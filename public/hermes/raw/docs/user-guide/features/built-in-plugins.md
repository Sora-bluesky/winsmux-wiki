---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "同梱のプラグイン"
description: "Hermes Agent に最初から入っていて、節目ごとのフックで自動的に動くプラグイン群 — disk-cleanup とその仲間たち"
upstream_path: user-guide/features/built-in-plugins.md
upstream_blob: 55b55be907ff4d392adccfe0f50e26497f16f2a3
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/built-in-plugins
---

# 同梱のプラグイン {#built-in-plugins}

Hermes には、リポジトリと一緒に配られる小さなプラグインの一式が入っています。置き場所は `<repo>/plugins/<name>/` で、`~/.hermes/plugins/` に自分で入れたプラグインと並んで自動的に読み込まれます。フック、ツール、スラッシュコマンドという仕組みは他社製のプラグインとまったく同じで、違いは Hermes 本体の中で手入れされている点だけです。

プラグインの仕組み全体は [プラグイン](/hermes/docs/user-guide/features/plugins/) のページを、自分で書きたいときは [Python SDK ガイド](/hermes/docs/developer-guide/plugins/sdk-guide/) を見てください。

## 見つけ方の仕組み {#how-discovery-works}

`PluginManager` は次の4か所を、この順番で調べます。

1. **同梱** — `<repo>/plugins/<name>/`（このページで説明しているもの）
2. **利用者** — `~/.hermes/plugins/<name>/`
3. **プロジェクト** — `./.hermes/plugins/<name>/`（`HERMES_ENABLE_PROJECT_PLUGINS=1` が必要）
4. **pip のエントリーポイント** — `hermes_agent.plugins`

名前がぶつかったときは後から見つかったほうが勝ちます。つまり `disk-cleanup` という名前の利用者プラグインを置けば、同梱のものが差し替わります。

`plugins/memory/` と `plugins/context_engine/` は、同梱の探索対象からわざと外してあります。記憶の提供元と文脈エンジンは1つだけ選ぶ形の仕組みで、設定の `hermes memory setup` や `context.engine` から選ぶため、これらのディレクトリは別の経路で見つけられます。

## 同梱プラグインは自分で有効にする {#bundled-plugins-are-opt-in}

同梱プラグインは無効の状態で配られます。探索では見つかるので `hermes plugins list` や対話的な `hermes plugins` の画面には出てきますが、自分ではっきり有効にするまでは1つも読み込まれません。

```bash
hermes plugins enable disk-cleanup
```

`~/.hermes/config.yaml` から指定することもできます。

```yaml
plugins:
  enabled:
    - disk-cleanup
```

これは自分で入れたプラグインとまったく同じ仕組みです。リポジトリに入っている**同梱**プラグイン（`<repo>/plugins/`）が勝手に有効になることはありません。新しく入れたときも、更新したときもです。いつでも自分の意思で有効にします。

一方、**既定のカタログプラグイン**は、導入時、`hermes update` の実行時、エージェントの作成時に、自動で一度だけ導入されて有効になります。`security.allow_lazy_installs` を無効にしている場合は除きます。これは `plugin-catalog/` にある公式または検証済みの項目のうち、`default: true` の印が付いたものです（たとえば、Hermes Mobile のプッシュ通知に使う公式の `hermes-mobile-app-connector` プラグイン）。既定のカタログプラグインを無効にしたり削除したりすると、そのことは以後の更新でも覚えています。詳しくは [プラグインカタログ](/hermes/docs/user-guide/features/plugin-catalog/) を参照してください。

同梱プラグインをまた止めたいときはこうします。

```bash
hermes plugins disable disk-cleanup
# or: remove it from plugins.enabled in config.yaml
```

## 現在同梱されているもの {#currently-shipped}

リポジトリの `plugins/` には次の同梱プラグインが入っています。どれも自分で有効にする形なので、`hermes plugins enable <name>` で使えるようにしてください。

| プラグイン | 種類 | できること |
|---|---|---|
| `disk-cleanup` | フック＋スラッシュコマンド | その場限りのファイルを自動で覚えておき、セッションの終わりに片づける |
| `security-guidance` | フック | `write_file`／`patch` の中身から危ないコードの型を見つけ、警告を書き添える（あるいは書き込みを止める） — 全25ルール（Anthropic の `claude-plugins-official` にある型を Apache-2.0 のまま取り込んだもの） |
| `image_gen/openai` | 画像バックエンド | OpenAI の GPT Image 2 と 2.5 Flare／Sunburst による画像の生成と編集（API キーが要ります） |
| `image_gen/openai-codex` | 画像バックエンド | Codex の OAuth を通した OpenAI の画像生成 |
| `image_gen/xai` | 画像バックエンド | xAI の `grok-2-image` バックエンド |
| `hermes-achievements` | ダッシュボードのタブ | 実際の Hermes のセッション履歴から作られる、Steam 風の収集バッジ |
| `kanban/dashboard` | ダッシュボードのタブ | 複数エージェントの振り分け役のためのカンバン画面 — タスク、コメント、並列展開、ボードの切り替え。[カンバンで複数エージェント](/hermes/docs/user-guide/features/kanban/) を見てください。 |

記憶の提供元（`plugins/memory/*`）と文脈エンジン（`plugins/context_engine/*`）は [記憶の提供元](/hermes/docs/user-guide/features/memory-providers/) に別立てで載せてあります。前者は `hermes memory`、後者は `hermes plugins` から扱います。ここから先は、長く動き続けるフック型の2つについて、プラグインごとに詳しく見ていきます。

### disk-cleanup {#disk-cleanup}

セッション中にできたその場限りのファイル — 試し書きのスクリプト、一時的な出力、定期実行のログ、古くなった chrome のプロファイル — を自動で覚えておき、消してくれます。エージェントが「片づけのツールを呼ぶ」ことを覚えておかなくても済みます。

**動き方:**

| フック | ふるまい |
|---|---|
| `post_tool_call` | `write_file`／`terminal`／`patch` が `HERMES_HOME` か `/tmp/hermes-*` の中に `test_*`、`tmp_*`、`*.test.*` に当てはまるファイルを作ったとき、それを `test`／`temp`／`cron-output` として黙って覚えておきます。 |
| `on_session_end` | そのターンで試し書きのファイルを自動で覚えた場合だけ、安全な `quick` の片づけを走らせ、結果を1行だけ記録します。それ以外は何も言いません。 |

**消す条件:**

| 区分 | 目安 | 確認 |
|---|---|---|
| `test` | セッションが終わるたび | しない |
| `temp` | 覚えてから7日を超えたもの | しない |
| `cron-output` | 覚えてから14日を超えたもの | しない |
| HERMES_HOME の下の空のディレクトリ | 常に | しない |
| `research` | 30日を超え、新しいほうから10件を外れたもの | 必ずする（deep のときだけ） |
| `chrome-profile` | 覚えてから14日を超えたもの | 必ずする（deep のときだけ） |
| 500 MB を超えるファイル | 自動では消さない | 必ずする（deep のときだけ） |

**スラッシュコマンド** — `/disk-cleanup` は CLI とゲートウェイのどちらのセッションでも使えます。

```
/disk-cleanup status                     # breakdown + top-10 largest
/disk-cleanup dry-run                    # preview without deleting
/disk-cleanup quick                      # run safe cleanup now
/disk-cleanup deep                       # quick + list items needing confirmation
/disk-cleanup track <path> <category>    # manual tracking
/disk-cleanup forget <path>              # stop tracking (does not delete)
```

**状態** — すべて `$HERMES_HOME/disk-cleanup/` の下にあります。

| ファイル | 中身 |
|---|---|
| `tracked.json` | 覚えているパスと、その区分・大きさ・時刻 |
| `tracked.json.bak` | 上のファイルを安全に書き換えるための控え |
| `cleanup.log` | 記録・見送り・却下・削除のすべてを追記していく監査の記録 |

**安全のために** — 片づけが手をつけるのは `HERMES_HOME` か `/tmp/hermes-*` の下だけです。Windows のマウント先（`/mnt/c/...`）は受け付けません。よく知られた最上位の状態ディレクトリ（`logs/`、`memories/`、`sessions/`、`cron/`、`cache/`、`skills/`、`plugins/`、そして `disk-cleanup/` 自身）は、たとえ空でも消しません。入れたばかりの環境が最初のセッションの終わりに中身をさらわれることはありません。利用者のプロジェクトの木（`workspace/`、`projects/`、`plans/`、`home/`）は、そもそも記録も一掃もまったく行いません。プロジェクトの中にある `test_*.py` や `tmp_*` というファイルは、一時的な残骸ではなくソースコードだからです。`kanban/`（タスクの添付ファイルと作業場所）も同じく記録しません。また `cache/` のような守られた最上位の下にある、記録済みの*ディレクトリ*そのものが消されることはなく、古くなって消えていくのはその中のファイルだけです。

**有効にする:** `hermes plugins enable disk-cleanup`（`hermes plugins` の画面でチェックを入れても構いません）。

**また止める:** `hermes plugins disable disk-cleanup`。

### security-guidance {#security-guidance}

ファイルの書き込みに対して、型の照合で素早くセキュリティの注意を出します。エージェントの `write_file`／`patch`／`skill_manage` が運ぶ中身に、危ないと分かっているコードの型 — `pickle.load`、`SafeLoader` なしの `yaml.load`、`eval(`、`os.system`、`subprocess(...,  shell=True)`、JavaScript の `child_process.exec`、React の `dangerouslySetInnerHTML`、生の `.innerHTML =`／`.outerHTML =`／`document.write`、Node の `crypto.createCipher`、AES の ECB モード、TLS の検証を切っているもの、XXE を招きやすい `xml.etree`／`minidom` の解析器、SRI のない `<script src="//..." >`、`weights_only=True` のない `torch.load`、GitHub Actions の `${{ github.event.* }}` の差し込み — が含まれていると、ツールの結果に `⚠️ Security guidance` の一節を書き足します。

ファイル自体は書き込まれます。モデルは次のターンでツールのメッセージとしてその警告を読み、コードを直すか、その書き方がこの場面では安全である理由を書き残すかを選べます。型の照合はどうしても見当違いの警告が出ることがあり、だからこそ既定は「止める」ではなく「知らせる」になっています。

**守備範囲:** 全25ルール。安全でない復元、コマンドの差し込み、XSS の出口、暗号の落とし穴、XXE、供給網（SRI）、CI/CD のワークフローへの差し込みをまかないます。型のデータは [Anthropic の `claude-plugins-official`](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/security-guidance/hooks) を Apache-2.0 のまま丸ごと取り込んだもので、出どころの表示はプラグインの `LICENSE` と `NOTICE` を見てください。

**動き方の切り替え:**

| 環境変数 | はたらき |
|---|---|
| （設定しない） | **知らせる（既定）** — ファイルは書き込まれ、結果に警告が付く |
| `SECURITY_GUIDANCE_BLOCK=1` | **止める** — 書き込みを断り、警告をその理由として返す |
| `SECURITY_GUIDANCE_DISABLE=1` | 切るためのスイッチ — 読み込まれはするが何もしない |

**有効にする:** `hermes plugins enable security-guidance`（`hermes plugins` の画面でチェックを入れても構いません）。

**また止める:** `hermes plugins disable security-guidance`。

**まだできないこと:** 元になった Anthropic のプラグインには、さらに2つの層があります。ファイルに触れたエージェントのターンごとに差分を LLM が見直す層と、コミットの時点でファイルをまたいでデータの流れを追う層です。どちらもまだ移していません。エージェント自身は `delegate_task` を使って、必要なときにその見直しを走らせられます。

### Langfuse（プラグインカタログへ移動） {#langfuse-moved-to-the-plugin-catalog}

Langfuse でのトレース記録は、Hermes に同梱されなくなりました。いまは公式の
[`langfuse`](https://github.com/NousResearch/hermes-official-plugins/tree/main/langfuse) カタログプラグインとして提供されています。フック、`HERMES_LANGFUSE_*`
の環境変数、記録のモードはこれまでと同じです。

```bash
hermes plugins install langfuse
```

`observability/langfuse` を有効にしていたエージェントには、`hermes update` を実行したとき
（または更新後に初めて起動したとき）にこのプラグインが自動でインストールされて有効になり、
同じ Langfuse のプロジェクトへ引き続きトレースが送られます。設定、細かな調整、記録のモードは
[プラグインの README](https://github.com/NousResearch/hermes-official-plugins/tree/main/langfuse) で説明されています。

### Google Meet と Teams 会議の一連の処理（プラグインカタログへ移動） {#google-meet-and-teams-meeting-pipeline-moved-to-the-plugin-catalog}

Google Meet の参加者機能と、Microsoft Teams の会議向けの一連の処理は、Hermes に
同梱されなくなりました。いまは公式の
[`google-meet`](https://github.com/NousResearch/hermes-official-plugins/tree/main/google-meet)
と [`teams-pipeline`](https://github.com/NousResearch/hermes-official-plugins/tree/main/teams-pipeline)
のカタログプラグインとして提供されています。どちらも自分で有効にする形のままなので、使いたいほうだけをインストールしてください。

```bash
hermes plugins install google-meet --enable      # meet_join / meet_status / meet_transcript / meet_leave / meet_say
hermes plugins install teams-pipeline --enable   # Graph-backed Teams meeting summaries
```

`google_meet` か `teams_pipeline` を有効にしていたエージェントには、`hermes update` を実行したとき
（または次にエージェントかゲートウェイを起動したとき）に、対応するプラグインが自動でインストールされて有効になります。
古い名前も、
`plugins.enabled`／`plugins.disabled` の中では別名としてそのまま使えます。ツール名、`google_meet` の道具立て、
`hermes meet` と `hermes teams-pipeline` のコマンド、`HERMES_MEET_*` と
`MSGRAPH_*` の環境変数、`platforms.teams.extra.meeting_pipeline`、
保存されたデータ（`workspace/meetings/`、`teams_pipeline_store.json`）は
これまでと変わりません。

`google-meet` プラグインがマシンの外へ送るものは次のとおりです。ボットは Meet の
URL を Playwright の Chromium で開きます（Google Meet から見えるのはゲストの名前と、ボットの
カメラとマイクです。書き起こしのやり方では、これらは Chromium の偽の装置です）。
字幕はページから読み取られて手元の `transcript.txt` に書き込まれ、
モデルの提供元へ届くのは `meet_transcript` ツールの出力としてだけです。リアルタイムのやり方では、
`meet_say` の文章（とセッションの指示や声の指定）を OpenAI
Realtime API へ送り、返ってきた音声を通話に流します。会議の音声が
OpenAI へ送られることはありません。離れた場所のノードとは、共有のトークンを使った
暗号化なしの WebSocket でつながります。コードの該当箇所を添えた完全な一覧は、プラグインの README にあります。

分かっている制限: Hermes はエージェントのターンが終わるたびに `on_session_end` を実行し、
このプラグインのフックは動いているボットを止めます。そのため `meet_join` で入った会議からは、
そのターンが終わった時点で抜けてしまいます
（[hermes-official-plugins#518](https://github.com/NousResearch/hermes-official-plugins/issues/518)）。
離れた場所のノードでは、書き起こしのやり方しか使えません。

追加パッケージ `hermes-agent[google-meet]` はなくなりました。`hermes plugins install
google-meet` が Playwright と `websockets` を自分でインストールし、`hermes meet
install` はこれまでどおり Chromium と音声まわりのツールをインストールします。
[Microsoft Graph の Webhook アダプター](/hermes/docs/user-guide/messaging/msgraph-webhook/) と
[Teams](/hermes/docs/user-guide/messaging/teams/) のチャット基盤は本体に残ります。一連の処理の設定は
[Teams の会議](/hermes/docs/user-guide/messaging/teams-meetings/) を見てください。

### NeMo Relay の本体組み込み（移行にあたって） {#nemo-relay-native-integration-migration-note}

NeMo Relay は、もう Hermes に同梱されるプラグインを使いません。Hermes が直接対応しているので、`hermes plugins enable observability/nemo_relay` は実行しないでください。

準備のしかた、プラグインの設定、トレースの書き出しについては [NeMo Relay のガイド](/hermes/docs/integrations/nemo-relay/) を見てください。

Relay の中間処理や書き出しは、Relay の標準的な `plugins.toml` で設定します。Hermes は Relay の利用者ごとの設定（`~/.config/nemo-relay/plugins.toml`）を読み、続いてマシン全体のシステム設定（`/etc/nemo-relay/plugins.toml`、Windows では `%ProgramData%\nemo-relay\plugins.toml`）を読みます。Hermes を立ち上げる前に `HERMES_NEMO_RELAY_PLUGINS_TOML` を設定するのは、利用者ごとの設定の代わりに特定のファイルを使いたいときだけです。その場合もシステム設定のほうが優先されます。この決まりは、その Hermes のプロセスが抱えるすべてのプロファイルに一括で効きます。どのファイルが使われているかは `hermes doctor` で確かめられます。ATOF、ATIF、OpenTelemetry の選び方は [NeMo Relay observability configuration](https://docs.nvidia.com/nemo/relay/configure-plugins/observability/about) を見てください。

以前の `HERMES_NEMO_RELAY_ATOF_*` と `HERMES_NEMO_RELAY_ATIF_*` の設定では、もう書き出しの設定はできません。`HERMES_NEMO_RELAY_PLUGINS_TOML` が設定されていないとき、残っている古い変数についてゲートウェイが警告し、`hermes doctor` も知らせます。これとは関係なく、Relay の利用者ごとの設定やシステム設定で見つかった書き出しはそのまま効きます。

**自動の移行。** `hermes update`（または `hermes migrate relay`、すべてのエージェントのホームを対象にするなら `hermes migrate relay --all-profiles`）は、以前の変数を `<hermes home>/relay-plugins.toml` に変換し、そのエージェントの `.env` に `HERMES_NEMO_RELAY_PLUGINS_TOML` を設定し、以前の行をコメントにします（消すものはありません）。ゲートウェイを多重化している場合は、エージェントのホームごとに自分のファイルが作られます。作られるファイルは、書き込む前に Relay で検証されます。出来上がる形は次のとおりです（書き出し先の種類を示す `type = "file"` に注意してください。これが無い書き出し先は拒否されます）:

```toml
version = 1

[[components]]
kind = "observability"
enabled = true

[components.config]
version = 4
enable_full_payloads = false

[components.config.atof]
enabled = true

[[components.config.atof.sinks]]
type = "file"
output_directory = "/home/you/.hermes/telemetry/nemo-relay/atof"
filename = "hermes-atof.jsonl"
mode = "append"

[components.config.atif]
enabled = true
agent_name = "Hermes Agent"
model_name = "unknown"
output_directory = "/home/you/.hermes/telemetry/nemo-relay/atif"
filename_template = "trajectory-{session_id}.json"

[components.config.opentelemetry]
enabled = false
endpoints = []

[components.config.policy]
unknown_component = "warn"
unknown_field = "warn"
unsupported_value = "error"
```

そのあと `.env` に `HERMES_NEMO_RELAY_PLUGINS_TOML=/home/you/.hermes/relay-plugins.toml` を足し、ゲートウェイを再起動します。

#### セッションの区間を区切る（ずっと続くセッション向け） {#session-span-segmentation-continuous-sessions}

Relay は、区間の範囲が閉じたときにそれを書き出します。ゲートウェイのセッションはずっと続くことがあり、ターンごとの区間は普通に書き出されても、セッションの区間だけが何日も開いたままになりがちです。区切りの設定を使うと、ターンの切れ目でセッションの範囲だけを入れ替えられます。

```yaml
gateway:
  telemetry:
    session_segments:
      on_compaction: false  # rotate after context compaction
      max_turns: 0          # 0 = unlimited; N = turns per segment
```

| 設定名 | 既定値 | ふるまい |
|---|---:|---|
| `on_compaction` | `false` | 文脈の圧縮が終わったあと、次のターンの切れ目で入れ替えます。 |
| `max_turns` | `0` | ターンが N 回終わるたびに入れ替えます。`0` なら上限なしです。 |

どちらの既定値でも、セッションの範囲はまるごと1つのままです。入れ替わった区間は同じ `session_id` を保ったまま、`hermes.session.segment` と `hermes.session.segment_reason`（`compaction` か `max_turns`）が加わります。

### hermes-achievements {#hermes-achievements}

**Steam 風の実績タブをダッシュボードに足します**。実際の Hermes のセッション履歴から作られる、段位付きの収集バッジが60種類以上あります。ツールの連携技、デバッグの型、勢いに乗ったコーディングの連続記録、スキルや記憶の使い方、モデルや提供元の幅広さ、生活のくせ（週末や夜のセッション）まで。もとは [@PCinkusz](https://github.com/PCinkusz) さんが外部のプラグインとして作ったもので、Hermes の機能の変化と足並みをそろえるために本体へ取り込まれました。

**動き方:**

- ダッシュボードの裏側で `~/.hermes/state.db` のセッション履歴をすべて調べます
- セッションごとの集計は `(started_at, last_active)` の指紋で覚えておくので、次に調べるときは新しいものと変わったものだけを見直します
- 初めての集計は裏の処理として走ります。セッションが何千件ある場合でも、ダッシュボードがそれを待って止まることはありません
- 解放した記録は `$HERMES_HOME/plugins/hermes-achievements/state.json` に残ります

**段位の進み方:** Copper → Silver → Gold → Diamond → Olympian。それぞれのカードには「What counts」という欄があり、何を数えているのかがそのまま書いてあります。

**実績の状態:**

| 状態 | 意味 |
|---|---|
| Unlocked | 少なくとも1段は達成した |
| Discovered | 存在が分かっていて進み具合も見えるが、まだ達成していない |
| Secret | 履歴の中に手がかりを Hermes が初めて見つけるまで隠れている |

**API** — 経路は `/api/plugins/hermes-achievements/` の下にあります。

| エンドポイント | はたらき |
|---|---|
| `GET /achievements` | バッジごとの解放状態を添えた一覧（最初の集計が走っている間は、待機中を示す仮の応答を返します） |
| `GET /scan-status` | 裏で走る集計の状態: `idle`／`running`／`failed`、前回の所要時間、実行回数 |
| `GET /recent-unlocks` | 直近で解放したバッジ20件を、新しい順に |
| `GET /sessions/{id}/badges` | 主にその1回のセッションで得たバッジ |
| `POST /rescan` | 手動でその場で調べ直す（終わるまで待ちます。再集計のボタンが押されたときに使います） |
| `POST /reset-state` | 解放の記録と覚えておいた集計結果を消す |

**状態のファイル** — `$HERMES_HOME/plugins/hermes-achievements/` の下にあります。

| ファイル | 中身 |
|---|---|
| `state.json` | 解放の記録: どのバッジをいつ得たか。Hermes を新しくしても引き継がれます。 |
| `scan_snapshot.json` | 最後まで終わった集計の中身（ダッシュボードを開いた瞬間に出せます） |
| `scan_checkpoint.json` | 指紋を鍵にしたセッションごとの集計の控え（2回目以降の調べ直しが速くなります） |

**速さについて:**

- 8,000 件ほどのセッションを初めて調べると数分かかります。ダッシュボードへの最初の要求で裏の処理として走り、画面は待機中の表示を出しながら `/scan-status` を見に行きます。
- **初回の集計中も途中経過が出ます** — 250 件ほど進むごとに途中までの結果が公開されるので、画面を更新するたびに解放済みのバッジが増えていきます。何分もゼロを眺めることはありません。
- 2回目以降は、`started_at` と `last_active` の指紋が控えと一致するセッションの集計を使い回すので、履歴が大きくても数秒で終わります。
- 手元に持っている結果の有効期間は120秒です。過ぎていても古い結果をすぐ返し、裏で新しくします。期限が切れたというだけで待たされることはありません。

**有効にする:** 何もしません。`hermes-achievements` はダッシュボードだけのプラグインで、節目のフックもモデルから見えるツールも持ちません。`hermes dashboard` を最初に立ち上げたときに、自分でタブとして登録します。`plugins.enabled` の設定が効くのは節目やツールを持つプラグインだけで、ダッシュボードのプラグインは `dashboard/manifest.json` だけを頼りに見つけられます。

**使わないようにする:** `plugins/hermes-achievements/dashboard/manifest.json` を消すか名前を変えるか、`~/.hermes/plugins/hermes-achievements/` に同じ名前でダッシュボードを持たない利用者プラグインを置いて上書きしてください。`$HERMES_HOME/plugins/hermes-achievements/` の状態のファイルは残るので、入れ直せば解放の記録もそのままです。

## 同梱プラグインを足すには {#adding-a-bundled-plugin}

同梱プラグインの書き方は、ほかの Hermes プラグインとまったく同じです — [Python SDK ガイド](/hermes/docs/developer-guide/plugins/sdk-guide/) を見てください。違うのは次の点だけです。

- 置き場所が `~/.hermes/plugins/<name>/` ではなく `<repo>/plugins/<name>/` になる
- `hermes plugins list` では、出どころが `bundled` と表示される
- 同じ名前の利用者プラグインがあれば、そちらが同梱のものより優先される

同梱にふさわしいのは、こんなプラグインです。

- 追加の依存がない（あっても、宣言済みの追加パッケージ `all` にすでに含まれている）
- そのふるまいが多くの人の役に立ち、止めたい人だけが止める形になっている
- エージェントがいちいち呼ぶことを覚えておかないといけない処理を、節目のフックに任せられる
- モデルから見えるツールを増やさずに、本体の機能を補える

反対に、同梱にせず自分で入れてもらうべきものもあります。API キーが要る他社サービスとの連携、限られた場面でしか使わない流れ、依存が大きく膨らむもの、そして既定のままでエージェントのふるまいを大きく変えてしまうものです。
