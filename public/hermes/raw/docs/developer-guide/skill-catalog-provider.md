---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "プラグインが提供する skill カタログ"
description: "プラグインのカタログを Skills に表示し、同意の確認とインストールをプロバイダー側で受け持つ方法"
upstream_path: developer-guide/skill-catalog-provider.md
upstream_blob: 0f890c44579d6fdee62e035e661109b5e6b6ae0a
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/skill-catalog-provider
---

# プラグインが提供する skill カタログ {#plugin-served-skill-catalogs}

:::caution Python SDK ではまだ対応していません
`hermes_sdk` は `ctx.register_skill_catalog` にまだ対応していません。カタログの期限は、この API を使うプラグインにも適用されます。2027年1月31日以降、プラグインカタログの CI は、[Python SDK](/hermes/docs/developer-guide/plugins/sdk-guide/) を使っていない Python プラグインを受け付けません。プラグインにこの API が必要な場合は、[今のうちに接続口（seam）の追加を依頼してください](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)。
:::

:::caution 実験的な機能
`ctx.register_skill_catalog` と `SkillCatalogProvider` は、通信に使うフィールドも含めて実験的な機能です。登録の結果として `None` が返ることがあります。プロセス内で動くプラグインと `plugins.isolation: host` のどちらにも対応しています。
:::

`plugin.yaml` で `skills.catalog` を宣言し、通常の手順で運用者の許可を得てください。`hermes_cli.skill_catalog.SkillCatalogProvider` のサブクラスを作り、`name`、`label`、`implementation_revision` をリテラルの文字列で定義してから、`ctx.register_skill_catalog(provider)` を呼び出します。登録が公開されるのは、プラグインの読み込みが成功した後だけです。プラグインの読み込みが解除されると登録も消えます。

## 同期メソッド {#synchronous-methods}

各メソッドは、プレーンな JSON のリクエストを1つ受け取り、`{"ok": true, "data": ...}` または `{"ok": false, "error": {"code": ..., "message": ...}}` を返します。対応していないメソッドは、コード `unsupported` を返します。

| メソッド | 入力（context のほかに渡すもの） | 成功時の内容 |
| --- | --- | --- |
| `availability` | なし | `state: ready|hidden|sign_in_required|unavailable`、`message` |
| `search` | `query`、`limit`（1〜100）、null も可の不透明な `cursor` | `items`、`next_cursor` |
| `inspect` | `id`、null も可の `version` | `entry`、`skill_md`、`files`、`preview_complete` |
| `installed` | `limit`、null も可の `cursor` | ローカルにインストール済みの `items`、`next_cursor` |
| `check` | `ids`、null も可の `cursor` | 更新の `items`、`next_cursor` |
| `review` | `action: install|update|uninstall`、`id`、null も可の `version` | 同意の対象を正確に示す計画 |
| `confirm` | `action`、`id`、不透明な `review_token`、重複のない `acknowledgements` | 操作の結果 |

コアは `context.profile_key`、`plugin_key`、`request_id`、`deadline_ms` を渡します。呼び出し側が別のホームを選んだり、権限を持ち込んだりすることはできません。ソースは `plugin.<sha256(exact-plugin-key)>.<catalog-name>` の形で、識別子はその後ろに `:<item-id>` を付けたものです。検索や一覧で見つかった各行には、ソースとプロバイダーの識別情報、それに community の信頼レベルをコアが付けます。

呼び出しは Starlette のリクエストスレッドで同期的に実行され、イベントループとその既定の executor の外で動きます。1つのプロセスで同時に実行できるカタログの呼び出しは、すべてのプロファイルを合わせて最大4件です。それを超えた呼び出しは、プロバイダーに渡される前に `busy` で失敗します。集約ルートでは標準の結果がそのまま残り、インストール状況を取得できないプロバイダーの操作は表示されません。プロバイダーが止まると、クライアントが切断しても、処理が戻るまで受け付け済みのリクエストとその枠がふさがったままになることがあります。

1回の呼び出しに使える時間は、`availability` と `installed` が10秒、`search` が15秒、`inspect` と `check` が20秒、`review` と `confirm` が60秒です。プロセス内のプロバイダーは、自分で期限を守る必要があります。ホスト分離で制限されるのは応答を待つ時間であり、転送路への書き込みのブロックやプラグインの実行そのものは制限されません。強制的なキャンセルは保証されません。

## 確認と結果 {#reviews-and-outcomes}

確認用の計画には `review_id,action,identifier,version,installation_revision,target_relative_path,summary,files,preview_complete,scan,acknowledgements_required,policy_revision,content_digest,setup_guidance,confirmable,review_token,expires_at_ms` が含まれます。files には、パス、サイズ、そして追加・置き換え・削除・変更なしの区別が入ります。スキャナーの検出結果には、変わらない ID、重大度、分類、ファイルと行、説明、同意が必要かどうかが付きます。確定できる計画とは、内容がそろっていて、スキャンのポリシーが allow か acknowledge で、必要な ID が過不足なく一致しているものです。

永続的な受領記録、バージョン・内容・ポリシー・所有者との正確な結び付け、トークンの有効期限、同意内容の正確な照合、冪等性、保留中の操作の再開は、プロバイダーが受け持ちます。実際の変更を行う前に、同意をもう一度検証してください。コアは確認用のトークンも操作の記録も保存せず、確定を再試行することもありません。確定の応答が失われた場合は `outcome_unknown` であり、失敗の証拠にはなりません。その後に通常の確認を行うときは、プロバイダーに残っている保留中の操作に結び付ける必要があります。確定すると、新たな変更を行うのではなく、その受領記録の続きから再開します。

結果には `operation_id,identifier,action,state,outcome,managed_state,message,installation_revision` が残ります。state は pending、completed、failed、unknown のいずれかです。pending と unknown では outcome が null になります。操作の状態を問い合わせるポーリング、結果を確定させるエンドポイント、独立した scan や reviewed のメソッド、変更用のファサードはありません。

## HTTP の構成 {#http-composition}

- `/api/skills/hub/official` には、必要に応じて `provider_sources` が加わります。`/sources` には、記述子と、インストール済みの識別情報の対応表が加わります。
- `/hub/search` は、プロバイダーの `source` と不透明なカーソルを受け付けます。クエリが送られるのは、`ready` と報告したプロバイダーだけです。すべてのソースを対象にした検索では、準備のできていないプロバイダーを飛ばし、件数を制限した最初のページを公開の結果とまとめます。コア側にページ送り用のキャッシュはありません。
- `/hub/preview`、`/hub/review`、`/hub/confirm` は、プロバイダーの識別子を直接そのプロバイダーに振り分けます。以前からある install、update、uninstall の別名では、内容を確認したうえでの確定が必要です。
- `/hub/updates` には、更新の候補と、ソースごとの `provider_errors` が加わります。更新の確認に対応していない場合もここに含まれます。「すべて更新」では、プロバイダーの更新は適用されません。
- `/api/skills` は、インストール先のパスを使ってプロバイダーの記録を結び付け、プロバイダーの出所、バージョン、リビジョン、操作を示します。インストール状況の取得に失敗しても、ローカルの一覧全体が使えなくなることはありません。

プロバイダーの識別子が、公開バンドルのインストーラーに渡ることはありません。カタログが設定されていなければ、標準のルートは通常どおりの応答を返します。カタログのメタデータによって、モデルへのプロンプトやツールの定義が変わることはありません。

## skill ごとの出所の記録 {#skill-local-provenance}

インストールする各 skill のディレクトリの中に、`SKILL.md` と並べて `.hermes-catalog.json` を置きます。ほかのファイルと同じアトミックな名前変更で公開してください。目印として扱われるのは、このファイルだけです。skill のルートより下にある同名のファイル（参照用のファイルや、`templates/` の下に独自の付属ファイルごと保管されたプラグインのツリーなど。入れ子の `SKILL.md` と並んでいても同じです）や、skills のルートにある同名のファイルは、普通のパスとして扱われます。プロバイダーの skill は skill のルートにインストールし、別の skill のフォルダの中には入れないでください。

```json
{"schema_version":1,"plugin_id":"my-plugin","source":"plugin.<digest>.team","identifier":"plugin.<digest>.team:item"}
```

最後にパスと名前を確かめてファイルシステムを変更する短い区間は、既存の公開 API である `tools.skill_usage.skill_file_lock` を `<profile>/skills/.locks/catalog.lock` に対して使い、ロックで囲んでください。ネットワークとスキャナーの処理は、ロックを取る前に済ませます。アンインストールでは、skill のディレクトリと目印をまとめて削除します。コアの許可証やロックを RPC で返してはいけません。

新規作成のとき、目印の付いた skill と名前が重なると、編集のポリシーにかかわらず拒否されます。プロバイダーは目印に `local_edits: "allow"|"refuse"` を設定できます（指定がなければ allow の扱いです）。ローカルでの編集・削除・アーカイブ・移動と、hub からの書き込みは、所有元のプラグインがインストールされていて、マニフェストで `skills.catalog` を宣言している間、このポリシーに従います。プラグインが無効なときや利用できないときも同じです。プラグインを削除した場合や、カタログを宣言していないプラグインの名前が目印に書かれている場合は、読み取れる目印の付いた skill は普通のローカル skill になります。目印が読み取れないときは、その skill だけが修復を促すメッセージとともに拒否されます。hub や URL からのインストールでは、バンドルに入っている目印は取り除かれるので、skill に目印を付けられるのはプロバイダーだけです。関係のないローカルの書き込みが、プロバイダーの稼働状況に左右されることはありません。以前からあるネイティブのインストールには、プロバイダーが読み込み時にローカルで目印を付けられます。この処理は何度行っても結果が変わりません。引き継ぎに失敗したときは、そのインストール1件だけが標準の保護の下に残ります。

ファイルの整合性の確認と復旧の確認は、プロバイダーが受け持ちます。プロバイダーの目印は、パッケージの内容のハッシュとアップロードから除いてください。この API には、コア側の射影、所有権のリース、バックグラウンドでの復旧、移行の記録、自動リリースのコマンドはありません。CLI への委任、評価、支払い、順位付け、自動インストールは対象外です。
