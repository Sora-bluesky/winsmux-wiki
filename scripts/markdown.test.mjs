import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderMarkdown } from '../src/lib/markdown.ts';

test('4 連のコードフェンスは同じ長さ以上でだけ閉じ、後ろの本文を巻き込まない', () => {
  const html = renderMarkdown('````md\n```sh\nls\n```\n## inside\n````\n\n## After {#after}\n');
  assert.equal(html.match(/<pre>/g).length, 1);
  assert.match(html, /<h2 id="after">After<\/h2>/);
  assert.doesNotMatch(html, /<h2[^>]*>inside/);
});
