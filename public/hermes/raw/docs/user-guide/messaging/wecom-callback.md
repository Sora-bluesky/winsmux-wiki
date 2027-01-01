---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "WeCom コールバック（自社開発アプリ）"
description: "WeCom のコールバックモードは Hermes 本体から wecom Hermes Labs プラグインへ移りました"
upstream_path: user-guide/messaging/wecom-callback.md
upstream_blob: d70099fdb5937110a08a15189d69f31657624d55
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/wecom-callback
---

# WeCom コールバック（自社開発アプリ） {#wecom-callback-self-built-app}

:::warning Hermes Labs プラグイン
WeCom は現在 Hermes Labs プラグインになっています。Nous Research が開発したものですが、サポート対象外で、今後もメンテナンスされない可能性が高いです。コミュニティからの修正は歓迎します。
:::

WeCom（企業向け WeChat）の自社開発アプリ用コールバックプラットフォーム（`wecom_callback`）は、Hermes 本体には含まれなくなりました。現在は [NousResearch/hermes-labs-plugins](https://github.com/NousResearch/hermes-labs-plugins/tree/main/wecom) にある `wecom` Hermes Labs プラグインに、[WeCom AI Bot](/hermes/docs/user-guide/messaging/wecom/) モードと一緒に収録されています。詳しいセットアップ手順はプラグイン側のガイドにまとめられています。

## インストール {#install}

```bash
hermes plugins install wecom
```

プラグインを有効にするか聞かれたら「はい」と答えてください（または `--enable` を付けて実行します）。プラグインはエージェントごとにインストールされます。別のエージェントに入れる場合は `hermes -p <profile> plugins install wecom` を使います。インストール後はゲートウェイを再起動すると、このプラグインのプラットフォームが使えるようになります。

名前はすべてこれまでと同じです。`WECOM_CALLBACK_*` 環境変数（`WECOM_CALLBACK_CORP_ID`、`WECOM_CALLBACK_CORP_SECRET`、`WECOM_CALLBACK_AGENT_ID`、`WECOM_CALLBACK_TOKEN`、`WECOM_CALLBACK_ENCODING_AES_KEY`、`WECOM_CALLBACK_HOST`、`WECOM_CALLBACK_PORT`、`WECOM_CALLBACK_ALLOWED_USERS` など）、`config.yaml` の `platforms.wecom_callback` ブロック（`extra.corp_id`、複数企業へのルーティング用の `extra.apps`、`extra.port` など）、そして `hermes-wecom-callback` ツールセット名も変わりません。コールバックの待ち受けポートも、これまでどおり既定で 8645 です。

:::info WeCom が同梱されていたリリースからアップグレードする場合
移行前の `config.yaml` を使っているエージェントでは、特に作業は必要ありません。すでに WeCom のコールバックモードを使っていたエージェント（`.env` に `WECOM_CALLBACK_CORP_ID` と `WECOM_CALLBACK_CORP_SECRET` がある、または `config.yaml` に `platforms.wecom_callback.extra.corp_id` / `extra.apps` がある）には、`hermes update` を実行したとき、またはそのエージェントを初めて実行したとき（CLI かゲートウェイの起動時。`security.allow_lazy_installs` の設定に従います）に、カタログからプラグインが自動でインストールされます。両方のモードを使っているエージェントでも、プラグインのインストールは 1 回だけです。インストールに失敗した場合は、間隔を空けて再試行されます。`hermes update` では毎回再試行されます。あとでプラグインを削除した場合（`hermes plugins remove wecom`）は、削除されたままになります。

アップグレード後に WeCom を設定したエージェント（認証情報を設定した場合や、`enabled: true` だけを設定した場合）には、何もインストールされません。Hermes Labs のコードは利用者が求めたときにだけインストールされるため、エージェントとゲートウェイは `hermes plugins install wecom` を案内する 1 行のメッセージを表示します。このコマンドを実行し、プラグインを有効にするか聞かれたら「はい」と答えてください（既定は「いいえ」です。あとから `hermes plugins enable wecom` で有効にすることもできます）。ダッシュボードと Desktop の Channels ページでは、追加できるプラットフォームの一覧に Hermes Labs のプラットフォームは表示されません。ただし、プラグインを有効にして読み込まれると WeCom が表示され、ほかのチャンネルと同じように設定できます。

「移行前」とは、エージェントの `config.yaml` に 55 未満のスキーマ番号（`_config_version`）が記録されている場合、または 55 に上がった時点で WeCom の利用が記録されていた場合を指します。WeCom の設定が `.env` にしかなく、番号の記録された `config.yaml` がないエージェントは、新規セットアップのように見えます。この場合、アップグレード前にそのエージェントのゲートウェイで WeCom が動いていたことがゲートウェイ自身の記録からわかれば、プラグインがインストールされます。その記録がなければ、自動インストールの代わりにコマンドが案内されるので、`hermes plugins install wecom` を実行すればインストールできます。

例外が 1 つあります。`plugins.isolation: host` を設定しているエージェントは、カタログのプラグインをプラグインホストに読み込みますが、そこではプラットフォームアダプターが動作しません。プラグイン自体はインストールされますが、そのエージェントがプラグインを同じプロセス内で読み込むようになるまで、WeCom は無効のままです。変更が必要な設定の名前は、アップグレード時の通知に表示されます。
:::
