
import "dotenv/config";
import { z } from "zod";

const optionalEnvironmentValue = z.preprocess(
  (value) =>
    typeof value === "string" && value.trim() === ""
      ? undefined
      : value,
  z.string().trim().min(1).optional(),
);

function getFrontendUrl(configuration) {
  if (configuration.FRONTEND_URL) return configuration.FRONTEND_URL;

  const origins = configuration.CLIENT_ORIGIN
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  for (const origin of origins) {
    try {
      const url = new URL(origin);
      if (
        (url.protocol === "http:" || url.protocol === "https:") &&
        (configuration.NODE_ENV !== "production" ||
          url.protocol === "https:")
      ) {
        return url.origin;
      }
    } catch {
      continue;
    }
  }

  return undefined;
}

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
  const emailConfigurationFields = ["RESEND_API_KEY", "RESEND_FROM_EMAIL"];
  const hasAnyResendConfiguration = emailConfigurationFields.some(
    (field) => configuration[field],
  );
  const frontendUrl = getFrontendUrl(configuration);

  if (configuration.NODE_ENV === "production" || hasAnyResendConfiguration) {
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

    if (!frontendUrl) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["CLIENT_ORIGIN"],
        message:
          "CLIENT_ORIGIN must include a valid frontend origin or FRONTEND_URL must be set",
      });
    }
  }

  if (
    configuration.NODE_ENV === "production" &&
    frontendUrl &&
    new URL(frontendUrl).protocol !== "https:"
  ) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: [configuration.FRONTEND_URL ? "FRONTEND_URL" : "CLIENT_ORIGIN"],
      message: "The frontend URL must use HTTPS in production",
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

export const env = {
  ...result.data,
  FRONTEND_URL: getFrontendUrl(result.data),
};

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
