import { expect, test } from 'vitest'

import { appendOriginalCourseGaps } from '../../../packages/learn/src/host/materials/model/original-course-gaps.ts'
import { readStaticPage } from '../../../packages/learn/src/host/materials/model/read-static-page.ts'
import type { MaterialExtraction } from '../../../packages/learn/src/host/materials/service/material-ports.ts'

const paragraph =
  'A compass helps a walker keep a bearing when the path moves around a hill. The walker can compare that bearing with the next landmark, note the distance, and return to the original route without having to retrace every step in the same order.'

// Saved, owned HTML. The reader receives only these bytes, never permission to navigate.
const page = (body: string, head = '') =>
  `<!doctype html><html><head>${head}</head><body>${body}</body></html>`

test('prefers main, removes page chrome and keeps actual headings and code', () => {
  const html = page(
    `
    <div role="main"><h1>Wrong landmark</h1><p>${paragraph}</p></div>
    <main>
      <nav>Вход</nav><header>Site banner</header><footer>Footer</footer><aside>Advertisement</aside>
      <div class="card comment-thread">Comment thread</div><!-- Not a paragraph -->
      <div hidden>Hidden text</div><div style="visibility: hidden">Invisible text</div>
      <script>throw new Error('must not execute')</script><style>body { color: red }</style>
      <p>Opening.</p><h1>Navigation</h1><p>${paragraph}</p>
      <h2>Example</h2><pre><code>const sum = 2 + 3;
console.log(sum);</code></pre>
    </main>`,
    '<title>Document title</title>',
  )
  const result: MaterialExtraction = readStaticPage(html)
  expect(result).toEqual({
    documentTitle: 'Document title',
    fragments: [
      {
        text: 'Opening.',
        locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
      {
        text: `# Navigation\n${paragraph}`,
        locator: { kind: 'section', label: 'Navigation', start: 1, end: 1 },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
      {
        text: '## Example',
        locator: { kind: 'section', label: 'Navigation › Example', start: 2, end: 2 },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
      {
        text: '```\nconst sum = 2 + 3;\nconsole.log(sum);\n```',
        locator: { kind: 'section', label: 'Navigation › Example', start: 2, end: 2 },
        fragmentKind: 'verbatim',
        recognised: false,
        checkOriginal: false,
      },
    ],
    gaps: [],
  })
})

test.each([
  [
    'role=main',
    `<article><p>${paragraph}</p></article><div role="main"><h1>Route</h1><p>${paragraph}</p></div>`,
    `# Route\n${paragraph}`,
    'Route',
  ],
  [
    'sole article',
    `<div><p>Unrelated: ${paragraph}</p></div><article><h1>Map</h1><p>${paragraph}</p></article>`,
    `# Map\n${paragraph}`,
    'Map',
  ],
  [
    'Readability fallback',
    `<div id="content"><h1>Document title</h1><p>${paragraph}</p></div><div id="comment-thread"><p>Unrelated: ${paragraph}</p></div>`,
    paragraph,
    'unknown',
  ],
])('selects %s without inventing a place from the page title', (_case, body, text, label) => {
  const result = readStaticPage(page(body, '<title>Document title</title>'))
  expect(result.fragments.map((fragment) => [fragment.text, fragment.locator.label])).toEqual([
    [text, label],
  ])
  expect(result.gaps).toEqual([])
})

test.each([
  ['unavailable authorized response', null],
  ['only scripts', page('<main><script>throw new Error("must not execute")</script></main>')],
  ['no body text', page('')],
  ['below 200 characters', page(`<main><p>${'😀'.repeat(199)}</p></main>`)],
  [
    'sign-in instead of content',
    page(`<main><p>${paragraph}</p><form><input type="password" /></form></main>`),
  ],
  [
    'purchase required',
    page(
      `<article><p>${paragraph}</p></article>`,
      '<meta itemprop="isAccessibleForFree" content="false" />',
    ),
  ],
])('reports no access for %s without returning closed content', (_case, html) => {
  expect(readStaticPage(html)).toEqual({
    fragments: [],
    gaps: [
      {
        locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
        reason: 'no-access',
        remedy: 'Передайте доступный файл или вставьте текст.',
      },
    ],
  })
})

test('retains lists, a whole table, and media text without opening embedded sources', () => {
  const html = page(`
    <main><img src="/never-fetch" alt="Opening sketch" />
      <h1>Map</h1><p>${paragraph}</p>
      <ol><li>Find the path</li><li>Record a bearing</li></ol>
      <table><tr><th>Mark</th><th>Meaning</th></tr><tr><td>A | B</td><td>Path</td></tr></table>
      <figure><img src="/never-fetch" alt="Compass drawing" /><figcaption>Figure one</figcaption></figure>
      <video src="/never-fetch"><track src="/never-fetch" />Not a transcript</video>
      <p><a href="/never-follow">Coverage notes</a></p>
    </main>`)
  const result = readStaticPage(html)
  expect(result.fragments.map((fragment) => fragment.text)).toEqual([
    'Opening sketch',
    `# Map\n${paragraph}\n\n1. Find the path\n2. Record a bearing`,
    '| Mark | Meaning |\n| --- | --- |\n| A \\| B | Path |',
    'Compass drawing\n\nFigure one\n\nCoverage notes',
  ])
  expect(result.gaps).toEqual([
    {
      locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
      reason: 'image-not-analysed',
      remedy: 'Передайте изображение файлом.',
    },
    {
      locator: { kind: 'section', label: 'Map', start: 1, end: 1 },
      reason: 'image-not-analysed',
      remedy: 'Передайте изображение файлом.',
    },
    {
      locator: { kind: 'section', label: 'Map', start: 1, end: 1 },
      reason: 'speech-not-analysed',
      remedy: 'Передайте субтитры или вставьте расшифровку.',
    },
  ])
})

test('accepts 200 code points even when the visible text needs no section', () => {
  const text = '😀'.repeat(200)
  const result = readStaticPage(page(`<main><p>${text}</p></main>`))
  expect(result.fragments.map((fragment) => fragment.text)).toEqual([text])
  expect(result.gaps).toEqual([])
})

test('keeps complex visible blocks and their media while dropping empty blocks and widgets', () => {
  const html = page(`
    <main>
      <h1><em>Navigation</em><br /><img alt="diagram" /><video src="/never-fetch"></video></h1>
      <h2> </h2><p>${paragraph}<br />Confirm the bearing.</p>
      <ul><li>Map</li><li>Compass</li></ul>
      <table></table><svg><title>Non-text artwork</title></svg>
      <table><tr><th>Mark</th></tr><tr><td>A</td><td><table><tr><td>B</td></tr></table></td></tr></table>
      <pre><code>\`\`\`
# Still code
</code></pre>
      <form><label>Search instructions to discard <input /></label></form>
      <iframe src="/never-fetch"></iframe>
    </main>`)
  const result = readStaticPage(html)
  expect(result.fragments.map(({ text, locator }) => [text, locator.label])).toEqual([
    [
      `# Navigation diagram\n${paragraph} Confirm the bearing.\n\n- Map\n- Compass`,
      'Navigation diagram',
    ],
    ['| Mark |  |\n| --- | --- |\n| A | B |', 'Navigation diagram'],
    ['````\n```\n# Still code\n````', 'Navigation diagram'],
  ])
  expect(result.gaps.map(({ reason, locator }) => [reason, locator.label])).toEqual([
    ['image-not-analysed', 'Navigation diagram'],
    ['speech-not-analysed', 'Navigation diagram'],
    ['image-not-analysed', 'Navigation diagram'],
  ])
})

test('a paywalled landmark does not publish even a substantial preview', () => {
  const html = page(
    `<main itemprop="isAccessibleForFree" content="false"><p>${paragraph}</p></main>`,
  )
  expect(readStaticPage(html)).toEqual({
    fragments: [],
    gaps: [
      {
        locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
        reason: 'no-access',
        remedy: 'Передайте доступный файл или вставьте текст.',
      },
    ],
  })
})

test.each(['<!-- Empty response -->', '<div>Short fragment</div>'])(
  'does not invent ready text from a response without substantive main text: %s',
  (html) => {
    expect(readStaticPage(html)).toEqual({
      fragments: [],
      gaps: [
        {
          locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
          reason: 'no-access',
          remedy: 'Передайте доступный файл или вставьте текст.',
        },
      ],
    })
  },
)

const originalCourseGaps = [
  {
    locator: {
      kind: 'unknown',
      label: 'Уроки курса, которые не добавлены отдельно',
      start: null,
      end: null,
    },
    reason: 'no-access',
    remedy: 'Добавьте нужные уроки отдельно ссылками, файлами или текстом.',
  },
  {
    locator: { kind: 'unknown', label: 'Проверки заданий исходного курса', start: null, end: null },
    reason: 'source-checks-missing',
    remedy: null,
  },
]

test('adds original-course gaps to a saved overview without opening any lesson', () => {
  const result = readStaticPage(
    page(
      `<main><h1>Overview</h1><p>${paragraph}</p><p><a href="/lesson.pdf">First lesson</a></p></main>`,
    ),
  )
  expect(result.fragments.map((fragment) => fragment.text)).toEqual([
    `# Overview\n${paragraph}\n\nFirst lesson`,
  ])
  expect(appendOriginalCourseGaps('source-course', result.gaps)).toEqual(originalCourseGaps)
  expect(appendOriginalCourseGaps('link', result.gaps)).toEqual([])
})

test('appends both original-course gaps after an independent file reader’s gaps', () => {
  const result: MaterialExtraction = {
    fragments: [],
    gaps: [
      {
        locator: { kind: 'page', label: 'Page 1', start: 1, end: 1 },
        reason: 'no-recognition',
        remedy: null,
      },
    ],
  }
  expect(appendOriginalCourseGaps('source-course', result.gaps)).toEqual([
    {
      locator: { kind: 'page', label: 'Page 1', start: 1, end: 1 },
      reason: 'no-recognition',
      remedy: null,
    },
    ...originalCourseGaps,
  ])
  expect(result.gaps).toHaveLength(1)
})
