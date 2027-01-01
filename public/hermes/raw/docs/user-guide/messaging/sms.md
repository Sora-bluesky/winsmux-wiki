---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "SMS（Twilio）"
description: "SMS（Twilio）は Hermes 本体から切り離され、Hermes Labs の sms プラグインになりました"
upstream_path: user-guide/messaging/sms.md
upstream_blob: a640228d497935ebb7257644f729d67172cab58a
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/sms
---

# SMS（Twilio） {#sms-twilio}

:::warning Hermes Labs プラグイン
SMS（Twilio）は Hermes Labs のプラグインになりました。Nous Research が作ったものですが、サポートの対象外で、今後は保守されない可能性が高いです。コミュニティからの修正は歓迎します。
:::

Hermes は、自分の [Twilio](https://www.twilio.com/) 番号に届いたショートメッセージに返事ができます。受信には署名付きの webhook を、返信には Twilio の REST API を使います。この機能は Hermes 本体には含まれなくなり、[NousResearch/hermes-labs-plugins](https://github.com/NousResearch/hermes-labs-plugins/tree/main/sms) の `sms` プラグインとして提供されています。詳しい設定手順もそちらにあります。

## インストール {#install}

```bash
hermes plugins install sms
```

プラグインを有効にするか聞かれたら、yes と答えます（または `--enable` を付けて実行します）。プラグインはエージェントごとにインストールされます。別のエージェントに入れるときは `hermes -p <profile> plugins install sms` を使ってください。

名前はどれも以前のままです。環境変数の `TWILIO_*` と `SMS_*`（`TWILIO_ACCOUNT_SID`、`TWILIO_AUTH_TOKEN`、`TWILIO_PHONE_NUMBER`、`SMS_WEBHOOK_URL`、`SMS_ALLOWED_USERS`、`SMS_HOME_CHANNEL` など）、`config.yaml` の `platforms.sms` ブロック、cron と `hermes send` で使うプラットフォーム名 `sms`、ツールセット `hermes-sms` は、いずれも変わりません。任意で追加できる[電話スキル](/hermes/docs/reference/skills-catalog/)も、引き続き同じ `TWILIO_*` の認証情報を共有します。こちらにはプラグインは必要ありません。

:::info SMS（Twilio）を同梱していたリリースからアップグレードする場合
`config.yaml` が切り離し前のものであるエージェントでは、何もする必要はありません。そのうち、すでに SMS（Twilio）を使っていたエージェント（`.env` に `TWILIO_ACCOUNT_SID`、`TWILIO_AUTH_TOKEN`、`TWILIO_PHONE_NUMBER` があるか、`config.yaml` で `platforms.sms` が有効になっているもの）には、プラグインがカタログから自動でインストールされます。インストールされるのは、`hermes update` の実行時か、エージェントが最初に動いたとき（CLI またはゲートウェイの起動時。`security.allow_lazy_installs` の設定に従います）です。失敗した場合は間隔を空けながら再試行され、`hermes update` では必ず再試行されます。この処理はエージェントごとに 1 回だけです。あとからプラグインを削除した場合（`hermes plugins remove sms`）は、削除されたままになります。

アップグレード後に SMS（Twilio）を設定したエージェントには、何も自動ではインストールされません。Hermes Labs のコードは利用者が求めたときにだけインストールされるため、エージェントとゲートウェイは `hermes plugins install sms` を案内する 1 行を表示します。ダッシュボードとデスクトップ版の Channels ページでは、追加できるプラットフォームの一覧に Hermes Labs のものは出てきません。ただし、プラグインを有効にして読み込まれたあとは SMS（Twilio）もそこに表示され、ほかのチャンネルと同じように設定できます。

「切り離し前のもの」とは、エージェントの `config.yaml` に記録されたスキーマ番号（`_config_version`）が 66 より小さいか、66 になった時点で SMS（Twilio）の利用が記録されていたことを指します。SMS（Twilio）の設定が `.env` にしかなく、`config.yaml` にスキーマ番号の記録がないエージェントは、新規の設定のように見えます。この場合、アップグレード前にそのゲートウェイで SMS（Twilio）が動いていたことがゲートウェイ自身の記録からわかれば、プラグインがインストールされます。その記録がなければ、代わりにコマンドが案内されるので、`hermes plugins install sms` を実行すればインストールできます。

例外が 1 つあります。`plugins.isolation: host` を設定しているエージェントは、カタログのプラグインをプラグインホストで読み込みますが、そこではプラットフォームアダプターが動作しません。プラグインはインストールされますが、そのエージェントがプラグインを同じプロセス内で読み込むようになるまで、SMS（Twilio）は無効のままです。変更が必要な設定の名前は、アップグレード時の通知に表示されます。
:::
