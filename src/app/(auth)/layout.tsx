import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-background px-4 py-10">
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md text-lg font-bold tracking-tight"
      >
        <ShieldCheck className="size-6 text-primary" aria-hidden />
        <span>Bantay</span>
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
