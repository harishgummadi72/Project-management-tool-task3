import { NextResponse } from "next/server";
import { Role, TaskPriority } from "@prisma/client";
import { handleApiError, requireAuth } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") || "").trim();
    const workspaceId = url.searchParams.get("workspaceId");
    const status = url.searchParams.get("status");
    const priority = url.searchParams.get("priority") as TaskPriority | null;
    const assigneeId = url.searchParams.get("assigneeId");
    const labelId = url.searchParams.get("labelId");
    const due = url.searchParams.get("due"); // overdue | upcoming | none
    const sort = url.searchParams.get("sort") || "updated";

    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: user.id },
      select: { workspaceId: true, role: true },
    });

    const allowedWsIds = memberships
      .filter((m) => !workspaceId || m.workspaceId === workspaceId)
      .map((m) => m.workspaceId);

    if (allowedWsIds.length === 0) {
      return NextResponse.json({
        projects: [],
        tasks: [],
        members: [],
        labels: [],
      });
    }

    const adminWsIds = memberships
      .filter((m) => m.role === Role.OWNER || m.role === Role.ADMIN)
      .map((m) => m.workspaceId);

    const projectFilter = {
      workspaceId: { in: allowedWsIds },
      isArchived: false,
      OR: [
        { workspaceId: { in: adminWsIds } },
        { members: { some: { userId: user.id } } },
      ],
    };

    const now = new Date();
    const taskOrderBy =
      sort === "dueDate"
        ? [{ dueDate: "asc" as const }]
        : sort === "priority"
        ? [{ priority: "desc" as const }]
        : sort === "alpha"
        ? [{ title: "asc" as const }]
        : [{ updatedAt: "desc" as const }];

    const [projects, tasks, members, labels] = await Promise.all([
      prisma.project.findMany({
        where: {
          ...projectFilter,
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { key: { contains: q, mode: "insensitive" } },
                  { description: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          name: true,
          key: true,
          color: true,
          status: true,
          dueDate: true,
        },
        take: 20,
      }),
      prisma.task.findMany({
        where: {
          project: projectFilter,
          ...(q
            ? {
                OR: [
                  { title: { contains: q, mode: "insensitive" } },
                  { description: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
          ...(status ? { status: { equals: status, mode: "insensitive" } } : {}),
          ...(priority && Object.values(TaskPriority).includes(priority)
            ? { priority }
            : {}),
          ...(assigneeId ? { assignees: { some: { userId: assigneeId } } } : {}),
          ...(labelId ? { labels: { some: { labelId } } } : {}),
          ...(due === "overdue"
            ? { dueDate: { lt: now }, completedAt: null }
            : due === "upcoming"
            ? { dueDate: { gte: now }, completedAt: null }
            : {}),
        },
        include: {
          project: { select: { id: true, name: true, key: true, color: true } },
          assignees: {
            include: {
              user: { select: { id: true, name: true, image: true } },
            },
          },
          labels: { include: { label: true } },
        },
        orderBy: taskOrderBy,
        take: 60,
      }),
      prisma.workspaceMember.findMany({
        where: {
          workspaceId: { in: allowedWsIds },
          ...(q
            ? {
                user: {
                  OR: [
                    { name: { contains: q, mode: "insensitive" } },
                    { email: { contains: q, mode: "insensitive" } },
                  ],
                },
              }
            : {}),
        },
        include: {
          user: {
            select: { id: true, name: true, email: true, image: true, jobTitle: true },
          },
        },
        take: 30,
      }),
      prisma.label.findMany({
        where: {
          workspaceId: { in: allowedWsIds },
          ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
        },
        take: 30,
      }),
    ]);

    // Deduplicate members across workspaces
    const uniqueMembersMap = new Map<string, (typeof members)[number]["user"] & { role: Role }>();
    for (const m of members) {
      if (!uniqueMembersMap.has(m.user.id)) {
        uniqueMembersMap.set(m.user.id, { ...m.user, role: m.role });
      }
    }

    return NextResponse.json({
      projects,
      tasks,
      members: Array.from(uniqueMembersMap.values()),
      labels,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
