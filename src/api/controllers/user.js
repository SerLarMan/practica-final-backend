const User = require("../models/User");
const bcrypt = require("bcryptjs");
const { generateToken } = require("../../utils/token");
const { deleteImgCloudinary } = require("../../utils/deleteCloudinary");

const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password").lean();
    return res.status(200).json(users);
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password").lean();
    if (!user) return res.status(404).json({ error: "Usuario no encontrado" });

    return res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("-password").lean();
    return res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

const registerUser = async (req, res, next) => {
  try {
    const email = (req.body.email || "").toLowerCase().trim();
    const exists = await User.findOne({ email }).lean();

    if (exists)
      return res
        .status(409)
        .json({ error: "Ya existe un usuario con este correo" });

    const payload = {
      name: req.body.name?.trim(),
      email,
      password: req.body.password,
      role: "user",
      image: req.file?.path || "",
    };

    const created = await User.create(payload);
    const safe = await User.findById(created._id).select("-password").lean();
    return res.status(201).json(safe);
  } catch (error) {
    next(error);
  }
};

const loginUser = async (req, res, next) => {
  try {
    const email = (req.body.email || "").toLowerCase().trim();
    const user = await User.findOne({ email });

    if (!user)
      return res.status(401).json({ error: "Email o contraseña incorrectos" });

    const ok = bcrypt.compareSync(req.body.password || "", user.password);
    if (!ok)
      return res.status(401).json({ error: "Email o contraseña incorrectos" });

    const token = generateToken(user);
    const safe = await User.findById(user._id).select("-password").lean();
    return res.status(200).json({ token, user: safe });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await User.findById(id);
    if (!existing)
      return res.status(404).json({ error: "Usuario no encontrado" });

    const update = {};
    if (req.body.name) update.name = req.body.name.trim();
    if (req.body.email) update.email = req.body.email.toLowerCase().trim();
    if (req.body.password)
      update.password = bcrypt.hashSync(req.body.password, 10);

    if (req.file) {
      try {
        if (existing.image) deleteImgCloudinary(existing.image);
      } catch (e) {
        console.warn("Cloudinary borrado falló:", e?.message);
      }
      update.image = req.file.path;
    }

    const updated = await User.findByIdAndUpdate(
      id,
      { $set: update },
      { new: true, runValidators: true }
    ).select("-password");
    return res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
};

const deleteuser = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndDelete(id);
    if (!user) return res.status(404).json({ error: "Usuario no encontrado" });

    if (user.image) {
      try {
        deleteImgCloudinary(user.image);
      } catch (e) {
        console.warn("Cloudinary borrado falló:", e?.message);
      }
    }

    return res.status(200).json("Usuario eliminado");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUsers,
  getUserById,
  getMe,
  registerUser,
  loginUser,
  updateUser,
  deleteuser,
};
