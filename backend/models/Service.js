
const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
  {
    // Service name displayed to customers
    name: {
      type: String,
      required: true,
      trim: true,
    },

    // Description of the service
    description: {
      type: String,
      required: true,
      trim: true,
    },

    // Link this service to an existing category
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    // Image URL for the service
    image: {
      type: String,
      required: true,
    },

    // Estimated starting price
    price: {
      type: Number,
      required: true,
      min: 0,
    },

    // Estimated service duration in minutes
    duration: {
      type: Number,
      required: true,
      min: 1,
    },

    // Admin can activate or deactivate a service
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Create the Service collection/model
const Service = mongoose.model("Service", serviceSchema);

module.exports = Service;
