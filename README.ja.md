# Hermes Agent Wiki

[English](README.md) | [日本語](README.ja.md)

**https://wiki.winsmux.dev/** は[Hermes Agent](https://github.com/NousResearch/hermes-agent)の非公式・日本語wikiです。公式ドキュメント全ページの日本語版（毎日自動追随）に、逆引き・トラブル対処・モデルと料金などの独自ページをのせています。

## これは何

公式[Hermes Agent docs](https://hermes-agent.nousresearch.com/docs/)の全ページ（skillのページを含む）を日本語で読めるサイトです。NousResearchとは無関係の**非公式**プロジェクトです。

- **公式準拠**: ページ構成は公式と1対1です。コードブロックはバイト一致、見出しの階層とアンカー・リンクの並びは公式と同じであることを機械照合しています。訳のページに独自の手順は足しません。正本は常に公式docsで、各ページの末尾からたどれます
- **毎日追随**: 上流の差分を日次で検出し、変わったページだけ再翻訳して公開します
- **独自ページ**: 訳とは別に、日本語の読者向けに書いたページがあります。逆引き・トラブル・モデルと料金・無料枠で使う方法・Hermes Wingtips日本語版・Hermes Workshop日本語版など

## 構成

| パス | 中身 |
|---|---|
| `src/raw/docs/` | 翻訳済みページ（frontmatter 付き Markdown。1 上流ページ ⇔ 1 ファイル） |
| `src/pages/hermes/` | Astro ルーティング（`docs/[...slug].astro` が raw を全ページ静的生成） |
| `data/mirror-state.json` | 全ページの上流 blob SHA と翻訳状態 |
| `data/user-stories.ja.json` / `data/blueprints.ja.json` | JSX 由来ページ（User Stories / Automation Blueprints カタログ）の翻訳データ |
| `scripts/` | 同期パイプライン（下記） |

### 同期パイプライン

```text
mirror-extract.mjs   上流 → 翻訳用 Markdown 抽出・状態更新（未知の JSX は fail loud）
mirror-lint.mjs      構造照合: フェンス内容バイト一致・リンク順・アンカー列・禁止語
mirror-stories.mjs   User Stories データ（262件）の差分検出・翻訳マージ
mirror-blueprints.mjs Automation Blueprints カタログ（公式生成 JSON）への追随
aux-watch.mjs        JSX ページの殻・コンポーネントの上流変化を検知（手動対応用）
sync-skills.mjs / gen-all.mjs / gen-sidebar.mjs  索引とサイドバーの機械生成
```

翻訳は lint（構造照合）が全緑になるまで公開されません。lint が落ちたら訳文側を直します — 規則を弱めて通すことはしません。

## ビルド

```bash
npm install
npm run build
```

成果物は `dist/`（静的ファイルのみ、全文検索インデックス含む）。検索は [Pagefind](https://pagefind.app/) で、サーバー側の検索 API はありません。

## デプロイ

`main` への push で GitHub Actions が Cloudflare Workers の Static Assets へデプロイします（認証情報はリポジトリの Actions secrets）。ワーカースクリプトは置かず、静的配信のみです。カスタムドメイン `wiki.winsmux.dev` の DNS は wrangler の設定が宣言的に管理しています。

## フィードバック

訳の誤り・リンク切れは [Issues](https://github.com/Sora-bluesky/winsmux-wiki/issues) へ。ドキュメントの内容そのものへの指摘は上流の [NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent) が適切です。

## ライセンス / License

MIT（[LICENSE](LICENSE)）。公式ドキュメントの翻訳部分（`src/raw/docs/` など）は、Nous Research による原文の MIT License に従います。範囲と原文のライセンス全文は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) にあります。

MIT. The translated documentation is derived from the Hermes Agent docs (Copyright (c) 2025 Nous Research, MIT); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
