---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Feishu / Lark"
description: "Feishu / Lark は Hermes 本体から公式の feishu プラグインへ移りました"
upstream_path: user-guide/messaging/feishu.md
upstream_blob: 7ff48091e0ef3539c1dd7161adc40ffc0344e08c
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/feishu
---

# Feishu / Lark {#feishu-lark}

[Feishu / Lark](https://open.feishu.cn/) のゲートウェイ機能と、ドキュメントのコメントを扱うツール（`feishu_doc_read`、`feishu_drive_list_comments`、`feishu_drive_list_comment_replies`、`feishu_drive_reply_comment`、`feishu_drive_add_comment`）は、Hermes 本体には含まれなくなりました。現在は [NousResearch/hermes-official-plugins](https://github.com/NousResearch/hermes-official-plugins/tree/main/feishu) にある公式の `feishu` プラグインとして提供されています。WebSocket モードと webhook モード、QR コードを使った初期設定、グループのポリシー、ドキュメントのコメント、会議の招待など、設定手順の詳細はすべてそちらにまとまっています。

## インストール {#install}

すでに Feishu を使っていたプロファイルには、アップグレード時に `feishu` プラグインが自動でインストールされます（下記参照）。それ以外の場合は、次のコマンドでプラグインをインストールしてください。`hermes gateway setup` で Feishu / Lark を選んでも、自動でインストールされます。

```bash
hermes plugins install feishu
```

プラグインはプロファイルごとにインストールされます。別のプロファイルに入れたいときは `hermes -p <profile> plugins install feishu` を実行してください。プラグインは、`FEISHU_APP_ID` と `FEISHU_APP_SECRET`（または `platforms.feishu` の下の `app_id` / `app_secret`）が設定されるまでは何もしません。それまではゲートウェイが Feishu 用のアダプターを起動せず、`feishu_doc` / `feishu_drive` のツールもモデルには提示されません。認証情報がそろうと、次のセッションからツールが使えるようになります。設定が済んだら、ゲートウェイを再起動して Feishu を利用できる状態にしてください。

名前はどれも変わりません。`FEISHU_*` の環境変数（`FEISHU_APP_ID`、`FEISHU_APP_SECRET`、`FEISHU_DOMAIN`、`FEISHU_CONNECTION_MODE`、`FEISHU_ENCRYPT_KEY`、`FEISHU_VERIFICATION_TOKEN`、`FEISHU_HOME_CHANNEL` など）、`config.yaml` 内の `platforms.feishu` ブロック、`feishu_comment_rules.json`、`feishu_doc` / `feishu_drive` のツールセット、そして各ツール名も以前のままです。

:::info Feishu / Lark が同梱されていたリリースからアップグレードする場合
特に作業は必要ありません。すでに Feishu を使っていたプロファイルには、カタログからプラグインが自動でインストールされます。対象になるのは、`.env` に `FEISHU_APP_ID` と `FEISHU_APP_SECRET` があるプロファイル、`config.yaml` で `platforms.feishu` が有効か `app_id` が書かれているプロファイル、または別のプラットフォーム向けに `feishu_doc` / `feishu_drive` / `hermes-feishu` のツールセットを指定しているプロファイルです。インストールは `hermes update` の実行時か、そのプロファイルを初めて起動したとき（エージェントまたはゲートウェイの起動時。`security.allow_lazy_installs` の設定に従います）に行われます。失敗した場合は間隔を空けて再試行され、`hermes update` では毎回再試行されます。どちらの場合も、インストールはプロファイルごとに一度だけです。あとでプラグインを削除した場合（`hermes plugins remove feishu`）は、削除したままになります。

例外がひとつあります。`plugins.isolation: host` を設定しているプロファイルでは、カタログのプラグインがプラグインホスト上で読み込まれますが、そこではプラットフォームのアダプターを動かせません。プラグイン自体はインストールされますが、そのプロファイルがプラグインを同じプロセス内で読み込む設定に変わるまで、Feishu は無効のままです。このことはアップグレード時のお知らせにも表示されます。
:::
