import { useMemo } from 'react';
import {
  ROLES,
  EmployeeSchema,
  PERMISSION_RANK,
  type Permission,
  type PermissionMatrix,
  type Role,
  type FieldSensitivity,
} from '../engine/crudPolicy';

interface MatrixProps {
  matrix: PermissionMatrix;
  selectedRole: Role;
  onTogglePermission: (role: Role, field: string) => void;
}

const PERMISSION_META: Record<Permission, { label: string; short: string; color: string; bg: string }> = {
  none:    { label: 'None',  short: '—', color: 'text-slate-600', bg: 'bg-slate-800/30' },
  read:    { label: 'Read',  short: 'R',  color: 'text-sky-400',    bg: 'bg-sky-500/10' },
  create:  { label: 'Create',short: 'C',  color: 'text-amber-400',  bg: 'bg-amber-500/10' },
  update:  { label: 'Update',short: 'U',  color: 'text-emerald-400',bg: 'bg-emerald-500/10' },
};

const SENSITIVITY_META: Record<FieldSensitivity, { label: string; color: string; dot: string }> = {
  public:       { label: 'Public',       color: 'text-slate-400',   dot: 'bg-slate-400' },
  internal:     { label: 'Internal',     color: 'text-sky-400',     dot: 'bg-sky-400' },
  confidential: { label: 'Confidential', color: 'text-amber-400',   dot: 'bg-amber-400' },
  restricted:   { label: 'Restricted',   color: 'text-rose-400',    dot: 'bg-rose-400' },
};

export function Matrix({ matrix, selectedRole, onTogglePermission }: MatrixProps) {
  const fields = EmployeeSchema.fields;

  const columnTotals = useMemo(() => {
    return fields.map((field) => {
      const total = ROLES.reduce(
        (sum, role) => sum + PERMISSION_RANK[matrix[role.name][field.key] ?? 'none'],
        0,
      );
      return { key: field.key, total, max: ROLES.length * 3 };
    });
  }, [matrix]);

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-abyss/80 p-1 shadow-2xl shadow-black/40 backdrop-blur-sm">
      {/* Matrix Header */}
      <div className="flex items-center justify-between border-b border-slate-800/60 px-5 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-200">
            Permission Matrix
          </h2>
          <p className="text-[11px] text-slate-500">
            Click any cell to cycle None → Read → Create → Update
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-slate-500">
          {Object.entries(PERMISSION_META).map(([key, meta]) => (
            <span key={key} className="flex items-center gap-1">
              <span className={`inline-block h-2 w-2 rounded-sm ${meta.bg} border border-slate-700`} />
              <span className={meta.color}>{meta.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Scrollable table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse">
          <thead>
            <tr className="border-b border-slate-800/60">
              <th className="sticky left-0 z-10 bg-abyss px-4 py-2.5 text-left text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Role \ Field
              </th>
              {fields.map((field) => {
                const sens = SENSITIVITY_META[field.sensitivity];
                return (
                  <th
                    key={field.key}
                    className="min-w-[90px] px-2 py-2.5 text-center"
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <span className="text-[11px] font-medium text-slate-300">
                        {field.label}
                      </span>
                      <span className={`flex items-center gap-1 text-[9px] ${sens.color}`}>
                        <span className={`h-1 w-1 rounded-full ${sens.dot}`} />
                        {sens.label}
                      </span>
                    </div>
                  </th>
                );
              })}
              <th className="px-3 py-2.5 text-center text-[10px] font-medium uppercase tracking-wider text-slate-600">
                Score
              </th>
            </tr>
          </thead>
          <tbody>
            {ROLES.map((role) => {
              const isSelected = role.name === selectedRole;
              const rolePerms = matrix[role.name];
              const accessibleCount = fields.filter(
                (f) => PERMISSION_RANK[rolePerms[f.key] ?? 'none'] >= 1,
              ).length;
              const score = Math.round((accessibleCount / fields.length) * 100);

              return (
                <tr
                  key={role.name}
                  className={`
                    border-b border-slate-800/40 transition-colors
                    ${isSelected ? 'bg-white/[0.03]' : 'hover:bg-white/[0.02]'}
                  `}
                >
                  <td
                    className="sticky left-0 z-10 bg-abyss px-4 py-2"
                    style={{
                      background: isSelected
                        ? 'linear-gradient(90deg, rgba(255,255,255,0.04) 0%, rgba(11,17,32,0.95) 100%)'
                        : undefined,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: role.color }}
                      />
                      <span
                        className={`text-xs font-medium ${
                          isSelected ? 'text-slate-100' : 'text-slate-400'
                        }`}
                      >
                        {role.name}
                      </span>
                    </div>
                  </td>

                  {fields.map((field) => {
                    const perm = rolePerms[field.key] ?? 'none';
                    const meta = PERMISSION_META[perm];
                    const isHighlighted = isSelected;

                    return (
                      <td key={field.key} className="px-1 py-1.5 text-center">
                        <button
                          onClick={() => onTogglePermission(role.name, field.key)}
                          className={`
                            mx-auto flex h-9 w-14 items-center justify-center rounded-lg border text-xs font-bold
                            transition-all duration-150
                            ${meta.bg} ${meta.color}
                            ${
                              isHighlighted
                                ? 'border-slate-600 hover:scale-105 hover:border-slate-500'
                                : 'border-slate-800/60 hover:border-slate-700'
                            }
                          `}
                          title={`${role.name} → ${field.label}: ${meta.label}`}
                        >
                          {meta.short}
                        </button>
                      </td>
                    );
                  })}

                  <td className="px-3 text-center">
                    <span
                      className="inline-block rounded-md bg-slate-800/60 px-2 py-0.5 font-mono text-[11px] text-slate-400"
                    >
                      {score}%
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>

          {/* Footer: field utilization */}
          <tfoot>
            <tr className="border-t border-slate-800/60 bg-slate-900/30">
              <td className="sticky left-0 z-10 bg-abyss px-4 py-2 text-[10px] font-medium uppercase tracking-wider text-slate-600">
                Utilization
              </td>
              {columnTotals.map((col) => (
                <td key={col.key} className="px-1 py-2 text-center">
                  <div className="mx-auto h-1.5 w-12 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500/60 to-violet-500/60 transition-all duration-300"
                      style={{ width: `${(col.total / col.max) * 100}%` }}
                    />
                  </div>
                </td>
              ))}
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
