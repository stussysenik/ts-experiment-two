import { useMemo } from 'react';
import {
  generateReport,
  checkPermission,
  EmployeeSchema,
  type PermissionMatrix,
  type Role,
} from '../engine/crudPolicy';

interface DiagnosticsPanelProps {
  selectedRole: Role;
  operation: 'create' | 'update';
  activeSimulated: string[];
  matrix: PermissionMatrix;
}

export function DiagnosticsPanel({
  selectedRole,
  operation,
  activeSimulated,
  matrix,
}: DiagnosticsPanelProps) {
  const report = useMemo(
    () => generateReport(selectedRole, matrix),
    [selectedRole, matrix],
  );

  const simulatedViolations = useMemo(() => {
    return activeSimulated.filter(
      (f) => !checkPermission(selectedRole, f, operation, matrix).allowed,
    );
  }, [selectedRole, operation, activeSimulated, matrix]);

  const isHealthy = simulatedViolations.length === 0;

  // Find the most sensitive field this role can access
  const restrictedAccess = report.readable.filter((k) =>
    ['salary', 'ssn'].includes(k),
  );

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-abyss/80 p-5 shadow-xl shadow-black/30 backdrop-blur-sm">
      <h3 className="mb-4 text-sm font-semibold text-slate-200">
        Security Diagnostics
      </h3>

      {/* Health gauge */}
      <div
        className={`
          mb-4 rounded-xl border p-4 transition-all duration-300
          ${
            isHealthy
              ? 'border-emerald-500/30 bg-emerald-500/[0.05]'
              : 'border-rose-500/30 bg-rose-500/[0.05]'
          }
        `}
      >
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">System Health</span>
          <span
            className={`text-lg font-bold ${isHealthy ? 'text-emerald-glow' : 'text-rose-glow'}`}
          >
            {isHealthy ? 'SECURE' : 'BREACH'}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isHealthy
                ? 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                : 'bg-gradient-to-r from-rose-500 to-amber-400'
            }`}
            style={{ width: `${isHealthy ? report.complianceScore : 100}%` }}
          />
        </div>
        <p className="mt-2 text-[10px] text-slate-500">
          Compliance coverage: {report.complianceScore}% of schema weight
        </p>
      </div>

      {/* Restricted access flags */}
      {restrictedAccess.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-500/20 bg-amber-500/[0.05] p-3">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-amber-400">
            Restricted Field Access
          </div>
          <div className="flex flex-wrap gap-1">
            {restrictedAccess.map((f) => (
              <span key={f} className="rounded bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                {f}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Forbidden fields */}
      <div>
        <div className="mb-2 text-[10px] font-medium uppercase tracking-wider text-slate-500">
          Blocked from {selectedRole}
        </div>
        <div className="flex flex-wrap gap-1">
          {report.forbidden.length === 0 ? (
            <span className="text-[10px] italic text-emerald-500/60">
              Full access — no restrictions
            </span>
          ) : (
            report.forbidden.map((f) => {
              const descriptor = EmployeeSchema.fields.find((x) => x.key === f);
              const isRestricted = descriptor?.sensitivity === 'restricted';
              return (
                <span
                  key={f}
                  className={`
                    rounded border px-1.5 py-0.5 font-mono text-[10px]
                    ${
                      isRestricted
                        ? 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                        : 'border-slate-700 bg-slate-800/40 text-slate-500'
                    }
                  `}
                >
                  {f}
                </span>
              );
            })
          )}
        </div>
      </div>

      {/* Live operation check */}
      <div className="mt-4 border-t border-slate-800/60 pt-3">
        <div className="mb-2 text-[10px] font-medium uppercase tracking-wider text-slate-500">
          Current Operation Check
        </div>
        <div className="space-y-1">
          {activeSimulated.length === 0 ? (
            <span className="text-[10px] italic text-slate-600">
              No fields selected in simulator
            </span>
          ) : (
            activeSimulated.map((f) => {
              const check = checkPermission(selectedRole, f, operation, matrix);
              return (
                <div key={f} className="flex items-center justify-between text-[11px]">
                  <span className="font-mono text-slate-400">{f}</span>
                  <span className={check.allowed ? 'text-emerald-400' : 'text-rose-400'}>
                    {check.allowed ? '✓ allowed' : `✕ ${check.actual} < ${operation}`}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
