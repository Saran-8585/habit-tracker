const router = require('express').Router();
const auth = require('../middleware/auth');
const { upsertLog, getHabitLogs, getLogRange, updateNote } = require('../controllers/logController');

router.post('/', auth, upsertLog);
router.get('/habit/:habitId', auth, getHabitLogs);
router.get('/habit/:habitId/range', auth, getLogRange);
router.patch('/:id/note', auth, updateNote);

module.exports = router;
