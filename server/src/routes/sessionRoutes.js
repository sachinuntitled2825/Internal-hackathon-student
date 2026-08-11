const router = require("express").Router();
const sessionController = require("../controllers/sessionController");
const { authenticate, requireRole } = require("../middleware/auth");

router.post("/start", authenticate, requireRole("teacher"), sessionController.start);
router.get("/:id/token", authenticate, requireRole("teacher"), sessionController.getToken);
router.get("/:id", authenticate, requireRole("teacher"), sessionController.detail);
router.post("/:id/end", authenticate, requireRole("teacher"), sessionController.end);

module.exports = router;
