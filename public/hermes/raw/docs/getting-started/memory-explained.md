---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "やさしいメモリの説明"
description: "Hermes Agent が何を覚えるのか、プロファイルごとのメモリファイルの置き場所、保存した項目がシステムプロンプトに入るタイミング、書き込みの承認の仕組み、外部のメモリプロバイダーを追加する目安を説明します。"
upstream_path: getting-started/memory-explained.md
upstream_blob: 6f034ce217a5de82ffbacfda386e19960d48de18
sources:
  - https://hermes-agent.nousresearch.com/docs/getting-started/memory-explained
---

# やさしいメモリの説明 {#memory-in-plain-english}

まずは組み込みのメモリから使ってください。毎日使う好みは、自分のプロフィールに入れます。先週の会話の細かい内容を知りたいときは、過去のチャットを検索します。

1. **組み込みのメモリ。** 小さなファイルが2つあり、既定で有効です。
2. **自分のメモ。** 2つのメモリファイルとは別に、自分で管理するメモのフォルダです。場所を教えれば、Hermes がファイルツールで読めます。
3. **外部のメモリプロバイダー。** 組み込みのメモリと並んで動くプラグインで、セッションをまたいで思い出す機能を加えます。同時に動かせるのは1つだけです。

## 2つのファイル {#the-two-files}

| ファイル | 入っているもの | 既定の上限 | 設定キー |
|---|---|---|---|
| `MEMORY.md` | エージェントのメモ: 環境についての事実、プロジェクトの決まりごと、これまでの作業で得た教訓 | 2,200 文字（約 800 トークン） | `memory.memory_char_limit` |
| `USER.md` | 自分のプロフィール: 名前、好み、回答の書き方の希望 | 1,375 文字（約 500 トークン） | `memory.user_char_limit` |

`memory.memory_enabled` は `MEMORY.md` を、`memory.user_profile_enabled` は `USER.md` を制御します。どちらも既定は true です。false にすると、そのファイルへの書き込みも、プロンプトへの読み込みも止まります。

上限は既定値であり、固定の値ではありません。変更するには `hermes config set memory.memory_char_limit <number>`（または `memory.user_char_limit`）を使います。すでにファイルに入っている量より上限を小さくすると、ファイルが上限以内に戻るまで、新しい追加はできません。

## プロファイルごとのファイルの場所 {#where-the-files-live-by-profile}

- **既定のプロファイル:** `~/.hermes/memories/`。
- **名前付きのプロファイル:** Hermes ホームの下にある専用の memories フォルダ。標準のインストールでは `~/.hermes/profiles/<name>/memories/` です。

保存されたかどうかを確かめるときは、その会話を担当したプロファイルのファイルを開いてください。

## 何を入れるか {#what-goes-in}

来月になっても役に立つ事実を保存します。

- 好み: 「回答はプレーンテキストで」「イギリス英語で」。
- 環境: メモのフォルダの場所、Hermes が動いているマシン。
- 決まりごと: プロジェクトのテスト方法、どのブランチがリリース用か。
- 訂正: エージェントが犯した間違いのうち、繰り返してほしくないもの。

一度きりの用件、もう一度調べればわかること、生のログ、一時的なパスは入れません。来週火曜の会議は一度きりの用件です。メモのフォルダのパスはそうではありません。

## 文字数の上限 {#the-character-limit}

上限を超えてしまう保存は拒否されます。ツールは、保存すると上限を何文字超えるかを示すエラーを返し、ファイルは変わりません。

Hermes が場所を空けるために項目を捨てることはありません。エラーは、項目の削除か短縮を1回の再試行で済ませるよう、エージェントに求めます。

関連する事実は1つの項目にまとめてください。1つのプロジェクトについて短い項目を3つ書くより、同じ内容をはっきり書いた1つの項目のほうが、上限を使わずに済みます。

## 保存した項目が Hermes に見えるタイミング {#when-hermes-sees-a-saved-entry}

セッションの開始時に、Hermes は有効なメモリファイルのスナップショットを取り、システムプロンプトに使います。保存が完了するとファイルは変わります。プロンプトは、作り直されるまで前のスナップショットのままです。

次のときにプロンプトが作り直され、Hermes は有効なファイルを読み直します。

- `/new` で新しいセッションを開いたとき。
- 自動、または `/compress` で、コンテキストの圧縮が行われたとき。
- `hermes sessions refresh-prompts` を実行したとき。継続中のセッションは、次のターンでプロンプトを作り直します。

実行中のセッションでは、保存に成功したときの返答で書き込みを確認できます。返答には、ファイルの埋まり具合と項目の数が示されます。項目の一覧は出ません。何が保存されたかを見るには、ファイルを開いてください。

## 書き込みを承認する {#approving-writes}

既定では `memory.write_approval` は `false` で、エージェントからの保存はすぐに書き込まれます。保存の前に内容を確認したい場合は、`true` に設定します。

```bash
hermes config set memory.write_approval true
```

承認を有効にすると、次のどちらかが表示されることがあります。

- **CLI での承認の確認。** 項目を確かめて、保存を承認または拒否します。
- **保留中の書き込み。** Hermes が直接たずねられないときは、確認待ちとして項目を保管します。たとえばバックグラウンドでの保存は、ファイルではなく `/memory pending` に現れることがあります。

チャットでは、次のコマンドで書き込みを確認したり、設定を変えたりできます。

```text
/memory pending            list staged writes
/memory approve <id>       apply one staged write
/memory reject <id>        drop one staged write
/memory approval on        turn the gate on (or 'off') and save the setting
```

承認する前に項目を読んでください。`<id>` は、その項目の横に表示されている ID に置き換えます。この設定は `memory` ツールに適用されます。

## 何が保存されているかを確かめる {#checking-what-is-saved}

使用中のプロファイルのファイルを開きます。たとえば、標準の既定プロファイルを Unix シェルで使っている場合は次のとおりです。

```bash
cat ~/.hermes/memories/MEMORY.md
cat ~/.hermes/memories/USER.md
```

項目が見つからないというだけでは、モデルがメモリツールを使わなかったとは言い切れません。次の順に確かめてください。

1. **承認。** 承認待ちで止まっていれば、`/memory pending` にその書き込みが出ます。
2. **プロファイル。** 使用中のプロファイルの memories フォルダを見ているか確かめます。
3. **有効かどうか。** `memory.memory_enabled`（`MEMORY.md` 用）または `memory.user_profile_enabled`（`USER.md` 用）が true になっている必要があります。メモリのツールセットが無効だと、ツール自体が使えません。
4. **容量。** 上限を超える保存はエラーになり、何も書き込まれません。
5. **エラー。** チャットに出たツールの返答に、何が起きたかが書かれています。

5つとも問題がなかったときに限り、ツール名を挙げてもう一度頼んでください。「memory ツールを使って、この項目を今すぐ保存して」のように伝えます。

## 以前の会話を探す {#finding-an-earlier-conversation}

ローカルのデータベースに保存された会話を調べるには、`session_search` を使います。「先週、X について何を決めた？」のような質問では、新しいメモリの項目を増やすのではなく、元の会話を探してください。

## 外部のメモリプロバイダー {#external-memory-providers}

2つのファイルと検索だけでは足りないときに、外部のプロバイダーを追加します。たとえば、自分でメモを書かなくても、多くのセッションにまたがって自動で思い出してほしい場合です。

```bash
hermes memory setup      # choose and configure a provider
hermes memory status     # see what is active
hermes memory off        # turn off the external provider (built-in memory is unchanged)
```

外部のプロバイダーは組み込みのメモリと並んで動き、置き換えるものではありません。同時に動く外部のプロバイダーは1つだけです。カタログと設定の手順は、[メモリプロバイダー](/hermes/docs/user-guide/features/memory-providers/)のページにあります。

## もっと詳しく {#where-to-read-more}

- [ずっと残る記憶](/hermes/docs/user-guide/features/memory/)では、ツールの操作と設定キーをすべて説明しています。
- [どのファイルが何をするのか](/hermes/docs/user-guide/which-file-does-what/)では、メモリ、人格、コンテキストの各ファイルを1つの表にまとめています。
- [最初の1週間](/hermes/docs/getting-started/first-week/)では、好みを保存し、新しいチャットで試すまでを順に案内します。
