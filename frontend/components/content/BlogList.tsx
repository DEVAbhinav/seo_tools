"use client";

import { Blog } from "@/lib/api/content-pipeline";
import Link from "next/link";
import { useState } from "react";

interface BlogListProps {
    blogs: Blog[];
    isLoading: boolean;
    onRescrape: (id: string) => void;
    onDistribute: (blog: Blog) => void;
}

export default function BlogList({ blogs, isLoading, onRescrape, onDistribute }: BlogListProps) {
    const [filter, setFilter] = useState<'all' | 'scraped' | 'distributed' | 'scraping' | 'error'>('all');

    const filteredBlogs = blogs.filter(blog => {
        if (filter === 'all') return true;
        return blog.status === filter;
    });

    if (isLoading) {
        return <div className="text-center py-8 text-slate-400 animate-pulse">Loading blogs...</div>;
    }

    return (
        <div className="space-y-4">
            <div className="flex gap-2 border-b border-slate-100 pb-2 overflow-x-auto">
                {(['all', 'scraped', 'distributed', 'scraping', 'error'] as const).map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors capitalize ${filter === f
                            ? 'bg-blue-50 text-blue-600'
                            : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                            }`}
                    >
                        {f} ({blogs.filter(b => f === 'all' ? true : b.status === f).length})
                    </button>
                ))}
            </div>

            {filteredBlogs.length === 0 ? (
                <div className="text-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-lg bg-slate-50">
                    <p className="text-lg font-medium text-slate-500">No blogs found</p>
                    <p className="text-sm mt-1">
                        {filter === 'all' ? "Start by scraping a URL above." : `No blogs with status "${filter}".`}
                    </p>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-500">
                        <thead className="bg-slate-50 text-slate-700 uppercase text-xs font-medium">
                            <tr>
                                <th className="px-6 py-3">Title / URL</th>
                                <th className="px-6 py-3">Status</th>
                                <th className="px-6 py-3">Scraped At</th>
                                <th className="px-6 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredBlogs.map((blog) => (
                                <tr key={blog._id} className="hover:bg-slate-50 transition-colors group">
                                    <td className="px-6 py-4 max-w-md">
                                        <div className="flex flex-col">
                                            <Link
                                                href={`/content/${blog._id}`}
                                                className="text-base font-medium text-slate-900 hover:text-blue-600 transition-colors line-clamp-1"
                                            >
                                                {blog.title || "Untitled"}
                                            </Link>
                                            <a
                                                href={blog.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-xs text-slate-500 hover:text-slate-700 truncate hover:underline"
                                            >
                                                {blog.url}
                                            </a>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize border
                      ${blog.status === 'scraped' ? 'bg-green-100 text-green-700 border-green-200' : ''}
                      ${blog.status === 'scraping' ? 'bg-blue-100 text-blue-700 border-blue-200 animate-pulse' : ''}
                      ${blog.status === 'error' ? 'bg-red-100 text-red-700 border-red-200' : ''}
                      ${blog.status === 'draft' ? 'bg-slate-100 text-slate-700 border-slate-200' : ''}
                      ${blog.status === 'distributed' ? 'bg-purple-100 text-purple-700 border-purple-200' : ''}
                    `}>
                                            {blog.status === 'scraping' && <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mr-1.5 animate-bounce" />}
                                            {blog.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        {blog.scrapedAt ? new Date(blog.scrapedAt).toLocaleDateString() : '-'}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button
                                                onClick={() => onRescrape(blog._id)}
                                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors"
                                                title="Rescrape"
                                            >
                                                🔄
                                            </button>
                                            {(blog.status === 'scraped' || blog.status === 'distributed') && (
                                                <button
                                                    onClick={() => onDistribute(blog)}
                                                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded transition-colors shadow-sm"
                                                >
                                                    {blog.status === 'distributed' ? 'Redistribute' : 'Distribute'}
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
