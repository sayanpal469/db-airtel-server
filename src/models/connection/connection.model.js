import mongoose from "mongoose";

const connectionSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: [true, "Order ID is required"],
      unique: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
    },
    customerPhone: {
      type: String,
      required: [true, "Customer phone is required"],
      trim: true,
    },
    installationDate: {
      type: Date,
      required: [true, "Installation date is required"],
    },
    engineer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Engineer",
      required: [true, "Engineer is required"],
    },
    package: {
      type: String,
      required: [true, "Package is required"],
    },
    connectionType: {
      type: String,
      enum: ["Direct Customer", "Retailer"],
      required: [true, "Connection type is required"],
    },
    retailer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Retailer",
    },
    engineerCommission: {
      type: Number,
      default: 0,
    },
    retailerCommission: {
      type: Number,
      default: 0,
    },
    profit: {
      type: Number,
      default: 0,
    },
    cableUsed: {
      type: Number,
      required: [true, "Cable used amount is required"],
    },
    status: {
      type: String,
      enum: ["Active", "Deactivated"],
      default: "Active",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster filtering
connectionSchema.index({ customerName: 'text', orderId: 'text', customerPhone: 'text' });
connectionSchema.index({ installationDate: 1 });
connectionSchema.index({ engineer: 1 });
connectionSchema.index({ retailer: 1 });
connectionSchema.index({ connectionType: 1 });

export const Connection = mongoose.model("Connection", connectionSchema);
