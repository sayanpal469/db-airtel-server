import express from "express";
import {
  getCommissionSettings,
  updateCommissionSettings,
} from "../../controllers/settings/commissionSettings.controller.js";
import { verifyAdmin } from "../../middleware/authMiddleware.js";

const router = express.Router();

// All routes are protected and require admin authentication
router.use(verifyAdmin);

router.get("/", getCommissionSettings);
router.put("/", updateCommissionSettings);

export default router;
