import { NextResponse } from "next/server";
import { ProjectStatus, Role } from "@prisma/client";
import { recordActivity } from "@/lib/activity";
import {
  ApiError,
  handleApiError,
  requireAuth,
  requireWorkspaceAccess,
} from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { sanitizePlainText } from "@/lib/security";
import { generateProjectKey } from "@/lib/utils";
import { createProjectSchema } from "@/lib/validations";

export async function GET(request: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(request.url);
    const workspaceId = url.searchParams.get("workspaceId");
    const includeArchived = url.searchParams.get("archived") === "true";

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: user.id },
      select: { workspaceId: true, role: true },
    });

    const allowedWsIds = memberships
      .filter((m) => !workspaceId || m.workspaceId === workspaceId)
      .map((m) => m.workspaceId);

    if (allowedWsIds.length === 0) {
      return NextResponse.json({ projects: [] });
    }

    const adminWsIds = memberships
      .filter((m) => m.role === Role.OWNER || m.role === Role.ADMIN)
      .map((m) => m.workspaceId);

    const projects = await prisma.project.findMany({
      where: {
        workspaceId: { in: allowedWsIds },
        ...(includeArchived ? {} : { isArchived: false }),
        OR: [
          { workspaceId: { in: adminWsIds } },
          { members: { some: { userId: user.id } } },
        ],
      },
      include: {
        owner: { select: { id: true, name: true, image: true } },
        workspace: { select: { id: true, name: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, image: true } },
          },
        },
        tasks: {
          select: { id: true, status: true, completedAt: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const enriched = projects.map((p) => {
      const total = p.tasks.length;
      const done = p.tasks.filter(
        (t) => t.completedAt !== null || t.status.toLowerCase() === "done"
      ).length;
      return {
        id: p.id,
        workspaceId: p.workspaceId,
        workspace: p.workspace,
        name: p.name,
        key: p.key,
        description: p.description,
        status: p.status,
        color: p.color,
        owner: p.owner,
        startDate: p.startDate,
        dueDate: p.dueDate,
        isArchived: p.isArchived,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        members: p.members.map((m) => ({ ...m.user, role: m.role })),
        taskCount: total,
        completedTaskCount: done,
        progress: total === 0 ? 0 : Math.round((done / total) * 100),
      };
    });

    return NextResponse.json({ projects: enriched });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth();
    const body = await request.json();
    const parsed = createProjectSchema.parse(body);

    // Project creation is an organization management action. Workspace members
    // may participate in projects, but only admins can create them.
    await requireWorkspaceAccess(parsed.workspaceId, user.id, Role.ADMIN);

    const cleanName = sanitizePlainText(parsed.name);
    let key = parsed.key || generateProjectKey(cleanName);

    const existingKey = await prisma.project.findUnique({
      where: { workspaceId_key: { workspaceId: parsed.workspaceId, key } },
    });
    if (existingKey) {
      key = `${key.slice(0, 4)}${Math.floor(10 + Math.random() * 89)}`;
    }

    const extraMemberIds = Array.from(
      new Set((parsed.memberIds ?? []).filter((id) => id !== user.id))
    );

    if (extraMemberIds.length > 0) {
      const workspaceMembers = await prisma.workspaceMember.count({
        where: { workspaceId: parsed.workspaceId, userId: { in: extraMemberIds } },
      });
      if (workspaceMembers !== extraMemberIds.length) {
        throw new ApiError(400, "All project members must belong to this workspace");
      }
    }

    const project = await prisma.$transaction(async (tx) => {
      const created = await tx.project.create({
        data: {
          workspaceId: parsed.workspaceId,
          name: cleanName,
          key,
          description: parsed.description
            ? sanitizePlainText(parsed.description)
            : null,
          color: parsed.color || "#6366f1",
          status: parsed.status || ProjectStatus.ACTIVE,
          ownerId: user.id,
          startDate: parsed.startDate ? new Date(parsed.startDate) : null,
          dueDate: parsed.dueDate ? new Date(parsed.dueDate) : null,
          members: {
            create: [
              { userId: user.id, role: Role.OWNER },
              ...extraMemberIds.map((uid) => ({
                userId: uid,
                role: Role.MEMBER,
              })),
            ],
          },
          boards: {
            create: {
              name: "Main Board",
              isDefault: true,
              columns: {
                create: [
                  { name: "Backlog", color: "#64748b", position: 0 },
                  { name: "To Do", color: "#3b82f6", position: 1 },
                  { name: "In Progress", color: "#8b5cf6", position: 2 },
                  { name: "In Review", color: "#f59e0b", position: 3 },
                  { name: "Done", color: "#10b981", position: 4 },
                ],
              },
            },
          },
        },
        include: {
          owner: { select: { id: true, name: true, image: true } },
          boards: { include: { columns: { orderBy: { position: "asc" } } } },
        },
      });

      await recordActivity(
        {
          workspaceId: parsed.workspaceId,
          projectId: created.id,
          actorId: user.id,
          action: "PROJECT_CREATED",
          entityType: "PROJECT",
          entityId: created.id,
          metadata: { name: created.name, key: created.key },
        },
        tx
      );

      return created;
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
