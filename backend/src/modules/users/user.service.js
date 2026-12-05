
import mongoose from "mongoose";
import User from "../../models/User.js";
import ActiveTimer from "../studyTimer/activeTimer.model.js";
import StudySession from "../StudySessions/studySession.model.js";
import TestResult from "../tests/test.model.js";
import PasswordResetToken from "../../models/PasswordResetToken.js";
import RefreshSession from "../../models/RefreshSession.js";
import Subject from "../../models/Subject.js";
import Task from "../../models/Task.js";
import { supportsMongoTransactions } from "../../config/database.js";
import { verifyPassword } from "../auth/password.service.js";

const createServiceError = (
  message,
  statusCode = 400,
  code = "VALIDATION_ERROR"
) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;

  return error;
};

export const updateUserSettings = async (userId, payload) => {
  const user = await User.findById(userId).select(
    "displayName timezone examPreset dailyTargetMinutes heatmapThresholds"
  );

  if (!user) {
    throw createServiceError(
      "User account was not found.",
      404,
      "USER_NOT_FOUND"
    );
  }

  // Update only the settings explicitly provided.
  if (payload.displayName !== undefined) {
    user.displayName = payload.displayName;
  }

  if (payload.timezone !== undefined) {
    user.timezone = payload.timezone;
  }

  if (payload.examPreset !== undefined) {
    user.examPreset = payload.examPreset;
  }

  if (payload.dailyTargetMinutes !== undefined) {
    user.dailyTargetMinutes = payload.dailyTargetMinutes;
  }

  if (payload.heatmapThresholds !== undefined) {
    user.heatmapThresholds = payload.heatmapThresholds;
  }

  // Run Mongoose schema and nested threshold validation.
  await user.save();

  return {
    id: user._id.toString(),
    displayName: user.displayName,
    timezone: user.timezone,
    examPreset: user.examPreset ?? null,
    dailyTargetMinutes: user.dailyTargetMinutes ?? null,
    heatmapThresholds: {
      level1MaxMinutes:
        user.heatmapThresholds.level1MaxMinutes,
      level2MaxMinutes:
        user.heatmapThresholds.level2MaxMinutes,
      level3MaxMinutes:
        user.heatmapThresholds.level3MaxMinutes,
    },
  };
};

async function deleteOwnedAccountData(userId, session) {
  const options = session ? { session } : {};

  await TestResult.deleteMany({ ownerId: userId }, options);
  await StudySession.deleteMany({ ownerId: userId }, options);
  await ActiveTimer.deleteMany({ ownerId: userId }, options);
  await Task.deleteMany({ ownerId: userId }, options);
  await Subject.deleteMany({ ownerId: userId }, options);
  await PasswordResetToken.deleteMany({ userId }, options);
  await RefreshSession.deleteMany({ userId }, options);

  await User.deleteOne({ _id: userId }, options);
}

export async function deleteUserAccount(userId, currentPassword) {
  const user = await User.findById(userId).select("+passwordHash");

  if (!user || !(await verifyPassword(user, currentPassword))) {
    throw createServiceError(
      "Current password is incorrect.",
      401,
      "INVALID_CURRENT_PASSWORD",
    );
  }

  if (await supportsMongoTransactions()) {
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        await deleteOwnedAccountData(user._id, session);
      });
    } finally {
      await session.endSession();
    }

    return;
  }

  await deleteOwnedAccountData(user._id);
}
