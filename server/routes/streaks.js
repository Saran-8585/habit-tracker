const router = require('express').Router();
const auth = require('../middleware/auth');
const { getHabitStreaks, getLongestStreak } = require('../controllers/streakController');

router.get('/habit/:habitId', auth, getHabitStreaks);
router.get('/longest', auth, getLongestStreak);

module.exports = router;
