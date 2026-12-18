import express from "express";
import { auth, roles, wrap } from "../middleware/authMiddleware.js";
import { getUsers, updateUser, getAllProducts, updateProductVisibility, getAllLands, updateLandVisibility } from "../controllers/adminController.js";

const router = express.Router();

router.get("/users", auth,roles('admin'), wrap(getUsers));
router.patch("/users/:id", auth,roles('admin'), wrap(updateUser));
router.get("/products", auth, roles('admin'), wrap(getAllProducts));
router.patch("/products/:id", auth, roles('admin'), wrap(updateProductVisibility));
router.get("/lands", auth, roles('admin'), wrap(getAllLands));
router.patch("/lands/:id", auth, roles('admin'), wrap(updateLandVisibility));

export default router;
