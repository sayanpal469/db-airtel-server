import { Router } from "express";
import { 
    manageStock, 
    allocateToEngineer, 
    getInventoryStatus, 
    getUsageReport 
} from "../../controllers/inventory/cable.controller.js";
import { verifyAdmin } from "../../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyAdmin);

router.route("/stock").post(manageStock);
router.route("/allocate").post(allocateToEngineer);
router.route("/status").get(getInventoryStatus);
router.route("/report").get(getUsageReport);

export default router;
