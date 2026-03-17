import { Retailer } from "../../models/retailer/retailer.model.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

// ==================== CREATE RETAILER ====================
export const createRetailer = asyncHandler(async (req, res) => {
    try {
        const { name, shopName, phone, area, isActive } = req.body;

        if (!name || !shopName || !phone || !area) {
            return res.status(400).json(
                new ApiResponse(400, null, "Name, shopName, phone, and area are required")
            );
        }

        const existingRetailer = await Retailer.findOne({ phone });
        if (existingRetailer) {
            return res.status(409).json(
                new ApiResponse(409, null, "Retailer with this phone number already exists")
            );
        }

        const retailer = await Retailer.create({
            name: name.trim(),
            shopName: shopName.trim(),
            phone: phone.trim(),
            area: area.trim(),
            isActive: isActive !== undefined ? isActive : true,
        });

        return res.status(201).json(
            new ApiResponse(201, retailer, "Retailer created successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== GET ALL RETAILERS ====================
export const getAllRetailers = asyncHandler(async (req, res) => {
    try {
        const { active, page = 1, limit = 10, search } = req.query;

        const filter = {};

        if (active !== undefined) {
            filter.isActive = active === 'true';
        }

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { shopName: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } },
                { area: { $regex: search, $options: 'i' } }
            ];
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const retailers = await Retailer.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Retailer.countDocuments(filter);

        return res.status(200).json(
            new ApiResponse(200, {
                retailers,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total / parseInt(limit)),
                    totalItems: total,
                    itemsPerPage: parseInt(limit),
                }
            }, "Retailers fetched successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== GET RETAILER BY ID ====================
export const getRetailerById = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;

        const retailer = await Retailer.findById(id);

        if (!retailer) {
            return res.status(404).json(
                new ApiResponse(404, null, "Retailer not found")
            );
        }

        return res.status(200).json(
            new ApiResponse(200, retailer, "Retailer fetched successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== UPDATE RETAILER ====================
export const updateRetailer = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;
        const { name, shopName, phone, area, isActive } = req.body;

        const retailer = await Retailer.findById(id);

        if (!retailer) {
            return res.status(404).json(
                new ApiResponse(404, null, "Retailer not found")
            );
        }

        if (phone && phone !== retailer.phone) {
            const existingRetailer = await Retailer.findOne({
                phone,
                _id: { $ne: id }
            });

            if (existingRetailer) {
                return res.status(409).json(
                    new ApiResponse(409, null, "Phone number already in use by another retailer")
                );
            }
            retailer.phone = phone.trim();
        }

        if (name) retailer.name = name.trim();
        if (shopName) retailer.shopName = shopName.trim();
        if (area) retailer.area = area.trim();
        if (isActive !== undefined) retailer.isActive = isActive;

        await retailer.save();

        return res.status(200).json(
            new ApiResponse(200, retailer, "Retailer updated successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== DELETE RETAILER ====================
export const deleteRetailer = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;

        const retailer = await Retailer.findById(id);

        if (!retailer) {
            return res.status(404).json(
                new ApiResponse(404, null, "Retailer not found")
            );
        }

        await retailer.deleteOne();

        return res.status(200).json(
            new ApiResponse(200, null, "Retailer deleted successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== TOGGLE RETAILER STATUS ====================
export const toggleRetailerStatus = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;

        const retailer = await Retailer.findById(id);

        if (!retailer) {
            return res.status(404).json(
                new ApiResponse(404, null, "Retailer not found")
            );
        }

        retailer.isActive = !retailer.isActive;
        await retailer.save();

        return res.status(200).json(
            new ApiResponse(200, retailer, `Retailer ${retailer.isActive ? 'activated' : 'deactivated'} successfully`)
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== BULK UPDATE STATUS ====================
export const bulkUpdateRetailerStatus = asyncHandler(async (req, res) => {
    try {
        const { ids, isActive } = req.body;

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json(
                new ApiResponse(400, null, "Retailer IDs array is required")
            );
        }

        const result = await Retailer.updateMany(
            { _id: { $in: ids } },
            { isActive: isActive }
        );

        return res.status(200).json(
            new ApiResponse(200, result, `${result.modifiedCount} retailers updated successfully`)
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});
