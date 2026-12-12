import { Workflow } from "lucide-react"

export function AuthPanel() {
  return (
    <aside className="hidden md:grid md:grid-rows-2">
      <div className="flex flex-col items-center justify-center gap-6 bg-sky-50 bg-[radial-gradient(#d5e7f6_1px,transparent_1px)] bg-size-[9px_9px] p-8 text-slate-950">
        <Workflow aria-hidden="true" className="size-20 rounded-2xl bg-blue-500 p-4 text-white" />
        <p className="text-3xl font-semibold tracking-tight">NexFlow</p>
      </div>
      <div className="flex flex-col items-center justify-center gap-4 bg-blue-500 p-8 text-center text-white">
        <p className="text-2xl font-medium tracking-tight">Automate your workflows</p>
        <p className="max-w-64 text-balance">Connect triggers and actions, then watch each step run in real time.</p>
      </div>
    </aside>
  )
}
