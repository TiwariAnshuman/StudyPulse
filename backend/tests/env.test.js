import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvironment(overrides = {}) {
  const childEnvironment = {
    PATH: process.env.PATH,
    SystemRoot: process.env.SystemRoot,
    NODE_ENV: "development",
    PORT: "5000",
    MONGODB_URI: "mongodb://127.0.0.1:27017/studypulse_test",
    JWT_SECRET: "test-secret-with-more-than-thirty-two-characters",
    CLIENT_ORIGIN: "http://localhost:5173",
    RESEND_API_KEY: "",
    RESEND_FROM_EMAIL: "",
    FRONTEND_URL: "",
    DOTENV_CONFIG_PATH: resolve(backendDirectory, "tests", "missing.env"),
    ...overrides,
  };

  return spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      "import { env } from './src/config/env.js'; console.log(env.FRONTEND_URL ?? '')",
    ],
    {
      cwd: backendDirectory,
      env: childEnvironment,
      encoding: "utf8",
    },
  );
}

test("CLIENT_ORIGIN supplies the development reset-link URL", () => {
  const result = loadEnvironment({
    RESEND_API_KEY: "test_key",
    RESEND_FROM_EMAIL: "sender@example.com",
  });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "http://localhost:5173");
});

test("production selects an HTTPS CLIENT_ORIGIN when FRONTEND_URL is unset", () => {
  const result = loadEnvironment({
    NODE_ENV: "production",
    CLIENT_ORIGIN:
      "http://localhost:5173,https://studypulse-web.onrender.com",
    RESEND_API_KEY: "test_key",
    RESEND_FROM_EMAIL: "sender@example.com",
  });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "https://studypulse-web.onrender.com");
});

test("FRONTEND_URL remains an explicit reset-link override", () => {
  const result = loadEnvironment({
    NODE_ENV: "production",
    CLIENT_ORIGIN: "https://studypulse-web.onrender.com",
    RESEND_API_KEY: "test_key",
    RESEND_FROM_EMAIL: "sender@example.com",
    FRONTEND_URL: "https://reset.example.com",
  });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "https://reset.example.com");
});

test("partial Resend credentials are rejected during startup", () => {
  const result = loadEnvironment({
    RESEND_API_KEY: "test_key",
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /RESEND_FROM_EMAIL/);
});
