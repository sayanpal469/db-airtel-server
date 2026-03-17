import mongoose, { Schema } from "mongoose";

const cableUsageSchema = new Schema(
    {
        connection: {
            type: Schema.Types.ObjectId,
            ref: "Connection",
            required: true
        },
        engineer: {
            type: Schema.Types.ObjectId,
            ref: "Engineer",
            required: true
        },
        lengthUsed: {
            type: Number,
            required: true,
            default: 15
        },
        orderId: {
            type: String,
            required: true,
            trim: true
        },
        customerName: {
            type: String,
            trim: true
        }
    },
    {
        timestamps: true
    }
);

export const CableUsage = mongoose.model("CableUsage", cableUsageSchema);
