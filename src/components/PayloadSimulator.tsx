import { useMemo } from 'react';
import {
  EmployeeSchema,
  checkPermission,
  evaluatePayload,
  type PermissionMatrix,
  type Role,
  type Violation,
} from '../engine/crudPolicy';

interface PayloadSimulatorProps {
  selectedRole: Role;
  operation: 'create' | 'update';
  setOperation: (op: 'create' | 'update') => void;
  simulatedFields: Record<string, boolean>;
  activeSimulated: string[];
  onToggleField: (field: string) => void;
  matrix: PermissionMatrix;
}

export function PayloadSimulator({
  selectedRole,
  operation,
  setOperation,
  simulatedFields,
  activeSimulated,
  onToggleField,
  matrix,
}: PayloadSimulatorProps) {
  const violations: Violation[] = useMemo(
    () =>
      evaluatePayload(
        selectedRole,
        operation,
        Object.fromEntries(activeSimulated.map((k) => [k, true])),
        matrix,
      ),
    [selectedRole, operation, activeSimulated, matrix],
  );

  const criticalCount = violations.filter((v) => v.severity === 'critical').length;
  const hasViolation = violations.length > 0;

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-abyss/80 p-5 shadow-xl shadow-black/30 backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200">
          Mutation Payload Simulator
        </h3>
        <div className="flex rounded-lg border border-slate-700/60 bg-slate-900/60 p-0.5">
          {(['create', 'update'] as const).map((op) => (
            <button
              key={op}
              onClick={() => setOperation(op)}
              className={`
                rounded-md px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition-all
                ${
                  operation === op
                    ? 'bg-slate-700 text-slate-100 shadow-sm'
                    : 'text-slate-500 hover:text-slate-300'
                }
              `}
            >
              {op}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-3 text-[11px] text-slate-500">
        Select fields to include in a <code className="rounded bg-slate-800 px-1 text-violet-glow">{operation}</code> payload as <span className="text-slate-300">{selectedRole}</span>.
      </p>

      {/* Field toggles */}
      <div className="mb-4 grid grid-cols-2 gap-1.5">
        {EmployeeSchema.fields.map((field) => {
          const isActive = simulatedFields[field.key];
          const check = checkPermission(selectedRole, field.key, operation, matrix);
          const isBlocked = !check.allowed && isActive;

          return (
            <button
              key={field.key}
              onClick={() => onToggleField(field.key)}
              className={`
                flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-all
                ${
                  isBlocked
                    ? 'border-rose-500/50 bg-rose-500/10 text-rose-300'
                    : isActive
                      ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                      : 'border-slate-800 bg-slate-900/40 text-slate-500 hover:border-slate-700'
                }
              `}
            >
              <span className="font-mono">{field.key}</span>
              <span className="text-[9px] uppercase opacity-60">
                {check.actual}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live result */}
      <div
        className={`
          rounded-xl border p-4 transition-all duration-300
          ${
            hasViolation
              ? criticalCount > 0
                ? 'border-rose-500/40 bg-rose-500/[0.07]'
                : 'border-amber-500/40 bg-amber-500/[0.07]'
              : 'border-emerald-500/40 bg-emerald-500/[0.07]'
          }
        `}
      >
        <div className="mb-2 flex items-center gap-2">
          <span
            className={`
              inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold
              ${hasViolation ? (criticalCount > 0 ? 'bg-rose-500 text-white' : 'bg-amber-500 text-void') : 'bg-emerald-500 text-void'}
            `}
          >
            {hasViolation ? '!' : '✓'}
          </span>
          <span
            className={`text-xs font-semibold ${hasViolation ? (criticalCount > 0 ? 'text-rose-300' : 'text-amber-300') : 'text-emerald-300'}`}
          >
            {hasViolation
              ? `${violations.length} violation${violations.length > 1 ? 's' : ''} detected`
              : 'Payload within policy bounds'}
          </span>
        </div>

        {hasViolation ? (
          <ul className="space-y-1">
            {violations.map((v, i) => (
              <li key={i} className="flex items-start gap-2 text-[11px]">
                <span
                  className={`mt-0.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full ${v.severity === 'critical' ? 'bg-rose-400' : 'bg-amber-400'}`}
                />
                <code className="text-slate-300">
                  <span className={v.severity === 'critical' ? 'text-rose-300' : 'text-amber-300'}>{v.field}</span>
                  {' '}
                  <span className="text-slate-500">— {v.message}</span>
                </code>
              </li>
            ))}
          </ul>
        ) : (
          <pre className="font-mono text-[11px] text-emerald-400/80">
{`// Payload contract accepted
{ ${activeSimulated.map((f) => `"${f}": ...`).join(', ')} }`}
          </pre>
        )}
      </div>
    </div>
  );
}
