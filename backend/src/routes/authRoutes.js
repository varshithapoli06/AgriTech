import express from "express";
import { auth, wrap } from "../auth.js";
import { register, login, getProfile, updateProfile } from "../controllers/authController.js";

const router = express.Router();

router.post("/register", wrap(register));
router.post("/login", wrap(login));
router.get("/me", auth, wrap(getProfile));
router.patch("/me", auth, wrap(updateProfile));

export default router;
