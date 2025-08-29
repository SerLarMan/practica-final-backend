const {
  getResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
  getAvailability,
} = require("../controllers/resource");

const { isAuth, requireRole } = require("../../middleware/auth");
const { validateBody, validateQuery } = require("../../middleware/validate");
const {
  createResourceSchema,
  updateResourceSchema,
  listResourcesQuery,
  availabilityQuery,
} = require("../validators/resource.schemas");

const resourceRouter = require("express").Router();

resourceRouter.get("/", validateQuery(listResourcesQuery), getResources);
resourceRouter.get("/:id", getResourceById);
resourceRouter.get("/:id/availability", validateQuery(availabilityQuery), getAvailability);
resourceRouter.post(
  "/",
  isAuth,
  requireRole("admin"),
  validateBody(createResourceSchema),
  createResource
);
resourceRouter.patch(
  "/:id",
  isAuth,
  requireRole("admin"),
  validateBody(updateResourceSchema),
  updateResource
);
resourceRouter.delete("/:id", isAuth, requireRole("admin"), deleteResource);

module.exports = resourceRouter;
