import { useState, useCallback } from 'react';
import {
  GOVERNANCE_MATRIX,
  type PermissionMatrix,
  type Role,
  type Permission,
} from '../engine/crudPolicy';

const DEFAULT_ROLE: Role = 'Manager';

/** Deep-clone the governance matrix so mutations don't leak into the module. */
function cloneMatrix(): PermissionMatrix {
  return JSON.parse(JSON.stringify(GOVERNANCE_MATRIX));
}

export interface PolicyState {
  matrix: PermissionMatrix;
  selectedRole: Role;
  setSelectedRole: (role: Role) => void;
  togglePermission: (role: Role, field: string) => void;
  resetMatrix: () => void;
}

/**
 * Manages the editable permission matrix and selected role.
 * The matrix is the live policy — every component derives from it.
 */
export function usePolicyState(): PolicyState {
  const [matrix, setMatrix] = useState<PermissionMatrix>(cloneMatrix);
  const [selectedRole, setSelectedRole] = useState<Role>(DEFAULT_ROLE);

  const togglePermission = useCallback(
    (role: Role, field: string) => {
      setMatrix((prev) => {
        const current = prev[role][field] ?? 'none';
        const cycle: Permission[] = ['none', 'read', 'create', 'update'];
        const next = cycle[(cycle.indexOf(current) + 1) % cycle.length];
        return {
          ...prev,
          [role]: { ...prev[role], [field]: next },
        };
      });
    },
    [],
  );

  const resetMatrix = useCallback(() => {
    setMatrix(cloneMatrix());
    setSelectedRole(DEFAULT_ROLE);
  }, []);

  return {
    matrix,
    selectedRole,
    setSelectedRole,
    togglePermission,
    resetMatrix,
  };
}
