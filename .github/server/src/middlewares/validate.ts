import type { RequestHandler } from "express";
import type { ZodTypeAny } from "zod";

export const validate = (schemas: {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}): RequestHandler => (req, _res, next) => {
  try {
    if (schemas.body) req.body = schemas.body.parse(req.body);
    if (schemas.params) req.params = schemas.params.parse(req.params);
    if (schemas.query) req.query = schemas.query.parse(req.query) as typeof req.query;
    next();
  } catch (error) {
    next(error);
  }
};
