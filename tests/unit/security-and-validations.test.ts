import { describe, expect, it } from "vitest";
import { Role } from "@prisma/client";
import {
  detectAllowedFileType,
  generateSecureToken,
  hashPassword,
  hashToken,
  sanitizePlainText,
  sanitizeUserContent,
  verifyPassword,
} from "@/lib/security";
import { canEditTask, hasRequiredRole } from "@/lib/permissions";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  commentSchema,
  createProjectSchema,
  createTaskSchema,
  createWorkspaceSchema,
  registerSchema,
} from "@/lib/validations";

describe("Security utilities", () => {
  it("hashes and verifies passwords safely with bcrypt", async () => {
    const hash = await hashPassword("StrongPass1!");
    expect(hash).not.toBe("StrongPass1!");
    expect(await verifyPassword("StrongPass1!", hash)).toBe(true);
    expect(await verifyPassword("WrongPass1!", hash)).toBe(false);
  });

  it("generates unique tokens and deterministic SHA-256 hashes", () => {
    const t1 = generateSecureToken(24);
    const t2 = generateSecureToken(24);
    expect(t1).not.toBe(t2);
    expect(hashToken(t1)).toBe(hashToken(t1));
    expect(hashToken(t1)).not.toBe(t1);
  });

  it("strips dangerous XSS scripts from comments while keeping safe text", () => {
    const dirty = 'Hello <script>alert("xss")</script><img src=x onerror=alert(1) /><b>team</b>';
    const clean = sanitizeUserContent(dirty);
    expect(clean).not.toContain("<script>");
    expect(clean).not.toContain("onerror");
    expect(clean).toContain("<b>team</b>");
    expect(sanitizePlainText("<b>Plain</b>")).toBe("Plain");
  });

  it("detects valid magic bytes and rejects spoofed executables", () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(detectAllowedFileType(pngHeader, "avatar.png")).toEqual({
      mimeType: "image/png",
      extension: "png",
    });

    const pdfHeader = Buffer.from("%PDF-1.7\n...");
    expect(detectAllowedFileType(pdfHeader, "spec.pdf")).toEqual({
      mimeType: "application/pdf",
      extension: "pdf",
    });

    // Spoofed Windows PE executable renamed as .png
    const exeSpoof = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00]);
    expect(detectAllowedFileType(exeSpoof, "malware.png")).toBeNull();
  });
});

describe("RBAC permissions & rate limiting", () => {
  it("enforces role hierarchy accurately", () => {
    expect(hasRequiredRole(Role.OWNER, Role.ADMIN)).toBe(true);
    expect(hasRequiredRole(Role.ADMIN, Role.MEMBER)).toBe(true);
    expect(hasRequiredRole(Role.MEMBER, Role.ADMIN)).toBe(false);
    expect(hasRequiredRole(Role.VIEWER, Role.MEMBER)).toBe(false);
  });

  it("enforces sliding window rate limits", () => {
    const key = `unit-test-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(false);
  });

  it("limits employee task updates to their own workflow fields", () => {
    expect(canEditTask(Role.MEMBER, true, ["status"])).toBe(true);
    expect(canEditTask(Role.MEMBER, true, ["columnId"])).toBe(true);
    expect(canEditTask(Role.MEMBER, true, ["title"])).toBe(false);
    expect(canEditTask(Role.MEMBER, false, ["status"])).toBe(false);
    expect(canEditTask(Role.ADMIN, false, ["assigneeIds", "priority"])).toBe(true);
    expect(canEditTask(Role.VIEWER, true, ["status"])).toBe(false);
  });
});

describe("Zod validation schemas", () => {
  it("validates registration password strength and confirmation match", () => {
    const mismatch = registerSchema.safeParse({
      name: "Alex Rivera",
      email: "alex@example.com",
      password: "Password123!",
      confirmPassword: "Different123!",
    });
    expect(mismatch.success).toBe(false);

    const valid = registerSchema.safeParse({
      name: "Alex Rivera",
      email: "Alex@Example.com",
      password: "Password123!",
      confirmPassword: "Password123!",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe("alex@example.com");
    }
  });

  it("validates workspace, project, task, and comment schemas", () => {
    expect(createWorkspaceSchema.safeParse({ name: "Core Team" }).success).toBe(true);
    expect(createWorkspaceSchema.safeParse({ name: "" }).success).toBe(false);

    expect(
      createProjectSchema.safeParse({
        workspaceId: "ws_1",
        name: "Platform V2",
        key: "PV2",
      }).success
    ).toBe(true);

    expect(
      createTaskSchema.safeParse({
        projectId: "p1",
        columnId: "c1",
        title: "Implement auth",
        priority: "HIGH",
      }).success
    ).toBe(true);

    expect(commentSchema.safeParse({ content: "Looks great!" }).success).toBe(true);
    expect(commentSchema.safeParse({ content: "   " }).success).toBe(false);
  });
});
