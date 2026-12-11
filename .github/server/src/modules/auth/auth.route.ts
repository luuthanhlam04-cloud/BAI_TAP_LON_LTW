import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { asyncHandler } from "../../common/async-handler";
import { authenticate } from "../../middlewares/authenticate";
import { requirePasswordChange } from "../../middlewares/require-password-change";
import { validate } from "../../middlewares/validate";
import * as controller from "./auth.controller";
import { changePasswordSchema, loginSchema, updateProfileSchema } from "./auth.validation";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { code: "AUTH_RATE_LIMITED", message: "Quá nhiều lần đăng nhập. Vui lòng thử lại sau." } }
});

router.post("/login", loginLimiter, validate(loginSchema), asyncHandler(controller.login));
router.get("/me", authenticate, asyncHandler(controller.me));
router.patch("/profile", authenticate, requirePasswordChange, validate(updateProfileSchema), asyncHandler(controller.updateProfile));
router.patch("/change-password", authenticate, validate(changePasswordSchema), asyncHandler(controller.changePassword));

export default router;
