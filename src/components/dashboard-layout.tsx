import { Sidebar } from "@/components/sidebar";
import { TopNav } from "@/components/top-nav";
export interface DashboardLayoutProps { children: React.ReactNode; title?: string }
export default function DashboardLayout({ children, title = "Overview" }: DashboardLayoutProps) {
  return <div className="min-h-dvh w-full overflow-x-clip bg-[#fbfaf6] text-[#17231b] dark:bg-[#0e1712] dark:text-[#f0f4f1]">
    <Sidebar />
    <div className="min-h-dvh min-w-0 md:pl-[264px]"><TopNav title={title} /><main className="relative min-h-[calc(100dvh-68px)] min-w-0 overflow-x-clip px-4 py-6 pb-10 sm:px-7 sm:py-8 lg:px-10 lg:py-10"><div className="pointer-events-none absolute -right-44 -top-48 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(207,229,211,.48)_0%,rgba(251,250,246,0)_68%)] dark:opacity-[.08]"/><div className="relative mx-auto w-full max-w-[1320px]">{children}</div></main></div>
  </div>;
}
