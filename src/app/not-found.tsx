import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-start justify-center gap-6 bg-[#ffec99] p-[4.44vw]">
      <h1 className="font-slab leading-none text-[#ffd000]" style={{ fontSize: "var(--title-size)" }}>
        nope
      </h1>
      <p className="font-condensed" style={{ fontSize: "var(--body-size)" }}>
        <Link href="/" className="hover:underline">
          back home
        </Link>
      </p>
    </main>
  );
}
