import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), ".pgdata");
const pidFile = path.join(dataDir, "postmaster.pid");

async function main() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Clean up stale pid if process died unexpectedly
  if (fs.existsSync(pidFile)) {
    const pidContent = fs.readFileSync(pidFile, "utf8").split("\n")[0]?.trim();
    const pid = Number(pidContent);
    if (pid) {
      try {
        process.kill(pid, 0);
        console.log(`PostgreSQL already running with PID ${pid} on port 5432.`);
        process.exit(0);
      } catch {
        fs.rmSync(pidFile, { force: true });
      }
    }
  }

  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: "postgres",
    password: "postgres",
    port: 5432,
    persistent: true,
  });

  const isInitialized = fs.existsSync(path.join(dataDir, "PG_VERSION"));
  if (!isInitialized) {
    console.log("Initializing local PostgreSQL cluster in .pgdata...");
    await pg.initialise();
  }

  console.log("Starting local PostgreSQL server on 127.0.0.1:5432...");
  await pg.start();

  try {
    await pg.createDatabase("projectflow");
    console.log("Created database 'projectflow'.");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.includes("already exists")) {
      console.log("Database check:", msg);
    }
  }

  console.log("Local PostgreSQL is ready at postgresql://postgres:postgres@127.0.0.1:5432/projectflow");

  const shutdown = async () => {
    console.log("Stopping local PostgreSQL...");
    await pg.stop();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start local PostgreSQL:", err);
  process.exit(1);
});
