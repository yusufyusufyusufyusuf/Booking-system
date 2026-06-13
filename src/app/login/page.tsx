import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-500">Log in to manage your bookings.</p>
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
      <p className="mt-6 rounded-lg bg-slate-100 p-3 text-xs text-slate-500">
        Demo accounts — Admin: <b>admin@courts.test</b> / admin1234 · Player:{" "}
        <b>player@courts.test</b> / user1234
      </p>
    </div>
  );
}
