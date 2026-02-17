"use client";

import { useEffect, useState } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart,
} from "recharts";
import { 
  Users, 
  TrendingUp, 
  Activity, 
  DollarSign,
  Calendar,
  MousePointer,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";

interface AnalyticsDashboardProps {
  userId: string;
  hotelId?: string;
}

interface FunnelStep {
  step_name: string;
  unique_users: number;
  conversion_rate: number;
}

interface DailyMetrics {
  date: string;
  signups: number;
  daily_active_users: number;
  sessions: number;
  page_views: number;
}

interface DauMau {
  dau: number;
  mau: number;
  dau_mau_ratio: number;
}

interface NpsStats {
  avg_score: number;
  total_responses: number;
  promoters: number;
  detractors: number;
}

interface FeatureUsage {
  feature_name: string;
  count: number;
}

export function AnalyticsDashboard({ userId, hotelId }: AnalyticsDashboardProps) {
  const [loading, setLoading] = useState(true);
  const [funnelData, setFunnelData] = useState<FunnelStep[]>([]);
  const [dailyMetrics, setDailyMetrics] = useState<DailyMetrics[]>([]);
  const [dauMau, setDauMau] = useState<DauMau | null>(null);
  const [npsStats, setNpsStats] = useState<NpsStats | null>(null);
  const [featureUsage, setFeatureUsage] = useState<FeatureUsage[]>([]);
  const [dateRange, setDateRange] = useState(30);

  const fetchData = async () => {
    setLoading(true);
    
    try {
      // Funnel de conversão
      const { data: funnel } = await supabase.rpc("get_conversion_funnel", {
        start_date: new Date(Date.now() - dateRange * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        end_date: new Date().toISOString().split("T")[0],
      });
      
      if (funnel) {
        setFunnelData(funnel.map((step: FunnelStep) => ({
          ...step,
          step_name: step.step_name.replace(/\d+_/, "").replace(/_/g, " "),
        })));
      }

      // DAU/MAU
      const { data: dauMauData } = await supabase.rpc("get_dau_mau", {
        target_date: new Date().toISOString().split("T")[0],
      });
      
      if (dauMauData && dauMauData.length > 0) {
        setDauMau(dauMauData[0]);
      }

      // Métricas diárias (últimos 30 dias)
      const { data: daily } = await supabase
        .from("analytics_daily_metrics")
        .select("*")
        .order("date", { ascending: true })
        .limit(30);
      
      if (daily) {
        setDailyMetrics(daily.map((d: DailyMetrics) => ({
          ...d,
          date: new Date(d.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
        })));
      }

      // NPS Stats
      const { data: nps } = await supabase
        .from("analytics_nps")
        .select("score");
      
      if (nps) {
        const scores = nps.map((n) => n.score);
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        const promoters = scores.filter((s) => s >= 4).length;
        const detractors = scores.filter((s) => s <= 2).length;
        
        setNpsStats({
          avg_score: Math.round(avg * 10) / 10,
          total_responses: scores.length,
          promoters,
          detractors,
        });
      }

      // Feature usage
      const { data: features } = await supabase
        .from("analytics_events")
        .select("properties->>feature_name")
        .eq("event_name", "feature_used")
        .gte("created_at", new Date(Date.now() - dateRange * 24 * 60 * 60 * 1000).toISOString());
      
      if (features) {
        const featureCounts: Record<string, number> = {};
        features.forEach((f) => {
          const name = f.feature_name || "unknown";
          featureCounts[name] = (featureCounts[name] || 0) + 1;
        });
        
        setFeatureUsage(
          Object.entries(featureCounts)
            .map(([feature_name, count]) => ({ feature_name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10)
        );
      }
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [dateRange]);

  const COLORS = ["#22c55e", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6"];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Analytics PLG</h1>
          <p className="text-muted-foreground">
            Métricas de produto, conversão e saúde do negócio
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(Number(e.target.value))}
            className="px-3 py-2 rounded-md border bg-background text-sm"
          >
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
            <option value={90}>Últimos 90 dias</option>
          </select>
          <Button variant="outline" size="icon" onClick={fetchData}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">DAU</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dauMau?.dau || 0}</div>
            <p className="text-xs text-muted-foreground">
              Usuários ativos hoje
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">MAU</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dauMau?.mau || 0}</div>
            <p className="text-xs text-muted-foreground">
              Usuários ativos (30 dias)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">DAU/MAU</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dauMau?.dau_mau_ratio || 0}%</div>
            <p className="text-xs text-muted-foreground">
              Taxa de engajamento
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">NPS Médio</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{npsStats?.avg_score || "-"}</5></div>
            <p className="text-xs text-muted-foreground">
              {npsStats?.total_responses || 0} respostas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="funnel" className="space-y-4">
        <TabsList>
          <TabsTrigger value="funnel">Funnel de Conversão</TabsTrigger>
          <TabsTrigger value="engagement">Engajamento</TabsTrigger>
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="health">Health Metrics</TabsTrigger>
        </TabsList>

        {/* Funnel Tab */}
        <TabsContent value="funnel" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Funnel de Conversão PLG</CardTitle>
              <CardDescription>
                Taxa de conversão etapa a etapa do funil
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnelData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis 
                      dataKey="step_name" 
                      type="category" 
                      width={150}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip 
                      formatter={(value: number, name: string) => [
                        name === "unique_users" ? `${value} usuários` : `${value}%`,
                        name === "unique_users" ? "Usuários" : "Taxa de Conversão"
                      ]}
                    />
                    <Bar 
                      dataKey="unique_users" 
                      fill="#3b82f6" 
                      name="Usuários"
                      radius={[0, 4, 4, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              
              {/* Tabela de conversão */}
              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2">Etapa</th>
                      <th className="text-right py-2">Usuários</th>
                      <th className="text-right py-2">Conversão</th>
                    </tr>
                  </thead>
                  <tbody>
                    {funnelData.map((step, index) => (
                      <tr key={step.step_name} className="border-b last:border-0">
                        <td className="py-2 capitalize">{step.step_name}</td>
                        <td className="text-right py-2">{step.unique_users}</td>
                        <td className="text-right py-2">
                          <span 
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              step.conversion_rate >= 50 
                                ? "bg-green-100 text-green-800" 
                                : step.conversion_rate >= 20
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {step.conversion_rate}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Engagement Tab */}
        <TabsContent value="engagement" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Atividade Diária</CardTitle>
              <CardDescription>
                DAU, sessões e page views ao longo do tempo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyMetrics}>
                    <defs>
                      <linearGradient id="colorDau" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Area 
                      type="monotone" 
                      dataKey="daily_active_users" 
                      stroke="#3b82f6" 
                      fillOpacity={1} 
                      fill="url(#colorDau)" 
                      name="DAU"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="sessions" 
                      stroke="#22c55e" 
                      name="Sessões"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Features Mais Usadas</CardTitle>
              <CardDescription>
                Top 10 features por número de uso
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={featureUsage}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="feature_name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#8b5cf6" name="Usos" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Health Metrics Tab */}
        <TabsContent value="health" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Signups por Dia</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[250px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyMetrics}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Line 
                        type="monotone" 
                        dataKey="signups" 
                        stroke="#22c55e" 
                        strokeWidth={2}
                        name="Signups"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Distribuição NPS</CardTitle>
              </CardHeader>
              <CardContent>
                {npsStats && npsStats.total_responses > 0 ? (
                  <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Promotores (4-5)", value: npsStats.promoters },
                            { name: "Neutros (3)", value: npsStats.total_responses - npsStats.promoters - npsStats.detractors },
                            { name: "Detratores (1-2)", value: npsStats.detractors },
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {COLORS.map((color, index) => (
                            <Cell key={`cell-${index}`} fill={color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                    <AlertCircle className="h-8 w-8 mb-2" />
                    <p>Sem dados de NPS ainda</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
