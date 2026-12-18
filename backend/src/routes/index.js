import express from "express";
import { wrap } from "../middleware/authMiddleware.js";
import { health } from "../controllers/healthController.js";
import authRoutes from "./authRoutes.js";
import productRoutes from "./productRoutes.js";
import orderRoutes from "./orderRoutes.js";
import landRoutes from "./landRoutes.js";
import leaseRoutes from "./leaseRoutes.js";
import messageRoutes from "./messageRoutes.js";
import complaintRoutes from "./complaintRoutes.js";
import adminRoutes from "./adminRoutes.js";

const router = express.Router();
router.get("/health", wrap(health));
router.use("/auth", authRoutes);
router.use("/products", productRoutes);
router.use("/orders", orderRoutes);
router.use("/lands", landRoutes);
router.use("/leases", leaseRoutes);
router.use("/", messageRoutes);
router.use("/complaints", complaintRoutes);
router.use("/admin", adminRoutes);

export default router;

