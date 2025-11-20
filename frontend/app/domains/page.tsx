"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Domain {
  _id: string;
  domain: string;
  displayName: string;
  gscPropertyUrl: string;
  gscConnected: boolean;
  autoDiscoverKeywords: boolean;
  discoveryRules: {
    minImpressions: number;
    minPosition: number;
    maxKeywords: number;
    excludePatterns: string[];
  };
  isActive: boolean;
  gscLastSync?: string;
}

export default function DomainsPage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

  useEffect(() => {
    loadDomains();
  }, []);

  const loadDomains = async () => {
    try {
      const response = await fetch(`${apiUrl}/api/domains`);
      if (!response.ok) throw new Error("Failed to load domains");
      const data = await response.json();
      setDomains(data.domains || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load domains");
    } finally {
      setIsLoading(false);
    }
  };

  const triggerDiscovery = async (domain: string) => {
    try {
      setError(null);
      const response = await fetch(`${apiUrl}/api/domains/${domain}/discover-keywords`, {
        method: "POST"
      });
      if (!response.ok) throw new Error("Discovery failed");
      const data = await response.json();
      alert(`✅ Discovered ${data.keywordsAdded} keywords for ${domain}`);
      loadDomains();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Discovery failed");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-slate-400">Loading domains...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h1 className="text-3xl font-semibold text-white">Domain Management</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          Configure domains for rank tracking and GSC integration. Each domain can auto-discover keywords from Google Search Console.
        </p>
      </section>

      {error && (
        <div className="rounded-md border border-red-500 bg-red-950/30 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium"
        >
          + Add Domain
        </button>
      </div>

      {showAddForm && (
        <AddDomainForm
          apiUrl={apiUrl}
          onClose={() => setShowAddForm(false)}
          onSuccess={() => {
            setShowAddForm(false);
            loadDomains();
          }}
        />
      )}

      {domains.length === 0 ? (
        <div className="rounded-lg border border-slate-700 bg-slate-800/50 p-8 text-center">
          <p className="text-slate-400">No domains configured yet.</p>
          <p className="mt-2 text-sm text-slate-500">Add your first domain to start tracking rankings.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {domains.map((domain) => (
            <div
              key={domain._id}
              className="rounded-lg border border-slate-700 bg-slate-800/50 p-6"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-semibold text-white">{domain.displayName}</h3>
                    <span className="text-sm text-slate-400">{domain.domain}</span>
                    {domain.isActive ? (
                      <span className="px-2 py-1 bg-green-900/30 text-green-400 text-xs rounded">Active</span>
                    ) : (
                      <span className="px-2 py-1 bg-slate-700 text-slate-400 text-xs rounded">Inactive</span>
                    )}
                  </div>
                  
                  <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-400">GSC Property:</span>
                      <span className="ml-2 text-white font-mono text-xs">{domain.gscPropertyUrl}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">GSC Connected:</span>
                      <span className="ml-2 text-white">
                        {domain.gscConnected ? "✅ Yes" : "❌ No"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Auto-Discovery:</span>
                      <span className="ml-2 text-white">
                        {domain.autoDiscoverKeywords ? "✅ Enabled" : "⭕ Disabled"}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Last Sync:</span>
                      <span className="ml-2 text-slate-300">
                        {domain.gscLastSync
                          ? new Date(domain.gscLastSync).toLocaleDateString()
                          : "Never"}
                      </span>
                    </div>
                  </div>

                  {domain.autoDiscoverKeywords && (
                    <div className="mt-4 p-3 bg-slate-900/50 rounded border border-slate-700">
                      <div className="text-xs text-slate-400 mb-2">Discovery Rules:</div>
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <div>
                          <span className="text-slate-500">Min Impressions:</span>
                          <span className="ml-2 text-white">{domain.discoveryRules.minImpressions}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Min Position:</span>
                          <span className="ml-2 text-white">Top {domain.discoveryRules.minPosition}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Max Keywords:</span>
                          <span className="ml-2 text-white">{domain.discoveryRules.maxKeywords}</span>
                        </div>
                      </div>
                      {domain.discoveryRules.excludePatterns.length > 0 && (
                        <div className="mt-2">
                          <span className="text-slate-500 text-xs">Exclude Patterns:</span>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {domain.discoveryRules.excludePatterns.map((pattern, i) => (
                              <span key={i} className="px-2 py-0.5 bg-slate-800 text-slate-300 text-xs rounded">
                                {pattern}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 ml-6">
                  <button
                    onClick={() => triggerDiscovery(domain.domain)}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded"
                  >
                    🔍 Discover Keywords
                  </button>
                  <Link
                    href={`/domains/${domain.domain}/keywords`}
                    className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white text-xs rounded text-center"
                  >
                    View Keywords
                  </Link>
                  <Link
                    href={`/rankings/${domain.domain}`}
                    className="px-3 py-1.5 bg-green-700 hover:bg-green-600 text-white text-xs rounded text-center"
                  >
                    View Rankings
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AddDomainForm({
  apiUrl,
  onClose,
  onSuccess
}: {
  apiUrl: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    domain: "",
    displayName: "",
    gscPropertyUrl: "",
    autoDiscoverKeywords: true,
    minImpressions: 100,
    minPosition: 20,
    maxKeywords: 500,
    excludePatterns: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`${apiUrl}/api/domains`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain: formData.domain,
          displayName: formData.displayName,
          gscPropertyUrl: formData.gscPropertyUrl,
          autoDiscoverKeywords: formData.autoDiscoverKeywords,
          discoveryRules: {
            minImpressions: formData.minImpressions,
            minPosition: formData.minPosition,
            maxKeywords: formData.maxKeywords,
            excludePatterns: formData.excludePatterns
              .split(",")
              .map((p) => p.trim())
              .filter((p) => p.length > 0)
          }
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to add domain");
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add domain");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-semibold text-white mb-4">Add New Domain</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-500 rounded text-sm text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Domain *
            </label>
            <input
              type="text"
              required
              placeholder="kashitaxi.in"
              value={formData.domain}
              onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Display Name *
            </label>
            <input
              type="text"
              required
              placeholder="Kashi Taxi"
              value={formData.displayName}
              onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white placeholder-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              GSC Property URL *
            </label>
            <input
              type="text"
              required
              placeholder="sc-domain:kashitaxi.in"
              value={formData.gscPropertyUrl}
              onChange={(e) => setFormData({ ...formData, gscPropertyUrl: e.target.value })}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded text-white placeholder-slate-500 font-mono text-sm"
            />
            <p className="mt-1 text-xs text-slate-500">
              Format: sc-domain:yourdomain.com (for domain property) or https://yourdomain.com (for URL prefix)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="autoDiscover"
              checked={formData.autoDiscoverKeywords}
              onChange={(e) => setFormData({ ...formData, autoDiscoverKeywords: e.target.checked })}
              className="w-4 h-4"
            />
            <label htmlFor="autoDiscover" className="text-sm text-slate-300">
              Enable automatic keyword discovery from GSC
            </label>
          </div>

          {formData.autoDiscoverKeywords && (
            <div className="p-4 bg-slate-900/50 rounded border border-slate-700 space-y-3">
              <h3 className="text-sm font-medium text-white">Discovery Rules</h3>
              
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Min Impressions</label>
                  <input
                    type="number"
                    value={formData.minImpressions}
                    onChange={(e) => setFormData({ ...formData, minImpressions: parseInt(e.target.value) })}
                    className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Min Position</label>
                  <input
                    type="number"
                    value={formData.minPosition}
                    onChange={(e) => setFormData({ ...formData, minPosition: parseInt(e.target.value) })}
                    className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded text-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Max Keywords</label>
                  <input
                    type="number"
                    value={formData.maxKeywords}
                    onChange={(e) => setFormData({ ...formData, maxKeywords: parseInt(e.target.value) })}
                    className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded text-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Exclude Patterns (comma-separated regex)
                </label>
                <input
                  type="text"
                  placeholder="brand name, company.*"
                  value={formData.excludePatterns}
                  onChange={(e) => setFormData({ ...formData, excludePatterns: e.target.value })}
                  className="w-full px-2 py-1 bg-slate-800 border border-slate-600 rounded text-white text-sm"
                />
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white rounded"
            >
              {isSubmitting ? "Adding..." : "Add Domain"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
