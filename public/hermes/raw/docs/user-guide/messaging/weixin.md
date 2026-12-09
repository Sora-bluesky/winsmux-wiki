---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Weixin（WeChat）"
description: "Weixin（個人向け WeChat）は Hermes 本体から公式の weixin プラグインに移り、標準でインストールされます"
upstream_path: user-guide/messaging/weixin.md
upstream_blob: ff73fb511661814c4c2a4c2536154701cb994c49
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging/weixin
---

# Weixin（WeChat） {#weixin-wechat}

Hermes は Tencent の **iLink Bot API** を使って、[WeChat](https://weixin.qq.com/)（微信）の個人アカウントに接続します。これは WeCom（企業向け WeChat）とは別物です。WeCom を使う場合は [WeCom アダプター](/hermes/docs/user-guide/messaging/wecom/)を参照してください。

Weixin のゲートウェイプラットフォームは、もう Hermes 本体には含まれていません。代わりに、Nous Research が管理する [NousResearch/hermes-official-plugins](https://github.com/NousResearch/hermes-official-plugins/tree/main/weixin) で公式の `weixin` プラグインとして提供されています。アクセスポリシー、メディア、コンテキストトークン、トラブルシューティングなどの詳しい説明は、プラグインのリポジトリにあります。

## インストール {#install}

特に作業は必要ありません。`weixin` プラグインは、どの Hermes ホームにも自動でインストールされます。再インストールしたい場合（たとえば `hermes plugins remove weixin` で削除した後など）は、次のコマンドを実行します。

```bash
hermes plugins install weixin
```

プラグインはエージェントごとにインストールされます。別のエージェントに入れるには `hermes -p <profile> plugins install weixin` を実行してください。インストール後にゲートウェイを再起動すると、Weixin が使えるようになります。

## セットアップ {#setup}

セットアップの手順はこれまでと変わりません。`hermes gateway setup` を実行して **Weixin** を選び、表示された QR コードを WeChat で読み取ってログインします。iLink の認証情報は、ウィザードが `.env` に保存します。

名前もすべてこれまでどおりです。`WEIXIN_*` 環境変数（`WEIXIN_ACCOUNT_ID`、`WEIXIN_TOKEN`、`WEIXIN_BASE_URL`、`WEIXIN_DM_POLICY`、`WEIXIN_HOME_CHANNEL` など）、`config.yaml` 内の `platforms.weixin` ブロック、Hermes ホームの `weixin/accounts/` に保存されたアカウント、そして `hermes-weixin` ツールセットは、どれも変更ありません。

:::info Weixin が同梱されていたリリースからアップグレードする場合
特に作業は必要ありません。`hermes update` を実行するか、各エージェントを初めて起動したときに、カタログからプラグインが自動でインストールされます。既存の認証情報、アクセスポリシー、ホームチャンネルはそのまま使えます。
:::
