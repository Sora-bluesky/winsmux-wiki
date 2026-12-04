---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "DingTalk"
description: "DingTalk は Hermes 本体から Hermes Labs のプラグイン dingtalk に移行しました"
upstream_path: user-guide/messaging/dingtalk.md
upstream_blob: c6058d8b6d897855ff9b72bb6be2ea1b408044bc
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/dingtalk
---

# DingTalk {#dingtalk}

:::warning Hermes Labs のプラグイン
DingTalk は現在 Hermes Labs のプラグインです。Nous Research が開発したものですが、サポートの対象外で、今後メンテナンスされない可能性が高いです。コミュニティからの修正は歓迎します。
:::

[DingTalk](https://www.dingtalk.com/) のゲートウェイプラットフォーム（Stream Mode ボット、AI Cards、QR コードによるセットアップ）は、Hermes 本体には含まれなくなりました。現在は [NousResearch/hermes-labs-plugins](https://github.com/NousResearch/hermes-labs-plugins/tree/main/dingtalk) の `dingtalk` プラグインとして提供されており、セットアップ手順の詳細もそちらに載っています。

## インストール {#install}

```bash
hermes plugins install dingtalk
```

プラグインを有効にするか尋ねられたら、yes と答えてください（または `--enable` を付けて実行します）。プラグインはプロファイルごとにインストールされます。別のプロファイルに入れる場合は `hermes -p <profile> plugins install dingtalk` を使います。インストール後にゲートウェイを再起動すると、DingTalk が使えるようになります。

名前はすべて従来のままです。`DINGTALK_*` 環境変数（`DINGTALK_CLIENT_ID`、`DINGTALK_CLIENT_SECRET`、`DINGTALK_ALLOWED_USERS`、`DINGTALK_HOME_CHANNEL` など）、`config.yaml` 内の `platforms.dingtalk` ブロック、cron や webhook の配信先として指定する `dingtalk` というプラットフォーム名、そして `hermes-dingtalk` ツールセットも変わりません。

:::info DingTalk が同梱されていたリリースからアップグレードする場合
`config.yaml` が移行前に作られたプロファイルでは、何もする必要はありません。そうしたプロファイルのうち、すでに DingTalk を使っていたもの（`.env` に `DINGTALK_CLIENT_ID` と `DINGTALK_CLIENT_SECRET` がある、または `config.yaml` で `platforms.dingtalk` が有効になっている）には、`hermes update` を実行したとき、またはそのプロファイルを初めて起動したとき（エージェントかゲートウェイの起動時。`security.allow_lazy_installs` の設定に従います）に、カタログからプラグインが自動でインストールされます。失敗した場合は間隔を空けて再試行され、`hermes update` では毎回再試行されます。この自動インストールはプロファイルごとに一度だけです。あとでプラグインを削除した場合（`hermes plugins remove dingtalk`）、再びインストールされることはありません。webhook のみを使うプロファイル（cron の配信に `DINGTALK_WEBHOOK_URL` を使うもの）も、DingTalk を使っているものとして扱われます。

アップグレード後に DingTalk を設定したプロファイルには、何もインストールされません。Hermes Labs のコードは求められたときだけインストールされるため、エージェントとゲートウェイは `hermes plugins install dingtalk` を案内する一行のメッセージを表示します。このコマンドを実行し、プラグインを有効にするか尋ねられたら yes と答えてください（既定は no です。あとから `hermes plugins enable dingtalk` で有効にすることもできます）。ダッシュボードや Desktop の Channels ページでは、追加できるプラットフォームの一覧に Hermes Labs のプラットフォームは表示されません。ただし、プラグインを有効にして読み込まれると DingTalk がそこに表示され、ほかのチャンネルと同じように設定できます。

「移行前」とは、プロファイルの `config.yaml` に記録されたスキーマのバージョン（`_config_version`）が 55 未満であること、またはバージョン 55 になった時点で DingTalk の利用が記録されていたことを指します。DingTalk の設定が `.env` にしかなく、バージョンが記録された `config.yaml` もないプロファイルは、新規セットアップと区別できません。そのため、自動インストールはされず、コマンドが案内されます。アップグレード前にこの方法で DingTalk を使っていた場合は、`hermes plugins install dingtalk` を一度実行してください。
:::
