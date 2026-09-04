export function Header() {
  return (
    <header className="mb-2">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-violet-500 text-lg font-black text-void shadow-lg shadow-cyan-500/20">
          G
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            GuardType
            <span className="ml-2 text-sm font-normal text-slate-500">
              CRUD Matrix Architect
            </span>
          </h1>
          <p className="text-xs text-slate-500">
            Compile-time data governance · Toggle cells to mutate the policy · Watch the type engine derive payloads in real time
          </p>
        </div>
      </div>
    </header>
  );
}
