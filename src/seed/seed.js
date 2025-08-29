require("dotenv").config();
const path = require("path");
const fs = require("fs");
const { parse } = require("csv-parse/sync");
const mongoose = require("mongoose");

const User = require("../api/models/User");
const Location = require("../api/models/Location");
const Resource = require("../api/models/Resource");
const Booking = require("../api/models/Booking");
const { connectDB } = require("../config/database");

const CSV = (p) =>
  parse(fs.readFileSync(p), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });
const list = (s = "") =>
  s
    .split(/[;,]/)
    .map((x) => x.trim())
    .filter(Boolean);

async function upsertUsers(csvPath) {
  const rows = CSV(csvPath);
  let created = 0,
    updated = 0;
  for (const r of rows) {
    const email = (r.email || "").toLowerCase();
    if (!email) continue;

    const existing = await User.findOne({ email }).lean();
    if (!existing) {
      await User.create({
        name: r.name?.trim() || email.split("@")[0],
        email,
        password: r.password || "changeme",
        role: (r.role || "user").trim(),
        phone: r.phone || "",
        image: r.image || "",
      });
      created++;
    } else {
      await User.updateOne(
        { _id: existing._id },
        {
          $set: {
            name: r.name?.trim() || existing.name,
            role: (r.role || existing.role).trim(),
            phone: r.phone ?? existing.phone,
            image: r.image ?? existing.image,
          },
        }
      );
      updated++;
    }
  }
  return { created, updated };
}

async function upsertLocations(csvPath) {
  const rows = CSV(csvPath);
  let upserts = 0;
  const slugToId = new Map();
  for (const r of rows) {
    const slug = r.slug?.toLowerCase();
    if (!slug) continue;
    const doc = await Location.findOneAndUpdate(
      { slug },
      {
        name: r.name?.trim() || slug,
        slug,
        address: r.address?.trim() || "",
        city: r.city?.trim() || "",
        country: r.country?.trim() || "",
        amenities: list(r.amenities),
        status: r.status?.trim() || "active",
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    slugToId.set(slug, doc._id);
    upserts++;
  }
  return { upserts, slugToId };
}

async function upsertResources(csvPath, slugToId) {
  const rows = CSV(csvPath);
  let created = 0,
    updated = 0;
  const resKeyToId = new Map();

  for (const r of rows) {
    const locId = slugToId.get((r.locationSlug || "").toLowerCase());
    if (!locId) {
      console.warn(`locationSlug no encontrado para recurso "${r.name}"`);
      continue;
    }
    const q = { location: locId, name: r.name?.trim() };
    const payload = {
      location: locId,
      name: r.name?.trim(),
      type: r.type,
      capacity: Number(r.capacity || 1),
      amenities: list(r.amenities),
      status: r.status?.trim() || "bookable",
    };

    const existing = await Resource.findOne(q).lean();
    if (!existing) {
      const doc = await Resource.create(payload);
      resKeyToId.set(
        `${r.locationSlug.toLowerCase()}|${r.name.trim()}`,
        doc._id
      );
      created++;
    } else {
      await Resource.updateOne({ _id: existing._id }, { $set: payload });
      resKeyToId.set(
        `${r.locationSlug.toLowerCase()}|${r.name.trim()}`,
        existing._id
      );
      updated++;
    }
  }
  return { created, updated, resKeyToId };
}

async function isAvailable(resourceId, startAt, endAt) {
  const count = await Booking.countDocuments({
    resource: resourceId,
    status: { $in: ["pending", "confirmed", "checked_in"] },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  });
  return count === 0;
}

async function upsertBookings(csvPath, slugToId, resKeyToId) {
  const rows = CSV(csvPath);
  let created = 0,
    skipped = 0,
    missing = 0;

  const userCache = new Map();

  for (const r of rows) {
    const locSlug = (r.locationSlug || "").toLowerCase();
    const key = `${locSlug}|${(r.resourceName || "").trim()}`;
    const resourceId = resKeyToId.get(key);

    if (!resourceId) {
      console.warn(`[WARN] Recurso no encontrado: ${key}`);
      missing++;
      continue;
    }

    const email = (r.userEmail || "").toLowerCase();
    if (!email) {
      missing++;
      continue;
    }

    let user = userCache.get(email);
    if (!user) {
      user = await User.findOne({ email }).lean();
      if (!user) {
        console.warn(`[WARN] User no encontrado: ${email}`);
        missing++;
        continue;
      }
      userCache.set(email, user);
    }

    const startAt = new Date(r.startAt);
    const endAt = new Date(r.endAt);
    if (
      !(startAt instanceof Date) ||
      isNaN(+startAt) ||
      !(endAt instanceof Date) ||
      isNaN(+endAt) ||
      startAt >= endAt
    ) {
      console.warn(`[WARN] Rango inválido: ${r.startAt}..${r.endAt}`);
      skipped++;
      continue;
    }

    const ok = await isAvailable(resourceId, startAt, endAt);
    if (!ok) {
      console.warn(
        `[WARN] Solape detectado. Saltando booking ${key} ${r.startAt}..${r.endAt}`
      );
      skipped++;
      continue;
    }

    await Booking.create({
      resource: resourceId,
      user: user._id,
      startAt,
      endAt,
      status: (r.status || "confirmed").trim(),
      notes: r.notes || "",
    });
    created++;
  }

  return { created, skipped, missing };
}

async function main() {
  await connectDB();

  const base = (p) => path.join(__dirname, p);

  /* Users to database */
  const usersRes = await upsertUsers(base("users.csv"));
  console.log(
    `Users: +${usersRes.created} creados, ${usersRes.updated} actualizados`
  );

  /* Locations to database */
  const locRes = await upsertLocations(base("locations.csv"));
  console.log(`Locations: ${locRes.upserts} upserts`);

  /* Resources to database */
  const resRes = await upsertResources(base("resources.csv"), locRes.slugToId);
  console.log(
    `Resources: +${resRes.created} creados, ${resRes.updated} actualizados`
  );

  /* Bookings to database */
  const bookingsPath = base("bookings.csv");
  if (fs.existsSync(bookingsPath)) {
    const bRes = await upsertBookings(
      bookingsPath,
      locRes.slugToId,
      resRes.resKeyToId
    );
    console.log(
      `Bookings: +${bRes.created} creados, ${bRes.skipped} saltados, ${bRes.missing} no encontrados`
    );
  } else {
    console.log("Bookings: no hay bookings.csv (saltado)");
  }

  await mongoose.disconnect();
  console.log("Seed completo");
}

main().catch((err) => {
  console.error("Seed ERROR:", err);
  process.exit(1);
});
