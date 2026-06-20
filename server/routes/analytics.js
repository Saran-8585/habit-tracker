const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getSummary, getTrend, getByCategory, getByDayOfWeek,
  getHeatmap, getBestPerforming, getNeedsAttention, getMonthlySummary,
} = require('../controllers/analyticsController');

router.get('/summary', auth, getSummary);
router.get('/trend', auth, getTrend);
router.get('/by-category', auth, getByCategory);
router.get('/by-day-of-week', auth, getByDayOfWeek);
router.get('/heatmap', auth, getHeatmap);
router.get('/best-performing', auth, getBestPerforming);
router.get('/needs-attention', auth, getNeedsAttention);
router.get('/monthly-summary', auth, getMonthlySummary);

module.exports = router;
