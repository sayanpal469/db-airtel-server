import { Connection } from "../../models/connection/connection.model.js";
import { CommissionSettings } from "../../models/settings/commissionSettings.model.js";
import { Engineer } from "../../models/engineer/engineer.model.js";
import { Retailer } from "../../models/retailer/retailer.model.js";
import { EngineerCable } from "../../models/inventory/engineerCable.model.js";
import { CableUsage } from "../../models/inventory/cableUsage.model.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

// ==================== CREATE CONNECTION ====================
export const createConnection = asyncHandler(async (req, res) => {
  try {
    const {
      orderId,
      customerName,
      customerPhone,
      installationDate,
      engineerId,
      package: pkg,
      connectionType,
      retailerId,
      cableUsed,
    } = req.body;

    // Validation
    if (!orderId || !customerName || !customerPhone || !installationDate || !engineerId || !pkg || !connectionType || cableUsed === undefined) {
      return res.status(400).json(
        new ApiResponse(400, null, "All fields are required")
      );
    }

    // Check if orderId already exists
    const existingConnection = await Connection.findOne({ orderId });
    if (existingConnection) {
      return res.status(409).json(
        new ApiResponse(409, null, "Connection with this Order ID already exists")
      );
    }

    // Fetch current commission settings for auto-calculation
    let settings = await CommissionSettings.findOne();
    if (!settings) {
      settings = {
        companyCost: 0,
        customerPrice: 0,
        engineerInstallCharge: 0,
        retailerCommissionNormal: 0,
        retailerCommissionWiFiOnly: 0,
      };
    }

    // Calculations
    const isWiFiOnly = pkg === "499 Only WiFi";
    const engineerCommission = settings.engineerInstallCharge;
    let retailerCommission = 0;

    if (connectionType === "Retailer") {
      retailerCommission = isWiFiOnly 
        ? settings.retailerCommissionWiFiOnly 
        : settings.retailerCommissionNormal;
    }

    // Profit = Company Cost - Engineer Commission - Retailer Commission
    const profit = settings.companyCost - engineerCommission - retailerCommission;

    // Cable Logic
    const DEFAULT_CABLE_USAGE = 15;
    let engCable = await EngineerCable.findOne({ engineer: engineerId });
    
    if (!engCable || engCable.remainingLength < DEFAULT_CABLE_USAGE) {
      return res.status(400).json(
        new ApiResponse(400, null, `Engineer has insufficient cable. Required: ${DEFAULT_CABLE_USAGE}m, Available: ${engCable?.remainingLength || 0}m`)
      );
    }

    // Create Connection
    const connection = await Connection.create({
      orderId,
      customerName,
      customerPhone,
      installationDate,
      engineer: engineerId,
      package: pkg,
      connectionType,
      retailer: connectionType === "Retailer" ? retailerId : null,
      engineerCommission,
      retailerCommission,
      profit,
      cableUsed: DEFAULT_CABLE_USAGE,
    });

    // Update Engineer and Retailer stats
    await Engineer.findByIdAndUpdate(engineerId, { $inc: { totalInstallations: 1 } });
    if (connectionType === "Retailer" && retailerId) {
      await Retailer.findByIdAndUpdate(retailerId, { $inc: { totalConnections: 1 } });
    }

    // Deduct cable and record usage
    engCable.remainingLength -= DEFAULT_CABLE_USAGE;
    engCable.usedLength += DEFAULT_CABLE_USAGE;
    await engCable.save();

    await CableUsage.create({
      connection: connection._id,
      engineer: engineerId,
      lengthUsed: DEFAULT_CABLE_USAGE,
      orderId: orderId,
      customerName: customerName
    });

    return res.status(201).json(
      new ApiResponse(201, connection, "Connection created successfully")
    );
  } catch (error) {
    return res.status(500).json(
      new ApiResponse(500, null, error.message)
    );
  }
});

// ==================== GET ALL CONNECTIONS ====================
export const getAllConnections = asyncHandler(async (req, res) => {
  try {
    const {
      search,
      connectionType,
      engineerId,
      retailerId,
      startDate,
      endDate,
      package: pkg,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};

    // Global Search (Order ID, Customer Name, Phone)
    if (search) {
      filter.$or = [
        { orderId: { $regex: search, $options: "i" } },
        { customerName: { $regex: search, $options: "i" } },
        { customerPhone: { $regex: search, $options: "i" } },
      ];
    }

    // Connection Type Filter
    if (connectionType) {
      filter.connectionType = connectionType;
    }

    // Engineer Filter
    if (engineerId) {
      filter.engineer = engineerId;
    }

    // Retailer Filter
    if (retailerId) {
      filter.retailer = retailerId;
    }

    // Package Filter
    if (pkg) {
      filter.package = pkg;
    }

    // Date Range Filter
    if (startDate || endDate) {
      filter.installationDate = {};
      if (startDate) filter.installationDate.$gte = new Date(startDate);
      if (endDate) filter.installationDate.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const connections = await Connection.find(filter)
      .populate("engineer", "name phone")
      .populate("retailer", "shopName name phone")
      .sort({ installationDate: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Connection.countDocuments(filter);

    return res.status(200).json(
      new ApiResponse(200, {
        connections,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          totalItems: total,
          itemsPerPage: parseInt(limit),
        }
      }, "Connections fetched successfully")
    );
  } catch (error) {
    return res.status(500).json(
      new ApiResponse(500, null, error.message)
    );
  }
});

// ==================== GET CONNECTION BY ID ====================
export const getConnectionById = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const connection = await Connection.findById(id)
      .populate("engineer", "name phone")
      .populate("retailer", "shopName name phone");

    if (!connection) {
      return res.status(404).json(
        new ApiResponse(404, null, "Connection not found")
      );
    }

    return res.status(200).json(
      new ApiResponse(200, connection, "Connection fetched successfully")
    );
  } catch (error) {
    return res.status(500).json(
      new ApiResponse(500, null, error.message)
    );
  }
});

// ==================== UPDATE STATUS ====================
export const updateConnectionStatus = asyncHandler(async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const connection = await Connection.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!connection) {
      return res.status(404).json(
        new ApiResponse(404, null, "Connection not found")
      );
    }

    return res.status(200).json(
      new ApiResponse(200, connection, "Connection status updated successfully")
    );
  } catch (error) {
    return res.status(500).json(
      new ApiResponse(500, null, error.message)
    );
  }
});
