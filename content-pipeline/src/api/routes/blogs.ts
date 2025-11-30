import { Router, Request, Response } from 'express';
import { Blog } from '../../db/models.js';
import { scrapeBlog, saveScrapedBlog } from '../../services/scraper.js';
import { emitEvent } from '../../server.js';

export const blogRoutes = Router();

// Scrape and store a new blog
blogRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const { url, tags, category } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Check if already exists
    const existing = await Blog.findOne({ url });
    if (existing) {
      return res.status(409).json({ 
        error: 'Blog already exists',
        blog: existing
      });
    }

    // Create draft entry
    const blog = new Blog({ url, tags, category, status: 'scraping' });
    await blog.save();

    emitEvent('blog:scraping', { blogId: blog._id, url });

    // Scrape content
    const result = await scrapeBlog(url);

    if (!result.success || !result.data) {
      blog.status = 'error';
      await blog.save();
      return res.status(422).json({ error: result.error || 'Failed to scrape blog' });
    }

    // Update blog with scraped data
    Object.assign(blog, result.data);
    blog.status = 'scraped';
    blog.scrapedAt = new Date();
    if (tags) blog.tags = tags;
    if (category) blog.category = category;
    await blog.save();

    emitEvent('blog:scraped', { blogId: blog._id, title: blog.title });

    res.status(201).json(blog);

  } catch (error: any) {
    console.error('Blog creation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// List all blogs
blogRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const { status, limit = 50, skip = 0, search } = req.query;

    const query: any = {};
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { url: { $regex: search, $options: 'i' } }
      ];
    }

    const [blogs, total] = await Promise.all([
      Blog.find(query)
        .sort({ createdAt: -1 })
        .skip(Number(skip))
        .limit(Number(limit)),
      Blog.countDocuments(query)
    ]);

    res.json({ blogs, total, limit: Number(limit), skip: Number(skip) });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get single blog
blogRoutes.get('/:blogId', async (req: Request, res: Response) => {
  try {
    const blog = await Blog.findById(req.params.blogId);
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    res.json(blog);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update blog
blogRoutes.put('/:blogId', async (req: Request, res: Response) => {
  try {
    const updates = req.body;
    const blog = await Blog.findByIdAndUpdate(
      req.params.blogId,
      { $set: updates },
      { new: true }
    );
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    res.json(blog);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Delete blog (soft delete)
blogRoutes.delete('/:blogId', async (req: Request, res: Response) => {
  try {
    const blog = await Blog.findByIdAndUpdate(
      req.params.blogId,
      { status: 'archived' },
      { new: true }
    );
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }
    res.json({ message: 'Blog archived', blog });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Re-scrape a blog
blogRoutes.post('/:blogId/rescrape', async (req: Request, res: Response) => {
  try {
    const blog = await Blog.findById(req.params.blogId);
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }

    blog.status = 'scraping';
    await blog.save();

    const result = await scrapeBlog(blog.url);

    if (!result.success || !result.data) {
      blog.status = 'error';
      await blog.save();
      return res.status(422).json({ error: result.error });
    }

    Object.assign(blog, result.data);
    blog.status = 'scraped';
    blog.scrapedAt = new Date();
    await blog.save();

    res.json(blog);

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
