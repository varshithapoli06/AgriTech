import { User, Product } from "../models.js";

export const getProducts = async (req, res) => {

  const ids = await User.find({
    active: true,
    role: "farmer"
  }).distinct("_id");

  const products = await Product.find({
    available: true,
    hidden: false,
    quantity: { $gt: 0 },
    farmer: { $in: ids }
  })
    .populate("farmer", "name location farmName role")
    .sort("-createdAt");

  res.json(products);
};