// Server-only — imports Prisma. Never import in client components.
import { prisma } from "./prisma";
import { generateSlug } from "./slug";

export { generateSlug };

export async function ensureUniqueSlug(
  base: string,
  excludeId?: string
): Promise<string> {
  let slug = base;
  let counter = 1;

  while (true) {
    const existing = await prisma.post.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!existing || existing.id === excludeId) {
      return slug;
    }

    counter++;
    slug = `${base}-${counter}`;
  }
}
