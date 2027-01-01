---
license: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"
title: "デスクトップのプラグイン SDK（@hermes/plugin-sdk）"
description: "ネイティブの Hermes Desktop アプリを拡張します。ペイン、ページ、サイドバーのナビ、ステータスバー、パレットのコマンド、キー割り当て、テーマ、そしてプラグイン専用のバックエンドの名前空間を、import 1 行・ビルド不要で追加できます。"
upstream_path: developer-guide/desktop-plugin-sdk.md
upstream_blob: c68a7531e0a03565af156a29c0121a9e6ca06171
sources:
  - https://hermes-agent.nousresearch.com/docs/developer-guide/desktop-plugin-sdk
---

# デスクトップのプラグイン SDK {#desktop-plugin-sdk}

ネイティブの [Hermes Desktop](/hermes/docs/user-guide/desktop/) アプリは、コントリビューションで
組み立てられています。ウィンドウ内のあらゆる面 — ペイン、ルート、サイドバーのナビ、
ステータスバーの項目、パレットの項目、キー割り当て、テーマ — が、1 つの中央の登録簿に
登録されます。中核部分も、プラグインとまったく同じやり方で自分の面を登録しているので、
プラグインの仕組みは後付けではなく本物です。

**デスクトップのプラグイン**は、`HermesPlugin` を default export する 1 つの ESM ファイルです。
読み込むモジュールは `@hermes/plugin-sdk` の 1 つだけで、そこから全部が手に入ります。アプリの
現在の状態、ゲートウェイの JSON-RPC の窓口、プラグイン専用の REST とソケットの名前空間、
React Query、そしてアプリ自身の UI キットです。おかげでプラグインの UI は何もしなくても
アプリに馴染みます。リポジトリのクローンも、`pnpm run build` も、アプリのソースへのパッチも要りません。
ファイルを `$HERMES_HOME/desktop-plugins/<id>/plugin.js` に置けば、アプリが数秒で読み込み、
保存のたびにその場で入れ替えます。

:::warning これはウェブのダッシュボード用のプラグイン SDK ではありません
Hermes では「プラグイン」という言葉がいくつかの別物を指します。このページは**ネイティブの
デスクトップアプリ**（`hermes desktop`）の SDK、つまり `@hermes/plugin-sdk` モジュールと
`$HERMES_HOME/desktop-plugins/` の話です。**ウェブのダッシュボード**（`hermes dashboard`）には、
`manifest.json` と `window.__HERMES_PLUGIN_SDK__` を使う、これとは無関係の別のプラグインの仕組みが
あります。そちらは[ダッシュボードを拡張する](/hermes/docs/user-guide/features/extending-the-dashboard/)で
説明しています。Python の CLI・ゲートウェイのプラグインは[Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)で説明しています。
この 3 つは、コードも API も配り方も共有していません。デスクトップとダッシュボードの SDK で
共通なのは、バックエンドの `plugin_api.py` の名前空間（`/api/plugins/<id>`）だけです。
:::

## 頭の中の見取り図 {#mental-model}

この SDK は VS Code と同じモジュールの考え方をとっています。プラグインの作者が読み込むのは
きっかり 1 つのモジュールだけで、アプリの内部には触れません（同梱プラグインでは lint で遮られ、
ディスク上のプラグインでは解決に失敗します）。できることは段階に分かれています。

- **`host.state.*`** — アプリの現在の状態（nanostore の atom）を読み取り専用で見るものです。
  動いているセッション、セッションごとのターンの進行中フラグ、作業ディレクトリ、ゲートウェイの
  ソケットの状態、モデル、エージェント、表示領域。`gateway` はターンの進行中ではなく WebSocket です。
- **`host.*` の操作** — 選び抜かれた安全な動詞です。トースト表示、画面移動、ログの追尾、
  ゲートウェイの再起動、ゲートウェイのイベントの購読。
- **`ctx.preview`** — いま選んでいるセッションのプレビュー用ブラウザーのページで JavaScript を
  実行します。既定では閉じています。プラグインが `capabilities:
  ['preview.executeJavaScript']` を宣言し、利用者がページの生成元ごとに許可して使えるようになります
  （[プレビューのページで動かすスクリプト](#preview-page-scripts)）。
- **`host.request`** — ゲートウェイの JSON-RPC の窓口です。セッション、設定、スキル、cron など、
  アプリ自身が呼んでいるものすべて。
- **`captureGatewayFileDownload()`** — ゲートウェイのファイルを保存する操作を、REST での読み取りを
  始める直前に捕まえ、返ってきたデータと一緒に持っておくものです。この操作
  `(storedPath, suggestedName) => Promise<void>` は、クリックの前に利用者が接続先を切り替えても、
  その読み取りのときの接続とエージェントの範囲を保ちます。呼ぶのは、利用者がはっきりダウンロードの
  操作をしたときだけにしてください。パスには、推測した作業領域のパスではなく、バックエンドが保存した
  ファイルのパスを使います。認証付きのストリーミング、ネイティブの保存ダイアログ、古いゲートウェイ
  向けの代替は Electron が受け持ちます。プラグインが資格情報を受け取ることはなく、遠隔のパスを
  `file://` で開くこともありません。ホストは Files のパネルと同じ「Saved」「Download failed」の
  トーストを出し、キャンセルのときは何も出しません。Promise は保存が終わったときに決着し、
  拒否されることはありません。
- **`ctx.rest` / `ctx.socket`** — `plugin_api.py` を同梱するなら使える、そのプラグイン専用の
  バックエンドの名前空間（`/api/plugins/<id>`）です。
- **`ui.*`** — 見た目の言語です。アプリの本物のコンポーネント、テーマの変数、アイコン、
  整形処理が手に入るので、UI がアプリと 1 ピクセル単位で揃います。

## 配り方は 2 通り {#two-delivery-modes}

| 方式 | 置き場所 | 誰が | ビルド |
|------|-------|-----|------------|
| **ディスク**（推奨） | `$HERMES_HOME/desktop-plugins/<id>/plugin.js` | 利用者、エージェント | 不要 — 素の ESM をそのまま読み込みます |
| **一体型のパッケージ** | `$HERMES_HOME/plugins/<id>/desktop/plugin.js` | エージェント側のコードも同梱するプラグイン | 不要 — 同じディスク経路です |
| **同梱** | `apps/desktop/src/plugins/<id>/plugin.tsx` | ツリー内で、アプリと一緒に配られるもの | アプリ自身の Vite ビルド |

3 つとも同じ `HermesPlugin` の取り決めに従い、**Capabilities → Plugins** に現れ、その場で
有効・無効を切り替えられます。一体型のパッケージは、エージェントのプラグインのフォルダーの中まで
ディスクの窓口が見に行くだけのものです。[1 つのパッケージで両方の SDK](#one-package-both-sdks)を
参照してください。このページの内容はすべてディスクの窓口に沿って書いています（あなたやエージェントが
書くのはこちらです）。[同梱のプラグイン](#bundled-plugins)に、2 つの違いを書きました。Radio は
同梱の SDK 専用プラグインとして配られていて、既定では無効です。**Capabilities → Plugins** で
有効にすると、無料のライブ配信、局の検索、音に反応する波形付きの再生操作がステータスバーに出ます。
既存のプラグインの切り替えをそのまま使い、無効の間は何も足しません。参考になる実装例は、
別リポジトリの [`hermes-example-plugins`](https://github.com/NousResearch/hermes-example-plugins) にあります。

## 2 つのシェル — クラシックと新デザイン {#two-shells}

アプリは 2 つのシェルのどちらかで描画されます。既定は**新デザイン**です。**Settings →
Appearance → Redesigned interface** を切り替えると、そのウィンドウは**クラシック**に戻り、新デザイン以前と
まったく同じ見た目になります。どちらのシェルにも、**Simple** と **Advanced** の 2 つの表示モードがあります。
プラグインがこれらで処理を分けることはありません。下のコントリビューションの領域はすべて両方のシェルで
描画され、どこに置くかは中核が決めます。変わるのは、置かれる場所です。

| 領域 | クラシック | 新デザイン |
|---|---|---|
| `panes` | ペインの木構造です。ペインは `placement` の役割の区画（左は Sessions の横、右は右の列、下はチャットの下）に重なるか、`dock` の指定どおりの場所に付きます。 | 同じペインの木構造と配置の規則です。 |
| `collapsible: true` の `panes` | 640px 未満では格子から外れ、端から重なって現れます。 | 1024px 未満では格子から外れ、レールの横にシートとして開きます。プラグインのペインのシートは、宣言した `width` を保ちます（シートが取れる幅まで）。 |
| `routes` | 作業領域のペインに全面のページを出します。 | 残したチャットの上にページを重ねて描きます（チャットは下でマウントされたままです）。 |
| ページの大きさ | ページには高さの決まったブロックの箱が渡されます。 | 同じです。ルートの要素は `h-full` で大きさを決めてください。`flex-1 min-h-0` のルートは、どちらのシェルでも中身の大きさまで縮んでしまいます。 |
| `sidebar.nav` | サイドバーのナビの行です。 | 幅 60px の全体のレールに置かれるボタンです。`codicon` がアイコンに、`label` がツールチップになり、自分のルートとその下のルートにいる間は点灯します。右クリックすると、そのプラグインの Settings ▸ Plugins のページが開きます。 |
| `sidebarNav.prefs` | ナビの行を隠したり並べ替えたりします。 | レールの上で同じ id を使います（`capabilities`、`artifacts`、`cron`、プラグインのページ）。Chats と Agents が先頭に来て、Settings は末尾のままです。`new-session` と `messaging` にはレールのボタンがありません。 |
| `sessionRow.leading` / `.trailing` | 行の状態の点の後ろ / 操作の前です。 | 行の 1 つのボタンの中で、題名の前 / 経過時間の前に置かれます。[装飾にとどめてください](#session-rows--decorations--the-session-list-api)。 |
| `sidebar.profileGroup.header` | 展開したプロファイルのグループの先頭です（Sessions をプロファイルごとにまとめたとき）。 | Agents の区画で、展開した各エージェントの見出しの下です。`route.connectionId` はそのエージェントのマシンです。 |
| `titleBar.left` / `.center` / `.right`、`titleBar.tools.*` | タイトルバーの集まりです。重ねて開くページ（Settings、Agents など）を開いている間はアンマウントされます。 | 帯の集まりです。Agents、Routines、Settings は日常的に行き来する場所なので、それらを開いている間もマウントされたまま（非表示）です。 |
| `workspace.pageHeader` | 作業領域のページの見出しです。 | 同じです。 |
| `statusBar.left` / `.right` | ステータスバーです（Advanced。Simple では、いつでも届くようにしておくべきものがあるときだけバーを出します）。 | **今のところ制限があります**。ステータスバーはありません。項目はレールの **System** のポップオーバーの中、畳まれた System の開閉部の下に並び、表示されるのは Advanced モードのときだけです。 |
| `themes` | 一覧に載り、描画されます。 | 一覧には載ります。新デザインはテーマの上に自前のレイアウトのトークンを重ねて描くので、そこでは**クラシックのマークアップに向けて書いたテーマの CSS に、今のところ制限があります**。 |
| 入力欄の領域、`modelMenu.row`、`palette`、`keybinds`、`chat.empty`、`chat.overlay`、`transcript.*`、`kanban.card.badges`、`appearance.extra`、Settings ▸ Plugins のページ、`layouts`、`host.openWorkspace` | それぞれの面です。 | 同じ面が、新デザインの枠の中に出ます。 |

シェルが変わっても変わらない取り決め:

- `host.state.viewport.narrow` は、どちらのシェルでも 640px 未満で true になります。
- `ctx.runAction` は同じ処理を実行します。そのシェルでは対象の無い操作（新デザインでの
  ステータスバーの切り替え）には `{ ok: false, reason: 'unavailable' }` が返ります。
- **Hermes Market → Plugins**（新デザイン。Agents プラグインなら **Agents** など）/ **Capabilities → Plugins**（クラシック。同じプラグインなら **Bots**）: 1 つのスイッチでパッケージ全体を有効・無効にします。
  対象は、デスクトップ側と、選んでいるエージェントのエージェント側（Kanban ならパネルと一緒に
  エージェントのツール）です。新デザインでは、エージェント自身の設定ページで、そのエージェント
  だけのエージェント側を切り替えられます。
- プラグイン自身の文字列には、[新デザイン向けの言い回しの層](#plugin-strings)を持たせられます。

プラグインのページを新デザインらしく見せたいときは、⌘K から **Design system** を開いてください
（`/design-system` のルートで、新デザインでだけ使えます）。新デザインのすべてのトークンを今のテーマでの
値と一緒に一覧し、共通の基本部品をそれぞれの変種で描画します。どちらもアプリ自身のソースから作られています。
このページのパスは組み込みのルートなので、`routes` のコントリビューションで横取りすることはできません。

## 手早く試す — 最初のプラグイン {#quick-start--your-first-plugin}

`$HERMES_HOME/desktop-plugins/hello/plugin.js` を作ります（既定では `~/.hermes/...` です）。
デスクトップのプラグインはアプリ単位です。ウィンドウがつなぐエージェント、手元や
遠隔のマシンがいくつあっても、置き場所は 1 か所だけです。フォルダー名はプラグインの `id` と
同じにしてください。

```javascript
// ~/.hermes/desktop-plugins/hello/plugin.js
import { host, haptic, useValue } from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'

function HelloPane() {
  const gateway = useValue(host.state.gateway)

  return jsxs('div', {
    className: 'flex h-full flex-col gap-2 p-3 text-sm',
    children: [
      jsx('div', { className: 'font-medium', children: 'Hello, Hermes' }),
      jsx('div', {
        className: 'text-(--ui-text-tertiary)',
        children: `gateway: ${gateway}`
      })
    ]
  })
}

export default {
  id: 'hello', // must match the folder name
  name: 'Hello',
  register(ctx) {
    ctx.register({
      id: 'pane',
      area: 'panes',
      title: 'hello',
      data: { placement: 'right', width: '260px' },
      render: () => jsx(HelloPane, {})
    })
    ctx.register({
      id: 'chip',
      area: 'statusBar.right',
      order: 130,
      render: () =>
        jsx('button', {
          type: 'button',
          className: 'px-1.5 text-[0.6875rem] text-(--ui-text-tertiary)',
          onClick: () => {
            haptic('tap')
            host.notify({ kind: 'info', message: 'Hello from my plugin!' })
          },
          children: 'hello'
        })
    })
  }
}
```

保存します。アプリは `desktop-plugins/` を見張っていて、数秒でファイルを読み込み、以後は保存の
たびにその場で入れ替えます。現れないときは ⌘K →
**Reload desktop plugins** を実行してください。読み込みに失敗すると、トーストがエラーを知らせます。
直してもう一度保存してください。

:::note JSX もビルドもありません
ディスク上のファイルは**コンパイルせずに**読み込まれるので、JSX の構文は解釈できません。UI は
`react/jsx-runtime` の `jsx()` / `jsxs()`（または `React.createElement`）で書いてください。
実行時に読み込むプラグインが import できるのは、`@hermes/plugin-sdk`、`@hermes/plugin-sdk/status`、
`react`、`react/jsx-runtime`、`react/jsx-dev-runtime` です。それ以外の import は拒否されます。
状態のチップを 1 つ出すだけなら、`import { defineStatus } from '@hermes/plugin-sdk/status'`
と `export default defineStatus({ id: 'sync', label: 'Connected' })` を使ってください。
:::

## プラグインの取り決め {#the-plugin-contract}

プラグインは `HermesPlugin` を default export します。

```ts
interface HermesPlugin {
  /** Stable slug — becomes the `plugin:<id>` source and the id namespace. */
  id: string
  /** Human name for Settings / about UI. Defaults to `id`. */
  name?: string
  /** Registers on load when the user hasn't chosen (default true). Set false
   *  for opt-in plugins: they inventory in Capabilities ▸ Plugins, off until the
   *  user flips the switch. */
  defaultEnabled?: boolean
  /** Sensitive doors this plugin uses, declared up front. Today:
   *  'preview.executeJavaScript' (ctx.preview). An undeclared door refuses. */
  capabilities?: readonly string[]
  /** Called once at load; wire contributions through `ctx`. */
  register: (ctx: PluginContext) => void
}
```

`register` は**プラグインごとに区切られた** `PluginContext` を受け取ります。登録簿を直接
触ることはありません。このコンテキストが出どころ（`source: 'plugin:<id>'`）を自動で付け、
すべてのコントリビューションの id に名前空間（`<id>:<localId>`）を付けるので、2 つのプラグインが
ぶつかることはありません。

```ts
interface PluginContext {
  /** Resolved source tag, e.g. `'plugin:hello'`. */
  readonly source: string
  /** Register one contribution (id namespaced, source stamped). Returns a disposer. */
  register: (c: PluginContribution) => () => void
  /** Register several at once; the returned disposer removes all of them. */
  registerMany: (cs: PluginContribution[]) => () => void
  /** Own entry (+ sub-pages) under Settings → Plugins. Removed on disable/unload. */
  registerSettingsPage: (page: PluginSettingsPage) => () => void
  /** REST to this plugin's own backend namespace (`/api/plugins/<id>`). */
  rest: <T>(path: string, opts?: PluginRestOptions) => Promise<T>
  /** Live WebSocket to this plugin's own namespace. Returns a disposer. */
  socket: (path: string, onMessage: (data: unknown) => void) => () => void
  /** Gateway event stream by type (`'*'` = all). Tracked: removed on unload/reload/disable. */
  onEvent: (type: string, listener: (event: GatewayEvent) => void) => () => void
  /** Answer your own Python half's `ctx.request_client(...)` (see "Answering your Python half"). */
  onRequest: (name: string, handler: (request: PluginRequest) => unknown) => () => void
  /** Any other cleanup to run on unload/reload/disable (store subscriptions, injected DOM). */
  onDispose: (fn: () => void) => void
  /** Scoped timers and DOM listeners — cleared with the plugin. Each returns a disposer. */
  setTimeout: (fn: () => void, ms: number) => () => void
  setInterval: (fn: () => void, ms: number) => () => void
  addEventListener: (target: EventTarget, type: string, listener: EventListener, options?: AddEventListenerOptions | boolean) => () => void
  /** The curated OS door: native notification, open-external, reveal-in-file-manager, clipboard. */
  os: PluginOs
  /** Lines in the core pet's speech bubble, attributed to this plugin (see "Pet bubble"). */
  pet: PluginPet
  /** Script in the preview Browser page — declared capability + per-origin user consent
   *  (see "Preview page scripts"). */
  preview: PluginPreview
  /** Plugin-scoped JSON persistence (keys live under `hermes.plugin.<id>.`). */
  storage: PluginStorage
}
```

**コントリビューション**は、あらゆる面が共有する唯一の基本要素です。

```ts
interface Contribution {
  id: string          // you write the local id; the host namespaces it
  area: string        // WHERE it goes (a contribution-area constant)
  title?: string
  order?: number      // sort within the area (lower = earlier)
  when?: () => boolean // dynamic visibility; re-evaluated by the area
  enabled?: boolean
  render?: () => ReactNode  // the component to mount
  data?: unknown      // area-specific payload (see the cookbook)
}
```

どの領域かによって、`render`、`data`、またはその両方を渡します。

## コントリビューションの領域 — 実例集 {#contribution-areas--the-cookbook}

領域の定数は SDK から読み込みます。領域ごとに `data` の中身が違います。

| 面 | `area` | 渡すもの |
|---------|--------|-------------|
| レイアウトのペイン | `PANES_AREA`（`'panes'`） | `title` + `render` + `data: { placement, dock?, width?, height? }` |
| 全面のページ | `ROUTES_AREA` | `data: { path }` + `render` |
| サイドバーのナビ | `SIDEBAR_NAV_AREA` | `data: { path, label, codicon }` |
| ステータスバー | `STATUSBAR_AREAS.left` / `.right` | `render`（または `StatusbarItem` としての `data`） |
| タイトルバー | `TITLEBAR_AREAS.left` / `.center` / `.right` | `TitlebarTool` としての `data`、またはマウントに紐づく `<Contribute>` |
| ページの見出し | `WORKSPACE_PAGE_HEADER_AREA` | ページの中に置く `<WorkspacePageHeaderControl>`（分割タイルではその場に表示） |
| ⌘K のパレット | `PALETTE_AREA` | `data: PaletteContribution` |
| キー割り当て | `KEYBINDS_AREA` | `data: KeybindContribution` |
| テーマ | `THEMES_AREA` | `DesktopTheme` としての `data` |
| 入力欄まわり | `COMPOSER_AREAS.*` | 描画の差し込み口、またはミドルウェアと添付の提供元 |
| モデルメニューの行 | `MODEL_MENU_ROW_AREA` | `data: ModelMenuRowContribution` — モデルごとに、先頭のアイコンと末尾のバッジを付ける |
| Kanban のカードのバッジ | `KANBAN_CARD_AREAS.badges` | `data: KanbanCardBadgeContribution` — カードごとの短い文字ラベル。描くのはボード側 |
| 外観の設定 | `APPEARANCE_AREAS.extra` | `render` — Settings → Appearance の末尾に足す操作 |
| ツールのメディア | `TOOL_MEDIA_RENDERER_AREA`（`'transcript.toolMedia'`） | `data: { tools, render }` — 自分のパッケージのツールが作った `MEDIA:` のファイルを描く（[ツールのメディアの描き手](#tool-media-renderers)） |
| プラグインの設定ページ | `SETTINGS_PLUGINS_AREA`（`'settings.plugins'`） | `ctx.registerSettingsPage({ id, title, render, icon?, order?, children? })` を使います — Settings → Plugins の下に、サブページ付きの自分専用の項目を作ります |

### ペイン {#panes}

ペインは、レイアウトの木構造に置かれる 1 枚のタイルです。`placement` はその役割を表すもので、
同じ役割の既存のペインとタブとして重なります。そのあと利用者は好きな場所へドラッグできます。

```javascript
ctx.register({
  id: 'pane',
  area: 'panes',
  title: 'my pane',
  data: { placement: 'right', width: '260px' },
  render: () => jsx(MyPane, {})
})
```

`placement` は `'main' | 'left' | 'right' | 'top' | 'bottom'` です。重ねるのではなく特定の
**端**に置きたい場合は、`dock` の指定を足します。ペインのドロップ用のつまみにドラッグするのと
同じことです。

```javascript
// Below the conversation, 200px tall.
data: {
  placement: 'bottom',
  dock: { pane: 'workspace', pos: 'bottom' },
  height: '200px'
}
```

`dock.pane` にはどのペインの id でも書けます（`workspace` が本体の会話です。ほかに `sessions`、
`terminal`、`files`、`review`、`logs` があります）。`dock.pos` は
`'top' | 'bottom' | 'left' | 'right' | 'center'` です。区画の半分を占めてしまわないように、
`width` か `height` を宣言してください。

あるプラグインが出している唯一のペインを閉じると、そのプラグインは無効になります。
**Capabilities → Plugins** から有効に戻せます。1 つのプラグインが複数のペインを出している場合、
1 つ閉じてもそのペインが消えるだけで、ほかのペイン、コマンド、ミドルウェアは動いたままです。
**Reset layout** を使うと、閉じたコントリビューションのペインが戻ります。

### ページとサイドバーのナビ {#pages-and-sidebar-nav}

ルートは、組み込みの画面と同じように、作業領域のペインに全面のページを表示します。たどり着けるように、
サイドバーのナビの行（やパレットのコマンド）と組み合わせてください。

```javascript
import { ROUTES_AREA, SIDEBAR_NAV_AREA } from '@hermes/plugin-sdk'

ctx.registerMany([
  {
    id: 'page',
    area: ROUTES_AREA,
    data: { path: '/my-page' },
    render: () => jsx(MyPage, {})
  },
  {
    id: 'nav',
    area: SIDEBAR_NAV_AREA,
    data: { path: '/my-page', label: 'My Page', codicon: 'project' }
  }
])
```

`codicon` には [VS Code の codicon](https://microsoft.github.io/vscode-codicons/dist/codicon.html) の
id を書きます。どこからでも `host.navigate('/my-page')` でそのルートへ移動できます。

### ステータスバーとタイトルバー {#status-bar-and-title-bar}

ステータスバーの項目は、下のバーの左右どちらかの集まりに表示されます。いちばん簡単なのは
`render` 関数を渡すことです。ただのボタンでよければ、`StatusbarItem`
（`{ id, label?, icon?, detail?, variant?, menuItems?, … }`）としての `data` を使ってください。

```javascript
import { STATUSBAR_AREAS, TITLEBAR_AREAS } from '@hermes/plugin-sdk'

ctx.register({
  id: 'count',
  area: STATUSBAR_AREAS.right,
  order: 120,
  render: () => jsx(MyStatus, {})
})
```

タイトルバーの道具は、`TitlebarTool` の data（`{ id, label, icon, active?, onSelect? }`）として
`TITLEBAR_AREAS.left | .center | .right` に置きます。

タイトルバーの差し込み口は**恒久的なマウント先**です。そこに登録したコンポーネントは、利用者が
チャットと全面のページ（Capabilities、Messaging、Artifacts、追加したルート）を行き来する間も
マウントされたままです。そのため、全体に副作用を及ぼす `useEffect`（`<style>` タグの差し込み、
`html[data-*]` の属性、`MutationObserver`）は、登録ごとに 1 回だけ準備が走り、破棄のときに
1 回だけ後片付けが走ります。画面移動の途中で走ることはありません。

1 つのページだけのもの（かんばんのボード切り替えなど）は、代わりに
`WORKSPACE_PAGE_HEADER_AREA` に置いてください。そのページが画面にある間だけ、作業領域のパネルの
タブの見出しの行に描画され、それ以外のときは空になります。操作部品は、ページ自身の見出しの行の中で
`<WorkspacePageHeaderControl>`（後述）に包んでください。作業領域のペインではページの見出しに映し出され、
ページの見出しを持たない分割ルートのタイルでページを開いたときは、置いた場所にそのまま描画されます。
素の `<Contribute area={WORKSPACE_PAGE_HEADER_AREA}>` は、作業領域のペインでしか表示されません。

### パレットのコマンドとキー割り当て {#palette-commands-and-keybinds}

```javascript
import { PALETTE_AREA, KEYBINDS_AREA } from '@hermes/plugin-sdk'

ctx.registerMany([
  {
    id: 'open',
    area: PALETTE_AREA,
    data: {
      id: 'my-page.open',
      label: 'Open My Page',
      keywords: ['my', 'page'],
      run: () => host.navigate('/my-page')
    }
  },
  {
    id: 'refresh',
    area: KEYBINDS_AREA,
    data: {
      id: 'my-page.refresh',
      label: 'Refresh My Page',
      category: 'My Plugin',
      defaults: ['mod+shift+r'],
      run: () => void doRefresh()
    }
  }
])
```

キー割り当ては設定画面で利用者が変えられます。`defaults` は最初の割り当てにすぎません。

アプリ**自身**の操作（ブラウザーのパネルの切り替え、Settings を開く、入力欄にフォーカスする）を
動かしたいときは、そのショートカットの `KeyboardEvent` を作って送ってはいけません。利用者が割り当てを
変えているかもしれないからです。代わりに
[`ctx.runAction(id)`](#run-app-actions) を呼んでください。

### テーマ {#themes}

テーマのコントリビューションは、完全な `DesktopTheme` を `data` として渡します（名前、表示名、
色など）。組み込みのものと同じようにテーマの選択画面に現れます。

```javascript
import { THEMES_AREA } from '@hermes/plugin-sdk'

ctx.register({ id: 'noir', area: THEMES_AREA, data: myDesktopTheme })
```

テーマを登録すると一覧に載りますが、選ばれるわけではありません。`useTheme()` は、コンポーネントの
中から今の見た目を読み（`theme`、`themeName`、`availableThemes`、`resolvedMode`）、変更します
（`setTheme`、`setMode`、`previewTheme`）。

```javascript
import { Button, useTheme } from '@hermes/plugin-sdk'

function ThemePicker() {
  const { availableThemes, setTheme, themeName } = useTheme()

  return availableThemes.map(t => (
    <Button key={t.name} disabled={t.name === themeName} onClick={() => setTheme(t.name)}>
      {t.label}
    </Button>
  ))
}
```

描画以外のきっかけで切り替える場合 — ゲートウェイの接続、ソケットのイベント、`host.onEvent` の
コールバックなど — フックを掛けるコンポーネントがありません。そこでは `requestTheme(name)` を
使ってください。解決できない名前は、既定の見た目に置き換えられるのではなく拒否されます。そのため
戻り値がそのまま「入っているかどうか」の確認になり、名前を間違えても誰かの見た目を黙って
リセットしてしまうことはありません。

```javascript
import { host, requestTheme } from '@hermes/plugin-sdk'

host.onEvent('gateway.ready', () => {
  if (!requestTheme('noir')) {
    host.notifyError('Connected, but the noir theme is not installed.')
  }
})
```

どちらの窓口もエージェントごとに保存されるので、プラグインからの切り替えも手で選んだときと
まったく同じように残ります。テーマを差し替えるのではなく*今の*テーマに色味を足したいときは、
`setAccentOverride(hex)` を使い、`ctx.onDispose` で解除してください。公式の
[Accent Picker](https://github.com/NousResearch/hermes-official-plugins/tree/main/accent-picker) の
プラグインが、その実例です（そのままインストールできる完成したディスク型のプラグインでもあります）。

#### チャット切り替えの見た目を整える — `data-session-switching` {#styling-the-chat-switch--data-session-switching}

チャットを開くと、会話の記録は段階を踏んで配置されます。セッションが読み込まれ、行が並び、
復元されたスクロール位置が数フレーム後に落ち着きます。その途中を隠したい（またはフェードさせたい）
テーマは、ルートや DOM を監視するのではなく、文書化された属性を1つだけ狙います。コアは、切り替えが
始まったフレームから、新しい会話の行が画面に出てスクロール位置が落ち着くまでのあいだ、チャット画面の
ルート（`[data-chat-surface]`）に `data-session-switching="true"` を付け、
終わったら外します。

```css
/* Hide the transcript while it is being placed, fade it in when it lands. */
:root[data-hermes-theme="noir"] [data-chat-surface] [data-slot="aui_thread-viewport"] {
  transition: opacity 0.12s ease-out;
}
:root[data-hermes-theme="noir"] [data-chat-surface][data-session-switching] [data-slot="aui_thread-viewport"] {
  opacity: 0;
  transition: none;
}
```

- **画面ごとに付きます。** メインのチャットにもタイルの1枚1枚にも、それぞれの
  `[data-chat-surface]` があり、属性が付くのは切り替え中の画面だけです。メインのペインに
  絞るときは `[data-composer-target="main"]` を使います。
- **必ず外れます。** 属性はコア自身の読み込みとスクロール復元の段階が保持しています。
  読み込みの段階は会話の記録が届くか再開をあきらめた時点で、復元の段階は落ち着いた時点
  （上限のあるフレーム数）か利用者が最初にスクロール・キー・ポインターを操作した時点で終わり、
  アンマウント時にはどちらも終わります。このため、この属性の下で中身を隠すテーマが、チャットを
  隠したままにしてしまうことはありません。まっさらな空の下書きでは、この属性は付きません。
- **契約は属性そのものです。** 狙うのは `[data-session-switching]` と、
  `data-chat-surface` / `data-slot` のフックです。内部のクラス名は契約ではなく、予告なく
  変わります。属性を自分で付け外ししたり、ルートのリスナーや `MutationObserver` で同じことを
  再現したりしないでください（カタログの規則 8）。

これは t3-code-theme の `installSwitchFade` の書き方（フォーカスのストアのリスナーと、会話の行と
スクロール位置を `requestAnimationFrame` のループで見張り、自前のルート属性を切り替える仕組み）を
置き換えるものです。移行は、上の CSS だけで済みます。

### チャットのオーバーレイ {#chat-overlays}

入力欄の中の行ではなく、チャットに付いて動く視覚効果には `CHAT_OVERLAY_AREA`（`chat.overlay`）を
使います。Desktop は、入力欄が固定表示されている表示中のチャットごとに、はみ出しを切り取り、クリックを
下へ通す層を用意します。この層は、タブが隠れたとき、入力欄がフローティングになったとき、セッションが
変わったときに取り外されます。タイルにはそれぞれ専用のインスタンスが付きます。

```javascript
import { CHAT_OVERLAY_AREA, useChatOverlay } from '@hermes/plugin-sdk'
import { jsx } from 'react/jsx-runtime'

function Marker() {
  const { composer, busy } = useChatOverlay(16)
  return jsx('span', {
    'aria-hidden': true,
    style: {
      position: 'absolute', top: composer.top - 12, left: composer.left + 20,
      width: 8, height: 8, borderRadius: '50%', background: 'currentColor',
      opacity: busy ? 1 : 0.4
    }
  })
}

export default {
  id: 'chat-marker',
  name: 'Chat marker',
  register(ctx) {
    ctx.register({ id: 'marker', area: CHAT_OVERLAY_AREA, render: Marker })
  }
}
```

`useChatOverlay(clearance)` は、登録した部品の中で呼び出します。`clearance` は、最後のメッセージの
後ろに追加してほしい余白を CSS ピクセルで指定する値で、既定は 0 です。有効な要求のうち最大のものが
採用され、上限は 120 です。何も描かないときは 0 を渡してください。クリックなどを受け取らせるのは
個々の操作部品だけにし、`pointerEvents: 'auto'` を指定します。

- `width`、`height`、`composer: { left, top, width }` は、層の左上を基準とした CSS ピクセルです。
  入力欄の端は、表示中の状態の引き出しや帯が開閉すると、それに合わせて動きます。
- `sessionId` は実行時の ID です。新しい下書きのときと、チャットの再開が終わっていない間は
  `null` になります。再マウントなしで変わることもあります。`busy`、`focused`、
  `landing`、`scrolledUp` は、ウィンドウ全体ではなくこのチャットの状態を表します。
- `onActivity(listener)` は購読を解除する関数を返します。リスナーが受け取るのは
  `{ type: 'pointer', x, y }`、`{ type: 'leave' }`、`{ type: 'input' }` のいずれかで、
  下書きや DOM イベントが渡ることはありません。`focusComposer()` は、この入力欄へフォーカスを戻します。
- `playTextEffect({ x, y, mode, radius, durationMs })` は、近くの本文か開始画面のタイトルに効果をかけます。
  必須なのは `x` と `y` だけで、ポインターの動きと同じ、層の中での CSS ピクセルです。
  半径の既定は 160（最大 480）です。
  - `mode: 'ripple'`（既定）は、単語を 900 ms（最大 2000）の間、強調します。
  - `mode: 'scatter'` は、見えている文字を最大 360 文字、入力欄の端まで弾ませながら落とし、
    その後、元の位置へ巻き戻します。既定の長さは 5500 ms（最大 6000）です。
    ペインをスクロールするか文字を入力すると、アニメーションは取り消されます。

効果を描くのはホスト側です。受け取れるのは取り消し用の関数だけで、テキスト、範囲、一致した件数は
渡されません。新しく呼び出すと、この部品が出していた効果は置き換わります。視差効果を減らす設定では、
動きのない強調になります。CSS Custom Highlights が無い環境では、呼び出しても何も起きません。
`playTextEffect` を持つ古いホストは `mode` を無視し、単語の波紋を再生します。
ゲームの進行は、効果が実際に描画されるかどうかに左右されないようにしてください。

```js
const cancel = chat.playTextEffect({ mode: 'scatter', x, y, radius: 260 })
// On replay or early dismissal:
cancel()
```

### 入力欄の拡張 {#composer-extensions}

`COMPOSER_AREAS`（`top`、`bottom`、`underside`、`leading`、`actions`、
`attachments`、`middleware`、`contextMenu`）を使うと、メッセージの入力欄のまわりに操作を足したり、添付の提供元を
用意したり、送信前に下書きを加工したり（`handler(draft) => draft | null` を持つ
`ComposerMiddleware`）できます。`top` は入力の上の帯、`bottom` は入力の格子の下の行で、どちらも
入力欄の枠の内側にあります。`underside` は入力欄全体の**下**に浮かぶ帯で、自前の枠を持ちません。
入力の枠の外に置きたい提案のピルや状態の案内の置き場所です（next-prompt のプラグインは、
「next prompt」のピルをここに描画しています）。`leading` か `actions` に登録した操作部品が
マウントされている間、カードは 2 行の配置になります。入力は専用の 1 行を保ち、`+` とツールの並びは
次の行に入ります。そのため、プラグインのアイコンが入力を狭めたり、モデル名を途中で切ったりすることは
ありません。こうした部品の最後の 1 つが登録を解除すると、1 行のピルに戻ります。

### 入力欄の右クリックメニュー — 入力欄を右クリックしたときの行 {#composer-context-menu}

`COMPOSER_AREAS.contextMenu` は、利用者が**入力欄**（メインの入力欄か、メッセージを編集する入力欄）を
右クリックしたときにアプリが開くメニューへ行を足します。
コントリビューションはデータで、中身はアプリが右クリックのたびに 1 回呼ぶ `items(context)` 関数です。
行はアプリが自前のメニュー項目で描くので、フォーカス、見た目、キーボードでの移動が
組み込みの項目と同じになります。プラグインがメニューの DOM に触ることはありません。

```javascript
import { COMPOSER_AREAS, host } from '@hermes/plugin-sdk'

ctx.register({
  id: 'spelling',
  area: COMPOSER_AREAS.contextMenu,
  data: {
    // context = { word: string | null, selection: string } — nothing else.
    items: ({ word }) => {
      if (!word || isKnown(word)) return []

      return [
        ...suggest(word).slice(0, 5).map(suggestion => ({
          label: suggestion,
          // Runs after the menu closed, with the caret back in the composer.
          onSelect: action => action.replaceWord(suggestion)
        })),
        { label: ctx.i18n.t('addToDictionary'), onSelect: () => void host.spellcheck.addWord(word) }
      ]
    }
  }
})
```

```ts
interface ComposerContextMenuContext {
  word: string | null // the word under the caret (or at the selection's start)
  selection: string // the selected composer text, '' when the caret is collapsed
}

interface ComposerContextMenuItem {
  label: string // plain text: controls/bidi overrides stripped, clamped to 80 chars
  disabled?: boolean
  onSelect: (action: ComposerContextMenuAction) => void
}

interface ComposerContextMenuAction extends ComposerContextMenuContext {
  replaceWord(text: string): boolean // one line, <= 200 chars
}
```

**アプリが受け持つこと。** クリックが入力欄の上だったかどうかはアプリが判定します。それ以外の
入力（設定画面の入力欄、API キー、ダイアログ、会話の表示）では、提供元に問い合わせることはありません。
提供元に見えるのは 2 つの文字列 — 単語と、入力欄で選択している文字列（最大 2,000 文字）— だけで、
要素、`Range`、それ以外の文字列は見えません。
提供元に許された編集は `replaceWord` だけです。利用者が右クリックした単語そのものを
Chromium 自身の編集コマンドで置き換え、使えるのは 1 回きりです。入力欄のその位置に
もうその単語が無いときは、何も変えずに `false` を返します。
それ以外のことには [`host.composer`](#composer-draft-api--read-and-write-the-live-input) を使ってください。

**調停。** プラグインごとに専用の区画があり、アプリ自身のスペルチェックの行の後ろ、
切り取り / コピー / 貼り付けの前に置かれます。プラグインはプラグイン ID の順
（コードポイント順、その次にコントリビューション ID の順）に並び、読み込み順や `order` は関係しません。
1 つのプラグインが出せるのは、全コントリビューションを合わせて**最大 6 行**で、超えた行は
捨てられます。例外を投げる提供元、配列以外を返す提供元、文字列のラベルか `onSelect` 関数を
持たない行は何も足さず、ほかの行はそのまま残ります。`onSelect` が投げた例外はログに残るだけで、
外へは送られません。`ctx.register` で登録した行は、プラグインを読み込み解除したり無効にしたりすると
消えます。そのとき開いているメニューからも消えます。

#### スペルチェックの辞書 — `host.spellcheck` {#spell-check-dictionary--hostspellcheck}

```ts
host.spellcheck.addWord(word: string): Promise<boolean>
host.spellcheck.removeWord(word: string): Promise<boolean>
```

アプリの Chromium のスペルチェック辞書に単語を 1 つ足したり、取り除いたりします。これで
アプリ全体で赤い下線が消えます（または戻ります）。メインプロセスが受け取るのは、範囲の決まった 1 語だけです。
文字、結合記号、数字、語中の `'` / `-` からなり、文字を 1 つ以上含み、64 文字以内であること。
それ以外は辞書に触れずに `false` で解決します。古いデスクトップのシェルでも同じです。
辞書を一覧したり読んだりする方法はありません。

### 入力欄の下書き API — 今の入力を読み書きする {#composer-draft-api--read-and-write-the-live-input}

入力欄の領域ではできないこと — 入力欄に文字を**入れる**、中身を置き換える、今の下書きを読む、
送信する — には、`host.composer` を使ってください。これが正式な窓口です。ProseMirror の DOM に
手を伸ばしたり、`[data-composer-target]` で探したり、合成した `InputEvent` を流したりするのは
プラグインの範囲の外で（カタログの規則 8）、アプリのマークアップが変わった瞬間に壊れます。
宛先の指定は次のとおりです。`null` は利用者が今入力している入力欄、セッションの id（保存された
ものでも実行時のものでも）は、主となるペインかタイルにあるそのセッションの入力欄、`'new'` は
まだセッションの id を持たない新しい下書きです。

```javascript
import { host } from '@hermes/plugin-sdk'

// Append to the active composer (modes: 'block' | 'inline' | 'prefix';
// 'prefix' seats a slash command at the start). Acknowledged like setDraft:
// true when a mounted surface applied the text, false when the text is blank
// or no live surface answers for the address.
const inserted = await host.composer.insertText(null, 'draft note', { mode: 'inline' })

// Replace a session's whole draft — '@'-ref and '/command' tokens hydrate
// into chips exactly like an official paste. False when no mounted surface
// answers (an unmounted session is never half-written).
const ok = await host.composer.setDraft('sess-1', 'plan:\n- @file:src/app.ts')

// Read the live draft: the mounted surface's in-DOM text (unsaved keystrokes
// included), falling back to the debounced persisted stash. Null when nothing
// holds it.
const text = await host.composer.getDraft('sess-1')

// Send as if the user typed + pressed Enter. Fail-closed like the app's own
// panels: no visible surface for the address → false, never a broadcast.
const sent = host.composer.submit('sess-1', 'ship it')

// Put the caret in a composer (same addressing). insertText/setDraft already
// focus a visible surface they paint; use this to return the caret after a
// plugin popover closes or from a "go to input" keybind.
host.composer.focus(null)
```

```ts
host.composer: {
  getDraft(sessionId: string | null): Promise<string | null>
  setDraft(sessionId: string | null, text: string): Promise<boolean>
  insertText(sessionId: string | null, text: string, opts?: { mode?: 'block' | 'inline' | 'prefix' }): Promise<boolean>
  submit(sessionId: string | null, text: string): boolean
  focus(sessionId: string | null): void
}
```

**調停。** どの動詞も、宛先について安全側に閉じます。要求に応えるのは、そのセッションを
受け持つマウント済みの入力欄（そのタイル、またはそのセッションを表示している主となるペイン）
だけです。`null` に応えるのは、アプリのフォーカスの経路が今向いている面だけです。`'new'` に
応えるのは、セッションを表示していない間の主となるペインだけで、今入力中の入力欄へ流れることは
ありません。ぴったり合う面が無ければ `null` / `false` を返し、
たまたまマウントされているペインへばらまくことはしません。書き込みはアプリ自身の描画の経路を
通るので、`@` の参照や `/` のコマンドの記法はチップとして組み立てられ、結果は利用者が
貼り付けたときとバイト単位で同じになります。これらは入力と同じ権限を持つ、利用者が起こす
1 回ごとの操作です。そのあと下書きを「持つ」プラグインはいないので、無効にしたときに
**後片付けするものはありません**。入力欄のまわりにずっと居続けたいプラグインは、代わりに
`COMPOSER_AREAS` の差し込み口を使ってください。

複数のセッションを扱うプラグインは、セッションごとの状態（自分のパネルがどのセッションを
編集しているか）を自分の側で持ち、その id をここに渡します。1 つのプラグインの書き込みが
別のセッションの入力欄に入ってしまうことはないと、この経路が保証します。

**DOM への手出しからの移行**（この API と兄弟の API を作るきっかけになった、保留中のカタログのプラグイン。
pet-wallet の行は[ペットの吹き出し](#pet-bubble)の窓口を使います）:

| プラグイン | 以前 | 今 |
|---|---|---|
| next-prompt (#120660) | `window.dispatchEvent(new CustomEvent('hermes:composer-insert', …))` と、`setTimeout` での `hermes:composer-focus`。見えている対象を探す `[data-composer-target]`/`[data-pane-hidden]` の走査 | `await host.composer.insertText(null, suggestion.text, { mode: 'block' })`。ピルがカーソルを奪った場合は続けて `host.composer.focus(null)` |
| prompt-snippets (#116030) | 同じ `hermes:composer-insert` のイベント。`[data-slot="composer-input"]`/ProseMirror の `textContent` と、合成した `InputEvent` による代替。`surfaceEditorEl().focus()` | `host.composer.insertText(sid, text, { mode: 'block' })`。代替は `setDraft(sid, (await getDraft(sid) ?? '') + '\n' + text)` に置き換え、`host.composer.focus(sid)` — `sid = host.state.focusedSessionId.get()` |
| prompt-enhancer (#116031) | エディターの子ノードをたどって文字列にし、チップの DOM を組み直して、`replaceChildren` と合成した `InputEvent` | `const draft = await host.composer.getDraft(sid)` → 加工 → `await host.composer.setDraft(sid, enhanced)`（チップはアプリ側で組み立てられます）。元に戻すのも `setDraft` をもう一度 |
| memory-review (#115966) | `/memory …` に `host.request('slash.exec', { session_id, command })` — すでに SDK だけで完結 | 任意: 実行する代わりに `host.composer.insertText(sid, '/memory pending', { mode: 'prefix' })` でコマンドを利用者のために置いておく |
| intelligent-tool-break (#115964) | 「Message」ボタンは「type /break」とトーストを出すだけ（入力欄には書かない） | `host.composer.setDraft(host.state.focusedSessionId.get(), '/break ')` のあと `host.composer.focus(null)` で、本来意図した動きに戻る |
| pet-wallet (#135178) | 中核のペットを探す `document.querySelector('canvas[aria-label$=" pet"]')`、毎フレームそれを追いかける `document.body` 上の `position:fixed; z-index:9999` の重ね表示、文書全体に張ったキャプチャ段階のポインターのリスナー | `ctx.pet.say(text, { id: 'balance', tone?, ttlMs? })` — 中核の吹き出しが、ウィンドウ内でも切り離した状態でも、ペットの上にプラグイン名付きで表示します。`ctx.pet.visible` でペットがいないことがわかるので、そのときはステータスバーのチップに切り替えられます |
| browser-toggle | 組み込みのブラウザーのパネルのショートカットを装うための `document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'L', ctrlKey: true, shiftKey: true, … }))`。利用者が割り当てを変えたり外したりすると、何も言わずに動かなくなります | `ctx.runAction('view.showBrowser')` — 割り当てがどうであれ、ショートカットやパレットの項目と同じ処理を実行します（[アプリの操作を実行する](#run-app-actions)） |

表の `sessionId` は、プラグインの UI が紐づいているセッションの id です。入力欄の差し込み口の
描画では `host.state.focusedSessionId.get()` です。

**文字入力を受け取る自前の画面。** 専用の入力欄を持つプラグインのペイン（グループルームもその
1 つです）は、ユーザーがその中で作業している間、アプリの「有効な入力欄」のキーを保持します。すると、
「有効な入力欄」に向けた要求は、分割表示の隣にあるチャットではなく、その入力欄に届きます。対象は、
Escape での停止、入力開始でのフォーカス、フォーカスと音声入力のキー、`null` 宛ての `host.composer` の
操作、フォーカスの無い状態での画像の貼り付けです。

```tsx
import { DictationStrip, useActiveComposerClaim, useSurfaceDictation } from '@hermes/plugin-sdk'

// owner: the connection and profile your surface belongs to (recording, STT settings, transcription)
const dictation = useSurfaceDictation({ focusInput, onTranscript: text => append(text), owner })

const { holds } = useActiveComposerClaim(surfaceRef, {
  target: 'my-plugin:room-1',
  focus: typeChar => { input.focus(); if (typeChar) append(typeChar) },
  insert: (text, mode) => { append(text); return true },
  draft: { read: () => draft, write: text => { setDraft(text); return true } },
  dictate: dictation.dictate,
  escape: true, // your own Escape handler stops or dismisses
  available: feature => !locked // withdraw a feature for a moment
})

{dictation.status !== 'idle' && (
  <DictationStrip activity={dictation.activity} cancel={dictation.cancel}
    onStop={dictation.dictate} onStopAndSend={dictation.stopAndSend} />
)}
```

`surfaceRef` の内側をクリックするかフォーカスするとキーを取得し、それ以外の場所をクリックするかフォーカスすると返します。画面の上に開いたダイアログ、メニュー、ポップオーバー、コマンドパレットは、画面を離れたことにはなりません。要素が
マウントされていない間や、隠れたペインにある間も、キーは失効します。渡したハンドラーの 1 つひとつが、
キーの対象になる機能です。渡さなかった機能や `available` で取り下げた機能は、取得前にキーを持っていた
チャットへ回るので、有効な入力欄に向けた要求が行き場を失うことはありません。音声会話、送信、参照チップ、
モデルメニュー、スクリーンショット、承認のキー、HUD は、常にそのチャットへ
届きます。
`holds()` は、ユーザーの最後のクリックかフォーカスが画面の内側だったかどうかを返します。文字起こしのように後から完了する処理は、これが成り立つ間だけフォーカスを戻してください。`useSurfaceDictation` は、入力欄と同じ録音と文字起こしを実行します。`onTranscriptAndSend` を渡さない場合、帯の ↑ は `onTranscript` を通して言葉を渡します。`status` が `idle` でない間は
必ず `DictationStrip` を描画し、マイクが開いていることが見えるようにしてください。

自前のキー処理には次のものが使えます。`OVERLAY_SURFACE_SELECTOR` は、ダイアログ、メニュー、リストボックス、
ポッパーの層が開いている間、アプリが処理を控えるために使っているセレクターです。`isEditableTarget` は
テキスト欄とほかの対象を見分け、`isImeComposing` は IME の変換中のキーかどうかを示します。

### セッションの行 — 装飾とセッション一覧の API {#session-rows--decorations--the-session-list-api}

`SESSION_ROW_AREAS`（`leading`、`trailing`）を使うと、サイドバーのセッションの行を飾れます。
`render({ sessionId })` を持つ `data` のコントリビューションを登録し、小さな要素（バッジ、
色見本、タグ）か、自分が受け持たない行には `null` を返します。登録しても、ほかの行には何の
負担もかかりません。

```ts
import { SESSION_ROW_AREAS, type SessionRowSlotContribution } from '@hermes/plugin-sdk'

ctx.register({
  area: SESSION_ROW_AREAS.trailing,
  id: 'my-tag',
  data: {
    render: ({ sessionId }) => (owned.has(sessionId) ? <span className="my-tag">★</span> : null)
  } satisfies SessionRowSlotContribution
})
```

差し込み口は、どちらのシェルでも描画されます。クラシックでは、`leading` は行の状態の点のすぐ後ろに、
`trailing` はホバー時の操作の前に置かれます。新デザインのサイドバーの行は 1 つのボタンです。`leading` は
題名の前（ピン留めした行では点の後ろ）に、`trailing` は題名の後ろで経過時間の前に置かれ、どちらも
そのボタンの中にあって、ボタンのホバー時と選択時の色の変化に乗ります。そこでも装飾は装飾にとどめてください。
入れ子にした操作部品は独立したタブ移動の止まり先にならないので、クリックできるものは必ず
`stopPropagation()` を呼び（呼ばないとクリックでチャットが開きます）、別のたどり着き方も用意してください。
`null` を描画した差し込み口は場所を取りません。プラグインが受け持たない行は、形がまったく変わりません。

これをセッション一覧の API と組み合わせてください。アプリ自身の操作と同じ保存先に書くので、
プラグインの操作と手でのクリックが食い違うことはありません。

```ts
host.sessions.pin(storedSessionId: string, pinned?: boolean, index?: number): void
host.sessions.reorder(storedSessionIds: string[]): void   // Recents; [] = clear manual order → default sort
host.sessions.reorderPinned(storedSessionIds: string[]): void  // Pinned section; omitted pins keep their slot
host.sessions.setColor(storedSessionId: string, color: string | null): void
```

id は**保存された**セッションの id です。実行時の id は、長く残る系譜の根に解決されるので、
ピン留めや色は圧縮による id の入れ替わりを越えて残ります。行の装飾の差し込み口も、描画に
渡すのは同じ長く残る id（`_lineage_root_id ?? id`）で、実行時の id ではありません。解決には、
このウィンドウが読み込んだ行を使います。読み込んだどの行にも合わない id はそのまま書かれるので、
一覧から外れてスクロールしたかもしれないセッションには、（覚えておいた実行時の id ではなく）
差し込み口の長く残る id を渡してください。`reorder` も同じ id を受け取り、内部でそれぞれを行の
実行時の id に対応付けます。Recents の並び順の保存先は、ドラッグの経路と同じく実行時の id を
キーにしているためです。`pin(id, true, index)` は、Pinned の一覧のその位置にピンを差し込みます
（2 つのピンの間へのドロップにあたります）。`index` が無ければ、行の ⇧-クリックと同じく末尾に
足します。

**調停。** これらの動詞は、利用者のデータを利用者の操作として 1 回ずつ書き換えるものです。
利用者がクリックしたときとまったく同じく最後の書き込みが勝ち、そのあと結果を持つプラグインは
いません。差し込み口のコントリビューションは**すべて**マウントされます（先勝ちではなく登録順）。
それぞれが自分のエラー境界の中にあるので、ある行で例外を投げたり `null` を返したりした
プラグインが、ほかのプラグインのその行の装飾を消すことはできず、1 つの行に 2 つの装飾があれば
横に並んで表示されます。行のレイアウト、操作、題名は中核が持ち続けます。差し込み口は足すだけで、
置き換えはしません。

**後片付け。** 動詞には要りません。差し込み口のコントリビューションは、`ctx.register` の
破棄用の関数で取り除かれます（無効にしたり読み込み直したりすると外れ、行は装飾なしで
描き直されます）。

保留中のカタログのプラグインの移行:

- **drag-to-pin-session** — `onTogglePin` / `onReorderSessions` / `session._lineage_root_id`
  を得るための `__reactFiber$*` の走査を、行の差し込み口の id に置き換えます
  （`SESSION_ROW_AREAS.leading` の下の `render: ({ sessionId }) => …` で、行ごとの長く残る id が
  手に入ります）。そのうえで、Pinned の区画へのドロップには `host.sessions.pin(sessionId, true, dropIndex)`、
  Recents へ戻すドロップには `host.sessions.pin(sessionId, false)`、Pinned の区画の中での
  ドラッグには `host.sessions.reorderPinned(ids)`、「手動の並び順をリセット」の経路には
  `host.sessions.reorder([])` を使います。
- **better-session-appearance** — `localStorage` の
  `hermes.desktop.sessionColors` への書き込みと、fiber から拾った `onChange` を
  `host.sessions.setColor(sessionId, hex)` に置き換え（`null` で解除）、行の状態の点を書き換える
  代わりに、行ごとの記号を `SESSION_ROW_AREAS.leading` から描画します（`_lineage_root_id` から
  得ていた長く残る id は、差し込み口の `sessionId` です）。

`COMPOSER_AREAS.modelPill` は、モデルのピルの**表示名**を上書きします。提供元
（`{ label: (ctx: ComposerModelPillContext) => string | null }`）は
`{ model, reasoningEffort, compact }` を受け取り、表示する文字列を返すか、`null` を返して次の
提供元（最後は中核の表示名）に譲ります。ピルの枠、ピン留めの点、メニューはそのままで、変わるのは
表示名だけです。今のプラグインがしている MutationObserver での文字の書き換えに代わる、
正式な方法です。

#### モデルのピルの表示名の提供元 {#model-pill-label-providers}

```ts
import { COMPOSER_AREAS, type ComposerModelPillContext, type ComposerModelPillProvider } from '@hermes/plugin-sdk'

interface ComposerModelPillContext {
  model: string            // the model slug the pill would show
  reasoningEffort: string  // the session's live effort level, '' when the model has none
  compact: boolean         // floating-composer mode: chevron only, providers are NOT consulted
}
interface ComposerModelPillProvider {
  label: (ctx: ComposerModelPillContext) => string | null
}

ctx.register({
  area: COMPOSER_AREAS.modelPill,
  id: 'my-label',
  data: { label: ({ model, reasoningEffort }) => reasoningEffort ? `${model} · ${reasoningEffort}` : null } satisfies ComposerModelPillProvider
})
```

**調停。** 提供元は登録簿の順に問い合わせられ、*最初の空でない文字列が勝ちます*。それより
あとの提供元は呼ばれません。それ以外の値はすべて辞退とみなされ、次の提供元に問い合わせます。
`null`、`''`、空白だけの文字列、そして文字列でない値（表示名はそのまま JSX に入るので、
オブジェクト、配列、数値は決して描画されません）です。**例外を投げた**提供元も辞退と同じ扱いで、
エラーは握りつぶされ、ピルは次の提供元、最後は中核の表示名へ進みます。そのため壊れた
プラグインがピルを空白にしてしまうことはありません。`reasoningEffort` は常に `string` です
（モデルに推論の強さが無いときは `''` で、`undefined` にはなりません）。compact（浮かぶ入力欄）の
表示では、ピルは山形の印だけを描き、どの提供元も呼ばれません。`label()` が評価し直されるのは、
登録簿、モデル、推論の強さ、compact のフラグのどれかが変わったときだけです。

**後片付け。** 提供元は普通のデータのコントリビューションです。`ctx.register` が破棄用の関数を
返し、プラグインが無効にされたり読み込み直されたりすると読み込む側が取り除き、その時点で中核の
表示名に戻ります。`ctx.onDispose` で元に戻すものはありません。

**compact-reasoning-label の移行。** このプラグインは以前、
`[data-slot="composer-root"] button span.truncate` でピルを探し、`span.textContent` から
末尾の推論の強さを表す語を正規表現で取り除き、その処理を body 全体の
`MutationObserver` と 1 秒ごとの `setInterval` で繰り返していました。今のビルドでは中核の表示名に
推論の強さの語はもう含まれない（強さには専用の `ReasoningPill` があります）ので、取り除く処理は
何もしません。正式な形は、描画された文字を編集するのではなく、コンテキストから表示名を計算する
ことです。

```js
register(ctx) {
  ctx.register({
    area: COMPOSER_AREAS.modelPill,
    id: 'compact-reasoning-label',
    // Decline (null) whenever there is nothing to change so the core label wins.
    data: { label: ({ model }) => shorten(model) ?? null }
  })
  // No MutationObserver, no setInterval, no injected <style>: the contribution is
  // disposed with the plugin.
}
```

このプラグインが差し込んでいた、推論のピルの表示を切り替える CSS には対応するフックがありません。
それが要るのは、アプリが狭い幅でその表示名を隠すようになった場合だけです。

#### モデルメニューの行の飾り {#model-menu-row-decorations}

`MODEL_MENU_ROW_AREA` は、ネイティブのモデルメニューの中にモデルごとの印を付けます。対象は、入力欄の
ピルから開くメニューと、`ModelCatalogMenu` を描画するほかのすべての画面です。コントリビューションは
`decorate(row)` を渡します。コアはその戻り値を、行の決まった2つの場所に描きます。モデル名の前の
**先頭のアイコン**と、コア自身のチップの後ろの**末尾のバッジ**です。行のマークアップ、名前、
星、サブメニュー、クリック時の動作はコアのままです。

```ts
import { MODEL_MENU_ROW_AREA, type ModelMenuRowContribution } from '@hermes/plugin-sdk'

interface ModelMenuRowContext {
  provider: string  // provider slug: 'anthropic', 'openrouter', …
  model: string     // the model id the row commits
  label: string     // the display name core paints on the row
}
interface ModelMenuRowDecoration {
  icon?: ReactNode  // element (<img>, <svg>, a component) or short text, drawn in a 1rem box
  badge?: string    // plain text chip
}

ctx.register({
  area: MODEL_MENU_ROW_AREA,
  id: 'provider-marks',
  data: {
    decorate: ({ provider }) => {
      const src = PROVIDER_ICONS[provider]   // data: URL of an SVG mark
      return src ? { icon: <img alt="" src={src} /> } : null
    }
  } satisfies ModelMenuRowContribution
})
```

**調停。** 飾りの関数は登録簿の順に、**場所ごとに**実行されます。使える `icon` を最初に返したものが
アイコンの場所を、使える `badge` を最初に返したものがバッジの場所を埋めるので、アイコンのプラグインと
料金バッジのプラグインを同じ行で組み合わせられます。`null`（または使えるものが無い戻り値）は辞退の
意味になります。アイコンとして扱うのは React の要素か空でない文字列だけ、バッジとして扱うのは空でない
文字列だけで、それ以外は描画せずに無視します。**例外を投げた**飾りの関数も辞退として扱い、描画中に
例外を投げたアイコンのコンポーネントは、自分の場所だけを空にします（それぞれが専用のエラー境界の中に
あるためです）。壊れたプラグインがメニューごと落とすことはありません。
`decorate()` が再実行されるのは、登録簿か、行の provider / model / label が変わったときだけなので、
純粋な引き当てにしておいてください。

**片付け。** 通常のデータのコントリビューションです。`ctx.register` の解除関数（とプラグインの
無効化・再読み込み）で取り除かれ、行は飾りの無い状態で描き直されます。

**t3-code-theme の移行。** このテーマは、メニューの DOM から行を探し出してマスク画像を書き込む
`MutationObserver` で、開いたメニューに提供元の印を描いていました。同じ印は、
`decorate({ provider })` が
`{ icon: <img alt="" src={providerSvgDataUrl(provider)} /> }` を返すだけで出せます。DOM を読む必要が無く、
メニューのマークアップが変わっても行は動き続けます。

#### Kanban のカードのバッジ {#kanban-card-badges}

`KANBAN_CARD_AREAS.badges` は、Kanban のカードのタイルに小さな文字ラベルを付けます。
テナント、CI の状態、見積もりなどです。コントリビューションは `decorate(card)` を用意し、
ボードはその戻り値を、カードのタイトルの上にある決まった行にチップとして描きます。
カードのマークアップ、レイアウト、ドラッグ&ドロップ、クリック、右クリックメニューはボードのもののままで、
どのプラグインもバッジを付けていないカードでは、この行は場所を取りません。

```ts
import {
  KANBAN_CARD_AREAS,
  KANBAN_CARD_BADGE_HUES,
  type KanbanCardBadgeContribution
} from '@hermes/plugin-sdk'

interface KanbanCard {            // frozen; identity and routing fields only
  id: string                      // task id (t_…): key your own per-card data by it
  status: string                  // the column: 'triage', 'ready', 'running', …
  tenant: string | null
  assignee: string | null
}
interface KanbanCardBoard {       // frozen; shared by every card on the board
  tenants: readonly string[]      // every tenant on the board (its filter menu's list)
}
interface KanbanCardBadge {
  label: string                   // plain text
  tone?: KanbanCardBadgeTone      // 'neutral' (default) or one of KANBAN_CARD_BADGE_HUES
  tooltip?: string                // plain text hover line
}

ctx.register({
  area: KANBAN_CARD_AREAS.badges,
  id: 'tenant',
  data: {
    // `tenants` lets you give each tenant on the board its own hue instead of
    // hashing blind (two tenants can hash to the same one).
    decorate: ({ tenant }, { tenants }) =>
      tenant
        ? { label: tenant, tone: KANBAN_CARD_BADGE_HUES[distinctIndex(tenant, tenants) % 12], tooltip: `Tenant: ${tenant}` }
        : null
  } satisfies KanbanCardBadgeContribution
})
```

`decorate(card, board)` は、バッジを 1 つ、配列、または何も言うことがないカードには `null` を
返せます。カードの情報には文章（タイトル、本文、要約、コメント、実行結果）は含まれません。
ほかに必要なものは、`id` をキーに自分のデータから引いてください
（自分のバックエンドへの `ctx.rest`、`ctx.storage`）。どちらの情報も凍結されています。

**ボードが受け付けるもの**（`KANBAN_CARD_BADGE_LIMITS`）:

- **文字だけ。** `label` と `tooltip` は文字列でなければならず、マークアップではなく文字として
  描かれます。制御文字、bidi の上書き、ゼロ幅の文字は取り除かれ、空白はまとめられ、
  24 文字（`label`）または 160 文字（`tooltip`）を超える部分は省略記号で短くされます。
  空のラベルや文字列でないラベルは無視されます。それ以外の項目（`render`、`html`、スタイル）も
  無視されます。
- **決まった色の組。** `tone` は `'neutral'` か、12 色の
  `KANBAN_CARD_BADGE_HUES`（`'red'`、`'orange'`、… `'pink'`。アプリの識別色を色相順に並べたもので、
  `PROFILE_SWATCHES` と同じ組）のどれかです。それ以外は neutral で描かれます。
  実際の色はボードがテーマに合わせて選びます。
- **1 枚のカードにつき、プラグインごとに 2 つまで。** この領域へのそのプラグインの
  全コントリビューションを合わせて数えます。超えたバッジは捨てられます。
- **出どころの表示。** どのバッジのツールチップも末尾がプラグインの名前で終わるので、
  利用者はどのプラグインが描いたのかをいつでも見分けられます。

**調停。** すべてのプラグインのバッジが横に並びます。ほかのプラグインのバッジを隠したり、
並べ替えたり、見た目を変えたりすることはできません。行の順は、プラグイン ID、
コントリビューション ID、`decorate` が返した順の順です。ここではコントリビューションの
`order` は無視されるので、読み込み順や競り合いでバッジを動かすことはできません。
**例外を投げた**装飾関数は何も足さず（ログは 1 回だけ）、行の残りはそのまま描かれます。

**更新と後片付け。** `decorate()` は、登録内容が変わったとき、カードの id、status、tenant、
assignee が変わったとき、ボードのテナントの一覧が変わったときに再実行されます。なので、
純粋な引き当てにしておいてください。自分のデータが変わったとき（利用者が自分の設定ページで
新しい色を固定したときなど）は、同じ `id` で `ctx.register` をもう一度呼びます。
新しい登録が古いものと入れ替わり、ボードが描き直されます。手元には最新の後片付け関数を
持っておいてください。最初のものを呼ぶと、入れ替えた登録が消えてしまいます。無効化、再読み込み、
読み込み解除のときは、ホストがコントリビューションを取り除き、カードはそのバッジ抜きで描き直されます。
`ctx.onDispose` で元に戻すものはありません。

**DOM を書き換えて飾っていたプラグインの移行**（kanban-tenant-labels）: 経路のポーリング、
`MutationObserver`、タイルの照合、差し込んでいた `<span>`、Kanban プラグインのクエリの
キャッシュの読み取りを消してください。飾り付けの全体が、上の
`ctx.register` の呼び出し 1 つになります。重ならない色の割り当ては、クエリのキャッシュの
スナップショットではなく `board.tenants` の上で動き、固定していた色は
`KANBAN_CARD_BADGE_HUES` に対応させます（12 色は同じ `hsl(n×30 68% 58%)` の組で、
並び順も同じです）。

### 外観の設定 {#appearance-settings}

`APPEARANCE_AREAS.extra` は、コントリビューションを **Settings →
Appearance** の末尾、組み込みの区画のあとに描画します。これまでそのページに要素を差し込んだり、
React の内部を通してその部品を動かしたりしていたプラグインのための
継ぎ目です。

```ts
APPEARANCE_AREAS = { extra: 'appearance.extra' } as const

ctx.register({
  area: APPEARANCE_AREAS.extra,
  id: 'session-colour-rules',          // unique within your plugin
  render: () => <MyAppearanceCard />   // any React tree; SDK hooks allowed
})
```

*調停:* 登録はすべて、登録簿の順に、それぞれ自分のエラー境界の中でマウントされます。例外を
投げたコントリビューションは、その `id` を示すインラインのエラーカード（Retry 付き）に畳まれ、
ページのほかの部分（とほかのプラグインのカード）は描画を続けます。この差し込み口がマウントされる
のは Appearance の最上位のページだけで、ディープリンクの下位ページ
（`settings/appearance/<section>`）には出ません。また「先勝ち」は無いので、ここでプラグイン同士が
互いを消すことはできません。

*後片付け:* 登録はプラグインを読み込む側が持っています。プラグインを無効にしたり読み込み直したり
すると破棄され、次の描画でカードが消えます。アプリ側には何も残らないので、`ctx.onDispose` で
片付けるものはありません。

色を選ぶには、アプリ自身の色見本の格子を使ってください。`ColorSwatches`（すでに SDK から
公開されています）は、エージェントのレールやプロジェクトのダイアログが描くものとまったく同じものを、
自分の `onChange` 付きで描画します。`PROFILE_SWATCHES` を渡し、セッションの色には
`host.sessions.setColor(id, color)` と組み合わせてください。

この差し込み口を作るきっかけになったプラグインの移行:

* **better-session-appearance** — Appearance のサブメニューの `{ onChange, swatches }` を拾う
  fiber の走査と、アプリのドロップダウンへの `clearBtn.after(...)` /
  `host.appendChild(panel)` による差し込みを、1 つの
  `ctx.register({ area: APPEARANCE_AREAS.extra, id: 'rules', render })` に置き換えます。その
  カードが `<ColorSwatches swatches={PROFILE_SWATCHES} value onChange />` と、太字・記号・自動規則の
  操作を描画します。`data-better-session-appearance` の属性の書き込みと、ドロップダウンの
  `max-height` の上書きはやめます。
* **hermes-appearance-hub** — 紙の質感・フォント・導入の文言の操作を、Settings に手を伸ばす
  ステータスバーのメニューではなく、`APPEARANCE_AREAS.extra` のカードとしてマウントします。設定の
  *値*は、これまでどおり `host.settings`（許可された一覧のキー）と `THEMES_AREA` を通します。

### プラグインの設定ページ（Settings → Plugins） {#plugin-settings-pages}

**Settings → Plugins** は、プラグインの設定をまとめて置く唯一の場所です。並び方は WoW の AddOns の
オプション画面に似ていて、設定を持つプラグインはそれぞれ Settings の縦の一覧に自分の項目を持ち、
項目を選ぶとそのプラグインのサブページが開きます。設定のために専用のダイアログやペイン、サイドバーの行を
作らないでください。代わりにページを登録します。

```javascript
ctx.registerSettingsPage?.({
  id: 'settings',            // unique within your plugin
  title: 'Weather',          // rail label + breadcrumb
  icon: 'cloud',             // codicon name; a plug when omitted
  order: 0,                  // ascending; ties sort by title
  render: () => jsx(General, {}),        // the entry's landing page
  children: [                // optional sub-pages, listed in this order
    { id: 'units', title: 'Units', render: () => jsx(Units, {}) },
    { id: 'alerts', title: 'Alerts', render: () => jsx(Alerts, {}) }
  ]
})
```

- ページはプラグインが存在するあいだ残ります。ほかのすべての `ctx` の登録と同じく、無効化や読み込み解除で
  取り除かれ、戻り値の後始末関数を呼べばそれより前に取り除けます。
- ページは設定用の部品（`ToggleRow`、`ListRow`、`SegmentedControl`、`Select*`）で組み立て、値は
  `ctx.storage` に保存してください。そうすればコアの Settings と同じ見た目になります。各ページは
  それぞれ専用のエラー境界の中で描画されます。
- `registerSettingsPage` は新しい関数です。`?.` を付けておけば、古いホストでもプラグインは読み込まれます。
  古いホストでは、`ctx.register({ area: SETTINGS_PLUGINS_AREA, id, title,
  render, data: { icon, children } })` が同じことを省略せずに書いた形になります。
- ディープリンク: `host.navigate(pluginSettingsHref('<your-plugin-id>', 'units'))`
  （`/settings?tab=plugins&plugin=<id>&ppage=<sub-page>`）。サブページの id は自由に決められ、
  予約済みのものはありません。
- **エージェント側のプラグインには、ページが自動で付きます。** `plugin.yaml` の `config_schema` は
  Settings → Plugins の下のフォームとして表示され、Settings のスコープ切り替えが対象にしているエージェントに
  `plugins.manage settings` を通して保存されます（`/settings?tab=plugins&agent=<key>`）。
  Capabilities → Plugins でプラグインの行にある歯車は、Capabilities で選んでいるエージェントについて
  そのページを開きます。1 つのパッケージにまとめた場合（エージェント側と `desktop/plugin.js`）で、
  デスクトップ側もページを登録しているときは、スキーマのフォームはその項目の **Agent settings** サブページとして
  表示されるので、パッケージの項目は 1 つで済みます。

`src/plugins/hello-runtime/plugin.runtime.js` が、実行時プラグインの完全な例です。ページ 1 つと
サブページ 2 つを持ち、`ctx.storage` で値を保存しています。

### 外部の内容を埋め込む {#embedding-external-content}

外部のウェブの内容（読み物の表示、ダッシュボード、ドキュメント）には、SDK の
`<SandboxedFrame src title />` を使ってください。アプリの外部の内容向けの構えを持った、
サンドボックスの iframe を描画します。生成元は不透明で、既定で `allow-scripts`、`no-referrer`、
遅延読み込みです。素の Electron の `<webview>` は決してマウントしないでください。アプリの
`persist:` のプレビュー用の区画に入り、アプリの cookie や保存領域を共有してしまいます。

```ts
interface SandboxedFrameProps {
  src: string      // absolute http(s): or data: URL; any other scheme renders nothing (console.warn)
  title: string    // required — an untitled frame is unlabelled in the a11y tree
  sandbox?: string // extra tokens; filtered through the allowlist below
  className?: string; style?: CSSProperties
  onLoad?, onError?: ReactEventHandler<HTMLIFrameElement>
  ref?: Ref<HTMLIFrameElement>
}
```

props は明示的な許可の一覧で、`ComponentProps<'iframe'>` ではありません。`allow`
（Permissions-Policy の委譲 — アプリが持つマイクやカメラの許可を第三者のサイトに渡してしまいます）、
`srcdoc`、`name`、`allowFullScreen`、`csp`、
`credentialless` をはじめ、iframe のほかの属性はどれも props ではなく、要素に展開されるものも
ないので、型を無理に変えても DOM には届きません。

*調停（禁止の一覧ではなく許可の一覧）:* 呼び出し側が足せるトークンは
`allow-scripts`、`allow-forms`、`allow-downloads`、`allow-pointer-lock`、
`allow-orientation-lock`、`allow-presentation` だけです。それ以外 —
`allow-same-origin`、`allow-top-navigation*`、`allow-popups*`、`allow-modals`、
`allow-storage-access-by-user-activation`、そしてこの部品が知らないトークン — は、渡しても
大文字小文字を問わず取り除かれます。空になった場合は既定の構え（`allow-scripts`）に戻ります。
`sandbox` の属性が**まったく無い**枠は、完全な権限を持ってしまうからです。`loading="lazy"` と
`referrerPolicy="no-referrer"` は props ではありません。不透明な生成元こそが
封じ込めです。外部の内容は、アプリにも、その保存領域にも、preload の橋渡しにも
手が届きません。

*Webapp（ブラウザーのタブ）:* ページの Content-Security-Policy は `data:` の文書にもかかってしまうため、
`data:text/html` の src には直接移動せず、ゲートウェイのゲスト用の外枠
（`/assets/webapp-guest.html`。独自のポリシーを持ち、生成元は同じく不透明で、サンドボックスのトークンも同じです）を
通して描画します。スクリプトはネイティブの Desktop と同じように動きます。ゲストが `parent` に送ったメッセージは
`event.source === ref.current.contentWindow` の状態で届き、そのウィンドウに送ったメッセージは
ゲストに届きます。`onLoad` はゲストの文書が読み込まれたときに発火します（外枠が同じウィンドウから
`{type: 'hermes-guest-loaded'}` のメッセージを 1 つ送ってそれを知らせるので、ゲストからのメッセージは
種類で絞り込んでください）。送り先は `top` ではなく
`parent` にしてください。外枠がその間に挟まっているからです。マウントのあとで `sandbox` を変えると、
Webapp では枠が新しく作り直されます（`ref.current` が新しくなり、ゲストは新しいトークンで起動し直し、
`onLoad` がもう一度発火します）。そのため、最初の枠を持ち続けるのではなく、枠が必要になったときに
`ref.current` を読んでください。ネイティブの Desktop で直接置いた枠は、要素とその時点の文書を保ったままで、
新しいトークンは次の移動から効きます。

*後片付け:* ただの React の要素です。ペインやページをアンマウントすれば、枠とその実行環境が
消えます。アプリ側にはこのために何も登録されません（Webapp はゲスト用の外枠を 1 つの共有のリスナーで
振り分けていて、そのリスナーは枠を弱い参照でしか持ちません）。

*自分の生成元が必要な Web アプリ: `siteOrigin`。* ホストされた Web アプリの中には（エディターや
ホワイトボードなど）、起動時に自分の `localStorage`/IndexedDB を読み、生成元を持たない環境では
クラッシュするものがあります。`<SandboxedFrame src="https://app.example.com" siteOrigin />`
と書くと、**アプリとは別の生成元にある `https:` のページ**が、自分の生成元を保てます。
フレームのトークンに `allow-same-origin` が加わるためです。この組み合わせが抜け道になるのは、
フレームが親と同じ生成元のときだけです。別の生成元のサイトは、これまでどおりアプリのものに一切
手が届きません（通常の、生成元の異なる iframe と同じ分離です）。ポップアップ、最上位のページ移動、
モーダルも閉じたままです。サイトには専用の Cookie と保存領域が与えられ、ブラウザがアプリの下に
区切って管理します。`siteOrigin` は、`data:`、`http:`、アプリ自身の生成元にある `src` では
無視されます。確認は `src` に対して行います。サイトが後からフレームをアプリの生成元へ移動させた場合、
そのページの読み込み時に空白にされますが、それまでの間にページ上のスクリプトが動く可能性があります。
そのため `siteOrigin` は、自分のプラグインと同じくらい信頼できるサイトにだけ指定してください。古いホストは
この prop を無視します。これが無いと動かない埋め込みでは、
`typeof sdk.frameSandboxFor === 'function'` を確認してください。

**rss-reader** (#115972) の移行: 仮置きの `/preview` → 501 →
`host.openWorkspace('rss-browser')` → 空の `RssBrowserFrame` → `ctx.os.openExternal`
という連鎖を、作業領域のページの中の `<SandboxedFrame src={article.url} title={article.title} />` に
置き換えます。残っている `.rss-browser-frame-host webview` の CSS は消してください。

### 会話の中の指示子 — モデルが呼び出すインラインのコンポーネント {#transcript-directives--inline-components-the-model-addresses}

`TRANSCRIPT_DIRECTIVE_AREA` は、会話そのものをコントリビューションの領域にします。名前を付けた
指示子を登録すると、エージェントが `::name{key="value"}` という形の段落を出すことで、アシスタントの
メッセージの中に自作のコンポーネントを表示できます。

```javascript
import { TRANSCRIPT_DIRECTIVE_AREA } from '@hermes/plugin-sdk'

ctx.register({
  id: 'task-card',
  area: TRANSCRIPT_DIRECTIVE_AREA,
  data: {
    name: 'task', // the model writes ::task{id="BB-12"}
    render: ({ attrs, sessionId, streaming }) => jsx(TaskCard, { taskId: attrs.id, sessionId, streaming })
  }
})
```

`render` には `{ attrs, source, streaming, sessionId }` が渡されます。`sessionId` は、
そのカードを表示している会話の記録がどのチャットのものかを示します（保存済みの ID、なければ実行時の ID。
そのチャットにまだセッションがないあいだは `null`）。これを `host.composer` の操作に渡すと、
隣に開いた別のチャットが入力欄を握っていても、カードの操作は**その**チャットに届きます。

```javascript
function TaskCard({ taskId, sessionId }) {
  const next = () => {
    // Older hosts don't pass sessionId (undefined): fall back to the active
    // composer, which is what `null` addresses.
    const sent = host.composer.submit(sessionId ?? null, `Continue task ${taskId}`)
    if (!sent) host.notify({ kind: 'warning', message: 'Open that chat to continue' })
  }
  return jsx('button', { onClick: next, children: 'Next' })
}
```

宛先付きの操作は、失敗したら何もしない側に倒れます。カードのチャットに見えている入力欄がなければ、
`submit` は `false` を返し、ほかの場所には何も送られません。

この面を安全に保つために、ホストが守らせている決まりがあります。

- 指示子は**段落まるごと**でなければなりません。文の途中の `::name` はただの文章のままなので、
  プラグインのコンポーネントが本文を乗っ取ることはありません。
- 属性は**信用できないモデルの出力**です（`key="value"` の組で、文字列だけ）。
  自分のフィールドは自分で検証し、おかしな値のときは推測せずに何も描かないでください。
- 誰も**引き受けていない**指示子（その名前のプラグインが登録されていない場合）は、これまでどおり
  ただの段落として表示されます。プラグインが無効でも何も壊れません。
- 描画はコントリビューションのエラー境界に包まれています。例外が出てもインラインのエラー表示に
  なるだけで、メッセージが死ぬことはありません。
- 名前がぶつかった場合は先に登録したほうが勝ちます。攻めた名前には自分のスラッグで名前空間を
  付けてください（`board` ではなく `myplugin-board`）。

中核部分は参考例として `::preview` を同梱しています。`::preview{file="…"}` は、作業領域の HTML
ファイルを**メッセージの中でそのまま**表示します。中身は、生成元を持たないサンドボックスの
`srcdoc` の iframe です（スクリプトは動き、部品は完全に操作できますが、アプリやその保存領域、
橋渡しの仕組みには手が届きません）。枠はメッセージの列いっぱいに最大 960px まで広がり、
ウィンドウの大きさが変わるとそれに合わせて追従します。高さは中身に合わせて随時変わります。また、テーマの前置きが、アプリで解決済みの
色の値（`--foreground`、`--muted-foreground`、
`--accent`、`--border`、`--card`）、アプリのフォント、透明な背景を文書に渡します。そのため部品の
ような HTML は最初から馴染んで見え、丸ごとのページは自分のデザインを保ちます。HTML 以外の対象と、
セッションの作業ディレクトリの外にあるファイルでは、従来のプレビューのカードに戻ります。このカードは、
ユーザーがクリックしたときにだけファイルを開きます。自作の指示子はスキルの中で
エージェントに教えてください（それが出し方を覚える経路です）。

中核部分は `::setting{key="display.show_reasoning"}` も同梱しています。`config.yaml` のキー 1 つに
対応する Settings の行を、返答の中でそのまま操作できる形で表示するものです。指示子が運ぶのはキーだけです。
表示名、説明、操作部品、現在の値はアプリが用意し、そのチャットを持つマシンとプロファイルから読み取ります。
利用者がクリックするまで、何も変わりません。操作部品になるのは、日常的なスイッチ、数値、アプリが同梱する
決まった一覧からの選択だけです。承認、セキュリティ、資格情報、URL、パス、実行されるもの全般、文字を入力する欄、
そしてプロバイダー、エンジン、モデル、音声は、どれも Settings の該当ページへのリンクとして表示されます。
Settings に無いキーはただの文字として、管理者が固定したキーはロックされた状態で表示されます。
プラグインが `MessageTextContent` で描く文章はどのチャットにも属さないので、そこでは行がリンクになります。
リンクにしたくないときは、その文章を書いたエージェントを `owner={{ connectionId, profile }}` で
渡してください。

プレビューした部品は**返事もできます**。枠の中で
`window.hermes.send('get-price eth')` を呼ぶ（あるいは宣言的に
`<button data-hermes-send="get-price eth">` と書く。スクリプトは要りません）と、そのプロンプトが
利用者のターンとして画面の外でエージェントへ渡ります。会話に吹き出しは増えず、部品が更新される
ことが目に見える返事になります。それでもターンは本物です。エージェントを起こし、入力欄の
割り込みや順番待ちの決まりに従い、（`hidden` の型で）保存されるので、再開時もセッションの DB にも
記録がすべて残ります。プロンプトは前後が削られ、500 文字（`window.hermes.maxLength`）までに切られ、
1 つの枠につき毎秒 1 回に絞られます。黙って切り詰めたり捨てたりすることはありません。
`send()` は Promise を返し、プロンプトが会話の入力欄に届くと `{ ok: true }` で、届かなければ
`{ ok: false, error }` で解決します。`error` は `too_long`（`maxLength` 付き）、`throttled`（`retryAfterMs` 付き）、`invalid`、
`no_user_activity`、`undelivered`（受け取る入力欄が画面上になかった）のいずれかです。部品を「保存済み」と表示する前に、
この結果を確かめてください。プロンプトが受け付けられるのは、アプリを使っている人がクリックするかキーを押してから
数秒以内だけで、それ以外のときは `no_user_activity` で解決します。送信は、クリックそのものの
ハンドラーの中で行ってください。読み込み時、タイマー、スクリプトによるクリックから送ったプロンプトは、
その人がたまたま直前にアプリを操作していた場合を除いて拒否されます。

### ツールのメディアの描き手 — 自分のツールが作ったファイルを描く {#tool-media-renderers}

まとめたパッケージ（エージェントのツールとデスクトップ側の半分）は、**自分のツール**が作ったメディアを
Desktop がどう見せるかを決められます。アシスタントの返答が `MEDIA:` の行でファイルを届けると、
Desktop は会話の記録をさかのぼり、そのパスを最初に結果に書いたツール呼び出しを探します。そのツールを持つプラグインが
ツール名に対して描き手を登録していれば、組み込みのプレーヤーの代わりにあなたのコンポーネントが表示されます。

```javascript
import * as sdk from '@hermes/plugin-sdk'
import { useEffect, useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

export default {
  id: 'sound-fx', // the desktop half of the `sound-fx` package
  register(ctx) {
    // Older Desktops don't export the area: keep your old path there.
    if (typeof sdk.TOOL_MEDIA_RENDERER_AREA !== 'string') return

    ctx.register({
      id: 'sound-card',
      area: sdk.TOOL_MEDIA_RENDERER_AREA,
      data: {
        tools: ['sound_fx_generate'], // a tool this package's plugin.yaml registers
        render: props => jsx(SoundCard, props)
      }
    })
  }
}

function SoundCard({ file, args, result, sessionId, fallback }) {
  const [src, setSrc] = useState(null)
  useEffect(() => {
    let live = true
    file.resolveUrl().then(url => live && setSrc(url), () => live && setSrc(''))
    return () => { live = false }
  }, [file])

  if (file.kind !== 'audio' || src === '') return fallback // the built-in player
  return jsxs('figure', {
    children: [
      jsx('figcaption', { children: args.prompt ?? file.name }),
      src && jsx('audio', { controls: true, src })
    ]
  })
}
```

`render` に渡されるもの:

| Prop | 中身 |
|------|------------|
| `file` | `{ path, name, kind, mime, resolveUrl(), showInFolder }`。`path` は、`MEDIA:` の行に書かれたとおりの、**バックエンド側の**マシン上のパスです。自分で開かないでください。`resolveUrl()` は、ローカルでもリモートでも、このウィンドウが読み込める URL を返します。音声と動画には範囲指定で流す経路、それ以外には data URL（ホストのファイル読み込みの上限あり）で、会話を持つバックエンドから読みます。大きなファイル（3D モデルなど）は、自前の `plugin_api.py` の経路を `ctx.rest` と `path` で呼ぶほうが向いています。`showInFolder` は、エクスプローラーか Finder でそのファイルの場所を開きます。ファイルがこのコンピューターに無いとき（Webapp では常に）は `null` になるので、値があるときだけボタンを描いてください。 |
| `toolName`、`toolCallId` | ファイルを作った呼び出し。 |
| `args`、`result` | その呼び出しの引数と結果（結果はツールが返したまま。オブジェクトか文字列）。開き直したチャットでは履歴から組み立て直すので、欄は用心して読んでください。`args` に表示用のキー（`context` やラベル）が入ることがあり、`result` は実行時には JSON の文字列だったものが、解析済みで届くことがあります。 |
| `sessionId` | そのファイルを表示している会話のチャット（指示子の `sessionId` と同じ意味）、または `null`。 |
| `fallback` | このファイル向けの組み込みのプレーヤー。自分で描かないものには、これ（または `null`）を返します。 |

ホストが保証すること:

- **持ち主の判定は出どころで決まり、ファイルの種類では決まりません。** 名乗りが認められるのは、
  自分のパッケージのコードが登録したツールだけです。同じパッケージの `plugin.yaml` のプラグインが [`@plugin.tool`](/hermes/docs/developer-guide/plugins/sdk/plugin/#plugin-tool)（または旧来の `ctx.register_tool`）で登録した
  ネイティブのツールか、持ち運べるパッケージが宣言した MCP サーバーのツールです（末尾の `*` は前方一致、例:
  `mcp__meshy__*`）。バックエンドはパッケージごとに正確なツール名を知らせる
  （`plugins.manage list` → `tools`。チャット自身のバックエンドとエージェントから）ので、
  コアのツール（`text_to_speech`）やほかのプラグインのツールへの名乗り、エージェント側の半分がない
  単独のデスクトップのプラグインからの名乗りは、コンソールに警告を出して断られます。
- **それ以外はすべて組み込みのプレーヤーのままです。** コアの音声の返答、ほかのツールのファイル、
  利用者のアップロード、どのツールも作っていないパスがそうです。パス全体を結果に書いた最初の成功した
  呼び出しが作り手なので、あとの `ls`、読み込み、ファイルを入力に取るプラグインのツールは数に入らず、
  ファイルをその場で書き換えても別のツールの持ち物にはなりません。利用者が先に書いたパス（アップロードや、
  プロンプトに打った出力先のパス）には作り手がいません。失敗した呼び出し（実行時の失敗、または
  `error` / `success: false` を含む保存済みの結果）は何も作りません。
- **失敗しても安全側に倒れます。** 例外を投げたり `null` を返したりする描き手、無効にされたプラグイン、
  持ち主を知らせられない古いバックエンド、エージェント側の半分が読み込まれていないツールは、どれも
  組み込みのプレーヤーに戻ります。まだつながっていない MCP サーバーは何も持っていません。名乗られたツールに
  持ち主がいないあいだ、Desktop は間隔を広げながら上限付きで持ち主を読み直し、`reload.mcp` のあとや
  プラグインの一覧が変わったときにも読み直すので、サーバーが立ち上がればカードが現れます。
- **デスクトップ側の半分をパッケージと組み合わせるのは、このアプリだけです。**
  `.hermes-package.json` の目印はインストーラーと整合の処理が書き込みます。デスクトップ専用のリポジトリに
  同梱されたものは、インストールのときに捨てられます。
- **ほかの画面は変わりません。** ツールは今までどおり素の `MEDIA:` の行を出し、
  CLI、TUI、メッセージングのプラットフォームは、これまでどおりファイルを届けます。

この領域ができる前は、独自のカードを出すには、プラグインがモデルに自前の `::directive` を
書かせる必要がありました。そのためにはスキルの指示が要り、Desktop 以外の利用者には生の指示子の行が
残っていました。描き手を使えば、ツールはどの画面でも通じる普通の `MEDIA:` のタグを返し、
Desktop だけがそれを格上げします。

### マウントに紐づく装飾（`Contribute`） {#mount-scoped-chrome-contribute}

`ctx.register` は**恒久的な**コントリビューション向けです。すでに画面にあるコンポーネントと
生死をともにすべき装飾なら（ページ専用の見出しの操作は、そのページが外れれば消えるべきです）、
代わりにその中で `<Contribute>` を描画してください。

```javascript
import { Contribute, WORKSPACE_PAGE_HEADER_AREA } from '@hermes/plugin-sdk'

jsx(Contribute, {
  area: WORKSPACE_PAGE_HEADER_AREA,
  id: 'my-page:switcher', // namespace with your slug
  children: jsx(MySwitcher, {})
})
```

マウントで登録され、アンマウントで自動的に破棄されます。

ページの見出しの操作部品には、代わりに `WorkspacePageHeaderControl` を使ってください。ページがどこに
描画されるかで置き場所を選びます。作業領域のペインでは `WORKSPACE_PAGE_HEADER_AREA` に登録し、
それ以外の場所（分割ルートのタイル）では子要素をその場に描画します。その場に表示するときに
操作部品を置きたい位置に書いてください。

```javascript
import { WorkspacePageHeaderControl } from '@hermes/plugin-sdk'

jsx(WorkspacePageHeaderControl, {
  id: 'my-page:switcher', // namespace with your slug
  children: jsx(MySwitcher, {})
})
```

`WorkspacePageHeaderControl` はこのリリースで加わったものです。古いデスクトップのビルドはこれを
エクスポートしておらず、SDK にないエクスポートを名前付きで import すると、プラグインのモジュールが
読み込めなくなります。古いビルドでも動かす必要があるプラグインは、名前空間 import（`import * as sdk from '@hermes/plugin-sdk'` のあと
`sdk.WorkspacePageHeaderControl ?? …`）で機能の有無を確かめるか、上の素の `Contribute` の形を使い続けてください。

### サイドバーのナビの表示と並び順（`SIDEBAR_NAV_PREFS_AREA`） {#sidebar-nav-visibility-and-order-sidebar_nav_prefs_area}

プラグインがサイドバーの上部のナビの行を隠したり並べ替えたりするときは、設定を書き込むのでは
なく、**好みをコントリビューションとして出します**。中核は描画のときにすべての `sidebarNav.prefs`
のコントリビューションをまとめ、その結果を、本来表示する行に当てはめます。既定の一覧そのものは
変わりません。

```ts
import { SIDEBAR_NAV_PREFS_AREA, type SidebarNavPrefsContribution } from '@hermes/plugin-sdk'

// Payload (`data`) of a sidebarNav.prefs contribution
interface SidebarNavPrefsContribution {
  hide?: string[]   // rows to drop
  order?: string[]  // rows to place first, in this order
}

ctx.register({
  id: 'prefs',
  area: SIDEBAR_NAV_PREFS_AREA,
  data: { hide: ['cron'], order: ['capabilities', 'new-session'] } satisfies SidebarNavPrefsContribution
})
```

ナビの id は、それぞれの行自身の id です。中核の行は `new-session`、`capabilities`、
`messaging`、`artifacts`、`cron` です（`SidebarNavId` の型。`artifacts` と
`cron` は Advanced モードでだけ表示されます）。プラグインが足した行の id は、その
**登録した** `SIDEBAR_NAV_AREA` の id で、`ctx.register` が
`${pluginId}:${id}` の名前空間を付けます。`kanban` というプラグインが `{ id: 'kanban-nav', area:
SIDEBAR_NAV_AREA }` を登録したなら、その行は `hide`/`order` の中で `'kanban:kanban-nav'` と
呼びます。

**調停。** 隠される行は、すべてのコントリビューションの `hide` の**和集合**です（ほかの
プラグインが隠した行をあるプラグインが表示し直すことはできず、隠すほうが並び順より優先されます）。
ただし `capabilities` は例外です。Plugins のタブがあるこの行は、利用者がプラグイン自身の
無効化スイッチにたどり着く経路なので、動かすことはできても隠すことはできません。コントリビューションは
登録簿の領域の順 — **`order` の小さい順、次に登録順** — に当てはめられ、最初のものの `order` が
勝ちます。あとのコントリビューションは、まだ置かれていない id だけを置き、どの order にも名前の
無い行は、名前のある行のあとに既定の相対的な順で並びます。知らない id は何もしません。

**後片付け。** コントリビューションは登録簿の中にあるので、プラグインを無効にしたり読み込み直したり
すると破棄され、行はすぐに戻ります。消すものはありません。これが `host.sidebar.hide()` という
動詞になっていない理由です。`host` は 1 つしかないので書き込みの主を特定できず、保存された好みは
プラグインより長生きしてしまい、2 つのプラグインが互いの並び順を上書きし合うことになります。

**利用者の選択を保存する**のは、プラグインが自分の `ctx.storage` で行う仕事です。`register` で
保存した好みを読んでコントリビューションとして出し、編集のたびに、保存し、破棄し、出し直します
（同じ `id` で登録し直すと置き換わります）。

```ts
// sidebar-manager: replaces `[data-sbm-off] { display:none }` + re-parenting <li>s
let dispose = () => {}
const apply = (prefs: SidebarNavPrefsContribution) => {
  dispose()
  dispose = ctx.register({ id: 'prefs', area: SIDEBAR_NAV_PREFS_AREA, data: prefs })
}
apply(ctx.storage.get('navPrefs', {}))
// in the editor's onChange:
ctx.storage.set('navPrefs', next); apply(next)
```

セッションの区画（Pinned、Recents、Cron jobs）は対象外で、ナビの行だけに効きます。

**新デザインでは**、同じ好みが同じ id のまま全体のレールに当てはまります。`capabilities`、
`artifacts`（Library）、`cron`（Routines）が、プラグインのページと並ぶ、動かせる中核の行き先です。
Chats と Agents は常にレールの先頭にあり、Settings は末尾のままです。これらはクラシックではナビの行の
外にあるものの、新デザインでの置き場所なので、好みで動かしたり隠したりすることはありません。`new-session` と
`messaging` は新デザインではレールのボタンがなく、知らない id と同じく何もしません。

## ホストの API {#host-api}

`host` にあるものは、プラグインのどこからでも使えます。状態の atom は読み取り専用です。
処理の中では `.get()` で読み、コンポーネントでは `useValue(atom)` で購読してください。

```ts
host.state.activeSessionId  // ReadableAtom<string | null>
host.state.awaitingResponse // ReadableAtom<boolean>  true until the first assistant payload
host.state.busy             // ReadableAtom<boolean>  focused chat is working after a send
host.state.busyBySession    // ReadableAtom<Record<string, boolean>>  runtime id → mid-turn
host.state.focusedSessionId // ReadableAtom<string | null>  (runtime id of the FOCUSED session — tile-aware; prefer for session.* RPC)
host.state.focusedSessionProfile // ReadableAtom<string>  (owner profile of the focused chat — same value as `profile`)
host.state.focusedSessionOwner // ReadableAtom<{ connectionId, profile } | null>  (machine and agent of the focused chat)
host.state.focusedStoredSessionId // ReadableAtom<string | null>  (durable id — navigation / session-list matching)
host.state.focusedUsage     // ReadableAtom<UsageStats | null>  (live streamed usage of the focused session, no RPC needed)
host.state.cwd              // ReadableAtom<string>
host.state.gateway          // ReadableAtom<string>  socket state ('idle' | 'connecting' | 'open' | …)
host.state.model            // ReadableAtom<string>
host.state.profile          // ReadableAtom<string>  the agent the plugin is used for (see below)
host.state.gatewayProfile   // ReadableAtom<string>  the agent the window's gateway socket is homed on
host.state.viewport         // ReadableAtom<{ width, height, narrow }>
```

`profile` は、プラグインが今どのエージェントのために使われているかを示します。フォーカス中のチャットの
持ち主か、下書きのエージェントで、どちらも無ければウィンドウ自体のエージェントです。フォーカスに合わせて
随時変わり、`ctx.rest` / `ctx.socket` は常に同じエージェントのバックエンドへ向かいます。マシンは
`focusedSessionOwner?.connectionId` で、無ければ `connectionId` です。`ctx.rest` から取得してキャッシュする
ものには、必ずこの両方（エージェントとマシン）をキーに含めてください。`focusedSessionOwner` は、チャットのマシンを
1 つに特定できないときは null になります。複数のマシンやエージェントがそのチャットの持ち主として名乗り出ている場合は、
`profile` も `ctx.rest` もウィンドウ自体のエージェントを指します。一覧が更新されたり、前面のチャットが圧縮されたり
しても、値は変わりません。`profile` はソケットの
所属先ではありません。1 つのバックエンドがすべてのエージェントを受け持つので、別のエージェントのチャットを
開いても、ソケットは元の場所のままです。処理をソケット単位で区切るプラグインは、`connectionId` と
`gateway` に加えて `gatewayProfile` を読みます。プラグインのデスクトップ側はアプリ単位のものなので、
どのエージェントが画面に出ていても、アプリが動かすのは 1 つだけです。エージェントに別のバージョンが
入っている場合は、Plugins ページにその旨が表示され、
「Use vX in the app」を選べます。

`viewport.narrow` は、どちらのシェルでも、サイドバーが横に固定される境目の 640px 未満で true になります。新デザインは
1024px 未満で自前のサイドバーとページのパネルをシートに変えますが、それはシェルの枠の話で、この取り決めとは
別です。そのため、`narrow` に合わせてレイアウトを変えるプラグインには、どちらのシェルの中で動いても
同じ境目が見えます。

`gatewayActivationEpoch` は SDK の名前付きエクスポートです: `import { gatewayActivationEpoch } from '@hermes/plugin-sdk'`。
これは正規の有効化カウンターを読みます。このカウンターは、有効な経路が選ばれるたびに変わり、
同じエージェントで接続元が入れ替わった場合も変わります。非同期の処理の前に、経路と一緒に `const epoch = gatewayActivationEpoch()`
を控えておき、状態を変えたり UI に反映したりする前に、控えた経路と
`gatewayActivationEpoch() === epoch` の両方を確かめてください。この読み取り専用のカウンターは、認証情報でも、権限の付与でも、ゲートウェイやセッションの永続的な識別子でもありません。

`host.state.gateway` は WebSocket の接続のことで、チャットのターンが動いているかどうかでは
ありません。ソケットが `open` のままターンの途中ということもありますし、同時に別のセッションが
待機中ということもあります。入力欄やプラグインの操作を無効にするときは、**今見ているセッションの**
ターンの進行中（`host.state.busyBySession[sessionId]`、またはそのセッションの `view.$busy`）を
見てください。`gateway` を使ってはいけませんし、プロセス全体の進行中フラグも使ってはいけません。

```ts
host.notify({ kind, message, title?, detail?, action?, durationMs? })  // toast; returns id. An error or warning without a
                                          // button closes after a while and is kept in Notifications; durationMs: 0 keeps it up
host.notifyError(error, fallbackMessage)                   // toast an error
ctx.os.notify({ title, body?, tag?, silent?, icon?, activate?, onActivate?, actions? })
                                           // native OS notification (attributed to your plugin)
ctx.os.openExternal(url)                   // OS default handler (browser, mail, spotify:) → Promise<boolean>
ctx.os.revealPath(path)                    // reveal in Finder / Explorer → Promise<boolean>
ctx.os.writeClipboard(text)                // system clipboard → Promise<boolean>
ctx.files.requestFolder()                  // the app's folder picker → { ok, folder: { id, name, path } | null }
ctx.files.readText(folder, 'notes/a.md')   // folder = 'data' or a granted folder's id; path is relative
ctx.pet.say(text, { id?, tone?, ttlMs? })   // line in the core pet's speech bubble → disposer
ctx.pet.clear(id?)                         // drop one line (or all of yours)
ctx.pet.visible                            // ReadableAtom<boolean> — is a pet on screen?
ctx.runAction('view.showBrowser')          // run a built-in app action → { ok: true } | { ok: false, reason, error }
ctx.listActions()                          // [{ id, label, category }] — the ids runAction accepts
host.navigate('/route')                    // hash-route navigation
host.openSession(id, { profile?, intent? }) // open a stored session core-style;
                                           //   profile: soft-swap to that profile's backend first
                                           //   intent: 'in-place' (default) | 'stack' | 'tab' | 'window'
host.newChat(profile?)                     // fresh chat draft, optionally in another profile
host.openWorkspace(id, { render, title?, minWidth?, onClose?, approvalScope?, conversation? })
                                           // dock a plugin-rendered tab into the MAIN
                                           //   workspace zone and reveal it; returns a disposer.
                                           //   approvalScope: 'per-profile' (a room of several
                                           //   profiles) shows a per-profile approvals hint in
                                           //   the statusbar instead of the active profile's mode.
                                           //   conversation: true makes opening it take over as the
                                           //   conversation being worked in, as opening a chat does
host.setWorkspaceTitle(paneId, title)      // rename the open pane `plugin-workspace:<id>`: its tab
                                           //   takes the title where it is, nothing is fronted
host.publishWorkspaceAgent(paneId, { connectionId, profile })
                                           // the agent New chat starts while pane
                                           //   `plugin-workspace:<id>` is in front; returns the
                                           //   function that withdraws it. Publish only while the
                                           //   view is on screen (see host.paneVisibility)
host.paneNeedsUser(paneId)                 // a card in this pane now waits for the user: a page
                                           //   expanded over it gives the layout back
host.paneVisibility(paneId)                // ReadableAtom<boolean> — is a contributed pane
                                           //   actually on screen (its zone's active tab)?
host.onEvent(type, fn)                     // gateway event stream ('*' = all); returns disposer.
                                           //   Calls made during register() are retired with the
                                           //   plugin; elsewhere prefer ctx.onEvent (always tracked)
host.logs(...)                             // tail an app log file
host.status()                              // one-shot system status snapshot
host.restartGateway()                      // restart the backend gateway
host.profileRoutes()                       // [{ profile, targetProfile, connectionId, mode }]
host.requestProfile<T>(route, method, params?, timeoutMs?, { spawnPriority? })   // registry-routed RPC; no foreground swap
host.requestProfile<T>(profile, method, params?) // legacy v1/local overload
host.request<T>(method, params?)           // active-gateway JSON-RPC — the real power
host.sessions.pin(storedSessionId, pinned?, index?)  // pin/unpin (default pinned=true); index = slot in Pinned;
                                           //   same store the row's ⇧-click / drop writes
host.sessions.reorder(ids)                 // replace the manual Recents order (what a drag persists); [] resets
host.sessions.reorderPinned(ids)           // permute the Pinned section (the pinned drag path)
host.sessions.setColor(storedSessionId, color | null)  // per-session colour override; null clears
host.skills.list(profile?)                 // every skill for the scope (Capabilities endpoints)
host.skills.setEnabled(name, on, profile?)  // enable/disable a skill — the Capabilities toggle
host.toolsets.list(profile?)               // toolsets + enabled state
host.toolsets.setEnabled(name, on, profile?)// enable/disable a toolset
host.profiles.list(scope?: ProfileScope)   // the profile list the profile rail reads
host.setProfileBackend({ plugin, profile, purpose?, prepare? | url, token })  // run a profile's backend yourself → { applied }
host.clearProfileBackend({ plugin, profile, beforeApply? })  // give it back to this computer's backend → { applied }
host.profileBackendFeatures                // { prepare, purpose, beforeApply }: what this build supports
host.pluginDecisions                       // READ-ONLY atom: this window's plugin on/off decisions (frozen copies)
host.i18n.registerAppLocale(id, { endonym?, rtl?, translations? })  // add a whole UI language (language pack); returns disposer
host.i18n.languageOptions()                // [{ id, endonym, rtl, source }] — what the language switcher lists
```

`host.request` は、アプリ自身が使っているのと同じ JSON-RPC です（セッション、設定、スキル、
cron、かんばんなど）。`host.requestProfile` は `host.profileRoutes()` が返す記述子を受け取り、
今のチャットやマシンを変えずに、その記述子が指す登録元とエージェントへ RPC を流します。
名前だけを渡す形は、単一のローカル環境や従来の構成のために残してあるだけです。登録簿を
意識するプラグインは記述子を渡して、同じエージェント名を出す 2 つの登録元がぶつからないように
してください。

別のエージェントへの接続を開く必要がある呼び出しは、既定ではバックグラウンドの優先度でつなぎに行きます。
そのエージェントへの接続に一度失敗すると、再接続の待ち時間が続いている間、バックグラウンドの呼び出しは
定期処理のたびにつなぎ直すのではなく、すぐに失敗します（`Backend for "<profile>" is reconnecting; retry after it settles.`）。
呼び出しがユーザーの操作そのもの（保存、ボタンの押下、
ダイアログを開く）であるときは、
`host.requestProfile(route, method, params, undefined, { spawnPriority: 'foreground' })`
を渡して、すぐにつなぎに行くようにしてください。定期的な問い合わせや、一覧を温めておく処理には、既定のバックグラウンドを使ってください。

`host.openWorkspace(id, { render, title?, minWidth?, onClose? })` は、プラグインが描いた画面を
**作業領域の中心**（セッションのタイルやプレビューが使うのと同じ中央の場所）にタブとして
差し込み、前面に出します。同じ `id` でもう一度呼ぶと、二重に開かずに中身をその場で更新して
タブを前に戻します。タブを閉じると（タブの閉じるボタンか ⌘W）、登録が解かれて `onClose` が
呼ばれます。戻ってくる破棄用の関数を使えば、プログラムから閉じられます。古いデスクトップの
ビルドに備えて、この機能の有無を確かめ（`typeof host.openWorkspace ===
'function'`）、無ければ通常のペインに落としてください。Agents プラグインのグループチャットの部屋が
参考例です（使えるならメインウィンドウを占有し、そうでなければパネル内の表示にします）。

`host.setProfileBackend()` は、1 つのエージェントを、あなたのプラグインがこのコンピューターで
動かすバックエンド（多くはループバックのプロキシの奥にあるサンドボックス）へ振り向けます。
アプリはまず、ネイティブのダイアログで利用者に確認します。ダイアログには、あなたのプラグインと
エージェントの名前、チャットが「このコンピューター上で」動くことが示され、任意で渡す `purpose`
（1 行、最大 160 文字）がプラグイン自身の言葉として表示されます。受け付けるアドレスは
`http://127.0.0.1`、`localhost`、`[::1]` だけで、すでに遠隔のホストへつないでいるエージェントや、
別のプラグインを通して動いているエージェントは拒否します。利用者が断ると
`{ applied: false }` で解決します。

- すでに動いているバックエンドなら `url` と `token` を渡します。利用者が同意してから起動したい
  なら `prepare` を渡します。この場合アプリは確認を取り、`prepare()` が `{ url, token }` を
  返すのを待ってから、もう一度尋ねずに切り替えます。それまでエージェントはこのコンピューターの
  バックエンドのままです。キャンセルされたときに `prepare` が呼ばれることはありません。
  例外を投げた場合は何も変わらず、エラーがそのまま呼び出し元へ伝わります。
- フック（`prepare`、`beforeApply`）は最長 10 分まで動かせます。動いている間、入力欄とキューは
  メッセージを留めておきます。10 分たっても戻らないフックは留め置きを失い、メッセージはその時点で
  エージェントがまだつながっているバックエンドへ送られます。利用者の返答は 5 分間保たれます。
  フックがそれより遅れて戻ったときは、アプリは切り替える前にもう一度尋ねます。
- 切り替えでは、そのエージェントのチャットだけが、開いているすべてのウィンドウで、その場で
  つなぎ直します。各ウィンドウは表示しているエージェントのままです。別のマシンに
  つながっているウィンドウは、そこで表示しているエージェントが同じ名前であっても、そのままに
  されます。エージェントのレールはそのエージェントに Sandboxed の印を付け、アプリはこの
  エージェントについてはこのコンピューターのエージェントを一覧に出し、そのエージェントの
  ホームからデスクトップのプラグインを写し出すのをやめます。
- `host.clearProfileBackend()` は、同じような確認のあとでエージェントを元に戻します。
  `beforeApply` を渡すと、その間にバックエンドを止められます（中核の `profiles_run_elsewhere` の
  目印も消してください）。アプリは利用者に尋ね、`beforeApply()` を待ってから、もう一度尋ねずに
  元へ切り替えます。独自のローカルの項目（保存した SSH の設定）を持っていたエージェントには、
  それが戻ります。
- アプリがそのホームのデスクトップのプラグインを読み飛ばすのは、エージェントがあなたの
  バックエンドへ振り向けられているか、目印が付いている間だけです。元に戻したあとは、ホームは
  再びこのコンピューターのものになり、ほかのエージェントと同じように読まれます。中で見つかった
  デスクトップのプラグインは写し出されて読み込まれ、Hermes 自身のバックエンドはその
  `config.yaml`、フック、cron のジョブ、スキルを使います。サンドボックスがホームに書き込めるなら、
  その中では `plugins/` と `desktop-plugins/` を読み取り専用にし、それ以外にそこへ書けるものは
  すべて、利用者自身のバックエンドが信頼してしまう入力として扱ってください。
- 中核の `profiles_run_elsewhere/<profile>.json` の目印がエージェントを名指ししている間は、
  アプリはそのエージェントをこのコンピューターで起動しません。そのため経路を見失っても、
  安全側に閉じます。
- エージェントの接続が切れている間、アプリはエージェントの経路で
  `GET /api/plugins/<plugin>/status` を問い合わせます。予定された移行の途中なら
  `{ "state": "starting" | "restarting" | "stopping" }` を、バックエンドが戻ったら `"running"` を
  返してください。するとステータスバーと入力欄は、オフラインではなく「Restarting sandbox…」と
  表示します。再起動や切り替えで途切れた要求はバックエンドを待ち、2 回目に走らせても作業が
  繰り返されない場合にだけ送り直されます。つまり、ソケットにまだ書き込まれていなかった要求、
  アプリが繰り返す読み取り（`session.resume`、`session.history`）、`submission_id` か `input_id` を
  持つ要求です。それ以外の要求は、プラグインが無いときと同じく接続のエラーで失敗し、何も
  送り直しません。状態の問い合わせへの返答がこれ以外なら、失敗とみなされます。予定された移行が
  無いときは、接続が黙り込んだ（ハートビートのタイムアウト）要求は送り直されず、呼び出し元に
  エラーが返ります。
- 入力欄は、もうすぐ消えるバックエンドへメッセージを渡しません。切り替えの間（`"starting"`、
  `"stopping"`）は、エージェントが新しいバックエンドに移るまでメッセージは入力欄に残ります。
  切り替えの間は、入力欄は `host.composer.submit` やそれを通して送られるほかの要求も受け付けません。
  何も送られず、キューにも入りませんが、入力欄が見えている間は呼び出しは `true` を返します。
  `"restarting"` の間は、メッセージはチャットのキューで待ち、バックエンドが戻ったときに送られます。
  そのため `"restarting"` を返すのは、同じバックエンドが同じセッションを持って戻ってくるときだけに
  してください。

機能の有無は、`typeof host.setProfileBackend === 'function'` と
`host.profileBackendFeatures` で確かめてください。

`host.paneVisibility(paneId)` は、そのコントリビューションのペインが実際に画面に出ている間だけ
`true` になる、読み取り専用の反応する atom を返します。つまり、レイアウトの木構造にあり、
閉じられても隠されてもおらず、その区画が最小化されておらず、その区画の表に出ているタブを
占めている状態です（区画に 1 つしかないペインもこれに当たります）。id は
コントリビューションの範囲でのペインの id、つまり `<pluginId>:<paneId>` です。atom は id ごとに
記憶されるので、描画の中で呼んでも問題ありません。ペインが見えている間だけ関連する UI を登録する、
といった使い方ができます。クラシックのシェルでは、Agents プラグインの Cronjobs のペインが参考例で、Bots のペインがサイドバーの
タブを取っている間だけ登録し、利用者が Sessions に戻ると登録を解きます。古いデスクトップでは
機能の有無を確かめ（`typeof host.paneVisibility === 'function'`）、無ければ常に登録したままの
挙動に落としてください。

`host.profileRoutes()` は、今の接続の登録簿にあるすべての登録元を列挙します。必要になってから
つなぐ SSH の登録元は、トンネルを開かずに資格情報の要らない `default` の種となる経路を出すので、
プラグインが最初にそこへつなぐ側になれます。SSH の `remoteProfile` は、その経路のバックエンドの
`targetProfile` のままです。`connectionId` は登録簿での経路の識別子で、
キーや保存には `profile` と組み合わせて使ってください。エンドポイント、トークン、SSH のホストや鍵、
そのほかの生の接続情報が、プラグインの IPC の境界を越えることはありません。`profile` は
リクエストに使う、その登録元の中での経路です。`targetProfile` は、その経路が受け持つバックエンドの
Hermes のエージェントです。経路が別のバックエンドのエージェントに明示的に対応付けられている場合
（たとえば SSH の `remoteProfile` の上書きや、従来のエージェントごとの URL の別名）に、両者は
異なります。この区別によって、接続の秘密を出さずにバックエンドの素性を保てます。

エージェントを扱うプラグイン向けには、専用のメソッドもあります。
`profiles.list`（各エージェントと、その直近の会話を `last_session` として返します。
`include_sessions: false` を渡すとエージェントごとの DB の問い合わせを省けます。
`preferred_session_ids: { profileName: sessionId }` を渡すと、エージェントごとに固定した
1 つのセッションを、存在を確かめたうえで正確に引けます。名指しした行には
`preferred_session` の要約が付き、隠れた行や圧縮の系譜は今の先端まで解決されます。
その id が完全に無くなっている場合は `null` です。古いゲートウェイはこのパラメーターを
無視してこのフィールドを省きます）
と `profiles.create`（`name`、`description`、`clone_from`、
`clone_all`、`no_skills`、`soul`、任意の `model` と `provider` の固定）です。これらは
ダッシュボードの `/api/profiles` の REST の経路の、WebSocket 版の双子です。
`host.state.busy` は、今見ているチャットのターンが進行中か（考え中と出力中）を表します。
`host.state.awaitingResponse` は、送信からアシスタントの最初の応答が来るまで真のままです。
どちらも、利用者が実際に見ているチャットに追随します。焦点のあるセッションのタイルがあれば
それ、無ければ作業領域の主となるチャットです（ステータスバーの進行中の脈打つ表示が読むのと
同じ信号です）。コンポーネントの中ではこう購読します。

```javascript
const busy = useValue(host.state.busy)
```

トークン単位の細かい情報がほしいときは、`host.onEvent` で受け取ってください（`message.start`、
`message.delta`、`message.complete`）。

`host.onEvent` は、ゲートウェイのイベント（出力の差分、セッションの節目、ツールの動き）を
流し続けます。リスナーは切り離されているので、自分のリスナーで例外が出てもアプリの配信には
影響しません。`host` のどの窓口も非同期で安全です。内部の処理から同期的に投げられた例外
（素のブラウザーでデスクトップの橋渡しが無い場合など）は、`.catch()` で受け取れる拒否になり、
エラー境界での異常終了にはなりません。

#### ツール実行中の進み具合 — `tool.progress` {#tool-progress-event}

ツール呼び出しの実行中に、MCP サーバーが `notifications/progress`（MCP 仕様の進捗通知の経路です。
Hermes はすべての `tools/call` に `_meta.progressToken` を付けて受信を申し出ています）を送ると、
それが `tool.progress` イベントとしてレンダラーに届きます。標準のツール行では、タイマーの横に
`42% · <message>` の形で表示されます。プラグインは独自の表示を描くこともできます。

```javascript
ctx.onEvent('tool.progress', ({ session_id, payload }) => {
  // payload: { tool_id, name, progress, total, percent, message }
  if (payload.name.startsWith('mcp__meshy__')) showRefineProgress(payload.tool_id, payload.percent, payload.message)
})
ctx.onEvent('tool.complete', ({ payload }) => clearRefineProgress(payload.tool_id))
```

| フィールド | 型 | 意味 |
|---|---|---|
| `tool_id` | `string` | 呼び出しの ID。その呼び出しの `tool.start` / `tool.complete` と同じ `tool_id` です |
| `name` | `string` | 登録されたツール名（`mcp__<server>__<tool>`） |
| `progress` | `number` | サーバーが送ってきた進捗の生の値 |
| `total` | `number \| null` | サーバーが送ってきた全体量（送られた場合のみ） |
| `percent` | `number \| null` | `total` があるときは `0`–`100`（四捨五入し、範囲内に収めた値）、ないときは `null` |
| `message` | `string \| null` | サーバーが送ってきた進捗メッセージ |

イベントは、1 回の呼び出しにつき 500 ms に最大 1 回まで間引かれます。ただし最初の更新と、
`total` に達した更新は必ず届きます。会話の記録には保存されないので、セッションを開き直すと
完了した行だけが表示されます。

`ctx.os` は、選び抜かれた OS への窓口です。プラグインがアプリのウィンドウの外へ手を伸ばす
経路をすべて、そのプラグインに紐づけて 1 つの名前空間にまとめてあります。`ctx.os.notify` は
**OS のネイティブな通知**を出します。アプリ自身の承認やターンの知らせが使うのと同じ Electron の
経路です。これは利用者が Hermes から離れているとき（背面や、焦点が外れているとき）にだけ
出ます。利用者がアプリを見ているときのアプリ内のトーストには `host.notify` を使ってください。
利用者は端末ごとに、設定の Notifications にある「Plugin notifications」で止められますし、
同じプラグインからの繰り返しは絞られます。ログ代わりではなく、本当に知らせる価値のある
出来事の合図として使ってください。

見せ方と押したときの動き（もとの `ctx.os` の窓口を拡張したものです）。

```ts
ctx.os.notify({
  title: 'New match found',
  body: 'Someone matched your signal',
  icon: '/abs/path/to/icon.png', // Electron Notification icon
  // Body click → focus Hermes + navigate. Same vocabulary as OS deep links:
  activate: 'hermes://index-network/intent/1',
  // or: activate: '/index-network/intent/1'
  // or: activate: { path: '/index-network/intent/1' }
  onActivate: () => focusLocalState('1'), // optional renderer callback
  actions: [
    { id: 'open', label: 'Open', activate: 'hermes://index-network/intent/1' },
    { id: 'dismiss', label: 'Dismiss', onAction: () => dismiss('1') },
  ],
})
```

`activate` はディープリンクと同じ書き方です。`hermes://index-network/intent/1` と、ハッシュの
パス `/index-network/intent/1` は、アプリ内の同じルートに解決されます（同じ `hermes://…` の
URL は OS のディープリンクとしても働きます）。操作のボタンが出るのは署名済みの macOS の
ビルドだけですが、それ以外でも本文をクリックすれば反応します。画面移動が起きるのは利用者が
クリックしたときだけで、背景のイベントだけでは起きません。

ほかの窓口（`openExternal`、`revealPath`、`writeClipboard`）は、その機能が使えないとき
（古いデスクトップの外殻、素のブラウザー）に例外を投げるのではなく `false` を返します。橋渡しの
有無を探るのではなく、この戻り値で分岐してください。

### ファイル — `ctx.files` {#plugin-files}

`ctx.files` は、Desktop が動いているコンピューターのファイルにプラグインが触るための、唯一の
認められた方法です。プラグインが届くフォルダーは、ちょうど 2 種類です。

- **自分のデータのフォルダー**（ハンドルは `'data'`）。そのプラグイン専用で、いつでも使え、
  確認も出ません。`ctx.storage` には大きすぎるキャッシュ、索引、書き出しに使います。
- **利用者が許可したフォルダー**。`ctx.files.requestFolder()` はアプリ自身のフォルダー選択画面を開きます
  （題にはプラグインの名前が入り、文言は変えられません）。許可は再起動をまたいでプラグインごとに覚えられ、
  **Capabilities → Plugins → Folder access** のそのプラグインの下に並び、利用者はいつでもそこで
  取り消せます。プラグインをアンインストールすると、その許可も消えます。

どの呼び出しも、フォルダーのハンドルと、**そのフォルダーからの相対**パスを指定します。アプリの
メインプロセスが呼び出しを 1 つずつ確かめます。`..`、絶対パス、ドライブ文字、フォルダーの外を指す
シンボリックリンクは、正規化されずに断られます。Hermes 自身のデータ（`config.yaml`、`.env`、
認証情報、エージェントのある Hermes のホーム、全プラグインのデータと許可の記録があるアプリのデータのフォルダー）
には届きません。Hermes のデータを含むか、その中にあるフォルダー（書き方は問いません。バインドマウント、
macOS の firmlink、WSL の共有、`\\localhost\C$` の共有も数に入ります）、`~/.ssh` のような鍵のフォルダー、
`/proc` のようなカーネルのファイルシステム（どこにマウントされていても）は、そもそも許可できず、
アプリが利用者に理由を伝えます。読み書きするのは普通のファイルだけです。パイプ、デバイス、ハードリンクのファイルは
断られ、アプリの確認と開くあいだにリンクへ差し替えられたファイルは、たどらずに断られます。

```ts
// First run: ask once, remember the handle.
let vault = (await ctx.files.folders())[0]
if (!vault) {
  const picked = await ctx.files.requestFolder()
  if (!picked.ok || !picked.folder) return   // cancelled, refused, or an older app
  vault = picked.folder
}

const listing = await ctx.files.list(vault.id, 'notes')        // { ok, entries: [{ name, path, isDirectory }], truncated }
const note = await ctx.files.readText(vault.id, 'notes/a.md')  // { ok, text, size, mtimeMs }
await ctx.files.writeText(vault.id, 'notes/b.md', '# B\n', { exclusive: true }) // refuses to replace a file
await ctx.files.rename(vault.id, 'notes/b.md', 'c.md')         // same folder only
await ctx.files.trash(vault.id, 'notes/c.md')                  // OS trash, recoverable
await ctx.files.readDataUrl(vault.id, 'img/cover.png')         // { ok, url: 'data:image/png;base64,…' }
await ctx.files.stat(vault.id, 'notes/a.md')                   // { ok, exists, isDirectory?, size?, mtimeMs? }
await ctx.files.writeText('data', 'index.json', JSON.stringify(index))
await ctx.files.release(vault.id)                              // give the folder back
```

どのメンバーも例外を投げません。`dataFolder` は文字列 `'data'` です。`folders()` は
`{ id, name, path }` の配列で解決します（アプリに窓口がなければ空）。
`release(id)` はフォルダーを返せたら `true`、それ以外は `false` で解決します。
ほかのメンバーはすべて `{ ok: true, … }` か
`{ ok: false, error, message }` で解決し、`error` は次のいずれかです。`invalid-path`、`outside-folder`、`protected`、
`not-granted`（取り消された、またはほかのプラグインのフォルダー）、`folder-missing`、
`folder-changed`（許可したフォルダーが移動・置き換えられた。もう一度頼んでください）、
`not-found`、`exists`、`is-directory`、`not-a-directory`、`not-a-file`、
`binary`、`too-large`、`sensitive-file`（`.env` や SSH の鍵などは、許可したフォルダーの中でも、
OS が同じ名前とみなすどの書き方でも断られ、名前の変更もごみ箱への移動もできません）、
`io-error`、`unavailable`（窓口のないアプリのビルド。`ctx.files?.…` で機能の有無を確かめてください）。
上限は、文字の読み書きが 4 MiB まで、data URL が 16 MiB まで、一覧が 10,000 件までです。上限を超えた読み込みは
切り詰められず、断られます。書き込むには親のフォルダーが存在している必要があります。

パスは Desktop が動いているマシン上のもので、リモートのバックエンド上のものではありません。
バックエンドのファイルを扱うには、プラグインの `ctx.rest` の経路を通してください。

### ペットの吹き出し — `ctx.pet` {#pet-bubble}

中核のペット（petdex のマスコット。ウィンドウ内にいるときも、OS の別ウィンドウに切り離したときも
あります）には吹き出しがあります。`ctx.pet` を使うと、プラグインはそこに短い一行を出せます。
アプリの DOM からペットを探したり、自前の重ね表示をペットの上に浮かべたりする必要は
ありません:

```ts
register(ctx) {
  // Shows "DeepSeek ¥12.40 left" over the pet for 8 s, labelled "Pet Wallet".
  const dispose = ctx.pet.say('DeepSeek ¥12.40 left', { id: 'balance', ttlMs: 8000 })

  // Same id → replaces the line in place (a refreshed balance, a countdown).
  ctx.pet.say('DeepSeek ¥11.90 left', { id: 'balance' })

  // Tones: 'info' (default), 'wait' (clock glyph), 'error' (alert glyph).
  ctx.pet.say('Codex 5h quota at 90%', { id: 'quota', tone: 'wait' })

  dispose()              // remove early, or
  ctx.pet.clear('quota') // by id, or ctx.pet.clear() for all of yours

  // No pet on screen? Fall back to your own status-bar chip or pane.
  const visible = ctx.pet.visible.get()
}
```

```ts
interface PluginPet {
  say(text: string, options?: { id?: string; tone?: 'info' | 'wait' | 'error'; ttlMs?: number }): () => void
  clear(id?: string): void
  visible: ReadableAtom<boolean>
}
```

ホストが保証するので、プラグイン側で気にしなくてよいこと:

- **プレーンテキスト。** 制御文字と双方向テキストの上書き文字は取り除かれ、
  空白はまとめて一行になり、文字列は 120 文字で打ち切られます。
  テキストノードとして描かれるので、マークアップはそのまま文字として表示されます。
- **出どころを明示。** 行の上にプラグインの名前（Plugins の一覧にある名前）が表示されるので、
  利用者はプラグインの言葉とペット自身の言葉を見分けられます。
- **短命。** 各行は `ttlMs` で消えます（既定は 6 秒、1〜30 秒の範囲に丸められます）。
  値を出し続けるには、同じ `id` でもう一度 `say` してください。表示中の行は 1 つのプラグインに
  つき最大 3 行で（あふれると最も古い行が外れます）、吹き出しにはすべてのプラグインのうち
  最も新しい行が出ます。
- **回数の制限。** `say` の呼び出しは、1 つのプラグインにつき 10 秒あたり 10 回までです。超えた分は
  コンソールに警告を出して捨てられ、何もしない片付け関数が返ります。
- **中核が優先。** エージェントがエラーになったときや利用者の返事を待っているときは、
  中核の状態の吹き出しが優先されます。それが消えると、プラグインの行が（期限切れでなければ）
  また表示されます。
- **利用者のペットの設定が優先。** ペットを迎えていないときや、ペットをオフにしているときは、
  何も表示されません。`ctx.pet.visible` でこれを見て分岐できます。
- **一緒に片付く。** プラグインを無効にしたとき、読み込みを解除したとき、ホットリロードしたときは、
  そのプラグインが出したままの行がすべて消えます。

ウィンドウ内では、吹き出しが出るのはプラグインの行のときだけです（エージェントの状態はアプリ
自身が表示します）。切り離した重ね表示のウィンドウでは、プラグインの行が中核の状態の行と
吹き出しを分け合います。重ね表示は別のウィンドウでプラグインのコードを読み込まないので、
メインのウィンドウが、ペットのほかの状態と一緒に表示中の行を送ります。

ペットへのポインター操作（ドラッグ、Shift を押しながらのクリックでの切り離し、重ね表示のクリック）は
ホストのもので、プラグイン用の差し込み口はありません。操作を用意するなら、パレットのコマンド、
ステータスバーの項目、自前のペインを使ってください。

### アプリの操作を実行する — `ctx.runAction` {#run-app-actions}

アプリ自身のコマンド、つまりキーボードのショートカットやコマンドパレットの裏にある操作は、
id を指定して実行できます。プラグインが受け取るのはショートカットが実行するのとまったく同じ処理なので、
利用者が Settings ▸ Keyboard Shortcuts でそのショートカットの割り当てを変えても（外しても）、
プラグイン側には何の影響もありません。

```ts
import { TITLEBAR_AREAS } from '@hermes/plugin-sdk'
import { jsx } from 'react/jsx-runtime'

register(ctx) {
  ctx.register({
    id: 'browser',
    area: TITLEBAR_AREAS.right,
    render: () => jsx('button', { onClick: () => ctx.runAction('view.showBrowser'), children: 'Browser' })
  })

  // Results are values, never exceptions.
  const result = ctx.runAction('nav.settings')
  if (!result.ok) console.log(result.reason, result.error)

  // Discover what is allowed (labels are localized, same as the shortcuts panel).
  for (const { id, label } of ctx.listActions()) console.log(id, label)
}
```

```ts
interface PluginContext {
  runAction(id: PluginAppActionId): PluginRunActionResult
  listActions(): Array<{ id: PluginAppActionId; label: string; category: string }>
}

type PluginRunActionResult =
  | { ok: true }
  | { ok: false; reason: 'unknown' | 'denied' | 'unavailable'; error: string }
```

許されているのは表示と移動の操作だけです。`PluginAppActionId` は型としての union で、
`PLUGIN_APP_ACTIONS` は実行時に使える同じ一覧です。

| Id | 何をするか |
|---|---|
| `view.showBrowser` | ブラウザーのパネルを切り替えます |
| `view.showFiles` | ファイルブラウザーを表示します |
| `view.toggleSidebar` | 左のサイドバーを切り替えます |
| `view.toggleRightSidebar` | 右側を切り替えます |
| `view.toggleReview` | レビュー（git）のペインを切り替えます |
| `view.toggleStatusbar` | ステータスバーを切り替えます |
| `view.findInPage` | ページ内検索を開きます |
| `composer.focus` | 入力欄にフォーカスします |
| `session.new` | 新しいチャットを始めます |
| `session.focusSearch` | セッションの検索にフォーカスします |
| `conversation.scrollPageUp` / `conversation.scrollPageDown` | やり取りの記録を 1 ページ分スクロールします |
| `nav.commandPalette` | コマンドパレットを切り替えます |
| `nav.settings`, `nav.profiles`, `nav.capabilities`, `nav.messaging`, `nav.artifacts`, `nav.cron`, `nav.agents` | そのページを開きます |
| `keybinds.openPanel` | Settings ▸ Keyboard Shortcuts を開きます |

それ以外は拒否されます。アプリに実在するものの一覧に無い操作（アーカイブ、ピン留め、エージェント・
モデル・推論の切り替え、ターミナル、新しいウィンドウ、フォルダーを開く、HUD、タブを閉じる、…）には
`{ ok: false, reason: 'denied' }` が、存在しない id には `reason: 'unknown'` が返ります。どちらの場合も
何も実行されず、`[plugin:<id>] runAction: …` という警告がログに残ります。`reason: 'unavailable'` は、
処理を持っているアプリの外枠がまだ組み込まれていない（起動のごく初期。利用者の操作をきっかけにもう一度
試してください）か、その操作がこのウィンドウの表示では何もしないという意味です。ステータスバーの無い
新デザインのシェルでは、`view.toggleStatusbar` は何も変わらなかった切り替えを報告する代わりに
`unavailable` を返します。破壊的な操作や特権が要る操作（セッションの削除、サインアウト、承認、
モデル・プロバイダーの変更、アップデート、終了）は、プラグインが実行できるアプリの操作ではありません。

古いホストにも対応するなら、機能の有無を確かめてください: `ctx.runAction?.('view.showBrowser')`。

### プレビューのページで動かすスクリプト — `ctx.preview` {#preview-page-scripts}

`ctx.preview.executeJavaScript(code)` は、いま選んでいるセッションのプレビュー用ブラウザーのタブ
（`drive_preview` とプレビューの案内ツアーが使うのと同じゲストの実行役）で `code` を実行し、
スクリプトの最後の値で解決します。そのページは利用者がサインインしているページのこともあり、
そこで動くスクリプトはそのセッションを読めてしまいます。この窓口は既定では閉じていて、
呼び出しはすべて**アプリ**が調停します。

1. **宣言する。** プラグインの既定のエクスポートに、この機能を書きます。

   ```js
   export default {
     id: 'page-tools',
     name: 'Page Tools',
     capabilities: ['preview.executeJavaScript'],
     register(ctx) {
       ctx.register({ area: PALETTE_AREA, id: 'title', data: {
         id: 'pageTools.title', label: 'Copy page title',
         run: async () => ctx.os.writeClipboard(String(await ctx.preview.executeJavaScript('document.title')))
       } })
     }
   }
   ```

   宣言していないプラグインは、どの呼び出しも拒否されます。何も尋ねず、
   何も実行しません。
2. **利用者が生成元ごとに許可する。** ページの生成元で最初に呼び出したとき、
   アプリが持つダイアログが、プラグインと生成元（`https://mail.example.com`）を示して出ます。
   *Allow on this site* を選ぶと、そのプラグインとその生成元への許可が保存されます。*Don't
   allow*（または Esc）を選ぶと、アプリを終了するまで拒否され、次に起動したときにまた尋ねます。
   許可は **Capabilities → Plugins** のそのプラグインの行に一覧され、
   1 つずつ取り消せます。取り消した生成元では、また尋ねます。
3. **Web の生成元だけ。** `http(s)://host[:port]` です。`about:blank`、`data:`、
   `file:` のページは、許可を 1 つのサイトに絞れないので拒否されます。
4. **生成元はページの中で確かめ直す。** スクリプトはページ内の
   `window.location.origin` の確認の後ろで動くので、同意の確認から実行までのあいだにページが移動すると、
   別のサイトで動いてしまうのではなく拒否されます。

```js
ctx.preview.isAvailable()             // declared AND a live Browser page in this window (not consent)
await ctx.preview.executeJavaScript(code)
// rejects: undeclared · 'No preview page is open.' · non-web origin ·
//          '<Plugin> is not allowed to run scripts on <origin>.' · page changed origin
```

ページにはこの窓口からだけ触ってください。`<webview>` を探したり作ったりすると
（`document.querySelector('webview')`）、宣言と同意を回り込むことになり、
カタログの `desktop surface` の lint（`preview guest
reach`）で失敗します。別ウィンドウに切り出したブラウザーはつながっていません。

### デスクトップの外観の設定 — `host.settings` {#desktop-appearance-settings--hostsettings}

`host.settings` は、Desktop のローカルな外観の好みのうち、プラグインがネイティブの Settings の
ページと共有してよい少数の項目のための正式な窓口です。どのキーも、Settings のページ自身が使う
保存先の atom と設定用の関数に結び付いているので、プラグインの書き込みは、利用者がその操作を
クリックしたのとまったく同じです。すぐに効き、その好みの既存の保存形式のまま残り、最後の書き込みが
勝ちます（そのあと値を「持つ」プラグインはいないので、`set` について後片付けするものはありません）。

```ts
type DesktopSettingValues = {
  'backdrop.v1': boolean
  chatTextScale: 90 | 100 | 110 | 125 | 150 | 175 // percent; Appearance → Chat Text Size
  'composerPopout.gesturesEnabled': boolean
  'intro-splash.v1': boolean
  'reasoning.collapsedByDefault': boolean
  sessionListDensity: 'compact' | 'comfortable' | 'detailed'
  tabStripDefault: 'auto' | 'always' | 'never'
  'turnWorkFold.v1': boolean // Appearance → Fold finished turns into one line
}
host.settings.get<K extends DesktopSettingKey>(key: K): DesktopSettingValues[K]
host.settings.set<K extends DesktopSettingKey>(key: K, value: DesktopSettingValues[K]): void
host.settings.subscribe<K extends DesktopSettingKey>(key: K, fn: (value: DesktopSettingValues[K]) => void): () => void
```

```ts
register(ctx) {
  host.settings.set('sessionListDensity', 'detailed')

  // subscribe emits the current value now, then after every native or plugin write.
  const dispose = host.settings.subscribe('backdrop.v1', enabled => { /* … */ })
  // Teardown rule: `host` is a module singleton and cannot tell which plugin
  // subscribed, so YOU retire the listener — otherwise it outlives a disable/reload.
  ctx.onDispose(dispose)
}
```

`chatTextScale` は利用者が選んだチャットの文字サイズです（既定は `110`）。ホストの
`--chat-text-scale` という CSS 変数を通して、会話の記録と入力欄の文字（と行の高さ）を拡大・縮小します。
読む文字を大きく、または小さくしたいプラグインやテーマは、利用者が選ぶのと同じ段階の値を設定します。
ペインの寸法、行の間隔、画面の枠はコアが持ち続けます。受け付けるのは 6 段階の値だけです。
段階にない数（`112`、`'125'`）は近い値に丸められず例外になるので、打ち間違いで利用者のサイズが
知らないうちに戻ってしまうことはありません。ここにあるほかのキーと同じく、これは利用者の好みであって、
プラグインが上書きするための値ではありません。書き込むのは UI での利用者の明示的な操作からにして
（`register` の時点では決して書かない）、自分の描画を合わせるために読み取りや購読をしてください。

```ts
const dispose = host.settings.subscribe('chatTextScale', pct => setMyFontScale(pct / 100))
ctx.onDispose(dispose)
```

調停: 上の許可の一覧は閉じています。知らないキーや、キーの型に合わない値は**同期的に**例外を
投げ（`Unsupported desktop setting: …` /
`Invalid value for desktop setting: …`）、何も書き込まれません。`host.settings` は
`localStorage` に直接触れないので、保存先の形式や移行の処理を迂回することはできません。
古い Desktop のビルドにも対応するなら、`host.settings` の有無を確かめてください。

意図して**キーにしていない**ものと、その理由:

| ほしいもの | 代わりに使うもの | 生のキーにしない理由 |
|--------|-------------|-------------------|
| キー割り当ての表（`hermes.desktop.keybinds`） | `KEYBINDS_AREA` のコントリビューション | 表を直接書くと、ほかのすべてのプラグインのショートカットまで割り当て直してしまいます。この領域はプラグインごとにまとめ、プラグインと一緒に片付けます |
| 今のテーマやモードの記録 | `THEMES_AREA`（テーマを登録し、利用者が選ぶ） | テーマの選択はウィンドウやエージェントごとで、アプリが調停するものです。平らな好みではありません |
| `pluginDecisions`（デスクトップのプラグインの有効・無効） | アプリの Plugins のタブ（読み取り専用の表示は別の SDK のフックです） | あるプラグインが別のプラグインの有効・無効を切り替えるのは、プラグイン同士の干渉そのものです |
| チャットや入力欄の幅、発言どうしの間隔、セッション行の寸法 | まだ何もありません — コアの Appearance の設定として存在するようになって初めてキーになります（チャットの幅: #55287） | レイアウトはホストのものです。寸法の取り決めをプラグインが持つと、あらゆるテーマがレイアウトの取り決めになってしまいます |
| `toolView.technical`、`embed-mode`、`titlebarAppActions`、`translucency.v2`、`user-bubble-transparency.v1`、`hermesDesktop.zoom.*` | それぞれの保存先を監査したあとで足す予定のキー | 一部はメインプロセスやウィンドウの枠を動かします。プラグインから書けるようにする前に、それぞれに専用の守りと持ち主の確認が要ります |

移行 — `hermes-appearance-hub` は今、
`localStorage.setItem('hermes.desktop.sessionListDensity', id)` のあとに
`window.dispatchEvent(new StorageEvent('storage', …))` を流して、アプリの保存先
（`readSimpleKey`/`writeSimpleKey`、`readBoolKey`/`writeBoolKey`）を起こしています。

```ts
// before
localStorage.setItem('hermes.desktop.backdrop.v1', String(on))
window.dispatchEvent(new StorageEvent('storage', { key: 'hermes.desktop.backdrop.v1', newValue: String(on) }))
// after — the store notifies its own subscribers; no synthetic StorageEvent
host.settings.set('backdrop.v1', on)
host.settings.set('sessionListDensity', id)          // was hermes.desktop.sessionListDensity
host.settings.set('tabStripDefault', id)             // was hermes.desktop.tabStripDefault
host.settings.set('reasoning.collapsedByDefault', on) // was hermes.desktop.reasoning.collapsedByDefault
host.settings.set('composerPopout.gesturesEnabled', on)
host.settings.set('intro-splash.v1', mode !== 'off') // replaces clicking #setting-field-appearance.intro-splash
```

読み取りは `host.settings.get(key)` になります。Settings のページの intro-splash のスイッチに
掛けていた `MutationObserver` は `host.settings.subscribe('intro-splash.v1', fn)` になります
（破棄用の関数は `ctx.onDispose` へ）。`prompt-snippets` は、自分のショートカットの控えとして
`localStorage.getItem('hermes.desktop.keybinds')` を読んでいますが、これは上の表のキー割り当ての
行にあたります。既定の割り当ては `KEYBINDS_AREA` から出し、利用者による上書きはアプリの表ではなく
`ctx.storage` に持ってください。

### 型付きの機能の橋渡し — `host.skills`、`host.toolsets`、`host.profiles`、`host.pluginDecisions` {#typed-capabilities-bridge--hostskills-hosttoolsets-hostprofiles-hostplugindecisions}

```ts
type ProfileScope = undefined | null | string | { connectionId?: null | string; profile?: null | string }

host.skills.list(profile?: ProfileScope): Promise<SkillInfo[]>
host.skills.setEnabled(name: string, enabled: boolean, profile?: ProfileScope): Promise<{ ok: boolean; name: string; enabled: boolean }>
host.toolsets.list(profile?: ProfileScope): Promise<ToolsetInfo[]>
host.toolsets.setEnabled(name: string, enabled: boolean, profile?: ProfileScope): Promise<{ ok: boolean; name: string; enabled: boolean }>
host.profiles.list(scope?: ProfileScope): Promise<{ profiles: ProfileInfo[] }>
host.pluginDecisions: ReadableAtom<Record<string, boolean>>   // get() / subscribe() / listen() — no set()
```

これらは、**Capabilities のページが呼んでいるのと同じ `api/*` のモジュールの関数**
（`GET /api/skills`、`PUT /api/skills/toggle`、`GET /api/tools/toolsets`、
`PUT /api/tools/toolsets/<name>`、`GET /api/profiles`）を、ページと同じエージェントの範囲付けで
包んだものです。`profile` を省くと、アプリ全体で今有効なエージェントに対して動きます。名前か
`{ connectionId, profile }` の経路を渡すと、前面のエージェントを切り替えずに別のエージェントを
設定できます。新しく調停するものはありません。どの呼び出しも、もともと `host.request` から
届くものです。価値は型付けとエージェントの範囲付けにあるので、`window.hermesDesktop.api` を
生のまま呼ぶのはやめてください。

`host.pluginDecisions` は、アプリのプラグインの有効・無効の表（プラグインの id →
`true`/`false`。id が無ければ利用者はまだ選んでおらず、そのプラグイン自身の
`defaultEnabled` が効きます）を映したものです。これは**設計として読み取り専用**です。`set()` が
あると、あるプラグインが別のプラグインの有効・無効を切り替えられてしまいます。まさに
「プラグイン同士が互いの機能をいじる」状態です。しかも `host` はモジュールで 1 つしかないので、
どのプラグインが呼んでいるかがわからず、書き込みを呼び出し元自身の id に限ることもできません。
このオブジェクトには、型の上だけでなく実行時にも
`set` がありません。また、渡す値（`get()`、
`.value`、`subscribe`/`listen` のコールバックの引数）はどれも**凍結した複製**なので、そこへ
代入すると、アプリが読んで保存する表に漏れ出すのではなく例外になります。プラグインの有効・無効の
切り替えは、アプリの Plugins のタブに任せたままです。そこへのリンクは
`host.navigate('/capabilities?tab=plugins')` で張ってください。

後片付け: これらの動詞は、ページが書くのと同じバックエンドの状態を書く、利用者が起こす 1 回ごとの
操作です。そのあと持ち主になるものはなく、後片付けするものもありません。`host.pluginDecisions` の
`subscribe()` は破棄用の関数を返します。無効にされたり読み込み直されたりしたプラグインが
聞き続けないように、それを `ctx.onDispose` に登録してください。

移行（better-capabilities）:

```ts
// before                                                  // after
desktopApi({ path: '/api/skills' })                        host.skills.list()
desktopApi({ path: '/api/skills/toggle', method: 'PUT',    host.skills.setEnabled(name, enabled)
  body: { name, enabled } })
desktopApi({ path: '/api/tools/toolsets' })                host.toolsets.list()
desktopApi({ path: `/api/tools/toolsets/${name}`,          host.toolsets.setEnabled(name, enabled)
  method: 'PUT', body: { enabled } })
desktopApi({ path: '/api/profiles' })                      host.profiles.list()
JSON.parse(localStorage.getItem(                           host.pluginDecisions.get()
  'hermes.desktop.pluginDecisions.v2'))                    ctx.onDispose(host.pluginDecisions.subscribe(fn))
localStorage.setItem('hermes.desktop.pluginDecisions.v2')  // declined — host.navigate('/capabilities?tab=plugins')
row.querySelector('[data-slot="switch"]').click()          // same: the app's Plugins tab owns the toggle
```

### プラグインの文字列 — `ctx.i18n.register` {#plugin-strings}

プラグインは自前の言語ごとのバンドルを同梱し、React では `usePluginI18n(id)`、それ以外では
`ctx.i18n.t` で読みます。解決の順は、今の言語、次に自分の `en` のバンドル、最後にキーそのものです。
2 つのシェルでは、いくつかのものの呼び方が違います（クラシックは Bots、Profiles、Gateways、Cron jobs、
Sessions、新デザインは Agents、Machines、Routines、Chats と呼びます。デスクトップの `DESIGN.md` の
用語の表を参照してください）。自分の文言にこれらの名詞を使っているなら、言葉が違う文字列だけを含む
`redesign` の層を登録してください。新デザインのシェルは言語ごとにそれをバンドルの上にマージし、
クラシックはバンドルをそのまま読みます。ある言語にキーが無いときは、同じシェルの言い回しの英語に
フォールバックします。層が無ければ、プラグインはどちらのシェルでも同じ文言になります。

```ts
ctx.i18n.register(
  { en: { title: 'Bots', count: n => `${n} bots` }, ja: { title: 'ボット' } },
  { redesign: { en: { title: 'Agents', count: n => `${n} agents` }, ja: { title: 'エージェント' } } }
)
```

`usePluginI18n` は、言語を切り替えたときと同じように、シェルが切り替わったときも描画し直します。
`ctx.i18n.t` は呼んだ時点のシェルを読みます。Agents プラグイン（`src/plugins/hermes-bots`、
`redesign-wording.ts`）が、手本となる利用例です。

### 言語パック — `host.i18n.registerAppLocale` / `ctx.i18n.registerAppLocale` {#language-packs--hosti18nregisterapplocale--ctxi18nregisterapplocale}

`ctx.i18n.register` は、自分のプラグインの文字列を翻訳するためのものです。**言語パック**はその逆で、
アプリ全体に言語を追加（または拡張）します。中核のラベル、ダイアログ、ヒントのすべてが対象になるので、
ポーランド語のユーザーにはポーランド語のデスクトップが表示されます。登録するのは部分的なカタログで、
その id に同梱されているカタログ（新しい言語なら英語）の上に重ねてマージされます。パックに含まれない項目は
キーごとにフォールバックし、生のキーがそのまま表示されることはありません。言語の切り替えメニューには、
その言語自身での名前（エンドニム）ですぐに表示されます（国旗は使いません。言語は国ではないためです）。
`<html dir>` は `rtl` に従い、`display.language` はユーザーが選んだ値のまま変わりません。登録しただけでは選択されません。

```ts
export default {
  id: 'hermes-lang-pl',
  register(ctx) {
    // Attributed to this plugin and dropped on unload/disable.
    ctx.i18n.registerAppLocale('pl', {
      endonym: 'Polski',
      englishName: 'Polish',        // search-only
      rtl: false,
      translations: {
        // Nested like en.ts…
        common: { save: 'Zapisz', cancel: 'Anuluj' },
        // …or flat dotted keys (what a .desktop.yaml pack flattens to).
        'catalog.results': '{0} wyników'
      }
    })
  }
}
```

```ts
host.i18n.registerAppLocale(id, { endonym?, englishName?, rtl?, translations? }): () => void
host.i18n.languageOptions(): LanguageOption[]   // bundled ∪ registered ∪ backend i18n.languages
```

英語側の項目が**関数**になっている場合（``results: n => `${n} results` ``）、パックでは
**位置で指定するプレースホルダー**（引数の順に `{0}`、`{1}`）を使った普通の文字列を渡します。
マージの際に、同じ呼び出し形の関数に包まれます。キーの一覧は `locales/_keys.desktop.json` に
公開されています（`apps/desktop` で `pnpm run i18n:keys` を実行して再生成し、コミットします。CI はこのファイルが `en.ts` と一致することを確認します）。`hermes plugins
validate` は、パックの `<lang>.desktop.yaml` をこの一覧と照らし合わせて検査します。

`host.i18n.registerAppLocale` は、`ctx` を参照できないコードから同じことをするための呼び出しです。
戻り値の disposer は `ctx.onDispose` に渡してください。基本的には `ctx` の形を使ってください。

中核（Python）と TUI の文字列も同梱するパックなら、**デスクトップ用のコードはまったく要りません**。
`plugin.yaml` に `provides_locales: [pl]` を宣言し、
`locales/pl.yaml`、`pl.tui.yaml`、`pl.desktop.yaml` を置くと、ゲートウェイが
デスクトップ用のファイルを `i18n.catalog {lang, surface: 'desktop'}` で配信します。`display.language` がその言語を指しているとき、
アプリはそれを同じ登録先に取り込み（source は `backend`）、
エージェントを切り替えると取り込み直します。

## データの層 — React Query と nanostores {#data-layer--react-query--nanostores}

プラグインはアプリと同じ 1 つの `QueryClient` を共有します。そのためプラグインの問い合わせも、
中核の画面とまったく同じようにキャッシュされ、重複が省かれ、定期取得され、無効化されます。
取得のループを自作しないでください。

```javascript
import { useQuery, useMutation, useQueryClient, atom, computed, useValue } from '@hermes/plugin-sdk'

function MyPanel() {
  const { data, isLoading } = useQuery({
    queryKey: ['my-plugin', 'items'],
    queryFn: () => host.request('my.list', {})
  })
  // …
}
```

きっかけとなる部品とパネルの間で共有する状態（や定期取得のループ）には、`atom` /
`computed` を使ってください。`host.state` が使っているのと同じ仕組みです。購読は、その値を
描画する末端で `useValue` を使って行います。React の**外**から問い合わせを無効にしたいときは
（`ctx.socket` のフレームが届いたときなど）、共有の `queryClient` を読み込んでください。

```javascript
import { queryClient } from '@hermes/plugin-sdk'

ctx.socket('/events', () => {
  queryClient.invalidateQueries({ queryKey: ['my-plugin', 'items'] })
})
```

## UI キットとテーマ {#the-ui-kit-and-theming}

アプリの本物のコンポーネントをそのまま読み込めば、UI は何もしなくてもアプリに馴染みます。

> `Button`、`Input`、`Textarea`、`Select*`、`Switch`、`Checkbox`、
> `SegmentedControl`、`Tabs*`、`Dialog*`、`ConfirmDialog`、`DropdownMenu*`、
> `ContextMenu*`、`Popover*`、`Tip`/`Tooltip*`、`Badge`、`Kbd`/`KbdGroup`、
> `SearchField`、`ScrollArea`、`Separator`、`Skeleton`、`GlyphSpinner`、`Loader`、
> `EmptyState`、`ErrorState`、`CopyButton`、`StatusDot`、`LogView`、`Codicon`、
> `DecodeText`。

`DecodeText` の `loop` は、この変更から明示指定になりました。既定では 1 回だけ解読してそのまま止まるので、ずっと文字を崩し続けたい進捗の表示では `loop` を明示的に渡してください。

さらに補助的なものとして、`cn`（クラスの結合）、`icons.*`（アプリの lucide 一式）、`haptic`、
`profileColor` / `profileColorSoft`（素性から決まる色）、時刻の整形処理
`relativeTime` / `fmtDateTime` / `fmtDayTime` / `coarseElapsed`、
`useI18n`（地域化した文言。プラグインも翻訳できるままになります）、そして
`evaluateRuntimeReadiness` があります。

**色は直接書かず、テーマの変数で組み立ててください。** ペインはすでにアプリのエディターの
背景の上に載っています。背景はそのままにして、それ以外は変数を使ってください。
`var(--ui-text-secondary)`、`var(--ui-text-tertiary)`、
`var(--ui-text-quaternary)`、`var(--ui-stroke-secondary)`、`var(--ui-accent)` です。
canvas へ描くときは、
`getComputedStyle(canvas).getPropertyValue('--ui-accent')` で一度だけ値を取ってください。
これがあるおかげで、どのテーマに変えてもプラグインの見た目が自動で付いてきます。

## プラグインのバックエンド {#a-backend-for-your-plugin}

サーバー側の処理が必要なら、Python の `plugin_api.py` を同梱して、`ctx.rest` / `ctx.socket` から
呼んでください。**仕組みの上で**そのプラグインだけに区切られた名前空間になります。

### 1 つのパッケージで両方の SDK {#one-package-both-sdks}

デスクトップの UI **と**エージェント側のコード（Python のプラグイン、そのバックエンドの経路、
スキル）の両方が必要な機能でも、互いに依存する 2 つのインストールに分ける必要はありません。
エージェントのパッケージの中に `desktop/plugin.js` を置いてください。そのパッケージがローカルの
`plugins/` のいずれか（既定の置き場所でもエージェントでも）に入ると、Electron のメインプロセスが
デスクトップ側だけを `$HERMES_HOME/desktop-plugins/<id>/` へ複製し、そこに
`.hermes-package.json` の目印を置きます。そしてレンダラーは、単体のディスクの窓口とまったく
同じ経路でそれを読み込みます（その場での入れ替えも含みます）。

```
~/.hermes/plugins/<id>/           # ONE installable folder
├── plugin.yaml                   # the agent half: tools, hooks, commands
├── skills/…
├── dashboard/
│   ├── manifest.json             # { "name": "<id>", "api": "plugin_api.py" }
│   └── plugin_api.py             # backend routes → /api/plugins/<id>/
└── desktop/
    └── plugin.js                 # the desktop half: panes, commands, ctx.rest
```

`desktop/plugin.js` の側は、ごく普通のディスク型のプラグインです。取り決めも読み込みも同じで、
`ctx.rest('/…')` は隣にある `plugin_api.py` に届きます。
単体でインストールする場合と同じく、パッケージの最上位に `plugin.js` を置いても動きます。
このときは最上位の `plugin.js` が `desktop/plugin.js` より優先され、パッケージのフォルダー全体が
デスクトップ側として複製されます（`.git` と `__pycache__` は除きます）。フォルダーの中にシンボリック
リンクがあったり、大きさが 64 MB 以上だったりすると、何も複製されません。
導入も共有も削除もフォルダー 1 つで
済みます。アプリの置き場所にある複製は、元の `plugin.js` が変わると更新され（`hermes plugins update`
か、**Rescan**）、パッケージのフォルダーが消えれば一緒に消えます。この複製こそが、デスクトップ側を
**アプリ単位**にしているものです。パッケージを持つエージェントがいくつあっても複製は 1 つだけで、
利用者が Capabilities のエージェントの選択を切り替えても現れたり消えたりしません。レンダラーが
自分で `plugins/` を走査することはありません。目印にはパッケージ名とその出どころ（カタログの
付属情報か git のリモート）が記録されていて、Plugins のページの **Install here** ボタンは、
これを使ってエージェント側を別のエージェントのホームへ入れます。複製は目的地の隣に用意してから名前を
変えて置かれるので、複製が中断しても（一時的なファイルのロック、途中での異常終了）、書きかけの
フォルダーが残ることはありません。目印も `plugin.js` も無い `desktop-plugins/<id>/` が残っていた
場合は、そうした壊れた状態とみなして次の **Rescan** で置き換えます。一方、目印は無いが
`plugin.js` は*ある*フォルダーは、手で入れた単体のプラグインなので、上書きされることはありません。

#### 統合パッケージを開発する {#developing-a-unified-package}

アプリが読み込むのは `desktop-plugins/<id>/` にある**複製**で、パッケージそのものではありません。
入れたパッケージ（カタログ、Git の URL、`file://` のパス）の複製は、デスクトップ側の
いずれかのファイルが複製と異なるか、`plugin.yaml` のバージョンが変わっていると置き換えられます。
アプリがそれを確かめるのは、パッケージの `plugin.js` かマニフェストが置き換えられたとき（開いている
ウィンドウには 10 秒ほどで反映されますが、未送信の文章があるときはそれが片付くまで待ちます）、接続したとき、
そして **Capabilities → Plugins** で **Rescan** を実行したときです。プラグインがそのフォルダーに保存した
ファイルは、複製が置き換えられるまでしか残りません。更新後も残しておきたいデータは、別の場所に
保存してください。保存のたびにすぐ結果を確かめたいときは、代わりに、`plugins/` へリンクしたチェックアウトから開発してください。

```bash
ln -s ~/src/my-plugin ~/.hermes/plugins/my-plugin
```

リンクしたパッケージの複製には `"linked": true` の印が付きます。アプリはチェックアウトの
`desktop/plugin.js` を見張り、保存するたびに複製を同期し直して（更新日時ではなく中身で比べるので、
`git stash pop` でも反映されます）、プラグインをその場で読み込み直します。カタログや Git から入れたものも、
確認の処理が走るたびに、デスクトップ側の全体を同じ方法で比べます。ファイルを常時見張るのは、
リンクしたものだけです。

`hermes plugins doctor <path-or-id>` は、複製が手元のソースと食い違っているときに警告を出し、
見つけた複製の場所を示します。

```text
WARN: Desktop runs a stale copy of desktop/plugin.js (~/.hermes/desktop-plugins/my-plugin);
your edits are not loaded. Refresh it with Capabilities → Plugins → Rescan …
```

有効にする切り替えが 2 つあるのは意図的で、どちらも既定は**無効**です。デスクトップ側は
明示的に有効にする形で配られます。**Capabilities → Plugins** には並びますが、利用者が切り替えるまで
無効のままです。これは Python 側の `config.yaml` での `plugins.enabled` の制御（後述のセキュリティ上の
線引き）と揃えたものです。`~/.hermes/plugins` にパッケージを置いただけでは、どの面でも何も
起きません。バックエンド側が無効でも、デスクトップ側はうまく働きを落とします。`ctx.rest` は
異常終了ではなくエラーを返します。

:::note
この複製は、デスクトップアプリが動いているマシンの中だけの話です。遠隔のバックエンドに対しては、
向こうのマシンの `~/.hermes/plugins` にファイルとして手が届かないので、この方法でデスクトップ側が
足されるのはローカルに入れたパッケージだけです。遠隔のバックエンドの場合、インストールの
ダイアログがデスクトップ側だけを別途 `desktop-plugins/` に取ってきます。デスクトップ専用の
リポジトリと同じ扱いです。エージェント側だけを遠隔のホストに入れて、この取得をしていない
パッケージは、Plugins のページでデスクトップ側が**利用不可（遠隔のバックエンド）**と表示されます。
複製待ちではありません。そして説明の吹き出しが、Desktop を選んだ状態の **Install from Git** を
案内します。
一度取ってくれば、そのデスクトップ側は、インストールしたときの対象のエージェントに合わせて更新されます。
向こうのマシンでプラグインが更新されると、アプリは接続したとき、1 時間ごと、またはアプリから更新した直後に、
手元の複製を同じコミットに揃えます。
:::

### インストール用のリンクで配る {#install-link}

プラグインのリポジトリ（エージェント側、デスクトップ側、またはその両方）を公開し、`hermes://`
のスキームでリンクしてください。自分のサイトや README に置く、ただのリンクです。

```html
<a href="hermes://plugin/install?repo=owner/repo&enable=1">Install in Hermes</a>
```

利用者には確認のダイアログが出て（リポジトリの id、出どころのリンク、そのリポジトリが何を
含むかの下調べ）、何かが入る前に部品を選べます。ディープリンクが勝手にインストールすることは
ありません。`force=1` を付けると既存のインストールを置き換えます。開発用のビルドでは
`hermes-dev://` です。リンクの詳しい説明は
[ワンクリックのインストールリンク](/hermes/docs/user-guide/features/plugins/#one-click-install-links-desktop)にあります。

### Python 側 {#the-python-side}

デスクトップのプラグインは、ダッシュボードのプラグインのバックエンドの置き場所を使い回します。
通常の Hermes のプラグインの `dashboard/` というサブフォルダーにバックエンドを置き、
`manifest.json` で宣言してください。

```
~/.hermes/plugins/<id>/
└── dashboard/
    ├── manifest.json      # { "name": "<id>", "api": "plugin_api.py" }
    └── plugin_api.py      # exports `router = APIRouter()`
```

```python
# plugin_api.py
from fastapi import APIRouter

router = APIRouter()

@router.get("/board")
async def board():
    return {"items": ["one", "two", "three"]}

@router.post("/action")
async def action(body: dict):
    return {"ok": True, "received": body}
```

経路は `/api/plugins/<id>/` の下に置かれます（`GET /api/plugins/<id>/board` など）。
バックエンドのコードはゲートウェイのプロセスの中で動くので、hermes-agent のコードを直接
読み込めます（`persistence_assembly`、`hermes_cli.config` など）。バックエンドの説明の全体は
[ダッシュボードを拡張する → バックエンドの API の経路](/hermes/docs/user-guide/features/extending-the-dashboard/#backend-api-routes)を
参照してください。置かれ方はまったく同じです。

:::caution Python のバックエンドは別に制御されます
デスクトップの **Capabilities → Plugins** のパネルでプラグインを有効にするのは、レンダラー側の
選択です。それだけでは Python は**読み込まれません**。利用者のプラグインの `plugin_api.py` が
読み込まれるのは、`config.yaml` の `plugins.enabled` の許可一覧にそのプラグインがある（かつ
`plugins.disabled` に無い）ときだけです。プロジェクトのプラグイン（`./.hermes/`）が Python を
自動で読み込むことはありません。これは見落としではなく、セキュリティ上の線引きです
（GHSA-mcfc-hp25-cjv7）。
:::

#### Python 側の要求に答える: `ctx.onRequest` {#plugin-requests}

プラグインの**ツール**では、デスクトップ側に動作させて結果を返してもらう必要が生じることがあります（埋め込んだ
エディターを操作する、プラグインが描いたペインを読むなど）。Python 側は
`ctx.request_client(session_id, name, payload, timeout=60)` を呼びます（[デスクトップ側に尋ねる](/hermes/docs/developer-guide/plugins/#asking-your-desktop-half)を参照）。これは旧来の呼び出しで、Python SDK は
[まだ対応していません](/hermes/docs/developer-guide/plugins/sdk-guide/#outside-the-current-sdk)。バックエンドは、そのチャットを表示しているウィンドウに
**1 つずつ**、**そのプラグイン**宛ての `plugin.request` で尋ねます。各ウィンドウは、それを登録済みの
ハンドラーへ渡します。

```javascript
register(ctx) {
  if (typeof ctx.onRequest !== 'function') return // older host
  ctx.onRequest('canvas.run', async request => {
    // request: { payload, sessionId, windowShowsSession, windowServesProfile, signal, decline }
    if (!request.windowShowsSession) return request.decline()
    return await runOnMyCanvas(request.payload, request.signal) // JSON → the Python call's return value
  })
}
```

- ハンドラーに届くのは、同じプラグインの Python 側からの要求だけです。バックエンドが送信元の
  プラグイン ID を刻印し、アプリはプラグインを読み込んだときの ID でハンドラーを
  探します。
- 返す値（または解決した値）は JSON に変換できるものでなければなりません。それが
  `request_client` の戻り値になります。例外を投げると、呼び出しにはそのメッセージを持つ
  `PluginClientRequestError(reason="failed")` が返ります。
- 1 回の呼び出しでハンドラーが動くのは、多くても 1 つのウィンドウです。`request.decline()` を返した
  ウィンドウ（または、デスクトップ側がそこでは無効で、その名前のハンドラーが無いウィンドウ）は、
  次のウィンドウへ回します。`hermes chat` を実行しているターミナルは、常に辞退します。すべての
  ウィンドウが辞退すると、Python 側は期限まで待たされずに、すぐ
  `reason="unanswered"` を受け取ります。要求を受け取った**後**に切断したウィンドウは、まだ処理を
  続けている可能性があります。そのため呼び出しは次へ回されず、`reason="unanswered"` で終わります。
- `windowServesProfile` は、`ctx.rest` の呼び出し先である（接続、プロファイル）の組、つまり前面の
  チャットのエージェントに、要求元のチャットが属しているときに true になります。`windowShowsSession` が true になるのは、それに加えて、
  このウィンドウがそのチャットを表示しているときだけです。`windowServesProfile` が false の要求は
  辞退してください。そうすれば、背後にあるプロファイルのチャットが、前面のプロファイルのデータを
  操作することはありません。
- `signal` は、Python 側が待つのをやめたとき（ターンが止められたか、期限が過ぎたとき）と、
  別のエージェントのチャットが前面に来たとき、またはこのウィンドウが別のプロファイルや gateway に
  切り替わったとき（その後の `ctx.rest` は新しい方へ届いてしまいます）に中断を知らせます。
  ハンドラーがこの合図を無視しても、その答えが送られることはありません。Python 側はすぐに
  `reason="unanswered"` を受け取り、ほかのウィンドウが代わりに処理することもありません。処理を止め、
  `ctx.rest` で書き込む前には毎回 `signal.aborted` を確認してください。
- 答えがまったく無い場合（接続中のウィンドウが無い、すべてが辞退した、ターンが止められた、期限が過ぎた）、
  Python 側では `reason="unanswered"` になります。再接続したウィンドウに、要求が
  送り直されることはありません。

#### デスクトップ側へイベントを送る {#pushing-events-to-your-desktop-half}

バックエンドはゲートウェイのプロセスの中で動くので、アプリ全体のイベントの流れ —
`host.onEvent` が購読しているのと同じ流れ — を使って、自分のデスクトップ側へ更新を送れます。
Python SDK のプラグインでは
[`services.events.emit("feed.updated", {"count": 3})`](/hermes/docs/developer-guide/plugins/sdk/services/#event-service-emit) を呼びます。まずは
[Python SDK のガイド](/hermes/docs/developer-guide/plugins/sdk-guide/)から読んでください。旧来のプラグインでは次のように呼びます。

```python
from hermes_cli.plugin_events import broadcast_plugin_event

broadcast_plugin_event("rss-reader", "feed.updated", {"count": 3})
# → event "plugin.rss-reader.feed.updated" reaches every connected desktop client
```

```javascript
// register(ctx): the subscription is retired with the plugin
host.onEvent('plugin.rss-reader.feed.updated', ({ payload }) => refreshFeeds(payload))
```

`broadcast_plugin_event(plugin_id, event, payload=None)` で送られるイベントの名前は、常に
`plugin.<plugin_id>.<event>` です。`plugin_id` はカタログでの名前です
（`[a-z0-9_-]{1,64}`、ドットは不可。これが名前空間なので、ほかのプラグインの名前を名乗ることは
できません）。`event` は**素の**ドット区切りの名前です（`"feed.updated"` であって
`"plugin.rss-reader.feed.updated"` ではありません）。各区切りは `[A-Za-z0-9_-]` なので、`""`、
`"../x"`、`"a..b"` は、誰も出さない名前でデスクトップ側を待ちぼうけにさせる代わりに
`ValueError` を投げます。`payload` は JSON の dict で（省くと `{}`）、イベントの `payload` として
届きます。フレームは、ほかの全体のイベントと同じく `session_id: ""` を持ちます。送りっぱなしで
届けるので（固まったクライアントは飛ばされ、自分の処理が止まることはありません）、どこに届くかは
呼び出しが動いているプロセスで決まります。

| 呼び出し元が動いている場所 | 届く先 |
|---|---|
| Desktop がつながっているプロセス（ローカルの Desktop が接続するホストのゲートウェイ、またはリモートの `hermes serve`）: `plugin_api.py` の経路、プラグインのスラッシュコマンド、エージェントのターンの中のツールとフック | そのプロセスにつながっているすべての Desktop のウィンドウ |
| `dashboard.turn_isolation` の計算用の子プロセス（隔離したターンのツールとフック） | ホストとの管を通って親プロセスへ中継され、そこからつながっているすべてのウィンドウへ |
| stdio の TUI（端末での `hermes`） | その端末のクライアント |
| `hermes chat`、cron、`hermes plugins validate`、または Desktop のウィンドウがつながっていないゲートウェイ | どこにも届きません。そのプロセスには Desktop のクライアントがつながっていないので、呼び出しはログに残るだけで何もしません |

`tui_gateway.server` の内部を読み込む代わりに、これを使ってください。接続ごとに中身を変えた、
プラグイン専用のフレームが要るなら、これまでどおり `ctx.socket('/events')` のほうが
多くのことができる窓口です。

移行（rss-reader）: `~/.hermes/rss-reader/commands.jsonl` の待ち行列、
`GET /commands`、3 秒ごとの `ctx.rest('/commands')` の問い合わせをやめます。Python 側は、
これまで待ち行列に入れていた場所で `broadcast_plugin_event('rss-reader', 'feed.updated', payload)` を
呼び、デスクトップ側はタイマーの代わりに `register(ctx)` の中で
`host.onEvent('plugin.rss-reader.feed.updated', fn)` を使います。

### プラグインから呼ぶ {#calling-it-from-the-plugin}

```javascript
register(ctx) {
  // REST — namespace-relative path.
  const load = () => ctx.rest('/board')                 // GET /api/plugins/<id>/board
  const act  = () => ctx.rest('/action', { method: 'POST', body: { go: true } })

  // Live twin — a WebSocket to your own namespace.
  const stop = ctx.socket('/events', frame => {
    queryClient.invalidateQueries({ queryKey: [ctx.source, 'board'] })
  })
}
```

`ctx.rest` はエージェントを意識し、パスの遡り（`..`）を拒否します。そのため、これを通して
ほかのプラグインの API や中核の経路を叩くことはできません。`PluginRestOptions` は
`{ method?, body?, upload?: { filename, contentType?, bytes }, timeoutMs? }` です。

`ctx.socket` は、破棄されるまで間隔を空けながら自動で再接続します。**OAuth の遠隔環境では
何もしません**（1 回限りの WebSocket の切符は中核が管理しているためです）。ソケットは定期取得を
速くするためのものであって、置き換えではないと考えてください。どのみちソケットは切れることが
あるので、使う側には必ず定期取得の代替が要ります。

認証の方法はバックエンドによって変わります。トークン方式の遠隔環境では、アプリ自身のソケットと同じ
`?token=` のクエリ認証情報が付きます。**ローカルのマシン**（固定のトークンがないもの）では、
`ctx.rest` の呼び出しに付くのと同じネイティブの許可証で認証します。この許可証は Desktop の
メインプロセスが有効なエージェント向けに発行し、その 1 回の接続にだけヘッダーとして付けるので、
プラグインのコードから見える URL には現れません。許可証はプラグインの名前空間とそのエージェントに
結びついていて、そのエージェントでプラグインが無効になっていればゲートウェイは接続の切り替えを
拒みます（起動時のエージェントの設定は関係しません）。2 番目以降のエージェントのプラグインが
そのプラグインホストで動いている場合は、ホストがまだ WebSocket を扱えないため、代わりに HTTP 501 が返ります。

ソケットが接続をあきらめる条件は次のとおりです（その後は定期取得の代替だけが頼りになります）。

- **再試行を続ける**: Desktop がまだゲートウェイへの接続を解決できない、許可証を発行できない、
  または接続が開けない間は、揺らぎを入れつつ最大 30 秒まで間隔を延ばして再試行します。
  クライアントからは、切り替えを拒まれたのか、ゲートウェイが再起動中・処理の引き上げ中・再確保中なのかを
  区別できないので、再起動がどれだけ長くても再試行を続け、ゲートウェイが応答した時点で再接続します。
- **5 回続けたら止める**: 放っておいても解消しない拒否が 5 回続いた場合です。具体的には、Desktop が
  権限上の理由（安全でないゲートウェイの制御パスやエージェントのホーム）で許可証の発行を拒んだ場合や、
  バックエンドがソケットを受け付けてすぐに閉じた場合です。ソケットが開いたままなら回数は戻ります。
- **再び始める**: 有効な接続やエージェントが変わると、回数をゼロにして再開します。ビューが
  マウントし直されたときも同じです。エージェントを切り替えると、生きているソケットも移ります。
  Desktop は古いエージェントに結びついたソケットを閉じ、そのエージェント向けに発行中だった許可証を捨て、
  新しいエージェント向けに接続し直します。

自分の名前空間ではなくゲートウェイ全体のデータを扱うなら、代わりに `host.request`（JSON-RPC）と
`host.onEvent`（ゲートウェイのイベント）を使ってください。

## 設定、有効・無効の状態、保存 {#settings-enable-state-and-storage}

有効かどうかにかかわらず、すべてのプラグインが **Capabilities → Plugins** に並びます。利用者は
そこでその場で切り替えたり（アプリの再起動は不要です）、フォルダーを開いたり、再走査したり
できます。プラグイン自身の設定は **Settings → Plugins** に置きます
（[プラグインの設定ページ](#plugin-settings-pages)）。利用者の選択は覚えられます。

- まだ選んでいない場合 → そのプラグインの `defaultEnabled`（既定は `true`）に従います。
  `defaultEnabled: false` にすると、利用者が入れるまで何もしない、明示的に有効にする形の
  プラグインとして配れます。
- 明示的に選んだ場合 → 保存され、再起動しても守られます。無効にされたプラグインは無効のままです。
  逆らわないでください。利用者はあなたを切ったのです。

自分の状態は `ctx.storage` で保存します。プラグインごとに名前空間が分かれているので
（`hermes.plugin.<id>.*`）、プラグイン同士が読み合ったり壊し合ったりすることはありません。

```javascript
ctx.storage.set('lastTab', 'board')
const tab = ctx.storage.get('lastTab', 'summary')
ctx.storage.remove('lastTab')
```

ファイル（保管庫、メモのフォルダー、書き出し）には [`ctx.files`](#plugin-files) を使います。
自分のデータのフォルダーと、利用者が許可したフォルダーを扱えます。

## 同梱のプラグイン {#bundled-plugins}

プラグインは、ツリー内の `apps/desktop/src/plugins/<id>/plugin.tsx` として配れます
（`HermesPlugin` を default export します）。起動時に `discoverBundledPlugins()` が見つけるので、
読み込みの記述も登録簿の編集も要りません。一覧への表示も、その場での有効・無効の切り替えも、
ディスク型のプラグインとまったく同じです。違いは 2 つです。

1. アプリの Vite のビルドを通るので、**本物の JSX** を書けますし、SDK を
   `@hermes/plugin-sdk` の別名で読み込めます。
2. それでも lint による制限は同じで、`@hermes/plugin-sdk` と `react` だけです。`@/…` という
   アプリの内部は使えません。

今のところ、中核のツリーにデスクトップのプラグインは入っていません。配られるアプリはすっきりした
ままにして、実例は
[`hermes-example-plugins`](https://github.com/NousResearch/hermes-example-plugins)
という別リポジトリに置いています。

## セキュリティの考え方 {#security-model}

読み込まれたプラグインは、レンダラーの実行環境で ESM として評価され、**アプリと同じ権限**を
持ちます。React の単一のインスタンス、SDK 全体（`host.request` のゲートウェイ RPC、
`ctx.rest`、保存、`navigate`）、そして `window.hermesDesktop` のネイティブの橋渡し
（ファイル、git、端末、インストール）です。読み込む側が提供する隔離は**エラーの隔離だけ**です。
プラグインがアプリを落とすことはできませんが（コントリビューションにはエラー境界があり、
リスナーは切り離され、`register()` が例外を投げれば巻き戻してそのプラグインの行に報告します）、
アプリにできることは何でもできます。プラグインの保存の名前空間は取り決めであって、壁ではありません。

これが受け入れられるのは**ローカル**の出どころだからです。ディスク上のファイルは、そもそも
あなたのマシンでコードを実行できます。だからこそディスクの窓口は、あなた（またはあなたの
エージェント）が書いたローカルのファイルしか読み込みません。[カタログ](/hermes/docs/user-guide/features/plugin-catalog/#trust-model)
からのインストールでは、信頼の根拠は受け入れの審査です。人間が、固定された特定のコミットを
確認しています。それを 2 つの仕掛けが支えます。受け入れのときの `desktop surface` の lint と、
読み込み側の許可一覧です（`@hermes/plugin-sdk` と `react*` だけで、それ以外は静的でも動的でも、
`https:` の URL も含めて `import` すると読み込みに失敗します）。どちらもサンドボックスでは
ありません。そのうえで、アプリの外にある利用者のデータに触る窓口には、さらに関門があります。
`ctx.preview.executeJavaScript` には、宣言した機能と、利用者の生成元ごとの同意が要ります
（[プレビューのページで動かすスクリプト](#preview-page-scripts)）。
ファイルへの読み書きも同じ決まりに従います。カタログのプラグインは、生の `window.hermesDesktop` の
ファイルの橋渡しではなく、[`ctx.files`](#plugin-files) を通して読み書きしてください。`ctx.files` は
メインプロセスで強制されるので、それを使うプラグイン（や、そのプラグインが扱う信用できない文字列、
たとえばモデルが出したメモの名前）は、利用者が許可したフォルダーの外に出られません。生の橋渡しには
その制限がないので、カタログの審査では `ctx.files` を求めます。将来、遠隔の出どころへの窓口を作るなら、その前に本物の境界（iframe や worker、
CSP、権限の制御）が必要です。この経路を信頼の境界として扱わないでください。

## つまずきやすいところ {#pitfalls}

- **ディスク型のプラグインでは JSX は解釈できません。** ファイルはコンパイルせずに読み込まれるので、
  JSX の構文ではなく `jsx()` /
  `jsxs()`（または `React.createElement`）を使ってください。（同梱のプラグインはビルドされるので、
  そちらでは JSX で構いません。）
- **解決できる指定子は 3 つだけです。** `@hermes/plugin-sdk`、`react`、
  `react/jsx-runtime` です。ほかの読み込みは、最初に読み込みエラーとして現れます。
- **色を直接書かないでください**（`#000`、`black`、`rgb(...)`）。背景はそのままにして、
  ほかはすべてテーマの変数（`var(--ui-*)`）を使ってください。
- **読み込んだものだけを使ってください。** 読み込み忘れたコンポーネント（たとえば
  `StatusDot`）は、描画のときに `ReferenceError` になります。`jsx()` の呼び出しに出てくる名前が
  すべて読み込みの行にあるか、二度確かめてください。
- **処理の中では状態をその都度読んでください**（`$atom.get()`）。描画時の値をそのまま
  抱え込んではいけません。連続するイベントで古い値を見てしまいます。購読（`useValue`）は、
  その値を描画する末端だけで行います。
- **canvas のペインは、入れ物に追随させてください。** `ResizeObserver` で監視して canvas の
  大きさを変えます（CSS だけでなく width と height の属性も）。ペインは頻繁に大きさが変わります。
- **`host.request` を数秒より短い間隔で繰り返さないでください。** `host.onEvent` や
  `ctx.socket` を優先し、重複の除去は React Query に任せます。
- **裸のグローバルは追跡されません。** `window.setInterval`、`window.addEventListener`、
  自分で足した `<style>` などをホストは見ていないので、無効にしても、その場で入れ替えても
  残り続けます（ES のモジュールは取り外せないので、編集を繰り返すと生きた複製が積み上がります）。
  `ctx.setTimeout` / `ctx.setInterval` / `ctx.addEventListener` を使い、それ以外は
  `ctx.onDispose` につないでください。モジュールの範囲の状態は、自分で戻す責任があります。
- **モジュールの評価には 10 秒の期限があります。** 決着しないトップレベルの `await`
  （立ち上がっていないゲートウェイを待つなど）は、プラグインの走査を止める代わりに `import timed
  out` として読み込みに失敗します。待つ処理は `register()` の中で行ってください。
- **1 つの id につき 1 つのファイル。** 同じ `id` を export するフォルダーが 2 つある場合
  （単体で入れたものと、一体型のパッケージの複製が並んでいる場合など）、フォルダー名の順で先勝ちに
  なり、あとのほうは Capabilities ▸ Plugins の自分の行に `duplicate id` と表示されます。
- **`ctx.socket` は OAuth の遠隔環境では何もしません。** 常に定期取得の代替を用意してください。

## 早見表 {#reference}

### SDK が公開するもの一覧 {#sdk-exports-at-a-glance}

| 分類 | 公開されるもの |
|----------|---------|
| ホスト | `host`（`.state.*`、`.settings`、`.notify`、`.notifyError`、`.navigate`、`.onEvent`、`.logs`、`.status`、`.restartGateway`、`.request`、`.composer`、`.spellcheck`、`.sessions`、`.skills`、`.toolsets`、`.profiles`、`.pluginDecisions`） |
| プラグインの取り決め | `HermesPlugin`、`PluginContext`、`PluginContribution`、`PluginStorage`、`PluginFiles`、`PluginFolder`、`PluginFileEntry`、`PluginFilesResult`、`PluginOs`、`PluginPet`、`PetSayOptions`、`PetMessageTone`、`PluginAppActionId`、`PluginAppActionInfo`、`PluginRunActionResult`、`PLUGIN_APP_ACTIONS`、`PluginRestOptions`、`PluginNativeNotificationInput`、`PluginNotificationAction`、`HermesOpenTarget`、`Contribution` |
| 領域の定数 | `PANES_AREA`、`ROUTES_AREA`、`SIDEBAR_NAV_AREA`、`STATUSBAR_AREAS`、`TITLEBAR_AREAS`、`WORKSPACE_PAGE_HEADER_AREA`、`PALETTE_AREA`、`KEYBINDS_AREA`、`THEMES_AREA`、`COMPOSER_AREAS`、`MODEL_MENU_ROW_AREA`、`KANBAN_CARD_AREAS`、`SESSION_ROW_AREAS`、`SIDEBAR_NAV_PREFS_AREA`、`APPEARANCE_AREAS`、`SETTINGS_PLUGINS_AREA` |
| 領域ごとの中身 | `PluginSettingsPage`、`PluginSettingsSubpage`（と `pluginSettingsHref`）、`RouteContribution`、`SidebarNavContribution`、`StatusbarItem`、`TitlebarTool`、`PaletteContribution`、`KeybindContribution`、`ComposerMiddleware`、`ComposerAttachmentProvider`、`ComposerContextMenuProvider`（と `ComposerContextMenuItem`、`ComposerContextMenuContext`、`ComposerContextMenuAction`）、`SessionRowSlotContribution`、`KanbanCardBadgeContribution`（と `KanbanCard`、`KanbanCardBoard`、`KanbanCardBadge`、`KanbanCardBadgeTone`、`KANBAN_CARD_BADGE_HUES`、`KANBAN_CARD_BADGE_LIMITS`）、`SidebarNavPrefsContribution` |
| React と状態 | `useValue`、`atom`、`computed`、`useQuery`、`useMutation`、`useQueryClient`、`queryClient`、`Contribute`、`WorkspacePageHeaderControl` |
| テーマ | `useTheme`、`requestTheme`、`setAccentOverride`、`$accentOverride`、`retintTheme`、`themeHue`、`DesktopTheme`、`DesktopThemeColors`。さらに OKLCH の計算（`hexToOklch`、`oklchToHex`、`oklchToSrgb255`、`mixOklab`、`maxChroma`、`hueDelta`、`normalizeHex`）と sRGB の測定（`contrastRatio` は `number | null` で、解析できない入力では null、それに `readableOn`） |
| UI キット | `Button`、`Input`、`Textarea`、`Select*`、`Switch`、`Checkbox`、`SegmentedControl`、`Tabs*`、`Dialog*`、`ConfirmDialog`、`DropdownMenu*`、`ContextMenu*`、`Popover*`、`Tip`/`Tooltip*`、`Badge`、`Kbd`/`KbdGroup`、`SearchField`、`ScrollArea`、`Separator`、`Skeleton`、`GlyphSpinner`、`Loader`、`EmptyState`、`ErrorState`、`CopyButton`、`StatusDot`、`LogView`、`Codicon`、`DecodeText`、`SandboxedFrame` |
| 補助 | `cn`、`icons`、`haptic`、`useActiveComposerClaim`（`ComposerFeature` / `ComposerInsertMode` の型を含む）、`useSurfaceDictation`、`DictationStrip`、`OVERLAY_SURFACE_SELECTOR`、`isEditableTarget`、`isImeComposing`、`useI18n`（文字列と、言語設定の `isLoadingConfig` / `configLoadError`）、`useI18nConfigStatus`（この 2 つの状態の項目だけ）、`profileColor`、`profileColorSoft`、`relativeTime`、`fmtDateTime`、`fmtDayTime`、`coarseElapsed`、`evaluateRuntimeReadiness`、`catalogProviderMatches`、`PROFILE_ID_ARG_RE`（プロファイル ID の書式） |

いつでも最新の正式な一覧は `apps/desktop/src/sdk/index.ts` です。

### エージェント向け: `hermes-desktop-plugins` スキル {#agents-the-hermes-desktop-plugins-skill}

エージェントがデスクトップのプラグインを書くときは、同梱の
**`hermes-desktop-plugins`** スキルを読み込ませてください。このページと同じ内容を、エージェントが
使いやすい形で持っていて、そのまま写せる `templates/plugin.js` も付いています。このページは
人間の開発者向けの説明で、スキルのほうは実作業の確認表です。

## 困ったときは {#troubleshooting}

**プラグインが現れない。** ファイルが
`$HERMES_HOME/desktop-plugins/<id>/plugin.js` にあり、フォルダー名が export した
`id` と一致しているか確かめてください。⌘K → **Reload desktop plugins** を実行します。失敗を
知らせるトーストが出ていないかアプリを確認し、`hermes logs gui -f` でログを追ってください。

**読み込みで「unsupported import」と出る。** ディスク型のプラグインが読み込めるのは
`@hermes/plugin-sdk`、`react`、`react/jsx-runtime` だけです。ほかの読み込みを消してください。

**`jsx` の要素が何も出ない、または `ReferenceError` になる。** `jsx()` の呼び出しで使っている名前が
読み込まれていません。読み込みの行に足してください。

**`ctx.rest` が 404 を返す。** バックエンドが載っていません。
`~/.hermes/plugins/<id>/dashboard/manifest.json` に `"api": "plugin_api.py"` があるか、
そのプラグインが `config.yaml` の `plugins.enabled` にあるかを確かめて、ゲートウェイを
再起動してください（バックエンドの経路は起動時に載ります）。`~/.hermes/logs/errors.log` に
`Failed to load plugin <id> API routes` が出ていないか追ってください。

**`ctx.socket` がまったく動かない。** OAuth の遠隔環境では、設計どおり何もしません。定期取得の
代替を使ってください。そうでなければ、バックエンドが自分の名前空間に対応する
`@router.websocket(...)` の経路を出しているか確かめてください。

**テーマを切り替えると色がおかしい。** 色を直接書いています。
`var(--ui-*)` のテーマの変数に置き換えてください。
