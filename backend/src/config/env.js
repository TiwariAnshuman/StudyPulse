
import "dotenv/config";
import { z } from "zod";

const optionalEnvironmentValue = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === ""
      ? undefined
      : value,
  z.string().trim().min(1).optional(),
);

const envSchema = z.object({
  PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(5000),

  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("production"),

  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required"),

  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters long"),

  CLIENT_ORIGIN: z
    .string()
    .min(1, "CLIENT_ORIGIN is required"),

  RESEND_API_KEY: optionalEnvironmentValue,
  RESEND_FROM_EMAIL: optionalEnvironmentValue,
  FRONTEND_URL: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === ""
        ? undefined
        : value,
    z.string().url().optional(),
  ),
}).superRefine((configuration, context) => {
  const emailConfigurationFields = [
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
    "FRONTEND_URL",
  ];
  const hasAnyResendConfiguration = [
    "RESEND_API_KEY",
    "RESEND_FROM_EMAIL",
  ].some(
    (field) => configuration[field],
  );
  const emailConfigurationIsRequired =
    configuration.NODE_ENV === "production" || hasAnyResendConfiguration;

  if (emailConfigurationIsRequired) {
    for (const field of emailConfigurationFields) {
      if (configuration[field]) continue;

      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [field],
        message:
          configuration.NODE_ENV === "production"
            ? `${field} is required in production`
            : `${field} is required when Resend email is configured`,
      });
    }
  }

  if (
    configuration.NODE_ENV === "production" &&
    configuration.FRONTEND_URL &&
    new URL(configuration.FRONTEND_URL).protocol !== "https:"
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["FRONTEND_URL"],
      message: "FRONTEND_URL must use HTTPS in production",
    });
  }
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment configuration:");

  console.error(
    result.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  );

  process.exit(1);
}

export const env = result.data;

const configuredOrigins = env.CLIENT_ORIGIN
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

export function isClientOriginAllowed(origin) {
  if (!origin) return true;

  if (configuredOrigins.includes(origin)) return true;

  if (env.NODE_ENV !== "production") {
    try {
      const url = new URL(origin);
      return (
        (url.hostname === "localhost" || url.hostname === "127.0.0.1") &&
        url.protocol === "http:"
      );
    } catch {
      return false;
    }
  }

  return false;
}
