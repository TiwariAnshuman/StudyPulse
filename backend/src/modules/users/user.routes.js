import { Router } from "express";
import rateLimit from "express-rate-limit";

import { requireAuth } from "../../middleware/requireAuth.js";
import { validateRequest } from "../../middleware/validateRequest.js";

import {
  deleteMyAccount,
  updateMySettings,
} from "./user.controller.js";

import {
  deleteAccountSchema,
  updateUserSettingsSchema,
} from "./user.validation.js";

const router = Router();

router.use(requireAuth);

const accountDeletionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many deletion attempts. Please try again later.",
    },
  },
});

router.patch(
  "/me",
  validateRequest(updateUserSettingsSchema),
  updateMySettings
);

router.delete(
  "/me",
  accountDeletionLimiter,
  validateRequest(deleteAccountSchema),
  deleteMyAccount,
);

export default router;