---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "コードの実行"
description: "RPC でツールを呼べる Python の実行環境。何手もかかる作業を1ターンに畳み込みます"
upstream_path: user-guide/features/code-execution.md
upstream_blob: a34949a1af18e2eda4529df9ee771e4bdb4c9f42
sources:
  - https://hermes-agent.nousresearch.com/docs/user-guide/features/code-execution
---

# コードの実行（プログラムからのツール呼び出し） {#code-execution-programmatic-tool-calling}

`execute_code` ツールを使うと、エージェントは Hermes のツールをプログラムから呼ぶ Python の台本を書けます。何手もかかる作業が、LLM の1ターンに畳み込まれます。台本はエージェントが動いている端末の子プロセスで走り、Unix ドメインソケット越しの RPC で Hermes とやり取りします。

## どう動くか {#how-it-works}

1. エージェントが `from hermes_tools import ...` を使う Python の台本を書きます
2. Hermes が RPC の関数を並べた `hermes_tools.py` の受け口モジュールを作ります
3. Hermes が Unix ドメインソケットを開き、RPC を待ち受けるスレッドを始めます
4. 台本は子プロセスで走り、ツールの呼び出しはソケットを通って Hermes に戻ります
5. LLM に返るのは台本の `print()` の出力だけです。途中のツールの結果が文脈の窓に入ることはありません

```python
# The agent can write scripts like:
from hermes_tools import web_search, web_extract

results = web_search("Python 3.13 features", limit=5)
for r in results["data"]["web"]:
    content = web_extract([r["url"]])
    # ... filter and process ...
print(summary)
```

**台本の中で使えるツール:** `web_search`、`web_extract`、`read_file`、`write_file`、`search_files`、`patch`、`terminal`（前面での実行のみ）。

## エージェントがこれを使う場面 {#when-the-agent-uses-this}

エージェントが `execute_code` を選ぶのは、次のようなときです。

- **3回以上のツールの呼び出し**があり、その間に処理の判断が挟まる
- まとまったデータのふるい分けや、条件による枝分かれがある
- 結果に対して繰り返しがある

いちばんの利点は、途中のツールの結果が文脈の窓に入らないことです。戻ってくるのは最後の `print()` の出力だけなので、トークンの使用量が大きく減ります。

## 実際の例 {#practical-examples}

### データを流して処理する {#data-processing-pipeline}

```python
from hermes_tools import search_files, read_file
import json

# Find all config files and extract database settings
matches = search_files("database", path=".", file_glob="*.yaml", limit=20)
configs = []
for match in matches.get("matches", []):
    content = read_file(match["path"])
    configs.append({"file": match["path"], "preview": content["content"][:200]})

print(json.dumps(configs, indent=2))
```

### 何段階かに分けた Web の調べもの {#multi-step-web-research}

```python
from hermes_tools import web_search, web_extract
import json

# Search, extract, and summarize in one turn
results = web_search("Rust async runtime comparison 2025", limit=5)
summaries = []
for r in results["data"]["web"]:
    page = web_extract([r["url"]])
    for p in page.get("results", []):
        if p.get("content"):
            summaries.append({
                "title": r["title"],
                "url": r["url"],
                "excerpt": p["content"][:500]
            })

print(json.dumps(summaries, indent=2))
```

### たくさんのファイルをまとめて書き換える {#bulk-file-refactoring}

```python
from hermes_tools import search_files, read_file, patch

# Find all Python files using deprecated API and fix them
matches = search_files("old_api_call", path="src/", file_glob="*.py")
fixed = 0
for match in matches.get("matches", []):
    result = patch(
        path=match["path"],
        old_string="old_api_call(",
        new_string="new_api_call(",
        replace_all=True
    )
    if "error" not in str(result):
        fixed += 1

print(f"Fixed {fixed} files out of {len(matches.get('matches', []))} matches")
```

### ビルドとテストを流す {#build-and-test-pipeline}

```python
from hermes_tools import terminal, read_file
import json

# Run tests, parse results, and report
result = terminal("cd /project && python -m pytest --tb=short -q 2>&1", timeout=120)
output = result.get("output", "")

# Parse test output
passed = output.count(" passed")
failed = output.count(" failed")
errors = output.count(" error")

report = {
    "passed": passed,
    "failed": failed,
    "errors": errors,
    "exit_code": result.get("exit_code", -1),
    "summary": output[-500:] if len(output) > 500 else output
}

print(json.dumps(report, indent=2))
```

## 実行のしかた {#execution-mode}

`execute_code` には2つの実行のしかたがあり、`~/.hermes/config.yaml` の `code_execution.mode` で切り替えます。

| しかた | 作業ディレクトリ | Python の実行系 |
|------|-------------------|--------------------|
| **`project`**（既定） | そのセッションの作業ディレクトリ（`terminal()` と同じ） | 有効になっている `VIRTUAL_ENV` / `CONDA_PREFIX` の python。なければ Hermes 自身の python |
| `strict` | 利用者のプロジェクトから切り離した一時の置き場 | `sys.executable`（Hermes 自身の python） |

**`project` のままにしておくのがよい場合:** `import pandas`、`from my_project import foo`、`open(".env")` のような相対パスを、`terminal()` と同じように働かせたいときです。ほとんどの場合はこちらが望みどおりです。

**`strict` に切り替えるとよい場合:** 再現性を最優先したいときです。利用者がどの仮想環境を有効にしていても毎回同じ実行系を使いたい、台本をプロジェクトの木から隔離したい（相対パスでうっかりプロジェクトのファイルを読む恐れをなくしたい）という場合が当てはまります。

```yaml
# ~/.hermes/config.yaml
code_execution:
  mode: project   # or "strict"
```

`project` のときの逃げ道はこうです。`VIRTUAL_ENV` / `CONDA_PREFIX` が設定されていない、壊れている、あるいは 3.8 より古い Python を指している場合、解決役はきれいに `sys.executable` へ落ちます。エージェントが実行系のないまま取り残されることはありません。

安全に関わる決まりごとは、どちらのしかたでもまったく同じです。

- 環境の洗い落とし（API のキー、トークン、認証情報を取り除きます）
- ツールの許可名簿（台本から `execute_code` を入れ子で呼ぶことも、`delegate_task` や MCP のツールを呼ぶこともできません）
- 資源の上限（制限時間、標準出力の上限、ツールの呼び出し回数の上限）

しかたを切り替えて変わるのは、台本がどこで走り、どの実行系が走らせるかであって、どの認証情報が見えるかでも、どのツールを呼べるかでもありません。

## セッションをまたいで残るカーネル {#persistent-session-kernel}

呼び出しは、セッション、実行のしかた、実行系、
ツールの組み合わせが同じなら、同じ Python の子プロセスを使い回します。import したもの、変数、読み込んだデータは、セルをまたいで残ることがあります。
子プロセスの環境は、カーネルが起動した時点で固定されます。

`terminal` でディレクトリを移っても（`cd some/dir`）、カーネルは同じままです。次のセルは、
変数を保ったまま新しいディレクトリで動きます。セルの中で呼んだ
`os.chdir()` も、ターミナルのディレクトリが次に変わるまで、
以後のセルに引き継がれます。

カーネルの状態を捨てたいときは `reset: true` を渡します。時間切れや中断されたカーネルでも、
状態は失われることがあります。あとからターミナルの環境を変えても、すでに動いているカーネルの中に
その変更が見えているとは考えないでください。以前の `code_execution.kernel_mode`
の設定は、もう独立した切り替えではありません。

## 資源の上限 {#resource-limits}

| 資源 | 上限 | 補足 |
|----------|-------|-------|
| **制限時間** | 5分（300秒） | 台本は SIGTERM で止められ、5秒の猶予のあと SIGKILL されます |
| **標準出力** | 50 KB | 冒頭と末尾を抜き出してその場に出します。全文は `~/.hermes/cache/exec/` に保存され、その置き場所が結果に添えられます |
| **標準エラー** | サブプロセスの分で 10 KB | 出力に含まれます。上限を超えると冒頭が残され、どれだけ欠けているかの知らせが付きます |
| **ツールの呼び出し** | 1回の実行につき50回 | 上限に達するとエラーが返ります |
| **ツールの呼び出しの大きさ** | 1回の呼び出しにつき約 64 MiB | 固定で、設定では変えられません。ローカルのカーネルでは、1回の `hermes_tools` の呼び出しで、JSON に直したリクエスト（ツールの名前と引数）が終わりに達する前にこの大きさを超えると、その先は読み込まれません。その呼び出しは失敗し（たいていは接続エラーになります）、以後の呼び出しは問題なく動きます。大きさはソケットからの読み取りの合間に確かめるため、読み取り1回分（64 KiB）までの超過なら、そのまま処理されることがあります |

表の値は既定値です。ツールの説明には、Hermes がその説明を組み立てた時点で効いている上限が載ります。上限を編集したら、新しいセッションを開始して説明を更新してください。実行時には、いまの設定が使われます。時間切れの値には正の整数を指定してください。ローカルとリモートのカーネルでは、0 の扱いが違うためです。どちらの上限も `config.yaml` で設定します。

```yaml
# In ~/.hermes/config.yaml
code_execution:
  mode: project      # project (default) | strict
  timeout: 300       # Max seconds per script (default: 300)
  max_tool_calls: 50 # Max tool calls per execution (default: 50)
```

## 呼び出しをまたいで残る状態（セッションのカーネル） {#state-between-calls-the-session-kernel}

手元のターミナルで動かしているとき、`execute_code` は呼び出しのたびに新しい実行系を立ち上げるわけではありません。セッションごとに Python のカーネルが1つ居座り、ある呼び出しで作った変数や取り込んだモジュール、読み込んだデータを次の呼び出しでもそのまま使えます。データの一式を一度読み込んでおけば、毎回読み直さずに何ターンにもわたって問い合わせられます。子エージェントは自分のカーネルを持ち、カーネルがセッションをまたいで共有されることはありません。子エージェントのカーネルは、その子エージェントとちょうど同じだけ生きます。子エージェントが動いているあいだは生きているカーネル数の上限の対象外で（大きく枝分かれさせても、作業の途中で兄弟のカーネルが追い出されることはなくなりました）、子エージェントが終わると片付けられます。

カーネルが終わるのは、次のときです。

- **時間切れか割り込み。** 制限時間に達した（あるいは割り込まれた）実行はカーネルのプロセスごと止められ、その状態はわざと失われます。結果にはその旨と、それまでに出力されていた内容（先頭の 100 万文字まで）が含まれ、次の呼び出しは新しいカーネルで始まります。
- **`reset=true`。** エージェントは `reset: true` を渡してカーネルの状態を捨て、まっさらから始められます。環境の変更を取り込む方法でもあります。カーネルの環境は立ち上がった時点で固定されるので、新しく許可名簿に加えた受け渡しの変数は、カーネルを作り直すまで見えません。
- **放置による時間切れと追い出し。** カーネルはセッションとともに終わるほか、`code_execution.kernel_idle_timeout` 秒（既定は 1800）何もしないままだと終わります。また `code_execution.max_session_kernels`（既定は4）を超える数の最上位セッションのカーネルが生きていると、いちばん古いものが追い出されます（動いている子エージェントのカーネルは、この上限に数えません）。カーネルが自分から終了することもあります。どの場合も、そのセッションで代わりのカーネルを起動した次の呼び出しが、`state_lost: true` と、原因を示す `note` を報告します。そのためエージェントは、`NameError` から推測しなくても、前の変数が消えた理由を知ることができます。報告を届けられなかったとき（代わりのカーネルが起動せず、その呼び出しが 1 回限りの実行に切り替わったとき）は、次の呼び出しまで持ち越されます。`reset=true`、`/new`、セッションを閉じる操作は意図したものなので、何も報告しません。

デスクトップのすべてのチャットと、1 つのゲートウェイが受け持つすべてのチャットは、1 つのバックエンドのプロセスを共有するので、上限も 1 つを分け合います（ローカルのカーネルと、リモートのバックエンドのカーネルは別々に数えます）。上限を超える数のチャットが同時に `execute_code` を使うなら、`max_session_kernels` を引き上げてください。何もしていないカーネル 1 つが使うメモリは数十 MB です。

**書き換えたモジュール。** カーネルは一度 import したモジュールをすべて抱えたままなので、プロジェクトのファイルを書き換えても、次の実行では前に読み込んだ古いコードがそのまま走ります。そうなったときは、書き換えられたモジュールの名前を挙げた警告が結果に付きます（手元のカーネルでは `warning`、離れた場所で動かす場合は `kernel.warning`）。エージェントはそれらを `importlib.reload()` で読み込み直すか、`reset: true` を渡して作り直せます。このためにカーネルの状態が捨てられることはありません。標準ライブラリやインストール済みのパッケージは見張りの対象外です。

守りの範囲は1回きりの台本と同じです。環境の洗い落とし、ツールの許可名簿、1回あたりのツールの呼び出しの上限は、どの実行にも当てはまります。ツールを呼ぶ権限（承認、セッション、許可名簿）は実行のたびに結び直されます。

```yaml
# ~/.hermes/config.yaml
code_execution:
  kernel_idle_timeout: 1800   # seconds a kernel may sit idle before it is reaped
  max_session_kernels: 4      # kernels kept alive at once; oldest is evicted past this
```

**離れた場所で動かす場合**（Docker、SSH、Modal）も、向こう側で同じ約束のセッションのカーネルが動きます。実行先でカーネルを立ち上げられないときは、Hermes が呼び出しごとに単発の台本として走らせる形に切り替え、そのことを結果に書きます。

**コマンドの出力が大きいとき。** 台本の中では、`terminal()` はコマンドの出力を 5,000,000 文字まで丸ごと返します。そのため `json.loads(terminal("gh api ...")["output"])` は問題なく読み解けます。[`tool_output.max_bytes`](/hermes/docs/user-guide/configuration/) を既定の 50,000 から変えている場合は、その上限が台本の中でも適用されます。台本自身が出力する内容には、これまでどおり次に述べる上限があります。

**出力が大きいとき。** 50 KB を超える標準出力（サブプロセスが出力したものも含みます）は冒頭と末尾を抜き出してその場に出し、全文は `~/.hermes/cache/exec/` に保存して置き場所を結果に添えます。台本を走らせ直さなくても、エージェントは `read_file` で順に読み進められます。

## 台本の中でツールの呼び出しがどう働くか {#how-tool-calls-work-inside-scripts}

台本が `web_search("query")` のような関数を呼ぶと、こうなります。

1. 呼び出しが JSON に直され、Unix ドメインソケット越しに親プロセスへ送られます
2. 親がいつもの `handle_function_call` の受け口を通して振り分けます
3. 結果がソケットで送り返されます
4. 関数が、読み解かれた結果を返します

つまり台本の中のツールの呼び出しは、普通のツールの呼び出しとまったく同じように振る舞います。同じ回数制限、同じエラーの扱い、同じできることです。違いは2つあります。`terminal()` が前面での実行に限られること（`background` や `pty` の引数は使えません）と、`device` の引数が拒否されることです。台本から呼んだ `terminal` とファイル系のツールは、必ずエージェント自身のターミナルのバックエンドで動きます。[あなたのコンピューター](/hermes/docs/user-guide/features/execution-on-this-computer/)や、保存済みのマシンへ送ることはできません。`device` は、エージェントが台本を通さず自分で直接ツールを呼び出すときに使います。

## エラーの扱い {#error-handling}

台本が失敗したとき、エージェントには筋道立ったエラーの情報が返ります。

- **終了コードが0でない**: 標準エラーが出力に含まれるので、エージェントは追跡の記録をすべて見られます
- **時間切れ**: 台本は止められ、エージェントには `"Script timed out after 300s and was killed."` が見えます
- **割り込み**: 実行中に利用者が新しいメッセージを送ると台本は終了させられ、エージェントには `[execution interrupted — user sent a new message]` が見えます
- **ツールの呼び出しの上限**: 上限（既定は 50 回）を超えた呼び出しは、実行されずにエラーを返します。最初に断られた呼び出しは、スクリプトが正常に終わった場合でも `tool_errors` に載ります。`tool_calls_made` が数えるのは、実際に送り出された呼び出しだけです。結果に欠けがないか確かめ、残りの作業は新しいセルで続けてください。

応答には必ず `status`（success/error/timeout/interrupted）、`output`、`tool_calls_made`、`duration_seconds` が含まれます。

## 安全のしくみ {#security}

:::danger 安全の考え方
子プロセスは**最小限の環境**で走ります。API のキー、トークン、認証情報は既定で取り除かれます。台本はもっぱら RPC の経路からツールを使い、明示的に許さない限り環境変数から秘密の情報を読むことはできません。
:::

名前に `KEY`、`TOKEN`、`SECRET`、`PASSWORD`、`CREDENTIAL`、`PASSWD`、`AUTH` を含む環境変数は除かれます。名前が `_PASS` で終わるものと、パスワードを含むデータベースの URL（`postgres://user:password@host` など。PostgreSQL、CockroachDB、MySQL、MariaDB、SQL Server、Oracle、ClickHouse、MongoDB、Redis、AMQP の URL を確かめます）も除かれます。インストール済みのプラグインが秘密と宣言した名前も同じく除かれます（`type: secret` の設定が当てはまります。プラットフォームのプラグイン以外では、`secret` または `password` の印が付いた `requires_env` の項目も含みます）。渡されるのは安全な系統の変数（`PATH`、`HOME`、`LANG`、`SHELL`、`PYTHONPATH`、`VIRTUAL_ENV` など）だけです。1つの Hermes のプロセスが複数のプロファイルを受け持つとき、別のプロファイルのために走る台本は、ターミナルのコマンドと同じように、Hermes の起動に使ったプロファイルの値（その `.env` の中身）を持たずに始まります。ただし `PATH`、`LANG`、`PYTHONPATH`、`VIRTUAL_ENV` のようなプロセス全体で共通の名前は、台本を走らせる側のプロファイルの `.env` が独自の値を設定していても、Hermes が起動したときの値のままです。

承認: ゲートウェイのセッションでは、台本が動く前に台本全体を承認します。ローカルの CLI、TUI、Desktop、ACP のセッションでは、自分で打ち込んだターンに台本全体の確認は出ません。台本の中の Python レベルのファイル操作やプロセス操作は確認なしで動き、確認が出るのは `terminal()` の呼び出しだけです。差し込まれたターンや自動処理のターンでは、台本全体の確認が残ります。自分で打ち込んだターンでも台本全体の確認を出したいときは、`approvals.ask_in_local_turns.execute_code: true` を設定します。詳しくは [`execute_code` の台本](/hermes/docs/user-guide/security/#execute-code-scripts) を参照してください。

### スキルが宣言した環境変数の受け渡し {#skill-environment-variable-passthrough}

スキルが自分の frontmatter に `required_environment_variables` を書いていると、そのスキルが読み込まれたあと、それらの変数は `execute_code` と `terminal` の子プロセスの両方へ**自動で渡されます**。任意のコードに対する守りを緩めないまま、スキルが宣言した API のキーを使えるようにする作りです。

スキル以外の用途では、`config.yaml` で変数を名指しして許せます。

```yaml
terminal:
  env_passthrough:
    - MY_CUSTOM_KEY
    - ANOTHER_TOKEN
```

詳しくは[安全の手引き](/hermes/docs/user-guide/security/#environment-variable-passthrough)を参照してください。

### 子プロセスの中の `HERMES_*` 変数 {#hermes_-variables-in-the-child}

子プロセスが受け取る運用向けの `HERMES_*`
変数は、名前を正確に指定した小さな決まった組だけです。

- `HERMES_HOME`
- `HERMES_PROFILE`
- `HERMES_CONFIG`
- `HERMES_ENV`

（このほかに `HERMES_RPC_DIR` / `HERMES_RPC_SOCKET` / `TZ` / `HOME` も入ります。RPC の経路が働くよう Hermes が
明示的に入れているものです。）

:::note 動きの変更
以前の版は、名前が `HERMES_` で始まる変数を**すべて**
子プロセスへ渡していました。この広い前置きによる指定は、安全を固めるために取り除かれました。秘密を思わせる文字列を含まない
`HERMES_*` という名前の設定（たとえば `HERMES_BASE_URL`、`HERMES_KANBAN_DB`、`HERMES_*_WEBHOOK` の
宛先など）が、隔離されたコードへ漏れうるからです。

`execute_code` の台本が — あるいはそれが読み込み時に取り込むリポジトリやプラグインのモジュールが —
上の4つの運用向けの名前に入らない `HERMES_*` 変数に頼っていた場合、子プロセスではその変数が
**設定されていない**状態になります。この取りやめは意図したもので、不具合ではありません。
:::

**回避策 — その変数を名指しで戻す。** どちらの道も、変数を
`execute_code` *と* `terminal` の子プロセスの両方へ渡し、どちらも秘密を取り除く
保証を緩めません（Hermes が管理する提供元の認証情報を、この方法で戻すことはできません）。

1. **マシンごとに `config.yaml` で** — 受け渡しの許可名簿に、
   変数の名前を正確に書き足します。

   ```yaml
   terminal:
     env_passthrough:
       - HERMES_KANBAN_DB
       - HERMES_BASE_URL
   ```

2. **スキルごとに、そのスキルの frontmatter で** — そう宣言しておくと、
   そのスキルが読み込まれるたびに自動で登録されます。

   ```yaml
   required_environment_variables:
     - HERMES_KANBAN_DB
   ```

**見分け方。** 許可名簿にない `HERMES_*` 変数が子プロセスで
落とされたとき、Hermes はその名前を挙げて `env_passthrough` という逃げ道を指す `debug` のログを1行出します。
デバッグの記録を有効にして（`hermes logs --level DEBUG`、または `~/.hermes/logs/agent.log` を確認）、
台本が `HERMES_*` の変数を見失っているように見えるときは
`execute_code: dropped N non-allowlisted HERMES_* var(s)` を探してください。

Hermes は台本と、自動で作られる `hermes_tools.py` の RPC の受け口を、必ず一時の置き場へ書き出し、実行が終わったら片づけます。`strict` では台本もそこで*走ります*。`project` ではセッションの作業ディレクトリで走ります（一時の置き場は `PYTHONPATH` に残るので、取り込みはそのまま解決できます）。子プロセスは自分専用のプロセスグループで走るので、時間切れや割り込みのときにきれいに止められます。

## execute_code と terminal {#execute_code-vs-terminal}

| 使いどころ | execute_code | terminal |
|----------|-------------|----------|
| 途中にツールの呼び出しを挟む何段階かの作業 | ✅ | ❌ |
| ちょっとしたシェルのコマンド | ❌ | ✅ |
| 大きなツールの出力をふるい分け・加工する | ✅ | ❌ |
| ビルドやテスト一式を走らせる | ❌ | ✅ |
| 検索の結果を繰り返し処理する | ✅ | ❌ |
| 対話的な処理・裏で動かす処理 | ❌ | ✅ |
| 環境に API のキーが要る | ⚠️ [受け渡し](/hermes/docs/user-guide/security/#environment-variable-passthrough)を通した場合のみ | ✅（たいていは渡ります） |

**目安:** 呼び出しの間に判断を挟みながら Hermes のツールをプログラムから呼びたいときは `execute_code`。シェルのコマンド、ビルド、処理の実行には `terminal` を使います。

## 動く環境 {#platform-support}

コードの実行は **Linux、macOS、Windows** で使えます。Linux と macOS では RPC の経路に Unix ドメインソケットを使います。`AF_UNIX` が当てにならない Windows では、Hermes が自動でループバックの TCP ソケットに切り替えて、隔離された実行の RPC を運びます。離れた場所のターミナル（Docker／SSH／Modal など）ではファイルを使う RPC の経路になり、加えてその実行先に Python 3 が必要です。
