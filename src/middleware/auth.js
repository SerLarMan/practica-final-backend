const User = require("../api/models/User");
const { verifyToken } = require("../utils/token");

const isAuth = async (req, res, next) => {
  const auth = req.headers.authorization || "";
  const [scheme, token] = auth.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "No autorizado" });
  }

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id)
      .select("_id role email name blocked")
      .lean();
    if (!user || user.blocked) {
      return res.status(401).json({ error: "No autorizado" });
    }
    req.user = {
      id: String(user._id),
      role: user.role,
      email: user.email,
      name: user.name,
    };
    next();
  } catch (error) {
    console.log(error);
    return res.status(401).json({ error: "No autorizado" });
  }
};

const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "No autorizado" });
    if (!roles.includes(req.user.role))
      return res.status(403).json({ error: "No permitido" });
    next();
  };

const isSelfOrAdmin =
  (param = "id") =>
  (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "No autorizado" });
    if (req.user.role === "admin" || req.user.id === String(req.params[param]))
      return next();
    return res.status(403).json({ error: "No permitido" });
  };

module.exports = { isAuth, requireRole, isSelfOrAdmin };
