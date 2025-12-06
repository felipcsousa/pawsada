import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AppDomainGuard from "@/components/auth/AppDomainGuard";
import { APP_HOME_PATH } from "@/lib/appDomain";
import Index from "./pages/Index";
import Signup from "./pages/auth/Signup";
import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import Onboarding from "./pages/onboarding/Onboarding";
import NotFound from "./pages/NotFound";
import TodayDashboard from "./pages/app/TodayDashboard";
import CalendarPage from "./pages/app/Calendar";
import InboxPage from "./pages/app/Inbox";
import ProfilePage from "./pages/app/Profile";
import PublicHotelPage from "./pages/hotel/PublicHotelPage";
import PublicPageManager from "./pages/app/PublicPageManager";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <AppDomainGuard>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth/signup" element={<Signup />} />
              <Route path="/auth/login" element={<Login />} />
              <Route path="/auth/forgot-password" element={<ForgotPassword />} />
              <Route path="/auth/reset-password" element={<ResetPassword />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/hotel/:slug" element={<PublicHotelPage />} />
              <Route path="/today" element={<ProtectedRoute><TodayDashboard /></ProtectedRoute>} />
              <Route path="/calendar" element={<ProtectedRoute><CalendarPage /></ProtectedRoute>} />
              <Route path="/inbox" element={<ProtectedRoute><InboxPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/public-page" element={<ProtectedRoute><PublicPageManager /></ProtectedRoute>} />
              <Route path="/app/*" element={<Navigate to={APP_HOME_PATH} replace />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AppDomainGuard>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
