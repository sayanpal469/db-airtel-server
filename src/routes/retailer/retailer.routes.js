import express from "express";
import {
  createRetailer,
  getAllRetailers,
  getRetailerById,
  updateRetailer,
  deleteRetailer,
  toggleRetailerStatus,
  bulkUpdateRetailerStatus,
} from "../../controllers/retailer/retailer.controller.js";

const router = express.Router();

// ==================== PUBLIC/ACTIVE ROUTES ====================
router.get("/active", async (req, res, next) => {
  req.query.active = 'true';
  next();
}, getAllRetailers);

// ==================== CRUD OPERATIONS ====================

router.post("/", createRetailer);
router.get("/", getAllRetailers);
router.get("/:id", getRetailerById);
router.put("/:id", updateRetailer);
router.delete("/:id", deleteRetailer);
router.patch("/:id/toggle", toggleRetailerStatus);
router.patch("/bulk/status", bulkUpdateRetailerStatus);

export default router;
