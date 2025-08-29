const {
  getLocations,
  getLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
} = require("../controllers/location");

const { isAuth, requireRole } = require("../../middleware/auth");
const { validateBody, validateQuery } = require("../../middleware/validate");
const {
  createLocationSchema,
  updateLocationSchema,
  listLocationsQuery,
} = require("../validators/location.schemas");

const locationRouter = require("express").Router();

locationRouter.get("/", validateQuery(listLocationsQuery), getLocations);
locationRouter.get("/:id", getLocationById);
locationRouter.post(
  "/",
  isAuth,
  requireRole("admin"),
  validateBody(createLocationSchema),
  createLocation
);
locationRouter.patch(
  "/:id",
  isAuth,
  requireRole("admin"),
  validateBody(updateLocationSchema),
  updateLocation
);
locationRouter.delete("/:id", isAuth, requireRole("admin"), deleteLocation);

module.exports = locationRouter;
