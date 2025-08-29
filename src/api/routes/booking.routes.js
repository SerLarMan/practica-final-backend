const {
  getMyBookings,
  getBookingById,
  getAdminBookings,
  createBooking,
  cancelBooking,
  approveBooking,
  denyBooking,
  updateBookingTime,
} = require("../controllers/booking");

const { isAuth, requireRole } = require("../../middleware/auth");
const { validateBody, validateQuery } = require("../../middleware/validate");
const {
  createBookingSchema,
  updateBookingTimeSchema,
  listBookingsQuery,
  denyReasonSchema,
} = require("../validators/booking.schemas");

const bookingRouter = require("express").Router();

/* User */
bookingRouter.get("/me", isAuth, getMyBookings);
bookingRouter.get("/:id", isAuth, getBookingById);
bookingRouter.post(
  "/",
  isAuth,
  validateBody(createBookingSchema),
  createBooking
);
bookingRouter.patch("/:id/cancel", isAuth, cancelBooking);
bookingRouter.patch(
  "/:id",
  isAuth,
  validateBody(updateBookingTimeSchema),
  updateBookingTime
);

/* Admin */
bookingRouter.get(
  "/",
  isAuth,
  requireRole("admin"),
  validateQuery(listBookingsQuery),
  getAdminBookings
);
bookingRouter.patch(
  "/:id/approve",
  isAuth,
  requireRole("admin"),
  approveBooking
);
bookingRouter.patch(
  "/:id/deny",
  isAuth,
  requireRole("admin"),
  validateBody(denyReasonSchema),
  denyBooking
);

module.exports = bookingRouter;
