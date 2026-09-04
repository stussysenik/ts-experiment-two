/**
 * GuardType — Compile-Time CRUD Policy Engine
 *
 * Pure type-level RBAC architecture. Every permission decision is computed
 * at the type level; the runtime mirror below stays in lockstep so the
 * visual frontend can stream derivations in real time.
 *
 * Architecture:
 *   Schema → Field classification → Role permission matrix → Payload derivation → Violation detection
 */

// ============================================================
// 1. PERMISSION GRANULARITY
// ============================================================

/** CRUD permission tiers. Ordered — higher implies lower. */
export type Permission = 'none' | 'read' | 'create' | 'update';

/** Numeric rank for comparison operations in the runtime mirror. */
export const PERMISSION_RANK: Record<Permission, number> = {
  none: 0,
  read: 1,
  create: 2,
  update: 3,
};

// ============================================================
// 2. MASTER SYSTEM SCHEMA
// ============================================================

/** Sensitivity classification — drives visual indicators & compliance weight. */
export type FieldSensitivity = 'public' | 'internal' | 'confidential' | 'restricted';

/** A single field descriptor in the schema. */
export interface FieldDescriptor {
  key: string;
  label: string;
  type: string;
  sensitivity: FieldSensitivity;
  description: string;
}

/** The master record schema — single source of truth for all entities. */
export interface EntitySchema {
  name: string;
  fields: FieldDescriptor[];
}

export const EmployeeSchema: EntitySchema = {
  name: 'EmployeeRecord',
  fields: [
    { key: 'id',                  label: 'ID',                 type: 'string',   sensitivity: 'public',        description: 'Unique identifier (UUID v7)' },
    { key: 'email',               label: 'Email',              type: 'string',   sensitivity: 'internal',      description: 'Corporate email address' },
    { key: 'fullName',            label: 'Full Name',          type: 'string',   sensitivity: 'internal',      description: 'Legal full name' },
    { key: 'department',          label: 'Department',         type: 'string',   sensitivity: 'public',        description: 'Organizational unit' },
    { key: 'salary',              label: 'Salary',             type: 'number',   sensitivity: 'restricted',    description: 'Annual base compensation' },
    { key: 'performanceReview',   label: 'Review',             type: 'string',   sensitivity: 'confidential',  description: 'Quarterly performance evaluation' },
    { key: 'ssn',                 label: 'SSN',                type: 'string',   sensitivity: 'restricted',    description: 'Social Security Number (PII)' },
    { key: 'homeAddress',         label: 'Address',            type: 'string',   sensitivity: 'confidential',  description: 'Residential address (PII)' },
  ],
};

// ============================================================
// 3. ROLE DEFINITIONS
// ============================================================

export type Role = 'Employee' | 'Support' | 'Manager' | 'HR' | 'Admin';

export interface RoleDescriptor {
  name: Role;
  tier: number;
  color: string;
  description: string;
}

export const ROLES: RoleDescriptor[] = [
  { name: 'Employee', tier: 0, color: '#94a3b8', description: 'Read-only self' },
  { name: 'Support',  tier: 1, color: '#38bdf8', description: 'Customer-facing read' },
  { name: 'Manager',  tier: 2, color: '#a78bfa', description: 'Team oversight' },
  { name: 'HR',       tier: 3, color: '#f472b6', description: 'Personnel records' },
  { name: 'Admin',    tier: 4, color: '#34d399', description: 'Full system access' },
];

// ============================================================
// 4. GOVERNANCE MATRIX (the policy source of truth)
// ============================================================

export type PermissionMatrix = Record<Role, Record<string, Permission>>;

/**
 * The authoritative governance policy.
 * Each role × field → maximum permission tier.
 * This is the single source of truth the entire UI derives from.
 */
export const GOVERNANCE_MATRIX: PermissionMatrix = {
  Employee: {
    id: 'read', email: 'read', fullName: 'read', department: 'read',
    salary: 'none', performanceReview: 'none', ssn: 'none', homeAddress: 'read',
  },
  Support: {
    id: 'read', email: 'read', fullName: 'read', department: 'read',
    salary: 'none', performanceReview: 'none', ssn: 'none', homeAddress: 'none',
  },
  Manager: {
    id: 'read', email: 'update', fullName: 'update', department: 'update',
    salary: 'read', performanceReview: 'update', ssn: 'none', homeAddress: 'read',
  },
  HR: {
    id: 'read', email: 'update', fullName: 'update', department: 'update',
    salary: 'update', performanceReview: 'read', ssn: 'read', homeAddress: 'update',
  },
  Admin: {
    id: 'update', email: 'update', fullName: 'update', department: 'update',
    salary: 'update', performanceReview: 'update', ssn: 'update', homeAddress: 'update',
  },
};

// ============================================================
// 5. TYPE-LEVEL ENGINE (compile-time derivations)
// ============================================================

/**
 * "At least" permission ordering, expressed purely in type space.
 *
 * Since TS conditional types cannot compare numbers with `>=`,
 * we enumerate which tiers satisfy a minimum. `AtLeast<P, 'create'>`
 * is true when P is 'create' or 'update'.
 */
type AtLeast<P extends Permission, Min extends Permission> =
  Min extends 'read'
    ? P extends 'read' | 'create' | 'update' ? true : false
    : Min extends 'create'
      ? P extends 'create' | 'update' ? true : false
      : Min extends 'update'
        ? P extends 'update' ? true : false
        : never;

/**
 * Core derivation: given a role's permission record and a minimum tier,
 * return the union of field keys whose permission meets the threshold.
 *
 *   1. Mapped type visits each field K.
 *   2. AtLeast<rolePerms[K], Min> keeps K, else maps to `never`.
 *   3. Indexing with `keyof RolePerms` flattens to the surviving union.
 */
export type FieldsWithPermission<
  RolePerms extends Record<string, Permission>,
  Min extends Permission,
> = {
  [K in keyof RolePerms]: RolePerms[K] extends Permission
    ? AtLeast<RolePerms[K], Min> extends true
      ? K
      : never
    : never;
}[keyof RolePerms];

/** Fields readable by a role under the governance matrix. */
export type ReadableFields<Role extends string> = Role extends keyof PermissionMatrix
  ? FieldsWithPermission<PermissionMatrix[Role], 'read'>
  : never;

/** Fields a role may include in a Create payload. */
export type CreatableFields<Role extends string> = Role extends keyof PermissionMatrix
  ? FieldsWithPermission<PermissionMatrix[Role], 'create'>
  : never;

/** Fields a role may include in an Update payload. */
export type UpdatableFields<Role extends string> = Role extends keyof PermissionMatrix
  ? FieldsWithPermission<PermissionMatrix[Role], 'update'>
  : never;

/** Safe Create payload — optional fields the role may write. */
export type SafeCreatePayload<Role extends string> = {
  [K in CreatableFields<Role>]?: string | number;
};

/** Safe Update payload — optional fields the role may mutate. */
export type SafeUpdatePayload<Role extends string> = {
  [K in UpdatableFields<Role>]?: string | number;
};

// ============================================================
// 6. RUNTIME MIRROR (stays in lockstep with type engine)
// ============================================================

export interface PermissionCheck {
  allowed: boolean;
  required: Permission;
  actual: Permission;
  rank: number;
  requiredRank: number;
}

export interface Violation {
  field: string;
  role: Role;
  attempted: Permission;
  granted: Permission;
  severity: 'critical' | 'warning';
  message: string;
}

export interface PolicyReport {
  role: Role;
  entity: string;
  readable: string[];
  creatable: string[];
  updatable: string[];
  forbidden: string[];
  violations: Violation[];
  complianceScore: number; // 0–100
}

/**
 * Runtime permission check — mirrors the type-level logic above.
 *
 * Accepts a live matrix so the check reflects the *current* editable policy,
 * not the static default. When omitted, falls back to GOVERNANCE_MATRIX.
 */
export function checkPermission(
  role: Role,
  field: string,
  required: Permission,
  matrix: PermissionMatrix = GOVERNANCE_MATRIX,
): PermissionCheck {
  const granted = matrix[role]?.[field] ?? 'none';
  const rank = PERMISSION_RANK[granted];
  const requiredRank = PERMISSION_RANK[required];
  return {
    allowed: rank >= requiredRank,
    required,
    actual: granted,
    rank,
    requiredRank,
  };
}

/** Get all fields at or above a permission tier for a role. */
export function getFieldsWithPermission(
  role: Role,
  min: Permission,
  matrix: PermissionMatrix = GOVERNANCE_MATRIX,
): string[] {
  const minRank = PERMISSION_RANK[min];
  return EmployeeSchema.fields
    .filter((f) => PERMISSION_RANK[matrix[role][f.key] ?? 'none'] >= minRank)
    .map((f) => f.key);
}

/** Evaluate a simulated payload against the policy, returning violations. */
export function evaluatePayload(
  role: Role,
  operation: 'create' | 'update',
  payload: Record<string, unknown>,
  matrix: PermissionMatrix = GOVERNANCE_MATRIX,
): Violation[] {
  const required: Permission = operation === 'create' ? 'create' : 'update';
  const violations: Violation[] = [];

  for (const field of Object.keys(payload)) {
    const check = checkPermission(role, field, required, matrix);
    if (!check.allowed) {
      const descriptor = EmployeeSchema.fields.find((f) => f.key === field);
      const severity =
        descriptor?.sensitivity === 'restricted' ? 'critical' : 'warning';
      violations.push({
        field,
        role,
        attempted: required,
        granted: check.actual,
        severity,
        message: `Role "${role}" has "${check.actual}" on \`${field}\` but "${required}" is required.`,
      });
    }
  }

  return violations;
}

/** Generate a full policy report for a role. */
export function generateReport(
  role: Role,
  matrix: PermissionMatrix = GOVERNANCE_MATRIX,
): PolicyReport {
  const readable = getFieldsWithPermission(role, 'read', matrix);
  const creatable = getFieldsWithPermission(role, 'create', matrix);
  const updatable = getFieldsWithPermission(role, 'update', matrix);
  const forbidden = EmployeeSchema.fields
    .filter((f) => !readable.includes(f.key))
    .map((f) => f.key);

  // Compliance score: weighted by sensitivity of accessible fields.
  const totalWeight = EmployeeSchema.fields.reduce((sum, f) => {
    const w =
      f.sensitivity === 'restricted' ? 4 :
      f.sensitivity === 'confidential' ? 3 :
      f.sensitivity === 'internal' ? 2 : 1;
    return sum + w;
  }, 0);

  const accessibleWeight = readable.reduce((sum, key) => {
    const f = EmployeeSchema.fields.find((x) => x.key === key);
    if (!f) return sum;
    const w =
      f.sensitivity === 'restricted' ? 4 :
      f.sensitivity === 'confidential' ? 3 :
      f.sensitivity === 'internal' ? 2 : 1;
    return sum + w;
  }, 0);

  const complianceScore = Math.round((accessibleWeight / totalWeight) * 100);

  return {
    role,
    entity: EmployeeSchema.name,
    readable,
    creatable,
    updatable,
    forbidden,
    violations: [],
    complianceScore,
  };
}

// ============================================================
// 7. TYPE EXPORT GENERATOR (produces .d.ts declaration strings)
// ============================================================

export function generateTypeExport(
  role: Role,
  matrix: PermissionMatrix = GOVERNANCE_MATRIX,
): string {
  const creatable = getFieldsWithPermission(role, 'create', matrix);
  const updatable = getFieldsWithPermission(role, 'update', matrix);

  const createFields = creatable
    .map((k) => {
      const f = EmployeeSchema.fields.find((x) => x.key === k);
      return `  ${k}?: ${f?.type ?? 'unknown'};`;
    })
    .join('\n');

  const updateFields = updatable
    .map((k) => {
      const f = EmployeeSchema.fields.find((x) => x.key === k);
      return `  ${k}?: ${f?.type ?? 'unknown'};`;
    })
    .join('\n');

  return `// Auto-generated by GuardType Engine — DO NOT EDIT
// Role: ${role} | Entity: EmployeeRecord | ${new Date().toISOString()}

export interface SafeCreatePayload_${role} {
${createFields}
}

export interface SafeUpdatePayload_${role} {
${updateFields}
}

export type AllowedReadFields_${role} = ${
    getFieldsWithPermission(role, 'read', matrix).map((k) => `'${k}'`).join(' | ') || 'never'
  };`;
}
