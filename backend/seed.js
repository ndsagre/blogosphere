const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Post = require('./models/Post');
const Category = require('./models/Category');
const Tag = require('./models/Tag');
const Comment = require('./models/Comment');

dotenv.config();

const CATEGORIES = [
  { name: 'Technology', icon: '💻', color: '#4f8ef7' },
  { name: 'Philosophy', icon: '🧠', color: '#9c6ef7' },
  { name: 'Science', icon: '🔬', color: '#4fc97e' },
  { name: 'Society', icon: '🌍', color: '#f7a94f' },
  { name: 'Arts & Culture', icon: '🎨', color: '#f74f78' },
  { name: 'Economics', icon: '📈', color: '#4fd5f7' },
  { name: 'Health', icon: '🏃', color: '#f7d94f' }
];

const TAGS = ['AI', 'future', 'philosophy', 'neuroscience', 'climate', 'politics', 'literature', 'productivity'];

const USERS_DATA = [
  {
    name: 'Admin', username: 'admin', email: 'admin@blogosphere.dev',
    password: 'admin123456', role: 'admin', bio: 'Platform administrator.',
    avatar: 'https://i.pravatar.cc/150?img=60'
  },
  {
    name: 'Alexandra Chen', username: 'alexchen', email: 'alex@example.com',
    password: 'password123', bio: 'Tech writer & AI researcher. Writing at the intersection of humanity and technology.',
    avatar: 'https://i.pravatar.cc/150?img=47'
  },
  {
    name: 'Marcus Webb', username: 'marcuswebb', email: 'marcus@example.com',
    password: 'password123', bio: 'Philosophy & cognitive science. Thinking out loud since 2010.',
    avatar: 'https://i.pravatar.cc/150?img=12'
  },
  {
    name: 'Priya Nair', username: 'priya_writes', email: 'priya@example.com',
    password: 'password123', bio: 'Climate tech & sustainability. Writing the world I want to live in.',
    avatar: 'https://i.pravatar.cc/150?img=44'
  }
];

const seedDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany(), Post.deleteMany(), Category.deleteMany(),
      Tag.deleteMany(), Comment.deleteMany()
    ]);
    console.log('Cleared existing data');

    // Create categories
    const categories = await Category.create(CATEGORIES);
    console.log(`Created ${categories.length} categories`);

    // Create tags
    const tags = await Tag.create(TAGS.map(name => ({ name: name.toLowerCase() })));
    console.log(`Created ${tags.length} tags`);

    // Create users
    const users = await User.create(USERS_DATA);
    console.log(`Created ${users.length} users`);

    // Make users follow each other
    users[1].following = [users[2]._id, users[3]._id];
    users[1].followers = [users[2]._id];
    await users[1].save();

    // Create sample posts
    const posts = await Post.create([
      {
        title: 'The Quiet Revolution: How AI is Rewriting the Rules of Creativity',
        content: '<p>We stand at a peculiar inflection point in human history. For centuries, creativity was the inviolable sanctuary of consciousness — the one domain where human beings could claim absolute sovereignty.</p><blockquote>What exactly is creativity, and do you need consciousness to have it?</blockquote><p>This is not merely an academic question. It carries profound implications for how we value human work.</p>',
        excerpt: 'We stand at a strange threshold where machines don\'t just assist creativity — they\'ve begun to participate in it.',
        coverImage: 'https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=800',
        author: users[1]._id,
        category: categories[0]._id,
        tags: [tags[0]._id, tags[1]._id],
        status: 'published'
      },
      {
        title: 'On Solitude and the Examined Life: What Walden Taught Me About Noise',
        content: '<p>Henry David Thoreau walked into the woods in 1845 with the explicit intention of living deliberately. He wanted to confront only the essential facts of life.</p><p>What strikes a modern reader is not the quaintness of his experiment, but its prescience.</p>',
        excerpt: 'In a world of constant notification, Thoreau\'s year in the woods feels less like historical curiosity and more like radical prescription.',
        coverImage: 'https://images.unsplash.com/photo-1476231682828-37e571bc172f?w=800',
        author: users[2]._id,
        category: categories[1]._id,
        tags: [tags[2]._id],
        status: 'published'
      },
      {
        title: 'Carbon Accounting Is Broken. Here\'s How We Fix It',
        content: '<p>When a major corporation announces it has achieved "carbon neutrality," what does that actually mean? In most cases, it means very little.</p><p>The path forward requires standardized measurement protocols, third-party verification, and a fundamental rethinking of what "offset" means.</p>',
        excerpt: 'The current metrics for measuring corporate carbon footprints are riddled with loopholes. We need a radical rethink.',
        coverImage: 'https://images.unsplash.com/photo-1497435334941-8c899ee9e8e9?w=800',
        author: users[3]._id,
        category: categories[2]._id,
        tags: [tags[4]._id],
        status: 'published'
      }
    ]);

    // Add some views and likes
    posts[0].views = 4200; posts[0].likes = [users[2]._id, users[3]._id]; await posts[0].save();
    posts[1].views = 2800; posts[1].likes = [users[1]._id]; await posts[1].save();
    posts[2].views = 3600; await posts[2].save();

    // Create sample comments
    await Comment.create([
      { content: 'Beautifully written. The section on neural plasticity is fascinating.', post: posts[0]._id, author: users[2]._id },
      { content: 'This articulates something I\'ve felt but couldn\'t express.', post: posts[0]._id, author: users[3]._id }
    ]);

    console.log(`Created ${posts.length} posts`);
    console.log('\n✅ Database seeded successfully!');
    console.log('\nTest accounts:');
    console.log('  Admin:  admin@blogosphere.dev / admin123456');
    console.log('  User:   alex@example.com     / password123');
    console.log('  User:   marcus@example.com   / password123');

    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seedDB();

