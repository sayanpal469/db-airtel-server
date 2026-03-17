import { CommissionSettings } from "../../models/settings/commissionSettings.model.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";

// ==================== GET COMMISSION SETTINGS ====================
export const getCommissionSettings = asyncHandler(async (req, res) => {
    try {
        let settings = await CommissionSettings.findOne();

        // If no settings exist, create a default one
        if (!settings) {
            settings = await CommissionSettings.create({
                companyCost: 0,
                customerPrice: 0,
                engineerInstallCharge: 0,
                retailerCommissionNormal: 0,
                retailerCommissionWiFiOnly: 0,
            });
        }

        return res.status(200).json(
            new ApiResponse(200, settings, "Commission settings fetched successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});

// ==================== UPDATE COMMISSION SETTINGS ====================
export const updateCommissionSettings = asyncHandler(async (req, res) => {
    try {
        const {
            companyCost,
            customerPrice,
            engineerInstallCharge,
            retailerCommissionNormal,
            retailerCommissionWiFiOnly,
        } = req.body;

        let settings = await CommissionSettings.findOne();

        if (!settings) {
            settings = new CommissionSettings();
        }

        if (companyCost !== undefined) settings.companyCost = companyCost;
        if (customerPrice !== undefined) settings.customerPrice = customerPrice;
        if (engineerInstallCharge !== undefined) settings.engineerInstallCharge = engineerInstallCharge;
        if (retailerCommissionNormal !== undefined) settings.retailerCommissionNormal = retailerCommissionNormal;
        if (retailerCommissionWiFiOnly !== undefined) settings.retailerCommissionWiFiOnly = retailerCommissionWiFiOnly;

        await settings.save();

        return res.status(200).json(
            new ApiResponse(200, settings, "Commission settings updated successfully")
        );
    } catch (error) {
        return res.status(500).json(
            new ApiResponse(500, null, error.message)
        );
    }
});
