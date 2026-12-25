import DashboardLayout from "@/components/dashboard-layout";
import RepositoryConnectPanel from "@/components/repository-connect-panel";

export default function RepositoriesPage() {
  return <DashboardLayout title="Repositories">
    <div className="space-y-7">
      <section className="page-header mb-0">
        <div>
          <p className="eyebrow mb-2">INTEGRATION INTELLIGENCE</p>
          <h1 className="page-title">Your code, <span className="editorial-italic text-[#39734e]">in context.</span></h1>
          <p className="page-subtitle">Connect a repository so Citable can map the third-party APIs your code depends on and identify where upstream changes may affect you.</p>
        </div>
      </section>
      <RepositoryConnectPanel />
    </div>
  </DashboardLayout>;
}
