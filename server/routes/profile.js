const router = require('express').Router();
const auth = require('../middleware/auth');
const { updateProfile, updatePassword, exportData, clearData } = require('../controllers/profileController');

router.put('/', auth, updateProfile);
router.put('/password', auth, updatePassword);
router.get('/export', auth, exportData);
router.delete('/data', auth, clearData);

module.exports = router;
