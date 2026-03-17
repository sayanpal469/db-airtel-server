import mongoose, { Schema } from "mongoose";

const cableStockSchema = new Schema(
    {
        totalLength: {
            type: Number,
            required: true,
            default: 0
        },
        lastRestockedAt: {
            type: Date,
            default: Date.now
        },
        remarks: {
            type: String,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

export const CableStock = mongoose.model("CableStock", cableStockSchema);
