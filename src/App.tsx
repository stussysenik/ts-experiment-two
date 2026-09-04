import { useState, useMemo, useCallback } from 'react';
import { Matrix } from './components/Matrix';
import { PayloadSimulator } from './components/PayloadSimulator';
import { TypeStream } from './components/TypeStream';
import { DiagnosticsPanel } from './components/DiagnosticsPanel';
import { RoleSwitcher } from './components/RoleSwitcher';
import { Header } from './components/Header';
import { usePolicyState } from './hooks/usePolicyState';

export default function App() {
  const {
    matrix,
    selectedRole,
    setSelectedRole,
    togglePermission,
    resetMatrix,
  } = usePolicyState();

  const [simulatedFields, setSimulatedFields] = useState<Record<string, boolean>>({
    email: true,
    salary: false,
    ssn: false,
    performanceReview: false,
  });

  const [operation, setOperation] = useState<'create' | 'update'>('update');

  const activeSimulated = useMemo(
    () => Object.keys(simulatedFields).filter((k) => simulatedFields[k]),
    [simulatedFields],
  );

  const handleToggleSimulated = useCallback((field: string) => {
    setSimulatedFields((prev) => ({ ...prev, [field]: !prev[field] }));
  }, []);

  return (
    <div className="min-h-screen bg-void text-slate-200">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-cyan-500/[0.03] blur-[120px]" />
        <div className="absolute -right-40 top-1/3 h-[500px] w-[500px] rounded-full bg-violet-500/[0.03] blur-[120px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1440px] px-6 py-8">
        <Header />

        {/* Role Switcher */}
        <RoleSwitcher
          selectedRole={selectedRole}
          onSelect={setSelectedRole}
          matrix={matrix}
        />

        {/* Main Grid */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
          {/* Left: The Matrix */}
          <div className="space-y-6">
            <Matrix
              matrix={matrix}
              selectedRole={selectedRole}
              onTogglePermission={togglePermission}
            />
            <TypeStream selectedRole={selectedRole} matrix={matrix} />
          </div>

          {/* Right: Simulator + Diagnostics */}
          <div className="space-y-6">
            <PayloadSimulator
              selectedRole={selectedRole}
              operation={operation}
              setOperation={setOperation}
              simulatedFields={simulatedFields}
              activeSimulated={activeSimulated}
              onToggleField={handleToggleSimulated}
              matrix={matrix}
            />
            <DiagnosticsPanel
              selectedRole={selectedRole}
              operation={operation}
              activeSimulated={activeSimulated}
              matrix={matrix}
            />
          </div>
        </div>

        {/* Footer */}
        <footer className="mt-12 border-t border-slate-800/60 pt-6 text-center text-xs text-slate-600">
          GuardType Engine — Compile-time RBAC derivation. Policy matrix is the single source of truth.
          <button
            onClick={resetMatrix}
            className="ml-4 text-slate-500 underline underline-offset-2 transition hover:text-cyan-glow"
          >
            Reset to defaults
          </button>
        </footer>
      </div>
    </div>
  );
}
