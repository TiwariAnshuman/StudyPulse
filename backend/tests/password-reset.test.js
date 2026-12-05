import assert from "node:assert/strict";
import test from "node:test";
import argon2 from "argon2";
import mongoose from "mongoose";

import { env } from "../src/config/env.js";
import PasswordResetToken from "../src/models/PasswordResetToken.js";
import RefreshSession from "../src/models/RefreshSession.js";
import User from "../src/models/User.js";
import {
  hashResetToken,
  requestPasswordReset,
  resetPassword,
} from "../src/modules/auth/password-reset.service.js";
import { resetPasswordSchema } from "../src/modules/auth/auth.validation.js";
import { sendPasswordResetEmail } from "../src/services/email/passwordResetEmail.js";

test("reset validation requires a valid token and matching passwords", () => {
  const result = resetPasswordSchema.safeParse({
    token: "short",
    newPassword: "new-password-123",
    confirmPassword: "different-password",
  });

  assert.equal(result.success, false);
});

test("forgot-password stores only a token hash and sends an expiring reset URL", async () => {
  const userId = new mongoose.Types.ObjectId();
  const previousFrontendUrl = env.FRONTEND_URL;
  const originals = {
    findOne: User.findOne,
    deleteMany: PasswordResetToken.deleteMany,
    create: PasswordResetToken.create,
  };
  let createdToken;
  let sentEmail;

  env.FRONTEND_URL = "http://localhost:5173";
  User.findOne = () => ({
    select: async () => ({ _id: userId, tokenVersion: 3 }),
  });
  PasswordResetToken.deleteMany = async () => ({ deletedCount: 0 });
  PasswordResetToken.create = async (document) => {
    createdToken = { ...document, _id: new mongoose.Types.ObjectId() };
    return createdToken;
  };

  try {
    await requestPasswordReset("student@example.com", {
      sendEmail: async (email, url) => {
        sentEmail = { email, url };
      },
    });

    const resetUrl = new URL(sentEmail.url);
    const rawToken = new URLSearchParams(resetUrl.hash.slice(1)).get("token");

    assert.equal(sentEmail.email, "student@example.com");
    assert.equal(resetUrl.pathname, "/reset-password");
    assert.equal(rawToken.length, 43);
    assert.equal(createdToken.tokenHash, hashResetToken(rawToken));
    assert.equal(createdToken.tokenHash.includes(rawToken), false);
    assert.equal(createdToken.userTokenVersion, 3);
    assert.ok(createdToken.expiresAt > new Date());
  } finally {
    env.FRONTEND_URL = previousFrontendUrl;
    User.findOne = originals.findOne;
    PasswordResetToken.deleteMany = originals.deleteMany;
    PasswordResetToken.create = originals.create;
  }
});

test("forgot-password for an unknown address does not create or send a token", async () => {
  const originals = {
    findOne: User.findOne,
    create: PasswordResetToken.create,
  };
  let tokenCreated = false;
  let emailSent = false;

  User.findOne = () => ({
    select: async () => null,
  });
  PasswordResetToken.create = async () => {
    tokenCreated = true;
  };

  try {
    await requestPasswordReset("missing@example.com", {
      sendEmail: async () => {
        emailSent = true;
      },
    });

    assert.equal(tokenCreated, false);
    assert.equal(emailSent, false);
  } finally {
    User.findOne = originals.findOne;
    PasswordResetToken.create = originals.create;
  }
});

test("forgot-password uses allowed frontend origins and ignores untrusted origins", async () => {
  const userId = new mongoose.Types.ObjectId();
  const previousFrontendUrl = env.FRONTEND_URL;
  const originals = {
    findOne: User.findOne,
    deleteMany: PasswordResetToken.deleteMany,
    create: PasswordResetToken.create,
  };
  let sentUrl;

  env.FRONTEND_URL = "https://configured-frontend.example";
  User.findOne = () => ({
    select: async () => ({ _id: userId, tokenVersion: 0 }),
  });
  PasswordResetToken.deleteMany = async () => ({ deletedCount: 0 });
  PasswordResetToken.create = async (document) => ({
    ...document,
    _id: new mongoose.Types.ObjectId(),
  });

  try {
    await requestPasswordReset("student@example.com", {
      frontendOrigin: "http://localhost:5173",
      sendEmail: async (_email, url) => {
        sentUrl = url;
      },
    });

    assert.equal(new URL(sentUrl).origin, "http://localhost:5173");
    assert.equal(new URL(sentUrl).pathname, "/reset-password");

    await requestPasswordReset("student@example.com", {
      frontendOrigin: "https://attacker.example",
      sendEmail: async (_email, url) => {
        sentUrl = url;
      },
    });

    assert.equal(
      new URL(sentUrl).origin,
      "https://configured-frontend.example",
    );
  } finally {
    env.FRONTEND_URL = previousFrontendUrl;
    User.findOne = originals.findOne;
    PasswordResetToken.deleteMany = originals.deleteMany;
    PasswordResetToken.create = originals.create;
  }
});

test("reset-password consumes the token, changes the hash, and revokes sessions", async () => {
  const userId = new mongoose.Types.ObjectId();
  const rawToken = "a".repeat(43);
  const newPassword = "new-password-456";
  const originals = {
    findOneAndDelete: PasswordResetToken.findOneAndDelete,
    deleteMany: PasswordResetToken.deleteMany,
    findOneAndUpdate: User.findOneAndUpdate,
    updateMany: RefreshSession.updateMany,
  };
  let deletedOutstandingTokens;
  let revokedSessions;
  let updatedUser;

  PasswordResetToken.findOneAndDelete = async (filter) => {
    assert.equal(filter.tokenHash, hashResetToken(rawToken));
    assert.ok(filter.expiresAt.$gt instanceof Date);
    return { userId, userTokenVersion: 4 };
  };
  PasswordResetToken.deleteMany = async (filter) => {
    deletedOutstandingTokens = filter;
  };
  User.findOneAndUpdate = async (filter, update) => {
    assert.deepEqual(filter, { _id: userId, tokenVersion: 4 });
    updatedUser = update;
    return { _id: userId };
  };
  RefreshSession.updateMany = async (filter, update) => {
    revokedSessions = { filter, update };
  };

  try {
    await resetPassword(rawToken, newPassword);

    assert.deepEqual(deletedOutstandingTokens, { userId });
    assert.deepEqual(revokedSessions.filter, {
      userId,
      revokedAt: null,
    });
    assert.ok(revokedSessions.update.$set.revokedAt instanceof Date);
    assert.equal(updatedUser.$inc.tokenVersion, 1);
    assert.equal(await argon2.verify(updatedUser.$set.passwordHash, newPassword), true);
  } finally {
    PasswordResetToken.findOneAndDelete = originals.findOneAndDelete;
    PasswordResetToken.deleteMany = originals.deleteMany;
    User.findOneAndUpdate = originals.findOneAndUpdate;
    RefreshSession.updateMany = originals.updateMany;
  }
});

test("reset-password rejects expired, invalid, or reused tokens", async () => {
  const originalFindOneAndDelete = PasswordResetToken.findOneAndDelete;
  PasswordResetToken.findOneAndDelete = async () => null;

  try {
    await assert.rejects(
      resetPassword("b".repeat(43), "new-password-456"),
      (error) => error.code === "INVALID_RESET_TOKEN",
    );
  } finally {
    PasswordResetToken.findOneAndDelete = originalFindOneAndDelete;
  }
});

test("Resend provider rejection returns an explicit delivery error", async () => {
  const previousKey = env.RESEND_API_KEY;
  const previousSender = env.RESEND_FROM_EMAIL;
  const previousFrontendUrl = env.FRONTEND_URL;
  let payload;
  const providerError = new Error(
    "Recipient student@example.com is not allowed. See https://resend.com/domains",
  );
  providerError.name = "validation_error";
  providerError.statusCode = 422;

  env.RESEND_API_KEY = "test_key";
  env.RESEND_FROM_EMAIL = "StudyPulse <test@example.com>";
  env.FRONTEND_URL = "http://localhost:5173";

  try {
    await assert.rejects(
      sendPasswordResetEmail(
        "student@example.com",
        "http://localhost:5173/reset-password?token=private",
        {
          emails: {
            send: async (message) => {
              payload = message;
              return { error: providerError };
            },
          },
        },
      ),
      (error) => {
        assert.equal(error.code, "EMAIL_DELIVERY_FAILED");
        assert.equal(error.providerErrorName, "validation_error");
        assert.equal(error.providerStatusCode, 422);
        assert.equal(
          error.providerErrorMessage,
          "Recipient [email] is not allowed. See [url]",
        );
        return true;
      },
    );
    assert.equal(payload.to[0], "student@example.com");
    assert.equal(payload.from, "StudyPulse <test@example.com>");
    assert.equal(payload.subject, "Reset your StudyPulse password");
  } finally {
    env.RESEND_API_KEY = previousKey;
    env.RESEND_FROM_EMAIL = previousSender;
    env.FRONTEND_URL = previousFrontendUrl;
  }
});

test("Resend accepts a reset email using the configured sender", async () => {
  const previousKey = env.RESEND_API_KEY;
  const previousSender = env.RESEND_FROM_EMAIL;
  const previousFrontendUrl = env.FRONTEND_URL;
  let payload;

  env.RESEND_API_KEY = "test_key";
  env.RESEND_FROM_EMAIL = "StudyPulse <test@example.com>";
  env.FRONTEND_URL = "http://localhost:5173";

  try {
    await sendPasswordResetEmail(
      "student@example.com",
      "http://localhost:5173/reset-password?token=sample",
      {
        emails: {
          send: async (message) => {
            payload = message;
            return { data: { id: "email-id" }, error: null };
          },
        },
      },
    );

    assert.equal(payload.to[0], "student@example.com");
    assert.match(payload.html, /StudyPulse/);
    assert.match(payload.text, /20 minutes/);
  } finally {
    env.RESEND_API_KEY = previousKey;
    env.RESEND_FROM_EMAIL = previousSender;
    env.FRONTEND_URL = previousFrontendUrl;
  }
});
