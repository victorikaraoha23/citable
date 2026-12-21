import Link from "next/link";

export function WorkspaceGate({
  title = "Create your workspace first",
  description,
}: {
  title?: string;
  description: string;
}) {
  return (
    <section className="surface relative overflow-hidden p-7 text-center sm:p-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#173c2c] via-[#91b99a] to-[#d9f078]" />
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#eaf2ec] text-xl text-[#286141] dark:bg-[#20392a] dark:text-[#c7e8d0]">＋</span>
      <p className="eyebrow mt-5">ONE-TIME SETUP</p>
      <h2 className="mt-2 text-xl font-semibold tracking-[-.04em] text-foreground">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      <Link href="/dashboard" className="action-link mt-6">Create your workspace <span aria-hidden="true">→</span></Link>
      <p className="mt-4 text-[11px] leading-5 text-muted-foreground">No account sign-in is available yet. Your workspace access key is stored in this browser.</p>
    </section>
  );
}
