---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "Hermes Agent で Nemotron 3 Ultra を動かす"
description: "OpenRouter の無料版か NVIDIA Build を通して、NVIDIA Nemotron 3 Ultra を Hermes Agent で使う"
upstream_path: guides/run-nemotron-3-ultra-free.md
upstream_blob: ab77c2a6ed88fef37ff734e0c6f124f0adf10dd9
sources:
  - https://hermes-agent.nousresearch.com/docs/guides/run-nemotron-3-ultra-free
---

# Hermes Agent で Nemotron 3 Ultra を動かす {#run-nemotron-3-ultra-in-hermes-agent}

**Nemotron 3 Ultra** は NVIDIA の開かれた最前線のモデルで、Hermes Agent は最初から対応しています。

:::note Nous Portal での無料提供は終了しました
Nemotron 3 Ultra は、[Nous Portal](https://portal.nousresearch.com) で期間限定（2026 年 6 月 4 日〜18 日）で無料提供されていました。この提供は終了しており、`:free` 版は Nous Portal のモデル一覧に含まれていません。代わりに、下のどちらかの方法を使ってください。
:::

| 方法 | プロバイダー | モデル ID | 費用 |
|---|---|---|---|
| OpenRouter | `openrouter` | `nvidia/nemotron-3-ultra-550b-a55b:free` | 無料版（OpenRouter の無料枠の上限が適用されます） |
| NVIDIA Build | `nvidia` | `nvidia/nemotron-3-ultra-550b-a55b` | NVIDIA Build の API キーが必要。料金と上限は NVIDIA の案内を参照 |

## 方法 A — OpenRouter（無料版） {#option-a--openrouter-free-variant}

### 1. Hermes Agent をインストールする {#1-install-hermes-agent}

macOS / Linux / WSL2 / Android では、次を実行します。

```bash
curl -fsSL https://hermesagent.com/install.sh | bash
```

Windows では、次を実行します。

```powershell
iex (irm https://hermesagent.com/install.ps1)
```

中身を先に確かめたいですか。[`install.sh`](https://hermesagent.com/install.sh) をダウンロードして目を通してから実行してください。[デスクトップアプリ](/hermes/docs/user-guide/desktop/)を使い、セットアップの途中で OpenRouter を選ぶこともできます。

### 2. OpenRouter のキーを追加する {#2-add-your-openrouter-key}

[openrouter.ai/keys](https://openrouter.ai/keys) でキーを作ります。続けて `hermes model` を実行し、**OpenRouter** を選んで、聞かれたらキーを貼り付けます。`~/.hermes/.env` に自分で書き加えてもかまいません。

```bash
OPENROUTER_API_KEY=sk-or-...
```

### 3. 無料版を選ぶ {#3-select-the-free-variant}

`hermes model` で次を選びます。

```
nvidia/nemotron-3-ultra-550b-a55b:free
```

末尾の `:free` が、OpenRouter の無料版を選ぶ目印です。付いていないと有料版を使うことになります。

### 4. 話しかけてみる {#4-start-chatting}

```bash
hermes
```

## 方法 B — NVIDIA Build {#option-b--nvidia-build}

[build.nvidia.com/settings/api-keys](https://build.nvidia.com/settings/api-keys) で API キーを作り、`~/.hermes/.env` に書き加えます。

```bash
NVIDIA_API_KEY=nvapi-...
```

そのあとで次を実行します。

```bash
hermes chat --provider nvidia --model nvidia/nemotron-3-ultra-550b-a55b
```

既定のモデルにするには、`hermes model` を実行して **NVIDIA NIM** を選び、このモデルを選択します。ローカルや自社環境の NIM エンドポイントについては、[NVIDIA NIM](/hermes/docs/integrations/providers/#nvidia-nim) を参照してください。

## あとから切り替える {#switching-to-it-later}

- **デスクトップアプリ:** モデルの選択画面を開き、**nemotron 3 ultra** を検索して、接続したプロバイダーの下に出てくるものを選びます。
- **CLI / TUI:** セッションの中で `/model nvidia/nemotron-3-ultra-550b-a55b:free --provider openrouter` を実行します（NVIDIA Build の場合は、その ID に `--provider nvidia` を付けます）。`/model` だけ打てば選択画面が開きます。

## 困ったときは {#troubleshooting}

- **一覧にモデルが出てこない場合** 使う方法に合ったキー（`OPENROUTER_API_KEY` または `NVIDIA_API_KEY`）が設定されているかを確かめてから、もう一度 `hermes model` を実行してください。
- **OpenRouter で課金されている場合** 末尾が `:free` の ID を選び直してください。

## 関連ページ {#see-also}

- **[AI プロバイダー](/hermes/docs/integrations/providers/)** — 対応しているすべてのプロバイダーと設定方法
- **[Nous Portal で Hermes Agent を動かす](/hermes/docs/guides/run-hermes-with-nous-portal/)** — Portal のモデル、Tool Gateway、動作確認
- **[クイックスタート](/hermes/docs/getting-started/quickstart/)** — インストールから会話まで 5 分以内
