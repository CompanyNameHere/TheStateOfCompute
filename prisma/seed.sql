-- Seed 3 sample posts
INSERT OR IGNORE INTO Post (id, title, slug, excerpt, content, contentHtml, status, publishedAt, createdAt, updatedAt, category, metaDescription)
VALUES
(
  'seed-post-1',
  'On the Aesthetics of Computing',
  'on-the-aesthetics-of-computing',
  'What does it mean for a machine to be beautiful? A meditation on the visual language of computing.',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"This is a sample article. The Paper Terminal aesthetic is designed to feel like a deliberate tension between the warmth of physical print and the precision of a terminal interface."}]},{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"A second section"}]},{"type":"paragraph","content":[{"type":"text","text":"Neither vintage nor modern — both at once. Parchment and monospace. Ink and precision."}]},{"type":"blockquote","content":[{"type":"paragraph","content":[{"type":"text","text":"The medium shapes the message, but the human shapes the medium."}]}]}]}',
  '<p>This is a sample article. The Paper Terminal aesthetic is designed to feel like a deliberate tension between the warmth of physical print and the precision of a terminal interface.</p><h2>A second section</h2><p>Neither vintage nor modern — both at once. Parchment and monospace. Ink and precision.</p><blockquote><p>The medium shapes the message, but the human shapes the medium.</p></blockquote>',
  'PUBLISHED',
  '2026-01-15T12:00:00.000Z',
  '2026-01-15T12:00:00.000Z',
  '2026-01-15T12:00:00.000Z',
  'Technology',
  'What does it mean for a machine to be beautiful? A meditation on the visual language of computing.'
),
(
  'seed-post-2',
  'Writing as Thinking',
  'writing-as-thinking',
  'The act of writing is not a transcription of thought — it is the thought itself. On clarity, structure, and the blank page.',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"The act of writing is not a transcription of thought — it is the thought itself."}]},{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"The blank page"}]},{"type":"paragraph","content":[{"type":"text","text":"Every writer knows the weight of the blank page. It is not emptiness — it is potential."}]}]}',
  '<p>The act of writing is not a transcription of thought — it is the thought itself.</p><h2>The blank page</h2><p>Every writer knows the weight of the blank page. It is not emptiness — it is potential.</p>',
  'PUBLISHED',
  '2026-02-08T12:00:00.000Z',
  '2026-02-08T12:00:00.000Z',
  '2026-02-08T12:00:00.000Z',
  'Philosophy',
  'The act of writing is not a transcription of thought — it is the thought itself.'
),
(
  'seed-post-3',
  'The Year the Terminal Came Back',
  'the-year-the-terminal-came-back',
  'Monospace fonts, dark themes, and the curious return of the command-line aesthetic in mainstream design.',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Monospace fonts are everywhere. Dark terminals bleed into consumer apps. The command-line aesthetic has escaped its context."}]},{"type":"heading","attrs":{"level":2},"content":[{"type":"text","text":"When precision became beautiful"}]},{"type":"paragraph","content":[{"type":"text","text":"There is something honest about a monospace font. Every character claims the same space, regardless of its shape. It is egalitarian typography."}]}]}',
  '<p>Monospace fonts are everywhere. Dark terminals bleed into consumer apps. The command-line aesthetic has escaped its context.</p><h2>When precision became beautiful</h2><p>There is something honest about a monospace font. Every character claims the same space, regardless of its shape. It is egalitarian typography.</p>',
  'PUBLISHED',
  '2026-03-20T12:00:00.000Z',
  '2026-03-20T12:00:00.000Z',
  '2026-03-20T12:00:00.000Z',
  'Culture',
  'Monospace fonts, dark themes, and the curious return of the command-line aesthetic in mainstream design.'
);
