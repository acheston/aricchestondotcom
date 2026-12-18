import { LoginForm } from "@/components/admin/LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-sm">
        <h1 className="font-slab mb-6 text-3xl">sign in</h1>
        <LoginForm />
      </div>
    </main>
  );
}
