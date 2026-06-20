const router = require('express').Router();
const auth = require('../middleware/auth');
const { register, login, me, onboardingComplete } = require('../controllers/authController');

router.post('/register', register);
router.post('/login', login);
router.get('/me', auth, me);
router.patch('/onboarding-complete', auth, onboardingComplete);

module.exports = router;
