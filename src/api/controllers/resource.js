const Location = require("../models/Location");
const Resource = require("../models/Resource");
const Booking = require("../models/Booking");
const { Types } = require("mongoose");
const { pickProvided } = require("../../utils/pick-provided");

async function resolveLocationId(loc) {
  if (!loc) return null;
  if (Types.ObjectId.isValid(loc)) return loc;
  const found = await Location.findOne({ slug: loc.toLowerCase() })
    .select("_id")
    .lean();
  return found ? String(found._id) : null;
}

function parseDayRange(dateStr, hhmmOpen, hhmmClose) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [oh, om] = hhmmOpen.split(":").map(Number);
  const [ch, cm] = hhmmClose.split(":").map(Number);
  const start = new Date(Date.UTC(y, m - 1, d, oh, om, 0));
  const end = new Date(Date.UTC(y, m - 1, d, ch, cm, 0));
  return { start, end };
}

function addMinutes(d, minutes) {
  return new Date(d.getTime() + minutes * 60 * 1000);
}
function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

const getAvailability = async (req, res, next) => {
  try {
    const {
      date,
      slot = 30,
      open = "09:00",
      close = "19:00",
    } = req.validatedQuery;

    const resource = await Resource.findById(req.params.id)
      .select("_id status")
      .lean();
    if (!resource)
      return res.status(404).json({ error: "Resource no encontrado" });
    if (resource.status !== "bookable") {
      return res.json({ slots: [] });
    }

    const { start, end } = parseDayRange(date, open, close);

    const BLOCKING = ["pending", "confirmed", "checked_in"];
    const bookings = await Booking.find({
      resource: resource._id,
      status: { $in: BLOCKING },
      startAt: { $lt: end },
      endAt: { $gt: start },
    })
      .select("startAt endAt")
      .lean();

    const slots = [];
    for (
      let t = new Date(start);
      addMinutes(t, slot) <= end;
      t = addMinutes(t, slot)
    ) {
      const s = new Date(t);
      const e = addMinutes(t, slot);
      const busy = bookings.some((b) => overlaps(s, e, b.startAt, b.endAt));
      if (!busy)
        slots.push({ startAt: s.toISOString(), endAt: e.toISOString() });
    }

    res.json({ slots, slot, open, close, date });
  } catch (e) {
    next(e);
  }
};

const getResources = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      location,
      type,
      status,
      q,
    } = req.validatedQuery || {};
    const filter = {};
    if (location) {
      const locId = await resolveLocationId(location);
      if (!locId) return res.json({ data: [], page, limit, total: 0 });
      filter.location = locId;
    }
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (q) filter.name = new RegExp(q, "i");

    const data = await Resource.find(filter)
      .populate({ path: "location", select: "name slug city" })
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    const total = await Resource.countDocuments(filter);
    res.json({ data, page, limit, total });
  } catch (e) {
    next(e);
  }
};

const getResourceById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const doc = await Resource.findById(id)
      .populate({ path: "location", select: "name slug city" })
      .lean();
    if (!doc) return res.status(404).json({ error: "Resource no encontrado" });
    res.json(doc);
  } catch (e) {
    next(e);
  }
};

const createResource = async (req, res, next) => {
  try {
    const loc = await Location.findById(req.validated.location)
      .select("_id")
      .lean();
    if (!loc) return res.status(400).json({ error: "Location inválida" });

    /* Check for duplicity */
    const dup = await Resource.findOne({
      location: loc._id,
      name: req.validated.name,
    }).lean();
    if (dup)
      return res
        .status(409)
        .json({ error: "Ya existe un recurso con ese nombre en la sede" });

    const doc = await Resource.create(req.validated);
    const out = await Resource.findById(doc._id)
      .populate({ path: "location", select: "name slug city" })
      .lean();
    res.status(201).json(out);
  } catch (e) {
    next(e);
  }
};

const updateResource = async (req, res, next) => {
  try {
    const { id } = req.params;
    const payload = pickProvided(req.validated, req.body);

    if (payload.location) {
      const exists = await Location.findById(payload.location)
        .select("_id")
        .lean();
      if (!exists) return res.status(400).json({ error: "Location inválida" });
    }
    const doc = await Resource.findByIdAndUpdate(
      id,
      { $set: payload },
      { new: true, runValidators: true }
    ).populate({ path: "location", select: "name slug city" });
    if (!doc) return res.status(404).json({ error: "Resource no encontrado" });
    res.json(doc);
  } catch (e) {
    next(e);
  }
};

const deleteResource = async (req, res, next) => {
  try {
    const { id } = req.params;

    const doc = await Resource.findByIdAndDelete(id);
    if (!doc) return res.status(404).json({ error: "Resource no encontrado" });
    res.json({ message: "Resource eliminado" });
  } catch (e) {
    next(e);
  }
};

module.exports = {
  getResources,
  getResourceById,
  createResource,
  updateResource,
  deleteResource,
  getAvailability,
};
