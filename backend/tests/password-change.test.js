import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import argon2 from "argon2";

import PasswordResetToken from "../src/models/PasswordResetToken.js";
import RefreshSession from "../src/models/RefreshSession.js";
import User from "../src/models/User.js";
import {
  changePasswordUser,
  loginUser,
} from "../src/modules/auth/auth.service.js";
import { hashPassword } from "../src/modules/auth/password.service.js";
import { changePasswordSchema } from "../src/modules/auth/auth.validation.js";

test("change-password validation rejects mismatched and unchanged passwords", () => {
  const mismatched = changePasswordSchema.safeParse({
    currentPassword: "old-password-123",
    newPassword: "new-password-123",
    confirmPassword: "different-password",
  });
  const unchanged = changePasswordSchema.safeParse({
    currentPassword: "same-password-123",
    newPassword: "same-password-123",
    confirmPassword: "same-password-123",
  });

  assert.equal(mismatched.success, false);
  assert.equal(unchanged.success, false);
});

test("changePasswordUser verifies the current password and revokes sessions", async () => {
  const userId = new mongoose.Types.ObjectId();
  const oldPassword = "old-password-123";
  const newPassword = "new-password-456";
  const user = {
    _id: userId,
    passwordHash: await hashPassword(oldPassword),
    comparePassword(candidate) {
      return argon2.verify(this.passwordHash, candidate);
    },
  };
  const originalFindById = User.findById;
  const originalFindOne = User.findOne;
  const originalFindOneAndUpdate = User.findOneAndUpdate;
  const originalUpdateMany = RefreshSession.updateMany;
  const originalSessionCreate = RefreshSession.create;
  const originalResetDeleteMany = PasswordResetToken.deleteMany;
  let updatedPasswordHash;
  let revokedFilter;
  let resetTokenFilter;

  User.findById = () => ({
    select: async () => user,
  });
  User.findOneAndUpdate = async (filter, update) => {
    assert.equal(filter._id, userId);
    assert.equal(filter.passwordHash, user.passwordHash);
    updatedPasswordHash = update.$set.passwordHash;
    user.passwordHash = updatedPasswordHash;
    user.tokenVersion = update.$inc.tokenVersion;
    return user;
  };
  RefreshSession.updateMany = async (filter, update) => {
    revokedFilter = filter;
    assert.ok(update.$set.revokedAt instanceof Date);
  };
  PasswordResetToken.deleteMany = async (filter) => {
    resetTokenFilter = filter;
  };

  try {
    await changePasswordUser(userId.toString(), oldPassword, newPassword);

    assert.deepEqual(revokedFilter, {
      userId,
      revokedAt: null,
    });
    assert.deepEqual(resetTokenFilter, { userId });
    assert.equal(await argon2.verify(updatedPasswordHash, newPassword), true);
    assert.equal(await argon2.verify(updatedPasswordHash, oldPassword), false);

    User.findOne = () => ({
      select: async () => user,
    });
    RefreshSession.create = async (session) => ({
      ...session,
      _id: new mongoose.Types.ObjectId(),
    });
    const login = await loginUser({
      email: "student@example.com",
      password: newPassword,
    });
    assert.ok(login.accessToken);
    await assert.rejects(
      loginUser({ email: "student@example.com", password: oldPassword }),
      (error) => error.code === "INVALID_CREDENTIALS",
    );
  } finally {
    User.findById = originalFindById;
    User.findOne = originalFindOne;
    User.findOneAndUpdate = originalFindOneAndUpdate;
    RefreshSession.updateMany = originalUpdateMany;
    RefreshSession.create = originalSessionCreate;
    PasswordResetToken.deleteMany = originalResetDeleteMany;
  }
});

test("changePasswordUser rejects an incorrect current password", async () => {
  const originalFindById = User.findById;
  const user = {
    _id: new mongoose.Types.ObjectId(),
    comparePassword: async () => false,
  };
  let passwordUpdated = false;

  User.findById = () => ({
    select: async () => user,
  });
  const originalFindOneAndUpdate = User.findOneAndUpdate;
  User.findOneAndUpdate = async () => {
    passwordUpdated = true;
  };

  try {
    await assert.rejects(
      changePasswordUser(user._id.toString(), "wrong-password", "new-password-123"),
      (error) => error.code === "INVALID_CURRENT_PASSWORD",
    );
    assert.equal(passwordUpdated, false);
  } finally {
    User.findById = originalFindById;
    User.findOneAndUpdate = originalFindOneAndUpdate;
  }
});
