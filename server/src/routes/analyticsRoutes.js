const router = require("express").Router();
const { studentAnalytics, classAnalytics } = require("../controllers/analyticsController");
const { authenticate } = require("../middleware/auth");

router.get("/student/:id", authenticate, studentAnalytics);
router.get("/class/:id", authenticate, classAnalytics);

module.exports = router;
