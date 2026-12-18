import { User, Product, Order } from "../models.js";
import { fail } from "../middleware/authMiddleware.js";
import { find, same, userFields, amount, price } from "../utils/apiHelpers.js";

const orderQuery=q=>Order.find(q).populate('buyer farmer',userFields).sort('-createdAt');

export const requestOrder = async (req, res) => {

    const { product, quantity, address } = req.body;

    const qty = amount(quantity, "quantity", 0.001);

    if (
      typeof address !== "string" ||
      !address.trim() ||
      address.length > 500
    ) {
      throw fail(400, "Enter a valid delivery address.");
    }

    const p = await find(Product, product);

    if (!p.available || p.hidden) {
      throw fail(400, "Product is not available.");
    }

    const farmer = await User.findById(p.farmer);

    if (!farmer || !farmer.active || farmer.role !== "farmer") {
      throw fail(400, "Farmer is not available.");
    }

    if (p.quantity < qty) {
      throw fail(400, "Insufficient product stock.");
    }

    const unitPrice = price(p);

    const order = new Order({
      buyer: req.user._id,
      farmer: p.farmer,
      product: p._id,
      productName: p.name,
      unit: p.unit,
      quantity: qty,
      unitPrice,
      total: Math.round(qty * unitPrice * 100) / 100,
      address: address.trim(),

      // Every order starts as a request.
      status: "pending"
    });

    await order.validate();

    // Reserve available stock.
    const reserved = await Product.findOneAndUpdate(
      {
        _id: p._id,
        available: true,
        hidden: false,
        quantity: { $gte: qty },
        price: p.price,
        deal: p.deal,
        dealPrice: p.dealPrice ?? null,
        dealEnds: p.dealEnds ?? null
      },
      {
        $inc: { quantity: -qty }
      },
      {
        new: true
      }
    );

    if (!reserved) {
      throw fail(
        409,
        "Stock or price changed. Please refresh and try again."
      );
    }

    try {
      await order.save();
    } catch (error) {

      // Restore stock if saving the request fails.
      await Product.updateOne(
        { _id: p._id },
        { $inc: { quantity: qty } }
      );

      throw error;
    }

    res.status(201).json({
      message: "Order request sent to farmer.",
      order
    });
  };

export const getOrders = async(req,res)=>res.json(await orderQuery(req.user.role==='admin'?{}:req.user.role==='farmer'?{farmer:req.user._id}:{buyer:req.user._id}));

export const updateOrderStatus = async (req, res) => {

    const order = await find(Order, req.params.id);
    const newStatus = req.body.status;

    const isFarmer =
      req.user.role === "farmer" &&
      same(order.farmer, req.user._id);

    const isCustomer =
      ["customer", "business"].includes(req.user.role) &&
      same(order.buyer, req.user._id);

    const isAdmin = req.user.role === "admin";

    let allowed = false;

    // Only the assigned farmer can approve or reject.
    if (
      order.status === "pending" &&
      isFarmer &&
      ["confirmed", "rejected"].includes(newStatus)
    ) {
      allowed = true;
    }

    // Customer can withdraw a pending request.
    if (
      order.status === "pending" &&
      isCustomer &&
      newStatus === "cancelled"
    ) {
      allowed = true;
    }

    // Farmer or admin can manage confirmed orders.
    if (
      order.status === "confirmed" &&
      (isFarmer || isAdmin) &&
      ["shipped", "cancelled"].includes(newStatus)
    ) {
      allowed = true;
    }

    // Complete delivery.
    if (
      order.status === "shipped" &&
      (isFarmer || isAdmin) &&
      newStatus === "delivered"
    ) {
      allowed = true;
    }

    if (!allowed) {
      throw fail(
        403,
        "You cannot perform this order action."
      );
    }

    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: order.status
      },
      {
        $set: { status: newStatus }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedOrder) {
      throw fail(
        409,
        "Order status changed. Please refresh."
      );
    }

    // Release reserved stock for cancelled or rejected orders.
    if (
      newStatus === "rejected" ||
      newStatus === "cancelled"
    ) {
      await Product.updateOne(
        { _id: order.product },
        {
          $inc: {
            quantity: order.quantity
          }
        }
      );
    }

    res.json({
      message: `Order ${newStatus} successfully.`,
      order: updatedOrder
    });
  };
