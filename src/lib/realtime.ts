import crypto from "node:crypto";
import type { Server as SocketIOServer } from "socket.io";

export type RealtimeEventName =
  | "task:created"
  | "task:updated"
  | "task:deleted"
  | "task:moved"
  | "column:updated"
  | "comment:created"
  | "comment:updated"
  | "comment:deleted"
  | "member:invited"
  | "member:joined"
  | "notification:created";

declare global {
  var __pfIo: SocketIOServer | undefined;
}

function getIo(): SocketIOServer | undefined {
  return globalThis.__pfIo;
}

function buildEnvelope<T>(event: RealtimeEventName, payload: T) {
  return {
    eventId: crypto.randomUUID(),
    event,
    timestamp: new Date().toISOString(),
    payload,
  };
}

export function emitProjectEvent<T>(
  projectId: string,
  event: RealtimeEventName,
  payload: T
) {
  const io = getIo();
  if (!io) return;
  io.to(`project:${projectId}`).emit(event, buildEnvelope(event, payload));
}

export function emitWorkspaceEvent<T>(
  workspaceId: string,
  event: RealtimeEventName,
  payload: T
) {
  const io = getIo();
  if (!io) return;
  io.to(`workspace:${workspaceId}`).emit(event, buildEnvelope(event, payload));
}

export function emitUserEvent<T>(
  userId: string,
  event: RealtimeEventName,
  payload: T
) {
  const io = getIo();
  if (!io) return;
  io.to(`user:${userId}`).emit(event, buildEnvelope(event, payload));
}
