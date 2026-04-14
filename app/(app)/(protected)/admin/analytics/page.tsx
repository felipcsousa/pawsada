import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BarChart3, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Analytics | Admin",
  description: "Dashboard de métricas PLG",
};

const POSTHOG_URL = process.env.POSTHOG_PROJECT_URL;

export default async function AnalyticsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  if (!POSTHOG_URL) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Card>
          <CardHeader>
            <CardTitle>Analytics</CardTitle>
            <CardDescription>
              PostHog ainda não configurado para este ambiente.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Analytics PLG</h1>
        <p className="text-muted-foreground mt-1">
          Métricas de produto, conversão e saúde do negócio via PostHog
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            PostHog Analytics
          </CardTitle>
          <CardDescription>
            Acesse funis, retention, feature usage, sessões e dashboards
            customizados diretamente no PostHog.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild size="lg">
            <a href={POSTHOG_URL} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              Abrir no PostHog
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
