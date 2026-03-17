import mongoose from "mongoose";

const commissionSettingsSchema = new mongoose.Schema(
  {
    companyCost: {
      type: Number,
      required: true,
      default: 0,
    },
    customerPrice: {
      type: Number,
      required: true,
      default: 0,
    },
    engineerInstallCharge: {
      type: Number,
      required: true,
      default: 0,
    },
    retailerCommissionNormal: {
      type: Number,
      required: true,
      default: 0,
    },
    retailerCommissionWiFiOnly: {
      type: Number,
      required: true,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const CommissionSettings = mongoose.model("CommissionSettings", commissionSettingsSchema);
