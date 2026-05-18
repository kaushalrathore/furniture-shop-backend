import type { NextFunction, Request, Response } from 'express';

import type { AnyZodObject, ZodTypeAny } from 'zod';

export function validateRequest(schema: {
  body?: ZodTypeAny;
  query?: AnyZodObject;
  params?: AnyZodObject;
}) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (schema.body) {
      req.body = schema.body.parse(req.body);
    }

    if (schema.query) {
      req.query = schema.query.parse(req.query);
    }

    if (schema.params) {
      req.params = schema.params.parse(req.params);
    }

    next();
  };
}
