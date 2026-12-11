import { spawnSync } from "node:child_process";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";

function runNpm(args) {
  const result = spawnSync(npm, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production") {
  runNpm(["run", "db:deploy"]);
  runNpm(["run", "db:seed"]);
}

runNpm(["exec", "--", "prisma", "generate"]);
runNpm(["exec", "--", "next", "build"]);
