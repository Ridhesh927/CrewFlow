"use client";

import { AccessDenied } from "@/components/AccessDenied";

import { useAuthStore } from "@/store/useAuthStore";
import dynamic from "next/dynamic";

const AdminDashboard = dynamic(
  () => import("@/components/dashboards/AdminDashboard").then((mod) => mod.AdminDashboard),
  { loading: () => <div className="h-96 w-full animate-pulse bg-muted/50 rounded-xl flex items-center justify-center text-muted-foreground mt-4">Loading dashboard...</div> }
);

const InternDashboard = dynamic(
  () => import("@/components/dashboards/InternDashboard").then((mod) => mod.InternDashboard),
  { loading: () => <div className="h-96 w-full animate-pulse bg-muted/50 rounded-xl flex items-center justify-center text-muted-foreground mt-4">Loading dashboard...</div> }
);

const ManagerDashboard = dynamic(
  () => import("@/components/dashboards/ManagerDashboard").then((mod) => mod.ManagerDashboard),
  { loading: () => <div className="h-96 w-full animate-pulse bg-muted/50 rounded-xl flex items-center justify-center text-muted-foreground mt-4">Loading dashboard...</div> }
);
import { TopBar } from "@/components/layout/TopBar";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { motion } from "framer-motion";

export default function DashboardPage() {
  useDocumentTitle("Dashboard");
  const user = useAuthStore((state) => state.user);

  if (!user) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Welcome back, {user.name}</h1>
        <p className="text-muted-foreground mt-1">Here is what&apos;s happening with your team today.</p>
      </div>

      {(() => {
        switch (user.role) {
          case "ADMIN":
            return <AdminDashboard userId={user.id} />;
          case "SENIOR_TL":
          case "TL":
          case "CAPTAIN":
            return <ManagerDashboard role={user.role} userId={user.id} />;
          case "INTERN":
            return <InternDashboard userId={user.id} />;
          default:
            return <AccessDenied message="Your account role is not supported for dashboard access." />;
        }
      })()}
    </motion.div>
  );
}
