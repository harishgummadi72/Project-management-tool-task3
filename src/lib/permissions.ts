import { Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getCurrentUser, type SessionUser } from "./auth";
import { prisma } from "./prisma";

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const ROLE_WEIGHT: Record<Role, number> = {
  VIEWER: 1,
  MEMBER: 2,
  ADMIN: 3,
  OWNER: 4,
};

export function hasRequiredRole(actual: Role, required: Role): boolean {
  return ROLE_WEIGHT[actual] >= ROLE_WEIGHT[required];
}

/** Members may only update their own task workflow fields. */
export function canEditTask(
  role: Role,
  isAssignee: boolean,
  fields: readonly string[]
): boolean {
  if (hasRequiredRole(role, Role.ADMIN)) return true;
  return (
    role === Role.MEMBER &&
    isAssignee &&
    fields.every((field) => field === "status" || field === "columnId")
  );
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new ApiError(401, "Authentication required");
  }
  return user;
}

export async function requireWorkspaceAccess(
  workspaceId: string,
  userId: string,
  minRole: Role = Role.VIEWER
) {
  const member = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
    include: {
      workspace: true,
    },
  });

  if (!member) {
    throw new ApiError(403, "You do not have access to this workspace");
  }

  if (!hasRequiredRole(member.role, minRole)) {
    throw new ApiError(
      403,
      `Requires at least ${minRole} role in this workspace`
    );
  }

  return member;
}

export async function requireProjectAccess(
  projectId: string,
  userId: string,
  minRole: Role = Role.VIEWER
) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      members: {
        where: { userId },
      },
      workspace: {
        include: {
          members: {
            where: { userId },
          },
        },
      },
    },
  });

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const projectMembership = project.members[0];
  const workspaceMembership = project.workspace.members[0];

  // Workspace OWNER / ADMIN retain oversight access across workspace projects.
  // Regular workspace members/viewers must be explicit project members.
  let effectiveRole: Role | null = projectMembership?.role ?? null;
  if (
    !effectiveRole &&
    workspaceMembership &&
    (workspaceMembership.role === Role.OWNER ||
      workspaceMembership.role === Role.ADMIN)
  ) {
    effectiveRole = workspaceMembership.role;
  }

  if (!effectiveRole) {
    throw new ApiError(403, "You are not authorized to access this project");
  }

  if (!hasRequiredRole(effectiveRole, minRole)) {
    throw new ApiError(
      403,
      `Requires at least ${minRole} permission on this project`
    );
  }

  return {
    project,
    role: effectiveRole,
    workspaceRole: workspaceMembership?.role ?? null,
  };
}

export function handleApiError(err: unknown) {
  if (err instanceof ApiError) {
    return NextResponse.json(
      { error: err.message, details: err.details },
      { status: err.status }
    );
  }

  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  console.error("Unhandled API Error:", err);
  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 }
  );
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? "unknown";
  }
  return request.headers.get("x-real-ip") ?? "127.0.0.1";
}
