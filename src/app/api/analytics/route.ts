import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { format, subDays } from "date-fns";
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
      return NextResponse.json({
        summary: {
          totalTasks: 0,
          completedTasks: 0,
          pendingTasks: 0,
          inProgressTasks: 0,
          overdueTasks: 0,
          completionRate: 0,
        },
        statusDistribution: [],
        priorityDistribution: [],
        memberWorkload: [],
        projectProgress: [],
        completionTrends: [],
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

    const [projects, tasks] = await Promise.all([
      prisma.project.findMany({
        where: projectFilter,
        include: {
          tasks: {
            select: { id: true, status: true, completedAt: true },
          },
        },
      }),
      prisma.task.findMany({
        where: { project: projectFilter },
        include: {
          assignees: {
            include: {
              user: { select: { id: true, name: true, image: true } },
            },
          },
        },
      }),
    ]);

    const now = new Date();
    const isCompleted = (t: (typeof tasks)[number]) =>
      t.completedAt !== null || t.status.toLowerCase() === "done";

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(isCompleted).length;
    const inProgressTasks = tasks.filter(
      (t) =>
        !isCompleted(t) &&
        (t.status.toLowerCase().includes("progress") ||
          t.status.toLowerCase().includes("review"))
    ).length;
    const overdueTasks = tasks.filter(
      (t) => !isCompleted(t) && t.dueDate !== null && t.dueDate < now
    ).length;
    const pendingTasks = totalTasks - completedTasks;
    const completionRate =
      totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

    // Status distribution
    const statusCounts = new Map<string, number>();
    for (const t of tasks) {
      statusCounts.set(t.status, (statusCounts.get(t.status) ?? 0) + 1);
    }
    const statusDistribution = Array.from(statusCounts.entries()).map(
      ([name, count]) => ({ name, count })
    );

    // Priority distribution
    const priorityOrder = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
    const priorityDistribution = priorityOrder.map((priority) => ({
      priority,
      count: tasks.filter((t) => t.priority === priority).length,
    }));

    // Member workload
    const workloadMap = new Map<
      string,
      { id: string; name: string; total: number; completed: number; open: number }
    >();
    for (const t of tasks) {
      const done = isCompleted(t);
      for (const a of t.assignees) {
        const cur = workloadMap.get(a.user.id) ?? {
          id: a.user.id,
          name: a.user.name,
          total: 0,
          completed: 0,
          open: 0,
        };
        cur.total += 1;
        if (done) cur.completed += 1;
        else cur.open += 1;
        workloadMap.set(a.user.id, cur);
      }
    }
    const memberWorkload = Array.from(workloadMap.values()).sort(
      (a, b) => b.total - a.total
    );

    // Project progress
    const projectProgress = projects.map((p) => {
      const total = p.tasks.length;
      const done = p.tasks.filter(
        (t) => t.completedAt !== null || t.status.toLowerCase() === "done"
      ).length;
      return {
        id: p.id,
        name: p.name,
        key: p.key,
        color: p.color,
        total,
        completed: done,
        progress: total === 0 ? 0 : Math.round((done / total) * 100),
      };
    });

    // 14-day completion trend
    const completionTrends = Array.from({ length: 14 }, (_, idx) => {
      const dayDate = subDays(now, 13 - idx);
      const dayKey = format(dayDate, "yyyy-MM-dd");
      const label = format(dayDate, "MMM d");
      const completedOnDay = tasks.filter(
        (t) => t.completedAt && format(t.completedAt, "yyyy-MM-dd") === dayKey
      ).length;
      const createdOnDay = tasks.filter(
        (t) => format(t.createdAt, "yyyy-MM-dd") === dayKey
      ).length;
      return { date: label, completed: completedOnDay, created: createdOnDay };
    });

    return NextResponse.json({
      summary: {
        totalTasks,
        completedTasks,
        pendingTasks,
        inProgressTasks,
        overdueTasks,
        completionRate,
      },
      statusDistribution,
      priorityDistribution,
      memberWorkload,
      projectProgress,
      completionTrends,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
