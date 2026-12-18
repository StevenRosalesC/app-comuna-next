export enum ValidModules {
  PERSONS = 'persons',
  ADMIN = 'admin',
  DASHBOARD = 'dashboard',
  MEMBERS = 'members',
  NOTICES = 'notices',
  USERS = 'users',
  ROLES = 'roles',
  REQUIREMENTS = 'requirements',
  CASH_MANAGEMENT = 'cash-management',
  DOCUMENT_TYPES = 'document-types',
  ANALYTICS = 'analytics',
  REPORTS = 'reports',
  COLLECTIONS = 'collections',
  FUNDS = 'funds',
  LAND_PLOTS = 'land-plots',
}

export enum ValidActions {
  READ = 'read',
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  APPROVE_REQUIREMENTS = 'approve_requirements',
  GENERATE = 'generate',
  EXPORT = 'export',
  SCHEDULE = 'schedule',
  OPEN_CASH_REGISTER = 'open_cash_register',
  CLOSE_CASH_REGISTER = 'close_cash_register',
  VIEW_HISTORY = 'view_history',
  LIST_ALL = 'list_all',
  CREATE_REQUIREMENTS = 'create_requirements',
  UPDATE_REQUIREMENTS = 'update_requirements',
  DELETE_REQUIREMENTS = 'delete_requirements',
  CREATE_ANNUAL_FEE = 'create_annual_fee',
  UPDATE_ANNUAL_FEE = 'update_annual_fee',
  DELETE_ANNUAL_FEE = 'delete_annual_fee',
  CREATE_DOCUMENT_TYPE = 'create_document_type',
  UPDATE_DOCUMENT_TYPE = 'update_document_type',
  DELETE_DOCUMENT_TYPE = 'delete_document_type',
  CREATE_NEIGHBORHOOD = 'create_neighborhood',
  UPDATE_NEIGHBORHOOD = 'update_neighborhood',
  DELETE_NEIGHBORHOOD = 'delete_neighborhood',
  UPLOAD_DOCUMENTS = 'upload_documents',
  READ_DOCUMENTS = 'read_documents',
  READ_HISTORY_PAYMENTS = 'read_history_payments',
  CREATE_PAYMENT = 'create_payment',
  DELETE_PAYMENT = 'delete_payment',
  WAIVE_FEE = 'waive_fee',
  CREATE_INCOME = 'create_income',
  CREATE_EXPENSE = 'create_expense',
  READ_INCOME = 'read_income',
  READ_EXPENSE = 'read_expense',
  DELETE_INCOME = 'delete_income',
  DELETE_EXPENSE = 'delete_expense',
  CANCEL_INVOICE = 'cancel_invoice',
  FILTER = 'filter',
  VIEW_SUMMARY = 'view_summary',
  VIEW_DETAILS = 'view_details',
  GENERATE_REPORTS = 'generate_reports',
  EXPORT_REPORTS = 'export_reports',
  READ_REQUIREMENTS = 'read_requirements',
  READ_ANNUAL_FEE = 'read_annual_fee',
  READ_DOCUMENT_TYPE = 'read_document_type',
  READ_NEIGHBORHOOD = 'read_neighborhood',
  // Collections & Funds Actions
  CREATE_COLLECTION = 'create_collection',
  READ_COLLECTION = 'read_collection',
  UPDATE_COLLECTION = 'update_collection',
  CLOSE_COLLECTION = 'close_collection',
  PAY_CONTRIBUTION = 'pay_contribution',
  ANNOUNCE_CONTRIBUTION = 'announce_contribution',
  DELETE_COLLECTION = 'delete_collection',
  CREATE_FUND = 'create_fund',
  READ_FUND = 'read_fund',
  UPDATE_FUND = 'update_fund',
  CREATE_FUND_MOVEMENT = 'create_fund_movement',
  // Land Plots Actions
  READ_LAND_PLOT = 'read_land_plot',
  CREATE_LAND_PLOT = 'create_land_plot',
  UPDATE_LAND_PLOT = 'update_land_plot',
  DELETE_LAND_PLOT = 'delete_land_plot',
  EXPORT_LAND_PLOTS = 'export_land_plots',
}

export const modulesPermissions: ModulePermissionConfig[] = [
  {
    module: ValidModules.PERSONS,
    route: '/dashboard/persons',
    actions: [
      ValidActions.READ,
      ValidActions.UPDATE,
      ValidActions.DELETE,
      ValidActions.APPROVE_REQUIREMENTS,
      ValidActions.CREATE,
    ],
    label: 'Personas'
  },
  {
    module: ValidModules.ADMIN,
    route: '/dashboard/admin',
    actions: [
      ValidActions.READ,
      ValidActions.UPDATE,
      ValidActions.CREATE_REQUIREMENTS,
      ValidActions.UPDATE_REQUIREMENTS,
      ValidActions.DELETE_REQUIREMENTS,
      ValidActions.CREATE_ANNUAL_FEE,
      ValidActions.CREATE_DOCUMENT_TYPE,
      ValidActions.UPDATE_DOCUMENT_TYPE,
      ValidActions.DELETE_DOCUMENT_TYPE,
      ValidActions.CREATE_NEIGHBORHOOD,
      ValidActions.UPDATE_NEIGHBORHOOD,
      ValidActions.DELETE_NEIGHBORHOOD,
      ValidActions.READ_REQUIREMENTS,
      ValidActions.READ_ANNUAL_FEE,
      ValidActions.READ_DOCUMENT_TYPE,
      ValidActions.READ_NEIGHBORHOOD
    ],
    label: 'Administrador'
  },
  {
    module: ValidModules.DASHBOARD,
    route: '/dashboard/overview',
    actions: [ValidActions.READ],
    label: 'Dashboard'
  },
  {
    module: ValidModules.MEMBERS,
    route: '/dashboard/members',
    actions: [
      ValidActions.READ,
      ValidActions.UPDATE,
      ValidActions.DELETE,
      ValidActions.CREATE,
      ValidActions.APPROVE_REQUIREMENTS,
      ValidActions.LIST_ALL,
      ValidActions.UPLOAD_DOCUMENTS,
      ValidActions.READ_DOCUMENTS,
      ValidActions.READ_HISTORY_PAYMENTS,
      ValidActions.CREATE_PAYMENT,
      ValidActions.WAIVE_FEE
    ],
    label: 'Comuneros'
  },
  {
    module: ValidModules.NOTICES,
    route: '/dashboard/notices',
    actions: [
      ValidActions.READ,
      ValidActions.UPDATE,
      ValidActions.DELETE,
      ValidActions.CREATE,
    ],
    label: 'Noticias'
  },
  {
    module: ValidModules.USERS,
    route: '/dashboard/users',
    actions: [
      ValidActions.READ,
      ValidActions.CREATE,
      ValidActions.UPDATE,
      ValidActions.DELETE,
    ],
    label: 'Usuarios'
  },
  {
    module: ValidModules.ROLES,
    route: '/dashboard/roles',
    actions: [
      ValidActions.READ,
      ValidActions.CREATE,
      ValidActions.UPDATE,
      ValidActions.DELETE,
    ],
    label: 'Roles'
  },
  {
    module: ValidModules.CASH_MANAGEMENT,
    route: '/dashboard/cash-management',
    actions: [
      ValidActions.READ,
      ValidActions.UPDATE,
      ValidActions.OPEN_CASH_REGISTER,
      ValidActions.CLOSE_CASH_REGISTER,
      ValidActions.VIEW_HISTORY,
      ValidActions.DELETE_PAYMENT,
      ValidActions.CREATE_INCOME,
      ValidActions.CREATE_EXPENSE,
      ValidActions.READ_INCOME,
      ValidActions.READ_EXPENSE,
      ValidActions.DELETE_INCOME,
      ValidActions.DELETE_EXPENSE,
      ValidActions.CANCEL_INVOICE,
    ],
    label: 'Caja'
  },
  {
    module: ValidModules.COLLECTIONS,
    route: '/dashboard/collections',
    actions: [
      ValidActions.READ_COLLECTION,
      ValidActions.CREATE_COLLECTION,
      ValidActions.UPDATE_COLLECTION,
      ValidActions.PAY_CONTRIBUTION,
      ValidActions.ANNOUNCE_CONTRIBUTION,
      ValidActions.CLOSE_COLLECTION,
      ValidActions.DELETE_COLLECTION,
    ],
    label: 'Colectas Solidarias'
  },
  {
    module: ValidModules.FUNDS,
    route: '/dashboard/funds',
    actions: [
      ValidActions.READ_FUND,
      ValidActions.CREATE_FUND,
      ValidActions.UPDATE_FUND,
      ValidActions.CREATE_FUND_MOVEMENT,
    ],
    label: 'Fondos Comunitarios'
  },
  {
    module: ValidModules.LAND_PLOTS,
    route: '/dashboard/land-plots',
    actions: [
      ValidActions.READ_LAND_PLOT,
      ValidActions.CREATE_LAND_PLOT,
      ValidActions.UPDATE_LAND_PLOT,
      ValidActions.DELETE_LAND_PLOT,
      ValidActions.EXPORT_LAND_PLOTS,
    ],
    label: 'Terrenos'
  },
  {
    module: ValidModules.REPORTS,
    route: '/dashboard/reports',
    actions: [
      ValidActions.READ,
      ValidActions.GENERATE_REPORTS,
      ValidActions.EXPORT_REPORTS,
    ],
    label: 'Reportes'
  },
  {
    module: ValidModules.ANALYTICS,
    route: '/dashboard/analytics',
    actions: [
      ValidActions.READ,
      ValidActions.EXPORT,
      ValidActions.FILTER,
      ValidActions.VIEW_SUMMARY,
      ValidActions.VIEW_DETAILS,
      ValidActions.GENERATE_REPORTS,
    ],
    label: 'Analytics'
  }
];

export interface ModulePermission {
  module: ValidModules;
  actions: ValidActions[];
}

export interface ModulePermissionConfig {
  module: ValidModules;
  route: string;
  actions: ValidActions[];
  label: string;
}

export const validPermissions = [
  ValidModules.PERSONS,
  ValidModules.ADMIN,
  ValidModules.USERS,
  ValidModules.ROLES,
  ValidModules.REQUIREMENTS,
  ValidModules.DOCUMENT_TYPES,
  ValidModules.CASH_MANAGEMENT,
  ValidModules.COLLECTIONS,
  ValidModules.FUNDS,
  ValidModules.LAND_PLOTS,
  ValidModules.ANALYTICS
];

// Utility function to get available actions for a specific module
export const getModuleActions = (module: string): string[] => {
  const moduleConfig = modulesPermissions.find((m) => m.module === module);
  return moduleConfig?.actions || [];
};

// Utility function to get all available actions for all modules
export const getAllModuleActions = (): Record<string, string[]> => {
  return Object.fromEntries(
    modulesPermissions.map((m) => [m.module, m.actions])
  );
};
