---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "すべての設定"
description: "Hermes のすべての設定と、その既定値、値を上書きできる場所の一覧です"
upstream_path: reference/settings.md
upstream_blob: 8d45e96d5878e7968ccb31bacc86555fbbb03ba4
sources:
  - https://hermes-agent.nousresearch.com/docs/reference/settings
---

# すべての設定 {#all-settings}

以下の設定にはすべて既定値があるため、自分で設定しなければならないものはありません。変更したいときは、次のうち使いやすい方法を選んでください。

```bash
# 1. One command. It writes ~/.hermes/config.yaml for you.
hermes config set checkpoints.enabled true
```

```yaml
# 2. The same setting, written by hand in ~/.hermes/config.yaml.
checkpoints:
  enabled: true
```

```yaml
# 3. A value from the environment or ~/.hermes/.env. It takes the setting's own type.
checkpoints:
  enabled: ${MY_CHECKPOINTS}
```

- **現在使われている値を確認する:** `hermes config get checkpoints.enabled`
- **既定値に戻す:** `hermes config unset checkpoints.enabled`

**優先される順番:** 起動するコマンドに付けたフラグ、[管理者が管理している](/hermes/docs/user-guide/managed-scope/)値、`config.yaml`、既定値の順に優先されます。「環境変数」列の変数は、`config.yaml` にその設定がないときに使われます。ただし、**(優先)** と付いた変数は `config.yaml` より優先されるため、ここの設定を変更する前にその変数を削除してください。そのほかの注記は、その変数がどのように働くかを示しています。

フラグの効果は、その回の起動に限られます。API キーなどの秘密情報は、設定ではなく環境変数で指定します。詳しくは[環境変数](/hermes/docs/reference/environment-variables/)をご覧ください。

## セクション {#sections}

1026 個の設定が 102 のセクションに分かれています。このほかに、[既定値のない設定が 78 個](#settings-without-a-default)あります。

[agent](#agent) · [approvals](#approvals) · [attachments](#attachments) · [auth](#auth) · [auxiliary](#auxiliary) · [bedrock](#bedrock) · [bot_desktop](#bot_desktop) · [bot_mode](#bot_mode) · [browser](#browser) · [checkpoints](#checkpoints) · [code_execution](#code_execution) · [command_allowlist](#command_allowlist) · [compression](#compression) · [computer_use](#computer_use) · [context](#context) · [context_file_max_chars](#context_file_max_chars) · [context_file_read_timeout](#context_file_read_timeout) · [credential_pool_strategies](#credential_pool_strategies) · [cron](#cron) · [curator](#curator) · [dashboard](#dashboard) · [database](#database) · [delegation](#delegation) · [desktop](#desktop) · [discord](#discord) · [display](#display) · [doctor](#doctor) · [fallback](#fallback) · [fallback_providers](#fallback_providers) · [file_read_max_chars](#file_read_max_chars) · [gateway](#gateway) · [goals](#goals) · [hooks](#hooks) · [hooks_auto_accept](#hooks_auto_accept) · [hosted_rooms](#hosted_rooms) · [human_delay](#human_delay) · [kanban](#kanban) · [local_runtime](#local_runtime) · [logging](#logging) · [loops](#loops) · [lsp](#lsp) · [matrix](#matrix) · [mattermost](#mattermost) · [max_concurrent_sessions](#max_concurrent_sessions) · [max_live_sessions](#max_live_sessions) · [mcp](#mcp) · [mcp_discovery_timeout](#mcp_discovery_timeout) · [mcp_single_query_discovery_timeout](#mcp_single_query_discovery_timeout) · [memory](#memory) · [moa](#moa) · [model](#model) · [model_catalog](#model_catalog) · [model_overrides](#model_overrides) · [models_dev](#models_dev) · [monitoring](#monitoring) · [network](#network) · [nous](#nous) · [onboarding](#onboarding) · [openrouter](#openrouter) · [paste_collapse_char_threshold](#paste_collapse_char_threshold) · [paste_collapse_threshold](#paste_collapse_threshold) · [paste_collapse_threshold_fallback](#paste_collapse_threshold_fallback) · [personalities](#personalities) · [platform_hints](#platform_hints) · [plugins](#plugins) · [prefill_messages_file](#prefill_messages_file) · [privacy](#privacy) · [prompt_caching](#prompt_caching) · [providers](#providers) · [proxy](#proxy) · [quick_commands](#quick_commands) · [runtime](#runtime) · [secrets](#secrets) · [security](#security) · [session](#session) · [session_search](#session_search) · [sessions](#sessions) · [skills](#skills) · [slack](#slack) · [streaming](#streaming) · [stt](#stt) · [telegram](#telegram) · [telemetry](#telemetry) · [terminal](#terminal) · [timezone](#timezone) · [tool_loop_guardrails](#tool_loop_guardrails) · [tool_output](#tool_output) · [tools](#tools) · [toolsets](#toolsets) · [tts](#tts) · [updates](#updates) · [vault](#vault) · [vertex](#vertex) · [vision](#vision) · [voice](#voice) · [wake_word](#wake_word) · [web](#web) · [webapp](#webapp) · [whatsapp](#whatsapp) · [worktree_min_free_gb](#worktree_min_free_gb) · [worktrees](#worktrees) · [x_search](#x_search)

## agent {#agent}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `agent.agent_cache.idle_ttl_secs` | `3600` |  |  | [API サーバー](/hermes/docs/user-guide/features/api-server/) |
| `agent.agent_cache.max_evictions_per_pass` | `16` |  |  | [ゲートウェイのセッションライフサイクル](/hermes/docs/developer-guide/gateway-session-lifecycle/) |
| `agent.agent_cache.max_size` | `128` |  |  | [ゲートウェイのセッションライフサイクル](/hermes/docs/developer-guide/gateway-session-lifecycle/) |
| `agent.agent_cache.memory_high_mb` | `"auto"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.agent_cache.protect_recent` | `8` |  |  | [ゲートウェイのセッションライフサイクル](/hermes/docs/developer-guide/gateway-session-lifecycle/) |
| `agent.api_max_retries` | `3` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.audio_input_mode` | `"auto"` |  |  | [画像の貼り付けと視覚認識](/hermes/docs/user-guide/features/vision/) |
| `agent.auto_recovery_cycles` | `5` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.bot_mode_protocol` | `true` |  |  | [エージェント](/hermes/docs/user-guide/bot-mode/) |
| `agent.budget_warning_ratio` | 未設定 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.build_wait_timeout` | `600` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.clarify_timeout` | `90` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.codex_request_compression` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.codex_websocket` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.coding_context` | `"auto"` |  |  | [gateway のローカルセッション](/hermes/docs/developer-guide/gateway-local-sessions/) |
| `agent.coding_instructions` | 空 |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |
| `agent.cron_drain_timeout` | `30` | `HERMES_CRON_DRAIN_TIMEOUT` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `agent.daybreak` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.disabled_toolsets` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.empty_response_guard.enabled` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.environment_hint` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.environment_probe` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.execution_guidance` | `"auto"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.fast_auto_seconds` | `60` |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `agent.gateway_auto_continue_freshness` | `3600` | `HERMES_AUTO_CONTINUE_FRESHNESS` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [ゲートウェイのセッションライフサイクル](/hermes/docs/developer-guide/gateway-session-lifecycle/) |
| `agent.gateway_notify_interval` | `180` | `HERMES_AGENT_NOTIFY_INTERVAL` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `agent.gateway_startup_restore_drain_timeout` | `30` | `HERMES_STARTUP_RESTORE_DRAIN_TIMEOUT` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.gateway_startup_warmup_timeout` | `20` | `HERMES_STARTUP_WARMUP_TIMEOUT` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.gateway_timeout` | `1800` | `HERMES_AGENT_TIMEOUT` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.gateway_timeout_warning` | `900` | `HERMES_AGENT_TIMEOUT_WARNING` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.gateway_turn_lease_timeout` | `5` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.image_input_mode` | `"auto"` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `agent.intent_ack_continuation` | `"auto"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.local_stream_stale_timeout` | `900` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.max_turns` | 未設定 | `HERMES_MAX_ITERATIONS` | `--max-turns` | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.max_verify_nudges` | `3` |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |
| `agent.offline_wait_minutes` | `360` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.parallel_tool_call_guidance` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.reasoning_echo` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.reasoning_overrides` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.reconnect_attention_after` | `7200` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.restart_after_turn_timeout` | `1800` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.restart_drain_timeout` | `0` | `HERMES_RESTART_DRAIN_TIMEOUT` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.run_budget_seconds` | 未設定 |  | `--run-budget` | [従来型のゲートウェイクライアント](/hermes/docs/developer-guide/gateway-classic-cli/) |
| `agent.sanitizer_heal_escalation_threshold` | `3` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.service_tier` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.session_stall_timeout` | `300` | `HERMES_SESSION_STALL_TIMEOUT` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.stall_guards` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.stream_drain_timeout` | `2.0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.stream_max_lifetime` | `0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.task_completion_guidance` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `agent.text_verbosity` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.tool_use_enforcement` | `"auto"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.turn_liveness.poll_s` | `15.0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.turn_liveness.timeout_s` | `600.0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.verify_guidance` | `true` |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |
| `agent.verify_on_stop` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `agent.video_input_mode` | `"auto"` |  |  | [画像の貼り付けと視覚認識](/hermes/docs/user-guide/features/vision/) |

## approvals {#approvals}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `approvals.approvers` | `["*"]` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `approvals.approvers_only` | `false` |  |  | [セキュリティ](/hermes/docs/user-guide/security/) |
| `approvals.ask_in_local_turns.browser_exec` | `false` |  |  | [セキュリティ](/hermes/docs/user-guide/security/) |
| `approvals.ask_in_local_turns.execute_code` | `false` |  |  | [コードの実行](/hermes/docs/user-guide/features/code-execution/) |
| `approvals.cron_mode` | `"deny"` |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |
| `approvals.denial_breaker_threshold` | `3` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `approvals.deny` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `approvals.destructive_slash_confirm` | `true` |  |  | [スラッシュコマンド一覧](/hermes/docs/reference/slash-commands/) |
| `approvals.discord_prompt_timeout` | `300` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `approvals.mcp_reload_confirm` | `true` |  |  | [MCP（Model Context Protocol）](/hermes/docs/user-guide/features/mcp/) |
| `approvals.mode` | `"smart"` |  | `--yolo` | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `approvals.shared_chat_always` | `true` |  |  | [セキュリティ](/hermes/docs/user-guide/security/) |
| `approvals.single_query_mode` | `"deny"` |  |  | [エージェント](/hermes/docs/user-guide/bot-mode/) |
| `approvals.smart_policy` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `approvals.timeout` | `300` |  |  | [ACP ホスト連携](/hermes/docs/user-guide/features/acp/) |
| `approvals.tools` | 空 |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `approvals.unattended_mode` | `"deny"` |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |

## attachments {#attachments}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `attachments.storage` | `"hermes-home"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## auth {#auth}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `auth.adopt_external_logins` | `true` |  |  | [認証情報プール](/hermes/docs/user-guide/features/credential-pools/) |
| `auth.codex_login_flow` | `"device_code"` |  |  | [認証情報プール](/hermes/docs/user-guide/features/credential-pools/) |

## auxiliary {#auxiliary}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `auxiliary.approval.api_key` | 空 |  |  |  |
| `auxiliary.approval.base_url` | 空 |  |  |  |
| `auxiliary.approval.extra_body` | 空 |  |  |  |
| `auxiliary.approval.model` | 空 |  |  |  |
| `auxiliary.approval.provider` | `"auto"` |  |  |  |
| `auxiliary.approval.reasoning_effort` | 空 |  |  |  |
| `auxiliary.approval.timeout` | `30` |  |  |  |
| `auxiliary.background_review.api_key` | 空 |  |  |  |
| `auxiliary.background_review.base_url` | 空 |  |  |  |
| `auxiliary.background_review.enabled` | `true` |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |
| `auxiliary.background_review.extra_body` | 空 |  |  |  |
| `auxiliary.background_review.model` | 空 |  |  | [ずっと残る記憶](/hermes/docs/user-guide/features/memory/) |
| `auxiliary.background_review.provider` | `"auto"` |  |  | [ずっと残る記憶](/hermes/docs/user-guide/features/memory/) |
| `auxiliary.background_review.reasoning_effort` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.background_review.timeout` | `120` |  |  |  |
| `auxiliary.compression.api_key` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.compression.base_url` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.compression.extra_body` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.compression.model` | 空 |  |  | [Nix と NixOS のセットアップ](/hermes/docs/getting-started/nix-setup/) |
| `auxiliary.compression.no_progress_timeout` | 未設定 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.compression.provider` | `"auto"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.compression.reasoning_effort` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.compression.timeout` | `120` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.curator.api_key` | 空 |  |  |  |
| `auxiliary.curator.base_url` | 空 |  |  |  |
| `auxiliary.curator.extra_body` | 空 |  |  |  |
| `auxiliary.curator.model` | 空 |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `auxiliary.curator.provider` | `"auto"` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `auxiliary.curator.reasoning_effort` | 空 |  |  |  |
| `auxiliary.curator.timeout` | `600` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `auxiliary.free_only` | `false` |  |  |  |
| `auxiliary.goal_judge.api_key` | 空 |  |  |  |
| `auxiliary.goal_judge.base_url` | 空 |  |  |  |
| `auxiliary.goal_judge.extra_body` | 空 |  |  |  |
| `auxiliary.goal_judge.model` | 空 |  |  | [Codex App-Server ランタイム（任意）](/hermes/docs/user-guide/features/codex-app-server-runtime/) |
| `auxiliary.goal_judge.provider` | `"auto"` |  |  | [Codex App-Server ランタイム（任意）](/hermes/docs/user-guide/features/codex-app-server-runtime/) |
| `auxiliary.goal_judge.reasoning_effort` | 空 |  |  |  |
| `auxiliary.goal_judge.timeout` | `60` |  |  |  |
| `auxiliary.group_router.api_key` | 空 |  |  |  |
| `auxiliary.group_router.base_url` | 空 |  |  |  |
| `auxiliary.group_router.extra_body` | 空 |  |  |  |
| `auxiliary.group_router.model` | 空 |  |  |  |
| `auxiliary.group_router.provider` | `"auto"` |  |  |  |
| `auxiliary.group_router.reasoning_effort` | 空 |  |  |  |
| `auxiliary.group_router.timeout` | `20` |  |  |  |
| `auxiliary.kanban_decomposer.api_key` | 空 |  |  |  |
| `auxiliary.kanban_decomposer.base_url` | 空 |  |  |  |
| `auxiliary.kanban_decomposer.extra_body` | 空 |  |  |  |
| `auxiliary.kanban_decomposer.model` | 空 |  |  |  |
| `auxiliary.kanban_decomposer.provider` | `"auto"` |  |  |  |
| `auxiliary.kanban_decomposer.reasoning_effort` | 空 |  |  |  |
| `auxiliary.kanban_decomposer.timeout` | `180` |  |  |  |
| `auxiliary.mcp.api_key` | 空 |  |  |  |
| `auxiliary.mcp.base_url` | 空 |  |  |  |
| `auxiliary.mcp.extra_body` | 空 |  |  |  |
| `auxiliary.mcp.model` | 空 |  |  | [フォールバックプロバイダー](/hermes/docs/user-guide/features/fallback-providers/) |
| `auxiliary.mcp.provider` | `"auto"` |  |  | [フォールバックプロバイダー](/hermes/docs/user-guide/features/fallback-providers/) |
| `auxiliary.mcp.reasoning_effort` | 空 |  |  |  |
| `auxiliary.mcp.timeout` | `30` |  |  |  |
| `auxiliary.memory_query_rewrite.api_key` | 空 |  |  |  |
| `auxiliary.memory_query_rewrite.base_url` | 空 |  |  |  |
| `auxiliary.memory_query_rewrite.extra_body` | 空 |  |  |  |
| `auxiliary.memory_query_rewrite.model` | 空 |  |  |  |
| `auxiliary.memory_query_rewrite.provider` | `"auto"` |  |  |  |
| `auxiliary.memory_query_rewrite.timeout` | `8` |  |  |  |
| `auxiliary.moa_aggregator.api_key` | 空 |  |  |  |
| `auxiliary.moa_aggregator.base_url` | 空 |  |  |  |
| `auxiliary.moa_aggregator.extra_body` | 空 |  |  |  |
| `auxiliary.moa_aggregator.model` | 空 |  |  |  |
| `auxiliary.moa_aggregator.provider` | `"auto"` |  |  |  |
| `auxiliary.moa_aggregator.timeout` | `900` |  |  |  |
| `auxiliary.moa_reference.api_key` | 空 |  |  |  |
| `auxiliary.moa_reference.base_url` | 空 |  |  |  |
| `auxiliary.moa_reference.extra_body` | 空 |  |  |  |
| `auxiliary.moa_reference.model` | 空 |  |  |  |
| `auxiliary.moa_reference.provider` | `"auto"` |  |  |  |
| `auxiliary.moa_reference.timeout` | `900` |  |  |  |
| `auxiliary.monitor.api_key` | 空 |  |  |  |
| `auxiliary.monitor.base_url` | 空 |  |  |  |
| `auxiliary.monitor.extra_body` | 空 |  |  |  |
| `auxiliary.monitor.model` | 空 |  |  |  |
| `auxiliary.monitor.provider` | `"auto"` |  |  |  |
| `auxiliary.monitor.reasoning_effort` | 空 |  |  |  |
| `auxiliary.monitor.timeout` | `60` |  |  |  |
| `auxiliary.openrouter_model` | 空 |  |  |  |
| `auxiliary.profile_describer.api_key` | 空 |  |  |  |
| `auxiliary.profile_describer.base_url` | 空 |  |  |  |
| `auxiliary.profile_describer.extra_body` | 空 |  |  |  |
| `auxiliary.profile_describer.model` | 空 |  |  |  |
| `auxiliary.profile_describer.provider` | `"auto"` |  |  |  |
| `auxiliary.profile_describer.reasoning_effort` | 空 |  |  |  |
| `auxiliary.profile_describer.timeout` | `60` |  |  |  |
| `auxiliary.review.api_key` | 空 |  |  |  |
| `auxiliary.review.api_mode` | 空 |  |  |  |
| `auxiliary.review.base_url` | 空 |  |  |  |
| `auxiliary.review.model` | 空 |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `auxiliary.review.provider` | `"auto"` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `auxiliary.stream_only_base_urls` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.title_generation.api_key` | 空 |  |  |  |
| `auxiliary.title_generation.base_url` | 空 |  |  |  |
| `auxiliary.title_generation.enabled` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.title_generation.extra_body` | 空 |  |  |  |
| `auxiliary.title_generation.language` | 空 |  |  |  |
| `auxiliary.title_generation.model` | 空 |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `auxiliary.title_generation.model_upgrade_enabled` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.title_generation.prefer_fast_model` | `false` |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `auxiliary.title_generation.provider` | `"auto"` |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `auxiliary.title_generation.reasoning_effort` | 空 |  |  |  |
| `auxiliary.title_generation.timeout` | `30` |  |  |  |
| `auxiliary.transient_retries` | `2` |  |  |  |
| `auxiliary.triage_specifier.api_key` | 空 |  |  |  |
| `auxiliary.triage_specifier.base_url` | 空 |  |  |  |
| `auxiliary.triage_specifier.extra_body` | 空 |  |  |  |
| `auxiliary.triage_specifier.model` | 空 |  |  |  |
| `auxiliary.triage_specifier.provider` | `"auto"` |  |  |  |
| `auxiliary.triage_specifier.reasoning_effort` | 空 |  |  |  |
| `auxiliary.triage_specifier.timeout` | `120` |  |  |  |
| `auxiliary.tts_audio_tags.api_key` | 空 |  |  |  |
| `auxiliary.tts_audio_tags.base_url` | 空 |  |  |  |
| `auxiliary.tts_audio_tags.extra_body` | 空 |  |  |  |
| `auxiliary.tts_audio_tags.model` | 空 |  |  |  |
| `auxiliary.tts_audio_tags.provider` | `"auto"` |  |  |  |
| `auxiliary.tts_audio_tags.reasoning_effort` | 空 |  |  |  |
| `auxiliary.tts_audio_tags.timeout` | `30` |  |  |  |
| `auxiliary.vision.api_key` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.vision.base_url` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.vision.download_timeout` | `30` |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `auxiliary.vision.extra_body` | 空 |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `auxiliary.vision.model` | 空 | `AUXILIARY_VISION_MODEL` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.vision.provider` | `"auto"` |  |  | [フォールバックプロバイダー](/hermes/docs/user-guide/features/fallback-providers/) |
| `auxiliary.vision.reasoning_effort` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.vision.timeout` | `120` |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `auxiliary.voice_chat.api_key` | 空 |  |  |  |
| `auxiliary.voice_chat.base_url` | 空 |  |  |  |
| `auxiliary.voice_chat.extra_body` | 空 |  |  |  |
| `auxiliary.voice_chat.model` | 空 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `auxiliary.voice_chat.provider` | `"auto"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `auxiliary.voice_chat.reasoning_effort` | `"none"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `auxiliary.voice_chat.timeout` | `120` |  |  |  |

## bedrock {#bedrock}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `bedrock.discovery.enabled` | `true` |  |  | [AWS Bedrock](/hermes/docs/guides/aws-bedrock/) |
| `bedrock.discovery.provider_filter` | 空 |  |  | [AWS Bedrock](/hermes/docs/guides/aws-bedrock/) |
| `bedrock.discovery.refresh_interval` | `3600` |  |  | [AWS Bedrock](/hermes/docs/guides/aws-bedrock/) |
| `bedrock.guardrail.guardrail_identifier` | 空 |  |  | [AWS Bedrock](/hermes/docs/guides/aws-bedrock/) |
| `bedrock.guardrail.guardrail_version` | 空 |  |  | [AWS Bedrock](/hermes/docs/guides/aws-bedrock/) |
| `bedrock.guardrail.stream_processing_mode` | `"async"` |  |  | [AWS Bedrock](/hermes/docs/guides/aws-bedrock/) |
| `bedrock.guardrail.trace` | `"disabled"` |  |  | [AWS Bedrock](/hermes/docs/guides/aws-bedrock/) |
| `bedrock.region` | 空 |  |  | [AWS Bedrock](/hermes/docs/guides/aws-bedrock/) |

## bot_desktop {#bot_desktop}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `bot_desktop.auto_start` | `false` |  |  | [エージェントの画面](/hermes/docs/user-guide/features/bot-screen/) |
| `bot_desktop.geometry` | `"1440x900"` |  |  | [エージェントの画面](/hermes/docs/user-guide/features/bot-screen/) |
| `bot_desktop.idle_stop_minutes` | `30` |  |  | [エージェントの画面](/hermes/docs/user-guide/features/bot-screen/) |
| `bot_desktop.min_free_memory_mb` | `1536` |  |  | [エージェントの画面](/hermes/docs/user-guide/features/bot-screen/) |
| `bot_desktop.placement` | `"auto"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## bot_mode {#bot_mode}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `bot_mode.envelope_ttl_seconds` | `900` |  |  | [エージェント](/hermes/docs/user-guide/bot-mode/) |
| `bot_mode.turn_wait_seconds` | `120` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## browser {#browser}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `browser.allow_private_urls` | `false` |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.auto_local_for_private_urls` | `true` |  |  | [セキュリティ](/hermes/docs/user-guide/security/) |
| `browser.camofox` | 空 |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.cdp_url` | 空 |  |  | [API サーバー](/hermes/docs/user-guide/features/api-server/) |
| `browser.chromium_args` | 空 |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.chromium_sandbox` | `"auto"` |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.command_timeout` | `30` |  |  | [Windows（ネイティブ）ガイド](/hermes/docs/user-guide/windows-native/) |
| `browser.dialog_policy` | `"must_respond"` |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.dialog_timeout_s` | `300` |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.engine` | `"auto"` |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.executable_path` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `browser.headed` | `false` |  |  | [エージェントの画面](/hermes/docs/user-guide/features/bot-screen/) |
| `browser.inactivity_timeout` | `120` |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.real_profile_autoclose` | `false` |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.real_profile_browser` | 空 |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.real_profile_pin` | 空 |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.use_real_profile` | `false` |  |  | [ブラウザの自動操作](/hermes/docs/user-guide/features/browser/) |
| `browser.user_data_dir` | 空 |  |  | [エージェントの画面](/hermes/docs/user-guide/features/bot-screen/) |

## checkpoints {#checkpoints}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `checkpoints.auto_prune` | `true` |  |  | [チェックポイントと /rollback](/hermes/docs/user-guide/checkpoints-and-rollback/) |
| `checkpoints.enabled` | `false` |  | `--checkpoints` | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `checkpoints.max_file_size_mb` | `10` |  |  | [チェックポイントと /rollback](/hermes/docs/user-guide/checkpoints-and-rollback/) |
| `checkpoints.max_snapshots` | `20` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `checkpoints.max_total_size_mb` | `500` |  |  | [チェックポイントと /rollback](/hermes/docs/user-guide/checkpoints-and-rollback/) |
| `checkpoints.min_interval_hours` | `24` |  |  | [チェックポイントと /rollback](/hermes/docs/user-guide/checkpoints-and-rollback/) |
| `checkpoints.retention_days` | `7` |  |  | [チェックポイントと /rollback](/hermes/docs/user-guide/checkpoints-and-rollback/) |

## code_execution {#code_execution}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `code_execution.kernel_idle_timeout` | `1800` |  |  | [コードの実行](/hermes/docs/user-guide/features/code-execution/) |
| `code_execution.max_session_kernels` | `4` |  |  | [コードの実行](/hermes/docs/user-guide/features/code-execution/) |
| `code_execution.mode` | `"project"` |  |  | [コードの実行](/hermes/docs/user-guide/features/code-execution/) |

## command_allowlist {#command_allowlist}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `command_allowlist` | 空 |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |

## compression {#compression}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `compression.abort_on_summary_failure` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `compression.checkpoint_required` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.codex_app_server_auto` | `"native"` |  |  | [コンテキストの圧縮とキャッシュ](/hermes/docs/developer-guide/context-compression-and-caching/) |
| `compression.codex_gpt55_autoraise` | `true` |  |  | [コンテキストの圧縮とキャッシュ](/hermes/docs/developer-guide/context-compression-and-caching/) |
| `compression.codex_gpt55_autoraise_notice` | `true` |  |  | [コンテキストの圧縮とキャッシュ](/hermes/docs/developer-guide/context-compression-and-caching/) |
| `compression.codex_responses_compact_threshold` | 未設定 |  |  | [コンテキストの圧縮とキャッシュ](/hermes/docs/developer-guide/context-compression-and-caching/) |
| `compression.codex_responses_native` | `"auto"` |  |  | [コンテキストの圧縮とキャッシュ](/hermes/docs/developer-guide/context-compression-and-caching/) |
| `compression.context_hard_ceiling_seconds` | `0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.context_timeout_seconds` | `120` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.context_total_ceiling_seconds` | `600` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.enabled` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.hygiene_failure_cooldown_seconds` | `300` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.hygiene_hard_message_limit` | `5000` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.hygiene_max_turn_hold_seconds` | `10` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.hygiene_timeout_seconds` | `30` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.hygiene_total_ceiling_seconds` | `600` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.idle_compact_after_seconds` | `0` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `compression.max_attempts` | `3` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `compression.min_tail_user_messages` | `1` |  |  | [コンテキストの圧縮とキャッシュ](/hermes/docs/developer-guide/context-compression-and-caching/) |
| `compression.model_thresholds` | 空 |  |  | [コンテキストの圧縮とキャッシュ](/hermes/docs/developer-guide/context-compression-and-caching/) |
| `compression.prepare_ahead` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.proactive_prune_min_reclaim_tokens` | `4096` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.proactive_prune_min_result_chars` | `8000` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.proactive_prune_tokens` | `0` |  |  | [メモリープロバイダープラグイン](/hermes/docs/developer-guide/memory-provider-plugin/) |
| `compression.progress_notices` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.protect_first_n` | `3` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.protect_last_n` | `20` |  |  | [エージェントループの内部](/hermes/docs/developer-guide/agent-loop/) |
| `compression.tail_mode` | `"lean"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.target_ratio` | `0.2` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `compression.threshold` | `0.5` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `compression.threshold_tokens` | 未設定 |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |

## computer_use {#computer_use}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `computer_use.allow_unsigned_driver` | `false` |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |
| `computer_use.autostart` | `false` |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |
| `computer_use.ax_max_elements` | `200` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `computer_use.capability_manifest` | 空 |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |
| `computer_use.capture_after_mode` | `"som"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `computer_use.cua_telemetry` | `false` |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |
| `computer_use.max_image_dimension` | `1456` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `computer_use.native_wayland` | `false` |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |
| `computer_use.no_overlay` | 未設定 |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |
| `computer_use.permission_mode` | `"standard"` |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |

## context {#context}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `context.engine` | `"compressor"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `context.memory_trim.cooldown_seconds` | `60.0` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `context.memory_trim.enabled` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `context.memory_trim.info_log_min_delta_mb` | `0.0` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `context.memory_trim.log_every_n` | `1` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## context_file_max_chars {#context_file_max_chars}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `context_file_max_chars` | 未設定 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## context_file_read_timeout {#context_file_read_timeout}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `context_file_read_timeout` | `5.0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## credential_pool_strategies {#credential_pool_strategies}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `credential_pool_strategies` | 空 |  |  | [認証情報プール](/hermes/docs/user-guide/features/credential-pools/) |

## cron {#cron}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `cron.allow_agent_scheduling` | `false` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.catch_up_missed` | `true` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.chronos.callback_url` | 空 |  |  | [Chronos managed-cron の契約](/hermes/docs/developer-guide/chronos-managed-cron-contract/) |
| `cron.chronos.expected_audience` | 空 |  |  | [Chronos managed-cron の契約](/hermes/docs/developer-guide/chronos-managed-cron-contract/) |
| `cron.chronos.nas_jwks_url` | 空 |  |  | [Chronos managed-cron の契約](/hermes/docs/developer-guide/chronos-managed-cron-contract/) |
| `cron.chronos.portal_url` | `"https://portal.nousresearch.com"` |  |  | [Chronos managed-cron の契約](/hermes/docs/developer-guide/chronos-managed-cron-contract/) |
| `cron.delivery.notify` | `true` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.failure_repeat_alert_hours` | `6` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.max_parallel_jobs` | 未設定 | `HERMES_CRON_MAX_PARALLEL` **(優先)** |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.media_send_timeout_seconds` | `300` | `HERMES_CRON_MEDIA_SEND_TIMEOUT` **(優先)** |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `cron.mirror_delivery` | `false` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.model` | 空 |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.model_provider` | 空 |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.output_retention` | `50` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.preflight` | `true` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.proactive` | `true` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `cron.provider` | 空 |  |  | [CLIコマンド一覧](/hermes/docs/reference/cli-commands/) |
| `cron.require_restart_safe_scope` | `false` |  |  | [Nix と NixOS のセットアップ](/hermes/docs/getting-started/nix-setup/) |
| `cron.script_timeout_seconds` | `3600` | `HERMES_CRON_SCRIPT_TIMEOUT` **(優先)** |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `cron.session_db_timeout_seconds` | `10` | `HERMES_CRON_SESSION_DB_TIMEOUT` **(優先)** |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `cron.wrap_response` | `true` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |

## curator {#curator}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `curator.archive_after_days` | `30` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `curator.archive_ttl_days` | `0` |  |  | [CLIコマンド一覧](/hermes/docs/reference/cli-commands/) |
| `curator.backup.enabled` | `true` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `curator.backup.keep` | `2` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `curator.consolidate` | `false` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `curator.enabled` | `true` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `curator.interval_hours` | `168` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `curator.min_idle_hours` | `2` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `curator.prune_builtins` | `false` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `curator.stale_after_days` | `14` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |

## dashboard {#dashboard}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `dashboard.basic_auth.password` | 空 |  |  | [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) |
| `dashboard.basic_auth.password_hash` | 空 |  |  | [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) |
| `dashboard.basic_auth.secret` | 空 |  |  | [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) |
| `dashboard.basic_auth.session_ttl_seconds` | `0` |  |  | [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) |
| `dashboard.basic_auth.username` | 空 |  |  | [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) |
| `dashboard.compute_host_heartbeat_secs` | `15` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `dashboard.compute_host_respawn_max` | `3` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `dashboard.drain_auth.min_secret_chars` | `43` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `dashboard.drain_auth.scope` | `"drain"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `dashboard.hsts` | `false` |  |  | [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) |
| `dashboard.oauth.client_id` | 空 |  |  | [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) |
| `dashboard.oauth.portal_url` | 空 |  |  | [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) |
| `dashboard.public_url` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `dashboard.replay_coalesce_deltas` | `true` |  |  | [外部プログラムからの連携](/hermes/docs/developer-guide/programmatic-integration/) |
| `dashboard.session_token_auth.enabled` | `true` |  |  | [Webapp の認証](/hermes/docs/user-guide/features/webapp-auth/) |
| `dashboard.show_token_analytics` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `dashboard.startup_orphan_sweep` | `true` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `dashboard.theme` | `"default"` |  |  | [ダッシュボードを広げる](/hermes/docs/user-guide/features/extending-the-dashboard/) |
| `dashboard.trusted_proxies` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `dashboard.turn_isolation` | `false` |  |  | [デスクトップのプラグイン SDK（@hermes/plugin-sdk）](/hermes/docs/developer-guide/desktop-plugin-sdk/) |
| `dashboard.ws_orphan_activity_stale_s` | `600.0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `dashboard.ws_orphan_reap_grace_s` | `20.0` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `dashboard.ws_ping_interval` | `20.0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `dashboard.ws_ping_timeout` | `20.0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## database {#database}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `database.journal_mode` | `"wal"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `database.journal_size_limit` | 未設定 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `database.wal_autocheckpoint` | 未設定 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## delegation {#delegation}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `delegation.api_key` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.api_mode` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.auto_resume` | `false` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.auto_resume_deadline_minutes` | `360` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.backend` | `"default"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.backends` | 空 |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.base_url` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.child_timeout_seconds` | `0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.compression_threshold_tokens` | `0` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.fallback_providers` | 未設定 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.gateway_mode` | `"auto"` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.independent_completions` | `false` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.inherit_mcp_toolsets` | `true` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.max_concurrent_children` | `10` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.max_iterations` | 未設定 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.max_resumable` | `32` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.max_spawn_depth` | `1` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.max_summary_chars` | `24000` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.model` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.oneshot_max_children` | `2` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.orchestrator_enabled` | `true` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.prefix_stagger_seconds` | `0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.provider` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.reasoning_effort` | 空 |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `delegation.request_overrides` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `delegation.resumable_ttl_hours` | `48` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.subagent_auto_approve` | `false` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `delegation.surface_child_process_notifications` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## desktop {#desktop}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `desktop.auto_continue.enabled` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `desktop.auto_continue.freshness_minutes` | `15` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `desktop.auto_continue.max_attempts` | `2` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `desktop.disable_gpu` | `"auto"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `desktop.electron_flags` | 空 |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `desktop.font_family` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `desktop.macos_signing_identity` | 空 |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `desktop.manage_launcher_entry` | `true` |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `desktop.ozone_platform_hint` | `"auto"` |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `desktop.password_store` | `"auto"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `desktop.renderer_accessibility` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `desktop.renderer_max_old_space_mb` | `0` |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `desktop.repo_scan_enabled` | `true` |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `desktop.repo_scan_exclude_paths` | 空 |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `desktop.repo_scan_roots` | 空 |  |  | [Hermes の管理画面](/hermes/docs/user-guide/features/web-dashboard/) |
| `desktop.ssh_path` | 空 |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |

## discord {#discord}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `discord.allow_all_mentions_in_direct_sends` | `false` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.allow_any_attachment` | `false` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.allowed_channels` | 空 |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.approval_mentions` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `discord.auto_thread` | `true` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.bots_require_inline_mention` | `true` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.channel_prompts` | 空 |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.dm_role_auth_guild` | 空 |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.free_response_auto_thread` | `false` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.free_response_channels` | 空 |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.history_backfill` | `true` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.history_backfill_limit` | `50` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.max_attachment_bytes` | `33554432` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.missed_message_backfill.channels` | 空 |  |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `discord.missed_message_backfill.enabled` | `false` |  |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `discord.missed_message_backfill.limit` | `100` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.missed_message_backfill.max_attempts` | `3` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.missed_message_backfill.max_dispatches` | `10` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.missed_message_backfill.window_seconds` | `21600` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.reactions` | `true` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.require_mention` | `true` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.server_actions` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `discord.thread_require_mention` | `false` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_channel_inactivity_timeout_seconds` | `300` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_fx.ack_enabled` | `true` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_fx.ack_phrases` | `["Let me look into that.", "One moment.", "Checking on that now.", "Give me a sec.", "On it."]` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_fx.ambient_enabled` | `true` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_fx.ambient_gain` | `0.18` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_fx.ambient_path` | 空 |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_fx.duck_gain` | `0.06` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_fx.enabled` | `false` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_fx.speech_gain` | `1.0` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.voice_playback_timeout_seconds` | `120` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.websocket_event_max_silence_seconds` | `14400` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.websocket_heartbeat_ack_max_age_seconds` | `60` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `discord.websocket_liveness_failure_threshold` | `2` |  |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `discord.websocket_liveness_interval_seconds` | `15` |  |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `discord.websocket_max_latency_seconds` | `30` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |

## display {#display}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `display.answer_wrap` | `"word"` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `display.background_process_notifications` | `"concise"` |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |
| `display.battery` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.bell_on_complete` | `false` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `display.bell_on_prompt` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.busy_input_mode` | `"interrupt"` | `HERMES_GATEWAY_BUSY_INPUT_MODE` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `display.busy_steer_ack_enabled` | `true` | `HERMES_GATEWAY_BUSY_STEER_ACK_ENABLED` **(優先)** |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.cli_layout` | `"modern"` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `display.cli_multiline_shortcuts` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.cli_rebuild_scrollback_on_redraw` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.cli_refresh_interval` | `1.0` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.compact` | `false` |  |  | [従来型のゲートウェイクライアント](/hermes/docs/developer-guide/gateway-classic-cli/) |
| `display.credits_notices` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.ephemeral_system_ttl` | `0` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.final_response_markdown` | `"strip"` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `display.focus_saved_tool_progress` | `"all"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.focus_view` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.friendly_tool_labels` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.inline_diffs` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.inline_images` | `"auto"` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `display.interface` | `"cli"` |  | `--tui`, `--cli` | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `display.interim_assistant_messages` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.language` | `"en"` | `HERMES_LANGUAGE` **(優先)** |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.memory_notifications` | `"on"` |  |  | [ずっと残る記憶](/hermes/docs/user-guide/features/memory/) |
| `display.persist_prompts` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.persistent_output` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.persistent_output_max_lines` | `200` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.personality` | 空 |  |  | [人格と SOUL.md](/hermes/docs/user-guide/features/personality/) |
| `display.pet.enabled` | `false` |  |  | [ペット（Petdex のマスコット）](/hermes/docs/user-guide/features/pets/) |
| `display.pet.render_mode` | `"auto"` |  |  | [ペット（Petdex のマスコット）](/hermes/docs/user-guide/features/pets/) |
| `display.pet.scale` | `0.33` |  |  | [CLIコマンド一覧](/hermes/docs/reference/cli-commands/) |
| `display.pet.slug` | 空 |  |  | [ペット（Petdex のマスコット）](/hermes/docs/user-guide/features/pets/) |
| `display.pet.unicode_cols` | `0` |  |  | [ペット（Petdex のマスコット）](/hermes/docs/user-guide/features/pets/) |
| `display.platforms.discord.streaming` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.platforms.slack.streaming` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.platforms.telegram.streaming` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.program_resume` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.program_status` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.prompt_suggestions` | `true` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `display.reasoning_full` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.reasoning_style` | `"code"` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `display.resume_display` | `"full"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.resume_exchanges` | `10` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.resume_last_session` | `true` |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `display.resume_max_assistant_chars` | `200` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.resume_max_assistant_lines` | `3` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.resume_max_user_chars` | `300` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.resume_skip_tool_only` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.runtime_footer.enabled` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.runtime_footer.fields` | `["model", "context_pct", "cwd"]` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.show_commentary` | `true` |  |  | [Codex App-Server ランタイム（任意）](/hermes/docs/user-guide/features/codex-app-server-runtime/) |
| `display.show_reasoning` | `true` |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `display.skin` | `"default"` |  |  | [人格と SOUL.md](/hermes/docs/user-guide/features/personality/) |
| `display.spinner_token_flow` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.status_bar.fields` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.status_phrases` | 空 |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `display.streaming` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.suppress_warning_notifications` | `false` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `display.timestamp_format` | `"%H:%M"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.timestamps` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.tool_preview_length` | `0` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `display.tool_progress_command` | `false` |  |  | [Discord](/hermes/docs/user-guide/messaging/discord/) |
| `display.tool_progress_grouping` | `"accumulate"` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `display.tui_agents_nudge` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.tui_auto_resume_recent` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.tui_native` | `false` |  | `--native` | [TUI](/hermes/docs/user-guide/tui/) |
| `display.tui_status_indicator` | `"kaomoji"` |  |  | [TUI](/hermes/docs/user-guide/tui/) |
| `display.turn_completion_explainer` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.turn_summary` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `display.user_message_preview.first_lines` | `2` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.user_message_preview.last_lines` | `2` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `display.vim_mode` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## doctor {#doctor}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `doctor.live_probe_timeout` | `10` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## fallback {#fallback}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `fallback.min_switch_reset_seconds` | `0` |  |  | [フォールバックプロバイダー](/hermes/docs/user-guide/features/fallback-providers/) |
| `fallback.on_usage_window` | `false` |  |  | [フォールバックプロバイダー](/hermes/docs/user-guide/features/fallback-providers/) |

## fallback_providers {#fallback_providers}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `fallback_providers` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## file_read_max_chars {#file_read_max_chars}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `file_read_max_chars` | `100000` |  |  | [ゲートウェイをいくつも同時に動かす](/hermes/docs/user-guide/multi-profile-gateways/) |

## gateway {#gateway}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `gateway.allow_all_users` | `false` |  |  | [セキュリティ](/hermes/docs/user-guide/security/) |
| `gateway.api_port` | `0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `gateway.api_server.history_tool_output_max_chars` | `0` |  |  | [API サーバー](/hermes/docs/user-guide/features/api-server/) |
| `gateway.api_server.max_concurrent_runs` | `10` |  |  | [API サーバー](/hermes/docs/user-guide/features/api-server/) |
| `gateway.auto_multiplex_migration` | `true` |  |  | [ゲートウェイをいくつも同時に動かす](/hermes/docs/user-guide/multi-profile-gateways/) |
| `gateway.bot_loop_guard.bot_replies_expect_reply` | `false` |  |  | [Matrix](/hermes/docs/user-guide/messaging/matrix/) |
| `gateway.bot_loop_guard.cooldown_seconds` | `600` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `gateway.bot_loop_guard.enabled` | `true` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `gateway.bot_loop_guard.max_events` | `20` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `gateway.bot_loop_guard.max_hops` | `4` |  |  | [エージェント](/hermes/docs/user-guide/bot-mode/) |
| `gateway.bot_loop_guard.window_seconds` | `300` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `gateway.delivery_ledger` | `true` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `gateway.loop_watchdog` | `true` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `gateway.loop_watchdog_max_strikes` | `3` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `gateway.loop_watchdog_probe_interval_s` | `30.0` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `gateway.loop_watchdog_probe_timeout_s` | `10.0` |  |  |  |
| `gateway.max_inbound_media_bytes` | `134217728` |  |  | [Mattermost](/hermes/docs/user-guide/messaging/mattermost/) |
| `gateway.media_delivery_allow_dirs` | 空 | `HERMES_MEDIA_ALLOW_DIRS` **(優先。ただし、ゲートウェイも扱うプロファイルを除く)** |  |  |
| `gateway.message_timestamps.enabled` | `false` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `gateway.multiplex_profiles` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `gateway.platform_connect_timeout` | `30` | `HERMES_GATEWAY_PLATFORM_CONNECT_TIMEOUT` **(優先)** |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `gateway.profile_routes` | 空 |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `gateway.respawn_storm.max_starts` | `5` | `HERMES_GATEWAY_MAX_STARTS` **(優先)** |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `gateway.respawn_storm.window_seconds` | `120` | `HERMES_GATEWAY_START_WINDOW_S` **(優先)** |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `gateway.restart_loop_guard.max_gap_seconds` | `300` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `gateway.restart_loop_guard.max_restarts` | `3` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `gateway.restart_loop_guard.window_seconds` | `60` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `gateway.scale_to_zero.idle_timeout_minutes` | `2` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `gateway.service_install_choice` | 未設定 |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `gateway.sessiondb_loop_guard` | `"off"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `gateway.signal_interrupt_grace_timeout` | `1` |  |  |  |
| `gateway.startup_watchdog` | `true` | `HERMES_STARTUP_WATCHDOG` **(優先)** |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `gateway.startup_watchdog_timeout_seconds` | `300` | `HERMES_STARTUP_WATCHDOG_TIMEOUT_S` **(優先)** |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `gateway.strict` | `false` | `HERMES_MEDIA_DELIVERY_STRICT` **(優先。ただし、ゲートウェイも扱うプロファイルを除く)** |  | [ゲートウェイをいくつも同時に動かす](/hermes/docs/user-guide/multi-profile-gateways/) |
| `gateway.trust_env` | `true` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `gateway.trust_recent_files` | `true` | `HERMES_MEDIA_TRUST_RECENT_FILES` **(優先。ただし、ゲートウェイも扱うプロファイルを除く)** |  |  |
| `gateway.trust_recent_files_seconds` | `600` | `HERMES_MEDIA_TRUST_RECENT_SECONDS` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  |  |
| `gateway.unmanaged_idle_exit_seconds` | `600` |  |  |  |
| `gateway.write_sessions_json` | `true` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |

## goals {#goals}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `goals.max_turns` | `250` |  |  | [続く目標（Goal）](/hermes/docs/user-guide/features/goals/) |

## hooks {#hooks}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `hooks` | 空 |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |

## hooks_auto_accept {#hooks_auto_accept}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `hooks_auto_accept` | `false` | `HERMES_ACCEPT_HOOKS` **(有効にすることだけが可能)** | `--accept-hooks` | [イベントフック](/hermes/docs/user-guide/features/hooks/) |

## hosted_rooms {#hosted_rooms}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `hosted_rooms.discussion.max_messages` | `10` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `hosted_rooms.discussion.max_rounds` | `3` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## human_delay {#human_delay}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `human_delay.max_ms` | `2500` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `human_delay.min_ms` | `800` |  |  | [OpenClaw から移ってくる](/hermes/docs/guides/migrate-from-openclaw/) |
| `human_delay.mode` | `"off"` |  |  | [OpenClaw から移ってくる](/hermes/docs/guides/migrate-from-openclaw/) |

## kanban {#kanban}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `kanban.auto_decompose` | `true` |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.auto_decompose_per_tick` | `3` |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.auto_subscribe_on_create` | `true` |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.default_assignee` | 空 |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.dispatch_in_gateway` | `true` |  |  | [Kanban を複数ゲートウェイで運用する](/hermes/docs/user-guide/features/kanban-multi-gateway/) |
| `kanban.dispatch_interval_seconds` | `60` |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.dispatch_profiles` | 未設定 |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.dispatch_stale_timeout_seconds` | `14400` |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.done_sub_retention_days` | `30` |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.failure_limit` | `2` |  |  | [かんばんの手引き](/hermes/docs/user-guide/features/kanban-tutorial/) |
| `kanban.max_in_progress` | 未設定 |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.max_in_progress_per_profile` | 未設定 |  |  | [カンバンの作業レーン](/hermes/docs/user-guide/features/kanban-worker-lanes/) |
| `kanban.notify_in_gateway` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `kanban.orchestrator_profile` | 空 |  |  | [かんばんの手引き](/hermes/docs/user-guide/features/kanban-tutorial/) |
| `kanban.reconcile_orphans` | `true` |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `kanban.review_dispatch` | `true` |  |  | [カンバンの作業レーン](/hermes/docs/user-guide/features/kanban-worker-lanes/) |
| `kanban.worker_log_backup_count` | `1` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `kanban.worker_log_rotate_bytes` | `2097152` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## local_runtime {#local_runtime}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `local_runtime.backend` | `"auto"` |  |  | [ローカルモデル](/hermes/docs/user-guide/local-models/) |
| `local_runtime.detect_ports` | 空 |  |  | [ローカルモデル](/hermes/docs/user-guide/local-models/) |
| `local_runtime.enabled` | `false` |  |  | [Hermes の管理画面](/hermes/docs/user-guide/features/web-dashboard/) |
| `local_runtime.models_max` | `4` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `local_runtime.port` | `0` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## logging {#logging}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `logging.backup_count` | `3` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `logging.level` | `"INFO"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `logging.max_size_mb` | `5` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## loops {#loops}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `loops.max_ticks` | `100` |  |  | [繰り返しのループ](/hermes/docs/user-guide/features/loops/) |
| `loops.min_interval_seconds` | `30` |  |  | [繰り返しのループ](/hermes/docs/user-guide/features/loops/) |
| `loops.self_paced_ceiling_seconds` | `900` |  |  | [繰り返しのループ](/hermes/docs/user-guide/features/loops/) |
| `loops.self_paced_floor_seconds` | `60` |  |  | [繰り返しのループ](/hermes/docs/user-guide/features/loops/) |

## lsp {#lsp}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `lsp.broken_retry_seconds` | `0.0` |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.enabled` | `false` |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.exclude_roots` | 空 |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.idle_timeout` | `600.0` |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.install_strategy` | `"manual"` |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.package_manager` | `"npm"` |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.servers` | 空 |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.trusted_workspaces` | 空 |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.wait_mode` | `"document"` |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.wait_timeout` | `5.0` |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |
| `lsp.warmup_timeout` | `0.0` |  |  | [LSP — 意味を読み取る診断](/hermes/docs/user-guide/features/lsp/) |

## matrix {#matrix}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `matrix.allowed_rooms` | 空 |  |  | [Matrix](/hermes/docs/user-guide/messaging/matrix/) |
| `matrix.free_response_rooms` | 空 |  |  | [Matrix](/hermes/docs/user-guide/messaging/matrix/) |
| `matrix.require_mention` | `true` |  |  | [Matrix](/hermes/docs/user-guide/messaging/matrix/) |

## mattermost {#mattermost}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `mattermost.allowed_channels` | 空 |  |  | [Mattermost](/hermes/docs/user-guide/messaging/mattermost/) |
| `mattermost.channel_prompts` | 空 |  |  | [Mattermost](/hermes/docs/user-guide/messaging/mattermost/) |
| `mattermost.free_response_channels` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `mattermost.require_mention` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## max_concurrent_sessions {#max_concurrent_sessions}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `max_concurrent_sessions` | 未設定 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## max_live_sessions {#max_live_sessions}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `max_live_sessions` | `16` |  |  | [CLIコマンド一覧](/hermes/docs/reference/cli-commands/) |

## mcp {#mcp}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `mcp.auto_reload_on_config_change` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `mcp.discovery_concurrency` | `4` |  |  | [ゲートウェイをいくつも同時に動かす](/hermes/docs/user-guide/multi-profile-gateways/) |

## mcp_discovery_timeout {#mcp_discovery_timeout}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `mcp_discovery_timeout` | `1.5` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## mcp_single_query_discovery_timeout {#mcp_single_query_discovery_timeout}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `mcp_single_query_discovery_timeout` | `15.0` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## memory {#memory}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `memory.memory_char_limit` | `2200` |  |  | [やさしいメモリの説明](/hermes/docs/getting-started/memory-explained/) |
| `memory.memory_enabled` | `true` |  |  | [ずっと残る記憶](/hermes/docs/user-guide/features/memory/) |
| `memory.nudge_interval` | `10` |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |
| `memory.prefetch_spill_enabled` | `false` |  |  | [ずっと残る記憶](/hermes/docs/user-guide/features/memory/) |
| `memory.provider` | 空 |  |  | [Honcho メモリー](/hermes/docs/user-guide/features/honcho/) |
| `memory.user_char_limit` | `1375` |  |  | [やさしいメモリの説明](/hermes/docs/getting-started/memory-explained/) |
| `memory.user_profile_enabled` | `true` |  |  | [Webhook](/hermes/docs/user-guide/messaging/webhooks/) |
| `memory.write_approval` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## moa {#moa}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `moa.active_preset` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `moa.default_preset` | `"default"` |  |  | [Mixture of Agents](/hermes/docs/user-guide/features/mixture-of-agents/) |
| `moa.presets.default.aggregator.model` | `"anthropic/claude-opus-4.8"` |  |  | [Mixture of Agents](/hermes/docs/user-guide/features/mixture-of-agents/) |
| `moa.presets.default.aggregator.provider` | `"openrouter"` |  |  | [Mixture of Agents](/hermes/docs/user-guide/features/mixture-of-agents/) |
| `moa.presets.default.enabled` | `true` |  |  | [Mixture of Agents](/hermes/docs/user-guide/features/mixture-of-agents/) |
| `moa.presets.default.reference_models` | `[{"provider": "openai-codex", "model": "gpt-6.1-sol"}, {"provider": "openrouter", "model": "deepseek/deepseek-v4-pro"}]` |  |  | [Mixture of Agents](/hermes/docs/user-guide/features/mixture-of-agents/) |
| `moa.privacy_filter` | 空 |  |  | [Mixture of Agents](/hermes/docs/user-guide/features/mixture-of-agents/) |
| `moa.save_traces` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `moa.trace_dir` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## model {#model}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `model` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## model_catalog {#model_catalog}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `model_catalog.enabled` | `true` |  |  | [モデルカタログ](/hermes/docs/reference/model-catalog/) |
| `model_catalog.providers` | 空 |  |  | [モデルカタログ](/hermes/docs/reference/model-catalog/) |
| `model_catalog.ttl_minutes` | `20` |  |  | [モデルカタログ](/hermes/docs/reference/model-catalog/) |
| `model_catalog.url` | `"https://hermes-assets.nousresearch.com/api/model-catalog.json"` |  |  | [モデルカタログ](/hermes/docs/reference/model-catalog/) |

## model_overrides {#model_overrides}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `model_overrides` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## models_dev {#models_dev}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `models_dev.url` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## monitoring {#monitoring}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `monitoring.export.otlp.enabled` | `false` |  |  | [ゲートウェイの監視](/hermes/docs/developer-guide/gateway-monitoring/) |
| `monitoring.export.otlp.endpoint` | 空 |  |  | [ゲートウェイの監視](/hermes/docs/developer-guide/gateway-monitoring/) |
| `monitoring.export.otlp.headers_env` | 空 |  |  | [ゲートウェイの監視](/hermes/docs/developer-guide/gateway-monitoring/) |
| `monitoring.gateway_health_export.diagnostic_events_enabled` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `monitoring.gateway_health_export.enabled` | `false` |  |  | [ゲートウェイの監視](/hermes/docs/developer-guide/gateway-monitoring/) |
| `monitoring.gateway_health_export.export_interval_seconds` | `60` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `monitoring.gateway_health_export.logs_export_interval_seconds` | `5` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `monitoring.gateway_health_export.metrics_enabled` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `monitoring.gateway_health_export.resource_attributes.deployment\.environment\.name` | `"production"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `monitoring.gateway_health_export.resource_attributes.service\.name` | `"hermes-gateway"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `monitoring.gateway_health_export.warning_error_events_enabled` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `monitoring.install_id` | 空 |  |  | [Relay 共有メトリクス](/hermes/docs/developer-guide/relay-shared-metrics/) |

## network {#network}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `network.force_ipv4` | `false` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |

## nous {#nous}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `nous.anthropic_wire` | `"chat"` |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `nous.guest` | `true` |  |  | [ツール検索](/hermes/docs/user-guide/features/tool-search/) |
| `nous.keepalive_interval_seconds` | `900` |  |  | [Nous Portal](/hermes/docs/integrations/nous-portal/) |

## onboarding {#onboarding}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `onboarding.profile_build` | `"ask"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `onboarding.run` | 未設定 |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `onboarding.seen` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `onboarding.step` | 未設定 |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |

## openrouter {#openrouter}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `openrouter.min_coding_score` | `0.65` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `openrouter.response_cache` | `true` | `HERMES_OPENROUTER_CACHE` **(優先)** |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `openrouter.response_cache_ttl` | `300` | `HERMES_OPENROUTER_CACHE_TTL` **(優先)** |  | [環境変数](/hermes/docs/reference/environment-variables/) |

## paste_collapse_char_threshold {#paste_collapse_char_threshold}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `paste_collapse_char_threshold` | `10000` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |

## paste_collapse_threshold {#paste_collapse_threshold}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `paste_collapse_threshold` | `50` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |

## paste_collapse_threshold_fallback {#paste_collapse_threshold_fallback}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `paste_collapse_threshold_fallback` | `50` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## personalities {#personalities}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `personalities` | 空 |  |  | [人格と SOUL.md](/hermes/docs/user-guide/features/personality/) |

## platform_hints {#platform_hints}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `platform_hints` | 空 |  |  | [プロンプトの組み立て](/hermes/docs/developer-guide/prompt-assembly/) |

## plugins {#plugins}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `plugins.auto_apply` | `true` |  |  | [プラグイン](/hermes/docs/user-guide/features/plugins/) |
| `plugins.auto_update_check_hours` | `24` |  |  | [プラグイン](/hermes/docs/user-guide/features/plugins/) |
| `plugins.clone_timeout_seconds` | `300` |  |  | [プラグイン](/hermes/docs/user-guide/features/plugins/) |
| `plugins.hook_callback_timeout` | `30` |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |
| `plugins.host.launcher` | 空 |  |  | [パスワードとログイン](/hermes/docs/user-guide/features/credential-vault/) |
| `plugins.isolation` | `"in_process"` |  |  | [パスワードとログイン](/hermes/docs/user-guide/features/credential-vault/) |
| `plugins.load_timeout_seconds` | `10` |  |  | [プラグイン](/hermes/docs/user-guide/features/plugins/) |
| `plugins.mcp_tools` | 空 |  |  | [MCP（Model Context Protocol）](/hermes/docs/user-guide/features/mcp/) |
| `plugins.system_prompt_sections_max_chars` | `0` |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |

## prefill_messages_file {#prefill_messages_file}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `prefill_messages_file` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## privacy {#privacy}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `privacy.private_account_usage` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `privacy.redact_pii` | `false` |  |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |

## prompt_caching {#prompt_caching}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `prompt_caching.cache_ttl` | `"auto"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `prompt_caching.route_ttl_ceilings` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## providers {#providers}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `providers` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## proxy {#proxy}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `proxy.allow_env_fallback` | `false` |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |
| `proxy.auto_install` | `true` |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |
| `proxy.credential_source` | `"env"` |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |
| `proxy.enabled` | `false` |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |
| `proxy.enforce_on_docker` | `true` |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |
| `proxy.extra_allowed_hosts` | 空 |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |
| `proxy.tunnel_port` | `9090` |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |
| `proxy.upstream_deny_cidrs` | 未設定 |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |

## quick_commands {#quick_commands}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `quick_commands` | 空 |  |  | [Hermes プラグインを作る](/hermes/docs/developer-guide/plugins/) |

## runtime {#runtime}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `runtime.disk_reserve_mb` | `16` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `runtime.malloc_arena_max` | `4` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `runtime.nofile_soft_limit` | `4096` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## secrets {#secrets}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `secrets.bitwarden.access_token_env` | `"BWS_ACCESS_TOKEN"` |  |  | [Bitwarden Secrets Manager](/hermes/docs/user-guide/secrets/bitwarden/) |
| `secrets.bitwarden.auto_install` | `true` |  |  | [Bitwarden Secrets Manager](/hermes/docs/user-guide/secrets/bitwarden/) |
| `secrets.bitwarden.cache_ttl_seconds` | `300` |  |  | [Bitwarden Secrets Manager](/hermes/docs/user-guide/secrets/bitwarden/) |
| `secrets.bitwarden.enabled` | `false` |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |
| `secrets.bitwarden.encrypted_cache.enabled` | `false` |  |  | [Bitwarden Secrets Manager](/hermes/docs/user-guide/secrets/bitwarden/) |
| `secrets.bitwarden.encrypted_cache.max_stale_seconds` | `0` |  |  | [Bitwarden Secrets Manager](/hermes/docs/user-guide/secrets/bitwarden/) |
| `secrets.bitwarden.override_existing` | `true` |  |  | [Bitwarden Secrets Manager](/hermes/docs/user-guide/secrets/bitwarden/) |
| `secrets.bitwarden.project_id` | 空 |  |  | [外向き通信に資格情報を差し込むプロキシ（iron-proxy）](/hermes/docs/user-guide/egress/iron-proxy/) |
| `secrets.bitwarden.server_url` | 空 |  |  | [Bitwarden Secrets Manager](/hermes/docs/user-guide/secrets/bitwarden/) |
| `secrets.onepassword.account` | 空 |  |  | [1Password](/hermes/docs/user-guide/secrets/onepassword/) |
| `secrets.onepassword.binary_path` | 空 |  |  | [1Password](/hermes/docs/user-guide/secrets/onepassword/) |
| `secrets.onepassword.cache_ttl_seconds` | `300` |  |  | [1Password](/hermes/docs/user-guide/secrets/onepassword/) |
| `secrets.onepassword.enabled` | `false` |  |  | [1Password](/hermes/docs/user-guide/secrets/onepassword/) |
| `secrets.onepassword.env` | 空 |  |  | [1Password](/hermes/docs/user-guide/secrets/onepassword/) |
| `secrets.onepassword.override_existing` | `true` |  |  | [1Password](/hermes/docs/user-guide/secrets/onepassword/) |
| `secrets.onepassword.service_account_token_env` | `"OP_SERVICE_ACCOUNT_TOKEN"` |  |  | [1Password](/hermes/docs/user-guide/secrets/onepassword/) |

## security {#security}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `security.acked_advisories` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `security.allow_data_training_tiers_noninteractive` | `false` |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `security.allow_lazy_installs` | `true` |  |  | [Hermes の Docker 設定](/hermes/docs/user-guide/docker/) |
| `security.allow_private_urls` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `security.approval.transport` | `"builtin"` |  |  | [プラグイン](/hermes/docs/user-guide/features/plugins/) |
| `security.approval.transport_fallback` | `"deny"` |  |  | [プラグイン](/hermes/docs/user-guide/features/plugins/) |
| `security.fake_ip_ranges` | 空 |  |  | [セキュリティ](/hermes/docs/user-guide/security/) |
| `security.protected_instruction_extra_patterns` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `security.protected_instruction_files` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `security.redact_phone_numbers` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `security.redact_secrets` | `true` | `HERMES_REDACT_SECRETS` **(ターミナルのコマンドでは優先)** |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `security.require_https_downloads` | `false` |  |  | [パッケージ管理](/hermes/docs/reference/package-management/) |
| `security.website_blocklist.domains` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `security.website_blocklist.enabled` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `security.website_blocklist.shared_files` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## session {#session}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `session.terminal_continue` | `true` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |

## session_search {#session_search}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `session_search.allow_cross_profile` | `true` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |

## sessions {#sessions}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `sessions.auto_archive` | `false` |  |  | [エージェント](/hermes/docs/user-guide/bot-mode/) |
| `sessions.auto_archive_days` | `3` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `sessions.auto_prune` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `sessions.fts_optimize_notice` | `"advise"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `sessions.max_export_messages` | `20000` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `sessions.max_resume_messages` | `20000` |  |  | [gateway のローカルセッション](/hermes/docs/developer-guide/gateway-local-sessions/) |
| `sessions.min_interval_hours` | `24` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `sessions.min_vacuum_interval_days` | `30` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `sessions.orphan_end_grace_s` | `300.0` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `sessions.retention_days` | `90` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `sessions.search_slow_ms` | `1000` | `HERMES_SEARCH_SLOW_MS` |  | [ゲートウェイをいくつも同時に動かす](/hermes/docs/user-guide/multi-profile-gateways/) |
| `sessions.show_subagents` | `false` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `sessions.vacuum_after_prune` | `true` |  |  | [セッション](/hermes/docs/user-guide/sessions/) |

## skills {#skills}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `skills.auto_load` | 空 |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `skills.create_dir` | 空 |  |  | [スキルの仕組み](/hermes/docs/user-guide/features/skills/) |
| `skills.external_dirs` | 空 |  |  | [スキルを作る](/hermes/docs/developer-guide/creating-skills/) |
| `skills.guard_agent_created` | `false` |  |  | [スキルの仕組み](/hermes/docs/user-guide/features/skills/) |
| `skills.index_desc_limit` | `60` |  |  | [スキルの仕組み](/hermes/docs/user-guide/features/skills/) |
| `skills.inline_shell` | `false` |  |  | [スキルを作る](/hermes/docs/developer-guide/creating-skills/) |
| `skills.inline_shell_timeout` | `10` |  |  | [スキルを作る](/hermes/docs/developer-guide/creating-skills/) |
| `skills.ledger` | `true` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `skills.ledger_max_bytes` | `5242880` |  |  | [キュレーター](/hermes/docs/user-guide/features/curator/) |
| `skills.project_discovery` | `true` |  |  | [スキルの仕組み](/hermes/docs/user-guide/features/skills/) |
| `skills.template_vars` | `true` |  |  | [スキルを作る](/hermes/docs/developer-guide/creating-skills/) |
| `skills.tier1_advisory` | `true` |  |  | [スキルの仕組み](/hermes/docs/user-guide/features/skills/) |
| `skills.trusted_project_dirs` | 空 |  |  | [スキルの仕組み](/hermes/docs/user-guide/features/skills/) |
| `skills.write_approval` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## slack {#slack}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `slack.allowed_channels` | 空 |  |  | [Slack](/hermes/docs/user-guide/messaging/slack/) |
| `slack.channel_prompts` | 空 |  |  | [Slack](/hermes/docs/user-guide/messaging/slack/) |
| `slack.free_response_channels` | 空 |  |  | [Slack](/hermes/docs/user-guide/messaging/slack/) |
| `slack.ignore_other_user_mentions` | `false` |  |  | [Slack](/hermes/docs/user-guide/messaging/slack/) |
| `slack.require_mention` | `true` |  |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |
| `slack.require_mention_channels` | 空 |  |  | [Slack](/hermes/docs/user-guide/messaging/slack/) |
| `slack.thread_require_mention` | `false` |  |  | [Slack](/hermes/docs/user-guide/messaging/slack/) |

## streaming {#streaming}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `streaming.buffer_threshold` | `24` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `streaming.cursor` | `" ▉"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `streaming.edit_interval` | `0.8` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `streaming.enabled` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `streaming.fresh_final_after_seconds` | `0.0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `streaming.transport` | `"auto"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## stt {#stt}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `stt.cloud_trim_keep_ms` | `300` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.cloud_trim_silence` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.cloud_trim_threshold_db` | `-40` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.deepinfra.model` | 空 |  |  |  |
| `stt.echo_transcripts` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.elevenlabs.diarize` | `false` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `stt.elevenlabs.language_code` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.elevenlabs.model_id` | `"scribe_v2"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `stt.elevenlabs.tag_audio_events` | `false` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `stt.enabled` | `true` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `stt.gemini.language` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.gemini.mode` | `"verbatim"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.gemini.model` | `"gemini-transcribe-1"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.groq.language` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.groq.model` | `"whisper-large-v3-turbo"` |  |  |  |
| `stt.language` | `"en"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.local.initial_prompt` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.local.language` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.local.logprob_threshold` | `-1.0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.local.model` | `"base"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.local.no_speech_prob_threshold` | `0.6` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.local.unload_after_idle_seconds` | `0` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.local.vad` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.local.vad_min_silence_ms` | `500` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.mistral.language` | 空 |  |  |  |
| `stt.mistral.model` | `"voxtral-mini-latest"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `stt.openai.language` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.openai.max_retries` | `1` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.openai.model` | `"whisper-1"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `stt.openai.streaming_model` | `"gpt-live-transcribe"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `stt.openai.timeout` | `60` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.streaming` | `false` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `stt.xai.language` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.xai.model` | 空 |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |

## telegram {#telegram}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `telegram.allowed_chats` | 空 |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `telegram.channel_prompts` | 空 |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `telegram.extra.allow_cjk_rich_messages` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `telegram.extra.dm_topic_auto_transfer` | `false` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `telegram.extra.plain_drafts` | `false` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |
| `telegram.extra.rich_drafts` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `telegram.extra.rich_messages` | `false` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `telegram.reactions` | `false` |  |  | [Telegram](/hermes/docs/user-guide/messaging/telegram/) |

## telemetry {#telemetry}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `telemetry.shared_metrics.enabled` | `false` |  |  | [Relay 共有メトリクス](/hermes/docs/developer-guide/relay-shared-metrics/) |
| `telemetry.shared_metrics.endpoint` | `"https://telemetry.nousresearch.com/v1/telemetry"` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `telemetry.shared_metrics.send` | `false` |  |  | [Relay 共有メトリクス](/hermes/docs/developer-guide/relay-shared-metrics/) |

## terminal {#terminal}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `terminal.auto_source_bashrc` | `true` |  |  | [よくある質問とトラブル対処](/hermes/docs/reference/faq/) |
| `terminal.backend` | `"local"` | `TERMINAL_ENV` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.client_env_passthrough` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.container_cpu` | `1` | `TERMINAL_CONTAINER_CPU` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.container_disk` | `51200` | `TERMINAL_CONTAINER_DISK` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.container_memory` | `5120` | `TERMINAL_CONTAINER_MEMORY` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.container_persistent` | `true` | `TERMINAL_CONTAINER_PERSISTENT` |  | [ターミナル環境プロバイダプラグイン](/hermes/docs/developer-guide/terminal-environment-plugin/) |
| `terminal.cwd` | `"."` | `TERMINAL_CWD` **(`config.yaml` で実在するフォルダーが指定されていない場合に使用)** |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.daemon_term_grace_seconds` | `2.0` |  |  |  |
| `terminal.daytona_image` | `"nousresearch/hermes-sandbox:desktop"` | `TERMINAL_DAYTONA_IMAGE` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.degraded_mode` | `"warn"` | `TERMINAL_DEGRADED_MODE` |  |  |
| `terminal.docker_env` | 空 | `TERMINAL_DOCKER_ENV` |  | [Hermes の Docker 設定](/hermes/docs/user-guide/docker/) |
| `terminal.docker_extra_args` | 空 | `TERMINAL_DOCKER_EXTRA_ARGS` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.docker_forward_env` | 空 | `TERMINAL_DOCKER_FORWARD_ENV` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.docker_image` | `"nousresearch/hermes-sandbox:desktop"` | `TERMINAL_DOCKER_IMAGE` |  | [Hermes の Docker 設定](/hermes/docs/user-guide/docker/) |
| `terminal.docker_mount_cwd_to_workspace` | `false` | `TERMINAL_DOCKER_MOUNT_CWD_TO_WORKSPACE` |  | [チェックポイントと /rollback](/hermes/docs/user-guide/checkpoints-and-rollback/) |
| `terminal.docker_network` | `true` | `TERMINAL_DOCKER_NETWORK` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.docker_run_as_host_user` | `false` | `TERMINAL_DOCKER_RUN_AS_HOST_USER` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.docker_shared_container_key` | 空 | `TERMINAL_DOCKER_SHARED_CONTAINER_KEY` |  | [ゲートウェイをいくつも同時に動かす](/hermes/docs/user-guide/multi-profile-gateways/) |
| `terminal.docker_shm_size` | `"1g"` | `TERMINAL_DOCKER_SHM_SIZE` |  |  |
| `terminal.docker_snap_compat` | `false` | `TERMINAL_DOCKER_SNAP_COMPAT` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.docker_volumes` | 空 | `TERMINAL_DOCKER_VOLUMES` |  | [Hermes の Docker 設定](/hermes/docs/user-guide/docker/) |
| `terminal.env_passthrough` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.font_family` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.home_mode` | `"auto"` | `TERMINAL_HOME_MODE` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.modal_image` | `"nousresearch/hermes-sandbox:desktop"` | `TERMINAL_MODAL_IMAGE` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.modal_mode` | `"auto"` | `TERMINAL_MODAL_MODE` |  |  |
| `terminal.oneshot_completion_wait_seconds` | `600.0` |  |  | [エージェント](/hermes/docs/user-guide/bot-mode/) |
| `terminal.persistent_shell` | `true` | `TERMINAL_PERSISTENT_SHELL` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.process_wait_auto_notify` | `true` |  |  | [ツールとツールセット](/hermes/docs/user-guide/features/tools/) |
| `terminal.shell_init_files` | 空 |  |  | [よくある質問とトラブル対処](/hermes/docs/reference/faq/) |
| `terminal.ssh_passthrough_env` | `true` | `TERMINAL_SSH_PASSTHROUGH_ENV` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.ssh_sync_files` | `true` | `TERMINAL_SSH_SYNC_FILES` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.sync_back_max_bytes` | `2147483648` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.temp_dir` | 空 | `TERMINAL_TEMP_DIR` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.timeout` | `180` | `TERMINAL_TIMEOUT` |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `terminal.vercel_image` | `"vercel/sandbox/universal:latest"` | `TERMINAL_VERCEL_IMAGE` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.vercel_runtime` | 空 | `TERMINAL_VERCEL_RUNTIME` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## timezone {#timezone}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `timezone` | 空 | `HERMES_TIMEZONE` **(ゲートウェイ以外では優先)** |  | [定期実行タスク（cron）](/hermes/docs/user-guide/features/cron/) |

## tool_loop_guardrails {#tool_loop_guardrails}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `tool_loop_guardrails.hard_stop_after.exact_failure` | `5` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.hard_stop_after.idempotent_no_progress` | `5` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.hard_stop_after.same_tool_failure` | `8` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.hard_stop_enabled` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.loop_caps.max_subagents` | `50` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.loop_caps.max_web_searches` | `50` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.non_interactive_hard_stop_enabled` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.warn_after.exact_failure` | `2` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.warn_after.idempotent_no_progress` | `2` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.warn_after.same_tool_failure` | `3` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_loop_guardrails.warnings_enabled` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## tool_output {#tool_output}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `tool_output.max_bytes` | `50000` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_output.max_line_length` | `2000` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tool_output.max_lines` | `2000` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## tools {#tools}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `tools.connectors.enabled` | `true` |  |  | [ツール検索](/hermes/docs/user-guide/features/tool-search/) |
| `tools.tool_search.defer` | `["computer_use", "session_search", "image_generate", "todo_list", "process_manage", "cronjob_manage", "browser_vault", "text_to_speech", "drive_preview", "gui_tour", "desktop_preview", "annotate_preview", "manage_catalog", "show_tip", "desktop_project", "close_terminal", "set_theme", "read_terminal", "read_window_below", "focus_pane"]` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |
| `tools.tool_search.enabled` | `"auto"` |  |  | [ツール検索](/hermes/docs/user-guide/features/tool-search/) |
| `tools.tool_search.listing` | `"auto"` |  |  | [ツール検索](/hermes/docs/user-guide/features/tool-search/) |
| `tools.tool_search.listing_max_tokens` | `4000` |  |  | [ツール検索](/hermes/docs/user-guide/features/tool-search/) |
| `tools.tool_search.max_search_limit` | `25` |  |  | [ツール検索](/hermes/docs/user-guide/features/tool-search/) |
| `tools.tool_search.search_default_limit` | `5` |  |  | [ツール検索](/hermes/docs/user-guide/features/tool-search/) |
| `tools.tool_search.threshold_pct` | `5` |  |  | [ツール検索](/hermes/docs/user-guide/features/tool-search/) |

## toolsets {#toolsets}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `toolsets` | `["hermes-cli"]` |  |  | [サブエージェントへの委任](/hermes/docs/user-guide/features/delegation/) |

## tts {#tts}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `tts.deepinfra.model` | 空 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `tts.deepinfra.voice` | `"default"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `tts.edge.voice` | `"en-US-AriaNeural"` |  |  | [OpenClaw から移ってくる](/hermes/docs/guides/migrate-from-openclaw/) |
| `tts.elevenlabs.model_id` | `"eleven_multilingual_v2"` |  |  | [OpenClaw から移ってくる](/hermes/docs/guides/migrate-from-openclaw/) |
| `tts.elevenlabs.voice_id` | `"pNInz6obpgDQGcFmaJgB"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.gemini.audio_tags` | `false` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.gemini.model` | `"gemini-3.8-flash-tts"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.gemini.persona_prompt_file` | 空 |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.gemini.style` | 空 |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.gemini.voice` | `"Kore"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.keep_warm_seconds` | `60` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.kittentts.model` | `"KittenML/kitten-tts-nano-0.8-int8"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.kittentts.voice` | `"Jasper"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.minimax.model` | `"speech-02-hd"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.minimax.voice_id` | `"English_expressive_narrator"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.mistral.model` | `"voxtral-mini-tts-2603"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.mistral.voice_id` | `"c69964a6-ab8b-4f8a-9465-ec0925096ec8"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.neutts.device` | `"cpu"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.neutts.model` | `"neuphonic/neutts-air-q4-gguf"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.neutts.ref_audio` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.neutts.ref_text` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.openai.consent_attestation` | 空 |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.openai.instructions` | `"Speak warmly and conversationally, at a natural, relaxed pace."` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.openai.model` | `"gpt-4o-mini-tts"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.openai.pcm_sample_rate` | `24000` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.openai.voice` | 空 |  |  | [OpenClaw から移ってくる](/hermes/docs/guides/migrate-from-openclaw/) |
| `tts.piper.voice` | `"en_US-lessac-medium"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.provider` | `"edge"` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.streaming.min_len` | `20` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.xai.auto_speech_tags` | `false` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.xai.bit_rate` | `128000` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.xai.language` | `"en"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.xai.optimize_streaming_latency` | `0` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.xai.sample_rate` | `24000` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `tts.xai.speed` | `1.0` |  |  | [音声と読み上げ](/hermes/docs/user-guide/features/tts/) |
| `tts.xai.voice_id` | `"eve"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## updates {#updates}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `updates.auto_switch_parked_branch` | `true` |  |  | [更新とアンインストール](/hermes/docs/getting-started/updating/) |
| `updates.backup_keep` | `5` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `updates.check` | `true` |  |  | [更新とアンインストール](/hermes/docs/getting-started/updating/) |
| `updates.non_interactive_local_changes` | `"stash"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `updates.parked_branch_strategy` | `"switch"` |  |  | [更新とアンインストール](/hermes/docs/getting-started/updating/) |
| `updates.pre_update_backup` | `"quick"` |  |  | [CLIコマンド一覧](/hermes/docs/reference/cli-commands/) |
| `updates.refresh_cua_driver` | `true` |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |

## vault {#vault}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `vault.bitwarden.binary_path` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `vault.bitwarden.enabled` | `true` |  |  | [パスワードとログイン](/hermes/docs/user-guide/features/credential-vault/) |
| `vault.key_storage` | `"file"` |  |  | [パスワードとログイン](/hermes/docs/user-guide/features/credential-vault/) |
| `vault.onepassword.account` | 空 |  |  | [パスワードとログイン](/hermes/docs/user-guide/features/credential-vault/) |
| `vault.onepassword.binary_path` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `vault.onepassword.enabled` | `true` |  |  | [パスワードとログイン](/hermes/docs/user-guide/features/credential-vault/) |
| `vault.onepassword.service_account_token_env` | `"OP_SERVICE_ACCOUNT_TOKEN"` |  |  | [パスワードとログイン](/hermes/docs/user-guide/features/credential-vault/) |

## vertex {#vertex}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `vertex.project_id` | 空 | `VERTEX_PROJECT_ID` **(優先)** |  | [Google Vertex AI](/hermes/docs/guides/google-vertex/) |
| `vertex.region` | `"global"` | `VERTEX_REGION` **(優先)** |  | [Google Vertex AI](/hermes/docs/guides/google-vertex/) |

## vision {#vision}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `vision.embed_target_bytes` | `262144` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `vision.max_calls_per_image` | 未設定 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `vision.replay_recent_images` | `3` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## voice {#voice}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `voice.auto_tts` | `false` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `voice.auto_tts_mode` | `"all"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `voice.barge_in` | `true` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.barge_in_grace_seconds` | `0.5` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.barge_in_threshold_multiplier` | `3.0` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.beep_enabled` | `true` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.beep_volume` | `0.3` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `voice.client_direct` | `true` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.concise_responses` | `true` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `voice.elevenlabs_live.instructions` | 空 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.elevenlabs_live.model` | `"eleven_realtime_v1_mini"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.elevenlabs_live.voice` | `"brian"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.endpoint_max_ms` | `1400` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.endpoint_ms` | `600` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.gemini_live.google_search` | `false` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.gemini_live.instructions` | 空 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.gemini_live.model` | `"gemini-3.8-live"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.gemini_live.turn_detection` | `"balanced"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.gemini_live.voice` | `"Kore"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.gpt_live.auth` | `"auto"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.gpt_live.instructions` | 空 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.gpt_live.model` | 空 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.gpt_live.voice` | `"cedar"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.greeting` | `true` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.auth` | `"auto"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.discord` | `false` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.discord_text_mirror` | `false` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.full_duplex` | `false` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.idle_pause_seconds` | `120` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.instructions` | 空 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.model` | `"grok-voice-latest"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.require_wake_name` | `"auto"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.voice` | `"ara"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.grok_live.wake_names` | 空 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.input_device` | 未設定 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.instructions` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `voice.max_recording_seconds` | `120` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `voice.output_device` | 未設定 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.record_key` | `"ctrl+b"` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `voice.silence_duration` | `3.0` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.silence_threshold` | `200` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `voice.stop_phrases` | `["stop"]` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.streaming_stt` | `"auto"` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.submit_mode` | `"direct"` |  |  | [Hermes で音声モードを使う](/hermes/docs/guides/use-voice-mode-with-hermes/) |
| `voice.thinking_sound` | `true` |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `voice.voice_chat_mode` | `"auto"` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## wake_word {#wake_word}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `wake_word.capture` | `"auto"` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.confirmation_frames` | `3` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.enabled` | `false` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.input_device` | 未設定 |  |  | [音声モード](/hermes/docs/user-guide/features/voice-mode/) |
| `wake_word.openwakeword.model` | `"hey_hermes"` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.phrase` | `"hey hermes"` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.porcupine.keyword` | `"jarvis"` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.profile_routing` | `true` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.provider` | `"auto"` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.sensitivity` | `0.6` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.sherpa.model_dir` | 空 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `wake_word.start_new_session` | `true` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |
| `wake_word.surface` | `"auto"` |  |  | [ウェイクワード](/hermes/docs/user-guide/features/wake-word/) |

## web {#web}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `web.backend` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `web.cache_enabled` | `true` |  |  | [Web 検索と本文抽出](/hermes/docs/user-guide/features/web-search/) |
| `web.cache_exempt_hosts` | 空 |  |  | [Web 検索と本文抽出](/hermes/docs/user-guide/features/web-search/) |
| `web.cache_ttl_minutes` | `20` |  |  | [Web 検索と本文抽出](/hermes/docs/user-guide/features/web-search/) |
| `web.extract_backend` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `web.extract_char_limit` | `15000` |  |  | [Web 検索と本文抽出](/hermes/docs/user-guide/features/web-search/) |
| `web.keyless_fallback` | `true` |  |  | [Web 検索と本文抽出](/hermes/docs/user-guide/features/web-search/) |
| `web.keyless_rescue` | `true` |  |  | [Web 検索と本文抽出](/hermes/docs/user-guide/features/web-search/) |
| `web.provider_tier` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `web.search_backend` | 空 |  |  | [Web 検索と本文抽出](/hermes/docs/user-guide/features/web-search/) |

## webapp {#webapp}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `webapp.enabled` | `false` |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `webapp.host` | `"127.0.0.1"` |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `webapp.isolate_listener` | `false` |  |  | [CLIコマンド一覧](/hermes/docs/reference/cli-commands/) |
| `webapp.port` | `9120` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `webapp.public_url` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## whatsapp {#whatsapp}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `whatsapp` | 空 |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## worktree_min_free_gb {#worktree_min_free_gb}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `worktree_min_free_gb` | `2` |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |

## worktrees {#worktrees}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `worktrees.archive_dirty` | `true` |  |  | [CLI 画面](/hermes/docs/user-guide/cli/) |
| `worktrees.archive_max_file_mb` | `50` |  |  | [Git ワークツリー](/hermes/docs/user-guide/git-worktrees/) |
| `worktrees.archive_retention_days` | `30` |  |  | [Git ワークツリー](/hermes/docs/user-guide/git-worktrees/) |
| `worktrees.install_state_retention_days` | `14` |  |  | [パッケージ管理](/hermes/docs/reference/package-management/) |
| `worktrees.max_total_gb` | `0` |  |  | [Git ワークツリー](/hermes/docs/user-guide/git-worktrees/) |

## x_search {#x_search}

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `x_search.model` | `"grok-4.5"` |  |  | [X（Twitter）の検索](/hermes/docs/user-guide/features/x-search/) |
| `x_search.provider` | 未設定 |  |  | [X（Twitter）の検索](/hermes/docs/user-guide/features/x-search/) |
| `x_search.reasoning_effort` | 未設定 |  |  | [詳細設定](/hermes/docs/reference/advanced-settings/) |
| `x_search.retries` | `2` |  |  | [X（Twitter）の検索](/hermes/docs/user-guide/features/x-search/) |
| `x_search.timeout_seconds` | `180` |  |  | [X（Twitter）の検索](/hermes/docs/user-guide/features/x-search/) |

## 既定値のない設定 {#settings-without-a-default}

Hermes は次の設定も読み込みます。これらには、あらかじめ用意された値がありません。設定されていない場合の扱いは、その設定を使う Hermes の各機能が決めます。

| 設定 | 既定値 | 環境変数 | フラグ | 説明ページ |
|---|---|---|---|---|
| `agent.personalities` | 既定値なし |  |  | [成果物モード（チャットに届く生成ファイル）](/hermes/docs/user-guide/features/deliverable-mode/) |
| `agent.reasoning_effort` | 既定値なし |  | `--reasoning` | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `allow_all_users` | 既定値なし |  |  | [Buzz](/hermes/docs/user-guide/messaging/buzz/) |
| `always_log_local` | 既定値なし |  |  |  |
| `browser.cloud_provider` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `browser.use_gateway` | 既定値なし |  |  |  |
| `computer_use.backend` | 既定値なし |  |  | [コンピュータ操作](/hermes/docs/user-guide/features/computer-use/) |
| `custom_providers` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `dashboard.kanban` | 既定値なし |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `dashboard.sessions` | 既定値なし |  |  | [Hermes の Docker 設定](/hermes/docs/user-guide/docker/) |
| `display.busy_ack_enabled` | 既定値なし | `HERMES_GATEWAY_BUSY_ACK_ENABLED` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  | [メッセージングゲートウェイ](/hermes/docs/user-guide/messaging/) |
| `display.busy_text_mode` | 既定値なし | `HERMES_GATEWAY_BUSY_TEXT_MODE` **(ゲートウェイが最初のメッセージを処理した後は、`.env` の値が再び優先。ただし、ゲートウェイが複数のプロファイルを扱う場合を除く)** |  |  |
| `fallback_model` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `filter_silence_narration` | 既定値なし |  |  |  |
| `group_sessions` | 既定値なし |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `group_sessions_per_user` | 既定値なし |  |  | [カンバン（マルチエージェント盤）](/hermes/docs/user-guide/features/kanban/) |
| `image_gen` | 既定値なし |  |  | [ツールとツールセット](/hermes/docs/user-guide/features/tools/) |
| `image_gen.backend` | 既定値なし |  |  |  |
| `image_gen.cloud_provider` | 既定値なし |  |  |  |
| `image_gen.provider` | 既定値なし |  |  | [画像生成](/hermes/docs/user-guide/features/image-generation/) |
| `image_gen.use_gateway` | 既定値なし |  |  |  |
| `known_builtin_toolsets` | 既定値なし |  |  |  |
| `known_plugin_toolsets` | 既定値なし |  |  |  |
| `mcp_servers` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `model.aliases` | 既定値なし |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `model.api_key` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `model.api_mode` | 既定値なし |  |  | [CLIコマンド一覧](/hermes/docs/reference/cli-commands/) |
| `model.auth_mode` | 既定値なし |  |  | [環境変数](/hermes/docs/reference/environment-variables/) |
| `model.base_url` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `model.codex_bin` | 既定値なし |  |  | [Codex App-Server ランタイム（任意）](/hermes/docs/user-guide/features/codex-app-server-runtime/) |
| `model.context_length` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `model.default` | 既定値なし |  | `--model` | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `model.default_headers` | 既定値なし |  |  | [モデルプロバイダーのプロファイル](/hermes/docs/developer-guide/plugins/sdk/provider-profile/) |
| `model.entra` | 既定値なし |  |  | [Microsoft Foundry](/hermes/docs/guides/azure-foundry/) |
| `model.extra_headers` | 既定値なし |  |  |  |
| `model.key_env` | 既定値なし |  |  | [Microsoft Foundry](/hermes/docs/guides/azure-foundry/) |
| `model.lmstudio_load_mode` | 既定値なし |  |  | [LLM とモデルプロバイダ](/hermes/docs/integrations/providers/) |
| `model.ollama_num_ctx` | 既定値なし |  |  | [LLM とモデルプロバイダ](/hermes/docs/integrations/providers/) |
| `model.openai_runtime` | 既定値なし |  |  | [Codex App-Server ランタイム（任意）](/hermes/docs/user-guide/features/codex-app-server-runtime/) |
| `model.persist_switch_by_default` | 既定値なし |  |  | [Hermes Desktop](/hermes/docs/user-guide/desktop/) |
| `model.provider` | 既定値なし | `HERMES_INFERENCE_PROVIDER` | `--provider` | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `model.reasoning_efforts` | 既定値なし |  |  |  |
| `model.streaming` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `model.supports_vision` | 既定値なし |  |  | [LLM とモデルプロバイダ](/hermes/docs/integrations/providers/) |
| `model.switch_context_confirm_tokens` | 既定値なし |  |  | [モデルの設定](/hermes/docs/user-guide/configuring-models/) |
| `multiplex_profiles` | 既定値なし |  |  | [ゲートウェイをいくつも同時に動かす](/hermes/docs/user-guide/multi-profile-gateways/) |
| `platform_toolsets` | 既定値なし |  | `--toolsets` | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `platforms` | 既定値なし |  |  | [イベントフック](/hermes/docs/user-guide/features/hooks/) |
| `profile_routes` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `require_mention` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `reset_triggers` | 既定値なし |  |  |  |
| `signal` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.backend` | 既定値なし |  |  |  |
| `stt.cloud_provider` | 既定値なし |  |  |  |
| `stt.provider` | 既定値なし |  |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `stt.use_gateway` | 既定値なし |  |  | [WhatsApp Business（Cloud API）](/hermes/docs/user-guide/messaging/whatsapp-cloud/) |
| `stt_echo_transcripts` | 既定値なし |  |  |  |
| `terminal.docker_orphan_reaper` | 既定値なし | `TERMINAL_DOCKER_ORPHAN_REAPER` |  | [Hermes の Docker 設定](/hermes/docs/user-guide/docker/) |
| `terminal.docker_persist_across_processes` | 既定値なし | `TERMINAL_DOCKER_PERSIST_ACROSS_PROCESSES` |  | [Hermes の Docker 設定](/hermes/docs/user-guide/docker/) |
| `terminal.lifetime_seconds` | 既定値なし | `TERMINAL_LIFETIME_SECONDS` |  | [Hermes Agent の設定](/hermes/docs/user-guide/configuration/) |
| `terminal.sandbox_dir` | 既定値なし | `TERMINAL_SANDBOX_DIR` |  |  |
| `terminal.ssh_host` | 既定値なし | `TERMINAL_SSH_HOST` |  |  |
| `terminal.ssh_key` | 既定値なし | `TERMINAL_SSH_KEY` |  |  |
| `terminal.ssh_port` | 既定値なし | `TERMINAL_SSH_PORT` |  |  |
| `terminal.ssh_user` | 既定値なし | `TERMINAL_SSH_USER` |  |  |
| `thread_sessions_per_user` | 既定値なし |  |  | [セッション](/hermes/docs/user-guide/sessions/) |
| `timeouts` | 既定値なし |  |  |  |
| `tool_gateway_declined_tools` | 既定値なし |  |  | [Nous Tool Gateway](/hermes/docs/user-guide/features/tool-gateway/) |
| `tts.backend` | 既定値なし |  |  |  |
| `tts.cloud_provider` | 既定値なし |  |  |  |
| `tts.use_gateway` | 既定値なし |  |  |  |
| `unauthorized_dm_behavior` | 既定値なし |  |  | [WhatsApp](/hermes/docs/user-guide/messaging/whatsapp/) |
| `video_gen` | 既定値なし |  |  | [CLIコマンド一覧](/hermes/docs/reference/cli-commands/) |
| `video_gen.backend` | 既定値なし |  |  |  |
| `video_gen.cloud_provider` | 既定値なし |  |  |  |
| `video_gen.provider` | 既定値なし |  |  | [動画生成プロバイダプラグイン](/hermes/docs/developer-guide/video-gen-provider-plugin/) |
| `video_gen.use_gateway` | 既定値なし |  |  |  |
| `web.use_gateway` | 既定値なし |  |  |  |
