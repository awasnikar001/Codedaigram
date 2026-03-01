// app/dashboard/layout.tsx
import Link from "next/link";
import { redirect } from "next/navigation";
import { authApi } from "@/lib/api-client";
import { Button } from "@/components/ui/button";

async function getUser() {
  try {
    return await authApi.me();
  } catch {
    return null;
  }
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-card">
        <div className="container flex h-14 items-center justify-between">
          <Link href="/dashboard" className="font-semibold text-lg tracking-tight">
            Codedaigram
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user.login}</span>
            <form action="/api/auth/logout" method="POST">
              <Button variant="ghost" size="sm" type="submit">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="flex-1 container py-8">{children}</main>
    </div>
  );
}
