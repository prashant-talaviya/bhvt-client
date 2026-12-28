const { spawnSync } = require("node:child_process");
const env = {
  ...process.env,
  NEXT_PUBLIC_API_BASE_URL: "http://localhost:3310/api/v1",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3311",
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: "test-cloud",
  BHAVYTA_E2E: "1",
};
for (const args of [
  ["node_modules/next/dist/bin/next", "build"],
  ["node_modules/@playwright/test/cli.js", "test"],
]) {
  const run = spawnSync(process.execPath, args, { env, stdio: "inherit" });
  if (run.status !== 0) process.exit(run.status ?? 1);
}
