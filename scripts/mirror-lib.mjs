// 上流 docs の置き場所・記法の変換・mirror-state の突き合わせ。
// 上流がまた移動したら、直すのは UPSTREAM_DOCS だけ（JSX 由来のファイルは各スクリプトの定数）。
import { execFileSync } from 'node:child_process';
import { posix } from 'node:path';

const upstreamDir =
  process.env.HERMES_UPSTREAM_DIR ?? 'C:/Users/sorab/Documents/Projects/oss/hermes-agent';
export const REF = 'upstream/main';
export const UPSTREAM_DOCS = 'apps/docs/content/en/';
export const OFFICIAL = 'https://hermes-agent.nousresearch.com';

export function git(...args) {
  return execFileSync('git', ['-C', upstreamDir, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}

// sha -> 本文。ページごとに git を起動すると Windows では数分かかるので 1 回で読む。
export function readBlobs(shas) {
  const out = execFileSync('git', ['-C', upstreamDir, 'cat-file', '--batch'], {
    input: [...new Set(shas)].join('\n') + '\n',
    maxBuffer: 256 * 1024 * 1024,
  });
  const blobs = new Map();
  for (let at = 0; at < out.length; ) {
    const eol = out.indexOf(10, at);
    const [sha, type, size] = out.toString('utf8', at, eol).split(' ');
    if (type !== 'blob') throw new Error(`git cat-file: ${sha} ${type}`);
    const end = eol + 1 + Number(size);
    blobs.set(sha, out.toString('utf8', eol + 1, end));
    at = end + 1;
  }
  return blobs;
}

export const docId = (rel) => rel.replace(/\.mdx?$/, '');

// the docs site serves apps/docs/public/ under /docs; some pages write /img/..., others /docs/img/...
const siteUrl = (path) => `${OFFICIAL}${path.replace(/^\/img\//, '/docs/img/')}`;

// same slug as upstream (github-slugger): keep `_`, one hyphen per space, so `A — B` becomes `a--b`
function anchorSlug(text) {
  return text
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^\p{L}\p{N}_\s-]/gu, '')
    .trim()
    .replace(/\s/g, '-');
}

export function transform(rel, src) {
  const problems = [];
  let s = src.replace(/\r\n/g, '\n');

  // strip frontmatter; keep title/description for the translator
  let title = '';
  let description = '';
  if (s.startsWith('---')) {
    const end = s.indexOf('\n---', 3);
    const fm = s.slice(4, end);
    title = (fm.match(/^title:\s*(.+)$/m)?.[1] ?? '').replace(/^"|"$/g, '');
    description = (fm.match(/^description:\s*(.+)$/m)?.[1] ?? '').replace(/^"|"$/g, '');
    s = s.slice(end + 4).replace(/^\s*\n/, '');
  }

  s = s.replace(/\{\/\*[\s\S]*?\*\/\}/g, ''); // MDX comments

  // Protect code fences from further transforms
  const fences = [];
  s = s.replace(/^[ \t]*```[\s\S]*?^[ \t]*```[ \t]*$/gm, (block) => {
    fences.push(block);
    return `\u0000FENCE${fences.length - 1}\u0000`;
  });
  // MDX import statements only (outside code fences); prose that wraps onto a line starting with "import" stays
  s = s.replace(/^import\s+(?:[\w*{][^'"\n]*\sfrom\s+)?(['"])[^'"\n]+\1[ \t]*;?[ \t]*$/gm, '');

  // Fumadocs 記法（2026-12-08 に上流が移行）を、訳文と lint が使う従来の形へ戻す。
  // 旧記法の本文はそのまま通るので、同じ関数で新旧を比べられる。
  s = s.replace(/^([ \t]*)<!--[\s\S]*?-->[ \t]*$/gm, '$1'); // whole-line comments; inline `<!--` stays text
  s = s.replace(/^([ \t]*:::[\w-]+)\[(.*)\][ \t]*$/gm, '$1 $2'); // :::tip[Title] -> :::tip Title
  s = s.replace(/^(#{1,6} .*?)[ \t]*\[#([\p{L}\p{N}_-]+)\][ \t]*$/gmu, '$1 {#$2}'); // [#id] -> {#id}

  // YouTube embed wrappers -> plain link line
  s = s.replace(
    /<div[^>]*>\s*<iframe[\s\S]*?src="([^"]+)"[\s\S]*?<\/iframe>\s*<\/div>/g,
    (_, url) => `[YouTube: ${url}](${url})`,
  );
  s = s.replace(/<iframe[\s\S]*?src="([^"]+)"[\s\S]*?<\/iframe>/g, (_, url) => `[YouTube: ${url}](${url})`);
  // self-closing <iframe ... /> (with or without a div wrapper)
  s = s.replace(
    /<div[^>]*>\s*<iframe[\s\S]*?src="([^"]+)"[\s\S]*?\/>\s*<\/div>/g,
    (_, url) => `[YouTube: ${url}](${url})`,
  );
  s = s.replace(/<iframe[\s\S]*?src="([^"]+)"[\s\S]*?\/>/g, (_, url) => `[YouTube: ${url}](${url})`);

  // videos -> plain link line (site-relative media resolves to the official host)
  s = s.replace(/<video[^>]*?src="([^"]+)"[\s\S]*?<\/video>/g, (_, url) => {
    const abs = url.startsWith('/') ? siteUrl(url) : url;
    return `[動画: ${abs}](${abs})`;
  });
  // <img ...> (JSX or HTML, any attribute order) -> markdown image
  s = s.replace(/<img[^>]*>/g, (tag) => {
    const src =
      tag.match(/useBaseUrl\('([^']+)'\)/)?.[1] ?? tag.match(/src="([^"]+)"/)?.[1] ?? null;
    if (!src) return tag; // leave for the fail-loud scan
    const alt = tag.match(/alt="([^"]*)"/)?.[1] ?? '';
    const abs = src.startsWith('/') ? siteUrl(src) : src;
    return `![${alt}](${abs})`;
  });
  // alert divs -> admonitions
  const alertMap = { warning: 'warning', danger: 'danger', info: 'info', success: 'tip', secondary: 'note' };
  s = s.replace(/<div class="alert alert--(\w+)">\s*([\s\S]*?)\s*<\/div>/g, (_, kind, body) => {
    return `:::${alertMap[kind] ?? 'note'}
${body.trim()}
:::`;
  });
  // CTA button: a styled div wrapping one styled <a> -> markdown link
  s = s.replace(/<div[^>]*>\s*<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>\s*<\/div>/g, (_, url, text) => {
    return `[${text.trim()}](${url})`;
  });
  // figure captions -> emphasized text
  s = s.replace(/<p className="docs-figure-caption">([\s\S]*?)<\/p>/g, (_, t) => `*${t.trim()}*`);
  // styled div wrappers left around a converted link -> unwrap
  s = s.replace(/<div[^>]*>\s*(\[[^\]]*\]\([^)]*\))\s*<\/div>/g, '$1');
  s = s.replace(/<div[^>]*>\s*<\/div>/g, '');
  // empty anchor targets (<a id="x"></a>): our renderer escapes raw HTML, so
  // they would show as literal text. Drop them; the page still renders.
  s = s.replace(/<a id="[\w-]+"><\/a>/g, '');

  // Remaining tags: MDX components (Capitalized) and structural HTML we do not
  // render must fail loud. Other lowercase tags are prose placeholders
  // (<profile>, <timestamp>, <service-user>) that render safely as escaped text.
  const structural = /^<\/?(div|span|iframe|video|img|table|thead|tbody|tr|td|th|section|figure|picture|source|script|style|form|input|button|a|p|ul|ol|li|h[1-6])(?![A-Za-z-])/i;
  const component = /^<\/?[A-Z]/;
  // bold-wrapped single tags (**<Step>**) are placeholder text, not markup
  const masked = s.replace(/`[^`\n]*`/g, '').replace(/\*\*<[A-Za-z][^>\n]*>\*\*/g, '');
  for (const m of masked.matchAll(/<[A-Za-z\/][^>\n]*>/g)) {
    // prose placeholders like <Workflow 1> or <Anything ...>: contain a space,
    // carry no attributes (=) and are not self-closing — rendered as text
    if (/^<[^>=\/]+ [^>=\/]*>$/.test(m[0])) continue;
    if ((component.test(m[0]) || structural.test(m[0])) && !m[0].startsWith('<http'))
      problems.push(`unsupported tag: ${m[0].slice(0, 60)}`);
  }

  // Inline code is data: keep it out of link/image URL rewriting.
  const codes = [];
  s = s.replace(/`[^`\n]+`/g, (span) => {
    codes.push(span);
    return `\u0000CODE${codes.length - 1}\u0000`;
  });

  // MDX-escaped angle brackets in prose are literal text, not markup
  // (runs after the inline-code mask so backslashes inside code survive)
  s = s.replace(/\\([<>])/g, '$1');

  // images: /img/... -> official absolute
  s = s.replace(/src="\/img\//g, `src="${OFFICIAL}/docs/img/`);

  // links: resolve relative + root-relative doc links to /hermes/docs/...
  const dir = posix.dirname(rel);
  s = s.replace(/\]\(([^)\s]+)\)/g, (whole, url) => {
    if (/^(https?:|mailto:|#)/.test(url)) return whole;
    if (/^\/(docs\/)?img\//.test(url)) return `](${siteUrl(url)})`;
    let [path, frag] = url.split('#');
    frag = frag ? `#${frag}` : '';
    if (path.startsWith('/docs/')) path = path.slice('/docs/'.length);
    else if (/^\/(getting-started|user-guide|guides|integrations|developer-guide|reference)\//.test(path))
      path = path.slice(1); // docusaurus root-relative doc link
    else if (path.startsWith('/')) return `](${siteUrl(url)})`;
    else path = posix.normalize(posix.join(dir, path));
    path = path.replace(/\.mdx?$/, '').replace(/\/$/, '').replace(/\/index$/, '');
    if (!path || path === '.') return whole;
    return `](/hermes/docs/${path}/${frag})`;
  });

  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, n) => codes[Number(n)]);

  // headings: append stable {#anchor} derived from the English text
  s = s.replace(/^(#{1,4}) (.+)$/gm, (whole, hashes, text) => {
    if (/\{#[^}]+\}\s*$/.test(text)) return whole;
    const slug = anchorSlug(text);
    return slug ? `${hashes} ${text} {#${slug}}` : whole;
  });

  // 上流に frontmatter の title が無いページ（developer-guide/adding-platform-adapters 等 8 本・
  // 2026-09-07 実測）は H1 を題にする。URL パスで埋めると <title> と description がそのまま公開に出る。
  // フェンスを戻す前に取る（コード例の `# example` を題に拾わないため・Codex 指摘）
  if (!title) {
    const h1 = s.match(/^# (.+)$/m)?.[1] ?? '';
    title = h1.replace(/\s*\{#[^}]*\}\s*$/, '').trim();
  }

  s = s.replace(/\u0000FENCE(\d+)\u0000/g, (_, n) => fences[Number(n)]);
  s = s.replace(/\n{3,}/g, '\n\n').trim() + '\n';

  return { title, description, body: s, problems };
}

// 過去 90 回の同期で一度に消えたのは最大 30 本（約 7%）。それを超える減り方は、
// 上流の移動か取得の失敗とみなす（2026-12-08 の移動では全ページが 0 件に見えた）。
const MAX_VANISHED_RATIO = 0.1;

export function assertNotShrunk(files, upstream) {
  const ids = new Set([...upstream.keys()].map(docId));
  const active = Object.keys(files).filter((rel) => files[rel].status !== 'deleted');
  const vanished = active.filter((rel) => !ids.has(docId(rel)));
  if (upstream.size === 0 || vanished.length > active.length * MAX_VANISHED_RATIO) {
    throw new Error(
      `mirror guard: ${vanished.length} of ${active.length} mirrored pages are gone from ${REF}:${UPSTREAM_DOCS} ` +
        `(${upstream.size} pages found) — upstream moved? mirror-state was not changed`,
    );
  }
}

// files を上流の一覧に合わせて書き換える。sameContent(rel, oldBlob, newBlob) は、
// 記法だけの差なら true を返す。戻り値は記法だけの差で訳を据え置いたページ。
export function reconcile(files, upstream, sameContent) {
  assertNotShrunk(files, upstream);
  const byId = new Map(Object.keys(files).map((rel) => [docId(rel), rel]));
  const unchanged = [];
  for (const [rel, blob] of upstream) {
    const prev = byId.get(docId(rel));
    if (prev && prev !== rel) {
      files[rel] = files[prev]; // .md -> .mdx: same page, same URL
      delete files[prev];
    }
    const cur = files[rel];
    if (!cur || cur.status === 'deleted') files[rel] = { blob, status: 'pending' };
    else if (cur.blob !== blob) {
      if (cur.status === 'translated') {
        if (sameContent(rel, cur.blob, blob)) unchanged.push(rel);
        else cur.status = 'stale';
      }
      cur.blob = blob;
    }
  }
  for (const rel of Object.keys(files)) if (!upstream.has(rel)) files[rel].status = 'deleted';
  return unchanged;
}
