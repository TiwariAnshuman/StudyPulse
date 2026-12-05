import { createHash, randomBytes } from "node:crypto";
import { URL } from "node:url";

import { env, isClientOriginAllowed } from "../../config/env.js";
import PasswordResetToken from "../../models/PasswordResetToken.js";
import RefreshSession from "../../models/RefreshSession.js";
import User from "../../models/User.js";
import { sendPasswordResetEmail } from "../../services/email/passwordResetEmail.js";
import { hashPassword } from "./password.service.js";

const RESET_TOKEN_TTL_MS = 20 * 60 * 1000;

function createResetError(message, statusCode, code) {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

export function hashResetToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function requestPasswordReset(
  email,
  { sendEmail = sendPasswordResetEmail, frontendOrigin } = {},
) {
  const user = await User.findOne({ emailNormalized: email }).select(
    "_id tokenVersion",
  );

  if (!user) return;

  const resetFrontendUrl =
    frontendOrigin && isClientOriginAllowed(frontendOrigin)
      ? frontendOrigin
      : env.FRONTEND_URL;

  if (!resetFrontendUrl) {
    throw createResetError(
      "Password reset email could not be delivered.",
      503,
      "EMAIL_DELIVERY_FAILED",
    );
  }

  await PasswordResetToken.deleteMany({ userId: user._id });

  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashResetToken(rawToken);
  const resetToken = await PasswordResetToken.create({
    userId: user._id,
    tokenHash,
    userTokenVersion: user.tokenVersion,
    expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
  });

  const resetUrl = new URL("/reset-password", resetFrontendUrl);
  resetUrl.hash = new URLSearchParams({ token: rawToken }).toString();

  try {
    await sendEmail(email, resetUrl.toString());
  } catch (error) {
    await PasswordResetToken.deleteOne({
      _id: resetToken._id,
      userId: user._id,
      tokenHash,
    });
    const deliveryError = createResetError(
      "Password reset email could not be delivered.",
      503,
      "EMAIL_DELIVERY_FAILED",
    );
    deliveryError.providerErrorName =
      typeof error?.providerErrorName === "string"
        ? error.providerErrorName
        : "EmailProviderError";
    if (typeof error?.providerErrorMessage === "string") {
      deliveryError.providerErrorMessage = error.providerErrorMessage;
    }
    if (Number.isInteger(error?.providerStatusCode)) {
      deliveryError.providerStatusCode = error.providerStatusCode;
    }
    throw deliveryError;
  }
}

export async function resetPassword(token, newPassword) {
  const resetToken = await PasswordResetToken.findOneAndDelete({
    tokenHash: hashResetToken(token),
    expiresAt: { $gt: new Date() },
  });

  if (!resetToken) {
    throw createResetError(
      "This reset link is invalid or expired. Request a new one.",
      400,
      "INVALID_RESET_TOKEN",
    );
  }

  const passwordHash = await hashPassword(newPassword);
  const user = await User.findOneAndUpdate(
    {
      _id: resetToken.userId,
      tokenVersion: resetToken.userTokenVersion,
    },
    {
      $set: { passwordHash },
      $inc: { tokenVersion: 1 },
    },
    { new: true },
  );

  if (!user) {
    throw createResetError(
      "This reset link is invalid or expired. Request a new one.",
      400,
      "INVALID_RESET_TOKEN",
    );
  }

  await Promise.all([
    PasswordResetToken.deleteMany({ userId: user._id }),
    RefreshSession.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ),
  ]);
}
