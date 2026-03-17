import { Router } from "express";
import { 
    getDashboardOverview, 
    getReports 
} from "../../controllers/dashboard/dashboard.controller.js";
import { verifyAdmin } from "../../middlewares/auth.middleware.js";

const router = Router();

router.use(verifyAdmin);

router.route("/overview").get(getDashboardOverview);
router.route("/reports").get(getReports);

export default router;
