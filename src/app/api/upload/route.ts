import { NextResponse } from "next/server";
import { auth } from "@/auth";
import sharp from "sharp";
import path from "path";
import fs from "fs/promises";
import { randomUUID } from "crypto";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
/** What sharp actually detected, independent of the client-supplied MIME type. */
const ALLOWED_FORMATS = new Set(["jpeg", "png", "gif", "webp"]);

const MAX_SIZE = 10 * 1024 * 1024; // 10MB — keep in sync with client_max_body_size in nginx.conf
const MAX_PIXELS = 50_000_000; // ~50MP. Guards against decompression bombs.

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Image processing is the most expensive thing this server does; cap it
  // even for the authenticated author in case a session is ever stolen.
  const limit = rateLimit(`upload:${clientIp(request)}`, 30, 60_000);
  if (!limit.ok) return tooManyRequests(limit);

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json({ error: "Invalid file type" }, { status: 400 });
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // rotate() applies EXIF orientation and then drops it; the webp encoder
    // writes no metadata by default, so GPS and camera tags never reach disk.
    const sharpInstance = sharp(buffer, { limitInputPixels: MAX_PIXELS }).rotate();

    // Trust the decoded bytes, not the declared Content-Type.
    const metadata = await sharpInstance.metadata();
    if (!metadata.format || !ALLOWED_FORMATS.has(metadata.format)) {
      return NextResponse.json({ error: "Invalid file type" }, { status: 400 });
    }

    const uploadDir = process.env.UPLOAD_DIR
      ? path.resolve(process.env.UPLOAD_DIR)
      : path.resolve("./public/uploads");

    await fs.mkdir(uploadDir, { recursive: true });

    // uuid is generated server-side, so nothing client-controlled reaches the path.
    const uuid = randomUUID();

    const [fullBuffer, thumbBuffer, ogBuffer] = await Promise.all([
      // Full size — max 1920px wide
      sharpInstance
        .clone()
        .resize({ width: 1920, withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer(),
      // Thumbnail — 400px wide
      sharpInstance
        .clone()
        .resize({ width: 400, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer(),
      // OG crop — 1200×630
      sharpInstance
        .clone()
        .resize({ width: 1200, height: 630, fit: "cover", position: "centre" })
        .webp({ quality: 85 })
        .toBuffer(),
    ]);

    await Promise.all([
      fs.writeFile(path.join(uploadDir, `${uuid}.webp`), fullBuffer),
      fs.writeFile(path.join(uploadDir, `${uuid}-thumb.webp`), thumbBuffer),
      fs.writeFile(path.join(uploadDir, `${uuid}-og.webp`), ogBuffer),
    ]);

    const base = `/uploads/${uuid}`;
    return NextResponse.json({
      url: `${base}.webp`,
      thumbUrl: `${base}-thumb.webp`,
      ogUrl: `${base}-og.webp`,
    });
  } catch (error) {
    // Log server-side; return nothing that describes the filesystem.
    console.error("[upload] failed:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
