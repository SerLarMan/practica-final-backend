require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { connectDB } = require("./src/config/database");
const cloudinary = require("cloudinary").v2;
const userRoutes = require("./src/api/routes/user.routes");
const locationRoutes = require("./src/api/routes/location.routes");
const resourceRoutes = require("./src/api/routes/resource.routes");
const bookingRoutes = require("./src/api/routes/booking.routes");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  api_key: process.env.CLOUDINARY_API_KEY,
});

/* Data base connection */
connectDB();

/* Server configuration */
const PORT = process.env.PORT;
const app = express();
app.use(express.json());
app.use(cors());

app.use("/users", userRoutes);
app.use("/locations", locationRoutes);
app.use("/resources", resourceRoutes);
app.use("/bookings", bookingRoutes);

app.use("*", (req, res, next) => {
  const error = new Error("Route not found");
  error.status = 404;
  next(error);
});

app.use((error, req, res) => {
  return res
    .status(error.status || 500)
    .json(error.message || "Unexpected error");
});

app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});
