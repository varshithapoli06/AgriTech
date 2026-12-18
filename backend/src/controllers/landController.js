import { User, Land } from "../models.js";
import { fail, owner } from "../middleware/authMiddleware.js";
import { pick, find, userFields, imageOK, amount, bools } from "../utils/apiHelpers.js";

const landKeys=['title','location','acres','rent','description','image','available'];
function landFields(b){const f=pick(b,landKeys);bools(f,['available']);if('image'in f&&!imageOK(f.image))throw fail(400,'Invalid image.');if('acres'in f)amount(f.acres,'acres',0.01);if('rent'in f)amount(f.rent,'rent',0.01);return f;}

export const getLands = async(req,res)=>{const ids=await User.find({active:true,role:{$in:['landowner','farmer']}}).distinct('_id');res.json(await Land.find({available:true,hidden:false,leased:false,owner:{$in:ids}}).populate('owner',userFields).sort('-createdAt'));};

export const getMyLands = async(req,res)=>res.json(await Land.find({owner:req.user._id}).sort('-createdAt'));

export const createLand = async(req,res)=>res.status(201).json(await Land.create({...landFields(req.body),owner:req.user._id}));

export const updateLand = async(req,res)=>{const l=await find(Land,req.params.id);owner(l,'owner',req.user);Object.assign(l,landFields(req.body));await l.save();res.json(l);};

export const unlistLand = async(req,res)=>{const l=await find(Land,req.params.id);owner(l,'owner',req.user);l.available=false;await l.save();res.json(l);};
