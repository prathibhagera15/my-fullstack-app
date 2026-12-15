const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const User = require("../models/user");

// Create a new user
const createUser = async (req, res) => {
  try {
    console.log("Request body:", req.body);
    // Get the data sent from the frontend
    const { name, email, password } = req.body;

    // Check whether all required fields were provided
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    // Check whether a user with this email already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(409).json({
        message: "User with this email already exists",
      });
    }

    // Hash the password before storing it in MongoDB
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create a new User document
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    // Send the newly created user back to the client
    // We don't send the password in the response
    res.status(201).json({
      message: "User created successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    // Handle unexpected server/database errors
    console.error("Create user error:", error.message);

    res.status(500).json({
      message: "Failed to create user",
    });
  }
};

// Get all users
const getUsers = async (req, res) => {
  try {
    // Find all users but exclude the password field
    const users = await User.find().select("-password");

    // Send users to the client
    res.status(200).json({
      message: "Users fetched successfully",
      users,
    });
  } catch (error) {
    console.error("Get users error:", error.message);

    res.status(500).json({
      message: "Failed to fetch users",
    });
  }
};

// GET USER BY ID
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    // Check whether the provided ID is a valid MongoDB ObjectId.
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    // Find the user and exclude the password field.
    const user = await User.findById(id).select("-password");

    // Check whether the user exists.
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "User fetched successfully",
      user,
    });
  } catch (error) {
    console.error("Get user by ID error:", error);

    return res.status(500).json({
      message: "Failed to fetch user",
      error: error.message,
    });
  }
};

// Update an existing user
const updateUser = async (req, res) => {
  try {
    // Get the user ID from the URL
    const { id } = req.params;

    // Get updated fields from the request body
    const { name, email } = req.body;

    // Find the user and update the provided fields
    const user = await User.findByIdAndUpdate(
      id,
      { name, email },
      {
        new: true, // Return the updated user
        runValidators: true, // Run schema validation
      },
    ).select("-password");

    // If the user ID doesn't exist
    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Send the updated user
    res.status(200).json({
      message: "User updated successfully",
      user,
    });
  } catch (error) {
    console.error("Update user error:", error.message);

    res.status(500).json({
      message: "Failed to update user",
    });
  }
};

// Delete a user
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("Delete user error:", error.message);

    res.status(500).json({
      message: "Failed to delete user",
    });
  }
};

module.exports = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
};
