import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { handleError, ok } from "@/lib/api";
import { getSettings, setSetting } from "@/lib/settings";

export async function GET() {
  const settings = await getSettings();
  return ok(settings);
}

const schema = z.record(z.string(), z.string());

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = schema.parse(await req.json());
    for (const [key, value] of Object.entries(body)) {
      await setSetting(key, value);
    }
    return ok(await getSettings());
  } catch (err) {
    return handleError(err);
  }
}
