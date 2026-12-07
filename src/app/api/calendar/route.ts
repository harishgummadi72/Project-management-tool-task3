import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { handleApiError, requireAuth } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(request.url);
    const workspaceId = url.searchParams.get("workspaceId");

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: user.id },
      select: { workspaceId: true, role: true },
    });

    const allowedWsIds = memberships
      .filter((m) => !workspaceId || m.workspaceId === workspaceId)
      .map((m) => m.workspaceId);

    if (allowedWsIds.length === 0) {
      return NextResponse.json({ tasks: [], projects: [] });
    }

    const adminWsIds = memberships
      .filter((m) => m.role === Role.OWNER || m.role === Role.ADMIN)
      .map((m) => m.workspaceId);

    const projectWhere = {
      workspaceId: { in: allowedWsIds },
      isArchived: false,
      OR: [
        { workspaceId: { in: adminWsIds } },
        { members: { some: { userId: user.id } } },
      ],
    };

    const [projects, tasks] = await Promise.all([
      prisma.project.findMany({
        where: {
          ...projectWhere,
          dueDate: { not: null },
        },
        select: {
          id: true,
          name: true,
          key: true,
          color: true,
          dueDate: true,
          status: true,
        },
      }),
      prisma.task.findMany({
        where: {
          project: projectWhere,
          OR: [{ dueDate: { not: null } }, { startDate: { not: null } }],
        },
        include: {
          project: { select: { id: true, name: true, key: true, color: true } },
          assignees: {
            include: {
              user: { select: { id: true, name: true, image: true } },
            },
          },
        },
        orderBy: { dueDate: "asc" },
      }),
    ]);

    return NextResponse.json({ projects, tasks });
  } catch (err) {
    return handleApiError(err);
  }
}
