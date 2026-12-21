"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function WorkspaceDisconnectButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const sync = () => setConnected(Boolean(window.localStorage.getItem("citable_workspace") && window.localStorage.getItem("citable_workspace_key")));
    sync();
    window.addEventListener("citable-workspace-change", sync);
    return () => window.removeEventListener("citable-workspace-change", sync);
  }, []);

  function disconnect() {
    const confirmed = window.confirm(
      "Disconnect this browser from the workspace? This only clears the access key stored in this browser. Your workspace and its documents will not be deleted. You will need your workspace ID and saved access key to reconnect."
    );
    if (!confirmed) return;

    window.localStorage.removeItem("citable_workspace");
    window.localStorage.removeItem("citable_workspace_key");
    window.localStorage.removeItem("citable_workspace_name");
    setConnected(false);
    window.dispatchEvent(new Event("citable-workspace-change"));
    router.replace("/dashboard");
    router.refresh();
  }

  if (!connected) return null;

  return (
    <button
      type="button"
      onClick={disconnect}
      className={compact
        ? "rounded-lg border border-[#eadfda] px-3 py-2 text-[10px] font-semibold text-[#9a5147] transition hover:bg-[#fbf1ef] dark:border-white/10 dark:text-[#e4a69d] dark:hover:bg-white/[.06]"
        : "mt-2 flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[11px] font-semibold text-[#9a5147] transition hover:bg-[#fbf1ef] dark:text-[#e4a69d] dark:hover:bg-white/[.06]"}
    >
      <span aria-hidden="true">↪</span>
      Disconnect workspace
    </button>
  );
}
