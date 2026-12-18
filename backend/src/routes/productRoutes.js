import express from "express";
import { getProducts } from "../controllers/productController.js";
import { wrap } from "../auth.js";

const router = express.Router();

router.get("/", wrap(getProducts));

export default router;