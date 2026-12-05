import {
  deleteUserAccount,
  updateUserSettings,
} from "./user.service.js";
import { clearRefreshCookie } from "../auth/auth.cookies.js";

export const updateMySettings = async (req, res, next) => {
  try {
    const updatedSettings = await updateUserSettings(
      req.auth.userId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "User settings updated successfully.",
      data: updatedSettings,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMyAccount = async (req, res, next) => {
  try {
    await deleteUserAccount(
      req.auth.userId,
      req.body.currentPassword,
    );
    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Your account and StudyPulse data were deleted.",
    });
  } catch (error) {
    if (error.code === "INVALID_CURRENT_PASSWORD") {
      return res.status(401).json({
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      });
    }

    return next(error);
  }
};