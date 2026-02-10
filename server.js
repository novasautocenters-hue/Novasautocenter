require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const nodemailer = require("nodemailer");

const app = express();

/* ======================
   MIDDLEWARE
====================== */
app.use(cors());
app.use(express.json());

/* ======================
   MONGODB CONNECTION
====================== */

console.log("DEBUG MONGO_URI =", process.env.MONGO_URI);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
    process.exit(1);
  });

/* ======================
   BOOKING SCHEMA
====================== */
const bookingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    service: { type: String, required: true },
    date: { type: String, required: true },
    message: { type: String },
  },
  { timestamps: true }
);

const Booking = mongoose.model("Booking", bookingSchema);

/* ======================
   EMAIL CONFIG
====================== */
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/* ======================
   BOOKING ROUTE
====================== */
app.post("/api/bookings", async (req, res) => {
  try {
    const { name, email, phone, service, date, message } = req.body;

    if (!name || !email || !phone || !service || !date) {
      return res.status(400).json({ message: "All required fields must be filled" });
    }

    // Save booking to MongoDB
    const newBooking = new Booking({
      name,
      email,
      phone,
      service,
      date,
      message,
    });

    await newBooking.save();

    /* ======================
       EMAIL TO CUSTOMER
    ====================== */
    await transporter.sendMail({
      from: `"Nova's Auto Center" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Booking Confirmation - Nova's Auto Center",
      html: `
        <h2>Booking Confirmed</h2>
        <p>Hi ${name},</p>
        <p>Your booking has been received successfully.</p>
        <p><strong>Service:</strong> ${service}</p>
        <p><strong>Date:</strong> ${date}</p>
        <p>We’ll contact you shortly.</p>
        <br />
        <p>— Nova's Auto Center</p>
      `,
    });

    /* ======================
       EMAIL TO ADMIN
    ====================== */
    await transporter.sendMail({
      from: `"Nova's Auto Center" <${process.env.EMAIL_USER}>`,
      to: process.env.ADMIN_EMAIL,
      subject: "New Booking Received",
      html: `
        <h2>New Booking</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone}</p>
        <p><strong>Service:</strong> ${service}</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Message:</strong> ${message || "N/A"}</p>
      `,
    });

    res.status(201).json({
      message: "Booking submitted successfully. Confirmation email sent.",
    });
  } catch (error) {
    console.error("❌ Booking error:", error);
    res.status(500).json({ message: "Server error. Please try again." });
  }
});

/* ======================
   SERVER START
====================== */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
