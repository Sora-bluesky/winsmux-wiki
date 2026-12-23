---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "モデルカタログ"
description: "OpenRouter と Nous Portal のモデル選択リストを組み立てる、遠隔に置かれた一覧ファイルです。"
upstream_path: reference/model-catalog.md
upstream_blob: b67f5d5cac0608c05d303921ae960d5c42a456ae
sources:
  - https://hermes-agent.nousresearch.com/docs/reference/model-catalog
---

# モデルカタログ {#model-catalog}

Hermes は **OpenRouter** と **Nous Portal** 向けに選び抜いたモデルの一覧を、ドキュメントのサイトと同じ場所に置かれた JSON から取ってきます。こうしておくと、保守する側は `hermes-agent` を新しく出さなくても、選択画面に並ぶモデルを更新できます。

その JSON に届かないとき(オフライン、通信が遮断されている、置き場所の障害など)、Hermes は何も言わずに、CLI に同梱されているリポジトリ内の控えに戻ります。この一覧が原因で選択画面が壊れることはありません。最悪でも、いま入れている版に同梱されていた一覧が見えるだけです。

## 配信されている一覧の URL {#live-manifest-url}

```
https://hermes-agent.nousresearch.com/docs/api/model-catalog.json
```

`main` にマージされるたび、これまでどおり `deploy-site.yml` の GitHub Pages の仕組みで公開されます。おおもとは `apps/docs/public/api/model-catalog.json` にあります。リリース済みのクライアントには、今も GitHub の raw URL から `website/static/api/model-catalog.json` を取得するものがあるので、このファイルはバイト単位で同じ内容に保ってください。

## スキーマ {#schema}

```json
{
  "version": 1,
  "updated_at": "2026-04-25T22:00:00Z",
  "metadata": {},
  "providers": {
    "openrouter": {
      "metadata": {},
      "models": [
        {"id": "z-ai/glm-5.3",         "description": "default", "default": true},
        {"id": "moonshotai/kimi-k3",   "description": "recommended", "metadata": {}},
        {"id": "openai/gpt-5.4",       "description": ""}
      ]
    },
    "nous": {
      "metadata": {},
      "models": [
        {"id": "z-ai/glm-5.3", "default": true},
        {"id": "anthropic/claude-opus-4.7"},
        {"id": "moonshotai/kimi-k3"}
      ]
    }
  }
}
```

各項目の補足です。

- **`version`** — スキーマの版を表す整数です。将来スキーマが変わるとこの数字が上がります。Hermes は自分が解釈できない版の一覧を受け付けず、埋め込みの控えに戻ります。
- **`metadata`** — 一覧全体、プロバイダー、モデルのそれぞれの階層に置ける自由な辞書です。どんなキーでも書けます。Hermes は知らない項目を無視するので、スキーマの変更を待たずに注記(`"tier": "paid"`、`"tags": [...]` など)を足せます。
- **`description`** — OpenRouter だけで使います。選択画面のバッジの文字(`"recommended"`、`"free"`、`"default"`、または空)になります。Nous Portal では使いません。
- **`default`** — プロバイダーごとに、`"default": true` を付けられるのはちょうど 1 つです。そのモデルが **黙って選ばれる既定** になります。つまり、利用者がモデルを一度も選んでいないとき(GUI の初期設定の確認カード、`provider` は設定したが `model` は書いていないとき、`model.default` が空のとき)に Hermes が落ち着く先です。実行時はディスクの控えだけを見るので(`get_default_model_from_cache`)、頻繁に通る解決の経路が通信をすることはありません。控えが一つもないときは、リポジトリ内の定数 `PREFERRED_SILENT_DEFAULT_MODEL` に戻ります。この定数は、印の付いた項目と一致していなければなりません。こうしておくと、保守する側は新しい版を出さずに、黙って選ばれる既定を入れ替えられます。ここには、値段のいちばん高い旗艦ではなく、費用が安くて力のあるモデルを意図して置いています。
- **価格と文脈の長さ** は、この一覧には入っていません。取得のたびに、各プロバイダーの実際の API(`/v1/models` のエンドポイントや models.dev)から得ます。

## 取得のときの動き {#fetch-behavior}

| どんなとき | 何が起きるか |
|---|---|
| 選択画面を開いていないとき | 定期的な更新はありません。従来の CLI と TUI は、起動時に一度だけ、選択画面用の控えを裏側で準備します。このとき、ないか古くなった一覧と、提供元ごとのモデルの一覧を取りにいくことがあります。モデルの一覧を読むほかの処理でも、一覧が更新されることがあります |
| 選択画面を開き、ディスクの控えが新しい(`ttl_minutes` 以内、既定 20) | 一覧を取りにいきません。提供元ごとの一覧は別に更新されます |
| 選択画面を開き、ディスクの控えが古い | 保存済みの一覧をすぐに表示し、変わったかどうかを条件付きのリクエスト(`If-None-Match`)1 回で確かめます。`304`、または同じ内容の `200` が返れば、一覧を差し替えずに TTL を数え直します。開いている選択画面に反映されるのは、一覧が変わったときだけです |
| 選択画面を開いているあいだに、差し替えた一覧が届く | TUI と Desktop の選択画面はその場で更新され、選んでいるモデルもそのまま保たれます。OpenRouter の行は、裏側で OpenRouter の最新のカタログと照らして絞り直してから、少し遅れて更新されます。従来の CLI の `/model` は、表示する前に最大 1.5 秒だけ返答を待ちます。メッセージングの選択画面(Telegram、Discord、Slack)では、次に開いたときに新しい一覧が出ます |
| `/model --refresh`、`hermes model --refresh`、**Refresh models** | 一覧をその場で確かめ直し、すべての提供元に問い合わせ直します |
| 通信に失敗し、控えがある | 何も言わずに控えへ戻り、ログを 1 行だけ残します。その URL には 5 分間、再試行しません |
| 通信に失敗し、控えもない | 何も言わずにリポジトリ内の控えへ戻ります |
| 一覧がスキーマの検査に通らない | 届かなかったときと同じ扱いになります |

Hermes は一覧を `~/.hermes/cache/model_catalog.json` に保存します。隣の `model_catalog.confirmed.json` には、取得元の URL、ETag、確認した時刻、一覧のハッシュが記録されます。Hermes がこの記録を使うのは、ハッシュが保存済みの一覧と一致するときだけです。

### 画面のモデル選択に出る提供元ごとの一覧 {#per-provider-model-lists-in-the-gui-picker}

Desktop・TUI・ダッシュボードのモデル選択（`model.options`）は、提供元ごとの行を、ディスクに控えてある最新のカタログ（`~/.hermes/provider_models_cache.json`）から組み立てます。まだ何も控えがないときは、選び抜いた一覧を使います。選択を開いても、提供元の `/v1/models` への問い合わせや認証の確認を待つことはありません。古い控えや足りない控えは裏で別のスレッドが取り直し、次に開いたときに反映されます。そのため、遅い提供元や回数制限にかかった提供元、つながらない提供元が 1 つあっても、選択の画面全体が読み込み中のまま止まることはありません。控えを捨てて全部の提供元にその場で問い合わせるのは、**Refresh models**（または `/model --refresh`）という明示の操作です。

## 設定 {#config}

```yaml
model_catalog:
  enabled: true
  url: https://hermes-agent.nousresearch.com/docs/api/model-catalog.json
  ttl_minutes: 20
  providers: {}
```

`enabled: false` にすると、遠隔からの取得をまったくやめて、常にリポジトリ内の控えを使います。`ttl_minutes` は、取得または確認した控えを新しいとみなす時間を決めます。従来の `ttl_hours` キーも、明示的に設定すれば引き続き使えます。

### プロバイダーごとに URL を差し替える {#per-provider-override-urls}

第三者も、同じスキーマで自分の選定リストを置けます。プロバイダーごとに、独自の URL を指すよう書きます。

```yaml
model_catalog:
  providers:
    openrouter:
      url: https://example.com/my-openrouter-curation.json
```

差し替える側の一覧は、自分が扱いたいプロバイダーの部分だけ書けば十分です。他のプロバイダーは、これまでどおりおおもとの URL から解決されます。

### 選択画面からプロバイダーを隠す {#hiding-providers-from-the-picker}

`excluded_providers` を使うと、正しい資格情報があっても、特定のプロバイダーを `/model` の選択画面から隠せます。ふだんは使わない古いプロバイダーや試験用のプロバイダーの資格情報が残っているとき(`auth.json` に古い Copilot や OpenRouter のトークンが残っている、`gh` CLI 経由で見つかってしまう、など)に便利です。

```yaml
model_catalog:
  excluded_providers:
    - copilot
    - openrouter
    - openai
```

この除外は、プロバイダーが名乗りうるすべてのキー — Hermes の id と models.dev の id(組み込みで対応付けられたプロバイダー)、オーバーレイの pid と解決後の Hermes の slug(オーバーレイのプロバイダー)、正式な slug(正式なプロバイダー) — に対して、大文字と小文字を区別せずに照合されます。ですので `copilot` と 1 行書けば、どの区分から出てきたものであってもそのプロバイダーが隠れます。`/model` の選択画面はすべてこれに従います。ゲートウェイの対話形式・文字形式の選択画面、TUI の選択画面、対話形式の `hermes model` の選択画面です。空のリストを書いた場合(またはキー自体を書かない場合)は、何も起きません。

## 一覧を更新する {#updating-the-manifest}

保守する側の手順です。

```bash
# Re-generate from the in-repo hardcoded lists (keeps manifest in sync after
# editing OPENROUTER_MODELS or _PROVIDER_MODELS["nous"] in hermes_cli/models.py).
python scripts/build_model_catalog.py
```

そのあと、生成された 2 つのファイル `apps/docs/public/api/model-catalog.json` と `website/static/api/model-catalog.json` の両方を、`main` へ PR に出します。マージするとドキュメントのサイトが自動で配信され、数分のうちに新しい一覧が反映されます。

リポジトリ内の控えに入れるほどではない細かな metadata の変更なら、JSON を直に手で書き換えてもかまいません。生成スクリプトは便利道具であって、唯一のよりどころではありません。
