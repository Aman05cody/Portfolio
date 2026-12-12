import { handleContact } from "../../../lib/contact";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handleContact(request, process.env);
}
