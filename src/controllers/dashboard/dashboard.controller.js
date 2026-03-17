import { Connection } from "../../models/connection/connection.model.js";
import { Engineer } from "../../models/engineer/engineer.model.js";
import { Retailer } from "../../models/retailer/retailer.model.js";
import { Payout } from "../../models/finance/payout.model.js";
import { ApiError } from "../../utils/ApiError.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

/**
 * Get Dashboard Overview Statistics
 * Returns total connections, today/week/month stats, monthly growth, and package popularity.
 */
const getDashboardOverview = asyncHandler(async (req, res) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // 1. Core KPIs
    const [totalConnections, todayInstalls, weekInstalls, monthInstalls] = await Promise.all([
        Connection.countDocuments(),
        Connection.countDocuments({ installationDate: { $gte: today } }),
        Connection.countDocuments({ installationDate: { $gte: startOfWeek } }),
        Connection.countDocuments({ installationDate: { $gte: startOfMonth } })
    ]);

    // 2. Growth Chart (Last 6 Months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(today.getMonth() - 5);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const growthDataRaw = await Connection.aggregate([
        {
            $match: {
                installationDate: { $gte: sixMonthsAgo }
            }
        },
        {
            $group: {
                _id: { $month: "$installationDate" },
                connections: { $sum: 1 }
            }
        },
        { $sort: { "_id": 1 } }
    ]);

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyGrowth = [];
    
    // Fill in last 6 months even if empty
    for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(today.getMonth() - i);
        const mIndex = d.getMonth() + 1;
        const matchingData = growthDataRaw.find(g => g._id === mIndex);
        monthlyGrowth.push({
            month: months[mIndex - 1],
            connections: matchingData ? matchingData.connections : 0
        });
    }

    // 3. Package Popularity
    const packagePopularityRaw = await Connection.aggregate([
        {
            $group: {
                _id: "$package",
                value: { $sum: 1 }
            }
        },
        { $project: { name: "$_id", value: 1, _id: 0 } },
        { $sort: { value: -1 } }
    ]);

    return res.status(200).json(
        new ApiResponse(200, {
            stats: {
                totalConnections,
                todayInstalls,
                weekInstalls,
                monthInstalls,
                // Dummy trends for now, could calculate based on previous periods
                trends: {
                    total: 12.5,
                    today: 5.2,
                    week: -2.1,
                    month: 8.4
                }
            },
            monthlyGrowth,
            packagePopularity: packagePopularityRaw
        }, "Dashboard overview fetched successfully")
    );
});

/**
 * Get Reports Statistics
 * Returns top installers, profit chart, and commission totals.
 */
const getReports = asyncHandler(async (req, res) => {
    const today = new Date();
    
    // 1. Commission Totals
    const commissionTotals = await Connection.aggregate([
        {
            $group: {
                _id: null,
                totalEngineerCommission: { $sum: "$engineerCommission" },
                totalRetailerCommission: { $sum: "$retailerCommission" },
                totalProfit: { $sum: "$profit" }
            }
        }
    ]);

    const totals = commissionTotals[0] || { totalEngineerCommission: 0, totalRetailerCommission: 0, totalProfit: 0 };

    // 2. Profit Per Month
    const thisYear = new Date(today.getFullYear(), 0, 1);
    const profitRaw = await Connection.aggregate([
        {
            $match: { installationDate: { $gte: thisYear } }
        },
        {
            $group: {
                _id: { $month: "$installationDate" },
                profit: { $sum: "$profit" }
            }
        },
        { $sort: { "_id": 1 } }
    ]);

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyProfit = profitRaw.map(p => ({
        month: months[p._id - 1],
        profit: p.profit
    }));

    // 3. Top Engineers
    const topEngineersRaw = await Connection.aggregate([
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
                count: 1,
                _id: 0
            }
        },
        { $sort: { count: -1 } },
        { $limit: 5 }
    ]);

    // Assign consistent colors for chart
    const colors = ['#dc2626', '#b91c1c', '#991b1b', '#7f1d1d', '#450a0a'];
    const topEngineers = topEngineersRaw.map((e, index) => ({
        ...e,
        color: colors[index % colors.length]
    }));

    return res.status(200).json(
        new ApiResponse(200, {
            totals: {
                engineerCommission: totals.totalEngineerCommission,
                retailerCommission: totals.totalRetailerCommission,
                profit: totals.totalProfit,
                totalInstallations: await Connection.countDocuments(),
                activeRetailers: await Retailer.countDocuments({ status: 'Active' })
            },
            monthlyProfit,
            topEngineers
        }, "Reports fetched successfully")
    );
});

export {
    getDashboardOverview,
    getReports
};
