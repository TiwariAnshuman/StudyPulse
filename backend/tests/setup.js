import "dotenv/config";

process.env.STUDYPULSE_TEST_HAS_MONGODB_URI ??= String(
  Boolean(process.env.MONGODB_URI),
);
process.env.NODE_ENV = "test";
process.env.MONGODB_URI ??=
  "mongodb://127.0.0.1:27017/studypulse_dev";
process.env.JWT_SECRET =
  "studypulse-unit-test-secret-that-is-at-least-32-characters";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.RESEND_API_KEY = "";
process.env.RESEND_FROM_EMAIL = "";
process.env.FRONTEND_URL = "http://localhost:5173";
