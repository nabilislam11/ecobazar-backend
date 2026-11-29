const express = require("express");
const upload = require("../middleware/uploads");
const {
  registrationLimiter,
  loginLimiter,
  resentMailLimiter,
} = require("../utils/limiter");
const {
  registrationController,
  loginController,
  forgotPasswordController,
  resetPasswordController,
  resentVerificationController,
  verifyEmailController,
} = require("../controller/authController");
const {
  createProductController,
  getSingleProduct,
  getAllProduct,
  deleteProduct,
  updateProduct,
  bulkCreateProductController,
} = require("../controller/productController");
const {
  createCartController,
  getCartController,
  incremetDrecrimentCartController,
  deleteCartController,
} = require("../controller/cartController");
const {
  getAllUserController,
  getUserVerifiedController,
  getSingleUserController,
  deleteUserController,
  updateUserController,
  holdUserController,
  searchUserController,
  // getUserByIdController,
} = require("../controller/userController");
const {
  createCategory,
  getAllCategories,
  getSingleCategory,
  updateCategory,
  deleteCategory,
  getProductsByCategory,
} = require("../controller/categoryController");
const {
  createSubCategory,
  getAllSubCategories,
  getSingleSubCategory,
  updateSubCategory,
  deleteSubCategory,
} = require("../controller/subCategoryController");
const {
  toggleWishlistController,
  getWishlistController,
} = require("../controller/wishlistController");
const paymentController = require("../controller/paymentController");
const paymentSuccessController = require("../controller/paymentSuccessController");
const createCodOrderController = require("../controller/codOrderController");
const createPaymentExitController = require("../controller/paymentExitController");
const {
  subscribeNewsletterController,
  getNewsletterSubscribersController,
} = require("../controller/newsletterController");
const {
  createCoupon,
  getAllCoupons,
  getSingleCoupon,
  updateCoupon,
  deleteCoupon,
  applyCoupon,
} = require("../controller/couponController");
const {
  secureMiddleware,
  adminMiddleware,
} = require("../middleware/secureMiddleware");
const router = express.Router();
router.post("/registration", registrationLimiter, registrationController);
router.post("/login", loginLimiter, loginController);
router.post("/forgotpassword", forgotPasswordController);
router.post("/resetpassword/:token", resetPasswordController);
router.post(
  "/resentveryficationemail",
  resentMailLimiter,
  resentVerificationController,
);
router.post("/verifyemail/:token", verifyEmailController);

//category create
router.post("/createcategory", createCategory);

router.get("/allcategory", getAllCategories);

router.get("/singlecategory/:id", getSingleCategory);
router.get("/getproductsbycategory/:id", getProductsByCategory);

router.put("/updatecategory/:id", updateCategory);

router.delete("/deletecategory/:id", deleteCategory);
//subCategory

router.post("/createsubcategory", createSubCategory);

router.get("/allsubcategory", getAllSubCategories);

router.get("/singlesubcategory/:id", getSingleSubCategory);

router.put("/updatesubcategory/:id", updateSubCategory);

router.delete("/deletesubcategory/:id", deleteSubCategory);
// product create
router.post(
  "/createproduct",
  upload.array("images", 5),
  createProductController,
);
// router.post(
//   "/bulkcreateproduct",
//   upload.single("file"),
//   bulkCreateProductController,
// );
router.get("/getallproduct", getAllProduct);
router.get("/getsingleproduct/:id", getSingleProduct);
router.delete("/deleteproduct/:id", deleteProduct);
router.post("/updateproduct/:id", upload.array("images", 5), updateProduct);

// cart management
router.post("/create/cart", createCartController);
router.get("/get-cart/:userId", getCartController);
router.put("/cart-update/:id", incremetDrecrimentCartController);
router.delete("/cart-delete/:id", deleteCartController);
//wishlist managment
router.post("/create/wishlist", toggleWishlistController);
router.get("/get/wishlist/:userId", getWishlistController);
// order managment
router.post("/orders/cod", createCodOrderController);
router.post("/payment", paymentController);
router.post("/payment/success", paymentSuccessController);
router.post("/payment/cancel", createPaymentExitController("cancelled"));
router.post("/payment/fail", createPaymentExitController("failed"));
//Subscribenewsletter
// user managment
router.post("/newsletter/subscribe", subscribeNewsletterController);
router.post("/newsletter/getsubscribe", getNewsletterSubscribersController);
router.get("/alluser", getAllUserController);
// router.get("/get/user/:id", getUserByIdController);

router.get("/getverifieduser", getUserVerifiedController);
router.get("/allsingleuser/:id", getSingleUserController);
router.delete("/deletuser/:id", deleteUserController);
router.put("/holduser/:id", holdUserController);
router.put("/updateuser/:id", updateUserController);
router.post("/searchuser", searchUserController);
// coupon route
// Admin routes
router.post("/create-coupon", secureMiddleware, adminMiddleware, createCoupon);
router.get("/all-coupon", secureMiddleware, getAllCoupons);
router.get("/singlecoupon/:id", secureMiddleware, getSingleCoupon);
router.put("/update-coupon/:id", secureMiddleware, updateCoupon);
router.delete("/delete-coupon/:id", secureMiddleware, deleteCoupon);

// Customer route
router.post("/apply", secureMiddleware, applyCoupon);

module.exports = router;
