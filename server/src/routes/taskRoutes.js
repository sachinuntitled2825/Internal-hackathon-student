const router = require("express").Router();
const { create, listForStudent, toggleDone } = require("../controllers/taskController");
const { authenticate, requireRole } = require("../middleware/auth");

router.post("/", authenticate, requireRole("student"), create);
router.get("/:studentId", authenticate, requireRole("student"), listForStudent);
router.patch("/:id", authenticate, requireRole("student"), toggleDone);

module.exports = router;
