import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderMarkdown } from '../src/lib/markdown.ts';

test('4 連のコードフェンスは同じ長さ以上でだけ閉じ、後ろの本文を巻き込まない', () => {
  const html = renderMarkdown('````md\n```sh\nls\n```\n## inside\n````\n\n## After {#after}\n');
  assert.equal(html.match(/<pre>/g).length, 1);
  assert.match(html, /<h2 id="after">After<\/h2>/);
  assert.doesNotMatch(html, /<h2[^>]*>inside/);
});

test('空の <a id> だけを通し、ほかの HTML はエスケープする', () => {
  const html = renderMarkdown('<a id="named-custom_providers"></a>**x** `<a id="code"></a>`\n');
  assert.match(html, /<a id="named-custom_providers"><\/a><strong>x/);
  assert.match(html, /<code>&lt;a id=/);
  for (const bad of ['<a id="x" onclick="y"></a>', '<a href="javascript:1">z</a>', '<a id="x">z</a>', '<a id="x y"></a>', '<script>1</script>'])
    assert.doesNotMatch(renderMarkdown(bad), /<(a|script)\b/, bad);
});
