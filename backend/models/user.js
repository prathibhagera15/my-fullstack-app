const mongoose = require("mongoose");

// Schema defines the structure of our User document
const userSchema = new mongoose.Schema(
  {
    // User's name
    name: {
      type: String,
      required: true,
      trim: true,
    },

    // User's email
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    // User's hashed password
    password: {
      type: String,
      required: true,
    },

    // Defines what the user is allowed to do in GharApp
    role: {
      type: String,
      enum: ["customer", "professional", "admin"],
      default: "customer",
    },
  },
  {
    // Automatically creates createdAt and updatedAt
    timestamps: true,
  },
);

// Create a MongoDB model from the schema
const User = mongoose.model("User", userSchema);

// Export the model so other files can use it
module.exports = User;
