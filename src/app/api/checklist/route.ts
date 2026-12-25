import { listChecklists, createChecklist } from "@/controllers/checklist.controller";

export const GET = () => listChecklists();
export const POST = (req: Request) => createChecklist(req);
