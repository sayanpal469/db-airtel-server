import { Router } from "express";
import { 
    getPayouts, 
    updatePayoutStatus, 
    getMonthlySummary 
} from "../../controllers/finance/payout.controller.js";
import { verifyAdmin } from "../../middlewares/auth.middleware.js";

const router = Router();

// Secure all routes with admin middleware
router.use(verifyAdmin);

router.route("/list").get(getPayouts);
router.route("/status").patch(updatePayoutStatus);
router.route("/summary").get(getMonthlySummary);
router.route("/history").get(getHistory);
router.route("/analytics").get(getAnalytics);

export default router;
