import { getArchive } from "@/lib/archive";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const archive = await getArchive();
  return Response.json(archive, { headers: { "cache-control": "private, no-store" } });
}
