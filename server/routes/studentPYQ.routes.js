const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/auth.middleware");
const authorize = require("../middleware/role.middleware");
const controller = require("../controllers/pyq.controller");

router.get("/", protect, authorize("student"), controller.listStudent);
router.get("/:id", protect, authorize("student"), controller.getStudentOne);
router.post("/:id/complete", protect, authorize("student"), controller.completeStudentPYQ);
router.get("/:id/review", protect, authorize("student"), controller.reviewStudentPYQ);

module.exports = router;
