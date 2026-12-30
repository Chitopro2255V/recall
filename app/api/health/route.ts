import { sql } from "drizzle-orm";
import { db } from "@/db";

// Public endpoint: report status only, never counts or error details.
export async function GET() {
  try {
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok", db: "connected" });
  } catch (err) {
    console.error("Health check failed:", err);
    return Response.json({ status: "error", db: "not connected" }, { status: 500 });
  }
}
