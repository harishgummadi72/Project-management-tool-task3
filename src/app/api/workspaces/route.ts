import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { recordActivity } from "@/lib/activity";
import { handleApiError, requireAuth } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { sanitizePlainText } from "@/lib/security";
import { slugify } from "@/lib/utils";
import { createWorkspaceSchema } from "@/lib/validations";

export async function GET(request: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(request.url);
    const includeArchived = url.searchParams.get("archived") === "true";

    const memberships = await prisma.workspaceMember.findMany({
      where: {
        userId: user.id,
        ...(includeArchived ? {} : { workspace: { isArchived: false } }),
      },
      include: {
        workspace: {
          include: {
            owner: { select: { id: true, name: true, email: true, image: true } },
            _count: { select: { members: true, projects: true } },
          },
        },
      },
      orderBy: { workspace: { createdAt: "desc" } },
    });

    const workspaces = memberships.map((m) => ({
      ...m.workspace,
      role: m.role,
    }));

    return NextResponse.json({ workspaces });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const parsed = createWorkspaceSchema.parse(body);

    const name = sanitizePlainText(parsed.name);
    const description = parsed.description
      ? sanitizePlainText(parsed.description)
      : null;

    const baseSlug = slugify(name) || "workspace";
    const uniqueSuffix = Math.random().toString(36).slice(2, 6);
    const slug = `${baseSlug}-${uniqueSuffix}`;

    const workspace = await prisma.$transaction(async (tx) => {
      const created = await tx.workspace.create({
        data: {
          name,
          slug,
          description,
          ownerId: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.OWNER,
            },
          },
          labels: {
            create: [
              { name: "Design", color: "#8b5cf6" },
              { name: "Engineering", color: "#3b82f6" },
              { name: "Bug", color: "#ef4444" },
              { name: "Feature", color: "#10b981" },
            ],
          },
        },
        include: {
          _count: { select: { members: true, projects: true } },
        },
      });

      await recordActivity(
        {
          workspaceId: created.id,
          actorId: user.id,
          action: "WORKSPACE_CREATED",
          entityType: "WORKSPACE",
          entityId: created.id,
          metadata: { name: created.name },
        },
        tx
      );

      return created;
    });

    return NextResponse.json(
      { workspace: { ...workspace, role: Role.OWNER } },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
