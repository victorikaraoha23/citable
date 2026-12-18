import { DashboardLayout } from "@/components/dashboard-layout";

export default function DashboardLayoutRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayout title="Dashboard">{children}</DashboardLayout>;
}
