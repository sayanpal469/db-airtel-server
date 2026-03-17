import mongoose from "mongoose";

const retailerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Retailer name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters long"],
      maxlength: [100, "Name cannot exceed 100 characters"],
      index: true,
    },
    shopName: {
      type: String,
      required: [true, "Shop name is required"],
      trim: true,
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
    area: {
      type: String,
      required: [true, "Area is required"],
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    totalConnections: {
      type: Number,
      default: 0,
    },
  },
  { 
    timestamps: true 
  }
);

retailerSchema.index({ isActive: 1, name: 1 });

export const Retailer = mongoose.model("Retailer", retailerSchema);
