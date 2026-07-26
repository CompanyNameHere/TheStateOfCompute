import { NextResponse } from "next/server";
import { auth } from "@/auth";
import sharp from "sharp";
import path from "path";
import fs from "fs/promises";
import { randomUUID } from "crypto";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
  if (!ALLOWED_TYPES.includes(file.type))
    return NextResponse.json({ error: "Invalid file type" }, { status: 400 });
  if (file.size > MAX_SIZE)
    return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const uuid = randomUUID();

  const uploadDir = process.env.UPLOAD_DIR
    ? path.resolve(process.env.UPLOAD_DIR)
    : path.resolve("./public/uploads");

  await fs.mkdir(uploadDir, { recursive: true });

  const sharpInstance = sharp(buffer).rotate(); // rotate respects EXIF orientation, then strips it

  // Full size — max 1920px wide
  const fullBuffer = await sharpInstance
    .clone()
    .resize({ width: 1920, withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer();

  // Thumbnail — 400px wide
  const thumbBuffer = await sharpInstance
    .clone()
    .resize({ width: 400, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  // OG crop — 1200×630
  const ogBuffer = await sharpInstance
    .clone()
    .resize({ width: 1200, height: 630, fit: "cover", position: "centre" })
    .webp({ quality: 85 })
    .toBuffer();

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
}
