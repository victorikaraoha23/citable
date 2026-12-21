import { WorkspaceSetup } from "@/components/workspace-setup";

export default function WorkspaceSettingsPage() {
  return (
    <div className="space-y-7">
      <header>
        <p className="eyebrow mb-2">WORKSPACE CONTROLS</p>
        <h1 className="page-title">Workspace settings</h1>
        <p className="page-subtitle">Manage this browser's connection to your workspace and keep the recovery details somewhere safe.</p>
      </header>
      <WorkspaceSetup />
      <section className="surface p-5 sm:p-6">
        <p className="eyebrow mb-2">ACCESS & DATA</p>
        <h2 className="text-sm font-semibold">How workspace access works</h2>
        <p className="mt-2 max-w-2xl text-xs leading-6 text-muted-foreground">Citable currently uses a workspace ID and a secret access key stored in this browser. Disconnecting removes those credentials from this browser only; it does not delete the workspace, documents, questions, drafts, or widget configuration. There is no account login or password reset.</p>
      </section>
    </div>
  );
}
