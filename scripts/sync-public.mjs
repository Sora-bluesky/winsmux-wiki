import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// データ駆動ページの raw md を先に生成してから src/raw を配る
await import('./gen-raw-data.mjs');

const root = fileURLToPath(new URL('..', import.meta.url));
const srcDir = join(root, 'src/raw');
const destDir = join(root, 'public/hermes/raw');
const zennLinks = JSON.parse(await readFile(join(root, 'data/wiki/zenn-links.json'), 'utf8'));

await mkdir(destDir, { recursive: true });

async function listMd(dir, prefix = '') {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...(await listMd(join(dir, entry.name), rel)));
    else if (entry.name.endsWith('.md')) out.push(rel);
  }
  return out.sort();
}

const files = await listMd(srcDir);
const copied = [];

for (const file of files) {
  const src = await readFile(join(srcDir, file), 'utf8');
  let content = src;
  if (file.startsWith('docs/') && src.startsWith('---\n')) {
    const frontmatter = src.slice(4).split('\n---', 1)[0];
    if (!/^license:/m.test(frontmatter)) {
      content = '---\nlicense: "MIT. Translation of the Hermes Agent documentation, Copyright (c) 2025 Nous Research. See https://wiki.winsmux.dev/hermes/licenses.txt"\n' + src.slice(4);
    }
  }
  await mkdir(join(destDir, file, '..'), { recursive: true });
  await writeFile(join(destDir, file), content.endsWith('\n') ? content : content + '\n');
  copied.push(file);
}

const site = 'https://wiki.winsmux.dev';
const catalog = [
  ['/hermes/', '入口'],
  ['/hermes/docs/getting-started/quickstart/', 'インストールする'],
  ['/hermes/docs/user-guide/messaging/line/', 'LINE'],
  ['/hermes/docs/user-guide/messaging/telegram/', 'Telegram'],
  ['/hermes/', 'すでにインストールしている'],
  ['/hermes/ops/', '運用'],
  ['/hermes/trust/', 'どこまで任せるか'],
  ['/hermes/guide/', 'Hermes Agentの使い方（よく使う）'],
  ['/hermes/guide/all/', 'すべて（公式全URLの索引）'],
  ['/hermes/guide/skills/', 'skill（公式skillの同期索引）'],
  ['/hermes/guide/dev/', 'developer-guide（公式索引）'],
  ['/hermes/concepts/gateway/', 'Gateway'],
  ['/hermes/concepts/skills/', 'Skills'],
  ['/hermes/concepts/memory/', 'Memory'],
  ['/hermes/concepts/cron/', 'Cron'],
  ['/hermes/concepts/approval/', '承認'],
  ['/hermes/concepts/config/', '設定'],
  ['/hermes/entities/local/', 'ローカル'],
  ['/hermes/entities/docker/', 'Docker'],
  ['/hermes/entities/vps/', 'VPS'],
  ['/hermes/entities/line/', 'LINEから使う'],
  ['/hermes/entities/telegram/', 'Telegramから使う'],
  ['/hermes/entities/nous-portal/', 'Nous Portal'],
  ['/hermes/syntheses/not-a-mirror/', '正本との差分'],
  ['/hermes/models/', 'モデルと料金（Portal 全モデルの一覧・毎日更新）'],
  ['/hermes/updates/', '更新履歴（公式 docs への追随記録）'],
  ['/hermes/howto/', '逆引き（やりたいことから探す索引）'],
  ['/hermes/tips/', 'Hermes Wingtips 日本語版（@witcheer による連載の全回を日本語で）'],
  ['/hermes/workshop/', 'Hermes Workshop 日本語版（Teknium の機器カタログを日本語の 1 行で）'],
  ['/hermes/trouble/', 'トラブル（症状から対処を引く表）'],
  ['/hermes/first/', '初めての方へ（段階式の道筋）'],
  ['/hermes/cost/', '料金と実例（費用構造と価格の実例）'],
  ['/hermes/free/', '無料枠で使う方法（無料モデルの一覧は毎日更新）'],
  ['/hermes/from-claude-code/', 'Claude Code からの乗り換え（概念対応表）'],
  ['/hermes/japanese/', '日本語入力と日本語化の現在地'],
  ['/hermes/community/', 'コミュニティの動き（Discord の週次日本語要約）'],
  ['/hermes/about/', 'このサイトについて（運営者・データの扱い・免責）'],
];

for (const f of copied) {
  if (f.startsWith('docs/')) {
    const id = f.replace(/^docs\//, '').replace(/\.md$/, '').replace(/\/index$/, '');
    catalog.push([`/hermes/docs/${id}/`, `${id}（日本語版）`]);
  }
}

const raws = copied.map((f) => `${site}/hermes/raw/${f.replace(/\\/g, '/')}`);

// 版はトップの原稿 src/raw/index.md の front matter から採る（直書きは日次 sync の版更新に掛からず
// 0.21.0 のまま残った・2026-09-16）。読めなければ版の行を出さない
const indexRaw = await readFile(join(srcDir, 'index.md'), 'utf8');
const hermesVersion = indexRaw.match(/^hermes_version:\s*"?([^"\n]+)"?\s*$/m)?.[1]?.trim() ?? '';
const versionLine = hermesVersion ? `Hermes Agent ${hermesVersion}\n\n` : '';

const llms = `# Hermes Agent Wiki（非公式・日本語）

> 公式 docs の Quickstart / Installation / Messaging の順を日本語にしたもの。独自手順は作らない。正本: https://hermes-agent.nousresearch.com/docs/

${versionLine}## ページ

${catalog.map(([path, label]) => `- [${label}](${site}${path})`).join('\n')}
- [Hermes Agent完全構築ガイド（管理人そらの Zenn 連載・VPS で実際に動かした手順と画面）](${zennLinks.hub.url})

## 今週の更新（エージェント向け）

- https://wiki.winsmux.dev/hermes/raw/updates-weekly.md

## 生 Markdown

${raws.map((url) => `- ${url}`).join('\n')}

## 正本

- https://hermes-agent.nousresearch.com/docs/
- https://hermes-agent.nousresearch.com/docs/getting-started/quickstart
- https://hermes-agent.nousresearch.com/docs/getting-started/installation
- https://hermes-agent.nousresearch.com/docs/integrations/nous-portal
- https://hermes-agent.nousresearch.com/docs/user-guide/messaging/
- https://hermes-agent.nousresearch.com/docs/user-guide/messaging/line
- https://hermes-agent.nousresearch.com/docs/user-guide/messaging/telegram
- https://hermes-agent.nousresearch.com/docs/llms.txt

## ライセンス

- 公式ドキュメントの翻訳部分: Copyright (c) 2025 Nous Research（MIT License）
- サイト独自の部分: Copyright (c) 2026 Sora-bluesky（MIT License）
- 全文: https://wiki.winsmux.dev/hermes/licenses.txt
`;

await mkdir(join(root, 'public/hermes'), { recursive: true });
await writeFile(join(root, 'public/hermes/llms.txt'), llms);

const robots = `User-agent: *
Allow: /

Sitemap: ${site}/sitemap-index.xml
Sitemap: ${site}/sitemap-docs.xml
`;
// sitemap-docs.xml は一時的（astro.config.mjs の docs-noindex-sitemap）。消すときはこの行も消す
await writeFile(join(root, 'public/robots.txt'), robots);

console.log(`synced ${copied.length} raw files + llms.txt`);
