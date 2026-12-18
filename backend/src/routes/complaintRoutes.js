import express from "express";
import { auth, roles, wrap } from "../middleware/authMiddleware.js";
import { submitComplaint, getComplaints, updateComplaint } from "../controllers/complaintController.js";

const router = express.Router();

router.post("/", auth, wrap(submitComplaint));
router.get("/", auth, wrap(getComplaints));
router.patch("/:id", auth,roles('admin'), wrap(updateComplaint));

export default router;
