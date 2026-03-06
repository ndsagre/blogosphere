const express = require('express');
const router = express.Router();
const Report = require('../models/Report');
const { protect, authorize, checkBanned } = require('../middleware/auth');

// @route   POST /api/reports
// @desc    Create a report
// @access  Private
router.post('/', protect, checkBanned, async (req, res, next) => {
  try {
    const report = await Report.create({ ...req.body, reporter: req.user.id });
    res.status(201).json({ success: true, report });
  } catch (err) { next(err); }
});

// @route   GET /api/reports
// @desc    Get all reports (admin only)
// @access  Admin
router.get('/', protect, authorize('admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const reports = await Report.find(filter)
      .populate('reporter', 'name username avatar')
      .populate('resolvedBy', 'name username')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: reports.length, reports });
  } catch (err) { next(err); }
});

// @route   PUT /api/reports/:id
// @desc    Resolve/dismiss a report (admin only)
// @access  Admin
router.put('/:id', protect, authorize('admin'), async (req, res, next) => {
  try {
    const report = await Report.findByIdAndUpdate(
      req.params.id,
      {
        status: req.body.status,
        resolution: req.body.resolution,
        resolvedBy: req.user.id,
        resolvedAt: Date.now()
      },
      { new: true }
    );
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    res.json({ success: true, report });
  } catch (err) { next(err); }
});

module.exports = router;


