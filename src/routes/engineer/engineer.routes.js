import express from "express";
import {
  createEngineer,
  getAllEngineers,
  getEngineerById,
  updateEngineer,
  deleteEngineer,
  toggleEngineerStatus,
  bulkUpdateEngineerStatus,
} from "../../controllers/engineer/engineer.controller.js";

const router = express.Router();

// ==================== PUBLIC ROUTES ====================
// Get active engineers (public access)
router.get("/active", async (req, res, next) => {
  req.query.active = 'true';
  next();
}, getAllEngineers);

// ==================== CRUD OPERATIONS ====================

// Create new engineer
router.post("/", createEngineer);

// Get all engineers (with filters and pagination)
router.get("/", getAllEngineers);

// Get engineer by ID
router.get("/:id", getEngineerById);

// Update engineer
router.put("/:id", updateEngineer);

// Delete engineer
router.delete("/:id", deleteEngineer);

// Toggle engineer status
router.patch("/:id/toggle", toggleEngineerStatus);

// Bulk update status
router.patch("/bulk/status", bulkUpdateEngineerStatus);

export default router;