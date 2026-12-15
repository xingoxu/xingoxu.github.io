import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  existsSync,
  readFileSync,
  readdirSync,
} from 'node:fs';
import path from 'node:path';
import { parse } from 'parse5';

const root = path.resolve('dist');
const baseline =
  process.argv[2] &&
  path.resolve(process.argv[2]);

function files(dir, prefix = '') {
  return readdirSync(dir, {
    withFileTypes: true,
  }).flatMap(entry => {
    const relative = path.join(
      prefix,
      entry.name,
    );
    return entry.isDirectory()
      ? files(
          path.join(dir, entry.name),
          relative,
        )
      : [relative];
  });
}

function nodes(node) {
  return [
    node,
    ...(node.childNodes || []).flatMap(nodes),
  ];
}

function attr(node, name) {
  return node?.attrs?.find(
    attribute => attribute.name === name,
  )?.value;
}

function text(node, separator = '') {
  if (
    ['script', 'style', '#comment'].includes(
      node.nodeName,
    )
  )
    return '';
  if (node.nodeName === '#text')
    return node.value;
  // Token boundaries may change while the actual code remains identical.
  if (separator && node.tagName === 'code')
    return text(node);
  const values = (node.childNodes || []).map(
    child => text(child, separator),
  );
  return (
    separator
      ? values.filter(value => value.trim())
      : values
  ).join(separator);
}

function digest(value) {
  return createHash('sha256')
    .update(JSON.stringify(value))
    .digest('hex');
}

function signature(html) {
  const tree = parse(html);
  const all = nodes(tree);
  const main = all.find(
    node => attr(node, 'id') === 'swup',
  );
  return {
    title: text(
      all.find(
        node => node.tagName === 'title',
      ) || tree,
    ).trim(),
    lang: attr(
      all.find(node => node.tagName === 'html'),
      'lang',
    ),
    content: main
      ? digest(
          text(main, ' ')
            .replace(/\s+/g, ' ')
            .trim(),
        )
      : null,
    links: digest(
      all
        .filter(node => node.tagName === 'a')
        .map(node => attr(node, 'href')),
    ),
    images: digest(
      all
        .filter(node => node.tagName === 'img')
        .map(node => attr(node, 'src')),
    ),
    headings: digest(
      all
        .filter(node =>
          /^h[1-6]$/.test(node.tagName),
        )
        .map(node => attr(node, 'id')),
    ),
    code: digest(
      all
        .filter(node => node.tagName === 'pre')
        .map(node => text(node).trimEnd()),
    ),
  };
}

for (const required of [
  'index.html',
  'ja/index.html',
  'about/index.html',
  'archive/index.html',
  '404.html',
  'rss.xml',
  'robots.txt',
  'sitemap-index.xml',
  'pagefind/pagefind.js',
]) {
  assert(
    existsSync(path.join(root, required)),
    `Missing generated file: ${required}`,
  );
}

const htmlFiles = files(root)
  .filter(file => file.endsWith('.html'))
  .sort();
let islandCount = 0;
for (const file of htmlFiles) {
  const all = nodes(
    parse(
      readFileSync(path.join(root, file), 'utf8'),
    ),
  );
  for (const node of all) {
    if (
      node.tagName === 'astro-island' &&
      attr(node, 'client') !== 'only'
    ) {
      islandCount++;
      // HTML minification must not strip Svelte's hydration markers.
      assert(
        nodes(node).some(
          child =>
            child.nodeName === '#comment' &&
            child.data === '[',
        ),
        `${file}: Svelte hydration markers were removed`,
      );
    }
    const asset =
      node.tagName === 'script'
        ? attr(node, 'src')
        : node.tagName === 'link'
          ? attr(node, 'href')
          : node.tagName === 'astro-island'
            ? attr(node, 'component-url')
            : null;
    if (asset?.startsWith('/_astro/')) {
      assert(
        existsSync(
          path.join(
            root,
            decodeURI(asset.split('?')[0]),
          ),
        ),
        `${file}: Missing asset ${asset}`,
      );
    }
  }
}
assert(
  islandCount > 0,
  'No server-rendered Svelte components found',
);
assert(
  readFileSync(
    path.join(root, 'rss.xml'),
    'utf8',
  ).includes('<item>'),
  'RSS is empty',
);
const search = JSON.parse(
  readFileSync(
    path.join(
      root,
      'pagefind/pagefind-entry.json',
    ),
    'utf8',
  ),
);
assert(
  search.languages.ja &&
    search.languages['zh-cn'],
  'Missing Japanese or Chinese search index',
);

if (baseline) {
  const previous = files(baseline)
    .filter(file => file.endsWith('.html'))
    .sort();
  assert.deepEqual(
    htmlFiles,
    previous,
    'Generated page routes changed',
  );
  const differences = [];
  for (const file of htmlFiles) {
    const before = signature(
      readFileSync(
        path.join(baseline, file),
        'utf8',
      ),
    );
    const after = signature(
      readFileSync(path.join(root, file), 'utf8'),
    );
    for (const key of Object.keys(before)) {
      if (before[key] !== after[key])
        differences.push(`${file}: ${key}`);
    }
  }
  assert.deepEqual(
    differences,
    [],
    'Page content changed compared with the baseline',
  );
  console.log(
    `Baseline matches: ${htmlFiles.length} HTML files, content, links, images, headings and code.`,
  );
}

console.log(
  `Build verified: ${htmlFiles.length} HTML files, ${islandCount} Svelte islands, RSS and bilingual search.`,
);
