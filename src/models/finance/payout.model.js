import mongoose, { Schema } from "mongoose";

const payoutSchema = new Schema(
    {
        recipient: {
            type: Schema.Types.ObjectId,
            required: true,
            refPath: 'recipientType'
        },
        recipientType: {
            type: String,
            required: true,
            enum: ['Engineer', 'Retailer']
        },
        month: {
            type: Number, // 0-11
            required: true
        },
        year: {
            type: Number,
            required: true
        },
        amount: {
            type: Number,
            required: true,
            default: 0
        },
        connectionCount: {
            type: Number,
            required: true,
            default: 0
        },
        status: {
            type: String,
            enum: ['Paid', 'Unpaid'],
            default: 'Unpaid'
        },
        paymentDate: {
            type: Date
        },
        transactionId: {
            type: String,
            trim: true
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

// Unique index to prevent duplicate payout records for the same recipient in the same month/year
payoutSchema.index({ recipient: 1, month: 1, year: 1 }, { unique: true });

export const Payout = mongoose.model("Payout", payoutSchema);
