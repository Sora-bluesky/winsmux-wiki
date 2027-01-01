---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "メッセージングゲートウェイ"
description: "Telegram・Discord・Slack・WhatsApp・Signal・SMS・メール・Home Assistant・Mattermost・Matrix・DingTalk・Yuanbao・Microsoft Teams・LINE・Raft・Webhook から、あるいは API サーバー経由で OpenAI 互換のフロントエンドから Hermes と会話する。構成と設定の全体像"
upstream_path: user-guide/messaging/index.md
upstream_blob: 12d1cc2d406d472895655e5921e36afbf9f12601
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/messaging
---

# メッセージングゲートウェイ {#messaging-gateway}

Telegram、Discord、Slack、WhatsApp、Signal、SMS、メール、Home Assistant、Mattermost、Matrix、DingTalk、Feishu/Lark、WeCom、Weixin、BlueBubbles（iMessage）、QQ、Yuanbao、Microsoft Teams、LINE、ntfy、そしてブラウザから Hermes と会話できます。ゲートウェイは 1 つのバックグラウンドプロセスで、設定したすべてのプラットフォームに接続し、セッションを管理し、cron ジョブを実行し、音声メッセージを届けます。

CLI のマイク入力モード、メッセージングでの音声返信、Discord のボイスチャンネルでの会話まで含めた音声機能の全体像は、[音声モード](/hermes/docs/user-guide/features/voice-mode/)と[Hermes で音声モードを使う](/hermes/docs/guides/use-voice-mode-with-hermes/)をご覧ください。

:::tip
ボットにはモデルのプロバイダーとツールのプロバイダー（TTS、Web）の両方が必要です。[Nous Portal](/hermes/docs/integrations/nous-portal/) のサブスクリプションなら、それらがまとめて付いてきます。
:::

:::note Hermes Desktop をつなぐ
ローカルでは、Hermes Desktop はこのエージェントのゲートウェイを起動するか、すでに動いているものに加わります（`hermes gateway ensure`）。メッセージングのチャンネルが使うのと同じゲートウェイです。**Remote gateway** の接続はこれとは別物です。こちらに入れるのは、別のマシンで自分で動かしている `hermes serve` バックエンドの URL で、メッセージングのプラットフォームの設定ではありません。詳しくは[リモートのバックエンドに接続する](/hermes/docs/user-guide/desktop/#connecting-to-a-remote-backend)をご覧ください。その場合でも Desktop には、以下で説明するとおり、選択中のエージェントのメッセージングの状態が表示されます。
:::

## Desktop とダッシュボードでのメッセージング状態 {#messaging-status-in-desktop-and-the-dashboard}

メッセージングの状態は、選択中のマシンの選択中のエージェントに属します。`hermes gateway setup` で保存した
認証情報があれば、`config.yaml` に `platforms` の項目がなくても、認証情報ベースの
プラットフォームを有効にできます。ただし `platforms.<name>.enabled: false` を明示していれば
無効のままです。別のエージェントがサーバープロセスの認証情報を引き継ぐことはありません。
必須の認証情報フィールドを持たないプラットフォームは、その一覧が空だからといって
有効になるわけではありません。

サーバー自身のエージェントを明示的に指定した場合（既定エージェントのサーバーに対する
`profile=default` など）は、指定なしで問い合わせたときと同じ状態が返ります。**Saved** は
認証情報が保存されていることを意味するだけで、メッセージングゲートウェイが動いているとか、
プラットフォームに接続できているという意味ではありません。有効なプラットフォームが
**Messaging gateway stopped** と表示されるのは正しい挙動です。

## プラットフォーム比較 {#platform-comparison}

| プラットフォーム | 音声 | 画像 | ファイル | スレッド | リアクション | 入力中表示 | 逐次表示 |
|----------|:-----:|:------:|:-----:|:-------:|:---------:|:------:|:---------:|
| Telegram | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Discord | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Slack | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Google Chat | — | ✅ | ✅ | ✅ | — | ✅ | ✅ |
| WhatsApp | — | ✅ | ✅ | — | — | ✅ | ✅ |
| WhatsApp Cloud API | ✅ | ✅ | ✅ | — | — | ✅ | — |
| Signal | — | ✅ | ✅ | — | — | ✅ | — |
| SMS（Labs プラグイン） | — | — | — | — | — | — | — |
| メール | — | ✅ | ✅ | ✅ | — | — | — |
| Home Assistant（プラグイン） | — | — | — | — | — | — | — |
| Mattermost | ✅ | ✅ | ✅ | ✅ | — | ✅ | ✅ |
| Matrix | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| DingTalk（Labs プラグイン） | — | ✅ | ✅ | — | ✅ | — | ✅ |
| Feishu/Lark（プラグイン） | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| WeCom（Labs プラグイン） | ✅ | ✅ | ✅ | — | — | — | — |
| WeCom Callback（Labs プラグイン） | — | — | — | — | — | — | — |
| Weixin（プラグイン） | ✅ | ✅ | ✅ | — | — | ✅ | — |
| BlueBubbles | — | ✅ | ✅ | — | ✅ | ✅ | — |
| Photon (iMessage) | ✅ | ✅ | ✅ | — | ✅ | ✅ | — |
| QQ（プラグイン） | ✅ | ✅ | ✅ | — | — | ✅ | — |
| Yuanbao（Labs プラグイン） | ✅ | ✅ | ✅ | — | — | ✅ | ✅ |
| Microsoft Teams | — | ✅ | — | ✅ | — | ✅ | — |
| LINE | — | ✅ | ✅ | — | — | ✅ | — |
| ntfy | — | — | — | — | — | — | — |
| Raft（Labs プラグイン） | — | — | — | — | — | — | — |
| IRC（Labs プラグイン） | — | — | — | — | — | — | — |
| Buzz | — | ✅ | — | ✅ | — | — | — |
| SimpleX（Labs プラグイン） | ✅ | ✅ | ✅ | — | — | ✅ | — |
| A2A（エージェント間） | — | — | — | — | — | — | — |

**音声** = TTS による音声返信、または音声メッセージの文字起こし。**画像** = 画像の送受信。**ファイル** = 添付ファイルの送受信。**スレッド** = スレッド形式の会話。**リアクション** = メッセージへの絵文字リアクション。**入力中表示** = 処理中に出る入力中インジケーター。**逐次表示** = メッセージを編集しながら少しずつ更新していく表示。

:::note Hermes Relay
[Hermes Relay](/hermes/docs/user-guide/messaging/relay/)（実験的）は、それ自体がチャットのプラットフォームではありません。プラットフォームの認証情報を外部のコネクターに持たせたうえで、Discord・Telegram・Slack・WhatsApp などを前面で束ねるコネクターの仕組みです。対応できること（メディア、ネイティブの承認や確認のプロンプト、リアクション、スレッド、入力中表示、逐次表示）は上の表で固定されるのではなく、接続時のハンドシェイクでコネクターごとに取り決められます。
:::

## 構成 {#architecture}

```mermaid
flowchart TB
    subgraph Gateway["Hermes Gateway"]
        subgraph Adapters["Platform adapters"]
            tg[Telegram]
            dc[Discord]
            wa[WhatsApp]
            sl[Slack]
            gc[Google Chat]
            sig[Signal]
            sms["SMS (plugin)"]
            em[Email]
            ha[Home Assistant]
            mm[Mattermost]
            mx[Matrix]
            dt["DingTalk (plugin)"]
    fs["Feishu/Lark (plugin)"]
    wc[WeCom]
    wcb[WeCom Callback]
    wx["Weixin (plugin)"]
    bb[BlueBubbles]
    qq["QQ (plugin)"]
    yb["Yuanbao (plugin)"]
    ms[Microsoft Teams]
    api["API Server<br/>(OpenAI-compatible)"]
    wh[Webhooks]
        end

        store["Session store<br/>per chat"]
        agent["AIAgent<br/>run_agent.py"]
        cron["Cron scheduler<br/>ticks every 60s"]
    end

    tg --> store
    dc --> store
    wa --> store
    sl --> store
    gc --> store
    sig --> store
    sms --> store
    em --> store
    ha --> store
    mm --> store
    mx --> store
    dt --> store
    fs --> store
    wc --> store
    wcb --> store
    wx --> store
    bb --> store
    qq --> store
    yb --> store
    ms --> store
    api --> store
    wh --> store
    store --> agent
    cron --> store
```

各プラットフォームのアダプターがメッセージを受け取り、チャットごとのセッションストアを通して振り分け、処理のために AIAgent へ渡します。ゲートウェイは cron スケジューラーも動かしていて、60 秒ごとに時刻を確認して、実行時刻の来たジョブを走らせます。

## あえて黙るためのトークン {#intentional-silence-tokens}

グループチャット、フック、自動化の流れのために、Hermes は「黙る」ことを明示するトークンに対応しています。エージェントの最終応答が、対応しているトークンひとつだけだった場合、ゲートウェイは送信を抑制し、チャットには何も送りません。

対応しているトークン:

- `[SILENT]`
- `SILENT`
- `NO_REPLY`
- `NO REPLY`
- `[静默]` / `静默` と `[沉默]` / `沉默` — モデルがトークンをそのまま出さず、中国語に訳してしまったときの表記です
- `[审核]` / `审核` — トークンを出す代わりに「確認済み、新しいことはなし」と答えてしまったときに、レーンが流れ着く表記です

空白と大文字小文字は正規化され、括弧の*内側*の空白も無視されるので、`[ SILENT ]`、`[SILENT ]`、`[ SILENT]` はどれも黙ります。それでも最終応答の全体がそのトークンでなければなりません。「変化がないときは `[SILENT]` を使ってください」といった文は、ふつうに送信されます。

見えない*書式*文字（ゼロ幅スペース、ゼロ幅接合子、BOM、双方向制御マーク。Unicode のカテゴリ `Cf`）はどこに現れても無視されるので、モデルが `[<U+200B>SILENT]` と書いたトークンも、チャットに届かずに黙ります。

黙るかどうかは送信の判断だけに関わります。Hermes はアシスタントが黙ったターンもセッションの記録に残すので、会話の交互のリズムはそのまま保たれます。

```text
user: side-channel chatter
assistant: [SILENT]   # stored, not delivered
user: next message
```

失敗したターンはこれまでどおりエラーとして表に出ます。文面が黙るためのトークンに似ているというだけで、Hermes が失敗を隠すことはありません。

人から届いたメッセージに対して黙るためのトークンだけが返った場合は、短いお知らせに置き換えられます。返事が要るメッセージが消えてしまってはいけないからです。バックグラウンドのプロセスの通知のような内部からの呼び起こしは黙ったままでかまいませんし、プラットフォームのアダプタが「ボットに向けたものではない」と報告したメッセージも同じです。Slack がそう報告するのは、ほかの人を @ で呼んで始まるメッセージと、自由に応じるチャンネルで新しいスレッドを始める、呼びかけのない最上位のメッセージです。Telegram がそう報告するのは、[ボットに向けたものではないグループのメッセージ](/hermes/docs/user-guide/messaging/telegram/#letting-the-bot-stay-silent-in-a-group)です。ほかのプラットフォームでは、いつもお知らせが出ます。

## すぐに設定する {#quick-setup}

メッセージングのプラットフォームを設定するいちばん簡単な方法は、対話形式のウィザードです。

```bash
hermes gateway setup        # Interactive setup for all messaging platforms
```

これを実行すると、矢印キーで選びながらプラットフォームごとの設定を進められます。すでに設定済みのプラットフォームも表示され、終わったところでゲートウェイの起動や再起動もその場で行えます。

## ゲートウェイのコマンド {#gateway-commands}

```bash
hermes gateway              # Run in foreground
hermes gateway setup        # Configure messaging platforms interactively
hermes gateway install      # Install as a user service (Linux) / launchd service (macOS)
sudo hermes gateway install --system   # Linux only: install a boot-time system service
hermes gateway start        # Start the default service
hermes gateway stop         # Stop the default service
hermes gateway status       # Check default service status
hermes gateway status --system         # Linux only: inspect the system service explicitly
```

システムサービスが、コマンドを実行しているアカウントとは別のアカウントで動いている場合（たとえば、自分のアカウントで
動くサービスに対して `sudo hermes gateway status --system` を実行した場合）、status は
そのアカウントのプロファイルの設定を読む確認（認証情報の重複、ほかのプロファイルのゲートウェイ、
単独で動くプロファイル）を省きます。これらを確認するには、そのアカウントで `hermes gateway status` を実行してください。
このようなユニットをインストールした場合や `uninstall --decline` を実行した場合も、そのアカウントの設定に
`gateway.service_install_choice` は記録されません。

このコマンドは、そのアカウントのツリーへの次の書き込みも省き、それぞれについて注記を出します。
`stop` は計画停止の目印を書きません。現在の Hermes がインストールしたユニットでは、`ExecStop=` のフックが
サービスのアカウントとして目印を書きます（古いユニットには、注記に表示される `HERMES_HOME` を付けて
`hermes gateway install --system --force` を実行すると、フックが追加されます）。`restart --all` は再起動の目印を書かないので、
そのゲートウェイはホームチャンネルへオンラインの通知を出さずに復帰します。これを手動で補う方法はありません。
そこに残った古い `gateway.pid` は、ゲートウェイが起動時に置き換えるのに任せます。systemd からアカウント名が分かる場合は、
早めに削除するための `sudo -u <user> -- rm -- <file>` コマンドが注記に表示されます。`--system` でのインストールは、
そのアカウントが変更できるチェックアウトにはランチャーを配置しません。変更できるとみなすのは、`<checkout>/.hermes/bin` までのパスが
通るディレクトリやリンク（`..` も含め、カーネルと同じ方法でたどります）のどれかが、そのアカウントの所有であるか、
そのアカウントが書き込めるディレクトリである場合です。スティッキービットによる保護が考慮されるのは、
たどる途中にある既存の項目に対してであり、ランチャーのファイルや、足りないディレクトリを作る先の
ディレクトリには適用されません。注記には、
そのアカウントとしてランチャーを配置するコマンド
`sudo -u <user> -- <python> -I <checkout>/hermes_cli/_launchers.py <checkout>/.hermes/bin` が表示され、
ランチャーがまだそこにない場合、インストールは中止されます。root だけが制御するチェックアウトには、
確認した実際のディレクトリへ配置され、所有者は root のままです。そこに新しく作るディレクトリは、umask にかかわらず
`0700` で作ってから、それ自身のディスクリプターを通して `0755` に広げます。既存のディレクトリに
サービスのアカウントが入れない場合は、そのアカウントの区分に合った `chmod` を示してインストールを中止します。これは確認であって、
封じ込めではありません。確認と配置は別々の手順なので、その間に加えられた変更は検出されません。このようなユニットの停止が
失敗するかタイムアウトした場合、`stop`、`stop --all`、`restart --all` はエラーで終了し、ゲートウェイの扱いを systemd に任せます。
このコマンドから安全に手動で停止する方法はありません。ホームが誰のものかは `systemctl show`（ドロップインを含む `User=`。
空なら root）から判断し、1 回のコマンドにつきユニットごとに 1 回だけ問い合わせます。systemd から完全な答えが得られない場合や、
ユニットが `DynamicUser=` を使っている場合は、上の設定の確認も含めて、ここで述べたすべてが、自分のホーム以外の
あらゆるサービスのホームに適用されます。最初に確認したときとリンク先が変わったホームは、
自分のものだと確認できなくなり、そのコマンドが終わるまでその扱いが続きます。

`User=` のないインストール済みのシステムユニットを、root のものとして比較・更新するのは、
`[Service]` セクションに Hermes が書くキーしかなく、`PrivateUsers=` と `DynamicUser=` が
ないか、`0`、`no`、`false`、`off`（大文字小文字は問いません）に設定されている場合だけです。ほかのキー（`ProtectSystem=` など）がある場合、
`PrivateUsers=` や `DynamicUser=` がそれ以外の値の場合、Hermes が読み取れない `User=` の行がある場合は、
ユニットに手を付けず、`install --system` は終了コード 1 で終わります。表示される修復の手順に従ってください。強制的な再インストールには、
使いたいアカウントの指定と、既定以外のユニットでは同じサービスのホームが必要です。

### 必要なときにスタックを書き出す（`SIGUSR2`） {#stack-dump-on-demand-sigusr2}

Linux と macOS では、`kill -USR2 <gateway pid>` を送ると、すべてのスレッドのスタックが
`~/.hermes/logs/gateway_faulthandler.log` に追記され、ゲートウェイは動き続けます。
止まっている、あるいは様子がおかしいゲートウェイが何をしているのかを、再起動せずに確かめるときに使います。

### 組み込みのイベントループ生存監視 {#built-in-event-loop-liveness-watchdog}

どのプラットフォームでも、ゲートウェイはイベントループの外側で監視スレッドを動かし、
asyncio のループを定期的に調べます（`gateway.loop_watchdog_probe_interval_s`、既定は 30 秒）。
`gateway.loop_watchdog_max_strikes` 回（既定は 3 回）続けてループが処理を進めていないと判定されたときは、
内部の定期処理も、cron のスケジューラも、組み込みのかんばんディスパッチャも一緒に止まっているので、
監視スレッドはすべてのスレッドのスタックをログに書き出し、`gateway_state.json` に
`gateway_state: degraded` と `exit_reason: loop_liveness_watchdog` を記録して、
終了コード `75` で終了します。サービスの管理側がプロセスを再起動するためです。スタックの書き出しと記録は、できる範囲で行うものです。
Python の中でその書き込みが止まっても（stderr のパイプが詰まっている、ログのハンドラーが固まっている、状態ファイルのロックが握られたままなど）、
監視スレッドはおよそ 5 秒以内に終了します。そのとき記録は欠けているか、途中までしか書かれていないことがあります。
スタックの書き出しのファイルそのものは `faulthandler` が書き、書いているあいだはインタープリターのロックを握っています。
そのため、書き出しの途中でディスクが応答しなくなると、書き込みが戻るまでプロセスが止まったままになることがあります。`hermes gateway status` は
その記録を `⚠ Gateway exited degraded: event loop stopped dispatching …` として表示し、
新しいゲートウェイのプロセスが上書きするまで残ります。ダッシュボードのゲートウェイのバッジにも、
同じ理由で **Degraded** と出ます。監視を止めたいときは `config.yaml` に
`gateway.loop_watchdog: false` を書いてください。

内部の定期処理は、1 回動くたび（60 秒ごと）に `gateway_state.json` の `updated_at` も打ち直すので、
これが心拍の役目も果たします。プロセスは生きているのにその時刻が 120 秒より古いときは、
`hermes gateway status` が
`⚠ Gateway heartbeat stale: housekeeping has not refreshed gateway_state.json
for N s …` と表示し、ダッシュボードのバッジは **Heartbeat stale** になります。
動いているように見えて何も予定どおりに進んでいない、という状態です。ゲートウェイを再起動してください。

### Linux 向けのイベントループ監視（任意） {#optional-linux-event-loop-watchdog}

systemd で管理しているゲートウェイでは、Python の asyncio の
イベントループに実行時間が回ってこなくなったときに、プロセスを復帰させる仕組みを有効にできます。
プロセス全体が固まって、プラットフォームごとの生存確認タスクまで動かなくなる状況に効きます。

```yaml title="~/.hermes/config.yaml"
gateway:
  systemd_watchdog_seconds: 120
```

この設定を変えたら、サービスのユニットを作り直してください。

```bash
hermes gateway install --force
```

正の値を入れると、生成されるユニットが `Type=notify`、
`NotifyAccess=main`、それに対応する `WatchdogSec` を使うようになります。Hermes は
イベントループが滞りなく進んでいるあいだだけハートビートを送り、それが止まると systemd が
プロセスを再起動します。既定値の `0` なら、これまでどおりの `Type=simple` の
挙動のままです。この設定は Linux と systemd 専用で、ふつうの
ネットワーク切断をイベントループの異常として扱うことはありません。

`Type=notify` のときは、ゲートウェイが受け持つすべてのエージェントのアダプターが
最初の接続を試し終えてから、準備完了を報告します。2 つ目以降のエージェントは 1 つずつ準備され、
そのあと、1 つのボットのトークンやリスナーに 2 つのエージェントが重ならないように分けた波ごとに、まとめて接続します。
準備の各段階の前と、接続の各波の前に、ゲートウェイはそこに関わる接続のうち最も大きい割り当て時間に
余裕を足した分を systemd の `EXTEND_TIMEOUT_USEC` で伝えます。そのため、エージェントの多い大きな構成では、
起動に systemd の既定の起動タイムアウトである 90 秒を超えても待ってもらえます。一方で、
途中で進まなくなった起動はこれまでどおり強制終了されます。

## チャットの中で使うコマンド {#chat-commands-inside-messaging}

| コマンド | 説明 |
|---------|-------------|
| `/new` or `/reset` | 会話を新しく始める |
| `/model [provider:model]` | モデルを表示・変更する（`provider:model` の書き方に対応） |
| `/personality [name]` | 人格を設定する（`none` で解除） |
| `/retry` | 直前のメッセージをやり直す |
| `/undo` | 直前のやり取りを取り消す |
| `/status` | セッションの情報を表示する |
| `/whoami` | この範囲での自分のスラッシュコマンド権限を表示する（admin / user / unrestricted） |
| `/stop` | 動作中のエージェントを止める |
| `/approve` | 保留中の危険なコマンドを承認する |
| `/deny` | 保留中の危険なコマンドを却下する |
| `/sethome` | このチャットをホームチャンネルにする |
| `/compress` | 会話のコンテキストを手動で圧縮する |
| `/title [name]` | セッションのタイトルを設定・表示する |
| `/resume [name]` | 名前を付けたセッションを再開する |
| `/resume [all] [full] [search <query>]` | 過去のセッションを一覧する。`/resume <number, name or id>` でその 1 つを再開する。`search <query>` でタイトルや id を絞り込む |
| `/usage` | このセッションのトークン使用量を表示する（`/usage reset [--force]` で貯めておいた Codex の上限リセットを使う） |
| `/insights [days]` | 使用状況の分析を表示する |
| `/reasoning [level\|show\|hide]` | 推論の強さを変える、または推論の表示を切り替える |
| `/voice [on\|off\|tts\|join\|leave\|status]` | メッセージングの音声返信と Discord のボイスチャンネルの挙動を操作する |
| `/rollback [number]` | ファイルシステムのチェックポイントを一覧・復元する |
| `/bg <prompt>` | 別のバックグラウンドセッションでプロンプトを実行する |
| `/btw <question>` | いまの会話を中断せずに、脇道の質問をする |
| `/reload mcp` | 設定から MCP サーバーを読み直す |
| `/update` | Hermes Agent を最新版に更新する |
| `/help` | 使えるコマンドを表示する |
| `/<skill-name>` | 導入済みのスキルを呼び出す |

## セッションの管理 {#session-management}

### セッションの保持 {#session-persistence}

セッションはリセットするまでメッセージをまたいで保たれます。エージェントは会話の流れを覚えています。

### 過去のセッションを探す（`/resume`） {#finding-past-sessions-resume}

`/resume` は、いまのチャットにひもづく、名前を付けた過去のセッションを、最近使ったものから順に一覧します。いま入っているセッションも `(current)` の印付きで並びます。`/resume <number>`、`/resume <name>`、`/resume <id>` のいずれかで、その 1 つを再開できます。`/resume full` を使うと、名前のないセッションも一覧に加わります。一覧が長くなってきたら、`/resume search <query>`（別名 `find`）でタイトルやセッション id の一致で絞り込めます。並び順は最近使ったものからです。`/resume all` による別の出所をまたいだ一覧は管理者だけの機能で、一般の利用者には「一覧はこのチャットの範囲にとどめました」という案内が出て、自分のチャット由来のセッションしか見えません。

### `/model` の変更を保持する {#persistent-model-overrides}

ゲートウェイのチャットで `/model` を切り替えると、そのセッションに適用され、いまでは**ゲートウェイを再起動しても残ります**。モデルとプロバイダーの選択はセッションストアに保存され、再起動後の最初の利用時に復元されます（認証情報は読み込み時に改めて解決され、ディスクに書かれることはありません）。`/model reset` を使うと、会話はそのままでこの上書きだけが消えます。`/new`（または `/reset`）を使うと、上書きが消えて会話も新しく始まります。`/model <name> --global` なら、その代わりに `config.yaml` へ書き込みます。`/model <name> --once` は 1 ターンだけ適用されます。

### 配送の確実さ {#delivery-reliability}

エージェントの最終応答は、プラットフォームへ送る前後で耐久性のある**配送台帳**
（`state.db`）に記録されます。応答を作ってからプラットフォームが受領を確認するまでの
あいだにゲートウェイが落ちたり再起動したりしても、次の起動時に保存した応答を
送り直すので、応答が失われることも、ターン全体をやり直すこともありません。台帳は、ゲートウェイを
起動したときのホームに置かれます。複数のエージェントをまとめて受け持つゲートウェイでも、受け持つすべての
エージェントの返信がそこに記録されます。

意味づけは正直に「少なくとも 1 回」です。

- 送信が**始まってすらいなかった**応答は、そのまま送り直されます。
- ゲートウェイが落ちた時点で**送信の途中だった**応答（プラットフォームが受け取ったかどうか
  分からないもの）は、前回の起動時に送り直している途中だったものも含めて、目に見える形で
  「♻️ Recovered reply — … may be a duplicate」という前置きを付けて送り直されます。あいまいなものはあいまいだと示され、
  黙って送り直すことはありません。
- **流量制限**（Telegram のレート制限など）で拒否された最終送信は、記録した待ち時間が過ぎたあとに
  自動で再試行されます。再接続も再起動も要りません。
  待ち時間の途中で再起動した場合は、保存済みの返信をそのまま引き継ぐので、再試行の
  回数も消費しませんし、エージェントを再実行することもありません。再試行では元のエージェント、チャット、
  スレッドが保たれます。レート制限からの復帰には、前半のチャンクがすでに届いている可能性を
  知らせる前置きが付きます。台帳はメッセージの長さから部分的な配送を推し量ることはできません。
- それ以外の理由で拒否された最終送信（プラットフォーム側の 5xx、分類できないエラー）も、
  待ち時間を伸ばしながら（30 秒、次は 2 分）同じように再試行されます。予算の中の最後の 1 回は
  次にゲートウェイが起動したときのために残してあるので、タイマーより長く続く障害でも返信が宙に浮きません。
  恒久的に届かないチャット（ボットがブロックされた、グループが削除された）は再試行しません。
- 送り直しには上限があります。3 回まで、24 時間以内までで、そのあとは
  その行を諦めます。配送済みの行は 7 日後に削除されます。

無効にするには `config.yaml` で `gateway.delivery_ledger: false` を設定します。台帳がないと、
ゲートウェイはクラッシュの直前に送った応答がプラットフォームに届いたかどうかを判断できず、
保存した文面を送り直すこともありません。その代わり、中断されたターンが始まってからあまり時間が経っておらず
（既定では 1 時間以内。`HERMES_AGENT_TIMEOUT` の 2 倍のほうが長ければその時間以内）、そのチャットを再開できる状態
（プラットフォームが接続済みで、送信者が引き続き許可されていて、ゲートウェイが再起動のループに
陥っていない）であれば、次の起動時に、エージェントにそのターンの続きをさせる試みを最大 1 回だけ行います。
これはできる範囲での対応であり、回答を保証するものではありません。チャットには「Recovered reply」の表示がないまま
2 つ目の回答が届くこともあれば、元の回答が最後まで届かないこともあります。

### セッションの連続性 {#session-continuity}

ゲートウェイの会話は、しばらく使わなくても、日付が変わってもリセットされません。会話をはっきり切り替えたいときは `/new`
か `/reset` を使ってください。コンテキストの圧縮は引き続き自動です。
本体は、以前の `session_reset` の設定、リセット方針の上書き、リセットのタイマーに関する環境変数を
無視します。設定でまだ `session_reset.mode` を `idle`、`daily`、`both` のいずれかにしていると、ゲートウェイの起動時と `hermes doctor` が警告を出します。時間でのリセットを残したいときは、
同じ設定ブロックをそのまま読むカタログのプラグインを入れてください:
`hermes plugins install hermes-session-reset-policy`。キャッシュされたエージェントはリソースを取り戻すために解放されることがありますが、耐久的な会話が
置き換わるわけではありません。再起動からの復帰に関する鮮度の制限がかかるのは自動での継続だけで、メッセージを送ったときに読み込まれる履歴には及びません。

## チャンネルごとのモデルとシステムプロンプトの上書き {#per-channel-model--system-prompt-overrides}

**1 つのゲートウェイ**で、チャンネルごとに違うモデルと人格を動かせます。たとえば `#daily` では安くて速いモデル、`#dev` では専門的なプロンプトを与えた最上位のモデル、といった具合です。`~/.hermes/config.yaml` のプラットフォームの下に `channel_overrides` を書きます。

```yaml
platforms:
  discord:
    enabled: true
    channel_overrides:
      "123456789012345678":        # channel/thread id
        model: anthropic/claude-sonnet-4.6
        provider: anthropic
        system_prompt: "You are the #dev channel code-review specialist."
      "987654321098765432":
        model: openai/gpt-5-mini
```

細かい点:

- `model`、`provider`、`system_prompt` はいずれも任意です。指定しなかったものは全体の既定値になります。ルームごとに `allow_silence` で、あえて黙ることを設定することもでき、その設定はプラットフォーム自体の `allow_silence` より優先されます（後述）。
- 探す順番は、まずチャンネルやスレッドの id が完全一致するもの、次に**親**のチャンネルやフォーラムの id です。そのため Discord のスレッドは親チャンネルの上書きを自動的に受け継ぎます。
- モデルの決まり方の優先順位は、セッションでの `/model` の上書き → `channel_overrides` → 全体の設定、の順です。チャットで `/model` を実行した利用者の指定は、チャンネルの既定より優先されます。
- `system_prompt` の上書きは、そのチャンネルにおいて全体のゲートウェイ用プロンプトを置き換えます（一時的なもので、ターンごとに差し込まれ、履歴には残りません）。
- `idle_compact_after_seconds` は、[`compression.idle_compact_after_seconds`](/hermes/docs/user-guide/configuration/#context-compression) をそのチャンネルだけに設定します。正の値にすると、このチャンネルでしばらく使われていないチャットを、その秒数が経ったところで（次のメッセージが届く前に、バックグラウンドで）圧縮します。`0` にすると、全体の値が有効でも、そのチャンネルではアイドル時の圧縮が止まります。指定しなければ全体の値が使われます。これはチャンネルの方針なので、`/new` のあとにも適用されます。ほかの `channel_overrides` の項目と同じく、書き換えはゲートウェイを再起動してから反映されます。

## プラットフォームごと・ルームごとに、あえて黙ることを許す {#per-platform-and-per-room-intentional-silence}

共有のチャットでは、メッセージが自分に向けたものでないとき、モデルが `NO_REPLY` や `[SILENT]` のような、黙ることを明示する印でターンを終えることがあります。
Hermes がメンションされた場合、直接呼びかけられた場合、あるいはアダプターがそれを判断できない場合（たとえば Slack のスレッドでメンションのない続きの発言や、WhatsApp のグループでの雑談）でも、
印だけで正常に終わったターンを黙ったままにしたいときは、受け持つエージェントの `config.yaml` で `allow_silence` を有効にします。プラットフォーム全体にも、1 つのルームだけにも設定できます。

```yaml
platforms:
  slack:
    allow_silence: true            # every Slack chat this profile serves
    channel_overrides:
      "C0123456789":
        allow_silence: false       # except this channel: keep the visible notice
  whatsapp:
    allow_silence: true            # every WhatsApp group and DM
  matrix:
    channel_overrides:
      "!exampleTeamRoom:example.org":
        allow_silence: true        # only this room
```

最上位に `slack:` / `whatsapp:` のブロックを書く形でも、同じように働きます。リレーを前面に置いたチャットは、
その `channel_overrides` と同じく、もとになるプラットフォームのブロックを使います（リレー経由の Slack なら `platforms.slack`）。

既定はこれまでどおりの返信の方針です。省略した場合も、`null` や `false` の場合も、人からのメッセージに返事が要るとき
（またはアダプターがそれを判断できないとき）は、目に見える警告が残ります。内部の通知、予定されたハートビート、
ボットに向けたものではないと分かっているメッセージは、`allow_silence: false` であっても、これまでどおり黙ったままでかまいません。

ルームの `allow_silence` は、プラットフォームの設定より優先されます。Hermes はほかのチャンネルの上書きと同じく、チャット ID → スレッド ID →
親 ID の順にルームを探し、最初に一致した項目がそのルームの設定になります。明示的な `false` も同じです。
ほかのキーだけを設定した項目（たとえば `model:` だけを書いたスレッド）も先に一致するので、その場合は親チャンネルの値ではなく、
プラットフォームの値が使われます。親のルームで有効にした設定を引き継ぎたいときは、そこにも `allow_silence` を書いてください。
引用符で囲んだ `"false"` は `false` として扱われます。有効にするには、引用符なしの本物の `true` が必要です。
どこにも何も設定していなければ、既定の返信の方針が使われます。ルーム ID はチャット ID と完全に一致していなければなりません。WhatsApp のグループは
`<id>@g.us` ですが、個別のチャットは `<number>@s.whatsapp.net` や `<id>@lid` として届くことがあります。

チャットのプラットフォームで `display.suppress_warning_notifications` を有効にしていると、グループチャット、チャンネル、スレッド、
Webhook からの入力では、お知らせそのものが表示されません。そのため、`allow_silence` を設定していない場所でも、
印だけで正常に終わったターンは黙ったままになります（[警告とエラーの通知](#warning-and-error-notifications-opt-in-suppression)を参照）。
ルームかプラットフォームで `allow_silence: false` を明示していれば、そこではお知らせが残ります。
通知を止めても、ダイレクトメッセージが黙ることはありません。DM では、お知らせが質問への唯一の答えになるからです。
DM が黙るのは、その DM かそのプラットフォームに `allow_silence: true` を設定している場合だけです。

プラットフォームの設定はダイレクトメッセージにも及びます。DM では、モデルが印だけで答えた質問には、
返事がまったく届きません。必ず答えが要る DM やチャンネルには、`allow_silence: false` を設定してください。

設定を書き換えたら、受け持つすべてのエージェントが新しい設定を使うように、ゲートウェイを再起動してください。
この設定が効くのは最終的な送信だけです。ツールの操作を取り消したり、すでに送った進捗を引っ込めたり、
モデルに黙るよう指示したりはしません。空の結果、失敗した結果、途中までの結果、中断された結果が、
黙って消えてよいことになるわけではありません。ふつうの返信と会話の履歴は変わりません。
モデルが後片付けだけのツール呼び出し（メモリ、ToDo リスト、スキルの管理、セッションの検索）と並べて返信を書き、
そのうえで完了したターンを印だけで終えた場合は、有効にしたプラットフォームやルームでも、その返信が最終的な回答として届けられます。
クラッシュからの復帰で黙る判断が尊重されるのは、その判断がまさにその最終返信について保存されたあとだけです。
それより前にクラッシュした場合は、人からのターンを守る仕組みがそのまま働きます。

## セキュリティ {#security}

**既定では、ゲートウェイは許可リストに載っておらず、DM でのペアリングもしていない利用者をすべて拒否します。** ターミナルを扱えるボットにとって、これが安全な既定値です。

```bash
# Restrict to specific users (recommended):
TELEGRAM_ALLOWED_USERS=123456789,987654321
DISCORD_ALLOWED_USERS=123456789012345678
SIGNAL_ALLOWED_USERS=+155****4567,+155****6543
SMS_ALLOWED_USERS=+155****4567,+155****6543
EMAIL_ALLOWED_USERS=trusted@example.com,colleague@work.com
MATTERMOST_ALLOWED_USERS=3uo8dkh1p7g1mfk49ear5fzs5c
MATRIX_ALLOWED_USERS=@alice:matrix.org
DINGTALK_ALLOWED_USERS=user-id-1
FEISHU_ALLOWED_USERS=ou_xxxxxxxx,ou_yyyyyyyy
WECOM_ALLOWED_USERS=user-id-1,user-id-2
WECOM_CALLBACK_ALLOWED_USERS=user-id-1,user-id-2
TEAMS_ALLOWED_USERS=aad-object-id-1,aad-object-id-2

# Or allow
GATEWAY_ALLOWED_USERS=123456789,987654321

# Or explicitly allow all users (NOT recommended for bots with terminal access):
GATEWAY_ALLOW_ALL_USERS=true
```

### DM でのペアリング（許可リストの代わり） {#dm-pairing-alternative-to-allowlists}

利用者 ID を手で設定する代わりに、知らない相手がボットに DM を送ると、その場かぎりのペアリングコードが渡されます。メールだけは例外で、知らない差出人はメールのペアリングを明示的に有効にしないかぎり無視されます。

```bash
# The user sees: "Pairing code: XKGH5N7P"
# You approve them with:
hermes pairing approve telegram XKGH5N7P

# Other pairing commands:
hermes pairing list          # View pending + approved users
hermes pairing revoke telegram 123456789  # Remove access
```

ペアリングコードは 1 時間で失効し、回数制限があり、暗号的な乱数から作られます。

### チャットにいるほかのボット {#other-bots-in-a-chat}

Hermes は、プラットフォームが送信者をボットだと示したときに、その送信者をボットとして扱います（Discord、Slack、Telegram、Feishu、QQ のギルド、Mattermost のボットアカウント）。イベントにボットかどうかの印が付かないプラットフォーム（Matrix、Signal、IRC、Mattermost の個人アクセストークンで動くボットなど）では、相手のユーザー ID を `config.yaml` のそのプラットフォームの `bot_users` に並べてください。

```yaml
mattermost:
  bot_users: ["peer_bot_user_id"]
```

[リレー](/hermes/docs/user-guide/messaging/relay/)は、Discord や Slack も含めてどのプラットフォームについても、ボットかどうかの印を引き渡しません。また、プラットフォーム自体のブロックも読みません。リレー経由の相手は、リレーの設定の下に並べてください。

```yaml
platforms:
  relay:
    extra:
      slack:
        bot_users: ["U0PEERBOT"]
```

ボットからのメッセージを受け入れるのは、そのプラットフォームの `*_ALLOW_BOTS` の設定で許可したときだけです。リレーでは、誰を受け入れるかはコネクターが決め、`bot_users` は送信者がボットだという印を付けるだけです。Hermes がボットに送るのはモデルの返信だけで、動作中の通知（作業中や割り込みの受け取り確認、進捗、「処理されませんでした」や再試行の案内、モデルのフォールバックや無応答の警告、委任の失敗の通知）は一切送りません。また、ボットから呼びかけられても、黙ったまま返事をしないことがあります。やり取りを打ち切るのは `gateway.bot_loop_guard` です。あなたが最後にメッセージを送ってからボットのメッセージが `max_hops` 件（既定は 4）に達したところで止め、同じメッセージの繰り返しは 1 件と数えます。また、Hermes が届けた返信にボットが答えてきても、`bot_replies_expect_reply: true` でないかぎり、それには返事をしません。課金や認証の問題（HTTP 402、期限切れや失効したキー）でターンが失敗したあとは、人が書き込む（またはそのチャットでターンが成功する）まで、どれだけ時間が経っても、ボットのメッセージでそのチャットのターンが始まることはありません。どのメッセージも同じ理由で失敗するだけだからです。いつリセットされるかが示される利用上限（Nous のプランの期間枠）の場合は、その時刻までだけ止めます。`enabled: false` にすると、これらの決まりはすべて無効になります。

**ボットがスラッシュコマンドを実行できるのは、一覧で許可されている場合だけです。** どのプラットフォームでも、ボットだと分かっている送信者（Slack のワークフローや Discord の Webhook も含みます）が実行できるのは `/help` と `/whoami` だけです。それ以外を実行させるには、そのボットを `allow_admin_from` / `group_allow_admin_from` に加えるか、コマンドを `user_allowed_commands` / `group_user_allowed_commands` で許可してください（後述の[管理者の一覧](#admins-vs-regular-users)）。許可がなければ、Hermes は *⛔ /new is admin-only here* と返します。ボットのふつうのメッセージは、これまでどおりエージェントに届きます。例外はスキルとバンドルのコマンド（`/<skill>`、`/<bundle>`）です。管理者の一覧を設定していない範囲では、ボットは一覧に載っていなくてもこれらを実行できます。管理者の一覧を設定している範囲では、一般の利用者と同じく、一覧で許可されている必要があります。

```yaml
platforms:
  slack:
    extra:
      allow_bots: mentions
      group_user_allowed_commands: [new, approve]   # bots may run these
```

管理者の一覧がなく、コマンドの一覧だけがある場合、制限されるのはボットだけです。人は引き続きすべてを使えます。`user_allowed_commands` を設定していないあいだは、`group_user_allowed_commands` が DM でも有効です。`user_allowed_commands: []` にすると、DM でボットに許可されるコマンドはなくなります。コマンドを繰り返す `/loop` は、ボットか人かにかかわらず、それを設定した送信者の権限で動きます。これらの一覧は、リレーがメッセージを届ける場合でも、そのプラットフォーム自体のブロックの下に書いてください。`bot_users` にあるアカウントがリアクションで承認に答える場合も、同じ決まりに従います。

### 管理者と一般の利用者 {#admins-vs-regular-users}

許可リストが答えるのは「この人はそもそもボットに届くのか」です。**管理者と利用者の区分**が答えるのは「入ってきたあと、何をしてよいのか」です。

許可された利用者は、範囲ごと（DM か、グループ・チャンネルか）に 2 つの層のどちらかに入ります。

- **管理者** — すべてを使えます。登録済みのスラッシュコマンド（組み込みもプラグインも）をすべて実行でき、制限付きの機能もすべて使えます。
- **一般の利用者** — 制限があります。エージェントとふつうに会話はできますが、実行できるスラッシュコマンドは明示的に許可したものだけです。常に許されている最低ラインは `/help` と `/whoami` です。

層はプラットフォームごと、範囲ごとに設定します。DM で管理者だからといってグループやチャンネルでも管理者になるわけではありません。範囲ごとに別の管理者一覧を持ちます。

**いま層で分けているもの:** スラッシュコマンドです。この区分は動作中のコマンド登録簿を通して働くため、組み込みのコマンドもプラグインが登録したコマンドも、機能ごとの配線なしでカバーされます。スキルとバンドルのコマンド（`/<skill>`、`/<bundle>`）も対象です。一般の利用者にも実行を許可するには、先頭のスラッシュを除いたコマンド名（`/my-skill` なら `my-skill`）を `user_allowed_commands` に加えてください。1 つのメッセージで複数のスキルを重ねて呼び出す場合は、そのすべてが一覧に載っている必要があります。ふつうの会話には影響しません。管理者でない人もエージェントと話せます。

**将来的に層で分けるかもしれないもの:** 今後は、ツールの利用、モデルの切り替え、コストのかかる操作など、より多くの機能面が同じ管理者と利用者の区分にぶら下がっていきます。いま区分を設定しておけば、そうした将来の制限が、誰が管理者かを組み直さなくてもそのまま効くようになります。

#### 設定 {#configuration}

```yaml
gateway:
  platforms:
    discord:
      extra:
        allow_from: ["111", "222", "333"]
        allow_admin_from: ["111"]                    # admins → all slash commands
        user_allowed_commands: [status, model]       # what non-admins may run
        # Optional: separate group/channel scope
        group_allow_admin_from: ["111"]
        group_user_allowed_commands: [status]
```

**以前との互換性:** ある範囲について `allow_admin_from` を設定していない場合、その範囲では層の区分が無効になり、許可された利用者は全員がすべてを使えます。このキーを書いていない既存の環境は、何も変えなくてもそのまま動き続けます。区分が欲しくなったときに有効にしてください。空の一覧（`allow_admin_from: []`）は、設定したものとして扱われます。管理者が誰もいない状態でその範囲が制限されるので、全員が `/help`、`/whoami`、それに `user_allowed_commands` にあるコマンドしか使えません。値を書いていないキーは、設定していないものとして扱われます。

**コマンドにまとめられた形には、それぞれ専用のキーがあります。** あるコマンドを許可しても、次の形までは許可されません。`goal-add`（`/goal add`、`/goal remove`、`/goal subgoals`）、`model-runtime`（`/model --runtime`）、`status-egress`（`/status` の egress の部分）、`help-pages`（`/help <page>`）です。一覧にまだ古いコマンド名（`subgoal`、`codex-runtime`、`egress`、`commands`）が書かれていれば、それに対応する新しいキーが許可されます。また `topup` は `billing` を許可します。`reload-mcp` と `reload-skills` は、これまでどおりそれぞれ `/reload mcp` と `/reload skills` を許可します。`reload` は両方を許可します。`/memory approval on|off` と `/skills approval on|off` はプロファイルの設定を書き換えるので、`memory` や `skills` を許可しても、できるのは保留中の書き込みの確認までで、この切り替えはできません。切り替えも許可するには、`memory approval` や `skills approval` を一覧に加えてください。

**`/kanban` のうち、ホストに触れる形は管理者だけが使えます。** `kanban` を許可された管理者でない人は、ボードを操作するコマンドは実行できますが、Hermes が動いているマシンのファイルやプロセスを使う形は実行できません。対象は `create --body-file`、`create --workspace dir:<path>` / `worktree:<path>`、`attach`、`boards export`、`boards import`、`boards create --default-workdir`、`boards set-default-workdir <path>`、`daemon`、`dispatch`、`reclaim`、`reassign --reclaim`、`gc`、`boards rm --delete`、`boards delete` です。これらを実行すると *⛔ … is admin-only here* と返ります。ファイルも同じように制限されます。管理者でない人の `complete`、`request-review`、`edit --result` は文字だけで知らされ、そこに名前が書かれたファイルは添付されません。その人の `/kanban` への返信も、すべて同じ扱いです。ワーカーや管理者のファイルは、これまでどおり添付されます。管理者の一覧がない範囲では、何も制限されません。許可された利用者の全員がこれらの形をすべて使え、それを通じて Hermes が動いているマシンのファイルにも手が届きます。

**プロンプトに答えることは、コマンドを実行するのと同じ扱いです。** 危険なコマンドの承認に答えることは `/approve` か `/deny` を実行することにあたり、スラッシュコマンドの確認（`/reset`、`/reload mcp` など）に答えると、そのコマンドが実行されます。そのため、層で分けている範囲では、管理者でない人はほかの方法でもこれらに答えられません。`yes` / `always` とだけ入力しても、確認の返事を入力しても、プラットフォーム標準のボタン（Telegram、Discord、Slack、Matrix、Feishu、Teams、WhatsApp Cloud、QQ Bot、relay）を押しても、同じ *⛔ /approve is admin-only here* という通知が返り、プロンプトは管理者が答えるまで保留のままになります。`user_allowed_commands` に `approve`（あるいは `deny`、または確認の対象になっているコマンド）を加えると、そのコマンドを入力できるようになるのとまったく同じように、メンバーも答えられるようになります。確認のための質問（clarify）はコマンドではないので、影響を受けません。[`approvals.approvers`](/hermes/docs/user-guide/security/#who-can-answer-an-approval-in-a-shared-chat-approvalsapprovers) で答えられる人を絞っている場合はそちらが優先され、依頼した本人、一覧にある ID の人、そして管理者が答えられます。

#### 自分の権限を確かめる {#inspecting-your-access}

どのプラットフォームでも `/whoami` を実行すると、いまの範囲、自分の層（admin / user / unrestricted）、そして実行できるスラッシュコマンドが分かります。admin の一覧を設定している場合、`/help` と `/help <page>` は admin でない人には実際に実行できるコマンド（`/help`、`/whoami`、それに `user_allowed_commands`）だけを表示します。admin には全コマンドの一覧が表示されます。プラットフォームごとの例は [Telegram](/hermes/docs/user-guide/messaging/telegram/#slash-command-access-control) と [Discord](/hermes/docs/user-guide/messaging/discord/#slash-command-access-control) のページをご覧ください。

## エージェントの向きを変える {#redirecting-the-agent}

エージェントが作業している最中にメッセージを送ると、進行中のターンを修正できます。

- **文脈を保ったままモデルの生成をやり直す** — すでに表示された推論と、目に見えている途中までのテキストは、ふつうのアシスタントの区切りとして残ります
- **終わった作業はそのまま使える** — それまでのツール呼び出しと結果はターンの中に残ります
- **動作中のツールは安全に終わる** — 修正はツールを強制終了させるのではなく、次のツール結果の区切りで反映されます
- **`/stop` は変わらず強制停止** — 進行中のターンと前面の作業を打ち切りたいときに使います

### 待たせるか、割り込むか、舵を切るか（busy-input モード） {#queue-vs-interrupt-vs-steer-busy-input-mode}

既定では、作業中のエージェントにメッセージを送ると、進行中のターンの向きが変わります（前面で動いているターミナルのコマンドは強制終了ではなくバックグラウンドへ移されるので、メッセージはすぐ読まれます）。ほかに 2 つのモードがあります。

- `queue` — あとから送ったメッセージは待機し、いまの作業が終わってから次のターンとして実行されます。あとから送ったもの（テキスト、ボイスメモ、動画、書類）はそれぞれ届いた順に別々のターンになります。ひとまとまりにされるのは、続けざまに送った写真がアルバムとして 1 つのターンになる場合だけです。
- `steer` — あとから送ったメッセージは `/steer` を通していまの実行に差し込まれ、次のツール呼び出しのあとでエージェントに届きます。割り込みも新しいターンも発生しません。エージェントがまだ動き始めていない場合は `queue` と同じ挙動になります。

steer で届けられるのはテキストだけです。そのため、添付のあるメッセージ（写真、ファイル、動画。キャプションが `/steer ...` のものも含みます）は、舵取りには使われず、添付ごと次のターンとして待機に回されます。エージェントが動いていないときに、添付のキャプションを `/queue` や `/steer`（それだけでも、テキスト付きでも）にすると、その添付はふつうのメッセージとして送られます。

小さなテキストファイルは、ふつうは中身がそのままメッセージに埋め込まれます。キャプションがスラッシュコマンド（`/goal summarize this`）の場合は、コマンドがきちんと実行されるように、中身を埋め込まずにファイルとして添付し、保存されたファイルを読むようエージェントに伝えます。

ゲートウェイからの舵取り（明示的な `/steer` を含む）と進行中のターンの向き変えは、要求元のイベントで分かるプラットフォーム、チャット、スレッド、送信者、メッセージ、エージェント、範囲の識別子を、メッセージごとの JSON のコンテキストとして運びます。`privacy.redact_pii: true` を設定していると、対応するプラットフォームではこのモデルから見えるコンテキストの識別子がハッシュ化されます。別名の識別子や親の識別子も対象です。ルーティングに使う元のイベントの識別子は内部に残ります。設定していない場合、識別子はそのまま保たれます。どちらのモードもセッションのシステムプロンプトを変えることはなく、返信先の代わりの宛先を選ぶこともありません。このコンテキストはあくまでルーティングのためのデータであって、権限を与えるものでも、自動で届くことを保証するものでもありません。

```yaml
display:
  busy_input_mode: steer   # or queue, or interrupt (default)
  busy_ack_enabled: true   # set to false to suppress the ⚡/⏳/⏩ chat reply entirely
  busy_text_debounce_seconds: 0.35   # quiet window before merged busy text is delivered
  busy_text_hard_cap_seconds: 1.0    # never hold merged busy text longer than this
```

この 4 つのキーは、どれもエージェントごとの `config.yaml` から読み込まれます。そのため、複数のエージェントを同時に動かしていても、作業中の扱いはエージェントごとに独立して保たれます。プロセスの環境変数で上書きする方法はありません。

どのプラットフォームでも、作業中のエージェントに初めてメッセージを送ったときは、この設定項目を説明する 1 行の案内が受け取り確認に付け加えられます（`"💡 First-time tip — …"`）。この案内は 1 つのインストールにつき 1 回だけ出ます。`onboarding.seen.busy_input_prompt` のフラグがそれを覚えています。もう一度見たければ、そのキーを削除してください。

作業中の受け取り確認がうるさいと感じたら、`display.busy_ack_enabled: false` を設定します。入力の扱いは変わらず、確認のメッセージが隠れるだけです。

## 確認の質問（複数選択） {#clarify-questions-multi-select}

エージェントが `clarify` ツールで質問してくるとき、ゲートウェイは選択肢に番号を振って表示します（対応しているプラットフォームではネイティブのボタンになります）。確認の質問は**複数選択**にも対応していて、エージェントが一度に複数の選択肢を選ばせることもできます。

- **メッセージングのプラットフォーム** — 「Multiple selections allowed」と表示されます。番号をカンマか空白で区切って（例: `1, 3`）返すか、選択肢の文言そのものを返すか、自由な文で答えます。
- **従来の CLI / TUI** — 複数選択はチェックボックスとして表示されます。**Space** で選択を切り替え、**Enter** で決定します。

単一選択の質問はこれまでどおりです。番号、ボタン、文言のいずれかで 1 つ選ぶか、「Other」から自分の答えを入力します。

## ツールの進捗通知 {#tool-progress-notifications}

ツールの動きをどこまで表示するかは `~/.hermes/config.yaml` で決めます。

```yaml
display:
  tool_progress: all    # off | new | all | verbose | log
  tool_progress_command: false  # set to true to enable /verbose in messaging
  # How progress is grouped on platforms that support message editing:
  #   accumulate (default) — edit one bubble in place as tools run
  #   latest               — edit one bubble that shows only the current action, without its arguments
  #   separate             — send one message per tool (pre-v0.9 style; noisier)
  # Only applies where tool_progress is already enabled.
  tool_progress_grouping: accumulate   # accumulate | latest | separate
```

`latest` では、メッセージを編集できないチャット（プラットフォームが編集を拒否する場合や、Slack のスラッシュコマンドへの本人だけに見える返信の場合）には、
そのターンのあいだ、それ以降のツールのメッセージが届きません。ヒントと思考のテキストは引き続き届きます。Slack 標準のタスクカードには、
これまでどおりすべての手順が並びます。回答が届いたあとにこのメッセージを削除するには、
[`cleanup_progress: true`](#progress-bubble-cleanup-opt-in) を加えてください。

認識できない `tool_progress` の値（打ち間違いや、ほかのツールから写してきたモードなど）が、もっと表示してほしいという指定として扱われることはありません。
ゲートウェイはそれを一度だけログに記録し、プラットフォームごとの既定値をそのまま使います。そのため、既定の段階が `off` の Telegram の
チャットは静かなままです。

### `log` モード — チャットではなく監査用のファイルへ {#log-mode--audit-file-instead-of-chat-messages}

`display.tool_progress: log` を設定すると、進捗のふきだしはチャットに**まったく**送られません。代わりに、ツール呼び出しごとに 1 行が `~/.hermes/logs/tool_calls.log` に追記されます。これはローテーションする監査用のファイル（5 MB × 3 世代）で、通常のログと同じく秘密の値を伏せるフォーマッターを通すため、認証情報がディスクに残ることはありません。チャットを騒がせずにツール呼び出しの記録をすべて残したいときに使ってください。

### 状態を伝える言い回しを差し替える {#configurable-status-phrases}

時間のかかる処理の途中で出る状態表示（「まだ作業中です…」のようなハートビート）は、言い回しのカタログから選ばれます。組み込みの既定値は `gateway/assets/status_phrases.yaml` に入っています。`HERMES_HOME` の下にファイルを置けば、エージェントごと持ち運べる形で自分の言い回しを足せます。

- `~/.hermes/status_phrases.yaml`、または `~/.hermes/status_phrases/` 内の任意の `*.yaml`（決まった置き場所として自動で読み込まれます）
- あるいは設定で相対パスを指す方法もあります。

```yaml
display:
  status_phrases:
    path: status_phrases/whatsapp.yaml  # relative to HERMES_HOME
    mode: append                        # append (default) or replace
```

言い回しのファイルは、表示の場面（`status`、`generic`）を文字列の一覧に対応づけます（1 つの場面につき最大 80 個、それぞれ 160 文字まで）。絶対パスと `..` による外への参照は無視されるので、設定はエージェントごと持ち運べる状態を保てます。使われるのは設定した言い回しの文字列だけで、ツールの引数、コマンド、推論のテキストが状態表示に差し込まれることはありません。

### モデルのコンテキストにメッセージの時刻を入れる {#message-timestamps-in-model-context}

既定では無効です。有効にすると、Hermes は**モデルのコンテキストの中で**
**利用者の**メッセージそれぞれの先頭に、人が読める時刻
（例: `[Tue 2026-04-28 13:40:53 CEST]`）を付けます。エージェントがメッセージの送られた時刻を把握できるので、
時間に関する推論（「今朝おたずねの件ですが…」、間が空いたことに気づく、など）に役立ちます。アシスタントのメッセージやシステムプロンプトには
**付きません**。

```yaml
gateway:
  message_timestamps:
    enabled: false   # set true to show send-times to the model
```

保存される記録はいつもきれいなままです。この切り替えに関係なく時刻はメッセージの
メタデータとして保存されるので、あとから有効にしても過去のメッセージの
送信時刻が出ますし、再生のたびに前置きが重なることもありません。

有効にすると、ボットは作業しながら状態のメッセージを送ります。

```text
💻 `ls -la`...
🔍 web_search...
📄 web_extract...
🐍 execute_code...
```

## バックグラウンドのセッション {#background-sessions}

プロンプトを別のバックグラウンドセッションで走らせると、メインのチャットの反応を保ったまま、エージェントに独立して作業させられます。

```
/bg Check all servers in the cluster and report any that are down
```

Hermes はすぐに受け取りを返します。

```
🔄 Background task started: "Check all servers in the cluster..."
   Task ID: bg_143022_a1b2c3
```

### 仕組み {#how-it-works}

`/bg` のプロンプトごとに、非同期で動く**別のエージェントのインスタンス**が生まれます。

- **独立したセッション** — バックグラウンドのエージェントは自分の会話履歴を持つ自分のセッションを持ちます。いまのチャットの文脈は一切知らず、渡したプロンプトと、そのメッセージに添付したものだけを受け取ります。
- **ボイスメモとファイル** — `/bg` と一緒に送ると、ふつうのメッセージと同じ形でバックグラウンドのエージェントに届きます。ボイスメモは文字に起こされ、画像は内容の説明に変換され、それ以外のファイルは保存先のパスで伝えられます。ボイスメモにキャプションを付けられるプラットフォームでは、キャプションを `/bg` だけにすると、録音そのものがプロンプトになります。Discord と Slack では、`/bg` と一緒に送った音声ファイルも、種類を問わず文字に起こされます。返信先のメッセージにあるファイルも渡され、あなたのものではないという印が付きます。
- **設定は同じ** — いまのゲートウェイの設定から、モデル、プロバイダー、ツールセット、推論の設定、プロバイダーの振り分けを受け継ぎます。
- **待たされない** — メインのチャットは完全に応答したままです。作業中もメッセージを送ったり、別のコマンドを実行したり、さらにバックグラウンドの作業を始めたりできます。
- **結果の受け取り** — 作業が終わると、結果はコマンドを実行した**のと同じチャットやチャンネル**に、「✅ Background task complete」の前置き付きで送られます。失敗したときは「❌ Background task failed」とエラーが出ます。

### バックグラウンドのプロセスの通知 {#background-process-notifications}

バックグラウンドのセッションを走らせているエージェントが `terminal(background=true)` で長く動くプロセス（サーバー、ビルドなど）を起動したとき、ゲートウェイは状態の更新をチャットへ送れます。`~/.hermes/config.yaml` の `display.background_process_notifications` で調整します。

```yaml
display:
  background_process_notifications: concise    # concise | all | result | error | off
```

| モード | 受け取るもの |
|------|-----------------|
| `concise` | 完了時に 1 行の状態メッセージ。失敗したときは出力の末尾を少し添える（既定値） |
| `all` | 動作中の出力の更新**と**、出力の末尾を添えた最後の状態メッセージ |
| `result` | 出力の末尾を添えた最後の状態メッセージだけ（終了コードにかかわらず） |
| `error` | 終了コードが 0 以外のときだけ、出力の末尾を添えた最後の状態メッセージ |
| `off` | プロセスの監視メッセージを一切送らない。CLI・TUI・Desktop でもこの設定が効き、バックグラウンドのプロセスの完了やハートビートでエージェントが起こされなくなります（サブエージェントの結果では、これまでどおり起こされます） |

環境変数でも設定できます。

```bash
HERMES_BACKGROUND_NOTIFICATIONS=result
```

`terminal(background=true, notify_on_complete=true)` を使うと、終わったプロセスが新しいエージェントの応答を始め、エージェント自身が結果を報告するので、別の状況行は送られません。例外は、そのプロセスを起動した応答がまだ続いている間にプロセスが終わった場合です。このときは完了が次の応答として列に入り、その応答が終わるまで黙っているのではなく、1 行の `concise` 状況がすぐに届きます（モードが `off` のとき、または `error` で終了コードが 0 のときは届きません）。

### 使いどころ {#use-cases}

- **サーバーの監視** — 「/bg Check the health of all services and alert me if anything is down」
- **時間のかかるビルド** — 会話を続けながら「/bg Build and deploy the staging environment」
- **調べもの** — 「/bg Research competitor pricing and summarize in a table」
- **ファイルの整理** — 「/bg Organize the photos in ~/Downloads by date into folders」

:::tip
メッセージングのプラットフォームでのバックグラウンドの作業は投げっぱなしで大丈夫です。待つ必要も、様子を見に行く必要もありません。終わればそのチャットに自動で結果が届きます。
:::

## サービスの管理 {#service-management}

### Linux（systemd） {#linux-systemd}

```bash
hermes gateway install               # Install as user service
hermes gateway start                 # Start the service
hermes gateway stop                  # Stop the service
hermes gateway status                # Check status
journalctl --user -u hermes-gateway -f  # View logs

# Lingering (keeps the user service running after logout):
# `hermes gateway install` tries `loginctl enable-linger <user>` without sudo first.
# Run this manually only if non-root lingering was denied or unavailable:
sudo loginctl enable-linger $USER

# Or install a boot-time system service that still runs as your user
sudo hermes gateway install --system
sudo hermes gateway start --system
sudo hermes gateway status --system
journalctl -u hermes-gateway -f
```

ノート PC や開発用のマシンではユーザーサービスを使ってください。ログイン状態に関係なく起動時に立ち上がってほしい VPS や画面のないホストでは、システムサービスを使います。

:::danger 独自の `ExecStopPost` で強制終了する drop-in を足さないでください
Hermes が入れるユニットは、`KillMode=mixed` と `KillSignal=SIGTERM` ですでにゲートウェイをきれいに終了させ、更新や `/restart` が正しく再起動するように `Restart=always` と `RestartForceExitStatus` を使っています。`ExecStopPost=/bin/kill -9 $MAINPID` のような systemd の drop-in を足さ**ない**でください。`ExecStopPost` はきれいな再起動も含めて*あらゆる*停止で発火するため、生まれたばかりのインスタンスが安定する前に `SIGKILL` してしまい、`Restart=always` がすぐまた起動します。結果は終わりのない再起動のループです（Telegram では再起動のメッセージが大量に流れます）。すでに足してしまっているなら外してください。`systemctl --user edit hermes-gateway`（システムサービスなら `sudo systemctl edit hermes-gateway`）で `ExecStopPost` の行を消し、`systemctl --user daemon-reload` を実行します。
:::

### `systemctl restart` / `stop` を直接使ってもきれいに終わります {#direct-systemctl-restart--stop-exits-cleanly}

入れられるユニットには `ExecStop=` が書かれていて、`SIGTERM` が届く前に `$MAINPID` に対して「これは予定された停止だ」という印を残します。そのため、サービスを直接止めたり再起動したりしても、意図した操作として扱われます。ゲートウェイは処理を出し切り、`gateway_state=stopped` を保存して、終了コード `0` で終わります。ジャーナルにも、きれいな停止と起動が並ぶだけで `Failed with result exit-code` の行は出ません。

```bash
systemctl --user restart hermes-gateway   # or: sudo systemctl restart hermes-gateway
```

進行中のエージェントのターンを大事にしたいときは、`hermes gateway restart` のほうを使ってください。こちらはゲートウェイに先に処理を出し切るよう頼み（`SIGUSR1` を送り、再起動を待つ時間の上限を守ります）、入れ替わったプロセスが立ち上がるまで待ちます。素の `systemctl restart` は、いま動いているプロセスを systemd の都合で止めます。Hermes を更新したあとは、`hermes gateway restart` を一度実行して、動作中のサービスに `ExecStop=` の行が入った新しいユニットを読み直させてください（入っているユニットが古いままの間は、`hermes gateway status` が警告します）。

入れられるユニットは、`systemctl reload hermes-gateway` も `SIGUSR1` に割り当てています。つまり Hermes にとっての `reload` は、処理を出し切ってからプロセスが終了し、監視役（supervisor）が起動し直すことを意味します。プロセスの中で設定を読み直す操作では**ありません**。入れ替わったプロセスが立ち上がるのを CLI に待たせて確かめたいときは、`hermes gateway restart` を使ってください。

:::tip 画面のない VM では、ユーザーサービス＋ linger で root を求められずに済みます
システムサービスは再起動のたびに root を必要とします。`hermes update` の最後に走る自動のゲートウェイ再起動も同じです。`hermes update` を root 以外で実行すると、パスワードなしの `sudo systemctl` を試み、それが使えなければ再起動を飛ばして `sudo systemctl restart hermes-gateway` のコマンドを表示します（対話的なパスワードの入力待ちで止まることはありません）。例外は、このホーム自身のシステムユニットで、入っている `ExecStart` がこのインストールの生成する内容ともう一致しない場合です。そのまま再起動すると、新しい依存関係に対して以前の Python が起動しかねないため、更新はユニットを動かしたままにして、先にユニットを書き直す root のコマンド（`sudo env HERMES_HOME=<home> hermes gateway restart --system`）を表示します。パスワードなしの `sudo` が使える場合は、更新前の一時停止の段階で更新自身がユニットを止めて再起動します。この再起動では、いま説明した確認は行われません。

ログインしない画面のない VM なら、linger を有効にした**ユーザー**サービスにすれば、root を一切使わずに同じ「起動時に立ち上がる」挙動が得られます。

```bash
hermes gateway install              # installs user service and tries non-root `loginctl enable-linger`
sudo loginctl enable-linger $USER   # only if install reports linger was denied / unavailable
```

こうしておけば、`hermes update` は特権なしでゲートウェイを再起動できます。システムサービスのままにしたい場合は、更新を `sudo hermes update` で実行するか、サービス用のアカウントに systemctl のパスワードなし sudo を与えてください。たとえば `sudo visudo -f /etc/sudoers.d/hermes-gateway` に次のように書きます。

```
hermes ALL=(root) NOPASSWD: /usr/bin/systemctl --no-ask-password reset-failed hermes-gateway*, /usr/bin/systemctl --no-ask-password start hermes-gateway*, /usr/bin/systemctl --no-ask-password restart hermes-gateway*
```
:::

よほどの理由がないかぎり、ユーザー側とシステム側のゲートウェイのユニットを両方入れたままにしないでください。起動・停止・状態確認の挙動があいまいになるため、両方を見つけると Hermes が警告します。

入れたユニット（または launchd の plist）は、そこに固定された `HERMES_HOME` のものです。別のホームから起動したゲートウェイ（たまたま同じサービス名になるテスト用や使い捨てのホームなど）が、それを書き換えることはありません。`gateway run`、`start`、`restart`、`install --force` は両方のホームを示したメッセージを出して断り、ファイルには手を付けません。既存のサービスを意図して今のホームに向け直すときは、`hermes gateway install --force-unit-path` を実行してください。

:::note コンテナの中では、システム側しか選べません
`hermes gateway install`（と `hermes gateway setup` のウィザード）は、コンテナの中で動いていることを Hermes が見つけると、**ユーザー**側のサービスを入れることを断ります。ユーザーのユニットは `~/.config/systemd/user` に置かれるため、そのホームがホスト側からマウントされていると（podman や distrobox）、ホストの `systemd --user` が同じユニットを有効にして起動してしまいます。つまり、同じボットのトークンを取りにいくゲートウェイが 2 つ動くことになります。ゲートウェイはコンテナの主プロセスとして動かす（`hermes gateway run` に、コンテナの再起動の方針を付ける）か、systemd を PID 1 にしたコンテナなら、分けられたシステム側に入れてください。`sudo hermes gateway install --system --run-as-user <user>` です。
:::

:::info 複数のインストール
同じマシンで複数の Hermes を（`HERMES_HOME` のディレクトリを分けて）動かしている場合、それぞれが別の systemd サービス名を持ちます。既定の `~/.hermes` は `hermes-gateway` を、ほかは `hermes-gateway-<hash>` を使います。`hermes gateway` のコマンドは、いまの `HERMES_HOME` に対応するサービスを自動で選びます。
:::

### macOS（launchd） {#macos-launchd}

```bash
hermes gateway install               # Install as launchd agent
hermes gateway start                 # Start the service
hermes gateway stop                  # Stop the service
hermes gateway status                # Check status
tail -f ~/.hermes/logs/gateway.log   # View logs
```

生成される plist は `~/Library/LaunchAgents/ai.hermes.gateway.plist` に置かれます。3 つの環境変数が入ります。

- **PATH** — インストール時のシェルの PATH をそのまま、venv の `bin/` と `node_modules/.bin` を先頭に足したもの。これで、WhatsApp のブリッジのようなゲートウェイの子プロセスからも、自分で入れたツール（Node.js、ffmpeg など）が使えます。
- **VIRTUAL_ENV** — Python の仮想環境を指し、ツールがパッケージを正しく解決できるようにします。
- **HERMES_HOME** — ゲートウェイを自分の Hermes のインストールに結び付けます。

:::tip インストール後に PATH が変わったら
launchd の plist は静的なファイルです。ゲートウェイを設定したあとで新しいツールを入れた（nvm で新しい Node.js を入れた、Homebrew で ffmpeg を入れた、など）ときは、もう一度 `hermes gateway install` を実行して新しい PATH を取り込んでください。ゲートウェイは古くなった plist を検出して自動で読み直します。
:::

:::info 起動せずにインストールする
plist には `RunAtLoad` が設定されているので、読み込むとゲートウェイが起動します。`hermes gateway install --no-start-now` は、`hermes gateway setup` で「Start the gateway now?」に No と答えたときと同じく、plist を書くだけで読み込みません。この場合、ゲートウェイは次にログインしたとき、または `hermes gateway start` を実行したときに起動します。launchd がすでに動かしているゲートウェイは、止まるのではなく、新しい plist で読み直されます。
:::

:::info ローカルネットワークへのアクセス（LAN の機器に "No route to host" で失敗する）
macOS のローカルネットワークのプライバシー保護は、ソケットを launchd がそのジョブのために起動した実行ファイルに結び付けて判断します。素の venv の Python にはアプリとしての身元がないため、launchd から動かしたゲートウェイは LAN 上のホスト（Home Assistant、ローカルのモデルサーバーなど）に届きませんでした。同じ URL がターミナルからは通るのに、接続はすべて `errno 65 No route to host` で失敗し、許可を求める画面も一度も出ませんでした。そこで、生成される plist はゲートウェイを `/usr/bin/osascript` 経由で動かします。JXA の `system()` 呼び出しが、対話用のイベント待ちループを持たずにゲートウェイを起動し、macOS はその子プロセスを osascript 自身のものとして扱い、osascript は Apple のプラットフォームバイナリなので、この確認の対象外になります。`ps` には `osascript → stderr_timestamp → gateway run` と表示されます。停止、再起動、KeepAlive の動きはこれまでとまったく同じです。古い Hermes で入れた plist は、`hermes gateway install` で（または次の `hermes gateway start` で）新しくなります。

サービスを入れていない場合も、Hermes が代わりに起動するゲートウェイ（Hermes Desktop、チャットや TUI のクライアント、`hermes update` のあとの再起動）は同じ仕組みで動きます。このときは `com.nousresearch.hermes.runtime.<id>` というラベルの、一回限りの launchd ジョブになります。普通の子プロセスのままだと、起動したアプリが終了した時点で LAN にアクセスできなくなります。そうなると macOS はゲートウェイ自身をアクセスの責任者とみなし、接続を拒否するためです。この一回限りのジョブは `~/Library/LaunchAgents` に入ることはなく、ログイン時に起動することも、launchd に再起動されることもありません。責任者のアプリが osascript になるので、このゲートウェイに対して macOS が出すファイルアクセスの確認（書類、ダウンロードなど）には、Hermes ではなく **osascript** の名前が表示されます。
:::

:::tip `hermes auth add` / `hermes auth reset` のあとに新しい認証情報を反映させる
エージェントは 1 つのゲートウェイプロセスの中でスレッドとして動きます。子プロセスになるのはツールのサブプロセス（ターミナルのコマンド、ブラウザー）だけで、これらがプロバイダーの認証情報を持つことはありません。動いているゲートウェイは、`auth.json` から取り込んだ `openai-codex` のログインについては、そのエントリが `exhausted` や `dead` になったあとプールが次にそれを選んだ時点で読み直します（`hermes auth add openai-codex` で追加したエントリは独立したアカウント扱いで、読み直されません）。すべてのセッションを一度に新しいログインへ切り替えたいときは、ゲートウェイを再起動します。ただし、いきなり終了させるのではなく、処理の終わりを待つ経路を選んでください。

- `hermes gateway restart` は、ゲートウェイに（SIGUSR1 で）手が空いたときに再起動するよう伝えます。ゲートウェイは応答を続けながら、実行中の処理がなくなった最初の時点で終了し（それまでは `agent.restart_after_turn_timeout` 秒ごと、既定では 1800 秒ごとに、まだ何を待っているかを警告します）、launchd の `KeepAlive` に再起動させます。新しいプロセスは `auth.json` を最初から読み直します。
- `launchctl kickstart -k gui/$UID/ai.hermes.gateway` は代わりに SIGTERM を送ります。ゲートウェイは実行中のチャットのターンを `agent.restart_drain_timeout`（既定は `0`。つまりすぐに中断します。利用者にはその旨が伝わり、次のメッセージでターンが再開します）のあとで中断し、cron の実行と api_server（`/v1`）の実行には `agent.cron_drain_timeout`（既定 30 秒）を与え、ツールのサブプロセスを終了させて自身も終了し、そのあと launchd が再起動します。古いプロセスからは何も残らないので、再起動したあともセッションが `401` で失敗するなら、別のゲートウェイプロセスにつながっています。`hermes gateway status`（と `launchctl list | grep hermes`）で 2 つ目の PID がないか確かめ、たとえば手で起動した `hermes gateway run` があれば、そちらも止めてください。
:::

:::info 複数のインストール
Linux の systemd サービスと同じく、`HERMES_HOME` のディレクトリごとに別の launchd ラベルが割り当てられます。既定の `~/.hermes` は `ai.hermes.gateway` を、ほかは `ai.hermes.gateway-<suffix>` を使います。
:::

### Windows（タスク スケジューラ） {#windows-task-scheduler}

```powershell
hermes gateway install               # Register the Hermes_Gateway Scheduled Task (runs at logon)
hermes gateway start                 # Start the gateway hidden, without a console window
hermes gateway stop                  # Drain and stop the service
hermes gateway status                # Check status, including registration drift
```

登録されるタスクは、`%USERPROFILE%\.hermes\gateway-service\` に生成される `.vbs` のランチャーを `wscript.exe` で実行します。ランチャーは `python.exe -m hermes_cli.main gateway run` をウィンドウを出さずに起動して、**すぐ終了します**。これは意図した作りです。`wscript.exe` にはコンソールがないので、ログオン時に `cmd.exe` 上のゲートウェイを終わらせてしまう `CTRL_CLOSE_EVENT` を受け取りません。また、子プロセスがそれぞれコンソールを一瞬表示することもなく、ゲートウェイは隠れたコンソールを 1 つだけ引き継ぎます（`hermes_cli/gateway_windows.py::_build_gateway_vbs_script` を参照）。

:::warning RestartOnFailure が守るのはランチャーで、ゲートウェイではありません
ランチャーはゲートウェイを起動した時点で戻るので、タスク スケジューラが見ているのはランチャーの終了コードだけです。登録されたタスクの `<RestartOnFailure>` の設定は、`wscript.exe` 自体がゲートウェイを起動できなかったときにしか働きません。あとからゲートウェイが落ちたり終了させられたりしても、**再起動はされません**。Windows でのゲートウェイの自動再起動は、ゲートウェイ自身が持つプロセス内の再起動の経路（`/restart`、更新、`hermes gateway restart` コマンド）に頼っています。外から終了させられたゲートウェイは、`hermes gateway start` か `schtasks /Run /TN <task>` を実行するまで止まったままです。
:::

`hermes gateway install` は、そのときのテンプレートからタスクを書き出します。古いビルドで登録したタスクは、そうしないと古い設定（`RestartOnFailure` がない、ログオン時の `Delay` がない、ランチャーのコマンドラインが古い）をいつまでも持ち続けます。`hermes gateway status` は、登録済みのタスクといまのテンプレートを比べて、古いままなら次のように知らせます。

```
⚠ Scheduled Task registration predates the current template (missing: RestartOnFailure, LogonTrigger Delay; version 1.3 vs 1.4)
  Repair: hermes gateway start  (or: hermes gateway install)
```

`hermes gateway start` と `hermes update` も同じ比較を行い、ずれているタスクをいまのテンプレートから自動で登録し直します（Linux の systemd のユニットを入れ直すのと同じです）。`schtasks` が管理者権限なしでは受け付けないときは、管理者の承認を求められる `hermes gateway install` を実行し直してください。タスクを読み出せない場合、この確認は何も言わずに飛ばされます。見ているのは Hermes が受け持つ数か所（タスクのバージョン、`RestartOnFailure`、ログオンのトリガーの遅延、ランチャーの引数）だけなので、ほかの場所を意図して書き換えていても指摘されません。

## プラットフォームごとのツールセット {#platform-specific-toolsets}

プラットフォームごとに専用のツールセットがあります。

| プラットフォーム | ツールセット | できること |
|----------|---------|--------------|
| CLI | `hermes-cli` | すべて使える |
| Telegram | `hermes-telegram` | ターミナルを含む全ツール |
| Discord | `hermes-discord` | ターミナルを含む全ツール |
| WhatsApp | `hermes-whatsapp` | ターミナルを含む全ツール |
| WhatsApp Cloud API | `hermes-whatsapp` | ターミナルを含む全ツール（Baileys ブリッジとツールセットを共有） |
| Slack | `hermes-slack` | ターミナルを含む全ツール |
| Google Chat | `hermes-google_chat` | ターミナルを含む全ツール |
| Signal | `hermes-signal` | ターミナルを含む全ツール |
| SMS（Labs プラグイン） | `hermes-sms` | ターミナルを含む全ツール。`sms` Hermes Labs プラグインが提供します |
| メール | `hermes-email` | ターミナルを含む全ツール |
| Home Assistant（プラグイン） | `hermes-homeassistant` | 全ツール + HA の機器操作（ha_list_entities, ha_get_state, ha_call_service, ha_list_services）。`homeassistant` カタログプラグインが提供します |
| Mattermost | `hermes-mattermost` | ターミナルを含む全ツール |
| Matrix | `hermes-matrix` | ターミナルを含む全ツール |
| DingTalk（Labs プラグイン） | `hermes-dingtalk` | ターミナルを含む全ツール。`dingtalk` Hermes Labs プラグインが提供します |
| Feishu/Lark（プラグイン） | `hermes-feishu` | 全ツール + 公式の `feishu` プラグインが提供する `feishu_doc` / `feishu_drive` のドキュメントコメント用ツール |
| WeCom（Labs プラグイン） | `hermes-wecom` | ターミナルを含む全ツール。`wecom` Hermes Labs プラグインが提供します |
| WeCom Callback（Labs プラグイン） | `hermes-wecom-callback` | ターミナルを含む全ツール。`wecom` Hermes Labs プラグインが提供します |
| Weixin（プラグイン） | `hermes-weixin` | ターミナルを含む全ツール。公式の `weixin` プラグイン（既定で導入済み）が提供します |
| BlueBubbles | `hermes-bluebubbles` | ターミナルを含む全ツール |
| QQBot（プラグイン） | `hermes-qqbot` | ターミナルを含む全ツール。公式の `qqbot` プラグイン（既定で導入済み）が提供します |
| Yuanbao（Labs プラグイン） | `hermes-yuanbao` | 全ツール + `yuanbao` Hermes Labs プラグインが提供する `yb_*` のツール（グループ・DM・スタンプ用） |
| Microsoft Teams | `hermes-teams` | ターミナルを含む全ツール |
| API Server | `hermes-api-server` | 全ツール（`clarify` と `text_to_speech` を除く。プログラムからの利用には対話する相手がいないため） |
| Webhooks | `hermes-webhook` | ターミナルを含む全ツール |
| Raft（Labs プラグイン） | `hermes-raft` | 起こすためだけの経路。メッセージの入出力にはエージェントが Raft の CLI を使う。`raft` Hermes Labs プラグインが提供します |

## 複数のプラットフォームをまたぐゲートウェイの運用 {#operating-a-multi-platform-gateway}

ゲートウェイはたいてい複数のアダプターを同時に動かします（Telegram + Discord + Slack など）。ここから先は、すべてのプラットフォームにまたがる日々の運用の話です。

### `/platforms` コマンド {#platforms-command}

ゲートウェイが動き出したら、つながっている CLI のセッションやチャットから `/platforms` のスラッシュコマンドを使って、ゲートウェイ全体を再起動せずに個々のアダプターを確認・操作できます。

```
/platforms list                  # show all adapters and their state
/platforms pause <name>          # stop dispatching new messages to one adapter
/platforms resume <name>         # re-enable a paused adapter
```

`/platforms list` は、各アダプターが `running` なのか、（手動で）`paused` なのか、`paused-by-breaker`（後述）なのかを表示します。一時停止してもアダプターは読み込まれたままで、バックグラウンドのループも生きています。届いたメッセージは捨てられますが、接続そのものは開いたままなので、再開は一瞬です。

より広い状態のまとめを出すコマンド [`/platforms`](/hermes/docs/reference/slash-commands/#info) も併せてご覧ください。

### 起動時に依存関係をまだインストール中のプラットフォーム {#a-platform-still-installing-its-dependencies-at-startup}

ゲートウェイの起動時に、有効にしたプラットフォームの依存関係が足りない場合、インストールはバックグラウンドで進み、ほかのプラットフォームはそれを待たずに接続します。インストールが終わるまで、`/platforms list` と `hermes status` ではそのプラットフォームが `retrying`（試行 0 回）と表示されます。インストールが成功すると、プラットフォームは自動で接続します。失敗すると、対応が必要なものとして印が付き（足りないものの名前はゲートウェイのログに出ます）、そのプロファイルが再スキャンされるか、ゲートウェイが再起動したときにインストールをやり直します。インストールは 1 つずつ実行されます。インストール中に `/platforms pause` で止めたプラットフォームは、インストールが終わっても止まったままです。`/platforms resume <name>` で起動できます。

複数のプロファイルを受け持つゲートウェイでは、担当するプロファイルのプラットフォームも同じようにバックグラウンドでインストールされ、実行時の状態は `<profile>:<platform>` という名前で記録されます。`/platforms list`、`pause`、`resume` が対象にするのは、ゲートウェイ自身のプロファイルだけです。担当するプロファイルのプラットフォームを、インストールが終わっても接続させたくない場合は、そのプロファイルの `config.yaml` で `platforms.<name>.enabled: false` を設定してください。

### 認証情報が `.env` に残ったままプラットフォームを無効にする {#disabling-a-platform-whose-credentials-are-still-in-env}

`~/.hermes/config.yaml` の `platforms.<name>.enabled: false` が最終的な決め手です。
そのプラットフォームの認証情報が環境変数に残っていても（`TELEGRAM_BOT_TOKEN`、
`WEIXIN_TOKEN`、`HASS_TOKEN`、`EMAIL_*`、`TWILIO_ACCOUNT_SID` など）、送信専用の
ツールが動き続けるようにプラットフォームの設定には引き継がれますが、
アダプターが起動することはもうありません。

```yaml title="~/.hermes/config.yaml"
platforms:
  weixin:
    enabled: false   # wins over WEIXIN_TOKEN in .env
```

以前の版では、このキーに関係なく、認証情報があるというだけで 12 個の
プラットフォーム（Weixin、WhatsApp Cloud、Home Assistant、メール、SMS、DingTalk、Feishu、
WeCom、WeCom callback、BlueBubbles、QQ Bot、Yuanbao）が有効に戻っていました。
それに頼っていた場合に黙って動かなくなることのないよう、いまは起動時に該当するプラットフォームごとに
WARNING を 1 行ずつ記録します。

```
Platform 'weixin' is explicitly disabled by platforms.weixin.enabled: false in config.yaml,
so the credentials found in the environment (WEIXIN_TOKEN, WEIXIN_ACCOUNT_ID) will NOT start
its adapter. Environment credentials no longer override an explicit disable. Remove the key
or set platforms.weixin.enabled: true to turn it back on.
```

`enabled` のキーをまったく書かなければ、環境変数だけの挙動のままです。認証情報が
あればアダプターが起動します。

### 引き継いだプロキシを無視する（`gateway.trust_env`） {#ignoring-an-inherited-proxy-gatewaytrust_env}

既定では、どのプラットフォームのアダプターもゲートウェイの環境にある `HTTP_PROXY` /
`HTTPS_PROXY` / `NO_PROXY`（と `SSL_CERT_FILE`）に従い、
macOS のシステムのプロキシを自動で検出します。Windows のタスクスケジューラや
サービスマネージャーから起動したゲートウェイは、対話的なシェルからは見えないプロキシを
引き継いでしまうことがあります。まだ起動していないローカルの Clash や V2Ray の待ち受けなどです。その結果、ポーリングのたびに
`Cannot connect to host 127.0.0.1:7890` が記録されます。引き継いだ
プロキシをすべてのアダプターでまとめて無効にするには、次のようにします。

```yaml title="~/.hermes/config.yaml"
gateway:
  trust_env: false
```

プラットフォームごとに明示したプロキシの変数（`DISCORD_PROXY`、`TELEGRAM_PROXY`、
`MATRIX_PROXY` など）は引き続き有効です。変更したらゲートウェイを再起動してください。

### 自動のサーキットブレーカー {#automatic-circuit-breaker}

各アダプターはサーキットブレーカーに包まれています。再試行できる失敗（ネットワークの一瞬の途切れ、レート制限の応答、上流の 5xx の応答、WebSocket の切断）が続くとブレーカーが落ち、アダプターは自動で一時停止し、ほかに生きているプラットフォームが設定されていればそのホームチャンネルへ運用者向けの通知が送られ、構造化されたログの行が出力されます。

ブレーカーは自動では**復帰しません**。手で `/platforms resume <name>` を実行するまで開いたままです。これは意図した挙動です。プラットフォームの障害が続いているときに、ゲートウェイが再接続を繰り返して暴れるのは望ましくないからです。

### プラットフォームが一時停止したときに見る場所 {#where-to-look-when-a-platform-is-paused}

アダプターが一時停止していたら、次を確認してください。

1. **ゲートウェイのログ**（`~/.hermes/logs/gateway.log`、または systemd / launchd のユニットのログ）。プラットフォーム名と `circuit breaker`、`paused`、`disabled` で検索します。ブレーカーが落ちたイベントには失敗の回数と最後のエラーが含まれます。
2. **`/platforms list`** の出力。いまの状態と直近の理由が分かります。
3. **提供元の稼働状況のページ**（Telegram の Bot API の状況、Discord の状況など）。ブレーカーが落ちたのはプラットフォーム側が不健全だったからです。復旧するまでは再開しないでください。

上流が復旧したら、`/platforms resume <name>` でブレーカーを解除し、アダプターを再び構えさせます。

### 再起動の通知 {#restart-notifications}

ゲートウェイが再起動したとき（または処理中のセッションを抱えたまま停止したとき）、各プラットフォームのホームチャンネルへ「エージェントが戻りました」「エージェントが中断されました」というメッセージを 1 回だけ送れます。これは `config.yaml` の `gateway_restart_notification` のフラグでプラットフォームごとに制御し、既定値は `true` です。

ホームチャンネルに届く「シャットダウンします」と「オンラインに戻りました」のお知らせは、必ず対になっています。ゲートウェイが止まることをホームのチャットに一度伝えたら、何によって止まったか（`/restart`、`hermes gateway restart`、あるいは `systemctl restart` のようなサービスマネージャー）に関係なく、次に起動したときにオンラインに戻ったことを伝えます。`--replace` で引き継いだ場合は、どちらのお知らせも送りません。入れ替わったゲートウェイがそのまま応答を続けるからです。短いあいだに何度も停止が続く場合（再起動のループ）は、シャットダウンのお知らせを最大 `gateway.restart_loop_guard.max_restarts` 件まで送ります（既定は 3 件。お知らせどうしの間隔が `max_gap_seconds` 未満のあいだは、一続きのループとして数えます）。そのあとは、ゲートウェイが止まらずに動き続けるようになるまで何も送りません。同じ設定は、セッションを自動で再開するときの再起動ループのブレーカーにも使われます。

送り先は、`platform` と `chat_id` の両方を含む `home_channel` オブジェクトで指定します。

```yaml
gateway:
  platforms:
    telegram:
      home_channel:
        platform: telegram
        chat_id: "123456789"
      gateway_restart_notification: false   # opt out for this platform
    discord:
      home_channel:
        platform: discord
        chat_id: "987654321"
      # gateway_restart_notification omitted → defaults to true
```

にぎやかなプラットフォームや優先度の低いプラットフォームでは切り、主に使っているチャットでは残す、という使い分けができます。通知は、処理中のセッションが何件あったかに関わらず、再起動ごとに 1 回だけ送られます。

まだ送れないお知らせは、捨てずに取っておかれます。対象は、ホームチャンネルへのお知らせと、`/restart` を送ったチャットへの「restarted successfully」の返信です。プラットフォームがまだ再接続の途中のこともあれば、Telegram が最初のポーリングの成功を待っていることもあります。ゲートウェイは、そのプラットフォームが再接続するか、送信の経路が使えるようになった時点でお知らせを送ります。30 分たっても届けられなかった `/restart` の返信は破棄されます。

### 入力中インジケーター {#typing-indicators}

エージェントがメッセージを処理しているあいだ、ゲートウェイは対応しているプラットフォームで入力中の状態を表示します。Telegram・Discord・Signal では「入力中…」のふきだし、Slack ではアシスタントの「is thinking…」の状態です。これは `config.yaml` の `typing_indicator` のフラグでプラットフォームごとに制御し、既定値は `true` です。

```yaml
gateway:
  platforms:
    slack:
      typing_indicator: false   # don't show "is thinking…" on Slack
    telegram:
      # typing_indicator omitted → defaults to true
```

インジケーターが邪魔なプラットフォームでは `typing_indicator: false` を設定してください。Slack の「is thinking…」の状態をうるさく感じる人もいます（Slack の Assistant API を使う都合で、表示中は入力欄が一時的に使えなくなります）。無効にしてもインジケーターが消えるだけで、メッセージの配送などほかの動きは変わりません。このフラグは共通なので、同じキーがどのプラットフォームでも使えます。

### ゲートウェイの再起動をまたいだセッションの再開 {#session-resume-across-gateway-restarts}

ツール呼び出しや生成の途中でゲートウェイが停止すると、その影響を受けたセッションに `restart_interrupted` の印が付きます。次の起動時、ゲートウェイはそれぞれについて自動再開を予約します。利用者にはチャットに短い案内が届き（「再起動後に何かメッセージを送ってください。続きから再開してみます。」）、返事をした時点で、最後に確定したターンからセッションが再開します。

再開するのは実際に途中だったターンだけで、それぞれ1回しか再開しません。ターンがすでに終わっていたチャットは、落ちる少し前まで動いていたというだけで、もう一度返事をされることはありません。エージェントが返信を書き終えたあと、送る前にゲートウェイが止められた場合は、返信を作り直すのではなく、保存しておいた返信を（「Recovered reply」の知らせを付けて）届けます。

この挙動は既定で有効で、ゲートウェイの起動時にログに残ります。

```
Scheduled auto-resume for N restart-interrupted session(s)
```

設定は要りません。案内が不要なら、そのプラットフォームで `gateway_restart_notification: false` を設定してください。

### スマートフォンに合わせた進捗の既定値 {#mobile-friendly-progress-defaults}

Telegram はたいていスマートフォンの受信箱なので、既定値もその画面に合わせてあります。

- **`tool_progress`** の既定値は **`off`** です。ツールごとの足あとがチャットを埋め尽くすことはありません。
- **`busy_ack_detail`** の既定値は **`off`** です。作業中の受け取り確認や長時間処理のハートビートは簡潔なままです（`iteration 21/60` のようなデバッグの詳細は出ません）。
- **`interim_assistant_messages`** は **有効のまま**です。ターンの途中で出る本物のアシスタントのつぶやき（これから何をするかをモデルが実際に語るもの）は、雑音ではなく信号だからです。
- **`long_running_notifications`** も **有効のまま**です。その場で書き換わる「⏳ Working — N min」のふきだしが数分ごとに更新されるので、30 分も `typing…` を眺め続けずに済みます。

こうしたプラットフォームごとの既定値が効くのは、同じキーが `display:` の直下に書かれていないあいだだけです。グローバルな `display.tool_progress`、`display.show_reasoning`、`display.busy_ack_detail`、`display.interim_assistant_messages`、`display.long_running_notifications` はすべてのプラットフォームに効き、その既定値を置き換えます。古い `cli-config.yaml.example` から写した `config.yaml` はこの 5 つをすべてグローバルに設定しており、古い初回の `hermes setup` は `tool_progress: all` を書き込んでいました。プラットフォームごとの既定値に戻すには、それらの行を消してください。

有効のままにしてある既定値を切ったり、プラットフォームごとに詳しい進捗表示に戻したりできます。

```yaml
display:
  platforms:
    telegram:
      # Re-enable the tool-progress stream
      tool_progress: new
      # Show "iteration N/M, running: tool" in heartbeats and busy acks
      busy_ack_detail: true
      # Or quiet them entirely
      interim_assistant_messages: false
      long_running_notifications: false
```

### 警告とエラーの通知（任意で止める） {#warning-and-error-notifications-opt-in-suppression}

警告とエラーの自動通知は、既定では表示されます。これらの通知を止めたい場合は、
`suppress_warning_notifications` を全体か、特定の窓口ごとに有効にします。

```yaml
display:
  suppress_warning_notifications: true
  platforms:
    telegram:
      suppress_warning_notifications: false
```

この例では、全体では通知を止めつつ、Telegram でだけ表示を残しています。設定を書かないか
`false` にすれば、これまでどおり届きます。プラットフォームごとの指定が優先され、`null` は
上位の設定を引き継ぎます。値が不正な場合、通知は止まりません。

この設定が対象にするのは、エンジンの自動的な警告、再試行やフォールバックの診断、監視機構と
データベースの知らせ、cron の失敗通知、Kanban の失敗通知、バックグラウンドや委任の診断、
アダプターが出すエラーの知らせです。黙るための印に対するお知らせ（"The model returned only a silence marker..."）も
対象です。チャットのプラットフォームで通知を止めていると、グループチャット、チャンネル、スレッドで素の `[SILENT]`/`NO_REPLY` で
終わった正常なターンは、[`allow_silence`](#per-platform-and-per-room-intentional-silence) を設定したときと同じように黙ったままになります。
ただし、そのルームかプラットフォームで `allow_silence: false` を設定している場合は別です。ダイレクトメッセージでは
お知らせが残ります。失敗した結果、途中までの結果、中断された結果、空の結果は、これまでどおりに表示されます。
メッセージングのプラットフォーム、CLI/TUI の表示、API の
通知表示のいずれにも効きます。区分けをするのは出す側です。利用者の依頼や普通の実行結果に
警告らしい文言が含まれていても、言い回しで選り分けられることはありません。

止めるのは見せ方だけで、動き自体は変わりません。これまでどおりのログ、保存された診断の内容、
再試行の判断、失敗の状態、スケジューラーの記録、通知のしおりはそのまま残ります。診断だけを
目的とした内部からの呼び起こし（サブエージェントやクレジットの失敗、Kanban の異常終了の知らせ）も、
これまでどおりエージェントのターンとして動きます。エージェントがその失敗に対処でき、セッションの
履歴も食い違わないようにするためで、そのターンの料金もふだんどおりかかります。伏せられるのは、
頼んでいない文章・メディア・ストリーミングの見せ方だけです。承認や確認を求める操作、コマンドや
API の直接の結果、依頼して得た結果が、成功にすり替えられたり捨てられたりすることはありません。
診断の文章が隠れていても、API の失敗のフラグ・ステータスコード・利用量は正しいままです。

cron の `failure_deliver` は、これまでどおり届け先を決めます。そこで自動の失敗の知らせを出すかどうかは、
その届け先の警告に関する設定が決めます。止められた配信は、送信に成功したと偽ることなく処理されます。
すでに受け付けられた配信は、その配信としての identity と結果を保ちます。

方針は、持ち主のエージェントと論理的な届け先ごとに決まります。エージェントのターンはそのターンの方針に従い、
独立した通知や後回しにされた配信は、それぞれの配信の時点で方針を判断します。すでに届いたメッセージが
取り消されることはありません。通知を止めても、その裏にある失敗が直るわけでも、ログの出力先が増えるわけでもありません。

### 進捗のふきだしの片づけ（任意） {#progress-bubble-cleanup-opt-in}

ツールの進捗のメッセージ、「まだ作業中です…」のハートビート、状態のコールバックのふきだしは、最終の応答が届いたあとに自動で削除させることもできます。`display.platforms.<platform>.cleanup_progress` でプラットフォームごとに有効にします。

```yaml
display:
  platforms:
    telegram:
      cleanup_progress: true
    discord:
      cleanup_progress: true
```

既定値は `false` です。この設定に従うのは、アダプターが `delete_message` を実装しているプラットフォームだけです（いまのところ Telegram と Discord）。失敗した実行では片づけを**行いません**。足あととしてふきだしを残すためです。

## 次に読むもの {#next-steps}

- [Telegram の設定](/hermes/docs/user-guide/messaging/telegram/)
- [Discord の設定](/hermes/docs/user-guide/messaging/discord/)
- [Slack の設定](/hermes/docs/user-guide/messaging/slack/)
- [Google Chat の設定](/hermes/docs/user-guide/messaging/google_chat/)
- [WhatsApp の設定](/hermes/docs/user-guide/messaging/whatsapp/)
- [WhatsApp Business Cloud API の設定](/hermes/docs/user-guide/messaging/whatsapp-cloud/)
- [Signal の設定](/hermes/docs/user-guide/messaging/signal/)
- [SMS（Twilio）](/hermes/docs/user-guide/messaging/sms/)（Hermes Labs プラグイン）
- [メールの設定](/hermes/docs/user-guide/messaging/email/)
- [Home Assistant との連携](/hermes/docs/user-guide/messaging/homeassistant/)（プラグインカタログ）
- [Mattermost の設定](/hermes/docs/user-guide/messaging/mattermost/)
- [Matrix の設定](/hermes/docs/user-guide/messaging/matrix/)
- [DingTalk](/hermes/docs/user-guide/messaging/dingtalk/)（Hermes Labs プラグイン）
- [Feishu/Lark](/hermes/docs/user-guide/messaging/feishu/)（公式プラグイン）
- [WeCom](/hermes/docs/user-guide/messaging/wecom/)（Hermes Labs プラグイン）
- [WeCom Callback](/hermes/docs/user-guide/messaging/wecom-callback/)（Hermes Labs プラグイン）
- [Weixin（WeChat）](/hermes/docs/user-guide/messaging/weixin/)（公式プラグイン、既定で導入済み）
- [BlueBubbles の設定（iMessage）](/hermes/docs/user-guide/messaging/bluebubbles/)
- [Photon の設定（iMessage）](/hermes/docs/user-guide/messaging/photon/)
- [QQ Bot](/hermes/docs/user-guide/messaging/qqbot/)（公式プラグイン、既定で導入済み）
- [Yuanbao](/hermes/docs/user-guide/messaging/yuanbao/)（Hermes Labs プラグイン）
- [Microsoft Teams の設定](/hermes/docs/user-guide/messaging/teams/)
- [Teams の会議の処理経路](/hermes/docs/user-guide/messaging/teams-meetings/)
- [Microsoft Graph の Webhook 受信](/hermes/docs/user-guide/messaging/msgraph-webhook/)
- [LINE の設定](/hermes/docs/user-guide/messaging/line/)
- [ntfy の設定](/hermes/docs/user-guide/messaging/ntfy/)
- [SimpleX Chat](/hermes/docs/user-guide/messaging/simplex/)（Hermes Labs プラグイン）
- [Open WebUI と API サーバー](/hermes/docs/user-guide/messaging/open-webui/)
- [Raft](/hermes/docs/user-guide/messaging/raft/)（Hermes Labs プラグイン）
- [IRC](/hermes/docs/user-guide/messaging/irc/)（Hermes Labs プラグイン）
- [Buzz の設定](/hermes/docs/user-guide/messaging/buzz/)
- [A2A（エージェント間の連携）の設定](/hermes/docs/user-guide/messaging/a2a/)
- [Webhook](/hermes/docs/user-guide/messaging/webhooks/)
