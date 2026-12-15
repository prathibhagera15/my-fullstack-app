const mongoose = require("mongoose");
const Category = require("../models/Category");

// CREATE CATEGORY
// Only authenticated Admin users should access this function.
const createCategory = async (req, res) => {
  try {
    const { name, description, image } = req.body;

    // Validate required fields.
    if (!name || !description || !image) {
      return res.status(400).json({
        message: "Name, description and image are required",
      });
    }

    // Create and save the category in MongoDB.
    const category = await Category.create({
      name,
      description,
      image,
    });

    return res.status(201).json({
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    console.error("Create category error:", error.message);

    // Handle duplicate category names.
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Category already exists",
      });
    }

    return res.status(500).json({
      message: "Unable to create category",
    });
  }
};

// GET ALL ACTIVE CATEGORIES
// Customers, Professionals and Admins can view categories.
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({
      isActive: true,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      message: "Categories fetched successfully",
      categories,
    });
  } catch (error) {
    console.error("Get categories error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch categories",
    });
  }
};

// GET CATEGORY BY ID
const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId before querying.
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid category ID",
      });
    }

    const category = await Category.findOne({
      _id: id,
      isActive: true,
    });

    if (!category) {
      return res.status(404).json({
        message: "Category not found",
      });
    }

    return res.status(200).json({
      message: "Category fetched successfully",
      category,
    });
  } catch (error) {
    console.error("Get category error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch category",
    });
  }
};

// UPDATE CATEGORY
// Only Admin users should access this function.
const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate category ID.
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid category ID",
      });
    }

    // Allow updates only to these specific fields.
    const allowedFields = ["name", "description", "image"];
    const updateData = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    // Check whether at least one field is provided.
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "Please provide at least one field to update",
      });
    }

    // Update category and return the updated document.
    const category = await Category.findOneAndUpdate({ _id: id }, updateData, {
      new: true,
      runValidators: true,
    });

    if (!category) {
      return res.status(404).json({
        message: "Category not found",
      });
    }

    return res.status(200).json({
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    console.error("Update category error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Category name already exists",
      });
    }

    return res.status(500).json({
      message: "Unable to update category",
    });
  }
};

// DELETE CATEGORY (SOFT DELETE)
// The record remains in MongoDB, but customers cannot see it.
const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId.
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid category ID",
      });
    }

    const category = await Category.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true, runValidators: true },
    );

    if (!category) {
      return res.status(404).json({
        message: "Category not found",
      });
    }

    return res.status(200).json({
      message: "Category deactivated successfully",
    });
  } catch (error) {
    console.error("Delete category error:", error.message);

    return res.status(500).json({
      message: "Unable to delete category",
    });
  }
};

// Export controller functions for categoryRoutes.js.
module.exports = {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
};
