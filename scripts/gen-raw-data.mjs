// データ駆動ページ（models / free / howto / tips / workshop / trouble / community / updates）の raw Markdown を
// 画面と同じ JSON から生成する。sync-public.mjs の先頭で import され、build のたびに追随する。
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = 'https://wiki.winsmux.dev';

const readJson = async (rel) => JSON.parse(await readFile(join(root, rel), 'utf8'));
const write = (name, body) => writeFile(join(root, 'src/raw', name), body.endsWith('\n') ? body : body + '\n');

const front = (title, description, page) => `---
title: "${title}"
description: "${description}"
raw: /hermes/raw/${page}
---

`;

const abs = (u) => (u.startsWith('/') ? site + u : u);
const linkList = (links) => (links || []).map((l) => `[${l.title}](${abs(l.url)})`).join(' / ');

// 表のセルに置く素の文字列。改行と表の区切りを無害化する（コードスパン用）
const mdCell = (value) =>
  String(value)
    .replace(/\r?\n/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|');

// 上流のモデル名など、地の文に置く文字列。HTML として解釈されないよう実体にする
// （Markdown を無害化せずに描画する側で <img onerror> が動くのを防ぐ・Codex 指摘 2026-09-15）
const mdText = (value) =>
  mdCell(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const inlineCode = (value) => {
  const text = mdCell(value);
  const runs = text.match(/`+/g) ?? [];
  const longest = runs.reduce((max, run) => Math.max(max, run.length), 0);
  const delimiter = '`'.repeat(longest + 1);
  // 先頭か末尾が backtick だと区切りと結合してスパンが壊れる。CommonMark は両端の 1 空白を
  // 剥がすので、その場合だけ両側に空白を置く（Codex 指摘 2026-09-15）
  const pad = text.startsWith('`') || text.endsWith('`') ? ' ' : '';
  return `${delimiter}${pad}${text}${pad}${delimiter}`;
};

// ISO 週キー（digests のキーと揃える）
function weekOf(date) {
  const d = new Date(date + 'T00:00:00Z');
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((d.getTime() - jan4.getTime()) / 86400000 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

// models
{
  const c = await readJson('data/portal-models.json');
  const money = (v) => (v == null ? '-' : `$${v}`);
  const rows = c.models.map((m) =>
    `| ${m.name} \`${m.id}\` | ${m.type} | ${m.ctx ? Math.round(m.ctx / 1000) + 'K' : '-'} | 入 ${money(m.inPerM)} / 出 ${money(m.outPerM)} | 入 ${money(m.listInPerM)} / 出 ${money(m.listOutPerM)} | ${m.free ? '無料' : m.discount ? m.discount + '%' : '-'} |`,
  );
  const body =
    front('モデルと料金', `Nous Portal で使える全 ${c.count} モデルの価格一覧（100万トークンあたりの米ドル）`, 'models.md') +
    `# モデルと料金

Nous Portal で使える全 ${c.count} モデル（TEXT ${c.counts.text} / EMBEDDINGS ${c.counts.embeddings} / OTHER ${c.counts.other}）。価格は 100万トークンあたりの米ドル。取得日 ${c.fetchedAt.slice(0, 10)}。正本: https://portal.nousresearch.com/models

| モデル | 種別 | コンテキスト | Portal 価格（/1M） | 定価（/1M） | 割引 |
|---|---|---|---|---|---|
${rows.join('\n')}
`;
  await write('models.md', body);
}

// free
{
  const catalog = await readJson('data/free-models.json');
  const notes = await readJson('data/free-notes.json');

  const INTRO = [
    'クラウドのモデル利用料が無料になる代表的な経路を、Hermes DesktopとCLI向けにまとめます。',
    '無料モデルの一覧は公開APIから毎日更新し、経路の説明には確認日を付けています。',
    '無料になるのはモデル利用料です。Tool Gatewayの検索・画像・音声などは別料金になる場合があります。',
  ];

  const REPRESENTATIVE =
    'ここで扱う経路は代表例です。GroqやCerebrasなど、カスタムエンドポイントの無料枠は、公式資料の対応例とレシピ集で確認してください。';

  const NO_CATALOG =
    'このページでは、Google AI Studioのモデル一覧を自動取得していません。対象モデルと条件は公式の料金ページで確認してください。';

  const WARNINGS = [
    'Hermesはコンテキスト長が分からないモデルに256Kの既定値を当てて処理します。この一覧では推定せず「未確認」と表示します。',
    '無料モデルや無料の提供は予告なく入れ替わります。',
    'Tool Gatewayの検索・画像・音声など、モデル以外の機能は別料金になる場合があります。',
    'Hermesのモデル選択では、ツール非対応モデルを一覧から除く処理はOpenRouterにだけあります。このページはAPIにある無料モデルを掲載し、条件判定を別列で示します。',
  ];

  const METADATA_SOURCE =
    'https://github.com/NousResearch/hermes-agent/blob/59c20a51aa/agent/model_metadata.py';

  const fmtCtx = (value) =>
    value === null ? '未確認' : new Intl.NumberFormat('ja-JP').format(value);

  const toolsText = (value) => {
    if (value === true) return '対応の記載あり';
    if (value === false) return '対応の記載なし';
    return '未確認';
  };

  const criteriaText = (model) => {
    if (model.criteria === true) return '条件を満たす（動作未確認）';
    if (model.criteria === null) return '判定できない';
    const reason = model.criteriaReason === 'tools' ? 'ツール呼び出し' : 'コンテキスト上限';
    return `条件を満たさない（${reason}）`;
  };

  const freeBasisText = (value) =>
    value === 'pricing'
      ? '入力・出力の基本単価0（取得時点）'
      : '提供元の無料表記。料金未確認';

  const expiresText = (value) => {
    if (value === null) return '終了日未記載';
    if (value < catalog.generatedAt) return '掲載期限経過。利用可否未確認';
    return `提供終了予定: ${value}`;
  };

  const sourceStatus = (source) => {
    if (source.ok) return `最終取得: ${source.fetchedAt}`;
    if (source.fetchedAt !== null) {
      return `更新失敗。${source.fetchedAt}取得の情報を表示`;
    }
    return '取得できませんでした。現在の一覧は未確認';
  };

  const sourceFor = (key) => (key === 'gemini' ? null : catalog.sources[key] ?? null);

  const setupLinks = (route) =>
    route.officialSetup
      .map((item) => `[${mdText(item.label)}](${abs(item.url)})`)
      .join(' / ');

  const comparisonRows = notes.routes.map(
    (route) =>
      `| ${mdText(route.title)} | ${mdText(route.signup)} | ${mdText(route.freeScope)} | ${mdText(route.conditions)} | ${setupLinks(route)} | ${mdText(route.checkedAt)} |`,
  );

  const modelTable = (source) => {
    if (source.models.length === 0) return '';

    const rows = source.models.map((model) => {
      const label = model.name ?? model.id;
      const modelCell = `**${mdText(label)}**<br>${inlineCode(model.id)}<br>${mdText(freeBasisText(model.freeBasis))}`;
      return `| ${modelCell} | ${fmtCtx(model.ctx)} | ${toolsText(model.tools)} | ${criteriaText(model)} | ${expiresText(model.expires)} |`;
    });

    return `| モデル | コンテキスト上限（トークン） | ツール呼び出し（API記載） | 公開仕様の条件判定 | 提供終了予定 |
|---|---:|---|---|---|
${rows.join('\n')}`;
  };

  const routeSections = notes.routes.map((route) => {
    const source = sourceFor(route.key);
    const noteText = route.notes.map((note) => mdText(note)).join('\n\n');

    let automatic = NO_CATALOG;
    if (source !== null) {
      const parts = [sourceStatus(source)];

      if (source.conflicts.length > 0) {
        parts.push(`無料表記と価格が不一致のため除外: ${source.conflicts.map(mdText).join(', ')}`);
      }

      if (source.models.length > 0) {
        parts.push(modelTable(source));
      } else if (source.ok) {
        parts.push('取得時点で条件に合うモデルはありません。');
      }

      automatic = parts.join('\n\n');
    }

    return `## ${mdText(route.title)}

${noteText}

公式の設定手順: ${setupLinks(route)}

${automatic}`;
  });

  const desktopSection =
    typeof notes.desktop?.verifiedAt === 'string'
      ? `

## Desktopの設定

実機確認日: ${mdText(notes.desktop.verifiedAt)}

${notes.desktop.steps.map((step, index) => `${index + 1}. ${mdText(step)}`).join('\n')}`
      : '';

  // 出典は 3 群に分けて名前を付ける（Astro 側 src/pages/hermes/free/index.astro と同じ分類）
  const isCode = (u) => u.startsWith('https://github.com/');
  const routeUrls = [...new Set(notes.routes.flatMap((route) => route.sources))];
  const OFFICIAL_LABELS = {
    'https://portal.nousresearch.com': 'Nous Portal',
    'https://openrouter.ai/docs/api-reference/limits': 'OpenRouter の利用制限',
    'https://hermes-agent.nousresearch.com/docs/integrations/providers': 'Hermes 公式ドキュメント: AI プロバイダーの設定',
    'https://ai.google.dev/gemini-api/docs/pricing': 'Gemini API の料金',
  };
  const DATA_LABELS = {
    nous: 'Nous Portal のモデル一覧 API',
    openrouter: 'OpenRouter のモデル一覧 API',
  };
  const officialPages = routeUrls
    .filter((u) => !isCode(u))
    .map((u) => ({ url: u, label: OFFICIAL_LABELS[u] ?? u.replace(/^https?:\/\//, '') }));
  const dataSources = Object.keys(catalog.sources).map((k) => ({ url: catalog.sources[k].url, label: DATA_LABELS[k] ?? k }));
  const codeSources = [...routeUrls.filter(isCode), METADATA_SOURCE].map((u) => ({
    url: u,
    label: u.replace(/^.*\/blob\/[0-9a-f]+\//, ''),
  }));
  const linkList2 = (items) => items.map((s) => `- [${mdText(s.label)}](${abs(s.url)})`).join('\n');

  const body =
    front(
      '無料枠で使う方法',
      'クラウドのモデル利用料が無料になる代表的な経路と、無料モデルの一覧。DesktopとCLIが対象。',
      'free.md',
    ) +
    `# 無料枠で使う方法

${INTRO.join('\n\n')}

## 経路の比較

| 経路 | 登録・APIキー | 無料になる範囲 | 利用条件 | 公式の設定手順 | 説明の確認日 |
|---|---|---|---|---|---|
${comparisonRows.join('\n')}

キーなしで OpenCode の無料モデル（名前が -free で終わるもの）を使う経路は、Hermes が 2026-09-18 に削除しました。OpenCode Zen の API キーを設定すると Hermes の一覧にも -free のモデルが出ますが、料金と動作はこのページでは確かめていません。 [Hermesでの経路削除](https://github.com/NousResearch/hermes-agent/commit/998f614c7f)

ここで扱う経路は代表例です。GroqやCerebrasなど、カスタムエンドポイントの無料枠は、公式資料の[対応例](${abs('/hermes/docs/integrations/providers/#other-compatible-providers')})と[レシピ集](${abs('/hermes/docs/integrations/providers/#cookbook-together-ai-groq-perplexity')})で確認してください。

${routeSections.join('\n\n')}

## 注意点

${WARNINGS.map((warning) => `- ${warning}`).join('\n')}${desktopSection}

## 正本へのリンク

### 公式ページ

${linkList2(officialPages)}

### 一覧の取得元（毎日取得）

${linkList2(dataSources)}

### 判定の根拠（Hermes のソース、rev ${mdText(notes.hermesRev)}）

${linkList2(codeSources)}
`;

  await write('free.md', body);
}

// howto
{
  const h = await readJson('data/wiki/howto.json');
  const sections = h.categories.map((cat) => {
    const items = h.items
      .filter((i) => i.category === cat)
      .map(
        (i) =>
          `- **${i.want}** — ${i.note}${i.links?.length ? '\n  - ' + linkList(i.links) : ''}` +
          (i.real ? `\n  - そらの実例：${i.real.text}（[${i.real.label}](${i.real.url})）` : ''),
      );
    return `## ${cat}\n\n${items.join('\n')}`;
  });
  const body =
    front('逆引き', `「〜したい」から最短の手順ページへ引く索引（全 ${h.items.length} 項目）`, 'howto.md') +
    `# 逆引き\n\n「〜したい」から最短の手順ページへ。全 ${h.items.length} 項目・${h.categories.length} 分類。サイト上の検索はカタカナ・全角の表記揺れにも対応。\n\n${sections.join('\n\n')}\n`;
  await write('howto.md', body);
}

// tips
{
  const t = await readJson('data/wiki/tips.json');
  const latest = t.items.reduce((a, b) => (b.n > a.n ? b : a));
  const coverage = `#1〜#${latest.n}（${latest.date} まで）`;
  const sections = t.categories.map((cat) => {
    const items = t.items
      .filter((i) => i.category === cat)
      .sort((a, b) => b.n - a.n)
      .map((i) =>
        `- **#${i.n} ${i.title_ja}** — ${i.summary_ja}\n  - 元のポスト: ${i.url}${i.links?.length ? '\n  - 関連: ' + linkList(i.links) : ''}`,
      );
    return `## ${cat}\n\n${items.join('\n')}`;
  });
  const body =
    front(
      'Hermes Wingtips 日本語版',
      `Nous Research の @witcheer による X の連載「Hermes Wingtips」の ${coverage}を日本語で`,
      'tips.md',
    ) +
    `# Hermes Wingtips 日本語版

「Hermes Wingtips」は、Nous Research の [@${t.author}](${t.authorUrl}) による X の連載です。1 回にひとつ、Hermes Agent の機能や設定を紹介しています。このページは ${coverage}の ${t.items.length} 回・${t.categories.length} 分類を収録しています。英語の原文は @${t.author} のサイト [hermes recipes](https://notwitcheer.github.io/hermes-recipes/wingtips/) にもまとまっています。

日本語の文はこのサイトによる要約です。正確な内容は元のポストと公式ドキュメントをご覧ください。

${sections.join('\n\n')}
`;
  await write('tips.md', body);
}

// workshop
{
  const w = await readJson('data/wiki/workshop.json');
  let ja = {};
  try {
    ja = await readJson('data/wiki/workshop.ja.json');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  const source = 'https://teknium.io/hermes-devices/';
  const translated = (map, id) => typeof map?.[id] === 'string' ? map[id].trim() : '';
  const workshopText = (value) =>
    mdText(String(value).replace(/\s+/g, ' ').trim()).replace(/([`*_[\]{}()!])/g, '\\$1');
  const workshopSummary = (value) =>
    value.split(/(`[^`]+`)/g).map((part) =>
      /^`[^`]+`$/.test(part) ? inlineCode(part.slice(1, -1)) : workshopText(part),
    ).join('');

  const itemCount = w.categories.reduce((sum, category) => sum + category.items.length, 0);
  const excludedCount = w.excluded.reduce((sum, category) => sum + category.count, 0);
  const sections = w.categories.map((category) => {
    const label = translated(ja.categories, category.id) || category.name;
    const items = category.items.map((item) => {
      const summary = translated(ja.items, item.id);
      const url = `${source}#${encodeURIComponent(item.id)}`;
      return `- [${workshopText(item.name)}](${url})${summary ? ' — ' + workshopSummary(summary) : ''}${item.price ? '（' + workshopshopPrice(item.price) + '）' : ''}`;
    });
    return `## ${workshopText(label)}\n\n${items.join('\n')}`;
  });

  function workshopshopPrice(price) {
    return workshopText(price);
  }

  const body =
    front(
      'Hermes Workshop 日本語版',
      'Nous Research の Teknium がまとめた、Hermes Agent とつなげる機器のカタログ『The Hermes Workshop』を日本語の 1 行で紹介する索引。',
      'workshop.md',
    ) +
    `# Hermes Workshop 日本語版

「The Hermes Workshop」は、Nous Research の [Teknium](https://x.com/Teknium) がまとめた、Hermes Agent を組み込んだりつないだりできる機器のカタログです。このページでは ${itemCount} 件・${w.categories.length} 分類を日本語の 1 行で紹介し、名前から元のページの各機器の説明へ進めます。

隠し撮り・隠し録音の機器と、侵入検査用の道具（${excludedCount} 件）は、日本の法律に触れる使い方があるため載せていません。[元のページ](${source})で見られます。

Wi-Fi・Bluetooth・LoRa などの電波を出す機器を日本で使うには、技適マークが必要です。総務省の[技適マークの Q&A](https://www.tele.soumu.go.jp/j/adm/monitoring/summary/qa/giteki_mark/)をご覧ください。

日本語の文はこのサイトによる要約です。価格や仕様は元のページとメーカーの情報をご覧ください。

${sections.join('\n\n')}

元のページの確認日: ${workshopText(w.fetchedAt)}
`;

  await write('workshop.md', body);
}

// trouble
{
  const t = await readJson('data/wiki/trouble.json');
  const sections = t.categories.map((cat) => {
    const items = t.items
      .filter((i) => i.category === cat)
      .map((i) => `### ${i.symptom}\n\n- 原因: ${i.cause}\n- 対処: ${i.fix}${i.links?.length ? '\n- 関連: ' + linkList(i.links) : ''}`);
    return `## ${cat}\n\n${items.join('\n\n')}`;
  });
  const body =
    front('トラブル', `症状から原因と対処を引く表（全 ${t.items.length} 項目）`, 'trouble.md') +
    `# トラブル\n\n症状から原因と対処を引く表。全 ${t.items.length} 項目・${t.categories.length} 分類。推測の対処は載せず、全項目が公式ドキュメントの記述に対応。\n\n${sections.join('\n\n')}\n`;
  await write('trouble.md', body);
}

// community
{
  const c = await readJson('data/wiki/community.json');
  const weeks = c.weeks.map((w) => {
    const topics = w.topics.map((tp) => `### ${tp.channel}\n\n${tp.summary}`);
    return `## ${w.week}（${w.range}）\n\n${topics.join('\n\n')}`;
  });
  const body =
    front('コミュニティの動き', '公式 Discord の開発チャンネルの話題の週次日本語要約', 'community.md') +
    `# コミュニティの動き\n\n公式 Discord の開発チャンネルの話題を週ごとに日本語で要約。出典: ${c.source}\n\n${weeks.join('\n\n')}\n`;
  await write('community.md', body);
}

// updates
{
  const u = await readJson('data/wiki-updates.json');
  const entries = u.entries.map((e) => {
    const pages = e.pages.map((p) => `- [${p.title}](${abs(p.url)})`);
    return `## ${e.date}\n\n${pages.join('\n')}`;
  });
  const digests = Object.entries(u.digests || {}).map(([wk, text]) => `## 週次まとめ ${wk}\n\n${text}`);
  const body =
    front('更新履歴', '公式 docs への追随記録（日次の再翻訳ページ一覧と週次まとめ）', 'updates.md') +
    `# 更新履歴\n\n公式 docs への追随記録。\n\n${entries.join('\n\n')}\n\n${digests.join('\n\n')}\n`;
  await write('updates.md', body);

  // generatedAt と各 entry の date は、JST の暦日を YYYY-MM-DD で表したもの。
  const [year, month, day] = u.generatedAt.split('-').map(Number);
  const windowStart = new Date(Date.UTC(year, month - 1, day - 6)).toISOString().slice(0, 10);
  const recentEntries = u.entries
    .filter((e) => e.date >= windowStart && e.date <= u.generatedAt)
    .sort((a, b) => b.date.localeCompare(a.date));

  const seenUrls = new Set();
  const weeklyPages = [];
  for (const e of recentEntries) {
    for (const p of e.pages) {
      if (seenUrls.has(p.url)) continue;
      seenUrls.add(p.url);
      weeklyPages.push(`- ${e.date} [${p.title}](${abs(p.url)})`);
    }
  }

  const changedPages = weeklyPages.length
    ? weeklyPages.join('\n')
    : 'この期間に変わったページはありません。';

  const digestMap = u.digests || {};
  const currentWeek = weekOf(u.generatedAt);
  let digestEntry = null;
  if (Object.prototype.hasOwnProperty.call(digestMap, currentWeek)) {
    digestEntry = [currentWeek, digestMap[currentWeek]];
  } else {
    digestEntry =
      Object.entries(digestMap)
        .filter(
          ([week]) =>
            /^\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3])$/.test(week) &&
            week <= currentWeek,
        )
        .sort(([a], [b]) => b.localeCompare(a))[0] || null;
  }

  const digestSection = digestEntry
    ? `\n\n## 週次まとめ\n\n対象週: ${digestEntry[0]}\n\n${digestEntry[1]}`
    : '';

  const agentPrompt =
    'https://wiki.winsmux.dev/hermes/raw/updates-weekly.md を読んで、私の設定と使い方に関係のある更新だけを 3 行以内で教えて。関係が無ければ「無し」と答えて。';

  const weeklyBody =
    front(
      '今週の更新',
      '直近 7 日に変わったページの一覧。あなたの Hermes に読ませる用',
      'updates-weekly.md',
    ) +
    `# 今週の更新（Hermes Agent Wiki）

生成日 = ${u.generatedAt}、対象期間 = ${windowStart} 〜 ${u.generatedAt}（JST）

## あなたの Hermes への頼み方

\`\`\`
${agentPrompt}
\`\`\`

## 変わったページ

${changedPages}${digestSection}

## 正本

- https://wiki.winsmux.dev/hermes/updates/
- https://github.com/NousResearch/hermes-agent/commits/main/apps/docs/content/en
`;
  await write('updates-weekly.md', weeklyBody);
}

console.log('gen-raw-data: wrote models.md free.md howto.md tips.md workshop.md trouble.md community.md updates.md updates-weekly.md');
