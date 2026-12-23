---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "最初の1週間"
description: "メモを1日の予定にまとめ、好みを1つ保存し、予定が変わったときの連絡文を下書きします。"
upstream_path: getting-started/first-week.md
upstream_blob: 2a27cf21d868039f3b4a27eb350caea99aaa2186
sources:
  - https://hermes-agent.nousresearch.com/docs/getting-started/first-week
---

# 最初の1週間 {#your-first-week}

[クイックスタート](/hermes/docs/getting-started/quickstart/)が終わったら、`hermes` でチャットを開きます。まず下の例を試し、次に自分のメモに置き換えてみてください。カレンダーやメールのアカウントをつなぐ必要はありません。

## 1. 1日の予定を立てる {#1-plan-your-day}

次の内容をチャットに貼り付けます。

```text
Make a short daily brief from these notes. Put timed events in order,
then list anything I still need to confirm. Use only the notes.

- Pick up the cake at 16:00.
- The library books are due back by noon.
- Dinner is at 19:00. We're still waiting for the restaurant address.
```

**予定の確認:** 図書館が最初で、次がケーキ、その次が夕食です。住所は「確認すること」に入っているのが正解です。Hermes が住所を提案してきたら、どのメモから取ったのかを示すように頼んでください。

## 2. 次回のために好みを1つ保存する {#2-save-one-preference-for-next-time}

時刻の書き方の好みなど、何度も伝えていることを1つ思い浮かべてください。角かっこの中の文を、残しておきたい好みに置き換えます。何も保存したくなければ、この手順は飛ばしてください。

```text
Use the memory tool to save this one preference to my user profile:
[my preferred time format]
If I left the brackets in place, ask me for the preference instead of saving it.
```

**保存の確認:** Hermes が承認を求めてきたら、まず内容を読んでください。書き込みが保留になっている場合は、`/memory pending` と入力し、保存したい項目の ID を付けて `/memory approve <id>` を使います。

標準のインストールで既定のプロファイルを使っている場合は、`~/.hermes/memories/USER.md` をテキストエディターで開きます。Hermes にもう一度保存を頼む前に、自分の好みが書かれているか探してください。別のプロファイルを使っている場合や、項目が見つからない場合は、[やさしいメモリの説明](/hermes/docs/getting-started/memory-explained/)をご覧ください。

## 3. 予定の変更を友人に伝える {#3-tell-friends-about-a-change-of-plan}

`/new` で新しいチャットを開きます。何が変わったのかを Hermes が推測しなくて済むように、変更後の内容を貼り付けてください。

```text
Draft a short message for our dinner group. Don't send it.
Dinner has moved from 19:00 to 19:30 at 12 Willow Lane.
Ask people to reply if the new time doesn't work.
```

**下書きの確認:** いつどこに集まるのか、誰が返事をする必要があるのかが、友人に伝わる文になっていますか？ 時刻の書き方を保存した場合は、Hermes が新しい時刻をどう書いたかも確かめてください。グループチャットにコピーする前に、もっと短い文にするよう頼むこともできます。
