"use client";

import { useEffect, useState } from "react";
import { ContentPipelineClient, Blog, CreateBlogParams, DistributionParams } from "@/lib/api/content-pipeline";
import BlogList from "@/components/content/BlogList";
import BlogScraperForm from "@/components/content/BlogScraperForm";
import DistributionModal from "@/components/content/DistributionModal";
import { useToast } from "@/components/ui/ToastContext";
import { StatCard, RecentDistributionCard, ChannelStatusCard } from "@/components/content/DashboardComponents";
import { FileText, Send, Eye, TrendingUp } from "lucide-react";
import Link from "next/link";

export default function ContentDashboard() {
    const [blogs, setBlogs] = useState<Blog[]>([]);
    const [distributions, setDistributions] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isScraping, setIsScraping] = useState(false);
    const [selectedBlog, setSelectedBlog] = useState<Blog | null>(null);
    const [isDistributionModalOpen, setIsDistributionModalOpen] = useState(false);

    const { showToast } = useToast();

    const fetchData = async () => {
        try {
            const [blogsData, distData] = await Promise.all([
                ContentPipelineClient.listBlogs({ limit: 50 }),
                ContentPipelineClient.getDistributions({ limit: 5 })
            ]);
            console.log("Fetched blogs:", blogsData);
            console.log("Fetched distributions:", distData);
            setBlogs(blogsData.blogs);
            setDistributions(distData.distributions);
        } catch (error) {
            console.error("Failed to fetch data:", error);
            showToast("Failed to fetch dashboard data", "error");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(() => {
            if (blogs.some(b => b.status === 'scraping')) {
                fetchData();
            }
        }, 5000);
        return () => clearInterval(interval);
    }, [blogs]);

    const handleScrape = async (data: CreateBlogParams) => {
        setIsScraping(true);
        try {
            await ContentPipelineClient.createBlog(data);
            showToast("Scraping started", "info");
            await fetchData();
        } catch (error) {
            showToast(error instanceof Error ? error.message : "Failed to start scraping", "error");
        } finally {
            setIsScraping(false);
        }
    };

    const handleRescrape = async (id: string) => {
        try {
            await ContentPipelineClient.rescrapeBlog(id);
            showToast("Rescraping started", "info");
            await fetchData();
        } catch (error) {
            console.error("Failed to rescrape:", error);
            showToast("Failed to rescrape", "error");
        }
    };

    const openDistributionModal = (blog: Blog) => {
        setSelectedBlog(blog);
        setIsDistributionModalOpen(true);
    };

    const handleDistribute = async (params: DistributionParams) => {
        try {
            await ContentPipelineClient.distributeBlog(params);
            showToast("Distribution started successfully", "success");
            await fetchData();
        } catch (error) {
            showToast("Failed to start distribution", "error");
        }
    };

    const stats = {
        totalBlogs: blogs.length,
        distributions: distributions.length, // This is just recent ones, ideally we get total count
        ready: blogs.filter(b => b.status === 'scraped').length,
        successRate: 100 // Placeholder
    };

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-white">Dashboard</h1>
                <p className="text-slate-400 mt-1">Overview of your content distribution</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Blogs"
                    value={stats.totalBlogs}
                    icon={FileText}
                />
                <StatCard
                    title="Ready to Distribute"
                    value={stats.ready}
                    icon={Send}
                />
                <StatCard
                    title="Recent Distributions"
                    value={stats.distributions}
                    icon={Eye}
                />
                <StatCard
                    title="Success Rate"
                    value={`${stats.successRate}%`}
                    icon={TrendingUp}
                />
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Recent Distributions */}
                <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-semibold text-slate-900">Recent Distributions</h2>
                        <Link href="/content/pipelines" className="text-sm text-blue-600 hover:text-blue-700">
                            View all →
                        </Link>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {distributions.length > 0 ? (
                            distributions.map((dist) => (
                                <RecentDistributionCard key={dist._id} distribution={dist} />
                            ))
                        ) : (
                            <p className="text-slate-500 text-sm py-4 text-center">
                                No distributions yet.
                            </p>
                        )}
                    </div>
                </div>

                {/* Quick Actions / Scraper */}
                <div className="space-y-6">
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                        <h2 className="font-semibold text-slate-900 mb-4">Quick Actions</h2>
                        <BlogScraperForm onScrape={handleScrape} isLoading={isScraping} />
                    </div>

                    {/* Channel Status Placeholder - We need an API for this */}
                    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-semibold text-slate-900">Channels</h2>
                            <button className="text-sm text-blue-600 hover:text-blue-700">Manage →</button>
                        </div>
                        <div className="space-y-2">
                            <ChannelStatusCard name="gmb" stats={{ totalPosts: 0, status: 'disconnected' }} />
                            <ChannelStatusCard name="facebook" stats={{ totalPosts: 0, status: 'disconnected' }} />
                            <ChannelStatusCard name="medium" stats={{ totalPosts: 0, status: 'disconnected' }} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Blog List */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-semibold text-slate-900">Recent Blogs</h2>
                </div>
                <BlogList
                    blogs={blogs}
                    isLoading={isLoading}
                    onRescrape={handleRescrape}
                    onDistribute={openDistributionModal}
                />
            </div>

            <DistributionModal
                blog={selectedBlog}
                isOpen={isDistributionModalOpen}
                onClose={() => setIsDistributionModalOpen(false)}
                onDistribute={handleDistribute}
            />
        </div>
    );
}
