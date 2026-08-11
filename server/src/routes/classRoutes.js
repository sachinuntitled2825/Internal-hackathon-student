const router = require("express").Router();
const { createClass, listByTeacher } = require("../controllers/classController");
const { authenticate, requireRole } = require("../middleware/auth");

router.post("/", authenticate, requireRole("teacher"), createClass);
router.get("/", authenticate, requireRole("teacher"), listByTeacher);

module.exports = router;
