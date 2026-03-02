// Client-side Analytics SDK para Pawsada
// Tracking de eventos PLG: Funnel, Product Analytics, Health Metrics

import { supabase } from "@/integrations/supabase/client";

// Configuração
const ANALYTICS_CONFIG = {
  // URL da edge function (relativo no mesmo domínio ou absoluto)
  ingestUrl: process.env.NEXT_PUBLIC_ANALYTICS_INGEST_URL || "/api/analytics/ingest",
  // Habilita/desabilita tracking
  enabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED !== "false",
  // Batch size para envio
  batchSize: 10,
  // Intervalo de flush (ms)
  flushInterval: 5000,
  // Session timeout (30 minutos)
  sessionTimeout: 30 * 60 * 1000,
};

// Tipos de eventos
export type FunnelEvent =
  | "signup_started"
  | "signup_completed"
  | "onboarding_step_1"
  | "onboarding_step_2"
  | "onboarding_step_3"
  | "onboarding_step_4"
  | "first_pet_created"
  | "first_reservation_created"
  | "first_payment_received";

export type ProductEvent =
  | "feature_used"
  | "time_spent"
  | "error_occurred"
  | "page_view"
  | "session_started"
  | "session_ended"
  | "click"
  | "quick_checkin_opened"
  | "quick_checkin_completed"
  | "quick_checkin_failed"
  | "help_proactive_shown"
  | "help_proactive_clicked"
  | "help_proactive_error"
  | "help_widget_opened"
  | "help_widget_closed"
  | "help_tab_selected"
  | "help_faq_opened"
  | "support_ticket_submitted"
  | "support_ticket_error";

export type AnalyticsEventName = FunnelEvent | ProductEvent;

interface EventProperties {
  [key: string]: string | number | boolean | null | undefined;
}

interface AnalyticsEvent {
  event_name: AnalyticsEventName;
  event_version?: number;
  properties?: EventProperties;
  path?: string;
  referrer?: string;
  session_id?: string;
  client_event_id: string;
  timestamp: string;
}

// Gera UUID v4 simples
function generateUUID(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Gera/Recupera session ID
function getSessionId(): string {
  const storageKey = "analytics_session_id";
  const timestampKey = "analytics_session_timestamp";
  
  let sessionId = sessionStorage.getItem(storageKey);
  const lastActivity = parseInt(sessionStorage.getItem(timestampKey) || "0", 10);
  const now = Date.now();
  
  // Nova sessão se não existir ou expirou
  if (!sessionId || now - lastActivity > ANALYTICS_CONFIG.sessionTimeout) {
    sessionId = generateUUID();
    sessionStorage.setItem(storageKey, sessionId);
    
    // Envia evento de início de sessão
    Analytics.track("session_started", { 
      referrer: document.referrer,
      user_agent: navigator.userAgent,
    });
  }
  
  sessionStorage.setItem(timestampKey, now.toString());
  return sessionId;
}

// Queue de eventos
class EventQueue {
  private queue: AnalyticsEvent[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private isFlushing = false;

  add(event: AnalyticsEvent) {
    if (!ANALYTICS_CONFIG.enabled) return;
    
    this.queue.push(event);
    
    // Flush imediato se atingir batch size
    if (this.queue.length >= ANALYTICS_CONFIG.batchSize) {
      this.flush();
    } else {
      this.scheduleFlush();
    }
  }

  private scheduleFlush() {
    if (this.flushTimer) return;
    
    this.flushTimer = setTimeout(() => {
      this.flush();
    }, ANALYTICS_CONFIG.flushInterval);
  }

  async flush() {
    if (this.isFlushing || this.queue.length === 0) return;
    
    this.isFlushing = true;
    
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }

    const events = [...this.queue];
    this.queue = [];

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }

      const response = await fetch(ANALYTICS_CONFIG.ingestUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({ events }),
      });

      if (!response.ok) {
        // Re-enqueue em caso de erro (exceto 4xx)
        if (response.status >= 500) {
          this.queue.unshift(...events);
        }
      }
    } catch (error) {
      // Re-enqueue em caso de erro de rede
      this.queue.unshift(...events);
      console.error("Analytics flush failed:", error);
    } finally {
      this.isFlushing = false;
    }
  }

  // Flush sincrônico para beforeunload
  flushSync() {
    if (this.queue.length === 0) return;
    
    const events = [...this.queue];
    this.queue = [];

    // Usa sendBeacon se disponível
    if (navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify({ events })], { 
        type: "application/json" 
      });
      navigator.sendBeacon(ANALYTICS_CONFIG.ingestUrl, blob);
    }
  }
}

const eventQueue = new EventQueue();

// Analytics API
export const Analytics = {
  /**
   * Track um evento de analytics
   */
  track(eventName: AnalyticsEventName, properties?: EventProperties) {
    if (!ANALYTICS_CONFIG.enabled) return;

    const event: AnalyticsEvent = {
      event_name: eventName,
      properties: properties || {},
      path: window.location.pathname,
      referrer: document.referrer || undefined,
      session_id: getSessionId(),
      client_event_id: generateUUID(),
      timestamp: new Date().toISOString(),
    };

    eventQueue.add(event);
  },

  /**
   * Track page view
   */
  pageView(pageName?: string, properties?: EventProperties) {
    this.track("page_view", {
      page: pageName || window.location.pathname,
      title: document.title,
      ...properties,
    });
  },

  /**
   * Track uso de feature
   */
  featureUsed(featureName: string, properties?: EventProperties) {
    this.track("feature_used", {
      feature_name: featureName,
      ...properties,
    });
  },

  /**
   * Track erro
   */
  error(errorType: string, errorMessage?: string, properties?: EventProperties) {
    this.track("error_occurred", {
      error_type: errorType,
      error_message: errorMessage,
      ...properties,
    });
  },

  /**
   * Track tempo gasto em uma página/feature
   */
  timeSpent(page: string, seconds: number, properties?: EventProperties) {
    this.track("time_spent", {
      page,
      duration_seconds: seconds,
      ...properties,
    });
  },

  /**
   * Track onboarding step
   */
  onboardingStep(step: 1 | 2 | 3 | 4, properties?: EventProperties) {
    this.track(`onboarding_step_${step}` as FunnelEvent, properties);
  },

  /**
   * Track signup iniciado
   */
  signupStarted(properties?: EventProperties) {
    this.track("signup_started", properties);
  },

  /**
   * Track signup completado
   */
  signupCompleted(properties?: EventProperties) {
    this.track("signup_completed", properties);
  },

  /**
   * Track primeiro pet criado
   */
  firstPetCreated(properties?: EventProperties) {
    this.track("first_pet_created", properties);
  },

  /**
   * Track primeira reserva criada
   */
  firstReservationCreated(properties?: EventProperties) {
    this.track("first_reservation_created", properties);
  },

  /**
   * Track primeiro pagamento recebido
   */
  firstPaymentReceived(properties?: EventProperties) {
    this.track("first_payment_received", properties);
  },

  /**
   * Submit NPS feedback
   */
  async submitNps(score: number, feedback?: string, context?: string) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        console.error("NPS submission requires authentication");
        return;
      }

      await supabase.from("analytics_nps").insert({
        score,
        feedback,
        context,
      });
    } catch (error) {
      console.error("NPS submission failed:", error);
    }
  },

  /**
   * Flush todos os eventos pendentes
   */
  flush() {
    return eventQueue.flush();
  },

  /**
   * Flush sincrônico (para beforeunload)
   */
  flushSync() {
    eventQueue.flushSync();
  },

  /**
   * Inicializa tracking automático
   */
  init() {
    if (!ANALYTICS_CONFIG.enabled || typeof window === "undefined") return;

    // Track page views
    this.pageView();

    // Track mudanças de rota (Next.js)
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    history.pushState = function (...args) {
      originalPushState.apply(this, args);
      Analytics.pageView();
    };

    history.replaceState = function (...args) {
      originalReplaceState.apply(this, args);
      Analytics.pageView();
    };

    window.addEventListener("popstate", () => {
      this.pageView();
    });

    // Flush antes de sair da página
    window.addEventListener("beforeunload", () => {
      this.flushSync();
    });

    // Track visibility changes (sessão)
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        this.flushSync();
      }
    });

    // Track erros globais
    window.addEventListener("error", (event) => {
      this.error(
        "javascript_error",
        event.message,
        {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        }
      );
    });

    // Track unhandled rejections
    window.addEventListener("unhandledrejection", (event) => {
      this.error(
        "unhandled_promise_rejection",
        event.reason?.message || String(event.reason)
      );
    });
  },
};

// Hook React para tracking de tempo
export function useAnalyticsTimer(page: string) {
  const startTime = Date.now();
  
  // Cleanup function para React useEffect
  return () => {
    const duration = Math.round((Date.now() - startTime) / 1000);
    Analytics.timeSpent(page, duration);
  };
}

// Hook React para tracking de features
export function useFeatureTracking(featureName: string) {
  return {
    track: (action: string, properties?: EventProperties) => {
      Analytics.featureUsed(featureName, { action, ...properties });
    },
  };
}

export default Analytics;
