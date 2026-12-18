import { User, Message } from "../models.js";
import { fail } from "../middleware/authMiddleware.js";
import { find, same, userFields } from "../utils/apiHelpers.js";

export const getMessages = async(req,res)=>res.json(await Message.find({$or:[{sender:req.user._id},{recipient:req.user._id}]}).populate('sender recipient',userFields).sort('-createdAt'));

export const sendMessage = async(req,res)=>{const recipient=await find(User,req.body.recipient);if(!recipient.active||same(recipient._id,req.user._id))throw fail(400,'Invalid recipient.');res.status(201).json(await Message.create({sender:req.user._id,recipient:recipient._id,body:req.body.body}));};

export const getContacts = async(req,res)=>res.json(await User.find({active:true,_id:{$ne:req.user._id}}).select(userFields).sort('name'));
