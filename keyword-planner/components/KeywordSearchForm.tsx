"use client";

import type { ChangeEvent, FormEvent } from "react";
import { useState } from "react";
import type { ZodIssue } from "zod";
import { z } from "zod";

export const keywordSearchSchema = z.object({
  seedKeyword: z.string().trim().min(2, "Enter at least two characters"),
  geoTargetConstant: z
    .string()
    .default(process.env.NEXT_PUBLIC_DEFAULT_GEO ?? "geoTargetConstants/1023191"),
  languageConstant: z
    .string()
    .default(process.env.NEXT_PUBLIC_DEFAULT_LANGUAGE ?? "languageConstants/1000"),
  maxResults: z.coerce.number().int().positive().max(25).default(10),
  includeSerpAnalysis: z.coerce.boolean().default(true)
});

export type KeywordSearchParams = z.infer<typeof keywordSearchSchema>;

const GEO_OPTIONS: Record<string, string> = {
  India: "geoTargetConstants/1023191",
  "United States": "geoTargetConstants/2840",
  "United Kingdom": "geoTargetConstants/2826",
  Canada: "geoTargetConstants/2124",
  Australia: "geoTargetConstants/2036"
};

const LANGUAGE_OPTIONS: Record<string, string> = {
  English: "languageConstants/1000",
  Hindi: "languageConstants/1017"
};

interface KeywordSearchFormProps {
  isLoading: boolean;
  onSubmit: (params: KeywordSearchParams) => Promise<void>;
}

export default function KeywordSearchForm({
  isLoading,
  onSubmit
}: KeywordSearchFormProps): JSX.Element {
  const [formState, setFormState] = useState<KeywordSearchParams>({
    seedKeyword: "",
    geoTargetConstant:
      process.env.NEXT_PUBLIC_DEFAULT_GEO ?? "geoTargetConstants/1023191",
    languageConstant:
      process.env.NEXT_PUBLIC_DEFAULT_LANGUAGE ?? "languageConstants/1000",
    maxResults: 10,
    includeSerpAnalysis: true
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = <K extends keyof KeywordSearchParams>(
    key: K,
    value: KeywordSearchParams[K]
  ): void => {
    setFormState((prev: KeywordSearchParams) => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();

    const result = keywordSearchSchema.safeParse({
      ...formState,
      maxResults: Number(formState.maxResults),
      includeSerpAnalysis: Boolean(formState.includeSerpAnalysis)
    });

    if (!result.success) {
      const formErrors: Record<string, string> = {};
      result.error.issues.forEach((issue: ZodIssue) => {
        const pathKey = issue.path[0];
        if (typeof pathKey === "string") {
          formErrors[pathKey] = issue.message;
        }
      });
      setErrors(formErrors);
      return;
    }

    setErrors({});
    await onSubmit(result.data);
  };

  return (
    <form
      className="glass-panel grid gap-6 p-6 animate-fade-in-up"
      onSubmit={handleSubmit}
    >
      <div className="grid gap-2">
        <label className="text-sm font-medium text-slate-200" htmlFor="seedKeyword">
          Seed keyword
        </label>
        <input
          id="seedKeyword"
          name="seedKeyword"
          type="text"
          autoComplete="off"
          spellCheck={false}
          placeholder="e.g. taxi booking delhi"
          value={formState.seedKeyword}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            handleChange("seedKeyword", event.target.value)
          }
          className="rounded-md border border-slate-700/70 bg-slate-950/70 px-4 py-2 text-base text-slate-100 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition"
        />
        {errors.seedKeyword ? (
          <span className="text-xs text-red-300">{errors.seedKeyword}</span>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-200" htmlFor="geo">
            Target market
          </label>
          <select
            id="geo"
            name="geo"
            value={formState.geoTargetConstant}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              handleChange("geoTargetConstant", event.target.value)
            }
            className="rounded-md border border-slate-700/70 bg-slate-950/70 px-4 py-2 text-base text-slate-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition"
          >
            {Object.entries(GEO_OPTIONS).map(([label, value]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-200" htmlFor="language">
            Language
          </label>
          <select
            id="language"
            name="language"
            value={formState.languageConstant}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              handleChange("languageConstant", event.target.value)
            }
            className="rounded-md border border-slate-700/70 bg-slate-950/70 px-4 py-2 text-base text-slate-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition"
          >
            {Object.entries(LANGUAGE_OPTIONS).map(([label, value]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-200" htmlFor="maxResults">
            Max keyword ideas
          </label>
          <input
            id="maxResults"
            name="maxResults"
            type="number"
            min={1}
            max={25}
            value={formState.maxResults}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              handleChange("maxResults", Number(event.target.value))
            }
            className="rounded-md border border-slate-700/70 bg-slate-950/70 px-4 py-2 text-base text-slate-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition"
          />
        </div>

        <div className="flex items-center gap-3">
          <input
            id="serpAnalysis"
            name="serpAnalysis"
            type="checkbox"
            checked={formState.includeSerpAnalysis}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              handleChange("includeSerpAnalysis", event.target.checked)
            }
            className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-indigo-500 focus:ring-indigo-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950"
          />
          <label className="text-sm text-slate-200" htmlFor="serpAnalysis">
            Include SERP difficulty analysis
          </label>
        </div>
      </div>

      <div className="flex items-center justify-end gap-4">
        <button
          type="submit"
          disabled={isLoading}
          className="primary-btn"
        >
          {isLoading ? "Analyzing…" : "Run keyword research"}
        </button>
      </div>
    </form>
  );
}
