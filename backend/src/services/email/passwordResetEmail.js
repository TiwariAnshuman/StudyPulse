import { Resend } from "resend";

import { env } from "../../config/env.js";

let resendClient;

function getSafeErrorMessage(error) {
  if (typeof error?.message !== "string") return undefined;

  const message = Array.from(error.message.slice(0, 1000), (character) => {
    const codePoint = character.codePointAt(0);
    return codePoint < 32 || codePoint === 127 ? " " : character;
  })
    .join("")
    .replace(/\s+/g, " ")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[email]")
    .replace(/https?:\/\/\S+/gi, "[url]")
    .replace(/\bre_[A-Za-z0-9_-]+\b/g, "[redacted]")
    .trim()
    .slice(0, 240);

  return message || undefined;
}

function getSafeStatusCode(error) {
  const statusCode = error?.statusCode;

  return Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599
    ? statusCode
    : undefined;
}

function createDeliveryError(
  errorType = "EmailProviderError",
  providerError = null,
) {
  const error = new Error("Password reset email could not be delivered.");
  error.code = "EMAIL_DELIVERY_FAILED";
  error.providerErrorName = errorType;

  const providerErrorMessage = getSafeErrorMessage(providerError);
  if (providerErrorMessage) {
    error.providerErrorMessage = providerErrorMessage;
  }

  const providerStatusCode = getSafeStatusCode(providerError);
  if (providerStatusCode) {
    error.providerStatusCode = providerStatusCode;
  }

  return error;
}

function getSafeErrorType(error) {
  const errorType =
    typeof error?.name === "string" ? error.name : "EmailProviderError";

  return /^[A-Za-z0-9_]{1,60}$/.test(errorType)
    ? errorType
    : "EmailProviderError";
}

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendPasswordResetEmail(
  email,
  resetUrl,
  client = null,
) {
  if (
    !env.RESEND_API_KEY ||
    !env.RESEND_FROM_EMAIL ||
    !env.FRONTEND_URL
  ) {
    throw createDeliveryError("ConfigurationError");
  }

  const emailClient =
    client ??
    (resendClient ??= new Resend(env.RESEND_API_KEY));
  const safeResetUrl = escapeHtml(resetUrl);
  const text = [
    "Reset your StudyPulse password",
    "",
    `Use this link within 20 minutes: ${resetUrl}`,
    "",
    "If you did not request a password reset, you can ignore this email.",
  ].join("\n");

  try {
    const { error } = await emailClient.emails.send({
      from: env.RESEND_FROM_EMAIL,
      to: [email],
      subject: "Reset your StudyPulse password",
      html: `
        <div style="background:#f6f7f5;padding:32px 16px;font-family:Arial,sans-serif;color:#17211b">
          <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4e9e5;border-radius:16px;padding:32px">
            <p style="margin:0 0 20px;color:#426b57;font-size:14px;font-weight:700">StudyPulse</p>
            <h1 style="margin:0 0 16px;font-size:24px">Reset your password</h1>
            <p style="font-size:16px;line-height:1.6">We received a request to reset the password for your StudyPulse account.</p>
            <p style="margin:28px 0">
              <a href="${safeResetUrl}" style="display:inline-block;background:#426b57;color:#ffffff;text-decoration:none;padding:14px 22px;border-radius:10px;font-weight:700">Reset password</a>
            </p>
            <p style="font-size:14px;line-height:1.6">This link expires in 20 minutes and can only be used once.</p>
            <p style="font-size:14px;line-height:1.6">If you did not request this change, ignore this email. Your password will not change.</p>
            <p style="margin:28px 0 0;color:#69756d;font-size:12px">If the button does not work, copy this link into your browser:<br>${safeResetUrl}</p>
          </div>
        </div>
      `,
      text,
    });

    if (error) {
      throw createDeliveryError(getSafeErrorType(error), error);
    }
  } catch (error) {
    if (error.code === "EMAIL_DELIVERY_FAILED") {
      throw error;
    }

    throw createDeliveryError(getSafeErrorType(error), error);
  }
}
