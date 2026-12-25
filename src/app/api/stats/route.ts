import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDB } from "@/config/db";
import { calculateActiveDay } from "@/lib/date";
import Plan from "@/models/Plan";
import Task from "@/models/Task";
import Progress from "@/models/Progress";
import TaskChecklist from "@/models/TaskChecklist";

export async function GET() {
  try {
    await connectDB();
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const userId = session.user.id;

    const [allPlans, allLists] = await Promise.all([
      Plan.find({ userId }).lean(),
      TaskChecklist.find({ userId }).sort({ updatedAt: -1 }).lean(),
    ]);

    const entries = await Promise.all(
      allPlans.map(async (plan: any) => {
        const day = calculateActiveDay(plan.startDate, plan.totalDays);
        const taskIds = await Task.find({ planId: plan._id }).distinct("_id");
        const filter = { planId: plan._id, completed: true, taskId: { $in: taskIds } };
        const [done, todayDone] = await Promise.all([
          Progress.countDocuments(filter),
          Progress.countDocuments({ ...filter, dayNumber: day }),
        ]);
        return {
          id: String(plan._id),
          title: plan.title,
          done,
          total: taskIds.length * plan.totalDays,
          todayDone,
          todayTotal: taskIds.length,
          day,
          totalDays: plan.totalDays,
        };
      })
    );

    const plans = entries.filter((p) => p.day >= 1 && p.day <= p.totalDays);

    const lists = allLists.map((l: any) => {
      const items = l.topics.flatMap((t: any) => [t, ...t.subtopics]);
      return {
        id: String(l._id),
        title: l.title,
        done: items.filter((i: any) => i.completed).length,
        total: items.length,
      };
    });

      return NextResponse.json({
      success: true,
      data: {
        entries, // per-plan progress, used by My Plans
        totalPlans: allPlans.length,
        plans,
        lists,
        planDone: entries.reduce((n, p) => n + p.done, 0),
        planTotal: entries.reduce((n, p) => n + p.total, 0),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}