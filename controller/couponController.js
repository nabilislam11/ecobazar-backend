const Coupon = require("../model/couponModel");
const Cart = require("../model/cartModel");

// Get logged-in user ID from authentication middleware
const getUserId = (req) => req.user?._id || req.userId;

// ========================================
// 1. CREATE COUPON (ADMIN)
// ========================================
exports.createCoupon = async (req, res) => {
  try {
    const {
      code,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      startDate,
      expiryDate,
      usageLimit,
      perUserLimit,
      isActive,
    } = req.body;

    if (
      !code ||
      !discountType ||
      discountValue === undefined ||
      !startDate ||
      !expiryDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required coupon fields.",
      });
    }

    const normalizedCode = code.trim().toUpperCase();

    // Validate discount type
    if (!["percentage", "fixed"].includes(discountType)) {
      return res.status(400).json({
        success: false,
        message: "Discount type must be percentage or fixed.",
      });
    }

    const value = Number(discountValue);
    const minimum = Number(minOrderAmount ?? 0);
    const maximum =
      maxDiscount === null || maxDiscount === undefined || maxDiscount === ""
        ? null
        : Number(maxDiscount);

    if (!Number.isFinite(value) || value <= 0) {
      return res.status(400).json({
        success: false,
        message: "Discount value must be greater than zero.",
      });
    }

    if (discountType === "percentage" && value > 100) {
      return res.status(400).json({
        success: false,
        message: "Percentage discount cannot exceed 100%.",
      });
    }

    if (!Number.isFinite(minimum) || minimum < 0) {
      return res.status(400).json({
        success: false,
        message: "Minimum order amount cannot be negative.",
      });
    }

    if (maximum !== null && (!Number.isFinite(maximum) || maximum < 0)) {
      return res.status(400).json({
        success: false,
        message: "Maximum discount must be a valid non-negative number.",
      });
    }

    const start = new Date(startDate);
    const expiry = new Date(expiryDate);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(expiry.getTime()) ||
      start >= expiry
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid coupon dates.",
      });
    }

    if (usageLimit !== undefined && usageLimit !== null && usageLimit !== "") {
      if (!Number.isInteger(Number(usageLimit)) || Number(usageLimit) < 1) {
        return res.status(400).json({
          success: false,
          message: "Usage limit must be a positive integer.",
        });
      }
    }

    if (perUserLimit !== undefined && perUserLimit !== "") {
      if (!Number.isInteger(Number(perUserLimit)) || Number(perUserLimit) < 1) {
        return res.status(400).json({
          success: false,
          message: "Per-user limit must be a positive integer.",
        });
      }
    }

    const existingCoupon = await Coupon.findOne({
      code: normalizedCode,
    });

    if (existingCoupon) {
      return res.status(409).json({
        success: false,
        message: "This coupon code already exists.",
      });
    }

    const coupon = await Coupon.create({
      code: normalizedCode,
      discountType,
      discountValue: value,
      minOrderAmount: minimum,
      maxDiscount: maximum,
      startDate: start,
      expiryDate: expiry,
      usageLimit:
        usageLimit === undefined || usageLimit === null || usageLimit === ""
          ? null
          : Number(usageLimit),
      perUserLimit: perUserLimit ?? 1,
      isActive: isActive ?? true,
    });

    return res.status(201).json({
      success: true,
      message: "Coupon created successfully.",
      coupon,
    });
  } catch (error) {
    console.error("Create Coupon Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create coupon.",
      error: error.message,
    });
  }
};

// ========================================
// 2. GET ALL COUPONS (ADMIN)
// ========================================
exports.getAllCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: coupons.length,
      coupons,
    });
  } catch (error) {
    console.error("Get Coupons Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch coupons.",
    });
  }
};

// ========================================
// 3. GET SINGLE COUPON (ADMIN)
// ========================================
exports.getSingleCoupon = async (req, res) => {
  try {
    const { id } = req.params;

    const coupon = await Coupon.findById(id);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
    }

    return res.status(200).json({
      success: true,
      coupon,
    });
  } catch (error) {
    console.error("Get Single Coupon Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch coupon.",
    });
  }
};

// ========================================
// 4. UPDATE COUPON (ADMIN)
// ========================================
exports.updateCoupon = async (req, res) => {
  try {
    const { id } = req.params;

    const allowedFields = [
      "code",
      "discountType",
      "discountValue",
      "minOrderAmount",
      "maxDiscount",
      "startDate",
      "expiryDate",
      "usageLimit",
      "perUserLimit",
      "isActive",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    });

    if (updates.code !== undefined) {
      updates.code = String(updates.code).trim().toUpperCase();
    }

    if (updates.discountType !== undefined) {
      if (!["percentage", "fixed"].includes(updates.discountType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid discount type.",
        });
      }
    }

    if (updates.discountValue !== undefined) {
      updates.discountValue = Number(updates.discountValue);

      if (
        !Number.isFinite(updates.discountValue) ||
        updates.discountValue <= 0 ||
        (updates.discountType === "percentage" && updates.discountValue > 100)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid discount value.",
        });
      }
    }

    if (updates.minOrderAmount !== undefined) {
      updates.minOrderAmount = Number(updates.minOrderAmount);

      if (
        !Number.isFinite(updates.minOrderAmount) ||
        updates.minOrderAmount < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid minimum order amount.",
        });
      }
    }

    if (updates.maxDiscount !== undefined) {
      updates.maxDiscount =
        updates.maxDiscount === null || updates.maxDiscount === ""
          ? null
          : Number(updates.maxDiscount);

      if (
        updates.maxDiscount !== null &&
        (!Number.isFinite(updates.maxDiscount) || updates.maxDiscount < 0)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid maximum discount.",
        });
      }
    }

    if (updates.startDate !== undefined) {
      updates.startDate = new Date(updates.startDate);
    }

    if (updates.expiryDate !== undefined) {
      updates.expiryDate = new Date(updates.expiryDate);
    }

    if (
      (updates.startDate && Number.isNaN(updates.startDate.getTime())) ||
      (updates.expiryDate && Number.isNaN(updates.expiryDate.getTime()))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon date.",
      });
    }

    if (
      updates.usageLimit !== undefined &&
      updates.usageLimit !== null &&
      updates.usageLimit !== ""
    ) {
      updates.usageLimit = Number(updates.usageLimit);
    } else if (updates.usageLimit === "") {
      updates.usageLimit = null;
    }

    if (updates.perUserLimit !== undefined) {
      updates.perUserLimit = Number(updates.perUserLimit);
    }

    const currentCoupon = await Coupon.findById(id);

    if (!currentCoupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
    }

    const nextCode = updates.code || currentCoupon.code;

    const duplicate = await Coupon.findOne({
      code: nextCode,
      _id: { $ne: id },
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: "This coupon code already exists.",
      });
    }

    const nextStart = updates.startDate || currentCoupon.startDate;
    const nextExpiry = updates.expiryDate || currentCoupon.expiryDate;

    if (nextStart >= nextExpiry) {
      return res.status(400).json({
        success: false,
        message: "Expiry date must be after start date.",
      });
    }

    const nextType = updates.discountType || currentCoupon.discountType;
    const nextValue = updates.discountValue ?? currentCoupon.discountValue;

    if (nextType === "percentage" && (nextValue <= 0 || nextValue > 100)) {
      return res.status(400).json({
        success: false,
        message: "Percentage discount must be between 1 and 100.",
      });
    }

    if (
      updates.usageLimit !== undefined &&
      updates.usageLimit !== null &&
      (!Number.isInteger(updates.usageLimit) || updates.usageLimit < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Usage limit must be a positive integer or null.",
      });
    }

    if (
      updates.perUserLimit !== undefined &&
      (!Number.isInteger(updates.perUserLimit) || updates.perUserLimit < 1)
    ) {
      return res.status(400).json({
        success: false,
        message: "Per-user limit must be a positive integer.",
      });
    }

    const updatedCoupon = await Coupon.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true },
    );

    return res.status(200).json({
      success: true,
      message: "Coupon updated successfully.",
      coupon: updatedCoupon,
    });
  } catch (error) {
    console.error("Update Coupon Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update coupon.",
      error: error.message,
    });
  }
};

// ========================================
// 5. DELETE COUPON (ADMIN)
// ========================================
exports.deleteCoupon = async (req, res) => {
  try {
    const { id } = req.params;

    const coupon = await Coupon.findByIdAndDelete(id);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Coupon deleted successfully.",
    });
  } catch (error) {
    console.error("Delete Coupon Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete coupon.",
    });
  }
};

// ========================================
// 6. APPLY COUPON (CUSTOMER)
// ========================================
exports.applyCoupon = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { code } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please login to apply a coupon.",
      });
    }

    if (!code || !code.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a coupon code.",
      });
    }

    const coupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
    });

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Invalid coupon code.",
      });
    }

    const now = new Date();

    if (!coupon.isActive) {
      return res.status(400).json({
        success: false,
        message: "This coupon is currently inactive.",
      });
    }

    if (now < coupon.startDate) {
      return res.status(400).json({
        success: false,
        message: "This coupon is not active yet.",
      });
    }

    if (now > coupon.expiryDate) {
      return res.status(400).json({
        success: false,
        message: "This coupon has expired.",
      });
    }

    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({
        success: false,
        message: "This coupon usage limit has been reached.",
      });
    }

    // Check this user's previous successful usage
    const userUsage = coupon.usedBy.find(
      (entry) => entry.user.toString() === userId.toString(),
    );

    if (userUsage && userUsage.count >= coupon.perUserLimit) {
      return res.status(400).json({
        success: false,
        message:
          "You have already used this coupon the maximum number of times.",
      });
    }

    // Get cart from database, not from frontend
    const cartItems = await Cart.find({ user: userId }).populate("product");

    if (!cartItems.length) {
      return res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
    }

    // Calculate subtotal using database product prices
    const subtotal = cartItems.reduce((total, item) => {
      if (!item.product) return total;

      const price = Number(item.product.price) || 0;
      const quantity = Number(item.quantity) || 0;

      return total + price * quantity;
    }, 0);

    if (subtotal <= 0) {
      return res.status(400).json({
        success: false,
        message: "Unable to calculate cart subtotal.",
      });
    }

    if (subtotal < coupon.minOrderAmount) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount is ৳${coupon.minOrderAmount}.`,
        minOrderAmount: coupon.minOrderAmount,
        subtotal,
      });
    }

    // Calculate discount
    let discount = 0;

    if (coupon.discountType === "percentage") {
      discount = (subtotal * coupon.discountValue) / 100;
    } else {
      discount = coupon.discountValue;
    }

    if (coupon.maxDiscount !== null) {
      discount = Math.min(discount, coupon.maxDiscount);
    }

    // Discount cannot exceed subtotal
    discount = Math.min(discount, subtotal);

    discount = Number(discount.toFixed(2));

    const total = Number((subtotal - discount).toFixed(2));

    return res.status(200).json({
      success: true,
      message: "Coupon applied successfully.",
      coupon: {
        id: coupon._id,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      },
      subtotal,
      discount,
      total,
    });
  } catch (error) {
    console.error("Apply Coupon Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to apply coupon.",
      error: error.message,
    });
  }
};
