"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import ConfirmDialog from "@/components/ConfirmDialog";

type Plan = { _id: string; title: string; totalDays: number };
type Stat = { id: string; done: number; total: number; day: number };

const field =
  "w-full rounded-xl border border-neutral-800 bg-black px-4 py-3 text-neutral-100 outline-none focus:border-emerald-500";
const primary = "rounded-xl bg-emerald-600 px-5 py-3 font-medium hover:bg-emerald-500 disabled:opacity-50";

async function safeJson(res: Response) {
  try {
    return await res.json();
  } catch {
    return {};
  }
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

export default function MyPlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [stats, setStats] = useState<Stat[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [days, setDays] = useState(30);
  const [tasks, setTasks] = useState<string[]>([""]);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Plan | null>(null);
  const modal = useRef<HTMLDialogElement>(null);

  async function loadPlans() {
    try {
      const [planRes, statRes] = await Promise.all([
        fetch("/api/plan", { credentials: "include" }),
        fetch("/api/stats", { cache: "no-store" }),
      ]);
      const planData = await safeJson(planRes);
      const statData = await safeJson(statRes);
      setPlans(planRes.ok && planData.success ? planData.data : []);
      setStats(statData.success ? statData.data.entries ?? [] : []);
    } catch {
      setError("Could not load your plans. Refresh the page.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlans();
  }, []);

  function openModal() {
    setError("");
    modal.current?.showModal();
  }

  async function createPlan(e: React.FormEvent) {
    e.preventDefault();
    const filtered = tasks.filter((t) => t.trim() !== "");
    if (!title.trim() || filtered.length === 0) {
      return setError("Add a title and at least one task.");
    }

    setCreating(true);
    setError("");
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ title, totalDays: days, startDate: new Date(), tasks: filtered }),
      });
      const data = await safeJson(res);
      if (!res.ok || !data.success) return setError(data.error || "Could not create the plan.");

      setTitle("");
      setDays(30);
      setTasks([""]);
      modal.current?.close();
      await loadPlans();
    } catch {
      setError("Could not create the plan. Check your connection.");
    } finally {
      setCreating(false);
    }
  }

  async function confirmDeletePlan() {
    if (!selected) return;
    const { _id } = selected;
    setSelected(null);
    try {
      const res = await fetch(`/api/plan/${_id}`, { method: "DELETE", credentials: "include" });
      const data = await safeJson(res);
      if (!res.ok || !data.success) return setError(data.error || "Delete failed.");
      setError("");
      await loadPlans();
    } catch {
      setError("Delete failed. Check your connection.");
    }
  }

  if (loading) return <div className="min-h-screen bg-black p-6 text-neutral-300">Loading...</div>;

  const full = plans.length >= 5;

  return (
    <div className="mt-10 min-h-screen bg-black p-6 text-neutral-100">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Plans</h1>
            <p className="mt-1 text-sm text-neutral-400">{plans.length} of 5 plans used</p>
          </div>
          <button onClick={openModal} disabled={full} className={primary}>
            + New plan
          </button>
        </div>

        {full && <p className="text-sm text-neutral-500">Delete a plan to add another.</p>}
        {error && <p className="text-red-400">{error}</p>}
        {plans.length === 0 && <p className="text-neutral-400">No plans yet. Create your first one.</p>}

        <div className="grid items-start gap-5 md:grid-cols-2">
          {plans.map((plan) => {
            const stat = stats.find((s) => s.id === plan._id);
            const percent = stat?.total ? Math.round((stat.done / stat.total) * 100) : 0;
            const status = !stat
              ? `${plan.totalDays} days`
              : stat.day > plan.totalDays
                ? "Finished"
                : stat.day < 1
                  ? "Not started"
                  : `Day ${stat.day} of ${plan.totalDays}`;

            return (
              <div key={plan._id} className="group relative">
                <Link
                  href={`/plan/${plan._id}`}
                  className="block rounded-3xl border border-neutral-800 bg-gradient-to-br from-neutral-900 via-neutral-950 to-black p-7 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-emerald-500/60 group-hover:shadow-[0_20px_50px_-20px_#10b981]"
                >
                  <div className="flex items-center gap-6">
                    <Ring percent={percent} />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-2xl font-bold">{plan.title}</h2>
                      <p className="mt-1 text-neutral-400">{status}</p>
                    </div>
                  </div>

                  <div className="mt-6 h-2 overflow-hidden rounded-full bg-neutral-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-300 transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="mt-4 pr-24 text-sm text-neutral-500">
                    {stat ? `${stat.done} of ${stat.total} tasks done` : "Open to see progress"}
                  </p>
                </Link>

                <button
                  onClick={() => setSelected(plan)}
                  aria-label={`Delete ${plan.title}`}
                  className="absolute bottom-5 right-5 rounded-lg border border-neutral-800 px-3 py-1.5 text-sm text-neutral-500 transition-all group-hover:-translate-y-1 hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400"
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <dialog
        ref={modal}
        className="m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-md rounded-2xl border border-neutral-800 bg-neutral-950 p-6 text-neutral-100 backdrop:bg-black/70"
      >
        <form onSubmit={createPlan} className="space-y-4">
          <h2 className="text-lg font-semibold">New plan</h2>

          <label className="block space-y-1 text-sm text-neutral-400">
            Plan title
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
          </label>

          <label className="block space-y-1 text-sm text-neutral-400">
            Duration (days)
            <input
              type="number"
              required
              min={1}
              max={365}
              value={days || ""}
              onChange={(e) => setDays(Number(e.target.value))}
              className={field}
            />
          </label>

          <div className="space-y-2">
            <p className="text-sm text-neutral-400">Daily tasks</p>
            {tasks.map((task, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  value={task}
                  onChange={(e) => setTasks(tasks.map((t, j) => (j === i ? e.target.value : t)))}
                  placeholder={`Task ${i + 1}`}
                  className={field}
                />
                {tasks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setTasks(tasks.filter((_, j) => j !== i))}
                    aria-label={`Remove task ${i + 1}`}
                    className="px-2 text-neutral-500 hover:text-red-400"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setTasks([...tasks, ""])}
              className="text-sm text-emerald-400 hover:underline"
            >
              + Add another task
            </button>
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => modal.current?.close()}
              className="px-4 py-3 text-neutral-400 hover:text-white"
            >
              Cancel
            </button>
            <button disabled={creating} className={primary}>
              {creating ? "Creating..." : "Create plan"}
            </button>
          </div>
        </form>
      </dialog>

      <ConfirmDialog
        isOpen={selected !== null}
        title="Delete Plan"
        message={`"${selected?.title ?? ""}" will be permanently deleted. This action cannot be undone.`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onCancel={() => setSelected(null)}
        onConfirm={confirmDeletePlan}
      />
    </div>
  );
}