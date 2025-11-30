"use client";

import { useState, useMemo, useEffect } from "react";
import ToolCard from "./ToolCard";
import DensitySwitch from "./DensitySwitch";

interface Tool {
    name: string;
    description: string;
    icon: string;
    href: string;
    category: string;
}

const tools: Tool[] = [
    {
        name: "Keyword Research",
        description: "Search for new keyword opportunities, pull live volume metrics, and score SERP difficulty.",
        icon: "🔍",
        href: "/keyword-research",
        category: "Research"
    },
    {
        name: "Domain Management",
        description: "Track and manage your domain portfolio, monitor expiration dates and SSL status.",
        icon: "🌐",
        href: "/domains",
        category: "Infrastructure"
    },
    {
        name: "Rank Tracking",
        description: "Monitor your keyword rankings across different search engines and locations.",
        icon: "📊",
        href: "/rankings",
        category: "Analytics"
    },
    {
        name: "Content Manager",
        description: "Plan, write, and optimize your content with AI-powered suggestions.",
        icon: "📝",
        href: "/content",
        category: "Content"
    },
    {
        name: "Distribution Pipelines",
        description: "Automate your content distribution to social media and other platforms.",
        icon: "🚀",
        href: "/content/pipelines",
        category: "Automation"
    }
];

interface SmartGridProps {
    searchQuery: string;
}

export default function SmartGrid({ searchQuery }: SmartGridProps) {
    const [compact, setCompact] = useState(false);
    const [recentTools, setRecentTools] = useState<Tool[]>([]);

    // Load recently used tools from localStorage on mount
    useEffect(() => {
        if (typeof window !== "undefined") {
            const saved = localStorage.getItem("recentTools");
            if (saved) {
                setRecentTools(JSON.parse(saved));
            }
        }
    }, []); // Empty dependency array ensures this runs only once on mount

    const handleToolClick = (tool: Tool) => {
        // Add the clicked tool to the front, remove if already present, and limit to 4
        const newRecent = [tool, ...recentTools.filter(t => t.name !== tool.name)].slice(0, 4);
        setRecentTools(newRecent);
        localStorage.setItem("recentTools", JSON.stringify(newRecent));
    };

    const filteredTools = useMemo(() => {
        if (!searchQuery) return tools;
        const lowerQuery = searchQuery.toLowerCase();
        return tools.filter(tool =>
            tool.name.toLowerCase().includes(lowerQuery) ||
            tool.description.toLowerCase().includes(lowerQuery) ||
            tool.category.toLowerCase().includes(lowerQuery)
        );
    }, [searchQuery]);

    return (
        <div className="w-full max-w-7xl mx-auto space-y-12">
            {/* Recently Used Section */}
            {!searchQuery && recentTools.length > 0 && (
                <section>
                    <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
                        Recently Used
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {recentTools.map((tool) => (
                            <ToolCard
                                key={`recent-${tool.name}`}
                                {...tool}
                                compact={true} // Always compact for recent
                                onClick={() => handleToolClick(tool)}
                            />
                        ))}
                    </div>
                </section>
            )}

            {/* Main Grid Section */}
            <section>
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                        {searchQuery ? `Search Results (${filteredTools.length})` : "All Tools"}
                    </h2>
                    <DensitySwitch compact={compact} onChange={setCompact} />
                </div>

                <div className={`grid gap-6 ${compact ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"}`}>
                    {filteredTools.map((tool) => (
                        <ToolCard
                            key={tool.name}
                            {...tool}
                            compact={compact}
                            onClick={() => handleToolClick(tool)}
                        />
                    ))}
                </div>

                {filteredTools.length === 0 && (
                    <div className="text-center py-12">
                        <p className="text-slate-500">No tools found matching "{searchQuery}"</p>
                    </div>
                )}
            </section>
        </div>
    );
}
