import mongoose from "mongoose";

const engineerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Engineer name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters long"],
      maxlength: [100, "Name cannot exceed 100 characters"],
      index: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      unique: true,
      trim: true,
      match: [
        /^[0-9]{10}$/,
        "Please enter a valid 10-digit phone number"
      ],
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    totalInstallations: {
      type: Number,
      default: 0,
    },
  },
  { 
    timestamps: true // Adds createdAt and updatedAt automatically
  }
);

// Compound index for common queries
engineerSchema.index({ isActive: 1, name: 1 });

export const Engineer = mongoose.model("Engineer", engineerSchema);