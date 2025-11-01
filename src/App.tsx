import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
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

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth/signup" element={<Signup />} />
          <Route path="/auth/login" element={<Login />} />
          <Route path="/auth/forgot-password" element={<ForgotPassword />} />
          <Route path="/auth/reset-password" element={<ResetPassword />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/hotel/:slug" element={<PublicHotelPage />} />
          <Route path="/app/today" element={<TodayDashboard />} />
          <Route path="/app/calendar" element={<CalendarPage />} />
          <Route path="/app/inbox" element={<InboxPage />} />
          <Route path="/app/profile" element={<ProfilePage />} />
          <Route path="/app" element={<Navigate to="/app/today" replace />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
