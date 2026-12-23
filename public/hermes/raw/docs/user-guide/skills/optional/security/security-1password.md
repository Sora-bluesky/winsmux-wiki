---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "1Password — op CLI を用意してサインインし、秘密の値を読み書きする"
description: "op CLI を用意してサインインし、秘密の値を読み書きする"
upstream_path: user-guide/skills/optional/security/security-1password.md
upstream_blob: 77489bed2b9e9c51e3a53dc13dc09ee4865b3a61
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/skills/optional/security/security-1password
---

# 1Password {#1password}

op CLI を用意してサインインし、秘密の値を読み書きします。

## skill の情報 {#skill-metadata}

| | |
|---|---|
| 提供元 | 追加の skill です。`hermes skills install official/security/1password` で入れられます |
| パス | `optional-skills/security/1password` |
| バージョン | `1.2.0` |
| 作者 | arceus77-7, enhanced by Hermes Agent |
| ライセンス | MIT |
| 対応プラットフォーム | linux, macos, windows |
| タグ | `security`, `secrets`, `1password`, `op`, `cli` |

## 参考: SKILL.md 全文 {#reference-full-skillmd}

:::info
以下は、この skill が動き出したときに Hermes が読み込む定義の全文です。skill が有効なあいだ、エージェントはこれを指示として受け取ります。
:::

# 1Password CLI {#1password-cli}

環境変数やファイルに秘密の値をそのまま置くのではなく、1Password で管理したいときに、この skill を使います。

## 必要なもの {#requirements}

- 1Password のアカウント
- 1Password の CLI（`op`）が入っていること
- Hermes の端末で `op` を使う場合: デスクトップアプリとの連携（アプリでアクセスを承認します）
- Hermes が端末を呼び出すあいだ、認証済みの状態を保つための `tmux`

モデルが実行するコマンド（端末、`execute_code`、MCP サーバー）は、1Password の認証情報を引き継ぎません。
`OP_SERVICE_ACCOUNT_TOKEN` も、Connect の設定（`OP_CONNECT_HOST`、`OP_CONNECT_TOKEN`）も、
`op signin` のセッション変数（`OP_SESSION`、`OP_SESSION_<account>`）も同じです。`.env`、
Hermes を起動した環境、`terminal.env_passthrough` に入っていても渡りません。トークンやセッションがあれば、
そのアカウントに許可されたものをすべて読めてしまうためです。Hermes 自身が 1Password を参照するとき（プロバイダーのキーに使う
`op://` 形式の参照、`hermes secrets onepassword setup`）は、引き続きこれらを使います。これらを使って自分で `op` を実行するには、自分のシェルを使ってください。

## こんなときに使います {#when-to-use}

- 1Password の CLI を入れる、または設定する
- `op signin` でサインインする
- `op://Vault/Item/field` のような形で秘密の値を読み出す
- `op inject` で設定ファイルやひな形に秘密の値を差し込む
- `op run` で、秘密の値を環境変数に入れたままコマンドを実行する

## 認証のやり方 {#authentication-methods}

### デスクトップアプリとの連携（Hermes の端末） {#desktop-app-integration-the-hermes-terminal}

1. 1Password のデスクトップアプリで有効にします: 設定 → 開発者 → 1Password CLI と連携する
2. アプリのロックが解除されていることを確かめます
3. `op signin` を実行し、アプリに出る確認を承認します。承認の期限が切れると、もう一度確認されます

### サービスアカウント（Hermes 自身による秘密の値の解決、または自分のシェルで使う） {#service-account-hermess-own-secret-resolution-or-your-own-shell}

`${HERMES_HOME:-~/.hermes}/.env` にサービスアカウントのトークンを置いておくと、Hermes は起動時に、自分が使うプロバイダーのキーについて `op://` 形式の参照を解決できます（`hermes secrets onepassword setup`）。
このトークンはエージェントが起動するプロセスからは取り除かれるため、Hermes の端末から実行した `op` には見えません。
トークンを使って `op` を直接動かしたいときは、Hermes の外で、自分のシェルからコマンドを実行してください:

```bash
export OP_SERVICE_ACCOUNT_TOKEN="your-token-here"
op whoami  # verify — should show Type: SERVICE_ACCOUNT
```

### Connect サーバー（自分で立てる場合。自分のシェルで使います） {#connect-server-self-hosted-your-own-shell}

サービスアカウントのトークンと同じく、Connect の設定も Hermes の端末には渡りません。Hermes の外にある
自分のシェルで設定してください。

```bash
export OP_CONNECT_HOST="http://localhost:8080"
export OP_CONNECT_TOKEN="your-connect-token"
```

## 準備 {#setup}

1. CLI を入れます:

```bash
# macOS
brew install 1password-cli

# Linux (official package/install docs)
# See references/get-started.md for distro-specific links.

# Windows (winget)
winget install AgileBits.1Password.CLI
```

2. 確かめます:

```bash
op --version
```

3. 上の認証のやり方から 1 つ選んで設定します。

## Hermes での実行のしかた（デスクトップアプリ連携の場合） {#hermes-execution-pattern-desktop-app-flow}

Hermes の端末コマンドは既定で対話を挟まないため、呼び出しをまたぐと認証の状態が失われることがあります。
デスクトップアプリ連携で `op` を安定して使うには、サインインと秘密の値の操作を専用の tmux セッションの中で実行してください。

補足: Hermes の起動前に実行した `op signin` のセッション変数、サービスアカウントのトークン、
Connect の設定は、ここでは決して使えません（「必要なもの」を参照）。tmux のセッションの中でサインインしてください。

```bash
SOCKET_DIR="${TMPDIR:-${HERMES_HOME:-$HOME/.hermes}/cache/scratch}/hermes-tmux-sockets"
mkdir -p "$SOCKET_DIR"
SOCKET="$SOCKET_DIR/hermes-op.sock"
SESSION="op-auth-$(date +%Y%m%d-%H%M%S)"

tmux -S "$SOCKET" new -d -s "$SESSION" -n shell

# Sign in (approve in desktop app when prompted)
tmux -S "$SOCKET" send-keys -t "$SESSION":0.0 -- "eval \"\$(op signin --account my.1password.com)\"" Enter

# Verify auth
tmux -S "$SOCKET" send-keys -t "$SESSION":0.0 -- "op whoami" Enter

# Example read
tmux -S "$SOCKET" send-keys -t "$SESSION":0.0 -- "op read 'op://Private/Npmjs/one-time password?attribute=otp'" Enter

# Capture output when needed
tmux -S "$SOCKET" capture-pane -p -J -t "$SESSION":0.0 -S -200

# Cleanup
tmux -S "$SOCKET" kill-session -t "$SESSION"
```

## よく使う操作 {#common-operations}

### 秘密の値を読む {#read-a-secret}

```bash
op read "op://app-prod/db/password"
```

### ワンタイムパスワードを取り出す {#get-otp}

```bash
op read "op://app-prod/npm/one-time password?attribute=otp"
```

### ひな形に差し込む {#inject-into-template}

```bash
echo "db_password: {{ op://app-prod/db/password }}" | op inject
```

### 秘密の値を環境変数に入れてコマンドを実行する {#run-a-command-with-secret-env-var}

```bash
export DB_PASSWORD="op://app-prod/db/password"  # example op:// reference, resolved by `op run`
op run -- sh -c '[ -n "$DB_PASSWORD" ] && echo "DB_PASSWORD is set" || echo "DB_PASSWORD missing"'
```

## 守ること {#guardrails}

- 値そのものをはっきり求められない限り、秘密の値をそのまま利用者に表示しないでください。
- 秘密の値をファイルに書くのではなく、`op run` / `op inject` を使ってください。
- 「account is not signed in」と出て失敗したら、同じ tmux セッションでもう一度 `op signin` を実行してください。
- デスクトップアプリとの連携が使えない環境（画面のない環境や CI）では、Hermes の端末から `op` を実行できません。利用者自身のシェルで実行する（サービスアカウントか Connect）か、`op://` 形式の参照の解決を Hermes 自身に任せてください。

## CI・画面のない環境について {#ci--headless-note}

Hermes の外で対話を挟めない使い方をするときは、`OP_SERVICE_ACCOUNT_TOKEN` か Connect サーバーで認証し、
対話式の `op signin` は避けてください。サービスアカウントには CLI の v2.18.0 以降が必要です。どちらも Hermes の端末には届きません。

## 参考 {#references}

- `references/get-started.md`
- `references/cli-examples.md`
- https://developer.1password.com/docs/cli/
- https://developer.1password.com/docs/service-accounts/
