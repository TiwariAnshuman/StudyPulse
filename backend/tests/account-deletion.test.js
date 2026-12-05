import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";

import ActiveTimer from "../src/modules/studyTimer/activeTimer.model.js";
import StudySession from "../src/modules/StudySessions/studySession.model.js";
import TestResult from "../src/modules/tests/test.model.js";
import User from "../src/models/User.js";
import PasswordResetToken from "../src/models/PasswordResetToken.js";
import RefreshSession from "../src/models/RefreshSession.js";
import Subject from "../src/models/Subject.js";
import Task from "../src/models/Task.js";
import { deleteUserAccount } from "../src/modules/users/user.service.js";

test("standalone account deletion removes only the verified user's records", async () => {
  const userId = new mongoose.Types.ObjectId();
  const originalDb = mongoose.connection.db;
  const originals = {
    userFindById: User.findById,
    userDeleteOne: User.deleteOne,
    timerDeleteMany: ActiveTimer.deleteMany,
    sessionDeleteMany: StudySession.deleteMany,
    testDeleteMany: TestResult.deleteMany,
    resetDeleteMany: PasswordResetToken.deleteMany,
    refreshDeleteMany: RefreshSession.deleteMany,
    subjectDeleteMany: Subject.deleteMany,
    taskDeleteMany: Task.deleteMany,
  };
  const deleted = [];

  mongoose.connection.db = {
    admin: () => ({
      command: async () => ({ isWritablePrimary: true }),
    }),
  };
  User.findById = () => ({
    select: async () => ({
      _id: userId,
      comparePassword: async (candidate) => candidate === "correct-password",
    }),
  });

  const recordDeletion = (collection) => async (filter, options) => {
    deleted.push({ collection, filter, options });
  };
  TestResult.deleteMany = recordDeletion("TestResult");
  StudySession.deleteMany = recordDeletion("StudySession");
  ActiveTimer.deleteMany = recordDeletion("ActiveTimer");
  Task.deleteMany = recordDeletion("Task");
  Subject.deleteMany = recordDeletion("Subject");
  PasswordResetToken.deleteMany = recordDeletion("PasswordResetToken");
  RefreshSession.deleteMany = recordDeletion("RefreshSession");
  User.deleteOne = recordDeletion("User");

  try {
    await deleteUserAccount(userId.toString(), "correct-password");

    assert.deepEqual(
      deleted.map(({ collection }) => collection),
      [
        "TestResult",
        "StudySession",
        "ActiveTimer",
        "Task",
        "Subject",
        "PasswordResetToken",
        "RefreshSession",
        "User",
      ],
    );
    for (const deletion of deleted.slice(0, 5)) {
      assert.deepEqual(deletion.filter, { ownerId: userId });
      assert.deepEqual(deletion.options, {});
    }
    assert.deepEqual(deleted[5].filter, { userId });
    assert.deepEqual(deleted[6].filter, { userId });
    assert.deepEqual(deleted[7].filter, { _id: userId });
  } finally {
    mongoose.connection.db = originalDb;
    User.findById = originals.userFindById;
    User.deleteOne = originals.userDeleteOne;
    ActiveTimer.deleteMany = originals.timerDeleteMany;
    StudySession.deleteMany = originals.sessionDeleteMany;
    TestResult.deleteMany = originals.testDeleteMany;
    PasswordResetToken.deleteMany = originals.resetDeleteMany;
    RefreshSession.deleteMany = originals.refreshDeleteMany;
    Subject.deleteMany = originals.subjectDeleteMany;
    Task.deleteMany = originals.taskDeleteMany;
  }
});

test("account deletion rejects an incorrect password before removing data", async () => {
  const originalFindById = User.findById;
  let deleteAttempted = false;

  User.findById = () => ({
    select: async () => ({
      _id: new mongoose.Types.ObjectId(),
      comparePassword: async () => false,
    }),
  });
  const originalDeleteOne = User.deleteOne;
  User.deleteOne = async () => {
    deleteAttempted = true;
  };

  try {
    await assert.rejects(
      deleteUserAccount(new mongoose.Types.ObjectId().toString(), "wrong-password"),
      (error) => error.code === "INVALID_CURRENT_PASSWORD",
    );
    assert.equal(deleteAttempted, false);
  } finally {
    User.findById = originalFindById;
    User.deleteOne = originalDeleteOne;
  }
});

test("replica-set deletion runs all scoped deletes inside one transaction", async () => {
  const userId = new mongoose.Types.ObjectId();
  const originalDb = mongoose.connection.db;
  const originalStartSession = mongoose.startSession;
  const originalFindById = User.findById;
  const modelMethods = [
    [TestResult, "deleteMany"],
    [StudySession, "deleteMany"],
    [ActiveTimer, "deleteMany"],
    [Task, "deleteMany"],
    [Subject, "deleteMany"],
    [PasswordResetToken, "deleteMany"],
    [RefreshSession, "deleteMany"],
    [User, "deleteOne"],
  ];
  const originals = modelMethods.map(([model, method]) => [
    model,
    method,
    model[method],
  ]);
  const session = {
    withTransaction: async (callback) => callback(),
    endSession: async () => {},
  };
  const transactionOperations = [];

  mongoose.connection.db = {
    admin: () => ({
      command: async () => ({ setName: "test-replica-set" }),
    }),
  };
  mongoose.startSession = async () => session;
  User.findById = () => ({
    select: async () => ({
      _id: userId,
      comparePassword: async () => true,
    }),
  });
  for (const [model, method] of modelMethods) {
    model[method] = async (filter, options) => {
      transactionOperations.push({ filter, session: options.session });
    };
  }

  try {
    await deleteUserAccount(userId.toString(), "correct-password");

    assert.equal(transactionOperations.length, modelMethods.length);
    assert.ok(
      transactionOperations.every((operation) => operation.session === session),
    );
    assert.deepEqual(transactionOperations[0].filter, { ownerId: userId });
    assert.deepEqual(transactionOperations.at(-1).filter, { _id: userId });
  } finally {
    mongoose.connection.db = originalDb;
    mongoose.startSession = originalStartSession;
    User.findById = originalFindById;
    for (const [model, method, original] of originals) {
      model[method] = original;
    }
  }
});
