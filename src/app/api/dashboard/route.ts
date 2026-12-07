import { NextResponse } from "next/server";
import { ProjectStatus, Role } from "@prisma/client";
import { handleApiError, requireAuth } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const user = await requireAuth();
    const url = new URL(request.url);
    const requestedWorkspaceId = url.searchParams.get("workspaceId");

    const memberships = await prisma.workspaceMember.findMany({
      where: {
        userId: user.id,
        workspace: { isArchived: false },
      },
      include: {
        workspace: {
          include: {
            _count: {
              select: { members: true, projects: true },
            },
          },
        },
      },
      orderBy: { workspace: { createdAt: "asc" } },
    });

    const workspaces = memberships.map((m) => ({
      ...m.workspace,
      role: m.role,
    }));

    const activeWorkspace =
      workspaces.find((w) => w.id === requestedWorkspaceId) ??
      workspaces[0] ??
      null;

    if (!activeWorkspace) {
      return NextResponse.json({
        workspaces: [],
        activeWorkspace: null,
        stats: {
          totalProjects: 0,
          activeProjects: 0,
          totalAssignedTasks: 0,
          completedTasks: 0,
          pendingTasks: 0,
          overdueTasks: 0,
        },
        recentProjects: [],
        myTasks: [],
        activities: [],
      });
    }

    const isWsAdmin =
      activeWorkspace.role === Role.OWNER ||
      activeWorkspace.role === Role.ADMIN;

    const projectFilter = isWsAdmin
      ? { workspaceId: activeWorkspace.id, isArchived: false }
      : {
          workspaceId: activeWorkspace.id,
          isArchived: false,
          members: { some: { userId: user.id } },
        };

    const projects = await prisma.project.findMany({
      where: projectFilter,
      include: {
        owner: { select: { id: true, name: true, image: true } },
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
      take: 8,
    });

    const allAuthorizedProjectsCount = await prisma.project.count({
      where: projectFilter,
    });
    const activeProjectsCount = await prisma.project.count({
      where: { ...projectFilter, status: ProjectStatus.ACTIVE },
    });

    const myTasks = await prisma.task.findMany({
      where: {
        project: projectFilter,
        assignees: { some: { userId: user.id } },
      },
      include: {
        project: { select: { id: true, name: true, key: true, color: true } },
        column: { select: { id: true, name: true } },
        assignees: {
          include: {
            user: { select: { id: true, name: true, image: true } },
          },
        },
      },
      orderBy: [{ dueDate: "asc" }, { updatedAt: "desc" }],
      take: 25,
    });

    const now = new Date();
    const completedTasks = myTasks.filter(
      (t) => t.completedAt !== null || t.status.toLowerCase() === "done"
    ).length;
    const overdueTasks = myTasks.filter(
      (t) =>
        t.dueDate &&
        t.dueDate < now &&
        t.completedAt === null &&
        t.status.toLowerCase() !== "done"
    ).length;
    const pendingTasks = myTasks.length - completedTasks;

    const recentProjects = projects.map((p) => {
      const total = p.tasks.length;
      const done = p.tasks.filter(
        (t) => t.completedAt !== null || t.status.toLowerCase() === "done"
      ).length;
      const progress = total === 0 ? 0 : Math.round((done / total) * 100);
      return {
        id: p.id,
        name: p.name,
        key: p.key,
        description: p.description,
        status: p.status,
        color: p.color,
        dueDate: p.dueDate,
        startDate: p.startDate,
        owner: p.owner,
        members: p.members.map((m) => m.user),
        taskCount: total,
        completedTaskCount: done,
        progress,
      };
    });

    const authorizedProjectIds = projects.map((p) => p.id);
    const activities = await prisma.activity.findMany({
      where: {
        workspaceId: activeWorkspace.id,
        OR: [
          { projectId: null },
          { projectId: { in: authorizedProjectIds } },
        ],
      },
      include: {
        actor: { select: { id: true, name: true, image: true } },
        project: { select: { id: true, name: true, key: true } },
        task: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 15,
    });

    return NextResponse.json({
      workspaces,
      activeWorkspace,
      stats: {
        totalProjects: allAuthorizedProjectsCount,
        activeProjects: activeProjectsCount,
        totalAssignedTasks: myTasks.length,
        completedTasks,
        pendingTasks,
        overdueTasks,
      },
      recentProjects,
      myTasks,
      activities,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
