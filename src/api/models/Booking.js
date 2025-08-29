const { Schema, model, Types } = require("mongoose");

const bookingSchema = new Schema(
  {
    resource: {
      type: Types.ObjectId,
      ref: "Resource",
      required: true,
      index: true,
    },
    user: { type: Types.ObjectId, ref: "User", required: true, index: true },
    startAt: { type: Date, required: true, index: true },
    endAt: { type: Date, required: true },
    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "cancelled",
        "checked_in",
        "completed",
        "no_show",
      ],
      default: "pending",
      index: true,
    },
    approvedBy: { type: Types.ObjectId, ref: "User" },
    cancelledBy: { type: Types.ObjectId, ref: "User" },
    cancelledReason: String,
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

bookingSchema.pre("validate", function (next) {
  if (this.startAt && this.endAt && this.startAt >= this.endAt) {
    return next(new Error("startAt debe ser anterior a endAt"));
  }
  next();
});

bookingSchema.index({ resource: 1, startAt: 1, endAt: 1 });
bookingSchema.index({ user: 1, startAt: -1 });

bookingSchema.statics.isRangeAvailable = async function (
  resourceId,
  startAt,
  endAt,
  excludeId = null
) {
  const q = {
    resource: resourceId,
    status: { $in: ["pending", "confirmed", "checked_in"] },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt },
  };
  if (excludeId) q._id = { $ne: excludeId };
  const count = await this.countDocuments(q);
  return count === 0;
};

const Booking = model("Booking", bookingSchema);
module.exports = Booking;
