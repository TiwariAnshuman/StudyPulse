import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";

import ActiveTimer from "../src/modules/studyTimer/activeTimer.model.js";
import StudySession from "../src/modules/StudySessions/studySession.model.js";
import TestResult from "../src/modules/tests/test.model.js";
import User from "../src/models/User.js";
import PasswordResetToken from "../src/models/PasswordResetToken.js";
import RefreshSession from "../src/models/RefreshSession.js";
import Subject from "../src/models/Subject.js";
import Task from "../src/models/Task.js";
import { env } from "../src/config/env.js";
import { hashPassword } from "../src/modules/auth/password.service.js";
import { deleteUserAccount } from "../src/modules/users/user.service.js";

const testMongoUri = process.env.TEST_MONGODB_URI;

function getDatabaseName(uri) {
  return decodeURIComponent(
    new URL(uri).pathname.replace(/^\/+/, "").split("/")[0] ?? "",
  );
}

function createIsolatedTestUri(uri) {
  if (process.env.STUDYPULSE_TEST_HAS_MONGODB_URI !== "true") {
    throw new Error(
      "Configure the application MONGODB_URI before running database integration tests.",
    );
  }

  if (!uri || uri === env.MONGODB_URI) {
    throw new Error("TEST_MONGODB_URI must be different from MONGODB_URI.");
  }

  const parsedUri = new URL(uri);
  const productionUri = new URL(env.MONGODB_URI);
  const configuredDatabase = getDatabaseName(uri);
  const productionDatabase = getDatabaseName(env.MONGODB_URI);
  const isLocalHost = ["localhost", "127.0.0.1", "::1"].includes(
    parsedUri.hostname,
  );

  if (!/(^|[_-])test([_-]|$)/i.test(configuredDatabase)) {
    throw new Error("TEST_MONGODB_URI database name must contain 'test'.");
  }

  if (
    parsedUri.hostname === productionUri.hostname &&
    configuredDatabase === productionDatabase
  ) {
    throw new Error("Tests cannot use the configured application database.");
  }

  if (
    parsedUri.hostname === productionUri.hostname &&
    !isLocalHost
  ) {
    throw new Error(
      "Use a separate MongoDB host for integration tests, not the production cluster.",
    );
  }

  parsedUri.pathname = `/${configuredDatabase}_run_${randomUUID().replace(/-/g, "")}`;
  return parsedUri.toString();
}

test(
  "account deletion removes only the target account's documents in MongoDB",
  { skip: !testMongoUri },
  async () => {
    const isolatedUri = createIsolatedTestUri(testMongoUri);
    const ownerPassword = "integration-password-123";
    let owner;
    let otherUser;

    try {
      await mongoose.connect(isolatedUri, {
        serverSelectionTimeoutMS: 5000,
      });

      const passwordHash = await hashPassword(ownerPassword);
      owner = await User.create({
        displayName: "Deletion Test Owner",
        emailNormalized: `owner-${randomUUID()}@example.invalid`,
        passwordHash,
      });
      otherUser = await User.create({
        displayName: "Deletion Test Other",
        emailNormalized: `other-${randomUUID()}@example.invalid`,
        passwordHash,
      });

      for (const model of [
        Subject,
        Task,
        StudySession,
        ActiveTimer,
        TestResult,
      ]) {
        await model.collection.insertOne({ ownerId: owner._id });
        await model.collection.insertOne({ ownerId: otherUser._id });
      }

      for (const user of [owner, otherUser]) {
        await RefreshSession.collection.insertOne({
          userId: user._id,
          tokenHash: randomUUID(),
          previousTokenHashes: [],
          tokenVersion: user.tokenVersion,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          revokedAt: null,
        });
        await PasswordResetToken.collection.insertOne({
          userId: user._id,
          tokenHash: randomUUID(),
          userTokenVersion: user.tokenVersion,
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        });
      }

      await deleteUserAccount(owner._id.toString(), ownerPassword);

      for (const model of [
        Subject,
        Task,
        StudySession,
        ActiveTimer,
        TestResult,
      ]) {
        assert.equal(
          await model.countDocuments({ ownerId: owner._id }),
          0,
          `${model.modelName} owned by deleted user should be removed`,
        );
        assert.equal(
          await model.countDocuments({ ownerId: otherUser._id }),
          1,
          `${model.modelName} owned by another user should remain`,
        );
      }

      assert.equal(await RefreshSession.countDocuments({ userId: owner._id }), 0);
      assert.equal(await PasswordResetToken.countDocuments({ userId: owner._id }), 0);
      assert.equal(await User.countDocuments({ _id: owner._id }), 0);
      assert.equal(await RefreshSession.countDocuments({ userId: otherUser._id }), 1);
      assert.equal(await PasswordResetToken.countDocuments({ userId: otherUser._id }), 1);
      assert.equal(await User.countDocuments({ _id: otherUser._id }), 1);
    } finally {
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase();
      }
      await mongoose.disconnect();
    }
  },
);
