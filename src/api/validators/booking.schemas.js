const { z, objectId, isoDate } = require("./common");

/* Validate minutes in multiples of 30 */
const isHalfHour = (d) =>
  d.getMinutes() % 30 === 0 &&
  d.getSeconds() === 0 &&
  d.getMilliseconds() === 0;

const createBookingSchema = z
  .object({
    resource: objectId,
    startAt: isoDate.refine(
      isHalfHour,
      "startAt debe caer en múltiplos de 30min"
    ),
    endAt: isoDate.refine(isHalfHour, "endAt debe caer en múltiplos de 30min"),
    notes: z.string().max(500).optional(),
  })
  .refine((v) => v.startAt < v.endAt, {
    message: "startAt debe ser anterior a endAt",
    path: ["endAt"],
  });

const updateBookingTimeSchema = z
  .object({
    startAt: isoDate.refine(
      isHalfHour,
      "startAt debe caer en múltiplos de 30min"
    ),
    endAt: isoDate.refine(isHalfHour, "endAt debe caer en múltiplos de 30min"),
  })
  .refine((v) => v.startAt < v.endAt, {
    message: "startAt debe ser anterior a endAt",
    path: ["endAt"],
  });

const listBookingsQuery = z.object({
  user: z.string().trim().optional(),
  resource: z.string().trim().optional(),
  location: z.string().trim().optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  status: z
    .enum([
      "pending",
      "confirmed",
      "cancelled",
      "checked_in",
      "completed",
      "no_show",
    ])
    .optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

const denyReasonSchema = z.object({
  reason: z.string().trim().min(3, 'Indica el motivo de la denegación'),
});

module.exports = {
  createBookingSchema,
  updateBookingTimeSchema,
  listBookingsQuery,
  denyReasonSchema,
};
