import { Router } from "express";
import { asyncHandler } from "../../common/async-handler";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePasswordChange } from "../../middlewares/require-password-change";
import { validate } from "../../middlewares/validate";
import * as controller from "./user.controller";
import { createTenantSchema, listTenantsSchema, tenantIdSchema } from "./user.validation";

const router = Router();
router.use(authenticate, requirePasswordChange, authorize("OWNER"));
router.post("/tenants", validate(createTenantSchema), asyncHandler(controller.createTenant));
router.get("/tenants", validate(listTenantsSchema), asyncHandler(controller.listTenants));
router.get("/tenants/:id", validate(tenantIdSchema), asyncHandler(controller.getTenant));
router.patch("/tenants/:id/deactivate", validate(tenantIdSchema), asyncHandler(controller.deactivateTenant));

export default router;
