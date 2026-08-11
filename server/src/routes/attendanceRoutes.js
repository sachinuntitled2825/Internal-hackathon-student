const router = require("express").Router();
const { mark, listForStudent, listForClass } = require("../controllers/attendanceController");
const { authenticate, requireRole } = require("../middleware/auth");

router.post("/mark", authenticate, requireRole("student"), mark);
router.get("/student/:id", authenticate, listForStudent);
router.get("/class/:id", authenticate, listForClass);

module.exports = router;
