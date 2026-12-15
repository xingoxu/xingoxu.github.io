import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAstroProps } from '../src/utils/change-language.ts';

test('language switching revives nested Astro menu props without losing false, zero or null', () => {
  const encoded = {
    menus: [
      1,
      [
        [
          0,
          {
            lang: [0, 'zh_cn'],
            text: [0, '简体中文'],
            isCurrentLanguage: [0, false],
          },
        ],
        [
          0,
          {
            lang: [0, 'ja'],
            text: [0, '日本語'],
            isCurrentLanguage: [0, true],
          },
        ],
      ],
    ],
    options: [
      0,
      {
        enabled: [0, false],
        count: [0, 0],
        empty: [0, null],
        values: [1, []],
      },
    ],
  };
  assert.deepEqual(
    parseAstroProps(JSON.stringify(encoded)),
    {
      menus: [
        {
          lang: 'zh_cn',
          text: '简体中文',
          isCurrentLanguage: false,
        },
        {
          lang: 'ja',
          text: '日本語',
          isCurrentLanguage: true,
        },
      ],
      options: {
        enabled: false,
        count: 0,
        empty: null,
        values: [],
      },
    },
  );
});

test('theme and display labels retain Unicode after navigation', () => {
  assert.deepEqual(
    parseAstroProps(
      JSON.stringify({
        text: [
          0,
          {
            darkMode: [0, 'ダーク'],
            themeColor: [0, '主题色'],
            lightMode: [0, ''],
          },
        ],
      }),
    ),
    {
      text: {
        darkMode: 'ダーク',
        themeColor: '主题色',
        lightMode: '',
      },
    },
  );
});
