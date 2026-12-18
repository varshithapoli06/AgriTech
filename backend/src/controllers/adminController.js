import { User, Product, Land } from "../models.js";
import { fail, owner } from "../middleware/authMiddleware.js";
import { find, publicUser, userFields } from "../utils/apiHelpers.js";

export const getUsers = async(req,res)=>res.json(await User.find().sort('-createdAt'));

export const updateUser = async(req,res)=>{const u=await find(User,req.params.id);if(u.role==='admin')throw fail(403,'Admin accounts cannot be changed here.');if(typeof req.body.active!=='boolean')throw fail(400,'active must be boolean.');u.active=req.body.active;await u.save();res.json(publicUser(u));};

export const getListings = (Model, field) => async (req, res) =>
  res.json(await Model.find().populate(field, userFields).sort('-createdAt'));

export const updateListing = (Model) => async (req, res) => {
  const d = await find(Model, req.params.id);
  if (typeof req.body.hidden !== 'boolean') throw fail(400, 'hidden must be boolean.');
  d.hidden = req.body.hidden;
  await d.save();
  res.json(d);
};

export const getAllProducts = getListings(Product, 'farmer');
export const updateProductVisibility = updateListing(Product);
export const getAllLands = getListings(Land, 'owner');
export const updateLandVisibility = updateListing(Land);
