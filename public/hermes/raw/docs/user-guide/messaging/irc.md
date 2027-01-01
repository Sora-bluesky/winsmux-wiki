---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "IRC"
description: "IRC は Hermes 本体から切り離され、Hermes Labs プラグインの irc に移りました"
upstream_path: user-guide/messaging/irc.md
upstream_blob: de24f59567f7778f960fe7deb6a8aae9a2c9930b
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/irc
---

# IRC {#irc}

:::warning Hermes Labs プラグイン
IRC は Hermes Labs プラグインになりました。Nous Research が開発したものですが、サポートの対象外で、今後はおそらく保守されません。コミュニティからの修正は歓迎します。
:::

Hermes は IRC サーバーに接続し、チャンネル（またはプライベートメッセージ）とエージェントのあいだでメッセージを中継します。この機能はもう Hermes 本体には含まれていません。[NousResearch/hermes-labs-plugins](https://github.com/NousResearch/hermes-labs-plugins/tree/main/irc) の `irc` プラグインとして提供されており、詳しい設定手順もそこにあります。自分で用意した IRC サーバーか、AI クライアントを許可しているネットワークを使ってください。[Libera.Chat は許可していません](https://libera.chat/news/bot-policy-update)。

## インストール {#install}

```bash
hermes plugins install irc
```

プラグインを有効にするか尋ねられたら yes と答えてください（または `--enable` を付けて実行します）。プラグインはエージェントごとにインストールされます。別のエージェントに入れるときは `hermes -p <profile> plugins install irc` を使います。

名前はどれも以前のままです。`IRC_*` 環境変数（`IRC_SERVER`、`IRC_CHANNEL`、`IRC_ALLOWED_USERS`、`IRC_HOME_CHANNEL` など）、`config.yaml` の `platforms.irc` ブロック、cron と `hermes send` で使うプラットフォーム名 `irc`、ツールセット `hermes-irc` は、いずれも変わりません。

:::info IRC を同梱していたリリースからのアップグレード
`config.yaml` が移行前のものであるエージェントでは、何もする必要はありません。そのうち、すでに IRC を使っていたエージェント（`.env` に `IRC_SERVER` と `IRC_CHANNEL` があるか、`config.yaml` で `platforms.irc` が有効になっているもの）には、`hermes update` の実行時、またはエージェントの初回実行時（CLI またはゲートウェイの起動時。`security.allow_lazy_installs` の設定に従います）に、カタログからプラグインが自動でインストールされます。失敗した場合は間隔を空けながら再試行され、`hermes update` は毎回必ず再試行します。この処理はエージェントごとに 1 回だけです。あとでプラグインを削除した場合（`hermes plugins remove irc`）は、削除されたままになります。

アップグレード後に IRC を設定したエージェントには、何もインストールされません。Hermes Labs のコードは利用者が求めたときにだけインストールされるため、エージェントとゲートウェイは `hermes plugins install irc` を案内する 1 行を表示します。ダッシュボードと Desktop の Channels ページでは、追加できるプラットフォームの一覧に Hermes Labs のプラットフォームは出てきません。ただし、プラグインが有効になって読み込まれると IRC もそこに表示され、ほかのチャンネルと同じように設定できます。

「移行前のもの」とは、エージェントの `config.yaml` に記録されたスキーマ番号（`_config_version`）が 68 未満であるか、68 になった時点で IRC の利用が記録されていたことを指します。IRC の設定が `.env` にしかなく、番号の記録された `config.yaml` もないエージェントは、新規の設定と見分けがつきません。この場合、アップグレード前にゲートウェイが IRC を動かしていたことがゲートウェイ自身の記録からわかれば、プラグインがインストールされます。その記録がなければ代わりにコマンドが案内されるので、`hermes plugins install irc` を実行すればインストールできます。

例外が 1 つあります。`plugins.isolation: host` を設定しているエージェントは、カタログのプラグインをプラグインホストに読み込みますが、そこではプラットフォームアダプターを動かせません。プラグインはインストールされるものの、そのエージェントがプラグインを同じプロセス内に読み込むようになるまで、IRC は無効のままです。変更すべき設定はアップグレード時の通知に示されます。
:::

## アクセス制御 {#access-control}

既定では、`allowed_users`（または `IRC_ALLOWED_USERS`）に挙げたニックだけがボットに話しかけられます。この一覧を空にした**うえで** `IRC_ALLOW_ALL_USERS=true` を設定すると、チャンネルにいる誰もが Hermes と会話できます。試すときには便利ですが、ネットワークが NickServ を強制していないかぎり IRC のニックは本人確認されないため、公開ネットワークではおすすめしません。

同じことは許可や権限の一覧にも当てはまります。`allowed_users` と [`approvals.approvers`](/hermes/docs/user-guide/security/#who-can-answer-an-approval-in-a-shared-chat-approvalsapprovers) が照合するのは送信者のニックだけで、ユーザー名もホストもサービスのアカウントも見ません。一覧に載せたニックで本人を特定できるのは、ニックの登録を強制しているネットワークだけです。強制していないネットワークでは、持ち主がオフラインのあいだに誰でもそのニックを名乗ることができ、Hermes はその人を本人として扱います。そのようなネットワークでは、サーバーのパスワードを設定するなどして、サーバーに接続できる人を制限してください。ボットはプライベートメッセージにも応答するため、チャンネルを招待制にするだけでは不十分です。

管理者の一覧である `allow_admin_from`（プライベートメッセージ）と `group_allow_admin_from`（チャンネル）にも同じ限界があり、しかも影響はより大きくなります。管理者の一覧に載っているニックの送信者は、すべての[スラッシュコマンド](/hermes/docs/reference/slash-commands/#permissions-and-adminuser-split)を実行でき、`approvals.approvers` を絞り込んでいる場合でも承認に回答できるからです。管理者の一覧と `approvals.approvers` には、本人が使っているとおりの大文字・小文字でニックを書いてください。`allowed_users` と違い、これらの一覧は大文字と小文字を区別します。
