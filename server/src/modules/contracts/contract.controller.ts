import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { AppError } from '../../utils/AppError';
import { ERROR_CODES } from '../../utils/errorCodes';
import * as contractService from './contract.service';
import {
  CreateContractInput,
  EndContractInput,
  ListOwnerContractsQuery,
  ListTenantContractsQuery,
} from './contract.type';

function requireUserId(req: Request): string {
  if (!req.user?.sub) {
    throw new AppError(401, ERROR_CODES.AUTH_UNAUTHORIZED, 'Authentication required');
  }
  return req.user.sub;
}

export async function listContractsController(req: Request, res: Response) {
  const ownerId = requireUserId(req);
  const query = req.validated?.query as ListOwnerContractsQuery;
  const result = await contractService.listOwnerContracts(ownerId, query);

  return sendSuccess(res, {
    message: 'Contracts fetched successfully',
    data: result.items,
    meta: result.meta,
  });
}

export async function getContractByIdController(req: Request, res: Response) {
  const ownerId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const contract = await contractService.getOwnerContractById(ownerId, id);

  return sendSuccess(res, {
    message: 'Contract fetched successfully',
    data: contract,
  });
}

export async function createContractController(req: Request, res: Response) {
  const ownerId = requireUserId(req);
  const input = req.validated?.body as CreateContractInput;
  const contract = await contractService.createContract(ownerId, input);

  return sendSuccess(res, {
    status: 201,
    message: 'Contract created successfully',
    data: contract,
  });
}

export async function endContractController(req: Request, res: Response) {
  const ownerId = requireUserId(req);
  const { id } = req.validated?.params as { id: string };
  const input = (req.validated?.body as EndContractInput | undefined) ?? {};
  const contract = await contractService.endContract(ownerId, id, input);

  return sendSuccess(res, {
    message: 'Contract ended successfully',
    data: contract,
  });
}

export async function listTenantContractsController(req: Request, res: Response) {
  const tenantId = requireUserId(req);
  const query = req.validated?.query as ListTenantContractsQuery;
  const result = await contractService.listTenantContracts(tenantId, query);

  return sendSuccess(res, {
    message: 'Tenant contracts fetched successfully',
    data: result.items,
    meta: result.meta,
  });
}
