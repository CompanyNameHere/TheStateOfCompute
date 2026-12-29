-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PageView" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "referrer" TEXT,
    "userAgent" TEXT,
    "viewedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PageView_slug_fkey" FOREIGN KEY ("slug") REFERENCES "Post" ("slug") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PageView" ("id", "referrer", "slug", "userAgent", "viewedAt") SELECT "id", "referrer", "slug", "userAgent", "viewedAt" FROM "PageView";
DROP TABLE "PageView";
ALTER TABLE "new_PageView" RENAME TO "PageView";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
