import { Payout } from "../../models/finance/payout.model.js";
import { Connection } from "../../models/connection/connection.model.js";
import { Engineer } from "../../models/engineer/engineer.model.js";
import { Retailer } from "../../models/retailer/retailer.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import mongoose from "mongoose";

/**
 * Get payouts for a specific recipient type, month, and year.
 * Performs an aggregation to calculate commissions from connections and joins with the Payout model for status.
 */
const getPayouts = asyncHandler(async (req, res) => {
    const { type, month, year } = req.query;

    if (!type || !['Engineer', 'Retailer'].includes(type)) {
        throw new ApiError(400, "Valid recipient type (Engineer or Retailer) is required");
    }

    if (month === undefined || year === undefined) {
        throw new ApiError(400, "Month and year are required");
    }

    const m = parseInt(month);
    const y = parseInt(year);

    // Calculate start and end of the month
    const startDate = new Date(y, m, 1);
    const endDate = new Date(y, m + 1, 0, 23, 59, 59, 999);

    let recipients;
    if (type === 'Engineer') {
        recipients = await Engineer.find({ isActive: true });
    } else {
        recipients = await Retailer.find({ isActive: true });
    }

    const results = await Promise.all(recipients.map(async (recipient) => {
        // Aggregate connections for this recipient in this month
        const matchStage = {
            installationDate: { $gte: startDate, $lte: endDate }
        };

        if (type === 'Engineer') {
            matchStage.engineer = recipient._id;
        } else {
            matchStage.retailer = recipient._id;
            matchStage.connectionType = 'Retailer';
        }

        const stats = await Connection.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: null,
                    count: { $sum: 1 },
                    totalCommission: {
                        $sum: type === 'Engineer' ? "$engineerCommission" : "$retailerCommission"
                    },
                    connections: {
                        $push: {
                            _id: "$_id",
                            orderId: "$orderId",
                            customerName: "$customerName",
                            package: "$package",
                            installationDate: "$installationDate",
                            commission: type === 'Engineer' ? "$engineerCommission" : "$retailerCommission"
                        }
                    }
                }
            }
        ]);

        const payoutRecord = await Payout.findOne({
            recipient: recipient._id,
            month: m,
            year: y
        });

        return {
            id: payoutRecord?._id || `temp-${recipient._id}-${m}-${y}`,
            recipientId: recipient._id,
            name: type === 'Engineer' ? recipient.name : recipient.shopName,
            type,
            count: stats[0]?.count || 0,
            commission: stats[0]?.totalCommission || 0,
            status: payoutRecord?.status || 'Unpaid',
            paymentDate: payoutRecord?.paymentDate,
            month: m,
            year: y,
            connections: stats[0]?.connections || []
        };
    }));

    // Filter out recipients with 0 connections unless they have a payout record (though unlikely)
    const filteredResults = results.filter(r => r.count > 0 || r.status === 'Paid');

    return res.status(200).json(
        new ApiResponse(200, filteredResults, "Payouts fetched successfully")
    );
});

/**
 * Mark a payout as paid.
 * Creates or updates a payout record in the database.
 */
const updatePayoutStatus = asyncHandler(async (req, res) => {
    const { recipientId, recipientType, month, year, amount, connectionCount, status, transactionId, remarks } = req.body;

    if (!recipientId || !recipientType || month === undefined || year === undefined) {
        throw new ApiError(400, "Missing required payout details");
    }

    const payout = await Payout.findOneAndUpdate(
        { recipient: recipientId, month, year },
        {
            recipient: recipientId,
            recipientType,
            month,
            year,
            amount,
            connectionCount,
            status: status || 'Paid',
            paymentDate: status === 'Paid' ? new Date() : null,
            transactionId,
            remarks
        },
        { upsert: true, new: true }
    );

    return res.status(200).json(
        new ApiResponse(200, payout, "Payout status updated successfully")
    );
});

/**
 * Get monthly financial summary (Revenue, Cost, Profit, etc.)
 */
const getMonthlySummary = asyncHandler(async (req, res) => {
    const { month, year } = req.query;

    if (month === undefined || year === undefined) {
        throw new ApiError(400, "Month and year are required");
    }

    const m = parseInt(month);
    const y = parseInt(year);

    const startDate = new Date(y, m, 1);
    const endDate = new Date(y, m + 1, 0, 23, 59, 59, 999);

    const summary = await Connection.aggregate([
        {
            $match: {
                installationDate: { $gte: startDate, $lte: endDate }
            }
        },
        {
            $group: {
                _id: null,
                totalConnections: { $sum: 1 },
                totalRevenue: { $sum: 1500 }, // Fixed rule
                totalCompanyCost: { $sum: 1150 }, // Fixed rule
                totalEngineerCommission: { $sum: "$engineerCommission" },
                totalRetailerCommission: { $sum: "$retailerCommission" },
                totalProfit: { $sum: "$profit" }
            }
        }
    ]);

    const defaultSummary = {
        totalConnections: 0,
        totalRevenue: 0,
        totalCompanyCost: 0,
        totalEngineerCommission: 0,
        totalRetailerCommission: 0,
        totalProfit: 0
    };

    return res.status(200).json(
        new ApiResponse(200, summary[0] || defaultSummary, "Monthly summary fetched successfully")
    );
});

/**
 * Get payout history with filtering.
 * Queries the Payout record database and populates recipient details.
 */
const getHistory = asyncHandler(async (req, res) => {
    const { type, status, month, year } = req.query;

    const query = {};
    if (type && type !== 'all') query.recipientType = type;
    if (status && status !== 'all') query.status = status;
    if (month && month !== 'all') query.month = parseInt(month);
    if (year && year !== 'all') query.year = parseInt(year);

    const payouts = await Payout.find(query)
        .sort({ createdAt: -1 })
        .populate('recipient', 'name shopName');

    const formattedHistory = payouts.map(p => ({
        id: p._id,
        recipientId: p.recipient?._id,
        name: p.recipientType === 'Engineer' ? p.recipient?.name : p.recipient?.shopName,
        type: p.recipientType,
        month: p.month,
        year: p.year,
        commission: p.amount,
        status: p.status,
        paymentDate: p.paymentDate,
        createdAt: p.createdAt
    }));

    return res.status(200).json(
        new ApiResponse(200, formattedHistory, "Payment history fetched successfully")
    );
});

/**
 * Get comprehensive analytics for profit reports.
 */
const getAnalytics = asyncHandler(async (req, res) => {
    const { year } = req.query;
    const y = parseInt(year) || new Date().getFullYear();

    const startDate = new Date(y, 0, 1);
    const endDate = new Date(y, 11, 31, 23, 59, 59, 999);

    // 1. Profit Trend (Monthly)
    const profitTrend = await Connection.aggregate([
        {
            $match: {
                installationDate: { $gte: startDate, $lte: endDate }
            }
        },
        {
            $group: {
                _id: { $month: "$installationDate" },
                profit: { $sum: "$profit" },
                revenue: { $sum: 1500 },
                cost: { $sum: 1150 }
            }
        },
        { $sort: { "_id": 1 } }
    ]);

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const formattedProfitTrend = months.map((m, i) => {
        const data = profitTrend.find(t => t._id === i + 1);
        return {
            name: m,
            profit: data?.profit || 0,
            revenue: data?.revenue || 0,
            cost: (data?.cost || 0) + (data?.profit || 0) // Approximation for report
        };
    });

    // 2. Package Wise Profit
    const packageProfit = await Connection.aggregate([
        {
            $group: {
                _id: "$package",
                value: { $sum: "$profit" }
            }
        },
        { $project: { name: "$_id", value: 1, _id: 0 } }
    ]);

    // 3. Top Retailers by Revenue
    const retailerRevenue = await Connection.aggregate([
        {
            $match: { connectionType: 'Retailer' }
        },
        {
            $group: {
                _id: "$retailer",
                revenue: { $sum: 1500 }
            }
        },
        {
            $lookup: {
                from: "retailers",
                localField: "_id",
                foreignField: "_id",
                as: "retailerDetails"
            }
        },
        { $unwind: "$retailerDetails" },
        {
            $project: {
                name: "$retailerDetails.shopName",
                value: "$revenue",
                _id: 0
            }
        },
        { $sort: { value: -1 } },
        { $limit: 5 }
    ]);

    // 4. Engineer Performance (Installations)
    const engineerPerformance = await Connection.aggregate([
        {
            $group: {
                _id: "$engineer",
                count: { $sum: 1 }
            }
        },
        {
            $lookup: {
                from: "engineers",
                localField: "_id",
                foreignField: "_id",
                as: "engineerDetails"
            }
        },
        { $unwind: "$engineerDetails" },
        {
            $project: {
                name: "$engineerDetails.name",
                value: "$count",
                _id: 0
            }
        },
        { $sort: { value: -1 } }
    ]);

    return res.status(200).json(
        new ApiResponse(200, {
            profitTrend: formattedProfitTrend,
            packageProfit,
            retailerRevenue,
            engineerPerformance
        }, "Analytics fetched successfully")
    );
});

export {
    getPayouts,
    updatePayoutStatus,
    getMonthlySummary,
    getHistory,
    getAnalytics
};
