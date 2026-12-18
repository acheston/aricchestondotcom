import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/admin/actions";
import { Button } from "@/components/admin/ui";

export default function DashboardLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-black/10 bg-[#ffd82c] px-6 py-3">
        <Link href="/admin" className="font-slab text-2xl">
          aric
        </Link>
        <nav className="flex gap-4 text-base font-semibold">
          <Link href="/admin" className="hover:underline">
            Projects
          </Link>
          <Link href="/admin/settings" className="hover:underline">
            Settings
          </Link>
          <Link href="/" className="hover:underline" target="_blank" rel="noreferrer">
            View site
          </Link>
        </nav>
        <form action={signOut} className="ml-auto">
          <Button variant="ghost" type="submit">
            Sign out
          </Button>
        </form>
      </header>
      <main className="mx-auto max-w-4xl p-6">
        <Suspense fallback={<p className="text-black/60">Loading…</p>}>{children}</Suspense>
      </main>
    </>
  );
}
