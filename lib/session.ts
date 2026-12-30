import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

/**
 * The signed-in user, or undefined. Sessions live in the database, so every
 * auth() call is a query — cache() shares one between the header and the page.
 */
export const getUser = cache(async () => {
  const session = await auth();
  return session?.user?.id ? { ...session.user, id: session.user.id } : undefined;
});

/** For pages that only make sense signed in. */
export async function requireUser() {
  return (await getUser()) ?? redirect("/login");
}

export const unauthorized = () => Response.json({ error: "Unauthorized" }, { status: 401 });
