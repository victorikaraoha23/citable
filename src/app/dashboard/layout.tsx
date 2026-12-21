import DashboardLayout from "@/components/dashboard-layout";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";

export default async function DashboardLayoutRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await withAuth();
  if (!auth.user) redirect("/sign-in");
  return <DashboardLayout title="Dashboard">{children}</DashboardLayout>;
}
