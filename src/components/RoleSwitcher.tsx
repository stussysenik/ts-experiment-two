import { useMemo } from 'react';
import {
  ROLES,
  EmployeeSchema,
  PERMISSION_RANK,
  type PermissionMatrix,
  type Role,
} from '../engine/crudPolicy';

interface RoleSwitcherProps {
  selectedRole: Role;
  onSelect: (role: Role) => void;
  matrix: PermissionMatrix;
}

export function RoleSwitcher({ selectedRole, onSelect, matrix }: RoleSwitcherProps) {
  const roleStats = useMemo(() => {
    return ROLES.map((r) => {
      const perms = matrix[r.name];
      const total = EmployeeSchema.fields.length;
      const accessible = EmployeeSchema.fields.filter(
        (f) => PERMISSION_RANK[perms[f.key] ?? 'none'] >= 1,
      ).length;
      return { ...r, accessible, total };
    });
  }, [matrix]);

  return (
    <div className="mt-6 flex flex-wrap gap-2">
      {roleStats.map((role) => {
        const isActive = selectedRole === role.name;
        const pct = Math.round((role.accessible / role.total) * 100);
        return (
          <button
            key={role.name}
            onClick={() => onSelect(role.name)}
            className={`
              group relative flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm font-medium
              transition-all duration-200
              ${
                isActive
                  ? 'border-transparent bg-white/[0.06] shadow-lg'
                  : 'border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-800/50'
              }
            `}
            style={{
              boxShadow: isActive ? `0 0 20px ${role.color}20, inset 0 0 0 1px ${role.color}40` : undefined,
            }}
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: role.color,
                boxShadow: isActive ? `0 0 8px ${role.color}` : undefined,
              }}
            />
            <span className={isActive ? 'text-slate-100' : 'text-slate-400'}>
              {role.name}
            </span>
            <span className="rounded-md bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">
              {pct}%
            </span>
          </button>
        );
      })}
    </div>
  );
}
