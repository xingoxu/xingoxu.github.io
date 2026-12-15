import assert from 'node:assert/strict';
import test from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import directive from 'remark-directive';
import {
  parseDirectiveNode,
  restoreLegacyDirectiveText,
} from '../src/plugins/remark-directive-rehype.js';
import { remarkReadingTime } from '../src/plugins/remark-reading-time.mjs';

const markdown = await createMarkdownProcessor({
  remarkPlugins: [
    directive,
    restoreLegacyDirectiveText,
    remarkReadingTime,
    parseDirectiveNode,
  ],
});

test('old emoticons remain readable and are included in reading-time metadata', async () => {
  const result = await markdown.render(
    '_(:3」∠)_ _(:з」∠)_',
  );
  assert.equal(
    result.code,
    '<p><em>(:3」∠)</em> <em>(:з」∠)</em></p>',
  );
  assert.equal(
    result.metadata.frontmatter.words,
    2,
  );
});

test('ordinary colon text is preserved when it is not a supported directive name', async () => {
  const result = await markdown.render(
    '设置 display:block的时候，保留 :2020 和 :中文。',
  );
  assert.match(
    result.code,
    /display:block的时候/,
  );
  assert.match(result.code, /:2020/);
  assert.match(result.code, /:中文/);
});

test('existing note directives still render as custom components', async () => {
  const result = await markdown.render(
    ':::note[Example]\nHello\n:::',
  );
  assert.match(
    result.code,
    /<note has-directive-label="">/,
  );
  assert.match(result.code, /<p>Hello<\/p>/);
});
