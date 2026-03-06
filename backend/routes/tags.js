const express = require('express');
const router = express.Router();
const Tag = require('../models/Tag');

router.get('/', async (req, res, next) => {
  try {
    const tags = await Tag.find().sort({ postCount: -1 }).limit(50);
    res.json({ success: true, tags });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const tag = await Tag.findOneAndUpdate(
      { name: req.body.name.toLowerCase() },
      { $inc: { postCount: 1 } },
      { upsert: true, new: true }
    );
    res.status(201).json({ success: true, tag });
  } catch (err) { next(err); }
});

module.exports = router;

