import express from "express";
import {
  createConnection,
  getAllConnections,
  getConnectionById,
  updateConnectionStatus,
} from "../../controllers/connection/connection.controller.js";
import { verifyAdmin } from "../../middleware/authMiddleware.js";

const router = express.Router();

// All routes are protected and require admin authentication
router.use(verifyAdmin);

router.post("/", createConnection);
router.get("/", getAllConnections);
router.get("/:id", getConnectionById);
router.patch("/:id/status", updateConnectionStatus);

export default router;
