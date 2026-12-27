const express = require("express");
const multer = require("multer");

const router = express.Router();

const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const controller = require("../controllers/pyq.controller");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB
  },
});

router.get("/", protect, authorize("admin", "superAdmin"), controller.listAdmin);
router.post(
  "/bulk/import",
  protect,
  authorize("admin", "superAdmin"),
  upload.single("file"),
  controller.bulkImportExcel
);
router.post(
  "/",
  protect,
  authorize("admin", "superAdmin"),
  upload.single("file"),
  controller.create
);
router.put(
  "/:id",
  protect,
  authorize("admin", "superAdmin"),
  upload.single("file"),
  controller.update
);
router.delete("/:id", protect, authorize("admin", "superAdmin"), controller.remove);

module.exports = router;
