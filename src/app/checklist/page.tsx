"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ConfirmDialog from "@/components/ConfirmDialog";

type Item = { completed: boolean };
type Checklist = { _id: string; title: string; topics: (Item & { subtopics: Item[] })[] };

async function api(url: string, method = "GET", body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error || "Request failed");
  return json.data;
}

function Ring({ percent }: { percent: number }) {
  return (
    <div
      className="grid h-24 w-24 shrink-0 place-items-center rounded-full shadow-[0_0_30px_-8px_#10b981] transition-transform duration-300 group-hover:scale-105"
      style={{ background: `conic-gradient(#34d399 ${percent}%, #262626 0)` }}
    >
      <div className="grid h-20 w-20 place-items-center rounded-full bg-neutral-950 text-xl font-bold">
        {percent}%
      </div>
    </div>
  );
}

export default function ChecklistsPage() {
  const [lists, setLists] = useState<Checklist[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Checklist | null>(null);

  useEffect(() => {
    api("/api/checklist")
      .then(setLists)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function create() {
    if (!title.trim()) return;
    try {
      const doc = await api("/api/checklist", "POST", { title });
      setLists((prev) => [doc, ...prev]);
      setTitle("");
      setError("");
    } catch (e: any) {
      setError(e.message);
    }
  }

  async function confirmDelete() {
    if (!selected) return;
    const { _id } = selected;
    setSelected(null);
    try {
      await api(`/api/checklist/${_id}`, "DELETE");
      setLists((prev) => prev.filter((l) => l._id !== _id));
      setError("");
    } catch (e: any) {
      setError(e.message);
    }
  }

  return (
    <div className="min-h-screen mt-20 bg-black p-6 text-neutral-100">
      <div className="mx-auto max-w-5xl space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Task checklists</h1>

        <div className="flex gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="New checklist title"
            className="flex-1 rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 outline-none focus:border-emerald-500"
          />
          <button onClick={create} className="rounded-xl bg-emerald-600 px-5 font-medium hover:bg-emerald-500">
            Create
          </button>
        </div>

        {error && <p className="text-red-400">{error}</p>}
        {loading && <p className="text-neutral-400">Loading...</p>}
        {!loading && !error && lists.length === 0 && (
          <p className="text-neutral-400">No checklists yet. Add a title above.</p>
        )}

        <div className="grid items-start gap-4 md:grid-cols-2">
          {lists.map((l) => {
            const items = l.topics.flatMap((t) => [t, ...t.subtopics]);
            const done = items.filter((x) => x.completed).length;
            const percent = items.length ? Math.round((done / items.length) * 100) : 0;

          return (
  <div key={l._id} className="group relative">
    <Link
      href={`/checklist/${l._id}`}
      className={`block min-h-56 rounded-3xl border bg-gradient-to-br from-neutral-900 via-neutral-950 to-black p-7 transition-all duration-300  group-hover:shadow-[0_20px_50px_-20px_#10b981] ${
        percent === 100 ? "border-emerald-500" : "border-neutral-800 group-hover:border-emerald-500/60"
      }`}
    >
      <div className="flex items-center gap-6">
        <Ring percent={percent} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-2xl font-bold">{l.title}</h2>
          <p className="mt-1 text-base text-neutral-400">{done} of {items.length} done</p>
        </div>
      </div>

      <div className="mt-6 h-2 overflow-hidden rounded-full bg-neutral-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-300 transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>

      <p className="mt-4 pr-24 text-sm text-neutral-500">
        {items.length === 0
          ? "Add your first topic"
          : percent === 100
            ? "All done"
            : `${items.length - done} left to tick`}
      </p>
    </Link>

    <button
      onClick={() => setSelected(l)}
      aria-label={`Delete ${l.title}`}
      className="absolute bottom-5 right-5 rounded-lg border border-neutral-800 px-3 py-1.5 text-sm text-neutral-500  hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400"
    >
      Delete
    </button>
  </div>
);
          })}
        </div>
      </div>

      <ConfirmDialog
        isOpen={selected !== null}
        title="Delete Checklist"
        message={`"${selected?.title ?? ""}" and all its topics will be permanently deleted. This action cannot be undone.`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onCancel={() => setSelected(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}