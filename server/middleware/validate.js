const validate = (schema, target = 'body') => (req, _res, next) => {
  try {
    const parsed = schema.parse(req[target]);
    req[target] = parsed;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = validate;
