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
      className="grid gap-8 rounded-2xl border border-[var(--color-border)] bg-white p-8 shadow-sm"
      onSubmit={handleSubmit}
    >
      <div className="grid gap-2">
        <label className="text-sm font-medium text-slate-500 uppercase tracking-wide" htmlFor="seedKeyword">
          What are you looking for?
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
          className="w-full text-4xl font-bold placeholder:text-slate-300 border-none focus:ring-0 p-0 text-[var(--color-foreground)] bg-transparent"
        />
        {errors.seedKeyword ? (
          <span className="text-xs text-red-600">{errors.seedKeyword}</span>
        ) : null}
      </div>

      <div className="h-px bg-[var(--color-border)] w-full" />

      <div className="grid gap-6 sm:grid-cols-3">
        <div className="grid gap-2">
          <label className="text-xs font-medium text-slate-500 uppercase tracking-wide" htmlFor="geo">
            Target market
          </label>
          <select
            id="geo"
            name="geo"
            value={formState.geoTargetConstant}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              handleChange("geoTargetConstant", event.target.value)
            }
            className="rounded-lg border border-[var(--color-border)] bg-slate-50 px-4 py-2 text-sm text-slate-900 focus:border-[var(--color-action)] focus:outline-none focus:ring-1 focus:ring-[var(--color-action)]"
          >
            {Object.entries(GEO_OPTIONS).map(([label, value]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <label className="text-xs font-medium text-slate-500 uppercase tracking-wide" htmlFor="language">
            Language
          </label>
          <select
            id="language"
            name="language"
            value={formState.languageConstant}
            onChange={(event: ChangeEvent<HTMLSelectElement>) =>
              handleChange("languageConstant", event.target.value)
            }
            className="rounded-lg border border-[var(--color-border)] bg-slate-50 px-4 py-2 text-sm text-slate-900 focus:border-[var(--color-action)] focus:outline-none focus:ring-1 focus:ring-[var(--color-action)]"
          >
            {Object.entries(LANGUAGE_OPTIONS).map(([label, value]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-2">
          <label className="text-xs font-medium text-slate-500 uppercase tracking-wide" htmlFor="maxResults">
            Max ideas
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
            className="rounded-lg border border-[var(--color-border)] bg-slate-50 px-4 py-2 text-sm text-slate-900 focus:border-[var(--color-action)] focus:outline-none focus:ring-1 focus:ring-[var(--color-action)]"
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-4">
        <div className="flex items-center gap-3">
          <input
            id="serpAnalysis"
            name="serpAnalysis"
            type="checkbox"
            checked={formState.includeSerpAnalysis}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              handleChange("includeSerpAnalysis", event.target.checked)
            }
            className="h-4 w-4 rounded border-slate-300 bg-white text-[var(--color-action)] focus:ring-[var(--color-action)]"
          />
          <label className="text-sm text-slate-700" htmlFor="serpAnalysis">
            Include SERP difficulty analysis
          </label>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center rounded-xl bg-[var(--color-action)] px-8 py-3 text-base font-medium text-white transition hover:bg-[var(--color-action-hover)] disabled:cursor-not-allowed disabled:opacity-60 shadow-lg shadow-indigo-500/20"
        >
          {isLoading ? "Analyzing…" : "Run Research →"}
        </button>
      </div>
    </form>
  );
}
