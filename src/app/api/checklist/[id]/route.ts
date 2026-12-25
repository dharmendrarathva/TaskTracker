import {
  getChecklist,
  updateChecklist,
  deleteChecklist,
} from "@/controllers/checklist.controller";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  return getChecklist((await params).id);
}

export async function PUT(req: Request, { params }: Ctx) {
  return updateChecklist(req, (await params).id);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  return deleteChecklist((await params).id);
}
