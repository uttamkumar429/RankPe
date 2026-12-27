const asyncHandler = require("../middleware/asyncHandler");
const { successResponse } = require("../utils/response");
const pyqService = require("../services/pyq.service");

// ===============================
// ADMIN
// ===============================

exports.listAdmin = asyncHandler(async (req, res) =>
  successResponse(
    res,
    200,
    "PYQs fetched successfully.",
    await pyqService.getAdminPYQs(req.query)
  )
);

exports.create = asyncHandler(async (req, res) =>
  successResponse(
    res,
    201,
    "PYQ created successfully.",
    await pyqService.createPYQ({
      body: req.body,
      file: req.file,
      createdBy: req.user._id,
    })
  )
);

exports.bulkImportExcel = asyncHandler(async (req, res) =>
  successResponse(
    res,
    201,
    "PYQ mock test imported from Excel successfully.",
    await pyqService.bulkImportPYQFromExcel({
      body: req.body,
      file: req.file,
      createdBy: req.user._id,
    })
  )
);

exports.update = asyncHandler(async (req, res) =>
  successResponse(
    res,
    200,
    "PYQ updated successfully.",
    await pyqService.updatePYQ({
      id: req.params.id,
      body: req.body,
      file: req.file,
    })
  )
);

exports.remove = asyncHandler(async (req, res) =>
  successResponse(
    res,
    200,
    "PYQ deleted successfully.",
    await pyqService.deletePYQ(req.params.id)
  )
);

// ===============================
// STUDENT
// ===============================

exports.listStudent = asyncHandler(async (req, res) =>
  successResponse(
    res,
    200,
    "PYQs fetched successfully.",
    await pyqService.getStudentPYQs(req.user._id, req.query)
  )
);

exports.getStudentOne = asyncHandler(async (req, res) =>
  successResponse(
    res,
    200,
    "PYQ opened successfully.",
    await pyqService.getStudentPYQ(req.user._id, req.params.id)
  )
);

exports.completeStudentPYQ = asyncHandler(async (req, res) =>
  successResponse(
    res,
    200,
    "PYQ mock test submitted successfully.",
    await pyqService.submitStudentPYQAttempt(
      req.user._id,
      req.params.id,
      req.body
    )
  )
);

exports.reviewStudentPYQ = asyncHandler(async (req, res) =>
  successResponse(
    res,
    200,
    "PYQ review loaded successfully.",
    await pyqService.getStudentPYQReview(req.user._id, req.params.id)
  )
);
