---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Raft"
description: "Raft は Hermes 本体から切り離され、Hermes Labs プラグイン raft に移りました"
upstream_path: user-guide/messaging/raft.md
upstream_blob: 12b714af3e2c4845032b7ef600526a8bf5f3f86f
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/raft
---

# Raft {#raft}

:::warning Hermes Labs プラグイン
Raft は Hermes Labs プラグインになりました。Nous Research が作成したものですが、サポートの対象外で、今後はおそらくメンテナンスされません。コミュニティからの修正は歓迎します。
:::

Hermes は、外部エージェントとして [Raft](https://raft.build) のワークスペースに参加できます。ローカルのエンドポイントが Raft CLI から「中身のない起動ヒント」を受け取り、エージェントは同じ CLI を使ってメッセージを読み、返信します。この機能は Hermes 本体には含まれなくなりました。現在は [NousResearch/hermes-labs-plugins](https://github.com/NousResearch/hermes-labs-plugins/tree/main/raft) の `raft` プラグインとして提供されており、設定手順の全体もそちらに載っています。

## インストール {#install}

```bash
hermes plugins install raft
```

プラグインを有効にするか尋ねられたら、yes と答えます（または `--enable` を付けて実行します）。プラグインはエージェントごとにインストールされます。別のエージェントに入れるときは `hermes -p <profile> plugins install raft` を使います。

名前はどれもこれまでと同じです。`RAFT_PROFILE`、`config.yaml` の `platforms.raft` ブロック、プラットフォーム名の `raft`、ツールセットの `hermes-raft` は、いずれも変わりません。

:::info Raft を同梱していたリリースからアップグレードする場合
`config.yaml` が移行前のものであるエージェントでは、何もする必要はありません。そのうち、すでに Raft を使っていたエージェント（`.env` に `RAFT_PROFILE` がある、または `config.yaml` で `platforms.raft` が有効になっているもの）には、`hermes update` の実行時、またはエージェントの初回実行時（CLI またはゲートウェイの起動時。`security.allow_lazy_installs` の設定に従います）に、カタログからプラグインが自動でインストールされます。失敗した場合は、間隔を空けながら再試行します。`hermes update` は毎回必ず再試行します。この自動インストールはエージェントごとに一度だけです。あとでプラグインを削除した場合（`hermes plugins remove raft`）は、削除されたままになります。

アップグレード後に Raft を設定したエージェントには、何もインストールされません。Hermes Labs のコードは、利用者が求めたときにだけインストールされるためです。代わりに、エージェントとゲートウェイが `hermes plugins install raft` を案内する1行を表示します。ダッシュボードと Desktop の Channels ページでは、追加できるプラットフォームの一覧に Hermes Labs のプラットフォームは出てきません。ただし、プラグインが有効になって読み込まれると、Raft もそこに表示され、ほかのチャンネルと同じように設定できます。

「移行前のもの」とは、エージェントの `config.yaml` に記録されたスキーマ番号（`_config_version`）が 66 未満であるか、66 になった時点で Raft の使用が記録されていたことを指します。Raft の設定が `.env` にしかなく、番号の記録された `config.yaml` もないエージェントは、新規の設定のように見えます。この場合、アップグレード前にそのゲートウェイが Raft を動かしていたことがゲートウェイ自身の記録からわかれば、プラグインがインストールされます。記録がなければ、代わりにコマンドの案内が表示されるので、`hermes plugins install raft` を実行すればインストールできます。

例外が1つあります。`plugins.isolation: host` を設定しているエージェントは、カタログのプラグインをプラグインホストに読み込みますが、そこではプラットフォームアダプターを実行できません。プラグイン自体はインストールされますが、そのエージェントがプラグインを同じプロセス内で読み込むようになるまで、Raft は無効のままです。どの設定を変更すればよいかは、アップグレード時の通知に示されます。
:::
