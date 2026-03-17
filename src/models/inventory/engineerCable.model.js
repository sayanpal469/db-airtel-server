import mongoose, { Schema } from "mongoose";

const engineerCableSchema = new Schema(
    {
        engineer: {
            type: Schema.Types.ObjectId,
            ref: "Engineer",
            required: true,
            unique: true
        },
        allocatedLength: {
            type: Number,
            required: true,
            default: 0
        },
        usedLength: {
            type: Number,
            required: true,
            default: 0
        },
        remainingLength: {
            type: Number,
            required: true,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

export const EngineerCable = mongoose.model("EngineerCable", engineerCableSchema);
