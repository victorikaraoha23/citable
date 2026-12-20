import {Sidebar} from "@/components/sidebar";
import {TopNav} from "@/components/top-nav";
export interface DashboardLayoutProps{children:React.ReactNode;title?:string}
export default function DashboardLayout({children,title="Overview"}:DashboardLayoutProps){return <div className="flex min-h-screen bg-background"><Sidebar/><div className="flex min-w-0 flex-1 flex-col"><TopNav title={title}/><main className="w-full flex-1 px-4 py-7 md:px-8 md:py-9"><div className="mx-auto w-full max-w-[1180px]">{children}</div></main></div></div>}