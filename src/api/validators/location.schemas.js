const { z, nonEmpty } = require("./common");

const listLocationsQuery = z.object({
  city: z.string().trim().optional(),
  status: z.enum(["active", "inactive"]).optional(),
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

const createLocationSchema = z.object({
  name: nonEmpty,
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "slug inválido"),
  address: nonEmpty,
  city: nonEmpty,
  country: nonEmpty,
  amenities: z.array(z.string().trim()).optional().default([]),
  status: z.enum(["active", "inactive"]).optional().default("active"),
});

const updateLocationSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]+$/)
      .optional(),
    address: z.string().trim().min(1).optional(),
    city: z.string().trim().min(1).optional(),
    country: z.string().trim().min(1).optional(),
    amenities: z.array(z.string().trim()).optional(),
    status: z.enum(["active", "inactive"]).optional(),
  })
  .strict();

module.exports = {
  createLocationSchema,
  updateLocationSchema,
  listLocationsQuery,
};
