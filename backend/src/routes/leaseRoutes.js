import express from "express";
import { auth, roles, wrap } from "../middleware/authMiddleware.js";
import { requestLease, getLeases, updateLeaseStatus } from "../controllers/leaseController.js";

const router = express.Router();

router.post("/", auth,roles('farmer'), wrap(requestLease));
router.get("/", auth, wrap(getLeases));
router.patch("/:id", auth, wrap(updateLeaseStatus));

export default router;
