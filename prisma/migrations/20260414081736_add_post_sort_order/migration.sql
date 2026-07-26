-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Post" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT,
    "content" TEXT NOT NULL,
    "contentHtml" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "scheduledAt" DATETIME,
    "publishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "category" TEXT NOT NULL DEFAULT 'Technology',
    "metaTitle" TEXT,
    "metaDescription" TEXT,
    "ogImage" TEXT
);
INSERT INTO "new_Post" ("category", "content", "contentHtml", "createdAt", "excerpt", "id", "metaDescription", "metaTitle", "ogImage", "publishedAt", "scheduledAt", "slug", "status", "title", "updatedAt") SELECT "category", "content", "contentHtml", "createdAt", "excerpt", "id", "metaDescription", "metaTitle", "ogImage", "publishedAt", "scheduledAt", "slug", "status", "title", "updatedAt" FROM "Post";
DROP TABLE "Post";
ALTER TABLE "new_Post" RENAME TO "Post";
CREATE UNIQUE INDEX "Post_slug_key" ON "Post"("slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
