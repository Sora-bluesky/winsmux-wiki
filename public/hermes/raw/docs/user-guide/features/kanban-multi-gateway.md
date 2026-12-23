---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Kanban を複数ゲートウェイで運用する"
description: "1 つのディスパッチャーが共有の Kanban ボードを受け持つ仕組みと、通知を送るゲートウェイの決まり方"
upstream_path: user-guide/features/kanban-multi-gateway.md
upstream_blob: 4577de8180f74546ad661a81912e07f457ee5bb2
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/kanban-multi-gateway
---

# 複数ゲートウェイでの運用 {#multi-gateway-deployment}

既定では、**1 つのゲートウェイがマシン上のすべてのエージェントを受け持ちます**。writer と reviewer がいる場合でも、サービスを 2 つ用意したり、ディスパッチャーの設定を分けたりする必要はありません。共有のゲートウェイが、受け持つエージェントの仕事を割り振り、通知を届けます。[複数エージェントの構成](/hermes/docs/user-guide/multi-profile-gateways/) を参照してください。

以下のプロセスを分ける手順が当てはまるのは、同じボードに対して独立したゲートウェイをすでに運用している場合だけです。たとえば、以前からの単独のエージェントを使っている場合です。エージェントが複数いるというだけの理由で、共有のゲートウェイにいるエージェントのディスパッチを無効にしないでください。

タスクの購読には、レビューのフィードバックも含まれます。`changes_requested` のレビュー
イベントは、対応が必要な review-BLOCK 通知として届きます。`notify+wake` を使う購読では、
これに加えて、発端となったチャット／スレッド／セッションそのものを起こします。
これにより、コントローラーが既存のカードと現在の実行を確認できます。`notify` は
通知だけ、`wake` は起こすだけのままです。レビューのフィードバックによってタスクが作成、
ブロック解除、再キュー投入されたり、その他の形で変更されたりすることはありません。

## ディスパッチャーは 1 つだけにする {#single-dispatcher-posture}

kanban のディスパッチャーを持つのは、1 つのゲートウェイだけです。そのゲートウェイは
`kanban.dispatch_in_gateway: true`（既定値）のままにし、ほかのゲートウェイはすべて
`false` に設定します。

**なぜ重要か:** ディスパッチの担当を 1 つに絞ることで、複数のゲートウェイが同じ作業を
奪い合って起動する事態を防ぎます。一方、通知の配信はエージェントごとに担当します。
各ゲートウェイは、自分がプラットフォームアダプターを抱えているエージェントの購読だけを
ポーリングします。イベントを原子的に確保する仕組みがあるため、監視プロセスが複数あっても
二重に配信されることはありません。

## 設定 {#configuration}

ディスパッチを担当するゲートウェイ（通常は `default` エージェント）では、変更は
不要です。ほかの独立したゲートウェイでは、それぞれの `config.yaml` に次を追加します。

```yaml
kanban:
  dispatch_in_gateway: false
```

または、環境変数 `HERMES_KANBAN_DISPATCH_IN_GATEWAY=false` を設定します。

## 各ゲートウェイの役割 {#what-each-gateway-does}

| ゲートウェイの役割 | dispatch_in_gateway | 購読中のボード DB を開くか | ディスパッチャー | 通知 |
|---|---|---|---|---|
| default（ディスパッチロックの所有者として確定したもの） | true（既定値） | はい | はい | 自分が担当するエージェント + 担当情報が記録されていない旧形式の購読 |
| writer、admin、coder など | false | はい（そのエージェントに購読がある場合） | いいえ | そのゲートウェイが担当するエージェント |

ディスパッチを担当しないゲートウェイも、自分のプラットフォームアダプター
（Telegram、Discord など）向けのメッセージは配信します。タスクのディスパッチは行わず、
自分のエージェントが担当する購読が 1 件もないボードは読み飛ばします。
