import type { Metadata } from "next";
import { supabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "admin · aric cheston",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  if (!supabaseConfigured()) {
    return (
      <main className="mx-auto max-w-2xl p-8 font-sans text-black">
        <h1 className="font-slab text-4xl">admin is not connected yet</h1>
        <p className="mt-4 text-lg">
          Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in your
          environment, run <code>supabase/migrations/0001_init.sql</code> in the Supabase SQL editor, and create
          an admin user under Authentication. See README.md for the steps.
        </p>
      </main>
    );
  }
  return <div className="min-h-screen bg-[#fff6cb] text-black">{children}</div>;
}
