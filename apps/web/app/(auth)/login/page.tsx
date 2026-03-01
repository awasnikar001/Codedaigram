// app/(auth)/login/page.tsx
import { Github } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-full max-w-sm space-y-8 p-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Codedaigram</h1>
          <p className="text-muted-foreground">
            Interactive dependency maps for your codebase.
          </p>
        </div>

        <div className="space-y-4">
          <a href="/api/auth/login" className="block w-full">
            <Button className="w-full gap-2" size="lg">
              <Github className="h-5 w-5" />
              Sign in with GitHub
            </Button>
          </a>

          <p className="text-center text-xs text-muted-foreground">
            By signing in you grant read access to your GitHub repositories.
          </p>
        </div>
      </div>
    </div>
  );
}
