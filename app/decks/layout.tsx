import { requireUser } from "@/lib/session";

/** Checked here, outside loading.tsx, so signed-out visitors get a real
 *  redirect instead of a skeleton first. Pages still check on their own. */
export default async function DecksLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return children;
}
