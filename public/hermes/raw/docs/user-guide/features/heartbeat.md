---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "セッションのハートビート"
description: "/heartbeat は /loop に統合されました。/heartbeat every 10m X は、今後は /loop 10m X --later --forever と書きます。"
upstream_path: user-guide/features/heartbeat.md
upstream_blob: 475b7d23f7b80d40e975974ab06a579051bafa55
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/heartbeat
---

# セッションのハートビート（現在は `/loop`） {#session-heartbeats-now-loop}

`/heartbeat`（別名 `/hb`）は廃止され、[`/loop`](/hermes/docs/user-guide/features/loops/) に統合されました。入力しても何も実行されず、次のメッセージが返ってきます。

```
`/heartbeat` is now `/loop … --later --forever`.
```

ハートビートとは、最初の実行まで 1 回分の間隔を待ち、実行回数に上限のないループのことです。

| 旧 | 新 |
|---|---|
| `/heartbeat every 10m Check the deployment` | `/loop 10m Check the deployment --later --forever` |
| `/heartbeat` または `/heartbeat status` | `/loop status` |
| `/heartbeat pause` / `/heartbeat resume` | `/loop pause` / `/loop resume` |
| `/heartbeat clear` | `/loop stop`（または `/loop off`） |

`/heartbeat` で使えた間隔の書き方（`90s`、`10min`、`1.5h`、`2hours`、`1d`）は、`/loop` でもそのまま使えます。一定間隔で動く `/loop` の実行タイミングが、応答の生成中に来た場合は、ハートビートのときと同じように、その応答が終わるまで順番を待ちます。

## すでに設定済みのハートビート {#heartbeats-you-already-set}

この変更より前に保存したハートビートは、これまでのスケジュールのまま、回数の上限なしで実行され続けます。`/loop status` を実行すると、ループとして表示されます。

```
↻ Loop (active, every 10m, no limit, next in 4m): Check the deployment
```

そのセッションに `/loop` で作ったループが別にない間は、`/loop pause` で一時停止、`/loop resume` で再開、`/loop stop` で停止の操作をこのハートビートに対して行えます。

`/loop` でできることの全体は [繰り返しループ](/hermes/docs/user-guide/features/loops/) を、会話の外で動き続ける永続的なスケジュールについては [`hermes cron`](/hermes/docs/user-guide/features/cron/) をご覧ください。
