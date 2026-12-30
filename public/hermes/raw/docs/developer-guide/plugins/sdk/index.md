---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Python プラグイン SDK 一覧"
description: "Hermes プラグイン向けに公開されている Python の宣言です。"
upstream_path: developer-guide/plugins/sdk/index.md
upstream_blob: 011f54d2c28ccba3f36fcc76375c3c198d1c6895
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/plugins/sdk
---

:::note ベータ
Hermes Agent v1.1.0 以降が必要です。ベータ版のあいだは、API が変わることがあります。
:::

`hermes_sdk` とそのサブモジュールから、公開 API としてインポートできるものの一覧です。

## [プラグインのコア API](/hermes/docs/developer-guide/plugins/sdk/plugin/) {#core-plugin-apihermesdocsdeveloper-guidepluginssdkplugin}

[`API_VERSION`](/hermes/docs/developer-guide/plugins/sdk/plugin/#api-version), [`HookContext`](/hermes/docs/developer-guide/plugins/sdk/plugin/#hook-context),
[`Plugin`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin), [`ToolCall`](/hermes/docs/developer-guide/plugins/sdk/plugin/#tool-call),
[`ToolError`](/hermes/docs/developer-guide/plugins/sdk/plugin/#tool-error), [`ToolParams`](/hermes/docs/developer-guide/plugins/sdk/plugin/#tool-params)

## [コマンドと RPC](/hermes/docs/developer-guide/plugins/sdk/commands/) {#commands-and-rpchermesdocsdeveloper-guidepluginssdkcommands}

[`CliArgument`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-argument), [`CliContext`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-context),
[`CliResult`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-result), [`CliUI`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-ui),
[`CommandContext`](/hermes/docs/developer-guide/plugins/sdk/commands/#command-context), [`CliStyle`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-style),
[`CliValue`](/hermes/docs/developer-guide/plugins/sdk/commands/#cli-value), [`RpcContext`](/hermes/docs/developer-guide/plugins/sdk/commands/#rpc-context)

## [プロファイルのサービスとメディア](/hermes/docs/developer-guide/plugins/sdk/services/) {#profile-services-and-mediahermesdocsdeveloper-guidepluginssdkservices}

[`BackendInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#backend-info), [`Backends`](/hermes/docs/developer-guide/plugins/sdk/services/#backends),
[`Choice`](/hermes/docs/developer-guide/plugins/sdk/services/#choice), [`Completion`](/hermes/docs/developer-guide/plugins/sdk/services/#completion),
[`CronJob`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-job), [`CronService`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-service),
[`HostSetting`](/hermes/docs/developer-guide/plugins/sdk/services/#host-setting), [`HostSettings`](/hermes/docs/developer-guide/plugins/sdk/services/#host-settings),
[`HttpError`](/hermes/docs/developer-guide/plugins/sdk/services/#http-error), [`HttpFailure`](/hermes/docs/developer-guide/plugins/sdk/services/#http-failure),
[`HttpResponse`](/hermes/docs/developer-guide/plugins/sdk/services/#http-response), [`HttpService`](/hermes/docs/developer-guide/plugins/sdk/services/#http-service),
[`Image`](/hermes/docs/developer-guide/plugins/sdk/services/#image), [`LlmService`](/hermes/docs/developer-guide/plugins/sdk/services/#llm-service),
[`McpResult`](/hermes/docs/developer-guide/plugins/sdk/services/#mcp-result), [`McpService`](/hermes/docs/developer-guide/plugins/sdk/services/#mcp-service),
[`MediaService`](/hermes/docs/developer-guide/plugins/sdk/services/#media-service), [`ModelServices`](/hermes/docs/developer-guide/plugins/sdk/services/#model-services),
[`NavigationDecision`](/hermes/docs/developer-guide/plugins/sdk/services/#navigation-decision),
[`OAuthError`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-error), [`OAuthResponse`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-response),
[`OAuthService`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-service), [`OAuthStatus`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-status),
[`PolicyService`](/hermes/docs/developer-guide/plugins/sdk/services/#policy-service), [`PostedMessage`](/hermes/docs/developer-guide/plugins/sdk/services/#posted-message),
[`ProcessRole`](/hermes/docs/developer-guide/plugins/sdk/services/#process-role), [`Profiles`](/hermes/docs/developer-guide/plugins/sdk/services/#profiles),
[`RedactionService`](/hermes/docs/developer-guide/plugins/sdk/services/#redaction-service),
[`SecretsReader`](/hermes/docs/developer-guide/plugins/sdk/services/#secrets-reader), [`SecretsService`](/hermes/docs/developer-guide/plugins/sdk/services/#secrets-service),
[`Services`](/hermes/docs/developer-guide/plugins/sdk/services/#services), [`SessionHit`](/hermes/docs/developer-guide/plugins/sdk/services/#session-hit),
[`SessionInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#session-info), [`SessionMessage`](/hermes/docs/developer-guide/plugins/sdk/services/#session-message),
[`SessionOrigin`](/hermes/docs/developer-guide/plugins/sdk/services/#session-origin), [`SessionReader`](/hermes/docs/developer-guide/plugins/sdk/services/#session-reader),
[`SessionService`](/hermes/docs/developer-guide/plugins/sdk/services/#session-service), [`SessionUsage`](/hermes/docs/developer-guide/plugins/sdk/services/#session-usage),
[`SettingsService`](/hermes/docs/developer-guide/plugins/sdk/services/#settings-service), [`SetupContext`](/hermes/docs/developer-guide/plugins/sdk/services/#setup-context),
[`SkillInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#skill-info), [`StateService`](/hermes/docs/developer-guide/plugins/sdk/services/#state-service),
[`TaskChoice`](/hermes/docs/developer-guide/plugins/sdk/services/#task-choice), [`ToolsService`](/hermes/docs/developer-guide/plugins/sdk/services/#tools-service),
[`CURATED_MEMORY_DELIMITER`](/hermes/docs/developer-guide/plugins/sdk/services/#curated-memory-delimiter),
[`BlueprintSlot`](/hermes/docs/developer-guide/plugins/sdk/services/#blueprint-slot), [`ClientInfo`](/hermes/docs/developer-guide/plugins/sdk/services/#client-info),
[`ClientPresence`](/hermes/docs/developer-guide/plugins/sdk/services/#client-presence),
[`CronAmbiguousError`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-ambiguous-error),
[`CronExecution`](/hermes/docs/developer-guide/plugins/sdk/services/#cron-execution), [`CuratedMemory`](/hermes/docs/developer-guide/plugins/sdk/services/#curated-memory),
[`DashboardBackend`](/hermes/docs/developer-guide/plugins/sdk/services/#dashboard-backend),
[`DashboardServices`](/hermes/docs/developer-guide/plugins/sdk/services/#dashboard-services),
[`EventService`](/hermes/docs/developer-guide/plugins/sdk/services/#event-service), [`IdleTaskRun`](/hermes/docs/developer-guide/plugins/sdk/services/#idle-task-run),
[`MediaKind`](/hermes/docs/developer-guide/plugins/sdk/services/#media-kind), [`NativeImage`](/hermes/docs/developer-guide/plugins/sdk/services/#native-image),
[`OAuthFailure`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-failure), [`OAuthState`](/hermes/docs/developer-guide/plugins/sdk/services/#oauth-state),
[`PluginInventory`](/hermes/docs/developer-guide/plugins/sdk/services/#plugin-inventory),
[`RegisteredPlatform`](/hermes/docs/developer-guide/plugins/sdk/services/#registered-platform),
[`RegisteredPlugin`](/hermes/docs/developer-guide/plugins/sdk/services/#registered-plugin),
[`RegisteredTool`](/hermes/docs/developer-guide/plugins/sdk/services/#registered-tool),
[`SessionStoreError`](/hermes/docs/developer-guide/plugins/sdk/services/#session-store-error),
[`SpeechAudio`](/hermes/docs/developer-guide/plugins/sdk/services/#speech-audio), [`SpeechSettings`](/hermes/docs/developer-guide/plugins/sdk/services/#speech-settings),
[`Transcript`](/hermes/docs/developer-guide/plugins/sdk/services/#transcript), [`TranscriptView`](/hermes/docs/developer-guide/plugins/sdk/services/#transcript-view),
[`configure_sqlite`](/hermes/docs/developer-guide/plugins/sdk/services/#configure_sqlite),
[`is_default_soul`](/hermes/docs/developer-guide/plugins/sdk/services/#is_default_soul)

## [モデルプロバイダーと CLI ログイン](/hermes/docs/developer-guide/plugins/sdk/models/) {#model-providers-and-cli-loginshermesdocsdeveloper-guidepluginssdkmodels}

[`DEFAULT_OAUTH_TIMEOUT_SECONDS`](/hermes/docs/developer-guide/plugins/sdk/models/#default-oauth-timeout-seconds),
[`POOL_SOURCE`](/hermes/docs/developer-guide/plugins/sdk/models/#pool-source), [`AccountUsage`](/hermes/docs/developer-guide/plugins/sdk/models/#account-usage),
[`AcpOptions`](/hermes/docs/developer-guide/plugins/sdk/models/#acp-options), [`ApiEndpoint`](/hermes/docs/developer-guide/plugins/sdk/models/#api-endpoint),
[`AsyncCompletions`](/hermes/docs/developer-guide/plugins/sdk/models/#async-completions), [`AuthError`](/hermes/docs/developer-guide/plugins/sdk/models/#auth-error),
[`CallUsage`](/hermes/docs/developer-guide/plugins/sdk/models/#call-usage), [`ClientFactory`](/hermes/docs/developer-guide/plugins/sdk/models/#client-factory),
[`ClientOptions`](/hermes/docs/developer-guide/plugins/sdk/models/#client-options), [`Completions`](/hermes/docs/developer-guide/plugins/sdk/models/#completions),
[`CostBreakdown`](/hermes/docs/developer-guide/plugins/sdk/models/#cost-breakdown), [`ExternalLogin`](/hermes/docs/developer-guide/plugins/sdk/models/#external-login),
[`ExternalLogins`](/hermes/docs/developer-guide/plugins/sdk/models/#external-logins), [`ExternalProcess`](/hermes/docs/developer-guide/plugins/sdk/models/#external-process),
[`LoginState`](/hermes/docs/developer-guide/plugins/sdk/models/#login-state), [`ModelFacts`](/hermes/docs/developer-guide/plugins/sdk/models/#model-facts),
[`ModelRoute`](/hermes/docs/developer-guide/plugins/sdk/models/#model-route), [`OAuthLoginCancelled`](/hermes/docs/developer-guide/plugins/sdk/models/#oauth-login-cancelled),
[`OAuthPKCEConfig`](/hermes/docs/developer-guide/plugins/sdk/models/#oauth-pkceconfig), [`ProcessClient`](/hermes/docs/developer-guide/plugins/sdk/models/#process-client),
[`ProviderRow`](/hermes/docs/developer-guide/plugins/sdk/models/#provider-row), [`ReasoningEffort`](/hermes/docs/developer-guide/plugins/sdk/models/#reasoning-effort),
[`RequestContext`](/hermes/docs/developer-guide/plugins/sdk/models/#request-context),
[`UnscopedSecretError`](/hermes/docs/developer-guide/plugins/sdk/models/#unscoped-secret-error), [`UsageCost`](/hermes/docs/developer-guide/plugins/sdk/models/#usage-cost),
[`UsageWindow`](/hermes/docs/developer-guide/plugins/sdk/models/#usage-window), [`clamp_effort`](/hermes/docs/developer-guide/plugins/sdk/models/#clamp_effort),
[`default_httpx_verify`](/hermes/docs/developer-guide/plugins/sdk/models/#default_httpx_verify),
[`format_cost_label`](/hermes/docs/developer-guide/plugins/sdk/models/#format_cost_label),
[`is_sibling_cache_scope`](/hermes/docs/developer-guide/plugins/sdk/models/#is_sibling_cache_scope), [`login`](/hermes/docs/developer-guide/plugins/sdk/models/#login),
[`make_user_dir`](/hermes/docs/developer-guide/plugins/sdk/models/#make_user_dir),
[`normalize_type_array`](/hermes/docs/developer-guide/plugins/sdk/models/#normalize_type_array),
[`parse_exact_service_tier`](/hermes/docs/developer-guide/plugins/sdk/models/#parse_exact_service_tier),
[`parse_reasoning_effort`](/hermes/docs/developer-guide/plugins/sdk/models/#parse_reasoning_effort),
[`parse_retry_after_seconds`](/hermes/docs/developer-guide/plugins/sdk/models/#parse_retry_after_seconds),
[`provider_http_client`](/hermes/docs/developer-guide/plugins/sdk/models/#provider_http_client),
[`read_streaming_error_body`](/hermes/docs/developer-guide/plugins/sdk/models/#read_streaming_error_body),
[`start_pkce_session`](/hermes/docs/developer-guide/plugins/sdk/models/#start_pkce_session),
[`strip_nullable_unions`](/hermes/docs/developer-guide/plugins/sdk/models/#strip_nullable_unions)

## [Gemini ヘルパー](/hermes/docs/developer-guide/plugins/sdk/gemini/) {#gemini-helpershermesdocsdeveloper-guidepluginssdkgemini}

[`DEFAULT_GEMINI_BASE_URL`](/hermes/docs/developer-guide/plugins/sdk/gemini/#default-gemini-base-url),
[`GEMINI_DEFAULT_MAX_OUTPUT_TOKENS`](/hermes/docs/developer-guide/plugins/sdk/gemini/#gemini-default-max-output-tokens),
[`OUTPUT_BUDGET_HOP_TOKENS`](/hermes/docs/developer-guide/plugins/sdk/gemini/#output-budget-hop-tokens),
[`VERTEX_EXPRESS_BASE_URL`](/hermes/docs/developer-guide/plugins/sdk/gemini/#vertex-express-base-url),
[`bare_gemini_model_id`](/hermes/docs/developer-guide/plugins/sdk/gemini/#bare_gemini_model_id),
[`build_gemini_thinking_config`](/hermes/docs/developer-guide/plugins/sdk/gemini/#build_gemini_thinking_config),
[`effective_gemini_max_output_tokens`](/hermes/docs/developer-guide/plugins/sdk/gemini/#effective_gemini_max_output_tokens),
[`gemini_accepts_parameters_json_schema`](/hermes/docs/developer-guide/plugins/sdk/gemini/#gemini_accepts_parameters_json_schema),
[`gemini_requires_tool_call_ids`](/hermes/docs/developer-guide/plugins/sdk/gemini/#gemini_requires_tool_call_ids),
[`gemini_sampling_deprecated`](/hermes/docs/developer-guide/plugins/sdk/gemini/#gemini_sampling_deprecated),
[`gemini_thinking_config`](/hermes/docs/developer-guide/plugins/sdk/gemini/#gemini_thinking_config),
[`gemini_top_thinking_level`](/hermes/docs/developer-guide/plugins/sdk/gemini/#gemini_top_thinking_level),
[`gemini_uses_thinking_level`](/hermes/docs/developer-guide/plugins/sdk/gemini/#gemini_uses_thinking_level),
[`gemini_version`](/hermes/docs/developer-guide/plugins/sdk/gemini/#gemini_version),
[`is_gemini_openai_compat_base_url`](/hermes/docs/developer-guide/plugins/sdk/gemini/#is_gemini_openai_compat_base_url),
[`is_gemini_studio_base_url`](/hermes/docs/developer-guide/plugins/sdk/gemini/#is_gemini_studio_base_url),
[`is_native_gemini_base_url`](/hermes/docs/developer-guide/plugins/sdk/gemini/#is_native_gemini_base_url),
[`is_vertex_express_base_url`](/hermes/docs/developer-guide/plugins/sdk/gemini/#is_vertex_express_base_url),
[`normalize_gemini_base_url`](/hermes/docs/developer-guide/plugins/sdk/gemini/#normalize_gemini_base_url),
[`normalize_gemini_thinking_config`](/hermes/docs/developer-guide/plugins/sdk/gemini/#normalize_gemini_thinking_config),
[`output_budget_hops`](/hermes/docs/developer-guide/plugins/sdk/gemini/#output_budget_hops),
[`output_budget_stale_multiplier`](/hermes/docs/developer-guide/plugins/sdk/gemini/#output_budget_stale_multiplier),
[`snake_case_gemini_thinking_config`](/hermes/docs/developer-guide/plugins/sdk/gemini/#snake_case_gemini_thinking_config),
[`thinking_requests_output_headroom`](/hermes/docs/developer-guide/plugins/sdk/gemini/#thinking_requests_output_headroom)

## [コンテキストエンジン](/hermes/docs/developer-guide/plugins/sdk/context/) {#context-engineshermesdocsdeveloper-guidepluginssdkcontext}

[`MEMORY_CONTEXT_MAX_CHARS`](/hermes/docs/developer-guide/plugins/sdk/context/#memory-context-max-chars),
[`CompactionEnded`](/hermes/docs/developer-guide/plugins/sdk/context/#compaction-ended),
[`CompactionProgressText`](/hermes/docs/developer-guide/plugins/sdk/context/#compaction-progress-text),
[`CompactionStarted`](/hermes/docs/developer-guide/plugins/sdk/context/#compaction-started),
[`ContextOwner`](/hermes/docs/developer-guide/plugins/sdk/context/#context-owner), [`EngineHost`](/hermes/docs/developer-guide/plugins/sdk/context/#engine-host),
[`MessageView`](/hermes/docs/developer-guide/plugins/sdk/context/#message-view), [`OwnerRole`](/hermes/docs/developer-guide/plugins/sdk/context/#owner-role),
[`SnapshotValue`](/hermes/docs/developer-guide/plugins/sdk/context/#snapshot-value), [`TurnSnapshot`](/hermes/docs/developer-guide/plugins/sdk/context/#turn-snapshot),
[`sanitize_memory_context`](/hermes/docs/developer-guide/plugins/sdk/context/#sanitize_memory_context)

## [メモリプロバイダー](/hermes/docs/developer-guide/plugins/sdk/memory/) {#memory-providershermesdocsdeveloper-guidepluginssdkmemory}

[`MemoryMessage`](/hermes/docs/developer-guide/plugins/sdk/memory/#memory-message), [`MemoryStore`](/hermes/docs/developer-guide/plugins/sdk/memory/#memory-store),
[`RecallStatus`](/hermes/docs/developer-guide/plugins/sdk/memory/#recall-status), [`is_trivial_prompt`](/hermes/docs/developer-guide/plugins/sdk/memory/#is_trivial_prompt),
[`spawn_context_thread`](/hermes/docs/developer-guide/plugins/sdk/memory/#spawn_context_thread)

## [ターミナル環境](/hermes/docs/developer-guide/plugins/sdk/terminal/) {#terminal-environmentshermesdocsdeveloper-guidepluginssdkterminal}

[`TerminalEnvironmentProvider`](/hermes/docs/developer-guide/plugins/sdk/terminal/#terminal-environment-provider),
[`DEFAULT_SANDBOX_IMAGE`](/hermes/docs/developer-guide/plugins/sdk/terminal/#default-sandbox-image),
[`SCRATCH_DIR_MARKER_ENV`](/hermes/docs/developer-guide/plugins/sdk/terminal/#scratch-dir-marker-env),
[`SCRATCH_TMP_ENV_VARS`](/hermes/docs/developer-guide/plugins/sdk/terminal/#scratch-tmp-env-vars),
[`EnvironmentConnectionError`](/hermes/docs/developer-guide/plugins/sdk/terminal/#environment-connection-error),
[`HostLaunch`](/hermes/docs/developer-guide/plugins/sdk/terminal/#host-launch), [`HostSandbox`](/hermes/docs/developer-guide/plugins/sdk/terminal/#host-sandbox),
[`ProcessHandle`](/hermes/docs/developer-guide/plugins/sdk/terminal/#process-handle), [`ScriptBackend`](/hermes/docs/developer-guide/plugins/sdk/terminal/#script-backend),
[`ShellBackend`](/hermes/docs/developer-guide/plugins/sdk/terminal/#shell-backend), [`ShellPolicy`](/hermes/docs/developer-guide/plugins/sdk/terminal/#shell-policy),
[`ShellScript`](/hermes/docs/developer-guide/plugins/sdk/terminal/#shell-script),
[`TerminalEnvironment`](/hermes/docs/developer-guide/plugins/sdk/terminal/#terminal-environment),
[`sanitize_task_id_for_path`](/hermes/docs/developer-guide/plugins/sdk/terminal/#sanitize_task_id_for_path),
[`transform_output`](/hermes/docs/developer-guide/plugins/sdk/terminal/#transform_output)

## [フックのターゲット](/hermes/docs/developer-guide/plugins/sdk/hooks/) {#hook-targetshermesdocsdeveloper-guidepluginssdkhooks}

[`approval`](/hermes/docs/developer-guide/plugins/sdk/hooks/#approval), [`command`](/hermes/docs/developer-guide/plugins/sdk/hooks/#command), [`curator`](/hermes/docs/developer-guide/plugins/sdk/hooks/#curator),
[`gateway`](/hermes/docs/developer-guide/plugins/sdk/hooks/#gateway), [`input`](/hermes/docs/developer-guide/plugins/sdk/hooks/#input), [`kanban`](/hermes/docs/developer-guide/plugins/sdk/hooks/#kanban),
[`model`](/hermes/docs/developer-guide/plugins/sdk/hooks/#model), [`review`](/hermes/docs/developer-guide/plugins/sdk/hooks/#review), [`session`](/hermes/docs/developer-guide/plugins/sdk/hooks/#session),
[`skill`](/hermes/docs/developer-guide/plugins/sdk/hooks/#skill), [`stream`](/hermes/docs/developer-guide/plugins/sdk/hooks/#stream), [`subagent`](/hermes/docs/developer-guide/plugins/sdk/hooks/#subagent),
[`tool`](/hermes/docs/developer-guide/plugins/sdk/hooks/#tool), [`transcription`](/hermes/docs/developer-guide/plugins/sdk/hooks/#transcription), [`turn`](/hermes/docs/developer-guide/plugins/sdk/hooks/#turn),
[`terminal`](/hermes/docs/developer-guide/plugins/sdk/hooks/#terminal)

## [フックのイベントと結果](/hermes/docs/developer-guide/plugins/sdk/hook-types/) {#hook-events-and-resultshermesdocsdeveloper-guidepluginssdkhook-types}

[`ModelOutput`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#model-output), [`AddContext`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#add-context),
[`Admitted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#admitted), [`Allow`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#allow),
[`ApiFailed`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-failed), [`ApiReceived`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-received),
[`ApiRequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-request-id), [`ApiSending`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#api-sending),
[`Approval`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#approval), [`ApprovalReported`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#approval-reported),
[`ApprovalRequested`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#approval-requested), [`Arguments`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#arguments),
[`Attempt`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#attempt), [`Aux`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#aux),
[`AuxFinished`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#aux-finished), [`AuxSending`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#aux-sending),
[`BackgroundReview`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#background-review), [`BlockTurn`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#block-turn),
[`Call`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#call), [`Child`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#child),
[`ChildFinished`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#child-finished),
[`ChildRequested`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#child-requested),
[`ClarifyQuestion`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#clarify-question),
[`Classification`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#classification),
[`ClassifyFailure`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#classify-failure),
[`CloseReason`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#close-reason), [`CommandSeen`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#command-seen),
[`Compacted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#compacted), [`ContinueTurn`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#continue-turn),
[`ConversationId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#conversation-id),
[`CuratorFinished`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#curator-finished),
[`DispatchTick`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#dispatch-tick), [`Event`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#event),
[`FailoverReason`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#failover-reason),
[`GatewayAction`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#gateway-action), [`Handled`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#handled),
[`Hook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#hook), [`HumanWaitEnded`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#human-wait-ended),
[`HumanWaitStarted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#human-wait-started), [`Inbound`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#inbound),
[`InputJson`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#input-json), [`InterimMessage`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#interim-message),
[`InterruptedCleanup`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#interrupted-cleanup),
[`InvalidResult`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#invalid-result), [`Job`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#job),
[`Json`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#json), [`LoopStopped`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#loop-stopped),
[`MemberId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#member-id), [`ModifyArgs`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#modify-args),
[`Notice`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#notice), [`OutputHook`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#output-hook),
[`PlatformEvent`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#platform-event), [`PluginId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#plugin-id),
[`Prompt`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#prompt), [`PromptOpened`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#prompt-opened),
[`PromptSettled`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#prompt-settled),
[`ReplaceOutput`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#replace-output),
[`ReplaceResult`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#replace-result),
[`RequestApproval`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-approval), [`RequestId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#request-id),
[`RewriteText`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#rewrite-text), [`RoomActivity`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#room-activity),
[`RoomId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#room-id), [`SenderId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#sender-id),
[`SessionClosing`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-closing), [`SessionId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-id),
[`SessionKey`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-key), [`SessionOpened`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-opened),
[`SessionReset`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-reset),
[`SessionStarted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#session-started),
[`SessionsDeleted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#sessions-deleted),
[`SkillChanged`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#skill-changed), [`Skip`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#skip),
[`SkipSkills`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#skip-skills), [`StaleClaim`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#stale-claim),
[`SteerDrained`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#steer-drained), [`Stream`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#stream),
[`StreamDelta`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#stream-delta), [`StreamEnded`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#stream-ended),
[`StreamStarted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#stream-started), [`SubagentId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#subagent-id),
[`TaskBlocked`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-blocked), [`TaskClaimed`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-claimed),
[`TaskCompleted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-completed), [`TaskId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-id),
[`TaskUpdated`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#task-updated), [`TerminalOutput`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#terminal-output),
[`ThreadId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#thread-id), [`ToolBlock`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-block),
[`ToolCallId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-call-id), [`ToolDecision`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-decision),
[`ToolFinished`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-finished), [`ToolProposed`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-proposed),
[`ToolResultReady`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-result-ready),
[`ToolStarted`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#tool-started), [`TracedCall`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#traced-call),
[`Transcribing`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#transcribing),
[`TranscriptionOverrides`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#transcription-overrides), [`Turn`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn),
[`TurnAction`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-action), [`TurnEnded`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-ended),
[`TurnId`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-id), [`TurnInput`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-input),
[`TurnReply`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#turn-reply), [`VerifyStop`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#verify-stop),
[`Wait`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#wait), [`WorkerExited`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#worker-exited),
[`WorkerSpawned`](/hermes/docs/developer-guide/plugins/sdk/hook-types/#worker-spawned)

## [ミドルウェア](/hermes/docs/developer-guide/plugins/sdk/middleware/) {#middlewarehermesdocsdeveloper-guidepluginssdkmiddleware}

[`BlockRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#block-request),
[`DownstreamFailed`](/hermes/docs/developer-guide/plugins/sdk/middleware/#downstream-failed), [`Effort`](/hermes/docs/developer-guide/plugins/sdk/middleware/#effort),
[`EffortCarrier`](/hermes/docs/developer-guide/plugins/sdk/middleware/#effort-carrier), [`EffortEdit`](/hermes/docs/developer-guide/plugins/sdk/middleware/#effort-edit),
[`Forward`](/hermes/docs/developer-guide/plugins/sdk/middleware/#forward), [`Middleware`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware),
[`MiddlewareContext`](/hermes/docs/developer-guide/plugins/sdk/middleware/#middleware-context),
[`ModelExecution`](/hermes/docs/developer-guide/plugins/sdk/middleware/#model-execution),
[`ModelRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#model-request), [`Next`](/hermes/docs/developer-guide/plugins/sdk/middleware/#next),
[`ReplaceArgs`](/hermes/docs/developer-guide/plugins/sdk/middleware/#replace-args), [`ReplaceRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#replace-request),
[`Return`](/hermes/docs/developer-guide/plugins/sdk/middleware/#return), [`ToolExecution`](/hermes/docs/developer-guide/plugins/sdk/middleware/#tool-execution),
[`ToolRequest`](/hermes/docs/developer-guide/plugins/sdk/middleware/#tool-request), [`Unavailable`](/hermes/docs/developer-guide/plugins/sdk/middleware/#unavailable),
[`llm_execution`](/hermes/docs/developer-guide/plugins/sdk/middleware/#llm_execution), [`llm_request`](/hermes/docs/developer-guide/plugins/sdk/middleware/#llm_request),
[`tool_execution`](/hermes/docs/developer-guide/plugins/sdk/middleware/#tool_execution), [`tool_request`](/hermes/docs/developer-guide/plugins/sdk/middleware/#tool_request)

## [ゲートウェイのプラットフォーム](/hermes/docs/developer-guide/plugins/sdk/platform/) {#gateway-platformshermesdocsdeveloper-guidepluginssdkplatform}

[`ApprovalCard`](/hermes/docs/developer-guide/plugins/sdk/platform/#approval-card), [`Attachment`](/hermes/docs/developer-guide/plugins/sdk/platform/#attachment),
[`Authorized`](/hermes/docs/developer-guide/plugins/sdk/platform/#authorized), [`ButtonHandler`](/hermes/docs/developer-guide/plugins/sdk/platform/#button-handler),
[`ButtonPress`](/hermes/docs/developer-guide/plugins/sdk/platform/#button-press), [`CardAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#card-adapter),
[`ChatInfo`](/hermes/docs/developer-guide/plugins/sdk/platform/#chat-info), [`ClarifyCard`](/hermes/docs/developer-guide/plugins/sdk/platform/#clarify-card),
[`DeleteTransport`](/hermes/docs/developer-guide/plugins/sdk/platform/#delete-transport), [`Dispatch`](/hermes/docs/developer-guide/plugins/sdk/platform/#dispatch),
[`EditTransport`](/hermes/docs/developer-guide/plugins/sdk/platform/#edit-transport), [`HomeChat`](/hermes/docs/developer-guide/plugins/sdk/platform/#home-chat),
[`HttpMethod`](/hermes/docs/developer-guide/plugins/sdk/platform/#http-method), [`Inbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#inbound),
[`IntakeAllowed`](/hermes/docs/developer-guide/plugins/sdk/platform/#intake-allowed), [`Media`](/hermes/docs/developer-guide/plugins/sdk/platform/#media),
[`Outbound`](/hermes/docs/developer-guide/plugins/sdk/platform/#outbound), [`Platform`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform),
[`PlatformAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-adapter),
[`PlatformDashboard`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-dashboard),
[`PlatformSettings`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-settings),
[`PlatformTraits`](/hermes/docs/developer-guide/plugins/sdk/platform/#platform-traits), [`PluginAdapter`](/hermes/docs/developer-guide/plugins/sdk/platform/#plugin-adapter),
[`ProcessingTransport`](/hermes/docs/developer-guide/plugins/sdk/platform/#processing-transport), [`Receipt`](/hermes/docs/developer-guide/plugins/sdk/platform/#receipt),
[`ReportFailure`](/hermes/docs/developer-guide/plugins/sdk/platform/#report-failure), [`ReportStatus`](/hermes/docs/developer-guide/plugins/sdk/platform/#report-status),
[`ResumeTransport`](/hermes/docs/developer-guide/plugins/sdk/platform/#resume-transport), [`RouteHandler`](/hermes/docs/developer-guide/plugins/sdk/platform/#route-handler),
[`RouteRequest`](/hermes/docs/developer-guide/plugins/sdk/platform/#route-request), [`RouteResponse`](/hermes/docs/developer-guide/plugins/sdk/platform/#route-response),
[`SendPolicy`](/hermes/docs/developer-guide/plugins/sdk/platform/#send-policy), [`TypingTransport`](/hermes/docs/developer-guide/plugins/sdk/platform/#typing-transport),
[`VoiceTransport`](/hermes/docs/developer-guide/plugins/sdk/platform/#voice-transport), [`button_data`](/hermes/docs/developer-guide/plugins/sdk/platform/#button_data),
[`is_silent`](/hermes/docs/developer-guide/plugins/sdk/platform/#is_silent), [`strip_silence_marker`](/hermes/docs/developer-guide/plugins/sdk/platform/#strip_silence_marker)

## [プロバイダーのインターフェース](/hermes/docs/developer-guide/plugins/sdk/providers/) {#provider-interfaceshermesdocsdeveloper-guidepluginssdkproviders}

[`ContextEngine`](/hermes/docs/developer-guide/plugins/sdk/providers/#context-engine),
[`MemoryProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#memory-provider),
[`ModelProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#model-provider),
[`DEFAULT_ASPECT_RATIO`](/hermes/docs/developer-guide/plugins/sdk/providers/#default-aspect-ratio),
[`ActionResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#action-result), [`BrowserBackend`](/hermes/docs/developer-guide/plugins/sdk/providers/#browser-backend),
[`BrowserPageBackend`](/hermes/docs/developer-guide/plugins/sdk/providers/#browser-page-backend),
[`BrowserProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#browser-provider),
[`CaptureResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#capture-result),
[`ComputerUseBackend`](/hermes/docs/developer-guide/plugins/sdk/providers/#computer-use-backend),
[`ComputerUseProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#computer-use-provider),
[`ContextCompletionItem`](/hermes/docs/developer-guide/plugins/sdk/providers/#context-completion-item),
[`ContextReferenceProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#context-reference-provider),
[`DelegationProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#delegation-provider),
[`DelegationRouteError`](/hermes/docs/developer-guide/plugins/sdk/providers/#delegation-route-error),
[`ErrorKind`](/hermes/docs/developer-guide/plugins/sdk/providers/#error-kind), [`FetchResult`](/hermes/docs/developer-guide/plugins/sdk/providers/#fetch-result),
[`ImageGenProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#image-gen-provider),
[`InputTarget`](/hermes/docs/developer-guide/plugins/sdk/providers/#input-target), [`PageValue`](/hermes/docs/developer-guide/plugins/sdk/providers/#page-value),
[`RouteContext`](/hermes/docs/developer-guide/plugins/sdk/providers/#route-context), [`SecretSource`](/hermes/docs/developer-guide/plugins/sdk/providers/#secret-source),
[`TTSProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#ttsprovider),
[`TranscriptionProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#transcription-provider),
[`TranscriptionStreamSession`](/hermes/docs/developer-guide/plugins/sdk/providers/#transcription-stream-session),
[`UIElement`](/hermes/docs/developer-guide/plugins/sdk/providers/#uielement), [`VideoGenProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#video-gen-provider),
[`WebSearchProvider`](/hermes/docs/developer-guide/plugins/sdk/providers/#web-search-provider),
[`error_response`](/hermes/docs/developer-guide/plugins/sdk/providers/#error_response), [`image_result`](/hermes/docs/developer-guide/plugins/sdk/providers/#image_result),
[`interrupted`](/hermes/docs/developer-guide/plugins/sdk/providers/#interrupted), [`is_page_value`](/hermes/docs/developer-guide/plugins/sdk/providers/#is_page_value),
[`normalize_reference_images`](/hermes/docs/developer-guide/plugins/sdk/providers/#normalize_reference_images),
[`resolve_aspect_ratio`](/hermes/docs/developer-guide/plugins/sdk/providers/#resolve_aspect_ratio),
[`resolve_output_format`](/hermes/docs/developer-guide/plugins/sdk/providers/#resolve_output_format),
[`save_b64_image`](/hermes/docs/developer-guide/plugins/sdk/providers/#save_b64_image),
[`save_url_image`](/hermes/docs/developer-guide/plugins/sdk/providers/#save_url_image),
[`save_url_video`](/hermes/docs/developer-guide/plugins/sdk/providers/#save_url_video), [`video_error`](/hermes/docs/developer-guide/plugins/sdk/providers/#video_error),
[`video_result`](/hermes/docs/developer-guide/plugins/sdk/providers/#video_result)

## [モデルプロバイダーのプロファイル](/hermes/docs/developer-guide/plugins/sdk/provider-profile/) {#model-provider-profilehermesdocsdeveloper-guidepluginssdkprovider-profile}

[`ProviderProfile`](/hermes/docs/developer-guide/plugins/sdk/provider-profile/#provider-profile)

## [承認、プロンプト、セッションの設定](/hermes/docs/developer-guide/plugins/sdk/surface/) {#approvals-prompts-and-session-settingshermesdocsdeveloper-guidepluginssdksurface}

[`ApprovalChoice`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-choice),
[`ApprovalDecision`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-decision),
[`ApprovalRequest`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-request),
[`ApprovalTransport`](/hermes/docs/developer-guide/plugins/sdk/surface/#approval-transport), [`Presenter`](/hermes/docs/developer-guide/plugins/sdk/surface/#presenter),
[`PromptContent`](/hermes/docs/developer-guide/plugins/sdk/surface/#prompt-content), [`PromptSession`](/hermes/docs/developer-guide/plugins/sdk/surface/#prompt-session),
[`RedactionPatterns`](/hermes/docs/developer-guide/plugins/sdk/surface/#redaction-patterns), [`Resolver`](/hermes/docs/developer-guide/plugins/sdk/surface/#resolver),
[`SessionEnv`](/hermes/docs/developer-guide/plugins/sdk/surface/#session-env), [`Surface`](/hermes/docs/developer-guide/plugins/sdk/surface/#surface),
[`SystemPromptSection`](/hermes/docs/developer-guide/plugins/sdk/surface/#system-prompt-section)

## [プラグインをオフラインでテストする](/hermes/docs/developer-guide/plugins/sdk/testing/) {#testing-a-plugin-offlinehermesdocsdeveloper-guidepluginssdktesting}

[`FakeEvents`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-events), [`FakeLlm`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-llm),
[`FakeOAuth`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-oauth), [`FakePolicy`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-policy),
[`FakeRedaction`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-redaction), [`FakeSecrets`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-secrets),
[`FakeServices`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-services), [`FakeSession`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-session),
[`FakeSettings`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-settings), [`FakeState`](/hermes/docs/developer-guide/plugins/sdk/testing/#fake-state),
[`TestHost`](/hermes/docs/developer-guide/plugins/sdk/testing/#test-host)
