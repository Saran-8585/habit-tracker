const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getHabits, getTodayHabits, getHabit,
  createHabit, updateHabit,
  archiveHabit, restoreHabit, deleteHabit,
} = require('../controllers/habitController');

router.get('/', auth, getHabits);
router.get('/today', auth, getTodayHabits);
router.get('/:id', auth, getHabit);
router.post('/', auth, createHabit);
router.put('/:id', auth, updateHabit);
router.patch('/:id/archive', auth, archiveHabit);
router.patch('/:id/restore', auth, restoreHabit);
router.delete('/:id', auth, deleteHabit);

module.exports = router;
