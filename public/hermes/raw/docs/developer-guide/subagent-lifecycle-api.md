---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "公開されたサブエージェントのライフサイクル API"
description: ""
upstream_path: developer-guide/subagent-lifecycle-api.md
upstream_blob: 5edd236ce984c4f43fd4e69abaeb41eb1932c34b
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/subagent-lifecycle-api
---

# 公開されたサブエージェントのライフサイクル API {#public-subagent-lifecycle-api}

:::caution Python SDK はまだ対応していません
`hermes_sdk` は、まだ `agent.subagent_lifecycle` を扱っていません。カタログの期限は、これを使うプラグインにも適用されます。2027 年 1 月 31 日から、プラグインカタログの CI は、[Python SDK](/hermes/docs/developer-guide/plugins/sdk-guide/) を使っていない Python プラグインを拒否します。プラグインにこの API が必要な場合は、[今のうちに接続口（seam）の追加を依頼してください](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)。
:::

プラグインは、`agent.subagents.spawn` やゲートウェイの内部、TUI の状態、`AIAgent` の
フィールドを持ち込まなくても、新しい Hermes の子セッションを立ち上げて見守れます。
このサービスは、いま動いているエージェントのターンから親をたどるので、
CLI でも、ゲートウェイでも、対話なしの実行でも、kanban のワーカーのセッションでも動きます。
エージェントのターンが動いていないところで立ち上げようとすると、
`No active Hermes parent session` を出して、閉じたまま失敗します。
プラグインが `plugins.isolation: host` のもとで動いているときも、この窓口は使えます。

要求には `goal`、`context`、`role`、`model`、`provider`、`allowed_toolsets`、
`blocked_tools`、`working_directory`、`parent_session_id`、`correlation_id`、
`metadata`、`timeout_seconds` を指定できます。ただし、後で説明する制限がかかります。

```python
from agent.subagent_lifecycle import SubagentLaunchRequest

def launch_review(ctx):
    # Call from a plugin tool or hook while an agent turn is active.
    service = ctx.subagent_lifecycle
    handle = service.launch(SubagentLaunchRequest(
        goal="Review this change for regressions.",
        context="Only inspect the supplied repository.",
        role="leaf",
        correlation_id="review-42",
        allowed_toolsets=("file",),
    ))
    # Persist handle.to_dict() if desired.
    if service.wait(handle, timeout_seconds=2).timed_out:
        return handle.to_dict()
    return service.result(handle)
```

`SubagentHandle` はそのまま保存できる形で、版が付いた、中身の見えない権限を持っています。
要求とハンドルは、プラグインのホストとやり取りする記録を含め、対応付け（マッピング）の形で届くこともあります。
ハンドルは `status`、`wait`、`cancel`、`steer`、`result`、`reconnect` に渡してください。壊れた
ハンドルや偽造されたハンドルは `UNKNOWN` / `UNKNOWN_HANDLE` を返すだけで、子には触れません。

`steer(handle, text)` は、子が次の反復の区切りに来たときに読むテキストを積み、
子が舵取りを受け付けている間は `True` を返します。テキストが空のとき、知らないハンドルや
偽造されたハンドルのとき、別の親セッションが持つハンドルのとき、子がすでに終わっているか
舵取りを受け付けなくなっているときは `False` を返します。

安定した状態は `PENDING`、`STARTING`、`RUNNING`、`SUCCEEDED`、`FAILED`、
`INTERRUPTED`、`CANCEL_REQUESTED`、`CANCELLED`、`UNKNOWN` です。

`cancel(handle, reason=...)` は協調的な取り消しです。子のエージェントに、
次の安全な区切りで中断するよう頼み、`CANCEL_REQUESTED` を返します。`wait` か
`result` が終わりの状態を実際に見るまで、終わったとは言いません。終わったあとの結果は
書き換わらず、何度読んでも同じで、32k 文字までに収まり、やり取りの記録や
表に出さない思考を含まず、変わらない結果のハッシュが付きます。

この API は、ライフサイクルを管理しながら非同期に実行するためのものです。子の生成と
完了は、`delegate_task` とまったく同じ、ホストが受け持つ経路を通ります。親側の
ツール解決の復元、記憶への通知、順番に並べた `subagent_stop` のフック、資源の後始末、
子の費用の集計まで含みます。`delegate_task` ツール、まとめて任せるやり方、
そのゲートウェイや TUI での見え方は、どれも変わりません。最初の実装では、
メタデータと終わったあとの結果を、プロセスの中に一時間だけ保持します。
プロセスを再起動したあとは、`reconnect` が `RECONNECT_UNAVAILABLE` を返し、
代わりの子を立ち上げることはありません。動いている Python のスレッドも、
プロセスの終了を越えては生き残れません。呼び出す側は、そうしたハンドルを
プロセスの終了によって中断されたものとして扱ってください。

要求は、閉じたまま失敗する側に倒してあります。goal・context・メタデータの大きさには
上限があり、知らないツールセットや親より広いツールセットは拒まれます（プラグインが登録したツールセットは
知っているものとして扱います）。ツール単位での
遮断、作業ディレクトリの上書き、立ち上げごとのタイムアウトは、隔離を弱めずに
Hermes が支えられるようになるまで、はっきり拒みます。子の範囲を狭めたいときは
`allowed_toolsets` を使ってください。Hermes にもとからある、危険なツールを
遮断する仕組みは、そのまま効いています。

`allowed_toolsets` の一覧に誤りがあると、子が作られる前に `SubagentLifecycleError` が
発生するので、モデルの呼び出しは一度も発生しません。誤りとして扱われるのは次の場合です。

- 知らない名前が含まれているとき。実在するいちばん近い名前も示します
  (`Unknown toolsets: fiel (did you mean 'file'?)`)。
- 親セッションで有効になっていないツールセットが含まれているとき。そのツールセットの名前を示します。
- 一覧のツールセットが、このセッションではすべて無効か利用できない状態で、
  子がツールを一つも持たずに始まってしまうとき。

既定の `delegation.inherit_mcp_toolsets: true` では、範囲を狭めた `delegate_task` の子と同じように、
子は親の MCP ツールセットも受け取ります。受け取るツールがそれだけの場合でも、
子はそのまま起動し、Hermes が警告をログに記録します。

## 振り分け {#routing}

子は、`delegate_task` の子とまったく同じように、`delegation` の設定（`provider`、`model`、`base_url`、
`api_key`、`api_mode`、`request_overrides`）に従います。
要求の `model` は、設定されたモデルより優先されます。省略できる `provider` には、
この立ち上げで使う、設定済みのプロバイダーを指定します。優先順位は、要求 >
delegation の設定 > 親 です。選ばれたプロバイダーは、自分の認証情報一式を使います。
解決できないプロバイダーを指定すると、立ち上げの前に `SubagentLifecycleError` が発生します。
コアは `provider` をモデルに見せません。選ぶのはプラグインで、たとえば
運用者の設定から選びます。

ライフサイクル API は `delegation.backend` を見ません。子を立ち上げるプラグインが、振り分け先をすでに決めているからです。
`delegate_task` がモデルのサブエージェントをどう振り分けるかを変えたいときは、
[委任プロバイダーのプラグイン](/hermes/docs/developer-guide/delegation-provider-plugin/)を書きます。
