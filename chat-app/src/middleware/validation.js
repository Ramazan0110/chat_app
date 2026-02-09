import Joi from 'joi';

export const schemas = {
  register: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required()
  }),
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),
  createChat: Joi.object({
    name: Joi.string().min(1).max(100).required()
  }),
  updateChat: Joi.object({
    name: Joi.string().min(1).max(100).required()
  }),
  createMessage: Joi.object({
    text: Joi.string().min(1).max(1000).required()
  }),
  updateMessage: Joi.object({
    text: Joi.string().min(1).max(1000).required()
  })
};

export const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      const errors = error.details.map(d => ({
        field: d.path[0],
        message: d.message
      }));
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    next();
  };
};