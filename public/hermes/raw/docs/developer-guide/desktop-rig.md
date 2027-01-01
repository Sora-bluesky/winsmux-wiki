---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "デスクトップ検証環境（Desktop Rig）: 変更前後のスクリーンショットと実機テスト"
description: "コマンド 1 つで、任意の git ref の画面なしデスクトップアプリ、任意のバージョンの模擬リモートマシン、費用のかからないモデルを起動し、CDP 経由でシナリオのスクリプトを動かして、撮った画面を公開します"
upstream_path: developer-guide/desktop-rig.md
upstream_blob: 12b24aa8b165a81cb672a51f184c8bb18f8a76be
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/desktop-rig
---

# デスクトップ検証環境（Desktop Rig） {#desktop-rig}

`just desktop-rig` は、デスクトップアプリの変更前後のスクリーンショットや実機テストに必要な検証環境を組み立てます。
時間のかかる部分は次の実行まで使える状態で残し、片付けでは自分が起動したものだけを正確に終了させます。

デスクトップアプリの変更について、本物のアプリが本物のバックエンドと通信している証拠が必要なときに使います。
たとえば、PR に載せる `main | head` のスクリーンショット、Electron ブリッジをまたぐクリック操作の確認、リモートマシン上の古い Hermes に対してアプリが正しく動くかの確認です。
レンダラーだけを確かめるなら、`apps/desktop` にある Vitest と Playwright のテストのほうが手軽です。

## 1回の実行の中身 {#what-one-run-is}

- **アプリのレグ**: レグごとに、ヘッドレスの Electron と Vite 開発サーバーを1組ずつ起動します。対象は git の ref（`origin/main`、
  sha、`<sha>~2`、`v1.0.2`、`pr:<number>`）か、既存のチェックアウトのパスです。各レグは、専用の
  偽の `HOME`/`HERMES_HOME`/XDG ディレクトリ、専用の Electron `userData`、CDP ポートを持ちます。
- **偽のマシン**: マシンごとに `hermes gateway run` と `hermes serve` の組を、任意の ref やタグで起動します
  （`HEAD` は最後のレグのツリーを指します）。どのレグにも各マシンの専用コピーが用意され、トークン接続として
  あらかじめ保存されます。バックエンドが信頼する開発用レンダラーのオリジンは1つだけ
  （`HERMES_DESKTOP_DEV_SERVER`）であり、一方のレグの更新確認やチャットが
  もう一方のレグの証拠に混ざってはいけないためです。
- **偽のモデル**: すべてのホームの接続先として設定される、ループバックの OpenAI 互換サーバーです。どのターンにも
  `done` と答え、`<run>/requests.jsonl` に記録します。課金は一切発生しません。

## コマンド {#commands}

```bash
# Start a run (prints ports, CDP endpoints and per-step timings as JSON)
just desktop-rig up --leg main=origin/main --leg head=. \
    --machine "Studio box=HEAD" --machine "Cloud box=v1.0.2"

# Run a scenario against every leg, assert recorded values, save full-window PNGs
just desktop-rig shoot scripts/desktop_rig/scenarios/about_updates.py \
    --expect "main.window_machine_row=Cloud box" --expect "head.window_machine_row=Cloud box"

# Upload the shots to a new public gist (or --gist <id>), verify raw URLs, print a main|head table;
# --pr <N> also writes the table into that PR's body between desktop-rig markers. It uploads only
# the shots of the last `shoot` that finished with every `--expect` met, never PNGs a failed or
# older attempt left behind
just desktop-rig publish --legs main,head

just desktop-rig down --run "$run"  # stop your run (always pass the id `up` printed)
just desktop-rig status        # live runs; --all includes stopped ones
just desktop-rig gc --days 7   # drop cached trees and run dirs unused for 7 days
```

`up` は自分が失敗したときに `down` を実行するため、途中まで起動した環境が残ることはありません。

1台のホストでは、並行する複数の作業が検証環境を共有します。そのため `down` は、止める対象を推測しません。`--run` を付けない場合に実行を止めるのは、
動作中の実行が1つだけで、しかもそれをこのチェックアウトから起動したときに限られます（`up` がまだ構築している途中の実行も、
動作中として数えます）。それ以外の場合は、動作中の各実行の ID、経過時間、起動元のチェックアウト、レグを一覧表示し、
`--run <id>` の指定を求めます。

## シナリオ {#scenarios}

シナリオは `run(leg)` を持つ Python ファイルです。`leg` は CDP のページセッションを1つ操作します。

| 呼び出し | 動作 |
|---|---|
| `goto(route)` | ハッシュルートを設定します。例: `goto("/settings?tab=about")` |
| `switch_machine(label)` | ウィンドウを `label` という名前の保存済み接続に切り替えます（`None` は「このデバイス」） |
| `click(text)` / `click(selector=css)` | 表示中のコントロールを、信頼されたマウスイベントでクリックします |
| `wait_text(text)`、`wait_for(js_expr)` | 真になるまでポーリングします |
| `dom_text(selector)`、`eval(js_expr)` | DOM を読み取ります |
| `assert_redesign_shell()` | `html[data-shell=portal]` と `[data-slot=global-nav]` があることを確かめます |
| `shot(name)` | ウィンドウ全体の PNG を `<run>/shots/<leg>-<name>.png` に保存します。新デザインのシェル以外では撮影を拒否します |
| `record(key, value)` | `shoot --expect leg.key=value` で検証する値を記録します |

`shoot` は `run(leg)` の前に、新デザインのシェルが表示されるのを待ち、初回起動時のカードをクリックして進めます。
ビューポートは 1440 x 900 です。ヘッドレスの Electron は、CDP でサイズを上書きするまで数百ピクセルの幅でレイアウトします。この上書きは1本のソケットがつながっている間しか効かないため、シナリオは操作と撮影を1つのセッションで行います。
実際の書き方は `scripts/desktop_rig/scenarios/about_updates.py` を参考にしてください。

## キャッシュと保存場所 {#caches-and-where-things-live}

| 対象 | 場所 | 再利用されるとき |
|---|---|---|
| レグとマシンのチェックアウト | `<hermes home>/cache/desktop-rig/trees/<slot>`（detached worktree） | 同じスロットの次の実行。`git checkout --detach` は `node_modules` を残します |
| Node パッケージ | pnpm 自身の内容アドレス型ストア | `scripts/build/node-deps.mjs --reuse`（`--frozen-lockfile`、オフライン優先） |
| Electron バイナリ | `@electron/get` のダウンロードキャッシュ | `node-deps.mjs` の中で動く、リポジトリの `electron-runtime` 準備処理 |
| Python 環境 | 各ツリー専用の PM 環境（そのツリーのアクティベーション） | そのツリーを使うすべての実行 |
| 1回の実行 | `<hermes home>/cache/scratch/desktop-rig-<run>/` | `state.json`、ログ、偽のホーム、スクリーンショット |

スロットの名前は、レグごと（`leg-main`、`leg-head`）とマシンの ref ごと（`machine-v1.0.2-<hash>`）に付きます。ハッシュは ref の正確な文字列から作るので、短縮名が同じになる ref 同士でもツリーを共有しません。
そのため、新しい sha で実行しても、リンクし直すのはロックファイルで変わった分だけです。
チェックアウト間でシンボリックリンクは一切張りません。借りてきた `node_modules` や `.venv` は、もう一方のチェックアウトで次に `pm sync` が走ると向き先が変わってしまうからです。

**以前の「Electron の dist を借りる」方法を使わない理由:** Electron 42 以降、パッケージは `require` の時点でバイナリをダウンロードしなくなりました。そのため、単に `pnpm install` しただけでは `node_modules/electron/dist` は空のままです。
`node-deps.mjs` はインストール後に `electron-runtime` の準備処理を明示的に実行し、ロックファイルで固定されたバイナリをダウンロードキャッシュから展開します。

**Python:** アプリのレグは、自分のツリーのアクティベーション（`scripts/hermes-python`）を実行します。これがそのツリーの PM 環境を同期し、`<tree>/.hermes/bin/hermes` を配置します。Electron のバックエンドは、その環境の `venv/bin/python` で動きます。
マシンは、`desktop-rig` 自体が動いている環境の venv を使います（`--machine-python` で変更できます）。
偽のホームには venv のインタープリターが必要です。PM のストアにある Python に site-packages の `PYTHONPATH` を渡す形では、偽のホーム用に確定済みの環境がないと起動を拒否されます。

**About の「Desktop app」のバージョン:** 開発用（パッケージ化していない）Electron にはインストール情報の刻印がないため、この行にはアプリの `HERMES_HOME` を付けて実行した `<tree>/.hermes/bin/hermes --version` の結果が出ます。
このランチャーは `<HERMES_HOME>/installs/<key>` を通じて自分の環境を見つけますが、偽のホームにはそれがないので、そのままでは「Version unavailable」と表示されます。
そこで検証環境は、偽のホームの `installs/<key>` をツリー自身の記録にリンクし、各レグに実際のバージョンが表示されるようにしています。

## 片付けの保証 {#teardown-guarantees}

検証環境が起動するプロセスは、すべて専用のセッションで動き、環境変数に `DESKTOP_RIG_RUN=<run id>` を持ちます。`down` は次の順に処理します。

1. 記録しておいたルートプロセスを新しいものから順に、それぞれ**ルートを先に**止めます。まずルートだけに SIGTERM を送り、
   自分の子プロセスを回収し終えるのを待ってから、プロセスグループに残ったものへシグナルを送ります。Chromium は
   zygote や GPU の子プロセスが落ちると致命的とみなしてコアダンプを出すため、子から先に止めると
   普通の終了がクラッシュになってしまいます（この順序は、デスクトップのハング再現ハーネスで採用されたものです）。
2. 環境変数に実行タグを持つ、まだ生きているプロセス（Electron のレグが専用のセッションで
   起動したバックエンド）を、TERM、KILL の順で一掃します。
3. 記録したポートがすべて空いていることを確かめ、その実行のソケットディレクトリを削除します。

コマンドラインの部分一致でプロセスを探すことはなく、`hermes gateway stop` もサービスマネージャーも使いません。ユーザー自身のゲートウェイやアプリは実行タグを持たないので、対象になりません。

Chromium は unix ソケットを `TMPDIR` の下に作りますが、ソケットのパスは108バイトまでに制限されています。そのため、各レグはシステムの一時ディレクトリ直下に、実行ごとの短いソケットディレクトリを使います。これは `down` が削除します。

## 対象外 {#not-covered}

Linux 専用です（プロセスの記録に `/proc` を使い、ヘッドレスの Ozone で動かすため）。実際のプロバイダーを使うターンには対応しておらず、ホームは常に偽のモデルを指します。
パッケージ化したビルド（DMG、MSIX、AppImage）のレグは対象外です。それらにはリリース用のスモークテストのジョブを使ってください。
