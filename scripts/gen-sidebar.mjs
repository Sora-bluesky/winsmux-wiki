// Build data/sidebar.json from the upstream Fumadocs meta.json files.
// Untrusted third-party data: unknown entry forms fail loud.
import { writeFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REF, UPSTREAM_DOCS, git, readBlobs } from './mirror-lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

// Japanese category labels. Unmapped labels keep the upstream text (skill
// category slugs stay as-is on purpose).
const LABELS_JA = {
  'Getting Started': '導入',
  'Using Hermes': 'Hermes を使う',
  Secrets: 'シークレット',
  'Egress proxy': 'Egress プロキシ',
  Features: '機能',
  Core: '中核',
  Automation: '自動化',
  'Media & Web': 'メディアと Web',
  Management: '管理',
  Skills: 'skill',
  Bundled: '最初から入っている',
  Optional: 'あとから入れる',
  'Messaging Platforms': 'メッセージング',
  Popular: 'よく使われる',
  'Microsoft 365': 'Microsoft 365',
  'Chinese platforms': '中国系プラットフォーム',
  Other: 'その他',
  Integrations: '連携',
  'Guides & Tutorials': 'ガイド',
  'Developer Guide': '開発者向け',
  Architecture: 'アーキテクチャ',
  Extending: '拡張する',
  Plugins: 'プラグイン',
  Internals: '内部のしくみ',
  'Packaging & Releases': 'パッケージとリリース',
  'Python plugin SDK reference': 'Python プラグイン SDK',
  Reference: '早見表',
  'Command Reference': 'コマンド早見表',
  'Configuration Reference': '設定の早見表',
  'Tools & Skills Reference': 'ツールと skill の早見表',
};

const pages = new Set(); // doc ids
const metas = new Map(); // folder -> meta.json の blob
for (const line of git('ls-tree', '-r', REF, UPSTREAM_DOCS).split('\n')) {
  const m = line.match(/^\d+ blob ([0-9a-f]{40})\t(.+)$/);
  if (!m) continue;
  const rel = m[2].slice(UPSTREAM_DOCS.length);
  if (posix.basename(rel) === 'meta.json') metas.set(posix.dirname(rel), m[1]);
  else if (/\.mdx?$/.test(rel)) pages.add(rel.replace(/\.mdx?$/, ''));
}
const blobs = readBlobs(metas.values());

function folder(dir) {
  const meta = JSON.parse(blobs.get(metas.get(dir)));
  if (typeof meta.title !== 'string') throw new Error(`${dir}/meta.json: title missing`);
  // pages が無いフォルダは、Fumadocs と同じく中身を名前順に全部出す
  const listed =
    meta.pages ??
    [...metas.keys(), ...pages].filter((id) => posix.dirname(id) === dir).map((id) => posix.basename(id)).sort();
  const entries = meta.pagesIndex ? [meta.pagesIndex, ...listed] : listed;
  return {
    label: LABELS_JA[meta.title] ?? meta.title,
    items: entries.map((e) => entry(dir, e)).filter(Boolean),
  };
}

function entry(dir, e) {
  // upstream navbar-hub shortcuts (Marketplace, Compare) are not docs pages; our own hubs are linked elsewhere
  if (/^external:\[/.test(e)) return null;
  const link = e.match(/^\[[^\]]*\]\(\/([^)]+)\)$/)?.[1]; // [Label](/reference/x)
  const id = link ?? posix.join(dir, e); // posix.join also resolves ../x out of a (group) folder
  if (pages.has(id)) return { id };
  if (!link && metas.has(id)) return folder(id);
  throw new Error(`${dir}/meta.json: unsupported entry ${JSON.stringify(e).slice(0, 80)}`);
}

const tree = folder('.').items;

// Flat order for prev/next inside the mirror.
const order = [];
(function walk(nodes) {
  for (const n of nodes) {
    if (n.id) order.push(n.id);
    if (n.items) walk(n.items);
  }
})(tree);

if (order.length < 300) throw new Error(`suspiciously few sidebar ids (${order.length})`);

await writeFile(
  join(root, 'data/sidebar.json'),
  JSON.stringify({ ref: REF, tree, order }, null, 2) + '\n',
);
console.log(`sidebar.json: ${order.length} ids, ${tree.length} top nodes`);
