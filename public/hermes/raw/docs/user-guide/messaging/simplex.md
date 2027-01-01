---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "SimpleX Chat"
description: "SimpleX Chat は Hermes 本体から離れ、Hermes Labs の simplex プラグインに移りました"
upstream_path: user-guide/messaging/simplex.md
upstream_blob: 35cc05e6c6a2bc95be15bbe2bb2b79b2ae194338
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/simplex
---

# SimpleX Chat {#simplex-chat}

:::warning Hermes Labs のプラグイン
SimpleX Chat は、Hermes Labs のプラグインになりました。Nous Research が作ったものですが、サポートの対象外で、今後は保守されない見込みです。コミュニティからの修正は歓迎します。
:::

[SimpleX Chat](https://simplex.chat/) は、ユーザー ID を持たない、プライバシー重視の分散型メッセンジャーです。Hermes は、手元で動かしている自分の `simplex-chat` の常駐プロセスを通してやり取りします。すでに Hermes 本体の一部ではなく、[NousResearch/hermes-labs-plugins](https://github.com/NousResearch/hermes-labs-plugins/tree/main/simplex) の `simplex` プラグインとして配布されています。詳しい設定手順もそちらにあります。

## インストール {#install}

```bash
hermes plugins install simplex
```

プラグインを有効にするかどうかを聞かれたら、yes と答えます（または `--enable` を付けて実行します）。プラグインはエージェントごとにインストールされます。別のエージェントに入れるときは `hermes -p <profile> plugins install simplex` を使います。

名前はどれもこれまでと同じです。`SIMPLEX_*` の環境変数（`SIMPLEX_WS_URL`、`SIMPLEX_ALLOWED_USERS`、`SIMPLEX_HOME_CHANNEL` など）、`config.yaml` の `platforms.simplex` ブロック、定期実行と `hermes send` で使う `simplex` というプラットフォーム名、`hermes-simplex` ツールセットは、いずれも変わりません。

:::info SimpleX Chat を同梱していたリリースからアップグレードする場合
`config.yaml` が移行前のものであるエージェントでは、何もする必要はありません。そのうち、すでに SimpleX Chat を使っていたエージェント（`.env` に `SIMPLEX_WS_URL` があるか、`config.yaml` で `platforms.simplex` が有効になっているもの）には、`hermes update` を実行したとき、またはそのエージェントが最初に動いたときに、カタログからプラグインが自動でインストールされます（CLI またはゲートウェイの起動時です。`security.allow_lazy_installs` の設定に従います）。失敗した場合は、間隔を空けながら再試行します。`hermes update` は毎回必ず再試行します。この自動インストールはエージェントごとに一度だけです。あとでプラグインを削除した場合（`hermes plugins remove simplex`）は、削除されたままになります。

アップグレード後に SimpleX Chat を設定したエージェントには、何も自動ではインストールされません。Hermes Labs のコードは、利用者が求めたときにだけインストールされるためです。代わりに、エージェントとゲートウェイが `hermes plugins install simplex` を案内する 1 行を表示します。ダッシュボードとデスクトップ版の Channels ページでは、追加できるプラットフォームの一覧に Hermes Labs のものは出てきません。ただし、プラグインが有効になって読み込まれると SimpleX Chat もそこに表示され、ほかのチャンネルと同じように設定できます。

「移行前のもの」とは、エージェントの `config.yaml` に記録されたスキーマの番号（`_config_version`）が 66 より小さいか、66 になった時点で SimpleX Chat の使用が記録されていたことを指します。SimpleX Chat の設定が `.env` にしかなく、番号の記録された `config.yaml` がないエージェントは、新しく設定したもののように見えます。この場合は、アップグレード前にそのゲートウェイが SimpleX Chat を動かしていたことがゲートウェイ自身の記録からわかれば、プラグインがインストールされます。その記録がなければ、代わりにコマンドが案内されるので、`hermes plugins install simplex` を実行すればインストールできます。

例外が 1 つあります。`plugins.isolation: host` を設定しているエージェントは、カタログのプラグインをプラグインホストに読み込みますが、そこではプラットフォームのアダプターが動きません。プラグイン自体はインストールされますが、そのエージェントがプラグインを自身のプロセス内で読み込むようになるまで、SimpleX Chat は無効のままです。変更すべき設定の名前は、アップグレード時のお知らせに表示されます。
:::
