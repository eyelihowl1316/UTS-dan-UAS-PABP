const express = require("express");
const controller = require("../controllers/profileController");
const authMiddleware = require("../middlewares_helpers/auth-middleware");
const upload = require("../middlewares_helpers/profile-upload");

const router = express.Router();

router.get("/", authMiddleware, controller.get);

router.put("/", authMiddleware, controller.update);

router.put(
  "/photo",
  authMiddleware,
  upload.single("photo"),
  controller.uploadPhoto
);

router.put(
  "/password",
  authMiddleware,
  controller.updatePassword
);

module.exports = router;