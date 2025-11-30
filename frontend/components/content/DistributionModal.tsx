"use client";

import { useState } from "react";
import { Blog, DistributionParams, ContentPipelineClient } from "@/lib/api/content-pipeline";
import { Check, ChevronRight, Loader2, AlertCircle } from "lucide-react";

interface DistributionModalProps {
    blog: Blog | null;
    isOpen: boolean;
    onClose: () => void;
    onDistribute: (params: DistributionParams) => Promise<void>; // Kept for compatibility, but we might bypass it for step 2
}

const AVAILABLE_CHANNELS = [
    { id: "gmb", name: "Google My Business" },
    { id: "facebook", name: "Facebook" },
    { id: "medium", name: "Medium" },
    { id: "youtube", name: "YouTube" },
];

type Step = 'select' | 'review';

export default function DistributionModal({ blog, isOpen, onClose }: DistributionModalProps) {
    const [step, setStep] = useState<Step>('select');
    const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Draft state
    const [draftId, setDraftId] = useState<string | null>(null);
    const [draftJobs, setDraftJobs] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<string>("");
    const [edits, setEdits] = useState<Record<string, { title: string; body: string }>>({});

    if (!isOpen || !blog) return null;

    const toggleChannel = (channelId: string) => {
        setSelectedChannels(prev =>
            prev.includes(channelId)
                ? prev.filter(id => id !== channelId)
                : [...prev, channelId]
        );
    };

    const handleCreateDraft = async () => {
        if (selectedChannels.length === 0) {
            setError("Please select at least one channel");
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            // Create draft distribution
            const result = await ContentPipelineClient.distributeBlog({
                blogId: blog._id,
                channels: selectedChannels,
                schedule: { type: 'immediate' },
                draft: true
            });

            setDraftId(result.distribution._id);
            setDraftJobs(result.jobs);

            // Initialize edits with generated content
            const initialEdits: Record<string, { title: string; body: string }> = {};
            result.jobs.forEach((job: any) => {
                initialEdits[job.channel] = {
                    title: job.formattedContent.title || "",
                    body: job.formattedContent.body || ""
                };
            });
            setEdits(initialEdits);

            // Set active tab to first channel
            if (result.jobs.length > 0) {
                setActiveTab(result.jobs[0].channel);
            }

            setStep('review');
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to generate draft");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handlePublish = async () => {
        if (!draftId) return;

        setIsSubmitting(true);
        setError(null);

        try {
            // 1. Update draft with any edits
            const updates = Object.entries(edits).map(([channel, content]) => ({
                channel,
                content
            }));

            if (updates.length > 0) {
                await ContentPipelineClient.updateDistributionDraft(draftId, updates);
            }

            // 2. Publish
            await ContentPipelineClient.publishDistribution(draftId);

            onClose();
            // Reset state
            setStep('select');
            setSelectedChannels([]);
            setDraftId(null);
            setDraftJobs([]);
            setEdits({});
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to publish");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEditChange = (field: 'title' | 'body', value: string) => {
        setEdits(prev => ({
            ...prev,
            [activeTab]: {
                ...prev[activeTab],
                [field]: value
            }
        }));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="border-b border-slate-800 p-6">
                    <h3 className="text-xl font-semibold text-white">
                        {step === 'select' ? 'Select Channels' : 'Review & Publish'}
                    </h3>
                    <p className="text-sm text-slate-400 mt-1">
                        {step === 'select'
                            ? `Choose where to distribute "${blog.title}"`
                            : "Review and edit generated content before publishing"
                        }
                    </p>
                </div>

                {/* Body */}
                <div className="p-6">
                    {step === 'select' ? (
                        <div className="space-y-3">
                            {AVAILABLE_CHANNELS.map(channel => (
                                <label key={channel.id} className={`flex items-center space-x-4 p-4 rounded-lg border cursor-pointer transition-all ${selectedChannels.includes(channel.id)
                                        ? 'border-blue-500 bg-blue-500/10'
                                        : 'border-slate-800 hover:bg-slate-800/50'
                                    }`}>
                                    <input
                                        type="checkbox"
                                        checked={selectedChannels.includes(channel.id)}
                                        onChange={() => toggleChannel(channel.id)}
                                        className="h-5 w-5 rounded border-slate-700 bg-slate-950 text-blue-600 focus:ring-blue-500 focus:ring-offset-slate-900"
                                    />
                                    <span className="text-base font-medium text-slate-200">{channel.name}</span>
                                </label>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col h-[400px]">
                            {/* Tabs */}
                            <div className="flex space-x-1 border-b border-slate-800 mb-4">
                                {draftJobs.map(job => (
                                    <button
                                        key={job.channel}
                                        onClick={() => setActiveTab(job.channel)}
                                        className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === job.channel
                                                ? 'bg-slate-800 text-white border-t border-x border-slate-700'
                                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                                            }`}
                                    >
                                        {AVAILABLE_CHANNELS.find(c => c.id === job.channel)?.name || job.channel}
                                    </button>
                                ))}
                            </div>

                            {/* Editor */}
                            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Title / Caption</label>
                                    <input
                                        type="text"
                                        value={edits[activeTab]?.title || ""}
                                        onChange={(e) => handleEditChange('title', e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Content Body</label>
                                    <textarea
                                        value={edits[activeTab]?.body || ""}
                                        onChange={(e) => handleEditChange('body', e.target.value)}
                                        rows={10}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                                    />
                                    <div className="text-right text-xs text-slate-500 mt-1">
                                        {edits[activeTab]?.body?.length || 0} characters
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="mt-4 p-3 bg-red-900/20 border border-red-900/50 rounded-lg flex items-center gap-2 text-red-400 text-sm">
                            <AlertCircle className="w-4 h-4" />
                            {error}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-slate-800 p-6 flex justify-between items-center bg-slate-900/50">
                    <button
                        onClick={() => {
                            if (step === 'review') {
                                setStep('select');
                                setDraftId(null);
                            } else {
                                onClose();
                            }
                        }}
                        className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors"
                        disabled={isSubmitting}
                    >
                        {step === 'review' ? 'Back' : 'Cancel'}
                    </button>

                    <button
                        onClick={step === 'select' ? handleCreateDraft : handlePublish}
                        disabled={isSubmitting || (step === 'select' && selectedChannels.length === 0)}
                        className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                    >
                        {isSubmitting ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                {step === 'select' ? 'Generating...' : 'Publishing...'}
                            </>
                        ) : (
                            <>
                                {step === 'select' ? (
                                    <>
                                        Next <ChevronRight className="w-4 h-4" />
                                    </>
                                ) : (
                                    <>
                                        <Check className="w-4 h-4" /> Publish Now
                                    </>
                                )}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
