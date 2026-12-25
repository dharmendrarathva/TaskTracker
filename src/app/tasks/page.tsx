"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Entry = { id: string; title: string; done: number; total: number };
type PlanEntry = Entry & { todayDone: number; todayTotal: number; day: number; totalDays: number };
type Stats = {
  totalPlans: number;
  plans: PlanEntry[];
  lists: Entry[];
  planDone: number;
  planTotal: number;
};

const percentOf = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);

function Bar({ done, total }: { done: number; total: number }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-neutral-800">
      <div
        className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-300 transition-all duration-500"
        style={{ width: `${percentOf(done, total)}%` }}
      />
    </div>
  );
}

function Ring({ done, total }: { done: number; total: number }) {
  const percent = percentOf(done, total);
  return (
    <div
      className="grid h-24 w-24 shrink-0 place-items-center rounded-full shadow-[0_0_30px_-10px_#10b981]"
      style={{ background: `conic-gradient(#34d399 ${percent}%, #262626 0)` }}
    >
      <div className="grid h-20 w-20 place-items-center rounded-full bg-neutral-950 text-xl font-bold">
        {percent}%
      </div>
    </div>
  );
}

function Box(props: { href: string; title: string; count: number | string; label: string; done: number; total: number }) {
  return (
    <Link
      href={props.href}
      className="flex items-start justify-between gap-4 rounded-3xl border border-neutral-800 bg-neutral-950 p-7 transition-all hover:-translate-y-1 hover:border-emerald-500"
    >
      <div>
        <h2 className="text-2xl font-semibold">{props.title}</h2>
        <p className="mt-4">
          <span className="text-6xl font-bold text-emerald-400">{props.count}</span>
          <span className="ml-3 text-neutral-400">{props.label}</span>
        </p>
        <p className="mt-3 text-sm text-neutral-400">
          {props.done} of {props.total} completed
        </p>
      </div>
      <Ring done={props.done} total={props.total} />
    </Link>
  );
}

function Row({ href, title, done, total, note }: { href: string; title: string; done: number; total: number; note: string }) {
  return (
    <Link
      href={href}
      className="block rounded-2xl border border-neutral-800 bg-neutral-950 p-5 transition-colors hover:border-emerald-500"
    >
      <div className="mb-3 flex justify-between gap-3">
        <span className="truncate font-semibold">{title}</span>
        <span className="font-semibold text-emerald-400">{percentOf(done, total)}%</span>
      </div>
      <Bar done={done} total={total} />
      <p className="mt-2 text-sm text-neutral-400">{note}</p>
    </Link>
  );
}

export default function TasksPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/stats", { cache: "no-store" });
        const json = await res.json();
        if (!json.success) return setError(json.error);
        setStats(json.data);
        setError("");
      } catch {
        setError("Could not load your progress.");
      }
    }

    load();
    const timer = setInterval(load, 15000);
    window.addEventListener("focus", load);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, []);

  const plans = stats?.plans ?? [];
  const lists = stats?.lists ?? [];

  return (
    <main className="min-h-screen bg-black px-6 py-16 text-white">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-4xl font-bold tracking-tight">Tasks</h1>
        <p className="mt-2 text-neutral-400">Your progress at a glance.</p>
        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <div className="mt-10 grid items-start gap-5 md:grid-cols-2">
          <section className="space-y-3">
            <Box
              href="/myplans"
              title="My Plans"
              count={stats ? plans.length : "–"}
              label={`active of ${stats?.totalPlans ?? 0}`}
              done={stats?.planDone ?? 0}
              total={stats?.planTotal ?? 0}
            />

          </section>

          <section className="space-y-3">
            <Box
              href="/checklist"
              title="My Tasks"
              count={stats ? lists.length : "–"}
              label="checklists"
              done={lists.reduce((n, l) => n + l.done, 0)}
              total={lists.reduce((n, l) => n + l.total, 0)}
            />
           
          </section>
        </div>
      </div>
    </main>
  );
}