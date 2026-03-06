const mongoose = require('mongoose');
const slugify = require('slugify');

const CategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    unique: true,
    trim: true,
    maxlength: [50, 'Category name cannot exceed 50 characters']
  },
  slug: { type: String, unique: true },
  description: { type: String, maxlength: [200, 'Description cannot exceed 200 characters'] },
  icon: { type: String, default: '📝' },
  color: { type: String, default: '#e8b86d' }
}, { timestamps: true });

CategorySchema.pre('save', function(next) {
  if (this.isModified('name')) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  next();
});

module.exports = mongoose.model('Category', CategorySchema);


