import { PrismaClient, ProjectStatus, Role, TaskPriority } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding ProjectFlow database...");

  const passwordHash = await bcrypt.hash("Password123!", 12);

  const alex = await prisma.user.upsert({
    where: { email: "alex@projectflow.dev" },
    update: {},
    create: {
      name: "Alex Rivera",
      email: "alex@projectflow.dev",
      emailVerified: new Date(),
      passwordHash,
      jobTitle: "Head of Product",
      bio: "Designing calm, collaborative software systems.",
    },
  });

  const maya = await prisma.user.upsert({
    where: { email: "maya@projectflow.dev" },
    update: {},
    create: {
      name: "Maya Chen",
      email: "maya@projectflow.dev",
      emailVerified: new Date(),
      passwordHash,
      jobTitle: "Staff Engineer",
      bio: "Distributed sync & real-time collaboration.",
    },
  });

  const liam = await prisma.user.upsert({
    where: { email: "liam@projectflow.dev" },
    update: {},
    create: {
      name: "Liam Patel",
      email: "liam@projectflow.dev",
      emailVerified: new Date(),
      passwordHash,
      jobTitle: "Product Designer",
      bio: "Spatial interfaces, motion, and Liquid Glass.",
    },
  });

  const sofia = await prisma.user.upsert({
    where: { email: "sofia@projectflow.dev" },
    update: {},
    create: {
      name: "Sofia Lindqvist",
      email: "sofia@projectflow.dev",
      emailVerified: new Date(),
      passwordHash,
      jobTitle: "QA & Release Lead",
      bio: "Ensuring zero-regression releases.",
    },
  });

  const workspace = await prisma.workspace.upsert({
    where: { slug: "nova-studio" },
    update: {},
    create: {
      name: "Nova Studio",
      slug: "nova-studio",
      description: "Core product design, platform engineering, and launch operations.",
      ownerId: alex.id,
      members: {
        create: [
          { userId: alex.id, role: Role.OWNER },
          { userId: maya.id, role: Role.ADMIN },
          { userId: liam.id, role: Role.MEMBER },
          { userId: sofia.id, role: Role.VIEWER },
        ],
      },
    },
  });

  const existingProjects = await prisma.project.count({
    where: { workspaceId: workspace.id },
  });

  if (existingProjects === 0) {
    const now = new Date();
    const day = 24 * 60 * 60 * 1000;

    const labels = await Promise.all([
      prisma.label.create({
        data: { workspaceId: workspace.id, name: "Design", color: "#8b5cf6" },
      }),
      prisma.label.create({
        data: { workspaceId: workspace.id, name: "Backend", color: "#3b82f6" },
      }),
      prisma.label.create({
        data: { workspaceId: workspace.id, name: "Security", color: "#ef4444" },
      }),
      prisma.label.create({
        data: { workspaceId: workspace.id, name: "Performance", color: "#10b981" },
      }),
      prisma.label.create({
        data: { workspaceId: workspace.id, name: "Urgent", color: "#f59e0b" },
      }),
    ]);

    const project1 = await prisma.project.create({
      data: {
        workspaceId: workspace.id,
        name: "Liquid Glass Design System",
        key: "LGDS",
        description: "Spatial frosted glass surfaces, motion primitives, and adaptive light/dark tokens.",
        status: ProjectStatus.ACTIVE,
        color: "#6366f1",
        ownerId: alex.id,
        startDate: new Date(now.getTime() - 14 * day),
        dueDate: new Date(now.getTime() + 18 * day),
        members: {
          create: [
            { userId: alex.id, role: Role.OWNER },
            { userId: maya.id, role: Role.ADMIN },
            { userId: liam.id, role: Role.MEMBER },
            { userId: sofia.id, role: Role.VIEWER },
          ],
        },
        boards: {
          create: {
            name: "Delivery Board",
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
        boards: { include: { columns: { orderBy: { position: "asc" } } } },
      },
    });

    const cols1 = project1.boards[0].columns;

    const t1 = await prisma.task.create({
      data: {
        projectId: project1.id,
        columnId: cols1[2].id,
        title: "Refine specular glass border reflections",
        description: "Tune top-edge highlight gradients and backdrop blur saturation across dark and light modes.",
        status: cols1[2].name,
        priority: TaskPriority.HIGH,
        position: 0,
        creatorId: alex.id,
        startDate: new Date(now.getTime() - 3 * day),
        dueDate: new Date(now.getTime() + 2 * day),
        assignees: { create: [{ userId: liam.id }, { userId: alex.id }] },
        labels: { create: [{ labelId: labels[0].id }] },
        checklists: {
          create: {
            title: "Contrast & Motion Checks",
            items: {
              create: [
                { title: "Verify WCAG AA text contrast on glass panels", isCompleted: true, position: 0 },
                { title: "Test prefers-reduced-motion fallback", isCompleted: false, position: 1 },
              ],
            },
          },
        },
      },
    });

    await prisma.task.create({
      data: {
        projectId: project1.id,
        columnId: cols1[1].id,
        title: "Implement responsive mobile drawer navigation",
        description: "Ensure touch targets and swipe ergonomics work cleanly on mobile viewports.",
        status: cols1[1].name,
        priority: TaskPriority.MEDIUM,
        position: 0,
        creatorId: maya.id,
        startDate: now,
        dueDate: new Date(now.getTime() + 5 * day),
        assignees: { create: [{ userId: liam.id }] },
        labels: { create: [{ labelId: labels[0].id }, { labelId: labels[3].id }] },
      },
    });

    await prisma.task.create({
      data: {
        projectId: project1.id,
        columnId: cols1[3].id,
        title: "Audit keyboard shortcuts for global command search",
        description: "Review Cmd/Ctrl+K focus trapping and arrow navigation accessibility.",
        status: cols1[3].name,
        priority: TaskPriority.URGENT,
        position: 0,
        creatorId: alex.id,
        startDate: new Date(now.getTime() - 5 * day),
        dueDate: new Date(now.getTime() - 1 * day), // overdue sample
        assignees: { create: [{ userId: maya.id }] },
        labels: { create: [{ labelId: labels[4].id }] },
      },
    });

    await prisma.task.create({
      data: {
        projectId: project1.id,
        columnId: cols1[4].id,
        title: "Ship adaptive theme token engine",
        description: "Dark, Light, and System theme persistence via CSS variables and React context.",
        status: cols1[4].name,
        priority: TaskPriority.HIGH,
        position: 0,
        creatorId: alex.id,
        startDate: new Date(now.getTime() - 10 * day),
        dueDate: new Date(now.getTime() - 2 * day),
        completedAt: new Date(now.getTime() - 2 * day),
        assignees: { create: [{ userId: alex.id }] },
        labels: { create: [{ labelId: labels[0].id }] },
      },
    });

    await prisma.task.create({
      data: {
        projectId: project1.id,
        columnId: cols1[0].id,
        title: "Add micro-interaction spring presets for drag cards",
        description: "Subtle elevation and tilt feedback during Kanban card drag operations.",
        status: cols1[0].name,
        priority: TaskPriority.LOW,
        position: 0,
        creatorId: liam.id,
        dueDate: new Date(now.getTime() + 10 * day),
        assignees: { create: [{ userId: liam.id }] },
      },
    });

    const project2 = await prisma.project.create({
      data: {
        workspaceId: workspace.id,
        name: "Realtime Sync Engine",
        key: "SYNC",
        description: "Authenticated Socket.IO rooms, optimistic Kanban mutations, and zero-duplicate event fanout.",
        status: ProjectStatus.ACTIVE,
        color: "#8b5cf6",
        ownerId: maya.id,
        startDate: new Date(now.getTime() - 7 * day),
        dueDate: new Date(now.getTime() + 25 * day),
        members: {
          create: [
            { userId: maya.id, role: Role.OWNER },
            { userId: alex.id, role: Role.ADMIN },
            { userId: liam.id, role: Role.MEMBER },
          ],
        },
        boards: {
          create: {
            name: "Engineering Board",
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
        boards: { include: { columns: { orderBy: { position: "asc" } } } },
      },
    });

    const cols2 = project2.boards[0].columns;

    await prisma.task.create({
      data: {
        projectId: project2.id,
        columnId: cols2[2].id,
        title: "Harden Socket.IO room authorization middleware",
        description: "Validate workspace and project membership in PostgreSQL on every room join.",
        status: cols2[2].name,
        priority: TaskPriority.URGENT,
        position: 0,
        creatorId: maya.id,
        dueDate: new Date(now.getTime() + 1 * day),
        assignees: { create: [{ userId: maya.id }] },
        labels: { create: [{ labelId: labels[1].id }, { labelId: labels[2].id }] },
      },
    });

    await prisma.task.create({
      data: {
        projectId: project2.id,
        columnId: cols2[4].id,
        title: "Database transaction wrappers for task reordering",
        description: "Ensure column transitions and positions persist atomically.",
        status: cols2[4].name,
        priority: TaskPriority.HIGH,
        position: 0,
        creatorId: maya.id,
        completedAt: new Date(now.getTime() - 1 * day),
        dueDate: new Date(now.getTime() - 1 * day),
        assignees: { create: [{ userId: maya.id }, { userId: alex.id }] },
        labels: { create: [{ labelId: labels[1].id }] },
      },
    });

    await prisma.comment.create({
      data: {
        taskId: t1.id,
        authorId: maya.id,
        content: "Looked at the specular highlights on dark surfaces — @Alex Rivera can we bump the top border opacity to 18%?",
        mentions: [alex.id],
      },
    });

    await prisma.notification.create({
      data: {
        userId: alex.id,
        actorId: maya.id,
        workspaceId: workspace.id,
        projectId: project1.id,
        taskId: t1.id,
        type: "COMMENT_MENTION",
        title: "Maya Chen mentioned you",
        message: "Maya mentioned you on \"Refine specular glass border reflections\"",
        link: `/projects/${project1.id}?task=${t1.id}`,
      },
    });

    await prisma.activity.createMany({
      data: [
        {
          workspaceId: workspace.id,
          projectId: project1.id,
          taskId: t1.id,
          actorId: alex.id,
          action: "TASK_CREATED",
          entityType: "TASK",
          entityId: t1.id,
          metadata: { title: t1.title },
        },
        {
          workspaceId: workspace.id,
          projectId: project1.id,
          taskId: t1.id,
          actorId: maya.id,
          action: "COMMENT_ADDED",
          entityType: "COMMENT",
          entityId: t1.id,
          metadata: { taskTitle: t1.title },
        },
      ],
    });
  }

  console.log("Seed complete. Demo account: alex@projectflow.dev / Password123!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
