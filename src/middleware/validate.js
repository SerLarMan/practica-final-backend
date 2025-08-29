const validateBody = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success)
    return res
      .status(400)
      .json({ error: "Error de validación", details: parsed.error.flatten() });
  req.validated = parsed.data;
  next();
};

const validateQuery = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.query);
  if (!parsed.success)
    return res
      .status(400)
      .json({ error: "Error de validación", details: parsed.error.flatten() });
  req.validatedQuery = parsed.data;
  next();
};

module.exports = { validateBody, validateQuery };
