import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { Uploader } from "./uploader";

export const metadata: Metadata = { title: "Create a deck" };

export default async function UploadPage() {
  await requireUser();

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Create a deck</h1>
      <Uploader />
    </main>
  );
}
