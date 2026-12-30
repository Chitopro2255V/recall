"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { signIn } from "@/auth";

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

/** Returns an error to show in the form, or redirects to /verify. */
export async function login(_previous: string, formData: FormData): Promise<string> {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) return "That doesn't look like an email address.";

  // When the email can't be sent, signIn doesn't always throw: it may just
  // return the URL of the error page.
  let failed: boolean;
  try {
    const url: string = await signIn("email", { email: email.data, redirect: false, redirectTo: "/" });
    failed = new URL(url, "http://localhost").searchParams.has("error");
  } catch (err) {
    console.error("Magic link failed:", err);
    failed = true;
  }
  if (failed) return "We couldn't send the login link. Try again, or continue with Google.";

  redirect("/verify");
}

export async function googleLogin() {
  await signIn("google", { redirectTo: "/" });
}
