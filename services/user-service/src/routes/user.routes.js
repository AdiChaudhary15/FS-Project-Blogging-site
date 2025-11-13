const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { validateRegister, validateLogin, validateUpdateProfile } = require("../middleware/validation.middleware");

// ✅ PUBLIC
router.post("/register", validateRegister, userController.register);
router.post("/login", validateLogin, userController.login);

// ✅ AUTH REQUIRED - Must come before /:id route
router.get("/profile", authenticate, userController.getProfile);
router.put("/profile", authenticate, validateUpdateProfile, userController.updateProfile);

// ✅ PUBLIC: user-service lookup for internal calls (must be last)
// Note: Gateway protects this route for external calls, but internal services need direct access
router.get("/:id", userController.getUserById);

module.exports = router;
