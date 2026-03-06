const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const User = require('../models/User');
const { protect, optionalAuth, checkBanned } = require('../middleware/auth');

// Helper: build filter/sort from query params
const buildQuery = (query) => {
  const filter = { status: 'published' };
  if (query.category) filter.category = query.category;
  if (query.tag) filter.tags = query.tag;
  if (query.author) filter.author = query.author;
  if (query.search) filter.$text = { $search: query.search };

  let sort = { publishedAt: -1 };
  if (query.sort === 'popular') sort = { views: -1, likes: -1 };
  if (query.sort === 'liked') sort = { 'likes.length': -1 };

  const page = parseInt(query.page) || 1;
  const limit = Math.min(parseInt(query.limit) || 10, 50);
  const skip = (page - 1) * limit;

  return { filter, sort, page, limit, skip };
};

// @route   GET /api/posts
// @desc    Get all published posts with filters
// @access  Public
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { filter, sort, page, limit, skip } = buildQuery(req.query);
    const total = await Post.countDocuments(filter);
    const posts = await Post.find(filter)
      .populate('author', 'name username avatar')
      .populate('category', 'name slug color')
      .populate('tags', 'name slug')
      .sort(sort).skip(skip).limit(limit);

    res.json({
      success: true,
      count: posts.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      posts
    });
  } catch (err) { next(err); }
});

// @route   GET /api/posts/feed
// @desc    Get personalized feed (followed users' posts)
// @access  Private
router.get('/feed', protect, checkBanned, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    let filter = { status: 'published' };
    let isTrending = false;

    if (user.following.length > 0) {
      filter.author = { $in: user.following };
    } else {
      // No following — return trending
      isTrending = true;
    }

    const { sort, page, limit, skip } = buildQuery(req.query);
    const trendSort = isTrending ? { views: -1 } : sort;

    const posts = await Post.find(filter)
      .populate('author', 'name username avatar')
      .populate('category', 'name slug color')
      .populate('tags', 'name slug')
      .sort(trendSort).skip(skip).limit(limit);

    res.json({ success: true, isTrending, count: posts.length, posts });
  } catch (err) { next(err); }
});

// @route   GET /api/posts/explore
// @desc    Get trending/popular posts
// @access  Public
router.get('/explore', optionalAuth, async (req, res, next) => {
  try {
    const posts = await Post.find({ status: 'published' })
      .populate('author', 'name username avatar')
      .populate('category', 'name slug color')
      .sort({ views: -1, createdAt: -1 })
      .limit(20);
    res.json({ success: true, count: posts.length, posts });
  } catch (err) { next(err); }
});

// @route   GET /api/posts/my
// @desc    Get current user's posts
// @access  Private
router.get('/my', protect, checkBanned, async (req, res, next) => {
  try {
    const posts = await Post.find({ author: req.user.id })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: posts.length, posts });
  } catch (err) { next(err); }
});

// @route   GET /api/posts/:slug
// @desc    Get single post by slug
// @access  Public
router.get('/:slug', optionalAuth, async (req, res, next) => {
  try {
    const post = await Post.findOne({ slug: req.params.slug, status: 'published' })
      .populate('author', 'name username avatar bio followers')
      .populate('category', 'name slug color')
      .populate('tags', 'name slug');

    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    // Increment view count
    await Post.findByIdAndUpdate(post._id, { $inc: { views: 1 } });

    // Check if liked/bookmarked by current user
    let isLiked = false;
    let isBookmarked = false;
    if (req.user) {
      isLiked = post.likes.includes(req.user.id);
      const user = await User.findById(req.user.id);
      isBookmarked = user.bookmarks.includes(post._id);
    }

    res.json({ success: true, post, isLiked, isBookmarked });
  } catch (err) { next(err); }
});

// @route   POST /api/posts
// @desc    Create a post
// @access  Private
router.post('/', protect, checkBanned, async (req, res, next) => {
  try {
    req.body.author = req.user.id;
    const post = await Post.create(req.body);
    const populated = await post.populate('author', 'name username avatar');
    res.status(201).json({ success: true, post: populated });
  } catch (err) { next(err); }
});

// @route   PUT /api/posts/:id
// @desc    Update own post
// @access  Private
router.put('/:id', protect, checkBanned, async (req, res, next) => {
  try {
    let post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this post' });
    }
    post = await Post.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('author', 'name username avatar')
      .populate('category', 'name slug');
    res.json({ success: true, post });
  } catch (err) { next(err); }
});

// @route   DELETE /api/posts/:id
// @desc    Delete own post
// @access  Private
router.delete('/:id', protect, checkBanned, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });
    if (post.author.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this post' });
    }
    await post.deleteOne();
    res.json({ success: true, message: 'Post deleted' });
  } catch (err) { next(err); }
});

// @route   POST /api/posts/:id/like
// @desc    Toggle like on a post
// @access  Private
router.post('/:id/like', protect, checkBanned, async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Post not found' });

    const liked = post.likes.includes(req.user.id);
    if (liked) {
      post.likes = post.likes.filter(id => id.toString() !== req.user.id);
    } else {
      post.likes.push(req.user.id);
    }
    await post.save();
    res.json({ success: true, liked: !liked, likeCount: post.likes.length });
  } catch (err) { next(err); }
});

// @route   POST /api/posts/:id/bookmark
// @desc    Toggle bookmark on a post
// @access  Private
router.post('/:id/bookmark', protect, checkBanned, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const bookmarked = user.bookmarks.includes(req.params.id);

    if (bookmarked) {
      user.bookmarks = user.bookmarks.filter(id => id.toString() !== req.params.id);
    } else {
      user.bookmarks.push(req.params.id);
    }
    await user.save();
    res.json({ success: true, bookmarked: !bookmarked });
  } catch (err) { next(err); }
});

module.exports = router;


