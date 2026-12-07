import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import sanitizeHtml from "sanitize-html";

const BCRYPT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function sanitizeUserContent(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: ["b", "i", "em", "strong", "code", "pre", "br", "p", "ul", "ol", "li", "a"],
    allowedAttributes: {
      a: ["href", "rel", "target"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer nofollow",
        target: "_blank",
      }),
    },
  }).trim();
}

export function sanitizePlainText(input: string): string {
  return sanitizeHtml(input, {
    allowedTags: [],
    allowedAttributes: {},
  }).trim();
}

export interface DetectedFileType {
  mimeType: string;
  extension: string;
}

const ALLOWED_TEXT_EXTENSIONS = new Set([".txt", ".md", ".csv", ".json"]);

/**
 * Inspect file magic bytes instead of trusting client-supplied MIME types or filenames.
 */
export function detectAllowedFileType(
  buffer: Buffer,
  originalFilename: string
): DetectedFileType | null {
  if (buffer.length < 4) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mimeType: "image/png", extension: "png" };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: "image/jpeg", extension: "jpg" };
  }

  // GIF87a / GIF89a
  if (
    buffer.subarray(0, 6).toString("ascii") === "GIF87a" ||
    buffer.subarray(0, 6).toString("ascii") === "GIF89a"
  ) {
    return { mimeType: "image/gif", extension: "gif" };
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mimeType: "image/webp", extension: "webp" };
  }

  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { mimeType: "application/pdf", extension: "pdf" };
  }

  // DOCX / XLSX / PPTX (OOXML ZIP container: PK 03 04)
  if (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  ) {
    const lower = originalFilename.toLowerCase();
    if (lower.endsWith(".docx")) {
      return {
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        extension: "docx",
      };
    }
    if (lower.endsWith(".xlsx")) {
      return {
        mimeType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        extension: "xlsx",
      };
    }
    if (lower.endsWith(".pptx")) {
      return {
        mimeType:
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        extension: "pptx",
      };
    }
    return { mimeType: "application/zip", extension: "zip" };
  }

  // Plain text / CSV / Markdown (ensure printable UTF-8 with no NUL bytes)
  const dotIdx = originalFilename.lastIndexOf(".");
  const ext = dotIdx >= 0 ? originalFilename.slice(dotIdx).toLowerCase() : "";
  if (ALLOWED_TEXT_EXTENSIONS.has(ext)) {
    const sample = buffer.subarray(0, Math.min(buffer.length, 4096));
    const hasBinaryNull = sample.includes(0x00);
    if (!hasBinaryNull) {
      const mimeMap: Record<string, string> = {
        ".txt": "text/plain",
        ".md": "text/markdown",
        ".csv": "text/csv",
        ".json": "application/json",
      };
      return {
        mimeType: mimeMap[ext] ?? "text/plain",
        extension: ext.slice(1),
      };
    }
  }

  return null;
}
