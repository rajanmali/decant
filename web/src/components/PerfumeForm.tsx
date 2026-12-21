"use client";

import { type FormEvent, type InputHTMLAttributes, type ReactNode, useState } from "react";
import type { PerfumeDetail } from "@/lib/api";
import { FAMILY_GROUPS } from "@/lib/families";
import { loadPage } from "@/lib/navigate";
import { concentrationLabel } from "@/lib/search";

const CONCENTRATIONS = [
  "parfum",
  "extrait",
  "eau-de-parfum",
  "eau-de-toilette",
  "eau-de-cologne",
  "elixir",
];

const LAYERS = [
  ["top", "Top notes"],
  ["heart", "Heart notes"],
  ["base", "Base notes"],
  ["unspecified", "Other notes, if you do not know the layer"],
] as const;

const PROBLEMS: Record<number, string> = {
  401: "You are signed out. Sign in again, then save.",
  404: "This perfume no longer exists.",
  422: "Check the fields. Each notes box takes up to 20 notes of up to 60 characters.",
};
const FALLBACK = "Saving failed. Try again.";

const CONTROL = "border-muted w-full rounded-xl border bg-surface px-3 py-2 text-base";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

function Text({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label}>
      <input autoComplete="off" className={CONTROL} {...input} />
    </Field>
  );
}

function FamilySelect({ label, none, ...select }: FamilySelectProps) {
  return (
    <Field label={label}>
      <select className={CONTROL} {...select}>
        <option value="">{none}</option>
        {Object.entries(FAMILY_GROUPS).map(([group, families]) => (
          <optgroup key={group} label={group}>
            {families.map((family) => (
              <option key={family}>{family}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </Field>
  );
}

type FamilySelectProps = {
  label: string;
  none: string;
  name: string;
  defaultValue: string;
  required?: boolean;
};

// The request body. Empty optional fields are sent as "not known".
function read(data: FormData) {
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const notes = (name: string) =>
    text(name)
      .split(",")
      .map((note) => note.trim())
      .filter(Boolean);

  return {
    name: text("name"),
    house: text("house"),
    wheel_family: text("wheel_family"),
    wheel_secondary_family: text("wheel_secondary_family") || null,
    concentration: text("concentration") || null,
    year: text("year") ? Number(text("year")) : null,
    pyramid: Object.fromEntries(LAYERS.map(([layer]) => [layer, notes(layer)])),
  };
}

// Adds a perfume, or changes one when it is given.
export default function PerfumeForm({ perfume }: { perfume?: PerfumeDetail }) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = read(new FormData(event.currentTarget));
    setSaving(true);
    setProblem("");
    const path = perfume ? `/api/my/perfumes/${perfume.id}` : "/api/my/perfumes";
    const response = await fetch(path, {
      method: perfume ? "PUT" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (response?.ok) return loadPage(`/perfumes/${(await response.json()).id}`);
    setSaving(false);
    setProblem(PROBLEMS[response?.status ?? 0] ?? FALLBACK);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Text label="Name" name="name" required maxLength={100} defaultValue={perfume?.name} />
      <Text label="House" name="house" required maxLength={100} defaultValue={perfume?.house} />
      <FamilySelect
        label="Scent family"
        none="Choose a family"
        name="wheel_family"
        required
        defaultValue={perfume?.wheel_family ?? ""}
      />

      {/* Only the three fields above are needed, so the rest start folded away. */}
      <details open={Boolean(perfume)}>
        <summary className="cursor-pointer py-2 underline">More details (optional)</summary>
        <div className="flex flex-col gap-4 pt-2">
          <FamilySelect
            label="Second family"
            none="None"
            name="wheel_secondary_family"
            defaultValue={perfume?.wheel_secondary_family ?? ""}
          />
          <Field label="Concentration">
            <select
              name="concentration"
              className={CONTROL}
              defaultValue={perfume?.concentration ?? ""}
            >
              <option value="">Not known</option>
              {CONCENTRATIONS.map((value) => (
                <option key={value} value={value}>
                  {concentrationLabel(value)}
                </option>
              ))}
            </select>
          </Field>
          <Text
            label="Year"
            name="year"
            type="number"
            inputMode="numeric"
            min={1700}
            max={2100}
            defaultValue={perfume?.year ?? ""}
          />
          <p className="text-muted text-sm">Separate notes with commas.</p>
          {LAYERS.map(([layer, label]) => (
            <Text
              key={layer}
              label={label}
              name={layer}
              defaultValue={perfume?.pyramid[layer].map((note) => note.name).join(", ")}
            />
          ))}
        </div>
      </details>

      <button
        type="submit"
        disabled={saving}
        className="bg-foreground text-background rounded-full px-5 py-2.5 font-medium disabled:opacity-60"
      >
        {saving ? "Saving…" : perfume ? "Save changes" : "Add perfume"}
      </button>
      {problem && <p role="alert">{problem}</p>}
    </form>
  );
}
