import { CableStock } from "../../models/inventory/cableStock.model.js";
import { EngineerCable } from "../../models/inventory/engineerCable.model.js";
import { CableUsage } from "../../models/inventory/cableUsage.model.js";
import { Engineer } from "../../models/engineer/engineer.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import mongoose from "mongoose";

/**
 * Add cable to total stock.
 */
const manageStock = asyncHandler(async (req, res) => {
    const { length, remarks } = req.body;

    if (!length || length <= 0) {
        throw new ApiError(400, "Valid length is required to add stock");
    }

    let stock = await CableStock.findOne();
    if (!stock) {
        stock = new CableStock({ totalLength: 0 });
    }

    stock.totalLength += length;
    stock.lastRestockedAt = new Date();
    stock.remarks = remarks;
    await stock.save();

    return res.status(200).json(
        new ApiResponse(200, stock, "Stock updated successfully")
    );
});

/**
 * Allocate cable to an engineer from total stock.
 */
const allocateToEngineer = asyncHandler(async (req, res) => {
    const { engineerId, length } = req.body;

    if (!engineerId || !length || length <= 0) {
        throw new ApiError(400, "Engineer ID and valid length are required");
    }

    const stock = await CableStock.findOne();
    if (!stock || stock.totalLength < length) {
        throw new ApiError(400, "Insufficient global stock for allocation");
    }

    const engineer = await Engineer.findById(engineerId);
    if (!engineer) {
        throw new ApiError(404, "Engineer not found");
    }

    // Deduct from stock
    stock.totalLength -= length;
    await stock.save();

    // Allocate to engineer
    let engCable = await EngineerCable.findOne({ engineer: engineerId });
    if (!engCable) {
        engCable = new EngineerCable({
            engineer: engineerId,
            allocatedLength: 0,
            usedLength: 0,
            remainingLength: 0
        });
    }

    engCable.allocatedLength += length;
    engCable.remainingLength += length;
    await engCable.save();

    return res.status(200).json(
        new ApiResponse(200, engCable, "Cable allocated to engineer successfully")
    );
});

/**
 * Get current inventory status (global stock + engineer allocations).
 */
const getInventoryStatus = asyncHandler(async (req, res) => {
    const stock = await CableStock.findOne();
    const allocations = await EngineerCable.find().populate("engineer", "name");

    return res.status(200).json(
        new ApiResponse(200, {
            totalStock: stock?.totalLength || 0,
            allocations
        }, "Inventory status fetched successfully")
    );
});

/**
 * Get detailed cable usage report.
 */
const getUsageReport = asyncHandler(async (req, res) => {
    const { engineerId } = req.query;
    
    const query = {};
    if (engineerId) query.engineer = engineerId;

    const reports = await CableUsage.find(query)
        .sort({ createdAt: -1 })
        .populate("engineer", "name")
        .populate("connection", "orderId customerName");

    return res.status(200).json(
        new ApiResponse(200, reports, "Usage report fetched successfully")
    );
});

export {
    manageStock,
    allocateToEngineer,
    getInventoryStatus,
    getUsageReport
};
