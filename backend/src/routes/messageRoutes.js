import express from "express";
import { auth, wrap } from "../middleware/authMiddleware.js";
import { getMessages, sendMessage, getContacts } from "../controllers/messageController.js";

const router = express.Router();

router.get("/messages", auth, wrap(getMessages));
router.post("/messages", auth, wrap(sendMessage));
router.get("/contacts", auth, wrap(getContacts));

export default router;
