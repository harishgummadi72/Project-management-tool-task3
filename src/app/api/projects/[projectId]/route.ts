import { NextResponse } from "next/server";
import { ProjectStatus, Role } from "@prisma/client";
import { recordActivity } from "@/lib/activity";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireProjectAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { sanitizePlainText } from "@/lib/security";
import { updateProjectSchema } from "@/lib/validations";

type Params = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const access = await requireProjectAccess(projectId, user.id, Role.VIEWER);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        owner: { select: { id: true, name: true, email: true, image: true } },
        workspace: {
          select: {
            id: true,
            name: true,
            members: {
              include: {
                user: {
                  select: { id: true, name: true, email: true, image: true, jobTitle: true },
                },
              },
            },
            labels: true,
          },
        },
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, image: true, jobTitle: true },
            },
          },
          orderBy: { addedAt: "asc" },
        },
        labels: true,
        boards: {
          include: {
            columns: {
              orderBy: { position: "asc" },
            },
          },
        },
        tasks: {
          include: {
            creator: { select: { id: true, name: true, image: true } },
            assignees: {
              include: {
                user: { select: { id: true, name: true, email: true, image: true } },
              },
            },
            labels: {
              include: { label: true },
            },
            checklists: {
              include: {
                items: { orderBy: { position: "asc" } },
              },
              orderBy: { position: "asc" },
            },
            _count: {
              select: { comments: true, attachments: true },
            },
          },
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    if (!project) {
      throw new ApiError(404, "Project not found");
    }

    const total = project.tasks.length;
    const done = project.tasks.filter(
      (t) => t.completedAt !== null || t.status.toLowerCase() === "done"
    ).length;

    return NextResponse.json({
      project: {
        ...project,
        currentUserRole: access.role,
        progress: total === 0 ? 0 : Math.round((done / total) * 100),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    const access = await requireProjectAccess(projectId, user.id, Role.ADMIN);

    const body = await request.json();
    const parsed = updateProjectSchema.parse(body);

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        ...(parsed.name !== undefined ? { name: sanitizePlainText(parsed.name) } : {}),
        ...(parsed.description !== undefined
          ? {
              description: parsed.description
                ? sanitizePlainText(parsed.description)
                : null,
            }
          : {}),
        ...(parsed.color !== undefined ? { color: parsed.color } : {}),
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.ownerId !== undefined ? { ownerId: parsed.ownerId } : {}),
        ...(parsed.startDate !== undefined
          ? { startDate: parsed.startDate ? new Date(parsed.startDate) : null }
          : {}),
        ...(parsed.dueDate !== undefined
          ? { dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null }
          : {}),
        ...(parsed.isArchived !== undefined
          ? {
              isArchived: parsed.isArchived,
              status: parsed.isArchived
                ? ProjectStatus.ARCHIVED
                : parsed.status ?? ProjectStatus.ACTIVE,
            }
          : {}),
      },
    });

    await recordActivity({
      workspaceId: access.project.workspaceId,
      projectId,
      actorId: user.id,
      action:
        parsed.isArchived !== undefined
          ? parsed.isArchived
            ? "PROJECT_ARCHIVED"
            : "PROJECT_RESTORED"
          : "PROJECT_UPDATED",
      entityType: "PROJECT",
      entityId: projectId,
      metadata: { name: updated.name },
    });

    return NextResponse.json({ project: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(_request: Request, context: Params) {
  try {
    const user = await requireAuth();
    const { projectId } = await context.params;
    await requireProjectAccess(projectId, user.id, Role.ADMIN);

    await prisma.project.delete({ where: { id: projectId } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
