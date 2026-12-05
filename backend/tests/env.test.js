import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("partial Resend configuration is rejected during development startup", () => {
  const childEnvironment = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    NODE_ENV: "development",
    PORT: "5000",
    MONGODB_URI: "mongodb://127.0.0.1:27017/studypulse_test",
    JWT_SECRET: "test-secret-with-more-than-thirty-two-characters",
    CLIENT_ORIGIN: "http://localhost:5173",
    RESEND_API_KEY: "test_key",
    RESEND_FROM_EMAIL: "sender@example.com",
    FRONTEND_URL: "",
    DOTENV_CONFIG_PATH: resolve(backendDirectory, "tests", "missing.env"),
  };
  const result = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      "await import('./src/config/env.js')",
    ],
    {
      cwd: backendDirectory,
      env: childEnvironment,
      encoding: "utf8",
    },
  );

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /FRONTEND_URL/);
});
