const express = require('express');
const router = express.Router();
const Comment = require('../models/Comment');
const { protect, optionalAuth, checkBanned } = require('../middleware/auth');

// @route   GET /api/comments/post/:postId
// @desc    Get all comments for a post
// @access  Public
router.get('/post/:postId', optionalAuth, async (req, res, next) => {
  try {
    const comments = await Comment.find({ post: req.params.postId, parent: null })
      .populate('author', 'name username avatar')
      .populate({
        path: 'replies',
        populate: { path: 'author', select: 'name username avatar' },
        options: { sort: { createdAt: 1 } }
      })
      .sort({ createdAt: -1 });

    res.json({ success: true, count: comments.length, comments });
  } catch (err) { next(err); }
});

// @route   POST /api/comments
// @desc    Create a comment
// @access  Private
router.post('/', protect, checkBanned, async (req, res, next) => {
  try {
    const { content, post, parent } = req.body;
    const comment = await Comment.create({
      content, post, parent: parent || null,
      author: req.user.id
    });
    const populated = await comment.populate('author', 'name username avatar');
    res.status(201).json({ success: true, comment: populated });
  } catch (err) { next(err); }
});

// @route   PUT /api/comments/:id
// @desc    Update own comment
// @access  Private
router.put('/:id', protect, checkBanned, async (req, res, next) => {
  try {
    let comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
    if (comment.author.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    comment.content = req.body.content;
    await comment.save();
    res.json({ success: true, comment });
  } catch (err) { next(err); }
});

// @route   DELETE /api/comments/:id
// @desc    Delete own comment
// @access  Private
router.delete('/:id', protect, checkBanned, async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });
    if (comment.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await comment.deleteOne();
    // Delete replies too
    await Comment.deleteMany({ parent: req.params.id });
    res.json({ success: true, message: 'Comment deleted' });
  } catch (err) { next(err); }
});

// @route   POST /api/comments/:id/like
// @desc    Toggle like on a comment
// @access  Private
router.post('/:id/like', protect, checkBanned, async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

    const liked = comment.likes.includes(req.user.id);
    if (liked) {
      comment.likes = comment.likes.filter(id => id.toString() !== req.user.id);
    } else {
      comment.likes.push(req.user.id);
    }
    await comment.save();
    res.json({ success: true, liked: !liked, likeCount: comment.likes.length });
  } catch (err) { next(err); }
});

module.exports = router;

