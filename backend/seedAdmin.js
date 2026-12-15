const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
require("dotenv").config();

const User = require("./models/user");

// Create the first Admin account.
const createAdmin = async () => {
  try {
    // Connect to MongoDB Atlas.
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    // Admin account details.
    const adminName = "GharApp Admin";
    const adminEmail = "admin@gharapp.com";
    const adminPassword = "Admin@12345";

    // Check whether the Admin account already exists.
    const existingAdmin = await User.findOne({
      email: adminEmail,
    });

    if (existingAdmin) {
      console.log("Admin account already exists");
      return;
    }

    // Hash the password before saving it.
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // Create Admin user in MongoDB.
    const admin = await User.create({
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: "admin",
    });

    console.log("Admin account created successfully");
    console.log("Admin ID:", admin._id);
    console.log("Admin Email:", admin.email);
    console.log("Admin Role:", admin.role);
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    // Close the database connection.
    await mongoose.connection.close();
  }
};

// Execute the function.
createAdmin();
