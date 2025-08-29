const { Schema, model } = require('mongoose');

const locationSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    address: { type: String, required: true },
    city: { type: String, required: true, index: true },
    country: { type: String, required: true },
    amenities: [{ type: String }],
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Location = model("Location", locationSchema);
module.exports = Location;
