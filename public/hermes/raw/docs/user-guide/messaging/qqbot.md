---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "QQ Bot"
description: "QQ Bot は Hermes 本体から公式の qqbot プラグインへ移行し、標準でインストールされます"
upstream_path: user-guide/messaging/qqbot.md
upstream_blob: 210c94cd89d86c4537c0cb6598c159b3cbaf4642
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/qqbot
---

# QQ Bot {#qq-bot}

[QQ Bot](https://q.qq.com) のゲートウェイプラットフォーム（公式 QQ Bot API v2：C2C、グループでの @メンション、ギルドとダイレクトメッセージ、音声の文字起こし）は、Hermes 本体には含まれなくなりました。現在は Nous Research がメンテナンスする公式の `qqbot` プラグインとして [NousResearch/hermes-official-plugins](https://github.com/NousResearch/hermes-official-plugins/tree/main/qqbot) で提供されており、詳しいセットアップ手順もそちらに載っています。

## インストール {#install}

特に作業は必要ありません。`qqbot` プラグインはすべての Hermes ホームに自動でインストールされ、`QQ_APP_ID` と `QQ_CLIENT_SECRET` が設定されるまでは待機状態のままです。再インストールしたい場合（たとえば `hermes plugins remove qqbot` で削除したあと）は、次のコマンドを実行します。

```bash
hermes plugins install qqbot
```

プラグインはプロファイルごとにインストールされます。別のプロファイルに入れるには `hermes -p <profile> plugins install qqbot` を使ってください。インストール後はゲートウェイを再起動すると、このプラットフォームが使えるようになります。

名前はすべて従来どおりです。`QQ_*` / `QQBOT_*` 環境変数（`QQ_APP_ID`、`QQ_CLIENT_SECRET`、`QQ_ALLOWED_USERS`、`QQBOT_HOME_CHANNEL` など）、`config.yaml` 内の `platforms.qqbot` ブロック、`qqbot` というプラットフォーム名、そして `hermes-qqbot` ツールセット（プラグインがプラットフォームを登録すると、再び参照できるようになります）も変わりません。

:::info QQ Bot が同梱されていたリリースからアップグレードする場合
特に作業は必要ありません。すでに QQ Bot を使っていたプロファイル（`.env` に `QQ_APP_ID` と `QQ_CLIENT_SECRET` がある、`platforms.qqbot.extra` に `app_id` と `client_secret` がある、`config.yaml` で `platforms.qqbot` が有効になっている、または別のプラットフォームに `hermes-qqbot` ツールセットが指定されている、のいずれか）には、`hermes update` の実行時か、そのプロファイルを初めて起動したとき（エージェントまたはゲートウェイの起動時。`security.allow_lazy_installs` の設定に従います）に、カタログからプラグインが自動でインストールされます。失敗した場合は間隔を空けて再試行され、`hermes update` では毎回再試行されます。いずれの場合も、インストールはプロファイルごとに一度だけです。あとでプラグインを削除した場合（`hermes plugins remove qqbot`）は、削除されたままになります。これは QQ Bot が本体から外れる前に Hermes が標準でインストールしていた待機状態のプラグインも同様です。それを削除していた場合、アップデート後の QQ Bot は無効になり、起動時にその旨と、元に戻すためのコマンド（`hermes plugins install qqbot`）が表示されます。
:::
