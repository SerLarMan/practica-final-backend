const {
  getUsers,
  getUserById,
  getMe,
  registerUser,
  loginUser,
  updateUser,
  deleteuser,
} = require("../controllers/user");

const { isAuth, requireRole, isSelfOrAdmin } = require("../../middleware/auth");
const { upload } = require("../../middleware/file");

const userRouter = require("express").Router();

userRouter.post("/register", upload.single("image"), registerUser);
userRouter.post("/login", loginUser);

/* Perfil */
userRouter.get("/me", isAuth, getMe);

/* Admin only */
userRouter.get("/", isAuth, requireRole("admin"), getUsers);
userRouter.delete("/:id", isAuth, requireRole("admin"), deleteuser);

/* Self or admin */
userRouter.get("/:id", isAuth, isSelfOrAdmin("id"), getUserById);
userRouter.patch(
  "/:id",
  isAuth,
  isSelfOrAdmin("id"),
  upload.single("image"),
  updateUser
);

module.exports = userRouter;
