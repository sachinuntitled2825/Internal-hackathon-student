const router = require("express").Router();
const { timetable, freePeriods, suggestions } = require("../controllers/timetableController");
const { authenticate, requireRole } = require("../middleware/auth");

router.get("/timetable/:studentId", authenticate, timetable);
router.get("/freeperiods/:studentId", authenticate, requireRole("student"), freePeriods);
router.get("/suggestions/:studentId", authenticate, requireRole("student"), suggestions);

module.exports = router;
