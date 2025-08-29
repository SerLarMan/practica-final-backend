const { Schema, model, Types } = require("mongoose");

const RESOURCE_TYPES = [
  "meeting_room",
  "hot_desk",
  "phone_booth",
  "private_office",
];

const resourceSchema = new Schema(
  {
    location: {
      type: Types.ObjectId,
      ref: "Location",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: RESOURCE_TYPES,
      required: true,
      index: true,
    },
    capacity: { type: Number, min: 1, default: 1 },
    amenities: [{ type: String }],
    status: {
      type: String,
      enum: ["bookable", "maintenance", "hidden"],
      default: "bookable",
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

resourceSchema.index({ location: 1, type: 1, status: 1 });

const Resource = model("Resource", resourceSchema);
module.exports = Resource;
