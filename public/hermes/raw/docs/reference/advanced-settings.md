---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "詳細設定"
description: "セッションの復旧、自動化、ツール、gateway、診断に関する設定の既定値を調べられます。"
upstream_path: reference/advanced-settings.md
upstream_blob: f2878e3b1ec682e4b0e55970466d436980ff9718
sources:
  - https://hermes-agent.nousresearch.com/docs/reference/advanced-settings
---

# 詳細設定 {#advanced-settings}

基本的な設定をお探しなら、まず[設定](/hermes/docs/user-guide/configuration/)をご覧ください。下の設定については、まず使用中のエージェントの値を確かめてください。例:

```bash
hermes config get cron.output_retention
hermes config set cron.output_retention 100
```

2つ目のコマンドは、ジョブごとに保存する出力ファイルの数を変えます。引き継がれる値に戻すには `hermes config unset cron.output_retention` を使います。以下の表に載っているのは、上書きする前の**組み込みの既定値**です。空文字列や `null` は、値の選択をプラットフォームやプロバイダーに任せる意味であることがよくあります。既定値があっても、親の機能が有効になったり、プラグインがインストールされたりするわけではありません。

## ターンの上限と復旧 {#turn-limits-and-recovery}

| 設定 | 既定値 | 使いどころ |
|---|---|---|
| `agent.build_wait_timeout` | `600` | 送信したプロンプトが、ツールの検出も含めてエージェントの起動完了を待つ秒数です。 |
| `agent.empty_response_guard.enabled` | `true` | プロバイダーが空の回答を返したときに、課金の繰り返しを抑えます。再試行しても効果が見込めなければ停止し、リクエストで送った入力が 50,000 トークン以上なら、再試行を3回ではなく1回にします。 |
| `agent.environment_hint` | `""` | 標準的でないローカルのツール環境をモデルに説明します。`HERMES_ENVIRONMENT_HINT` が優先されます。認証情報は絶対に書かないでください。 |
| `agent.environment_probe` | `true` | ローカルの Python ツール環境に、プロンプトで触れておくべき問題がないか調べます。 |
| `agent.gateway_startup_restore_drain_timeout` | `30` | 受信を開く前に、復元したターンの完了を待つ秒数です。0 にすると無期限に待ちます。 |
| `agent.gateway_startup_warmup_timeout` | `20` | 起動中に送られたメッセージが、ウォームアップの完了を待つ最長の秒数です。クライアントはウォームアップが終わる前でも接続できます。0 にするとウォームアップを省きます。 |
| `agent.gateway_timeout_warning` | `900` | 動きのない状態がこの秒数続くと、ターンを中断せずに1回だけ警告します。0 にすると警告しません。 |
| `agent.intent_ack_continuation` | `"auto"` | 作業すると言いながらツールを呼び出さないモデルに、続きを促します。`auto` は API モードに従います。 |
| `agent.parallel_tool_call_guidance` | `true` | 互いに独立したツール呼び出しをまとめるための案内を含めます。どのツールを同時に実行できるかは変わりません。 |
| `agent.reasoning_echo` | `false` | 互換性のための項目で、ルートを切り替えるスイッチでは**ありません**。推論のパディングが必要なプロキシでは、モデルまたはフォールバックの項目に `reasoning_echo` を設定してください。 |
| `agent.sanitizer_heal_escalation_threshold` | `3` | 10分間に会話記録の修復がこの回数に達すると、診断の通知を出します。0 にすると通知への引き上げを行いません。 |
| `agent.task_completion_guidance` | `true` | 頼まれた作業を最後まで行い、妨げになっていることを報告するよう促す案内を含めます。 |
| `compression.abort_on_summary_failure` | `false` | 要約に失敗したとき、情報が欠ける代替手段で続けるのではなく、今のコンテキストをそのまま保ちます。 |
| `compression.max_attempts` | `3` | 1サイクルあたりの圧縮の最大試行回数です。1 から 10 まで指定できます。 |
| `sessions.auto_archive_days` | `3` | `sessions.auto_archive` が有効なとき、動きのないチャットを非表示にするまでの日数です。チャットは削除されません。 |
| `sessions.fts_optimize_notice` | `"advise"` | 検索インデックスの保守をどう知らせるかを、`advise`、`require`、`off` から選びます。 |
| `sessions.show_subagents` | `false` | 対応しているセッション一覧に、委任した実行も含めます。ワーカーの履歴を調べるときに有効にしてください。 |

## 予約した作業と委任した作業 {#scheduled-and-delegated-work}

| 設定 | 既定値 | 使いどころ |
|---|---|---|
| `cron.output_retention` | `50` | ジョブごとに残す Markdown の出力ファイルの数で、新しいものから残します。0 以下にすると整理を行いません。実行履歴は別に管理されます。 |
| `cron.session_db_timeout_seconds` | `10` | 実行後の後片づけの操作1回に使える秒数です。0 にするとタイムアウトがなくなります。 |
| `delegation.inherit_mcp_toolsets` | `true` | 連携機能が子のツール一覧を絞り込んだときも、親の MCP ツールセットを残します。 |
| `delegation.max_summary_chars` | `24000` | 返される要約の文字数の固定の上限です。0 にするとこの上限はなくなりますが、親のコンテキストの予算はなくなりません。 |
| `delegation.subagent_auto_approve` | `false` | 対話のできないワーカーのコールバックが、確認なしでコマンドを承認できるようにします。信頼できない作業ではオフのままにしてください。 |
| `kanban.notify_in_gateway` | `true` | ボードの購読を定期的に確認して配信します。作業の割り当てとは別の機能です。 |
| `kanban.worker_log_backup_count` | `1` | ワーカーごとに残す、ローテーション済みログの数です。0 にすると以前のログを残しません。 |
| `kanban.worker_log_rotate_bytes` | `2097152` | ワーカーのログがこのバイト数を超えるとローテーションします（既定は 2 MiB）。 |
| `bot_mode.turn_wait_seconds` | `120` | 配信が `target_busy` を報告する前に、受け取る側のエージェントの現在のターンを待てる秒数です。 |

## デスクトップ、ファイル、コンピューター操作 {#desktop-files-and-computer-control}

| 設定 | 既定値 | 使いどころ |
|---|---|---|
| `attachments.storage` | `"hermes-home"` | アップロードをエージェントのホームの下に置きます。`workspace` を選ぶとワークスペース内の `.hermes/attachments` に置かれ、制限付きのワーカーもファイルを読めます。そのフォルダに誰がアクセスできるかを考えて選んでください。 |
| `desktop.auto_continue.enabled` | `true` | 復旧のとき、最近中断したターンがプロンプトを再送信できるようにします。途中までの作業を先に確認したい場合は無効にしてください。 |
| `desktop.auto_continue.freshness_minutes` | `15` | 自動で続きを行う対象になる中断の、経過時間の上限（分）です。 |
| `desktop.auto_continue.max_attempts` | `2` | 同じ中断したターンに対する自動の試行回数を制限し、クラッシュの繰り返しを防ぎます。 |
| `desktop.disable_gpu` | `"auto"` | 起動時のハードウェアアクセラレーションを制御します。`true` は GPU を使わず、`auto` は Hermes に任せます。 |
| `desktop.password_store` | `"auto"` | 起動時に使う Linux デスクトップのパスワードストアを選びます。ほかのシステムでは無視されます。 |
| `desktop.renderer_accessibility` | `true` | レンダラーのアクセシビリティツリーを公開します。無効にすると、支援ソフトウェアの動作を妨げることがあります。 |
| `computer_use.ax_max_elements` | `200` | 1回のキャプチャに含めるアクセシビリティ要素の数を制限します。 |
| `computer_use.capture_after_mode` | `"som"` | 操作後のキャプチャで、`som` は番号付きの要素を表示し、`vision` は画像だけを返します。 |
| `computer_use.max_image_dimension` | `1456` | スクリーンショットの長辺をこのピクセル数に制限します。0 にすると縮小しません。 |
| `updates.refresh_cua_driver` | `true` | 対応しているインストールで、アップデーターがコンピューター操作用のドライバーを更新できるようにします。 |

## ターミナルとメッセージの表示 {#terminal-and-message-display}

| 設定 | 既定値 | 使いどころ |
|---|---|---|
| `display.battery` | `false` | バッテリーがある場合に、その状態を表示します。 |
| `display.busy_steer_ack_enabled` | `true` | ターンの処理中に送った方向修正のメッセージに、受け取ったことを知らせます。 |
| `display.cli_refresh_interval` | `1.0` | 従来の CLI の画面を更新する間隔（秒）です。 |
| `display.ephemeral_system_ttl` | `0` | 対応しているプラットフォームで、一時的なシステム通知をこの秒数の後に削除します。0 にすると残します。 |
| `display.friendly_tool_labels` | `true` | 進捗の表示で、既知のツールに読みやすい名前を使います。 |
| `display.inline_diffs` | `true` | ファイル編集のプレビューをその場に表示します。 |
| `display.persist_prompts` | `true` | 回答済みの承認や確認の質問を、スクロールバックに1行の記録として残します。 |
| `display.persistent_output` | `true` | ターミナルの出力をスクロールバックに残します。お使いのターミナルエミュレーターで再表示に問題がある場合は無効にしてください。 |
| `display.persistent_output_max_lines` | `200` | 残した出力を再表示するときの行数の上限です。 |
| `display.platforms.slack.streaming` | `false` | すべてのプラットフォームを変えずに、Slack のストリーミングだけを上書きします。 |
| `display.reasoning_full` | `false` | 対応している場所で、短縮したプレビューではなく、取得できる推論をすべて表示します。 |
| `display.resume_exchanges` | `10` | 再開時の振り返りに含める、ユーザーとアシスタントのやり取りの最大組数です。 |
| `display.resume_max_assistant_chars` | `200` | 振り返りに出す、以前のアシスタントの返答の文字数の上限です。 |
| `display.resume_max_assistant_lines` | `3` | 振り返りに出す、以前のアシスタントの返答の行数の上限です。 |
| `display.resume_max_user_chars` | `300` | 振り返りに出す、ユーザーのメッセージ1件あたりの文字数の上限です。 |
| `display.resume_skip_tool_only` | `true` | ツールだけのやり取りを振り返りから省きます。保存された履歴からは消えません。 |
| `display.tui_agents_nudge` | `true` | 委任した作業を `/agents` で見られることを、1回だけ案内します。 |
| `display.tui_auto_resume_recent` | `false` | TUI の起動時に、最近の会話を自動で再開します。 |
| `display.tui_native` | `false` | TUI で、マウスの追跡を行わずにターミナル本来のスクロールバックを使います。1回だけ試すには `hermes --native` で起動します。 |
| `display.turn_completion_explainer` | `true` | 通常のテキストの返答がないままターンが終わったとき、その理由を説明します。 |
| `display.user_message_preview.first_lines` | `2` | 短縮したユーザーのメッセージで、先頭に残す行数です。 |
| `display.user_message_preview.last_lines` | `2` | 短縮したユーザーのメッセージで、末尾に残す行数です。 |
| `paste_collapse_char_threshold` | `10000` | ターミナルでの貼り付けがこの文字数に達すると、入力欄にテキストのまま残さず、ファイルへの参照に置き換えます。`0` にするとこの判定を行いません。 |
| `paste_collapse_threshold` | `50` | 同じ判定を行数で行います。`0` にすると行いません。 |
| `paste_collapse_threshold_fallback` | `50` | ブラケットペーストに対応していないターミナルで使う、行数の判定です。`0` にすると行いません。 |

## メッセージングと gateway の動作 {#messaging-and-gateway-behavior}

| 設定 | 既定値 | 使いどころ |
|---|---|---|
| `discord.approval_mentions` | `false` | 共有チャンネルで承認を求めるとき、許可されたユーザーにメンションします。 |
| `discord.server_actions` | `""` | サーバーに対する操作を、リストまたはカンマ区切りの名前で制限します。空にすると、ボットの権限とインテントで認められたすべての操作を許可します。 |
| `mattermost.free_response_channels` | `""` | メンションが不要なチャンネルの ID をカンマ区切りで指定します。 |
| `mattermost.require_mention` | `true` | 例外の一覧にないチャンネルでは、メンションされたときだけ返信します。 |
| `telegram.extra.rich_messages` | `false` | 対応しているクライアントで、リッチメッセージの書式を使います。 |
| `telegram.extra.rich_drafts` | `false` | ダイレクトメッセージで、実験的なリッチ下書きのプレビューを有効にします。 |
| `telegram.extra.allow_cjk_rich_messages` | `false` | クライアントが正しく表示できる場合に、中国語・日本語・韓国語のテキストでもリッチ書式を許可します。 |
| `gateway.restart_loop_guard.window_seconds` | `60` | 連続した再起動をひとまとまりとみなす時間枠の最小値（秒）です。 |
| `gateway.restart_loop_guard.max_gap_seconds` | `300` | 続けて起きたとみなす再起動どうしの最大間隔です。上の時間枠より短くはなりません。再起動が繰り返されると自動再開が止まることがありますが、受信メッセージは止まりません。 |
| `gateway.scale_to_zero.idle_timeout_minutes` | `2` | 対象となるオンデマンドの gateway が終了するまでの、動きのない時間（分）です。0 以下の値や有限でない値では既定値を使います。 |
| `dashboard.compute_host_heartbeat_secs` | `15` | 分離されたダッシュボードの計算プロセスが、生存確認の信号を送る間隔（秒）です。 |
| `dashboard.compute_host_respawn_max` | `3` | 分離された計算プロセスを再起動できる回数です。 |

## モデル、接続、音声 {#models-connections-and-voice}

| 設定 | 既定値 | 使いどころ |
|---|---|---|
| `local_runtime.models_max` | `4` | ローカルルーターに常駐させるモデル数の、設定上の上限です。ランタイムが空きメモリに合わせて調整することがあります。 |
| `local_runtime.port` | `0` | Hermes が管理するローカルサーバーのポートです。0 にすると、起動時に空いているポートを選びます。 |
| `mcp.auto_reload_on_config_change` | `true` | 従来の CLI で、変更のあった MCP 接続を読み込み直します。オフの場合は `/reload mcp` を使います。 |
| `mcp_discovery_timeout` | `1.5` | 対話モードの起動時に MCP の検出を待つ秒数です。ツールの実行のタイムアウトではありません。 |
| `mcp_single_query_discovery_timeout` | `15.0` | 単発の問い合わせで検出を待つ秒数です。遅いサーバーも、リクエストの前に使えるようになります。 |
| `moa.active_preset` | `""` | 選択中の mixture-of-agents のプリセットです（ある場合）。 |
| `moa.save_traces` | `false` | mixture-of-agents のトレースを保存します。これらのファイルは、非公開の会話データとして扱ってください。 |
| `moa.trace_dir` | `""` | トレースの保存先を上書きします。通常はエージェントのホームの下の `moa-traces` です。 |
| `models_dev.url` | `""` | models.dev のメタデータの取得元を上書きします。空にすると `https://models.dev/api.json` を使います。 |
| `wake_word.sherpa.model_dir` | `""` | ローカルにある Sherpa のキーワードモデルのディレクトリです。空にすると、既定のモデルのダウンロードを許可します。 |
| `x_search.reasoning_effort` | `null` | X 検索の推論の強さを上書きします。null にするとモデルの既定のままです。 |

## ストレージと診断 {#storage-and-diagnostics}

| 設定 | 既定値 | 使いどころ |
|---|---|---|
| `context.memory_trim.enabled` | `true` | プロセスの未使用のメモリを、定期的に OS へ返そうとします。 |
| `context.memory_trim.cooldown_seconds` | `60.0` | 通常のメモリ返却を試みる最小の間隔（秒）です。 |
| `context.memory_trim.info_log_min_delta_mb` | `0.0` | メモリの変化がこの値（MiB）より小さいとき、情報レベルの記録を省きます。 |
| `context.memory_trim.log_every_n` | `1` | 定期的なメモリ返却を N 回ごとに記録します。強制的な返却は別扱いです。 |
| `database.journal_size_limit` | `null` | SQLite のジャーナルのサイズの上限（バイト）です。null にすると、通常のデータベースの方針がそのまま適用されます。 |
| `database.wal_autocheckpoint` | `null` | 自動チェックポイントを行う WAL のページ数のしきい値です。null にすると、通常の方針がそのまま適用されます。 |
| `doctor.live_probe_timeout` | `10` | `hermes doctor --live` で、実際のサービスを1件確かめるのに使える秒数です。 |
| `logging.level` | `"INFO"` | `agent.log` に記録する最低の重大度です。 |
| `logging.max_size_mb` | `5` | ログファイルをローテーションするまでの1ファイルあたりのサイズ（MiB）です。 |
| `logging.backup_count` | `3` | 残しておくローテーション済みログファイルの数です。 |
| `monitoring.gateway_health_export.metrics_enabled` | `true` | gateway の稼働状況のエクスポートを設定しているとき、メトリクスを含めます。 |
| `monitoring.gateway_health_export.diagnostic_events_enabled` | `true` | 設定済みのエクスポートに、診断イベントを含めます。 |
| `monitoring.gateway_health_export.warning_error_events_enabled` | `true` | 設定済みのエクスポートに、警告とエラーのイベントを含めます。 |
| `monitoring.gateway_health_export.export_interval_seconds` | `60` | メトリクスをエクスポートする間隔（秒）です。 |
| `monitoring.gateway_health_export.logs_export_interval_seconds` | `5` | ログをエクスポートする間隔（秒）です。 |
| `monitoring.gateway_health_export.resource_attributes.deployment.environment.name` | `"production"` | デプロイ環境のラベルです。`resource_attributes` の下では、`deployment.environment.name` をそのまま1つのキーとして書きます。 |
| `monitoring.gateway_health_export.resource_attributes.service.name` | `"hermes-gateway"` | サービスのラベルです。`resource_attributes` の下では、`service.name` をそのまま1つのキーとして書きます。 |
| `telemetry.shared_metrics.endpoint` | `"https://telemetry.nousresearch.com/v1/telemetry"` | 共有メトリクスの送信先です（**有効にした場合**）。送信先を設定しても、メトリクスの共有に同意したことにはなりません。 |

## 指示ファイルと保管庫 {#instruction-files-and-vaults}

| 設定 | 既定値 | 使いどころ |
|---|---|---|
| `security.acked_advisories` | `[]` | 確認済みにしたお知らせの ID です。確認したことの記録であり、対処が済んだことを示すものではありません。 |
| `security.protected_instruction_files` | `true` | 保護された指示ファイルをファイルツールで編集するとき、承認を求めます。 |
| `security.protected_instruction_extra_patterns` | `[]` | 保護する指示ファイルに加える、ファイル名の glob パターンです。例: `*.mdc`。 |
| `vault.bitwarden.binary_path` | `""` | `bw` の絶対パスです。空にすると `PATH` から探します。 |
| `vault.onepassword.binary_path` | `""` | `op` の絶対パスです。空にすると `PATH` から探します。 |
