import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { StorageProvider } from "@prisma/client";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const UPLOAD_ROOT = path.join(process.cwd(), "uploads");
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB

function isS3Configured(): boolean {
  return Boolean(
    process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY
  );
}

function getS3Client(): S3Client {
  return new S3Client({
    region: process.env.S3_REGION || "us-east-1",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
  });
}

export async function storeAttachmentFile(
  buffer: Buffer,
  extension: string,
  mimeType: string
): Promise<{
  storageKey: string;
  filename: string;
  storageProvider: StorageProvider;
}> {
  const filename = `${crypto.randomUUID()}.${extension}`;
  const storageKey = `attachments/${filename}`;

  if (isS3Configured()) {
    const s3 = getS3Client();
    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET!,
        Key: storageKey,
        Body: buffer,
        ContentType: mimeType,
      })
    );
    return {
      storageKey,
      filename,
      storageProvider: StorageProvider.S3,
    };
  }

  await fs.mkdir(UPLOAD_ROOT, { recursive: true });
  const targetPath = path.join(UPLOAD_ROOT, path.basename(filename));
  await fs.writeFile(targetPath, buffer);

  return {
    storageKey: path.basename(filename),
    filename,
    storageProvider: StorageProvider.LOCAL,
  };
}

export async function readAttachmentFile(
  storageKey: string,
  provider: StorageProvider
): Promise<Buffer> {
  if (provider === StorageProvider.S3 && isS3Configured()) {
    const s3 = getS3Client();
    const res = await s3.send(
      new GetObjectCommand({
        Bucket: process.env.S3_BUCKET!,
        Key: storageKey,
      })
    );
    const bytes = await res.Body?.transformToByteArray();
    if (!bytes) {
      throw new Error("Empty S3 object");
    }
    return Buffer.from(bytes);
  }

  const safeName = path.basename(storageKey);
  const filePath = path.join(UPLOAD_ROOT, safeName);
  return fs.readFile(filePath);
}

export async function deleteAttachmentFile(
  storageKey: string,
  provider: StorageProvider
): Promise<void> {
  if (provider === StorageProvider.S3 && isS3Configured()) {
    const s3 = getS3Client();
    await s3
      .send(
        new DeleteObjectCommand({
          Bucket: process.env.S3_BUCKET!,
          Key: storageKey,
        })
      )
      .catch(() => {});
    return;
  }

  const safeName = path.basename(storageKey);
  const filePath = path.join(UPLOAD_ROOT, safeName);
  await fs.rm(filePath, { force: true }).catch(() => {});
}
