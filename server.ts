import http from "node:http";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { Role } from "@prisma/client";
import {
  getUserFromSessionToken,
  parseCookieHeader,
  SESSION_COOKIE_NAME,
} from "./src/lib/session-core";
import { prisma } from "./src/lib/prisma";

try {
  process.loadEnvFile?.(".env");
} catch {
  // Environment variables may already be injected in production
}

const isProd = process.argv.includes("--prod") || process.env.NODE_ENV === "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev: !isProd, hostname, port });
const handle = app.getRequestHandler();

async function bootstrap() {
  await app.prepare();

  const server = http.createServer((req, res) => {
    handle(req, res);
  });

  const io = new SocketIOServer(server, {
    path: "/socket.io",
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || true,
      credentials: true,
    },
  });

  globalThis.__pfIo = io;

  // Authenticate every socket handshake via HTTP-only session cookie + PostgreSQL Session check
  io.use(async (socket, nextMiddleware) => {
    try {
      const token = parseCookieHeader(
        socket.request.headers.cookie,
        SESSION_COOKIE_NAME
      );
      const user = await getUserFromSessionToken(token);
      if (!user) {
        return nextMiddleware(new Error("Unauthorized"));
      }
      socket.data.user = user;
      return nextMiddleware();
    } catch {
      return nextMiddleware(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    socket.join(`user:${user.id}`);

    socket.on("join:workspace", async (workspaceId: string) => {
      if (typeof workspaceId !== "string" || !workspaceId) return;
      const member = await prisma.workspaceMember.findUnique({
        where: { workspaceId_userId: { workspaceId, userId: user.id } },
      });
      if (member) {
        socket.join(`workspace:${workspaceId}`);
      }
    });

    socket.on("leave:workspace", (workspaceId: string) => {
      if (typeof workspaceId !== "string") return;
      socket.leave(`workspace:${workspaceId}`);
    });

    socket.on("join:project", async (projectId: string) => {
      if (typeof projectId !== "string" || !projectId) return;
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          members: { where: { userId: user.id } },
          workspace: { include: { members: { where: { userId: user.id } } } },
        },
      });
      if (!project) return;
      const isProjectMember = project.members.length > 0;
      const wsRole = project.workspace.members[0]?.role;
      const isWsAdmin = wsRole === Role.OWNER || wsRole === Role.ADMIN;
      if (isProjectMember || isWsAdmin) {
        socket.join(`project:${projectId}`);
      }
    });

    socket.on("leave:project", (projectId: string) => {
      if (typeof projectId !== "string") return;
      socket.leave(`project:${projectId}`);
    });
  });

  server.listen(port, hostname, () => {
    console.log(
      `> ProjectFlow (${isProd ? "production" : "development"}) listening on http://localhost:${port}`
    );
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start ProjectFlow server:", err);
  process.exit(1);
});
