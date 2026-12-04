import { Router } from 'express';
import { authenticate, authorize } from '../../middlewares/auth';
import { validate } from '../../middlewares/validate';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  contractIdParamSchema,
  createContractBodySchema,
  endContractBodySchema,
  listOwnerContractsQuerySchema,
  listTenantContractsQuerySchema,
} from './contract.validation';
import {
  createContractController,
  endContractController,
  getContractByIdController,
  listContractsController,
  listTenantContractsController,
} from './contract.controller';

/**
 * Owner Contract routes mounted at `/api/v1/contracts` (Handbook §15.5)
 */
export const ownerContractRouter = Router();

ownerContractRouter.use(authenticate, authorize('OWNER'));

ownerContractRouter.get(
  '/',
  validate({ query: listOwnerContractsQuerySchema }),
  asyncHandler(listContractsController)
);

ownerContractRouter.get(
  '/:id',
  validate({ params: contractIdParamSchema }),
  asyncHandler(getContractByIdController)
);

ownerContractRouter.post(
  '/',
  validate({ body: createContractBodySchema }),
  asyncHandler(createContractController)
);

ownerContractRouter.patch(
  '/:id/end',
  validate({ params: contractIdParamSchema, body: endContractBodySchema }),
  asyncHandler(endContractController)
);

/**
 * Tenant Contract routes mounted at `/api/v1/tenant/contracts` (Handbook §15.5)
 */
export const tenantContractRouter = Router();

tenantContractRouter.use(authenticate, authorize('TENANT'));

tenantContractRouter.get(
  '/',
  validate({ query: listTenantContractsQuerySchema }),
  asyncHandler(listTenantContractsController)
);
