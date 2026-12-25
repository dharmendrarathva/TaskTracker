import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/config/db";
import { authOptions } from "@/lib/auth";
import TaskChecklist from "@/models/TaskChecklist";

const ok = (data: unknown, status = 200) =>
  NextResponse.json({ success: true, data }, { status });
const fail = (error: string, status = 400) =>
  NextResponse.json({ success: false, error }, { status });

// Connects, checks login and turns errors into JSON responses
async function withUser(run: (userId: string) => Promise<NextResponse>) {
  try {
    await connectDB();
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return fail("Unauthorized", 401);
    return await run(session.user.id);
  } catch (error: any) {
    return fail(error.message);
  }
}

export const listChecklists = () =>
  withUser(async (userId) =>
    ok(await TaskChecklist.find({ userId }).sort({ updatedAt: -1 }).lean())
  );

export const createChecklist = (req: Request) =>
  withUser(async (userId) => {
    const { title } = await req.json();
    if (!title?.trim()) return fail("Title is required");
    return ok(await TaskChecklist.create({ userId, title }), 201);
  });

export const getChecklist = (id: string) =>
  withUser(async (userId) => {
    if (!isValidObjectId(id)) return fail("Not found", 404);
    const doc = await TaskChecklist.findOne({ _id: id, userId }).lean();
    return doc ? ok(doc) : fail("Not found", 404);
  });

export const updateChecklist = (req: Request, id: string) =>
  withUser(async (userId) => {
    if (!isValidObjectId(id)) return fail("Not found", 404);
    const { title, topics } = await req.json();

    const update: Record<string, unknown> = {};
    if (title !== undefined) {
      if (!title.trim()) return fail("Title is required");
      update.title = title;
    }
    if (Array.isArray(topics)) update.topics = topics;

    const doc = await TaskChecklist.findOneAndUpdate(
      { _id: id, userId },
      { $set: update },
{ returnDocument: "after", runValidators: true }    );
    return doc ? ok(doc) : fail("Not found", 404);
  });

export const deleteChecklist = (id: string) =>
  withUser(async (userId) => {
    if (!isValidObjectId(id)) return fail("Not found", 404);
    const doc = await TaskChecklist.findOneAndDelete({ _id: id, userId });
    return doc ? ok(null) : fail("Not found", 404);
  });
