import express from "express";
import cors from "cors";

const app = express();

// CORS setup
app.use(cors());


// Normal body parsers (used for all other routes)
app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ extended: true, limit: "100mb" }));
app.use(express.static("public"));

// Other routes
import engineerRoutes from "./routes/engineer/engineer.routes.js";
import retailerRoutes from "./routes/retailer/retailer.routes.js";
import adminRoutes from "./routes/admin/admin.routes.js";
import commissionSettingsRoutes from "./routes/settings/commissionSettings.routes.js";
import connectionRoutes from "./routes/connection/connection.routes.js";
import payoutRoutes from "./routes/finance/payout.routes.js";
import cableRoutes from "./routes/inventory/cable.routes.js";
import dashboardRoutes from "./routes/dashboard/dashboard.routes.js";

// Use routes
app.use("/api/v1/engineers", engineerRoutes);
app.use("/api/v1/retailers", retailerRoutes);
app.use("/api/v1/auth", adminRoutes);
app.use("/api/v1/settings/commission", commissionSettingsRoutes);
app.use("/api/v1/connections", connectionRoutes);
app.use("/api/v1/payouts", payoutRoutes);
app.use("/api/v1/inventory/cable", cableRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);

// Home route
app.get("/", (req, res) => {
  res.send("Welcome To Deshbondhu Airtel Server");
});

export default app;
