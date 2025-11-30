'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { blogApi, Blog } from '@/lib/api';
import { 
  Plus, 
  Search, 
  ExternalLink, 
  Trash2, 
  RefreshCw, 
  Send,
  MoreVertical,
  Eye,
  Image
} from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';

function AddBlogModal({ 
  isOpen, 
  onClose, 
  onSubmit 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onSubmit: (url: string) => void;
}) {
  const [url, setUrl] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onSubmit(url.trim());
      setUrl('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Add Blog URL</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/blog-post"
            className="input mb-4"
            autoFocus
          />
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Add & Scrape
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function BlogCard({ 
  blog, 
  onScrape, 
  onDelete, 
  onDistribute 
}: { 
  blog: Blog; 
  onScrape: () => void;
  onDelete: () => void;
  onDistribute: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const statusColors: Record<string, string> = {
    draft: 'badge-info',
    scraping: 'bg-yellow-100 text-yellow-700',
    scraped: 'badge-success',
    ready: 'badge-success',
    distributed: 'badge-warning',
    archived: 'bg-slate-100 text-slate-600',
    error: 'bg-red-100 text-red-700',
  };

  // Blog is ready to distribute if scraped or ready
  const canDistribute = ['scraped', 'ready', 'draft'].includes(blog.status) && blog.title;

  return (
    <div className="card group">
      {/* Featured Image */}
      {blog.featuredImage ? (
        <div className="h-40 -mx-6 -mt-6 mb-4 rounded-t-2xl overflow-hidden">
          <img 
            src={blog.featuredImage} 
            alt={blog.title} 
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div className="h-40 -mx-6 -mt-6 mb-4 rounded-t-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
          <Image className="w-12 h-12 text-slate-300" />
        </div>
      )}

      {/* Content */}
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 truncate">{blog.title || 'Untitled'}</h3>
          <p className="text-sm text-slate-500 mt-1 line-clamp-2">
            {blog.excerpt || blog.url}
          </p>
        </div>
        
        {/* Menu */}
        <div className="relative">
          <button 
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-1.5 rounded-lg hover:bg-slate-100 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <MoreVertical className="w-4 h-4 text-slate-400" />
          </button>
          
          {menuOpen && (
            <>
              <div className="fixed inset-0" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-slate-100 py-1 z-10">
                <a 
                  href={blog.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="w-4 h-4" />
                  View Original
                </a>
                <button 
                  onClick={() => { onScrape(); setMenuOpen(false); }}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 w-full text-left"
                >
                  <RefreshCw className="w-4 h-4" />
                  Re-scrape
                </button>
                <button 
                  onClick={() => { onDelete(); setMenuOpen(false); }}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-danger hover:bg-danger-light w-full text-left"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
        <div className="flex items-center gap-2">
          <span className={statusColors[blog.status] || 'badge-info'}>{blog.status}</span>
          {blog.scrapedAt && (
            <span className="text-xs text-slate-400">
              Scraped {formatDistanceToNow(new Date(blog.scrapedAt), { addSuffix: true })}
            </span>
          )}
        </div>
        
        {canDistribute && (
          <button 
            onClick={onDistribute}
            className="btn-primary text-sm py-1.5 px-3 flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            Distribute Now
          </button>
        )}
      </div>

      {/* Next Step Prompt for newly scraped blogs */}
      {canDistribute && blog.status === 'scraped' && (
        <div className="mt-3 p-3 bg-primary-50 rounded-lg border border-primary-100">
          <p className="text-sm text-primary-700">
            ✨ <strong>Ready!</strong> Click "Distribute Now" to publish to your connected channels.
          </p>
        </div>
      )}
    </div>
  );
}

export default function ContentPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();

  const { data: blogs, isLoading } = useQuery({
    queryKey: ['blogs'],
    queryFn: blogApi.getAll,
  });

  const createMutation = useMutation({
    mutationFn: blogApi.create,
    onSuccess: (newBlog) => {
      queryClient.invalidateQueries({ queryKey: ['blogs'] });
      setIsModalOpen(false);
      // Auto-scrape after creation
      scrapeMutation.mutate(newBlog._id);
    },
  });

  const scrapeMutation = useMutation({
    mutationFn: blogApi.scrape,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blogs'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: blogApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blogs'] });
    },
  });

  const filteredBlogs = blogs?.filter(blog => {
    const matchesFilter = filter === 'all' || blog.status === filter;
    const matchesSearch = !search || 
      blog.title?.toLowerCase().includes(search.toLowerCase()) ||
      blog.url.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Content Manager</h1>
          <p className="text-slate-500 mt-1">Manage your blog content for distribution</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Add Blog
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search blogs..."
            className="input pl-10"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'draft', 'ready', 'distributed'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filter === status 
                  ? 'bg-primary-100 text-primary-700' 
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Blog Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : filteredBlogs?.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBlogs.map((blog) => (
            <BlogCard
              key={blog._id}
              blog={blog}
              onScrape={() => scrapeMutation.mutate(blog._id)}
              onDelete={() => deleteMutation.mutate(blog._id)}
              onDistribute={() => {
                // Navigate to pipeline with blog pre-selected
                window.location.href = `/pipeline?blog=${blog._id}`;
              }}
            />
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Eye className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="font-semibold text-slate-900 mb-2">No blogs found</h3>
          <p className="text-slate-500 mb-4">
            {filter !== 'all' 
              ? `No ${filter} blogs. Try a different filter.`
              : 'Add your first blog URL to get started.'
            }
          </p>
          <button onClick={() => setIsModalOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4 mr-2 inline" />
            Add Blog
          </button>
        </div>
      )}

      {/* Add Modal */}
      <AddBlogModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={(url) => createMutation.mutate(url)}
      />
    </div>
  );
}
