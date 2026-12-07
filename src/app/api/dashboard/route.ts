import { getDashboardData } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(await getDashboardData(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load dashboard", error);
    return Response.json({ error: "Unable to load the dashboard." }, { status: 500 });
  }
}
