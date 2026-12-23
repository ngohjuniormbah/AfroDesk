"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { MarketplaceKind } from "@/lib/types";

type Group = "type" | "category";
type Choice = { name: string; kind: MarketplaceKind };
type Options = Record<Group, Choice[]>;
const defaults: Options = {
  type: [{ name: "Digital product", kind: "market" }, { name: "Creative service", kind: "studio" }],
  category: ["Templates", "Branding", "Invoices & docs"].map(name => ({ name, kind: "market" })),
};
const storageKey = "afrodesk.preview.listing-options.v1";
const key = (name: string) => name.trim().toLowerCase();

function readPreview(): Options {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
  const options = { type: [...defaults.type], category: [...defaults.category] };
  for (const group of ["type", "category"] as const) {
    for (const choice of Array.isArray(saved?.[group]) ? saved[group] : []) {
      if (typeof choice?.name === "string" && ["market", "studio"].includes(choice.kind)
        && !options[group].some(item => key(item.name) === key(choice.name))) options[group].push(choice);
    }
  }
  return options;
}

export function useListingOptions(userId?: string) {
  const [options, setOptions] = useState(defaults);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      const client = getSupabaseBrowserClient();
      if (!client) return readPreview();
      if (!userId) return defaults;
      const { data, error } = await client.from("listing_options").select("*").eq("owner_id", userId).order("name");
      if (error) throw error;
      const result = { type: [...defaults.type], category: [...defaults.category] };
      for (const row of data) result[row.option_group].push({ name: row.name, kind: row.kind });
      return result;
    }
    load().then(result => { if (active) { setOptions(result); setError(""); } })
      .catch(() => { if (active) { setOptions(defaults); setError("Saved listing options could not be loaded."); } });
    return () => { active = false; };
  }, [userId]);

  async function add(group: Group, raw: string, kind: MarketplaceKind) {
    const name = raw.trim().replace(/\s+/g, " ");
    if (!name || name.length > 50) throw new Error("Enter a name between 1 and 50 characters.");
    const client = getSupabaseBrowserClient();
    const current = client ? options : readPreview();
    if (current[group].some(item => key(item.name) === key(name))) throw new Error("That name already exists.");
    const choice = { name, kind };
    if (client) {
      if (!userId) throw new Error("Sign in to save account options.");
      const { error } = await client.from("listing_options").insert({ owner_id: userId, option_group: group, name, kind });
      if (error) throw new Error(error.code === "23505" ? "That name already exists." : "Could not save this option. Please try again.");
      setOptions(previous => ({ ...previous, [group]: [...previous[group], choice] }));
    } else {
      const next = { ...current, [group]: [...current[group], choice] };
      localStorage.setItem(storageKey, JSON.stringify(next));
      setOptions(next);
    }
    return name;
  }
  return { options, error, add };
}

export function ListingOptionField({ group, catalogue, settings = false }: {
  group: Group; catalogue: ReturnType<typeof useListingOptions>; settings?: boolean;
}) {
  const choices = catalogue.options[group];
  const label = group === "type" ? "Listing type" : "Category";
  const [value, setValue] = useState(choices[0].name);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<MarketplaceKind>("market");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      const saved = await catalogue.add(group, name, kind);
      setValue(saved); setEditing(false); setName(""); setMessage(saved + " added.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not save."); }
    finally { setBusy(false); }
  }
  return <div className="option-field">
    <div className="option-heading"><strong>{label}</strong>
      <button type="button" className="option-add" aria-expanded={editing} onClick={() => { setEditing(!editing); setMessage(""); }}> {editing ? "Cancel" : "+ Add " + group}</button>
    </div>
    {settings ? <p className="option-values">{choices.map(item => item.name).join(" · ")}</p> :
      <select name={group} aria-label={label} value={value} onChange={event => setValue(event.target.value)}>{choices.map(item => <option key={item.name}>{item.name}</option>)}</select>}
    {editing && <div className="option-editor">
      <label>New {group} name<input maxLength={50} value={name} onChange={event => setName(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); if (!busy) void save(); } }} /></label>
      {group === "type" && <label>Fulfilment<select value={kind} onChange={event => setKind(event.target.value as MarketplaceKind)}><option value="market">Digital download</option><option value="studio">Service delivery</option></select></label>}
      <button type="button" disabled={busy} className="button button-secondary" onClick={() => void save()}>Save {group}</button>
    </div>}
    {message && <small role="status">{message}</small>}
  </div>;
}
