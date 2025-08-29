const { z, objectId } = require("./common");

const RESOURCE_TYPES = [
  "meeting_room",
  "hot_desk",
  "phone_booth",
  "private_office",
];

const listResourcesQuery = z.object({
  location: z.string().trim().optional(),
  type: z.enum(RESOURCE_TYPES).optional(),
  status: z.enum(["bookable", "maintenance", "hidden"]).optional(),
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

const createResourceSchema = z.object({
  location: objectId,
  name: z.string().trim().min(1),
  type: z.enum(RESOURCE_TYPES),
  capacity: z.coerce.number().int().min(1).default(1),
  amenities: z.array(z.string().trim()).optional().default([]),
  status: z
    .enum(["bookable", "maintenance", "hidden"])
    .optional()
    .default("bookable"),
});

const updateResourceSchema = z
  .object({
    location: objectId.optional(),
    name: z.string().trim().min(1).optional(),
    type: z.enum(RESOURCE_TYPES).optional(),
    capacity: z.coerce.number().int().min(1).optional(),
    amenities: z.array(z.string().trim()).optional(),
    status: z.enum(["bookable", "maintenance", "hidden"]).optional(),
  })
  .strict();

const availabilityQuery = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "fecha inválida (YYYY-MM-DD)"),
  slot: z.coerce.number().int().min(15).max(120).optional().default(30),
  open: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "hora inválida HH:MM")
    .optional()
    .default("09:00"),
  close: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "hora inválida HH:MM")
    .optional()
    .default("19:00"),
});

module.exports = {
  createResourceSchema,
  updateResourceSchema,
  listResourcesQuery,
  availabilityQuery,
  RESOURCE_TYPES,
};
