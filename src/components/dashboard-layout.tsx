import { Sidebar } from "@/components/sidebar";
import { TopNav } from "@/components/top-nav";
export interface DashboardLayoutProps { children: React.ReactNode; title?: string }
export default function DashboardLayout({ children, title = "Overview" }: DashboardLayoutProps) {
  return <div className="flex min-h-screen bg-[#f7f8f9] text-[#202722] dark:bg-[#0d1310] dark:text-[#f0f4f1]">
    <Sidebar />
    <div className="flex min-w-0 flex-1 flex-col"><TopNav title={title} /><main className="w-full flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-9 lg:py-9"><div className="mx-auto w-full max-w-[1240px]">{children}</div></main></div>
  </div>;
}
