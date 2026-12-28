/**
 * Validates request input and exposes sanitised values.
 * Express 5 makes req.query a read-only getter, so parsed query/params are
 * stored on req.q / req.p while req.body can be replaced safely.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    try {
      if (schemas.body) req.body = schemas.body.parse(req.body ?? {});
      if (schemas.query) req.q = schemas.query.parse(req.query ?? {});
      else req.q = req.query ?? {};
      if (schemas.params) req.p = schemas.params.parse(req.params ?? {});
      else req.p = req.params ?? {};
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function sanitizePagination(schema) {
  return schema ?? null;
}
