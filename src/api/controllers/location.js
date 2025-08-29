const Location = require("../models/Location");
const { pickProvided } = require("../../utils/pick-provided");

const getLocations = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, city, status, q } = req.validatedQuery || {};
    const filter = {};
    if (city) filter.city = city;
    if (status) filter.status = status;
    if (q)
      filter.$or = [
        { name: new RegExp(q, "i") },
        { address: new RegExp(q, "i") },
      ];

    const docs = await Location.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    const total = await Location.countDocuments(filter);
    res.json({ data: docs, page, limit, total });
  } catch (e) {
    next(e);
  }
};

const getLocationById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const doc = await Location.findById(id).lean();
    if (!doc) return res.status(404).json({ error: "Location no encontrada" });
    res.json(doc);
  } catch (e) {
    next(e);
  }
};

const createLocation = async (req, res, next) => {
  try {
    const doc = await Location.create(req.validated);
    res.status(201).json(doc);
  } catch (e) {
    next(e);
  }
};

const updateLocation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const payload = pickProvided(req.validated, req.body);

    const doc = await Location.findByIdAndUpdate(
      id,
      { $set: payload },
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ error: "Location no encontrada" });
    res.json(doc);
  } catch (e) {
    next(e);
  }
};

const deleteLocation = async (req, res, next) => {
  try {
    const { id } = req.params;

    const doc = await Location.findByIdAndDelete(id);
    if (!doc) return res.status(404).json({ error: "Location no encontrada" });
    res.json({ message: "Location eliminada" });
  } catch (e) {
    next(e);
  }
};

module.exports = {
  getLocations,
  getLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
};
