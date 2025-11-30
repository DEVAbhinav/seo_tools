"use client";

import { useEffect, useState } from "react";
import { ContentPipelineClient, Blog } from "@/lib/api/content-pipeline";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function BlogDetailPage() {
    const params = useParams();
    const id = params?.id as string;
    const [blog, setBlog] = useState<Blog | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) return;

        const fetchBlog = async () => {
            try {
                const data = await ContentPipelineClient.getBlog(id);
                setBlog(data);
            } catch (err) {
                setError("Failed to load blog details");
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchBlog();
    }, [id]);

    if (isLoading) return <div className="p-8 text-slate-400">Loading...</div>;
    if (error || !blog) return <div className="p-8 text-red-400">{error || "Blog not found"}</div>;

    return (
        <div className="max-w-4xl mx-auto p-8 flex flex-col gap-8">
            <div className="flex items-center gap-4 text-sm text-slate-400">
                <Link href="/content" className="hover:text-white transition-colors">
                    ← Back to Content
                </Link>
                <span className="text-slate-600">/</span>
                <span className="truncate max-w-[200px]">{blog.title}</span>
            </div>

            <header className="space-y-4">
                <div className="flex items-center gap-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
            ${blog.status === 'scraped' ? 'bg-green-900/30 text-green-400 border border-green-800' : ''}
            ${blog.status === 'scraping' ? 'bg-blue-900/30 text-blue-400 border border-blue-800' : ''}
            ${blog.status === 'error' ? 'bg-red-900/30 text-red-400 border border-red-800' : ''}
          `}>
                        {blog.status}
                    </span>
                    <span className="text-sm text-slate-500">
                        Scraped: {blog.scrapedAt ? new Date(blog.scrapedAt).toLocaleString() : 'Pending'}
                    </span>
                </div>

                <h1 className="text-3xl font-bold text-white">{blog.title}</h1>

                <a
                    href={blog.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 text-sm break-all"
                >
                    {blog.url}
                </a>
            </header>

            {blog.images && blog.images.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {blog.images.slice(0, 3).map((img, i) => (
                        <div key={i} className="relative aspect-video rounded-lg overflow-hidden border border-slate-800 bg-slate-900">
                            <img
                                src={img.url}
                                alt={img.alt || "Blog image"}
                                className="object-cover w-full h-full"
                            />
                        </div>
                    ))}
                </div>
            )}

            <div className="prose prose-invert max-w-none">
                <div className="p-6 rounded-lg border border-slate-800 bg-slate-900/30">
                    <h3 className="text-lg font-semibold text-white mb-4">Content Preview</h3>
                    <div className="whitespace-pre-wrap text-slate-300 text-sm leading-relaxed">
                        {blog.bodyText ? blog.bodyText.slice(0, 2000) + (blog.bodyText.length > 2000 ? '...' : '') : 'No content available'}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 rounded-lg border border-slate-800 bg-slate-900/30 space-y-4">
                    <h3 className="text-lg font-semibold text-white">Metadata</h3>
                    <dl className="grid grid-cols-[100px_1fr] gap-2 text-sm">
                        <dt className="text-slate-500">Author</dt>
                        <dd className="text-slate-300">{blog.category || '-'}</dd>

                        <dt className="text-slate-500">Tags</dt>
                        <dd className="text-slate-300">
                            {blog.tags?.length ? blog.tags.join(", ") : '-'}
                        </dd>
                    </dl>
                </div>
            </div>
        </div>
    );
}
