const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Post = require('../models/Post');
const { protect, optionalAuth, checkBanned } = require('../middleware/auth');

// @route   GET /api/users/search
// @desc    Search users by username or name
// @access  Public
router.get('/search', optionalAuth, async (req, res, next) => {
  try {
    const q = req.query.q || '';
    if (!q.trim()) return res.json({ success: true, users: [] });

    const users = await User.find({
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { name: { $regex: q, $options: 'i' } }
      ],
      isBanned: false
    }).select('name username avatar bio followers').limit(10);

    res.json({ success: true, users });
  } catch (err) { next(err); }
});

// @route   GET /api/users/:username
// @desc    Get user profile + their posts
// @access  Public
router.get('/:username', optionalAuth, async (req, res, next) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const posts = await Post.find({ author: user._id, status: 'published' })
      .populate('category', 'name slug color')
      .sort({ publishedAt: -1 });

    let isFollowing = false;
    if (req.user) {
      isFollowing = user.followers.includes(req.user.id);
    }

    res.json({ success: true, user, posts, isFollowing });
  } catch (err) { next(err); }
});

// @route   POST /api/users/:id/follow
// @desc    Toggle follow/unfollow
// @access  Private
router.post('/:id/follow', protect, checkBanned, async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
    }
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) return res.status(404).json({ success: false, message: 'User not found' });

    const isFollowing = targetUser.followers.includes(req.user.id);

    if (isFollowing) {
      targetUser.followers = targetUser.followers.filter(id => id.toString() !== req.user.id);
      await User.findByIdAndUpdate(req.user.id, { $pull: { following: req.params.id } });
    } else {
      targetUser.followers.push(req.user.id);
      await User.findByIdAndUpdate(req.user.id, { $addToSet: { following: req.params.id } });
    }
    await targetUser.save();

    res.json({ success: true, isFollowing: !isFollowing, followerCount: targetUser.followers.length });
  } catch (err) { next(err); }
});

// @route   GET /api/users/:id/followers
// @desc    Get user's followers list
// @access  Public
router.get('/:id/followers', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate('followers', 'name username avatar bio');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, followers: user.followers });
  } catch (err) { next(err); }
});

// @route   GET /api/users/:id/following
// @desc    Get user's following list
// @access  Public
router.get('/:id/following', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate('following', 'name username avatar bio');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, following: user.following });
  } catch (err) { next(err); }
});

module.exports = router;


