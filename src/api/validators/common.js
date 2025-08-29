const { z } = require("zod");

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "ObjectId inválido");

const nonEmpty = z.string().trim().min(1);

const isoDate = z.coerce.date();

module.exports = { z, objectId, nonEmpty, isoDate };
