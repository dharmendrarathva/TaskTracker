"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import CosmicCheckbox from "@/components/CosmicCheckbox";
import Balloons from "@/components/Balloons";

export default function PlanWorkspace() {
  const { planId } = useParams();

  const [plan, setPlan] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [celebrate, setCelebrate] = useState(false);

  async function safeJson(res: Response) {
    const text = await res.text();
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      console.error("Invalid JSON:", text);
      return {};
    }
  }

  async function loadPlan() {
    try {
      const res = await fetch(`/api/plan/${planId}`, { credentials: "include" });
      const data = await safeJson(res);
      if (res.ok && data.success) setPlan(data.data);
    } catch (err) {
      console.error("Plan load failed:", err);
    }
  }

  async function loadTasks() {
    try {
      const res = await fetch(`/api/task/${planId}`, { credentials: "include" });
      const data = await safeJson(res);
      setTasks(res.ok && data.success ? data.data || [] : []);
    } catch (err) {
      console.error("Task load failed:", err);
      setTasks([]);
    }
  }

  async function loadProgress() {
    try {
      const res = await fetch(`/api/progress/${planId}`, { credentials: "include" });
      const data = await safeJson(res);

      if (!res.ok || !data.success) {
        setProgressMap({});
        return;
      }

      const map: Record<string, boolean> = {};
      data.data.forEach((p: any) => {
        map[`${p.taskId}-${p.dayNumber}`] = p.completed;
      });
      setProgressMap(map);
    } catch (err) {
      console.error("Progress load failed:", err);
      setProgressMap({});
    }
  }

  async function toggle(taskId: string, day: number) {
    const key = `${taskId}-${day}`;
    const newValue = !progressMap[key];

    setProgressMap((prev) => ({ ...prev, [key]: newValue }));

    // true when this click completes the last remaining task of the day
    const dayDone =
      newValue && tasks.every((t) => t._id === taskId || progressMap[`${t._id}-${day}`]);
    setCelebrate(dayDone);

    const undo = () => {
      setProgressMap((prev) => ({ ...prev, [key]: !newValue }));
      setCelebrate(false);
    };

    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, taskId, dayNumber: day, completed: newValue }),
      });

      const data = await safeJson(res);
      if (!res.ok || !data.success) undo();
    } catch {
      undo();
    }
  }

  useEffect(() => {
    if (!planId) return;
    Promise.all([loadPlan(), loadTasks(), loadProgress()]).finally(() => setLoading(false));
  }, [planId]);

  // hide balloons after 10 seconds
  useEffect(() => {
    if (!celebrate) return;
    const timer = setTimeout(() => setCelebrate(false), 5000);
    return () => clearTimeout(timer);
  }, [celebrate]);

  let activeDay = 0;

  if (plan?.startDate) {
    const today = new Date();
    const start = new Date(plan.startDate);

    start.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    activeDay = Math.floor((today.getTime() - start.getTime()) / 86400000) + 1;
  }

  const totalCells = (plan?.totalDays || 0) * tasks.length;
  const completedCount = Object.values(progressMap).filter(Boolean).length;
  const completionPercent =
    totalCells === 0 ? 0 : Math.round((completedCount / totalCells) * 100);

  const streak = useMemo(() => {
    if (!activeDay || !plan || tasks.length === 0) return 0;

    let currentStreak = 0;

    for (let d = activeDay; d >= 1; d--) {
      if (tasks.every((t) => progressMap[`${t._id}-${d}`])) currentStreak++;
      else break;
    }

    return currentStreak;
  }, [progressMap, tasks, activeDay, plan]);

  // One point per date: running total (line) and that day's completion (bar)
  const chartData = useMemo(() => {
    if (!plan) return [];

    const total = plan.totalDays * tasks.length;
    const dateOf = (offset: number) => {
      const d = new Date(plan.startDate);
      d.setDate(d.getDate() + offset);
      return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    };

    let done = 0;
    const days = Array.from({ length: plan.totalDays }, (_, i) => {
      const day = i + 1;
      const today = tasks.filter((t) => progressMap[`${t._id}-${day}`]).length;
      done += today;
      const reached = day <= activeDay;

      return {
        date: dateOf(i),
        overall: reached && total ? Math.round((done / total) * 100) : null,
        daily: reached && tasks.length ? Math.round((today / tasks.length) * 100) : null,
      };
    });

    return [{ date: "Start", overall: 0, daily: null }, ...days];
  }, [progressMap, tasks, activeDay, plan]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center text-gray-300">
        Loading...
      </div>
    );
  }

  if (!plan) {
    return <div className="min-h-screen bg-neutral-900 p-6 text-gray-300">Plan not found</div>;
  }

  return (
    <div className="min-h-screen bg-white/5 p-6  border-white/10 text-gray-100">
      {celebrate && <Balloons />}

      <div className="bg-white/5 p-6 rounded-xl shadow-xl border border-white/10 space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-white">{plan.title}</h1>
          <div className="flex gap-3">
            <div className="text-sm bg-white/5 text-emerald-400 px-3 py-1 rounded-full border border-gray-600">
              Overall: {completionPercent}%
            </div>
            <div className="text-sm bg-white/5 text-amber-400 px-3 py-1 rounded-full border border-gray-600">
              Streak: {streak} 🔥
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-700">
          <table className="min-w-max border-collapse w-full text-sm">
            <thead>
              <tr className="bg-white/3">
                <th className="sticky left-0 bg-white/10 border-gray-600 p-3 z-10 text-left text-gray-300 font-semibold">
                  Day
                </th>
                {tasks.map((t) => (
                  <th key={t._id} className="border-gray-600 p-3 text-gray-300 font-semibold">
                    {t.title}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {Array.from({ length: plan.totalDays }).map((_, i) => {
                const day = i + 1;
                const isActive = day === activeDay;
                const locked = day !== activeDay;

                return (
                  <tr
                    key={day}
                    className={`${isActive ? "bg-white/4" : ""} hover:bg-gray-700/30 transition-colors`}
                  >
                    <td className="sticky left-0 bg-white/5 border-gray-700 p-3 font-medium text-gray-400">
                      Day {day}
                      {isActive && <span className="ml-2 text-emerald-400">●</span>}
                    </td>

                    {tasks.map((t) => (
                      <td key={t._id} className="border-gray-700 text-center p-3">
                        <CosmicCheckbox
                          checked={progressMap[`${t._id}-${day}`] || false}
                          disabled={locked}
                          onChange={() => toggle(t._id, day)}
                          label={`${t.title}, day ${day}`}
                        />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-10 space-y-8">
          <h2 className="text-xl font-bold text-white">Progress Analytics</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-700/30 p-4 rounded-xl border border-gray-700">
              <h3 className="text-sm text-gray-400 mb-2">Completion Rate</h3>
              <div className="text-2xl font-bold text-white">{completionPercent}%</div>
              <div className="mt-2 h-2 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
              <div className="mt-2 text-xs text-gray-400">
                {completedCount} / {totalCells} tasks
              </div>
            </div>

            <div className="bg-gray-700/30 p-4 rounded-xl border border-gray-700">
              <h3 className="text-sm text-gray-400 mb-2">Current Streak</h3>
              <div className="text-2xl font-bold text-amber-400">{streak} days 🔥</div>
              <div className="mt-2 text-xs text-gray-400">
                {streak > 0 ? "Keep it up!" : "Start your streak today!"}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-cyan-900/50 bg-gradient-to-br from-black via-slate-950 to-cyan-950 p-6">
            <div className="h-96">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid stroke="#164e63" strokeOpacity={0.4} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={12}
                    domain={[0, 100]}
                    ticks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
                    interval={0}
                    unit="%"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#020617",
                      border: "1px solid #155e75",
                      borderRadius: "0.5rem",
                      color: "#fff",
                    }}
                  />
                  <Bar dataKey="daily" name="That day" unit="%" fill="#06b6d4" fillOpacity={0.3} barSize={14} />
                  <Line
                    type="linear"
                    dataKey="overall"
                    name="Total completed"
                    unit="%"
                    stroke="#67e8f9"
                    strokeWidth={3}
                    dot={{ r: 4, fill: "#ecfeff" }}
                    style={{ filter: "drop-shadow(0 0 8px #22d3ee)" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}