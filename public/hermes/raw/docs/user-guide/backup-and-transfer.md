---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "バックアップと移行"
description: "設定画面から、エージェント全体をバックアップしたり、手元のエージェントを Hermes Cloud のマシンへコピーしたりできます"
upstream_path: user-guide/backup-and-transfer.md
upstream_blob: 2c4ed201d3cf713e7293a71c0b71798781fdd7ee
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/backup-and-transfer
---

# バックアップと移行 {#backup--transfer}

Hermes Desktop(および Webapp)の **Settings ▸ Backup & Transfer** では、次の 2 つのことができます。

- **Back up** は、エージェント全体を 1 つのファイルに保存します。
- **Transfer to Hermes Cloud** は、このコンピューターにあるエージェントを Hermes Cloud のマシンへコピーし、すでにそこにあるエージェントと並べて置きます。この操作は元に戻せます。

Hermes Cloud 自体が提供している Webapp では、このセクションは **Backup** という名前になり、バックアップ機能だけが表示されます。そのタブ自体がすでにクラウド上のエージェントだからです。

## バックアップする {#back-up}

**Back up** を押すと、設定画面で表示中のエージェントに対して [`hermes backup`](/hermes/docs/reference/cli-commands/#hermes-backup) が実行され、そのあと zip ファイルの保存先を尋ねられます。この zip には Hermes のホームディレクトリ全体が含まれます。すべてのエージェント、メモリ、ペルソナ、スキル、会話、スケジュール済みのジョブ、設定に加えて、キーやログイン情報(`.env`、`auth.json`)も入っています。他人に渡さないよう大切に保管してください。復元するときは `hermes import <zip>` を実行します。

## Hermes Cloud へ移行する {#transfer-to-hermes-cloud}

**Hermes Cloud に移す理由は?** セクションの冒頭に、短い答えが表示されます。

- 常に動いている: このコンピューターがスリープ中でも電源が切れていても、エージェントは作業や応答を続け、スケジュール済みのジョブを実行します。
- モバイルアプリでもそのまま使える: 履歴も含めて、同じエージェントとスマートフォンからチャットできます。
- どこでも同じエージェント: デスクトップ、Web、モバイルのすべてが 1 つの場所とやり取りします。
- お使いのコンピューターはそのまま: 移行ではエージェントをコピーするだけで、元の場所からなくなることはありません。

1. セクションで求められたら Nous Portal にサインインします。サインインすると、Hermes Cloud 上のマシンが一覧表示されます。
2. クラウド上のマシンを選びます。
3. **Agents to copy** に、このコンピューターにあるすべてのエージェント(プロファイル)が表示名で並びます。最初はすべてにチェックが入っているので、ここに残しておきたいものはチェックを外します。
4. クラウド上のマシンですでに使われている名前のエージェントには、名前を変更する入力欄が表示され、空いている名前があらかじめ入力されます。入力されるのは `<name>-<this computer>` の形の名前で、既定のエージェントの場合はその表示名です(クラウド上のマシンには必ず専用の `default` があるためです)。選んだ名前がすべてクラウド上のマシンで空いていて、互いに重複していない状態になるまで、**Copy** は押せません。
5. **Copy N agents to &lt;cloud&gt;** をクリックします。

Hermes はまず、クラウド上のマシンがエージェントを既存のものと並べて受け取れるかを確認します(古いマシンの場合は Hermes の更新が必要だと表示され、代わりに置き換えられることはありません)。次に、選んだエージェントをこのコンピューターでひとまとめにし、数メガバイトずつコピーします。クラウド上のマシンは、それぞれを選んだ名前の **新しい** エージェントとして追加します。クラウド上のマシンにあるものが置き換えられたり統合されたりすることはなく、このコンピューターの内容も変わりません。クラウド上のマシンは、追加するときに名前をもう一度確認します。その間に別のエージェントが同じ名前を使っていた場合、そのエージェントだけは追加されず(データは一切書き込まれません)、完了画面にその旨が表示されます。ほかのエージェントは予定どおり追加されます。

**各エージェントと一緒にコピーされる内容:** メモリ、ペルソナ(SOUL.md)、スキル、チャット(エージェント自身の `state.db`。使用中でも整合性の取れた状態でコピーされます)、スケジュール済みのジョブ、設定、API キー(`.env`)です。クラウド上のマシン自身の Nous へのサインイン、Tool Gateway、Hermes の設定が上書きされることはありません。これらに当たる `.env` の項目は、コピーから取り除かれます。

**このコンピューターに残る内容:** サインイン情報(`auth.json`、OAuth ログイン)です。サインインのリフレッシュトークンは 1 回しか使えないため、コピーするとこのコンピューターでのサインインが使えなくなってしまいます。完了画面には、コピーした各エージェントがサインインしていたプロバイダーが一覧表示されるので、クラウド上のマシンでサインインし直せます。ログ、キャッシュ、このコンピューター固有の状態もコピーされません。

**メッセージングボット**(Telegram、Discord、Slack など)は、トークンと設定ごとコピーされますが、新しいエージェントではオフの状態になります。ボットのトークンは、同時に 1 つの起動中の Hermes でしか使えないため、引き続きこのコンピューターが応答を担当します。準備ができたら、**Messaging** ページでボットを 1 つずつ切り替えてください。このコンピューターではオフにし、クラウド側ではオンにします。

**スケジュール済みのジョブ** は、新しいエージェントでは一時停止された状態で届きます。そのため、どのジョブも引き続きこのコンピューターでだけ実行されます。準備ができたら、このコンピューターでは一時停止し、クラウド上のマシンでは再開してください。クラウド上のマシンにもともとあるエージェントのボットとジョブは、そのまま変わりません。

クラウド上のマシンで動作中のゲートウェイは、新しいエージェントが追加されるとすぐに、そのエージェントへの対応を開始します。ゲートウェイは再起動されません。

完了画面の **Undo** を押すと、この移行で追加されたエージェントだけが削除され、クラウド上のマシンのほかのものには影響しません。追加されたあとに削除し、同じ名前で作り直したエージェントは残ります。

**インポートは一度に 1 つ:** クラウド上のマシンは、自身が受け付けたインポートの記録を `backups/` フォルダーに残します。1 つのインポート(エージェントのコピー、`hermes cloud transfer --replace` によるエージェント全体の置き換え、または元に戻す操作)が実行されている間は、別のインポートを受け付けません。応答を受け取れずに要求を再送した場合は、2 つ目のコピーを開始せず、すでに開始されているコピーを見つけて引き継ぎます。

**Webapp からのサインイン:** Webapp は、このインストール環境自身の Nous Portal サインイン(Settings ▸ Providers)を使います。ブラウザーを別のコンピューターで開いている場合、クラウド上のマシンへのサインインは、そのコンピューターでは開けないアドレスで終わります。そのアドレスをセクションに表示される入力欄に貼り付けると、サインインが完了します。

**New cloud agent** を押すと Nous Portal が開き、そこで新しいエージェントを作成できます。Hermes Desktop からはまだエージェントを作成できませんが、`hermes cloud transfer --new` なら作成できます(後述)。

## コマンドラインから行う {#from-the-command-line}

VPS のように画面のないコンピューターでは、`hermes cloud` を使うと SSH 経由で同じことができます。このコマンドは、このインストール環境の Nous Portal サインインを使います。このコマンドが追加される前にサインインしていた場合は、`hermes auth add nous` でもう一度サインインし、Connect 画面で **Open, create and start your Hermes Cloud machines** にチェックが入ったままにしておいてください。

```bash
hermes cloud list                                   # your Hermes Cloud agents
hermes cloud transfer                               # pick a cloud machine, copy every agent into it
hermes cloud transfer --agent my-cloud              # copy every agent into this one
hermes cloud transfer --agent my-cloud --only work --only default=laptop   # only these, default renamed
hermes cloud transfer --new my-cloud                # create a cloud agent and copy into it
hermes cloud undo --agent my-cloud --transfer <id>  # remove the agents that transfer added
```

コマンドは、各エージェントとコピー先での名前を一覧表示し、コピーの前に確認を求めます。ターミナルで実行している場合、クラウド上のマシンですでに使われている名前のエージェントについては新しい名前を尋ねられ、空いている名前の候補が既定値として示されます。`--yes` を付けた場合(またはターミナルなしで実行した場合)、このような名前の重複があると、`--only NAME=NEWNAME` で名前を指定するまで受け付けられません。完了すると、エージェントのコピー先、オフにしたボットと一時停止したジョブ、クラウド上のマシンでやり直すサインイン、そしてそのまま実行できる `hermes cloud undo --transfer` のコマンド行が表示されます。コピーを送ったあとにクラウド上のマシンが応答しなくなった場合は、`The transfer stopped: ... It may still have added agents.` と表示され、このときも同じ元に戻すためのコマンド行が表示されます。コマンドは送信前に実行 ID を決めているため、元に戻す操作でそのコピーを見つけられます(コピーが届いていなければ何も行いません)。

### クラウド上のエージェントを丸ごと置き換える {#replacing-the-whole-cloud-agent}

`hermes cloud transfer --replace` は以前からある移行方法で、クラウド上のエージェント全体をこの Hermes で置き換えます([`hermes import --keep-host`](/hermes/docs/reference/cli-commands/#--keep-host-replace-an-agent-but-keep-its-hosts-setup))。クラウド上のエージェントの Nous へのサインイン、モデルとプロバイダー、Hermes Cloud のツール、スケジューラーの設定はそのまま残ります。クラウド上のエージェントは最初に自分自身のバックアップを取り、コマンドは `hermes cloud undo --agent <agent> --archive <undo point>` を表示します。Desktop では、この方法は提供されなくなりました。

代わりに手作業で行う場合は、次のようにします。
```bash
hermes backup -o my-agent.zip                 # on this computer
# copy my-agent.zip to the cloud agent, then on it:
hermes import my-agent.zip --keep-host        # prints the undo point
hermes import <undo point> --force --keep-host   # undo
```
