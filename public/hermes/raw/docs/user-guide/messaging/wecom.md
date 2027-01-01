---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "WeCom（企業微信）"
description: "WeCom は Hermes 本体から Hermes Labs の wecom プラグインへ移りました"
upstream_path: user-guide/messaging/wecom.md
upstream_blob: 2312dda0c0e6af5325d6028f446b84e0bbfd728c
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/wecom
---

# WeCom（企業微信） {#wecom-enterprise-wechat}

:::warning Hermes Labs プラグイン
WeCom は現在 Hermes Labs のプラグインです。Nous Research が開発したものですが、サポート対象外で、今後もメンテナンスされない可能性が高いです。コミュニティからの修正は歓迎します。
:::

[WeCom](https://work.weixin.qq.com/)（企業微信）のゲートウェイ機能は、Hermes 本体には含まれなくなりました。現在は Hermes Labs の `wecom` プラグインとして [NousResearch/hermes-labs-plugins](https://github.com/NousResearch/hermes-labs-plugins/tree/main/wecom) で配布されており、詳しいセットアップ手順もそちらに載っています。このプラグイン 1 つで WeCom の 2 つの方式に対応します。AI Bot の WebSocket ゲートウェイ（このページ）と、[自作アプリのコールバック](/hermes/docs/user-guide/messaging/wecom-callback/)です。

## インストール {#install}

```bash
hermes plugins install wecom
```

プラグインを有効にするか聞かれたら「はい」と答えてください（または `--enable` を付けて実行します）。プラグインはエージェントごとにインストールされます。別のエージェントに入れる場合は `hermes -p <profile> plugins install wecom` を使います。インストール後はゲートウェイを再起動すると、WeCom で使えるようになります。

名前はすべてこれまでと同じです。`WECOM_*` 環境変数（`WECOM_BOT_ID`、`WECOM_SECRET`、`WECOM_WEBSOCKET_URL`、`WECOM_ALLOWED_USERS`、`WECOM_HOME_CHANNEL`、`WECOM_DM_POLICY`、`WECOM_GROUP_POLICY` など）、`config.yaml` の `platforms.wecom` ブロック（`extra.bot_id`、`extra.secret`、`dm_policy`、`group_policy`、`allow_from`、`groups` など）、そしてツールセット名の `hermes-wecom` も変わりません。

:::info WeCom が同梱されていたリリースからアップグレードする場合
`config.yaml` が移行前に作られたエージェントでは、何もする必要はありません。そうしたエージェントのうち、すでに WeCom を使っていたもの（`.env` に `WECOM_BOT_ID` と `WECOM_SECRET` がある、または `config.yaml` に `platforms.wecom.extra.bot_id` がある）には、`hermes update` を実行したとき、またはそのエージェントを初めて動かしたとき（CLI かゲートウェイの起動時。`security.allow_lazy_installs` の設定に従います）に、カタログからプラグインが自動でインストールされます。失敗した場合は間隔を空けて再試行され、`hermes update` では毎回再試行されます。この処理はエージェントごとに 1 回だけです。後でプラグインを削除した場合（`hermes plugins remove wecom`）、削除されたままになります。

アップグレード後に WeCom を設定したエージェント（認証情報を設定した場合も、`enabled: true` だけを設定した場合も）には、何もインストールされません。Hermes Labs のコードは利用者が求めたときにしかインストールされないため、エージェントとゲートウェイは `hermes plugins install wecom` を案内する 1 行のメッセージを表示します。このコマンドを実行し、プラグインを有効にするか聞かれたら「はい」と答えてください（既定は「いいえ」です。後から `hermes plugins enable wecom` で有効にできます）。ダッシュボードと Desktop の Channels ページでは、追加できるプラットフォームの一覧に Hermes Labs のプラットフォームは表示されません。ただし、プラグインを有効にして読み込まれれば WeCom が表示され、ほかのチャンネルと同じように設定できます。

「移行前」とは、エージェントの `config.yaml` に記録されたスキーマ番号（`_config_version`）が 55 未満であるか、55 に上がった時点で WeCom の利用が記録されていたことを指します。WeCom の設定が `.env` にしかなく、番号の記録された `config.yaml` がないエージェントは、新規セットアップのように見えます。この場合、アップグレード前にそのエージェントのゲートウェイで WeCom が動いていたことがゲートウェイ自身の記録からわかれば、プラグインがインストールされます。その記録がなければ、代わりにコマンドが案内されるので、`hermes plugins install wecom` を実行すればインストールできます。

例外が 1 つあります。`plugins.isolation: host` を設定しているエージェントは、カタログのプラグインをプラグインホストに読み込みますが、そこではプラットフォームアダプターを動かせません。プラグインはインストールされますが、そのエージェントがプラグインを同じプロセス内で読み込むようになるまで、WeCom は無効のままです。変更すべき設定は、アップグレード時の通知に表示されます。
:::
