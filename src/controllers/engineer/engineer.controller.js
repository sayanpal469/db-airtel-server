import { Engineer } from "../../models/engineer/engineer.model.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

// ==================== CREATE ENGINEER ====================
export const createEngineer = asyncHandler(async (req, res) => {
    try {
        const { name, phone, isActive } = req.body;

        // Validation
        if (!name || !phone) {
            return res.status(400).json(
                new ApiResponse(400, null, "Name and phone are required")
            );
        }

        // Check if engineer with same phone exists
        const existingEngineer = await Engineer.findOne({ phone });
        if (existingEngineer) {
            return res.status(409).json(
                new ApiResponse(409, null, "Engineer with this phone number already exists")
            );
        }

        // Create engineer
        const engineer = await Engineer.create({
            name: name.trim(),
            phone: phone.trim(),
            isActive: isActive !== undefined ? isActive : true,
        });

        return res.status(201).json(
            new ApiResponse(201, engineer, "Engineer created successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== GET ALL ENGINEERS ====================
export const getAllEngineers = asyncHandler(async (req, res) => {
    try {
        const { active, page = 1, limit = 10, search } = req.query;

        // Build filter
        const filter = {};

        // Filter by active status
        if (active !== undefined) {
            filter.isActive = active === 'true';
        }

        // Search by name or phone
        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: 'i' } },
                { phone: { $regex: search, $options: 'i' } }
            ];
        }

        // Pagination
        const skip = (parseInt(page) - 1) * parseInt(limit);

        // Get engineers
        const engineers = await Engineer.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));

        // Get total count
        const total = await Engineer.countDocuments(filter);

        return res.status(200).json(
            new ApiResponse(200, {
                engineers,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages: Math.ceil(total / parseInt(limit)),
                    totalItems: total,
                    itemsPerPage: parseInt(limit),
                }
            }, "Engineers fetched successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== GET ENGINEER BY ID ====================
export const getEngineerById = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;

        const engineer = await Engineer.findById(id);

        if (!engineer) {
            return res.status(404).json(
                new ApiResponse(404, null, "Engineer not found")
            );
        }

        return res.status(200).json(
            new ApiResponse(200, engineer, "Engineer fetched successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== UPDATE ENGINEER ====================
export const updateEngineer = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;
        const { name, phone, isActive } = req.body;

        // Find engineer
        const engineer = await Engineer.findById(id);

        if (!engineer) {
            return res.status(404).json(
                new ApiResponse(404, null, "Engineer not found")
            );
        }

        // If phone is being updated, check for duplicates
        if (phone && phone !== engineer.phone) {
            const existingEngineer = await Engineer.findOne({
                phone,
                _id: { $ne: id }
            });

            if (existingEngineer) {
                return res.status(409).json(
                    new ApiResponse(409, null, "Phone number already in use by another engineer")
                );
            }
            engineer.phone = phone.trim();
        }

        // Update fields
        if (name) engineer.name = name.trim();
        if (isActive !== undefined) engineer.isActive = isActive;

        await engineer.save();

        return res.status(200).json(
            new ApiResponse(200, engineer, "Engineer updated successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== DELETE ENGINEER ====================
export const deleteEngineer = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;

        const engineer = await Engineer.findById(id);

        if (!engineer) {
            return res.status(404).json(
                new ApiResponse(404, null, "Engineer not found")
            );
        }

        await engineer.deleteOne();

        return res.status(200).json(
            new ApiResponse(200, null, "Engineer deleted successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== TOGGLE ENGINEER STATUS ====================
export const toggleEngineerStatus = asyncHandler(async (req, res) => {
    try {
        const { id } = req.params;

        const engineer = await Engineer.findById(id);

        if (!engineer) {
            return res.status(404).json(
                new ApiResponse(404, null, "Engineer not found")
            );
        }

        engineer.isActive = !engineer.isActive;
        await engineer.save();

        return res.status(200).json(
            new ApiResponse(200, engineer, `Engineer ${engineer.isActive ? 'activated' : 'deactivated'} successfully`)
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== BULK UPDATE STATUS ====================
export const bulkUpdateEngineerStatus = asyncHandler(async (req, res) => {
    try {
        const { ids, isActive } = req.body;

        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json(
                new ApiResponse(400, null, "Engineer IDs array is required")
            );
        }

        const result = await Engineer.updateMany(
            { _id: { $in: ids } },
            { isActive: isActive }
        );

        return res.status(200).json(
            new ApiResponse(200, result, `${result.modifiedCount} engineers updated successfully`)
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});