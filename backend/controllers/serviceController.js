const mongoose = require("mongoose");
const Service = require("../models/Service");
const Category = require("../models/Category");

// 1. Create a new service
const createService = async (req, res) => {
  try {
    const { name, description, categoryId, image, price, duration } = req.body;

    // Check whether all required fields are provided
    if (
      !name ||
      !description ||
      !categoryId ||
      !image ||
      price === undefined ||
      duration === undefined
    ) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // Validate MongoDB category ID
    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({
        message: "Invalid category ID",
      });
    }

    // Check whether the selected category exists and is active
    const category = await Category.findOne({
      _id: categoryId,
      isActive: true,
    });

    if (!category) {
      return res.status(404).json({
        message: "Category not found or inactive",
      });
    }

    // Create service in MongoDB
    const service = await Service.create({
      name,
      description,
      categoryId,
      image,
      price,
      duration,
    });

    return res.status(201).json({
      message: "Service created successfully",
      service,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to create service",
      error: error.message,
    });
  }
};

// 2. Get all active services
const getServices = async (req, res) => {
  try {
    const services = await Service.find({
      isActive: true,
    }).populate("categoryId", "name");

    return res.status(200).json({
      message: "Services fetched successfully",
      services,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch services",
      error: error.message,
    });
  }
};

// 3. Get service by ID
const getServiceById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid service ID",
      });
    }

    const service = await Service.findOne({
      _id: id,
      isActive: true,
    }).populate("categoryId", "name");

    if (!service) {
      return res.status(404).json({
        message: "Service not found",
      });
    }

    return res.status(200).json({
      message: "Service fetched successfully",
      service,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch service",
      error: error.message,
    });
  }
};

// 4. Update service
const updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, categoryId, image, price, duration } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid service ID",
      });
    }

    const service = await Service.findById(id);

    if (!service || !service.isActive) {
      return res.status(404).json({
        message: "Service not found",
      });
    }

    // Validate the new category if provided
    if (categoryId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        return res.status(400).json({
          message: "Invalid category ID",
        });
      }

      const category = await Category.findOne({
        _id: categoryId,
        isActive: true,
      });

      if (!category) {
        return res.status(404).json({
          message: "Category not found or inactive",
        });
      }

      service.categoryId = categoryId;
    }

    // Update only the fields provided
    if (name !== undefined) service.name = name;
    if (description !== undefined) service.description = description;
    if (image !== undefined) service.image = image;
    if (price !== undefined) service.price = price;
    if (duration !== undefined) service.duration = duration;

    await service.save();

    return res.status(200).json({
      message: "Service updated successfully",
      service,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update service",
      error: error.message,
    });
  }
};

// 5. Soft delete service
const deleteService = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid service ID",
      });
    }

    const service = await Service.findById(id);

    if (!service || !service.isActive) {
      return res.status(404).json({
        message: "Service not found",
      });
    }

    // Deactivate instead of permanently deleting
    service.isActive = false;
    await service.save();

    return res.status(200).json({
      message: "Service deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to delete service",
      error: error.message,
    });
  }
};

module.exports = {
  createService,
  getServices,
  getServiceById,
  updateService,
  deleteService,
};
