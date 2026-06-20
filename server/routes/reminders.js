const router = require('express').Router();
const auth = require('../middleware/auth');
const { getReminders, updateReminder, toggleReminder } = require('../controllers/reminderController');

router.get('/', auth, getReminders);
router.put('/:habitId', auth, updateReminder);
router.patch('/:habitId/toggle', auth, toggleReminder);

module.exports = router;
