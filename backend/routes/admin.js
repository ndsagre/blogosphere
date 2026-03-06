const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Post = require('../models/Post');
const Report = require('../models/Report');
const Comment = require('../models/Comment');
const { protect, authorize } = require('../middleware/auth');

// All admin routes require auth + admin role
router.use(protect, authorize('admin'));

// @route   GET /api/admin/stats
// @desc    Get platform statistics
// @access  Admin
router.get('/stats', async (req, res, next) => {
  try {
    const [
      totalUsers, totalPosts, totalComments, pendingReports,
      bannedUsers, publishedPosts, newUsersThisWeek
    ] = await Promise.all([
      User.countDocuments(),
      Post.countDocuments(),
      Comment.countDocuments(),
      Report.countDocuments({ status: 'pending' }),
      User.countDocuments({ isBanned: true }),
      Post.countDocuments({ status: 'published' }),
      User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } })
    ]);

    res.json({
      success: true,
      stats: { totalUsers, totalPosts, totalComments, pendingReports, bannedUsers, publishedPosts, newUsersThisWeek }
    });
  } catch (err) { next(err); }
});

// @route   GET /api/admin/users
// @desc    Get all users with filters
// @access  Admin
router.get('/users', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isBanned !== undefined) filter.isBanned = req.query.isBanned === 'true';
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { username: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const users = await User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
    const total = await User.countDocuments(filter);

    res.json({ success: true, count: users.length, total, page, pages: Math.ceil(total / limit), users });
  } catch (err) { next(err); }
});

// @route   PUT /api/admin/users/:id/ban
// @desc    Ban a user
// @access  Admin
router.put('/users/:id/ban', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ success: false, message: 'Cannot ban admin users' });

    user.isBanned = true;
    user.bannedAt = Date.now();
    user.bannedReason = req.body.reason || 'Violation of terms of service';
    await user.save();

    res.json({ success: true, message: 'User banned successfully', user });
  } catch (err) { next(err); }
});

// @route   PUT /api/admin/users/:id/unban
// @desc    Unban a user
// @access  Admin
router.put('/users/:id/unban', async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBanned: false, bannedAt: null, bannedReason: null },
      { new: true }
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, message: 'User unbanned successfully', user });
  } catch (err) { next(err); }
});

// @route   GET /api/admin/posts
// @desc    Get all posts with filters
// @access  Admin
router.get('/posts', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) filter.$text = { $search: req.query.search };

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const posts = await Post.find(filter)
      .populate('author', 'name username avatar')
      .populate('category', 'name')
      .sort({ createdAt: -1 }).skip(skip).limit(limit);

    const total = await Post.countDocuments(filter);
    res.json({ success: true, count: posts.length, total, page, pages: Math.ceil(total / limit), posts });
  } catch (err) { next(err); }
});

// @route   DELETE /api/admin/posts/:id
// @desc    Delete any post (admin)
// @access  Admin
router.delete('/posts/:id', async (req, res, next) => {
  try {
    const post = await Post.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    await Comment.deleteMany({ post: req.params.id });
    res.json({ success: true, message: 'Post and its comments deleted' });
  } catch (err) { next(err); }
});

module.exports = router;


