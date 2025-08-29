const { Types } = require("mongoose");
const Booking = require("../models/Booking");
const Resource = require("../models/Resource");

const BLOCKING = ["pending", "confirmed", "checked_in"];

const isAvailable = async (resourceId, startAt, endAt, excludeId = null) => {
  const q = {
    resource: resourceId,
    status: { $in: BLOCKING },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  };
  if (excludeId) q._id = { $ne: excludeId };
  const count = await Booking.countDocuments(q);
  return count === 0;
};

const getMyBookings = async (req, res, next) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Math.min(Number(req.query.limit || 20), 100);
    const filter = { user: req.user.id };
    const data = await Booking.find(filter)
      .sort({ startAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({
        path: "resource",
        select: "name type location",
        populate: { path: "location", select: "name slug city" },
      })
      .lean();
    const total = await Booking.countDocuments(filter);
    res.json({ data, page, limit, total });
  } catch (e) {
    next(e);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const b = await Booking.findById(id)
      .populate({
        path: "resource",
        select: "name type location",
        populate: { path: "location", select: "name slug city" },
      })
      .lean();
    if (!b) return res.status(404).json({ error: "Booking no encontrada" });
    if (String(b.user) !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    res.json(b);
  } catch (e) {
    next(e);
  }
};

const getAdminBookings = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      user,
      resource,
      location,
      from,
      to,
      status,
    } = req.validatedQuery || {};
    const filter = {};
    if (user) {
      if (Types.ObjectId.isValid(user)) filter.user = user;
      else filter.userEmail = user;
    }
    if (resource) {
      if (Types.ObjectId.isValid(resource)) filter.resource = resource;
      else filter.resourceName = resource;
    }
    if (status) filter.status = status;
    if (from) filter.startAt = { ...(filter.startAt || {}), $gte: from };
    if (to) filter.startAt = { ...(filter.startAt || {}), $lte: to };

   /* Filter */
    let query = Booking.find(filter)
      .populate({
        path: "resource",
        select: "name type location",
        populate: { path: "location", select: "name slug city" },
      })
      .populate({ path: "user", select: "name email" })
      .sort({ startAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    let data = await query;
    if (location) {
      const locStr = location.toLowerCase();
      data = data.filter((b) => {
        const loc = b.resource?.location;
        return loc && (String(loc._id) === location || loc.slug === locStr);
      });
    }

    const total = await Booking.countDocuments(filter);
    res.json({ data, page, limit, total });
  } catch (e) {
    next(e);
  }
};

const createBooking = async (req, res, next) => {
  try {
    const { resource, startAt, endAt, notes } = req.validated;

    const resDoc = await Resource.findById(resource).lean();
    if (!resDoc) return res.status(400).json({ error: "Resource inválido" });
    if (resDoc.status !== "bookable")
      return res
        .status(409)
        .json({ error: "Resource no disponible para reserva" });

    /* Validate disponibility */
    const ok = await isAvailable(resource, startAt, endAt);
    if (!ok)
      return res
        .status(409)
        .json({ error: "El resource no está disponible en ese rango" });

    const doc = await Booking.create({
      resource,
      user: req.user.id,
      startAt,
      endAt,
      status: "pending",
      notes: notes || "",
    });

    const out = await Booking.findById(doc._id)
      .populate({
        path: "resource",
        select: "name type location",
        populate: { path: "location", select: "name slug city" },
      })
      .select("-__v")
      .lean();

    res.status(201).json(out);
  } catch (e) {
    next(e);
  }
};

const updateBookingTime = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { startAt, endAt } = req.validated;

    const b = await Booking.findById(id);
    if (!b) return res.status(404).json({ error: "Booking no encontrada" });

    if (String(b.user) !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (!(await isAvailable(b.resource, startAt, endAt, b._id))) {
      return res
        .status(409)
        .json({ error: "El resource no está disponible en ese nuevo rango" });
    }

    b.startAt = startAt;
    b.endAt = endAt;
    await b.save();

    const out = await Booking.findById(b._id)
      .populate({
        path: "resource",
        select: "name type location",
        populate: { path: "location", select: "name slug city" },
      })
      .lean();
    res.json(out);
  } catch (e) {
    next(e);
  }
};

const approveBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    const b = await Booking.findById(id);
    if (!b) return res.status(404).json({ error: "Booking no encontrada" });
    if (b.status !== "pending")
      return res
        .status(409)
        .json({ error: "Solo puedes aprobar reservas pendientes" });
    b.status = "confirmed";
    await b.save();
    const out = await Booking.findById(b._id)
      .populate({
        path: "resource",
        select: "name type location",
        populate: { path: "location", select: "name slug city" },
      })
      .populate({ path: "user", select: "name email" })
      .lean();
    res.json(out);
  } catch (e) {
    next(e);
  }
};

const denyBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    const b = await Booking.findById(id);
    if (!b) return res.status(404).json({ error: "Booking no encontrada" });
    if (["cancelled", "completed", "no_show"].includes(b.status)) {
      return res
        .status(409)
        .json({ error: `No se puede denegar en estado ${b.status}` });
    }
    b.status = "cancelled";
    b.cancelledBy = req.user.id;
    b.cancelledReason =
      req.validated?.reason || (req.body && req.body.reason) || "";
    await b.save();
    const out = await Booking.findById(b._id)
      .populate({
        path: "resource",
        select: "name type location",
        populate: { path: "location", select: "name slug city" },
      })
      .populate({ path: "user", select: "name email" })
      .lean();
    res.json(out);
  } catch (e) {
    next(e);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;

    const b = await Booking.findById(id);
    if (!b) return res.status(404).json({ error: "Booking no encontrada" });

    if (String(b.user) !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    if (["cancelled", "completed", "no_show"].includes(b.status)) {
      return res
        .status(409)
        .json({ error: `No se puede cancelar en estado ${b.status}` });
    }
    b.status = "cancelled";
    b.cancelledBy = req.user.id;
    b.cancelledReason = (req.body && req.body.reason) || "";
    await b.save();
    const out = await Booking.findById(b._id)
      .populate({
        path: "resource",
        select: "name type location",
        populate: { path: "location", select: "name slug city" },
      })
      .lean();
    res.json(out);
  } catch (e) {
    next(e);
  }
};

module.exports = {
  getMyBookings,
  getBookingById,
  getAdminBookings,
  createBooking,
  updateBookingTime,
  approveBooking,
  denyBooking,
  cancelBooking,
};
