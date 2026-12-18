import express from "express";
import { auth, roles, wrap } from "../middleware/authMiddleware.js";
import { getLands, getMyLands, createLand, updateLand, unlistLand } from "../controllers/landController.js";

const router = express.Router();

router.get("/", wrap(getLands));
router.get("/mine", auth,roles('landowner','farmer'), wrap(getMyLands));
router.post("/", auth,roles('landowner','farmer'), wrap(createLand));
router.patch("/:id", auth,roles('landowner','farmer'), wrap(updateLand));
router.delete("/:id", auth,roles('landowner','farmer'), wrap(unlistLand));

export default router;
