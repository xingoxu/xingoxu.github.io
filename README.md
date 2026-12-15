# xingo's blog

[![Build Status](https://github.com/xingoxu/xingoxu.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/xingoxu/xingoxu.github.io/actions/workflows/deploy.yml)

## before run or deploy

```bash
npm install
```

## build

```bash
npm run build
```

## validation

Use Node 24 (the CI version is pinned in `package.json`) and install the locked dependencies:

```bash
npm ci
npm run verify
```

This runs type checks, language-switching tests, the production build, and checks for missing assets,
Svelte hydration markers, RSS, and both search indexes. CI runs the same checks before deployment.

To compare an upgrade with a saved production build, preserve the old `dist` directory and run:

```bash
node scripts/verify-build.mjs /path/to/previous/dist
```

The comparison checks every HTML route, page text, link order, image URL, heading anchor, and code block.

Styling uses Tailwind CSS 4 and targets Safari 16.4+, Chrome 111+, and Firefox 128+.

## dev / preview

```bash
npm run dev
npm run preview
```

## deploy

Hey! Just push it to the source branch and CI will do it for us.
