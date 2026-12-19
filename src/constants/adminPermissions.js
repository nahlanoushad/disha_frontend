/**
 * Centralized Admin RBAC module permissions and sidebar configuration.
 * Backend remains the source of truth; frontend uses this for UX gating.
 */

export const ASSIGNABLE_MODULES = Object.freeze([
  { key: 'overview', label: 'Overview', description: 'Dashboard summary and analytics' },
  { key: 'colleges', label: 'Colleges', description: 'Manage verified colleges and profiles' },
  { key: 'categories', label: 'Categories', description: 'Manage academic stream categories' },
  { key: 'courses', label: 'Courses', description: 'Manage degree courses and pathways' },
  { key: 'entranceExams', label: 'Entrance Exams', description: 'Manage entrance exam schedules' },
  { key: 'students', label: 'Students', description: 'View and manage student accounts' },
  { key: 'notifications', label: 'Notifications', description: 'Manage student notification alerts' },
  { key: 'careerAssessment', label: 'Career Assessment', description: 'Manage RIASEC assessment questions' },
  { key: 'studentInquiries', label: 'Student Inquiries', description: 'Respond to student counseling inquiries' },
  { key: 'systemDiagnostics', label: 'System Diagnostics', description: 'View system health and diagnostics' }
]);

export const MODULE_PERMISSION_LABELS = Object.freeze({
  overview: 'Overview',
  colleges: 'Colleges',
  categories: 'Categories',
  courses: 'Courses',
  entranceExams: 'Entrance Exams',
  students: 'Students',
  notifications: 'Notifications',
  careerAssessment: 'Career Assessment',
  studentInquiries: 'Student Inquiries',
  systemDiagnostics: 'System Diagnostics',
  adminProfile: 'Admin Profile',
  adminManagement: 'Sub-Admin Management',
  auditLogs: 'Audit Logs'
});

export const CORE_SIDEBAR_ITEMS = Object.freeze([
  { id: 'overview', label: 'Overview', permission: 'overview' },
  { id: 'colleges', label: 'Colleges', permission: 'colleges' },
  { id: 'categories', label: 'Categories', permission: 'categories' },
  { id: 'courses', label: 'Courses', permission: 'courses' },
  { id: 'entranceExams', label: 'Entrance Exams', permission: 'entranceExams' },
  { id: 'students', label: 'Students', permission: 'students' },
  { id: 'notifications', label: 'Notifications', permission: 'notifications' },
  { id: 'careerAssessment', label: 'Career Assessment', permission: 'careerAssessment' },
  { id: 'inquiries', label: 'Student Inquiries', permission: 'studentInquiries' }
]);

export const SYSTEM_SIDEBAR_ITEMS = Object.freeze([
  { id: 'health', label: 'System Diagnostics', permission: 'systemDiagnostics' },
  { id: 'auditLogs', label: 'Audit Logs', permission: 'auditLogs', superAdminOnly: true },
  { id: 'profile', label: 'Admin Profile', permission: 'adminProfile' }
]);

export const ADMINISTRATION_SIDEBAR_ITEMS = Object.freeze([
  { id: 'adminManagement', label: 'Sub-Admin Management', permission: 'adminManagement' }
]);

export const TAB_TO_PERMISSION = Object.freeze({
  overview: 'overview',
  colleges: 'colleges',
  categories: 'categories',
  courses: 'courses',
  entranceExams: 'entranceExams',
  students: 'students',
  notifications: 'notifications',
  careerAssessment: 'careerAssessment',
  inquiries: 'studentInquiries',
  health: 'systemDiagnostics',
  profile: 'adminProfile',
  adminManagement: 'adminManagement',
  auditLogs: 'auditLogs'
});

export const isSuperAdminUser = (admin) => admin?.role === 'superadmin';

export const hasModulePermission = (admin, permissionKey) => {
  if (!admin) return false;
  if (admin.role === 'superadmin') return true;
  if (permissionKey === 'adminProfile') return true;
  if (permissionKey === 'adminManagement' || permissionKey === 'auditLogs') return false;
  return Array.isArray(admin.permissions) && admin.permissions.includes(permissionKey);
};

export const canAccessTab = (admin, tabId) => {
  const permissionKey = TAB_TO_PERMISSION[tabId];
  if (!permissionKey) return false;
  return hasModulePermission(admin, permissionKey);
};

export const getFirstPermittedTab = (admin) => {
  const allItems = [
    ...CORE_SIDEBAR_ITEMS,
    ...SYSTEM_SIDEBAR_ITEMS,
    ...ADMINISTRATION_SIDEBAR_ITEMS
  ];
  const firstMatch = allItems.find((item) => hasModulePermission(admin, item.permission));
  return firstMatch ? firstMatch.id : 'profile';
};
