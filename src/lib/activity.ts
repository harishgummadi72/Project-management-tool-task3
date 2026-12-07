import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { emitUserEvent } from "./realtime";

export async function recordActivity(
  params: {
    workspaceId: string;
    projectId?: string | null;
    taskId?: string | null;
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Record<string, unknown>;
  },
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma;
  return client.activity.create({
    data: {
      workspaceId: params.workspaceId,
      projectId: params.projectId ?? null,
      taskId: params.taskId ?? null,
      actorId: params.actorId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      metadata: (params.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}

export async function createNotificationAndEmit(params: {
  userId: string;
  actorId?: string | null;
  workspaceId?: string | null;
  projectId?: string | null;
  taskId?: string | null;
  type: string;
  title: string;
  message: string;
  link?: string | null;
}) {
  // Never notify yourself of your own action
  if (params.actorId && params.actorId === params.userId) {
    return null;
  }

  const notification = await prisma.notification.create({
    data: {
      userId: params.userId,
      actorId: params.actorId ?? null,
      workspaceId: params.workspaceId ?? null,
      projectId: params.projectId ?? null,
      taskId: params.taskId ?? null,
      type: params.type,
      title: params.title,
      message: params.message,
      link: params.link ?? null,
    },
    include: {
      actor: {
        select: { id: true, name: true, image: true },
      },
    },
  });

  emitUserEvent(params.userId, "notification:created", notification);
  return notification;
}
