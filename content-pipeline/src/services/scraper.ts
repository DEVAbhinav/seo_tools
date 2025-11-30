import axios from 'axios';
import * as cheerio from 'cheerio';
import { Blog, IBlog } from '../db/models.js';

export interface ScrapeResult {
  success: boolean;
  data?: {
    title: string;
    description: string;
    bodyText: string;
    bodyHtml: string;
    images: { url: string; alt?: string; isMain: boolean }[];
    metadata: {
      keywords: string[];
      author?: string;
      publishedDate?: Date;
      canonicalUrl?: string;
    };
  };
  error?: string;
}

export async function scrapeBlog(url: string): Promise<ScrapeResult> {
  try {
    // Fetch the page
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ContentPipelineBot/1.0)',
        'Accept': 'text/html,application/xhtml+xml'
      },
      timeout: 15000
    });

    const $ = cheerio.load(response.data);

    // Extract title
    const title = $('meta[property="og:title"]').attr('content') 
      || $('title').text() 
      || $('h1').first().text()
      || '';

    // Extract description
    const description = $('meta[property="og:description"]').attr('content')
      || $('meta[name="description"]').attr('content')
      || $('p').first().text().substring(0, 300)
      || '';

    // Extract main content (try common article selectors)
    const contentSelectors = [
      'article',
      '.post-content',
      '.entry-content',
      '.content',
      'main',
      '.article-body'
    ];

    let bodyHtml = '';
    let bodyText = '';

    for (const selector of contentSelectors) {
      const content = $(selector).first();
      if (content.length && content.text().length > 100) {
        bodyHtml = content.html() || '';
        bodyText = content.text().replace(/\s+/g, ' ').trim();
        break;
      }
    }

    // Fallback to all paragraphs
    if (!bodyText) {
      bodyText = $('p').map((_, el) => $(el).text()).get().join('\n\n');
      bodyHtml = $('p').map((_, el) => $.html(el)).get().join('');
    }

    // Extract images
    const images: { url: string; alt?: string; isMain: boolean }[] = [];
    
    // OG image is main
    const ogImage = $('meta[property="og:image"]').attr('content');
    if (ogImage) {
      images.push({ url: resolveUrl(url, ogImage), alt: title, isMain: true });
    }

    // Get other images
    $('img').each((i, el) => {
      const src = $(el).attr('src');
      if (src && !src.includes('icon') && !src.includes('logo')) {
        const resolved = resolveUrl(url, src);
        if (!images.find(img => img.url === resolved)) {
          images.push({
            url: resolved,
            alt: $(el).attr('alt'),
            isMain: images.length === 0
          });
        }
      }
    });

    // Extract keywords
    const keywordsStr = $('meta[name="keywords"]').attr('content') || '';
    const keywords = keywordsStr.split(',').map(k => k.trim()).filter(Boolean);

    // Extract author
    const author = $('meta[name="author"]').attr('content')
      || $('meta[property="article:author"]').attr('content')
      || $('[rel="author"]').text()
      || '';

    // Extract published date
    const dateStr = $('meta[property="article:published_time"]').attr('content')
      || $('time').attr('datetime');
    const publishedDate = dateStr ? new Date(dateStr) : undefined;

    // Canonical URL
    const canonicalUrl = $('link[rel="canonical"]').attr('href') || url;

    return {
      success: true,
      data: {
        title: title.trim(),
        description: description.trim(),
        bodyText,
        bodyHtml,
        images: images.slice(0, 10), // Limit to 10 images
        metadata: {
          keywords: keywords.slice(0, 20),
          author: author.trim() || undefined,
          publishedDate,
          canonicalUrl
        }
      }
    };

  } catch (error: any) {
    console.error('Scrape error:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

function resolveUrl(base: string, relative: string): string {
  try {
    return new URL(relative, base).href;
  } catch {
    return relative;
  }
}

// Save scraped content to blog
export async function saveScrapedBlog(url: string, scrapeData: ScrapeResult['data']): Promise<IBlog> {
  const existing = await Blog.findOne({ url });
  
  if (existing) {
    // Update existing
    Object.assign(existing, {
      ...scrapeData,
      status: 'scraped',
      scrapedAt: new Date()
    });
    await existing.save();
    return existing;
  }

  // Create new
  const blog = new Blog({
    url,
    ...scrapeData,
    status: 'scraped',
    scrapedAt: new Date()
  });
  await blog.save();
  return blog;
}
