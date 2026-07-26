import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

const sampleContent = JSON.stringify({
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "This is a sample article. The Paper Terminal aesthetic is designed to feel like a deliberate tension between the warmth of physical print and the precision of a terminal interface.",
        },
      ],
    },
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "A second section" }],
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Neither vintage nor modern — both at once. Parchment and monospace. Ink and precision.",
        },
      ],
    },
    {
      type: "blockquote",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "The medium shapes the message, but the human shapes the medium." }],
        },
      ],
    },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "More content would go here in a real article. This seed post is just to give the site something to render.",
        },
      ],
    },
  ],
});

const sampleHtml = `<p>This is a sample article. The Paper Terminal aesthetic is designed to feel like a deliberate tension between the warmth of physical print and the precision of a terminal interface.</p><h2>A second section</h2><p>Neither vintage nor modern — both at once. Parchment and monospace. Ink and precision.</p><blockquote><p>The medium shapes the message, but the human shapes the medium.</p></blockquote><p>More content would go here in a real article. This seed post is just to give the site something to render.</p>`;

async function main() {
  console.log("Seeding database...");

  await prisma.post.createMany({
    data: [
      {
        title: "On the Aesthetics of Computing",
        slug: "on-the-aesthetics-of-computing",
        excerpt:
          "What does it mean for a machine to be beautiful? A meditation on the visual language of computing.",
        content: sampleContent,
        contentHtml: sampleHtml,
        status: "PUBLISHED",
        publishedAt: new Date("2026-01-15"),
        category: "Technology",
        metaDescription:
          "What does it mean for a machine to be beautiful? A meditation on the visual language of computing.",
      },
      {
        title: "Writing as Thinking",
        slug: "writing-as-thinking",
        excerpt:
          "The act of writing is not a transcription of thought — it is the thought itself. On clarity, structure, and the blank page.",
        content: sampleContent,
        contentHtml: sampleHtml,
        status: "PUBLISHED",
        publishedAt: new Date("2026-02-08"),
        category: "Philosophy",
        metaDescription:
          "The act of writing is not a transcription of thought — it is the thought itself.",
      },
      {
        title: "The Year the Terminal Came Back",
        slug: "the-year-the-terminal-came-back",
        excerpt:
          "Monospace fonts, dark themes, and the curious return of the command-line aesthetic in mainstream design.",
        content: sampleContent,
        contentHtml: sampleHtml,
        status: "PUBLISHED",
        publishedAt: new Date("2026-03-20"),
        category: "Culture",
        metaDescription:
          "Monospace fonts, dark themes, and the curious return of the command-line aesthetic in mainstream design.",
      },
    ],
    skipDuplicates: true,
  });

  console.log("Seeded 3 sample posts.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
