'use client';

import { useState, useMemo, useEffect } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertModal } from '@/components/modal/alert-modal';
import { CreateRoleDialog } from './create-role-dialog';
import { IUserRolesResponse } from '@/interfaces/roles';
import { rolesService } from '@/services/roles';
import { useQuery } from '@tanstack/react-query';
import { usePermissionsStore } from '@/store/permissionsStore';
import {
  ValidModules,
  ValidActions,
  getModuleActions,
  modulesPermissions
} from '@/constants/permissions';
import {
  MODULES_TRANSLATIONS,
  ACTIONS_TRANSLATIONS
} from '@/constants/permissions-translations';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Shield,
  ShieldCheck,
  Search,
  Save,
  Trash2,
  Loader2,
  CheckCircle2,
  Check,
  Plus
} from 'lucide-react';

export default function RolesView() {
  const {
    data: roles,
    isLoading,
    refetch,
    isFetching
  } = useQuery({
    queryKey: ['roles'],
    queryFn: () => rolesService.getRoles()
  });

  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [permissions, setPermissions] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [searchRole, setSearchRole] = useState('');
  const [searchModule, setSearchModule] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const { permissions: permissionsStore } = usePermissionsStore();
  const canCreateRole = permissionsStore?.[ValidModules.ROLES]?.includes(
    ValidActions.CREATE
  );
  const canUpdateRole = permissionsStore?.[ValidModules.ROLES]?.includes(
    ValidActions.UPDATE
  );
  const canDeleteRole = permissionsStore?.[ValidModules.ROLES]?.includes(
    ValidActions.DELETE
  );

  // Auto-select first role once data is loaded if none is selected
  useEffect(() => {
    if (roles && roles.length > 0 && !selectedRoleId) {
      setSelectedRoleId(roles[0].roleId);
    }
  }, [roles, selectedRoleId]);

  // Find the selected role
  const selectedRole = useMemo(
    () =>
      roles?.find((role: IUserRolesResponse) => role.roleId === selectedRoleId),
    [roles, selectedRoleId]
  );

  // When selected role changes, synchronize permissions state
  useEffect(() => {
    if (selectedRole) {
      setPermissions(selectedRole.permissions || {});
    }
  }, [selectedRole]);

  // Filter roles by search input
  const filteredRoles = useMemo(() => {
    if (!roles) return [];
    if (!searchRole.trim()) return roles;
    return roles.filter((role: IUserRolesResponse) =>
      role.name.toLowerCase().includes(searchRole.toLowerCase())
    );
  }, [roles, searchRole]);

  // Filter modules by search input
  const filteredModules = useMemo(() => {
    if (!searchModule.trim()) return modulesPermissions;
    const query = searchModule.toLowerCase();
    return modulesPermissions.filter((m) => {
      const label = (MODULES_TRANSLATIONS[m.module] || m.label).toLowerCase();
      return label.includes(query) || m.module.toLowerCase().includes(query);
    });
  }, [searchModule]);

  // Handle checking a single permission
  const handleCheck = (module: string, action: string, checked: boolean) => {
    setPermissions((prev) => {
      const current = prev[module] || [];
      let updated: string[];
      if (checked) {
        updated = Array.from(new Set([...current, action]));
      } else {
        updated = current.filter((a) => a !== action);
      }
      return { ...prev, [module]: updated };
    });
  };

  // Select all permissions for a module
  const handleSelectAllModule = (module: string, checked: boolean) => {
    setPermissions((prev) => {
      if (checked) {
        return { ...prev, [module]: getModuleActions(module) };
      } else {
        return { ...prev, [module]: [] };
      }
    });
  };

  // Check if all permissions for a module are active
  const isAllModuleSelected = (module: string) => {
    const moduleActions = getModuleActions(module);
    const selectedActions = permissions[module] || [];
    return (
      moduleActions.length > 0 &&
      moduleActions.every((action) => selectedActions.includes(action))
    );
  };

  // Global toggle all permissions
  const handleSelectAllGlobally = () => {
    const allPerms = Object.fromEntries(
      modulesPermissions.map((m) => [m.module, m.actions])
    );
    setPermissions(allPerms);
  };

  const handleClearAllGlobally = () => {
    const emptyPerms = Object.fromEntries(
      modulesPermissions.map((m) => [m.module, []])
    );
    setPermissions(emptyPerms);
  };

  // Count active permissions on selected role (only valid module actions)
  const activePermissionsCount = useMemo(() => {
    return modulesPermissions.reduce((acc, m) => {
      const selected = Array.isArray(permissions[m.module]) ? permissions[m.module] : [];
      return acc + m.actions.filter((action) => selected.includes(action)).length;
    }, 0);
  }, [permissions]);

  // Total possible permissions in the whole system
  const totalPossiblePermissions = useMemo(() => {
    return modulesPermissions.reduce(
      (acc, curr) => acc + curr.actions.length,
      0
    );
  }, []);

  // Save changes to current role
  const handleSave = async () => {
    if (!selectedRole) return;
    setSaving(true);

    const hasPerms = Object.values(permissions).some(
      (arr) => Array.isArray(arr) && arr.length > 0
    );
    if (!hasPerms) {
      toast.error('Debes seleccionar al menos un permiso');
      setSaving(false);
      return;
    }

    try {
      await rolesService.updateRolePermissions(
        selectedRole.roleId,
        permissions
      );
      toast.success('Permisos actualizados correctamente');
      await refetch();
    } catch (e: any) {
      toast.error(
        e?.response?.data?.message || 'Error al actualizar los permisos'
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete current role
  const handleDeleteRole = async () => {
    if (!selectedRole) return;
    setIsDeleting(true);
    try {
      await rolesService.deleteRole(selectedRole.roleId);
      toast.success('Rol eliminado correctamente');
      setDeleteModalOpen(false);
      setSelectedRoleId(null);
      await refetch();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Error al eliminar el rol');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <PageContainer scrollable>
      <div className='space-y-6'>
        {/* Header */}
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <Heading
            title='Roles y Permisos'
            description='Administración centralizada de roles de usuario y control de acceso basado en roles (RBAC) para cada módulo del sistema.'
          />
          {canCreateRole && (
            <Button
              onClick={() => setCreateDialogOpen(true)}
              className='shrink-0'
            >
              <Plus className='mr-2 h-4 w-4' />
              Nuevo Rol
            </Button>
          )}
        </div>
        <Separator />

        {/* Flat Typographic KPI Summary Strip */}
        <div className='grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x rounded-xl border bg-card overflow-hidden'>
          <div className='p-4 sm:p-5 space-y-1'>
            <span className='text-xs font-medium text-muted-foreground'>
              Roles Registrados
            </span>
            {isLoading ? (
              <Skeleton className='h-7 w-16 mt-1' />
            ) : (
              <p className='text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-foreground'>
                {roles?.length ?? 0}
              </p>
            )}
            <p className='text-xs text-muted-foreground'>
              Perfiles de autorización
            </p>
          </div>

          <div className='p-4 sm:p-5 border-l lg:border-l-0 space-y-1'>
            <span className='text-xs font-medium text-muted-foreground'>
              Módulos del Sistema
            </span>
            <p className='text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-foreground'>
              {modulesPermissions.length}
            </p>
            <p className='text-xs text-muted-foreground'>
              Módulos parametrizados
            </p>
          </div>

          <div className='p-4 sm:p-5 space-y-1'>
            <span className='text-xs font-medium text-muted-foreground'>
              Permisos Asignados
            </span>
            {isLoading ? (
              <Skeleton className='h-7 w-20 mt-1' />
            ) : (
              <p className='text-lg sm:text-2xl font-bold tracking-tight tabular-nums text-foreground'>
                {activePermissionsCount}{' '}
                <span className='text-xs font-normal text-muted-foreground'>
                  / {totalPossiblePermissions}
                </span>
              </p>
            )}
            <p className='text-xs text-muted-foreground truncate'>
              {selectedRole ? `En rol: ${selectedRole.name}` : 'Selecciona un rol'}
            </p>
          </div>

          <div className='p-4 sm:p-5 border-l lg:border-l-0 space-y-1'>
            <span className='text-xs font-medium text-muted-foreground'>
              Control de Acceso
            </span>
            <div className='flex items-center gap-2 pt-0.5'>
              <span className='h-2 w-2 rounded-full bg-emerald-500 shrink-0' />
              <span className='text-lg sm:text-xl font-bold tracking-tight text-foreground'>
                RBAC Activo
              </span>
            </div>
            <p className='text-xs text-muted-foreground'>
              Seguridad granular por acción
            </p>
          </div>
        </div>

        {/* Mobile Role Selector (< lg) */}
        <div className='lg:hidden space-y-2'>
          <label className='text-xs font-medium text-muted-foreground'>
            Rol seleccionado
          </label>
          {isLoading ? (
            <Skeleton className='h-10 w-full rounded-lg' />
          ) : (
            <Select
              value={selectedRoleId ?? undefined}
              onValueChange={(value) => setSelectedRoleId(value)}
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder='Selecciona un rol...' />
              </SelectTrigger>
              <SelectContent>
                {roles?.map((role: IUserRolesResponse) => {
                  const rolePermCount = Object.values(role.permissions || {}).reduce(
                    (acc, curr) => acc + (Array.isArray(curr) ? curr.length : 0),
                    0
                  );
                  return (
                    <SelectItem key={role.roleId} value={role.roleId}>
                      {role.name} ({rolePermCount} permisos)
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          )}
        </div>

        {/* Master-Detail 2-Column Interface */}
        <div className='grid grid-cols-1 gap-6 lg:grid-cols-12 items-start'>
          {/* Left Column: Roles List Sidebar (3 cols, desktop only) */}
          <Card className='hidden lg:block lg:col-span-3 overflow-hidden'>
            <CardHeader className='p-4 pb-3 border-b'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <ShieldCheck className='h-4 w-4 text-muted-foreground' />
                  <CardTitle className='text-sm font-semibold'>
                    Roles
                  </CardTitle>
                </div>
                <Badge variant='secondary' className='text-xs tabular-nums'>
                  {filteredRoles.length}
                </Badge>
              </div>
              <div className='relative mt-2.5'>
                <Search className='absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground' />
                <Input
                  placeholder='Buscar rol...'
                  value={searchRole}
                  onChange={(e) => setSearchRole(e.target.value)}
                  className='pl-8 h-8 text-xs'
                />
              </div>
            </CardHeader>

            <CardContent className='p-2 space-y-1'>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className='h-11 w-full rounded-lg' />
                ))
              ) : filteredRoles.length === 0 ? (
                <div className='p-6 text-center text-xs text-muted-foreground'>
                  No se encontraron roles.
                </div>
              ) : (
                filteredRoles.map((role: IUserRolesResponse) => {
                  const isSelected = role.roleId === selectedRoleId;
                  const rolePermCount = Object.values(role.permissions || {}).reduce(
                    (acc, curr) => acc + (Array.isArray(curr) ? curr.length : 0),
                    0
                  );

                  return (
                    <button
                      key={role.roleId}
                      type='button'
                      onClick={() => setSelectedRoleId(role.roleId)}
                      className={`w-full text-left flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-primary/10 text-primary font-semibold'
                          : 'hover:bg-muted/60 text-foreground'
                      }`}
                    >
                      <div className='min-w-0'>
                        <p className='text-sm leading-tight truncate'>
                          {role.name}
                        </p>
                        <p className='text-[11px] text-muted-foreground tabular-nums mt-0.5'>
                          {rolePermCount} permisos
                        </p>
                      </div>
                      {isSelected && (
                        <Check className='h-4 w-4 text-primary shrink-0 ml-2' />
                      )}
                    </button>
                  );
                })
              )}

              {canCreateRole && (
                <div className='pt-2 mt-2 border-t'>
                  <Button
                    variant='ghost'
                    size='sm'
                    onClick={() => setCreateDialogOpen(true)}
                    className='w-full justify-start text-xs text-muted-foreground hover:text-foreground'
                  >
                    <Plus className='mr-1.5 h-3.5 w-3.5' />
                    Crear Nuevo Rol
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Right Column: Permissions Matrix for Selected Role (9 cols on desktop) */}
          <Card className='lg:col-span-9 overflow-hidden'>
            {selectedRole ? (
              <>
                <CardHeader className='p-4 sm:px-6 border-b space-y-3'>
                  <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                    <div className='space-y-0.5'>
                      <div className='flex items-center gap-2 flex-wrap'>
                        <CardTitle className='text-lg font-semibold tracking-tight'>
                          {selectedRole.name}
                        </CardTitle>
                        <Badge variant='outline' className='text-[11px] font-mono tabular-nums'>
                          {activePermissionsCount} / {totalPossiblePermissions}
                        </Badge>
                      </div>
                      <CardDescription className='text-xs text-muted-foreground'>
                        Configura las acciones y accesos permitidos para este rol.
                      </CardDescription>
                    </div>

                    {/* Bulk Select Actions */}
                    <div className='flex flex-wrap items-center gap-2'>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={handleSelectAllGlobally}
                        disabled={!canUpdateRole}
                        className='h-8 text-xs flex-1 sm:flex-none'
                      >
                        <CheckCircle2 className='mr-1.5 h-3.5 w-3.5 text-emerald-500' />
                        Marcar todos
                      </Button>
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={handleClearAllGlobally}
                        disabled={!canUpdateRole}
                        className='h-8 text-xs text-muted-foreground flex-1 sm:flex-none'
                      >
                        Desmarcar
                      </Button>
                    </div>
                  </div>

                  {/* Module Filter Input */}
                  <div className='relative max-w-xs'>
                    <Search className='absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground' />
                    <Input
                      placeholder='Filtrar módulo...'
                      value={searchModule}
                      onChange={(e) => setSearchModule(e.target.value)}
                      className='pl-8 h-8 text-xs'
                    />
                  </div>
                </CardHeader>

                <CardContent className='p-0'>
                  {/* Flat Divide-Y Module Permission Rows */}
                  {filteredModules.length === 0 ? (
                    <div className='p-8 text-center text-xs text-muted-foreground'>
                      No se encontraron módulos que coincidan con &quot;{searchModule}&quot;.
                    </div>
                  ) : (
                    <div className='divide-y'>
                      {filteredModules.map((moduleConfig) => {
                        const moduleName =
                          MODULES_TRANSLATIONS[moduleConfig.module] ||
                          moduleConfig.label;
                        const isAllSelected = isAllModuleSelected(
                          moduleConfig.module
                        );
                        const actions = getModuleActions(moduleConfig.module);
                        const selectedInModule = Array.isArray(permissions[moduleConfig.module])
                          ? permissions[moduleConfig.module]
                          : [];
                        const activeInModuleCount = actions.filter((action) =>
                          selectedInModule.includes(action)
                        ).length;

                        return (
                          <div
                            key={moduleConfig.module}
                            className='p-4 sm:px-6 flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-6 hover:bg-muted/20 transition-colors'
                          >
                            {/* Module Header + Select All */}
                            <div className='lg:w-48 shrink-0 flex items-center justify-between lg:flex-col lg:items-start lg:gap-1.5'>
                              <div className='flex items-center gap-2'>
                                <span className='font-semibold text-sm text-foreground'>
                                  {moduleName}
                                </span>
                                <Badge
                                  variant={
                                    activeInModuleCount === actions.length &&
                                    actions.length > 0
                                      ? 'default'
                                      : 'secondary'
                                  }
                                  className='text-[10px] py-0 tabular-nums'
                                >
                                  {activeInModuleCount}/{actions.length}
                                </Badge>
                              </div>
                              {canUpdateRole && (
                                <label
                                  htmlFor={`select-all-${moduleConfig.module}`}
                                  className='flex items-center gap-1.5 cursor-pointer text-xs text-muted-foreground hover:text-foreground select-none'
                                >
                                  <Checkbox
                                    id={`select-all-${moduleConfig.module}`}
                                    checked={isAllSelected}
                                    onCheckedChange={(checked) =>
                                      handleSelectAllModule(
                                        moduleConfig.module,
                                        Boolean(checked)
                                      )
                                    }
                                  />
                                  <span>Todo el módulo</span>
                                </label>
                              )}
                            </div>

                            {/* Uniform Grid of Permission Toggles */}
                            <div className='flex-1 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2'>
                              {actions.map((action) => {
                                const isChecked =
                                  selectedInModule.includes(action);
                                const actionLabel =
                                  ACTIONS_TRANSLATIONS[action] || action;
                                const checkboxId = `perm-${moduleConfig.module}-${action}`;

                                return (
                                  <label
                                    key={action}
                                    htmlFor={checkboxId}
                                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer select-none ${
                                      isChecked
                                        ? 'border-primary/40 bg-primary/10 text-foreground font-medium'
                                        : 'border-border bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                                    } ${!canUpdateRole ? 'opacity-60 cursor-not-allowed' : ''}`}
                                  >
                                    <Checkbox
                                      id={checkboxId}
                                      checked={isChecked}
                                      disabled={!canUpdateRole}
                                      onCheckedChange={(checked) =>
                                        handleCheck(
                                          moduleConfig.module,
                                          action,
                                          Boolean(checked)
                                        )
                                      }
                                    />
                                    <span className='capitalize truncate'>
                                      {actionLabel}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Sticky Actions Footer */}
                  <div className='sticky bottom-0 flex flex-col-reverse sm:flex-row gap-2 sm:items-center sm:justify-between border-t bg-background/95 backdrop-blur-sm p-4 sm:px-6'>
                    <div>
                      {canDeleteRole && (
                        <Button
                          type='button'
                          variant='outline'
                          size='sm'
                          onClick={() => setDeleteModalOpen(true)}
                          className='w-full sm:w-auto text-destructive hover:bg-destructive/10 hover:text-destructive'
                        >
                          <Trash2 className='mr-1.5 h-3.5 w-3.5' />
                          Eliminar Rol
                        </Button>
                      )}
                    </div>
                    {canUpdateRole && (
                      <Button
                        type='button'
                        size='sm'
                        onClick={handleSave}
                        disabled={saving}
                        className='w-full sm:w-auto'
                      >
                        {saving ? (
                          <Loader2 className='mr-2 size-4 animate-spin' />
                        ) : (
                          <Save className='mr-2 size-4' />
                        )}
                        Guardar Cambios
                      </Button>
                    )}
                  </div>
                </CardContent>
              </>
            ) : (
              <CardContent className='flex min-h-[400px] flex-col items-center justify-center p-8 text-center'>
                <Shield className='h-12 w-12 text-muted-foreground/40 mb-3' />
                <p className='text-base font-semibold'>Ningún rol seleccionado</p>
                <p className='text-xs text-muted-foreground max-w-sm mt-1'>
                  Selecciona un rol del menú lateral para consultar o editar sus permisos.
                </p>
              </CardContent>
            )}
          </Card>
        </div>
      </div>

      {/* Create Role Modal */}
      {canCreateRole && (
        <CreateRoleDialog
          open={createDialogOpen}
          onOpenChange={setCreateDialogOpen}
          onRoleCreated={(newRoleId) => {
            refetch();
            if (newRoleId) {
              setSelectedRoleId(newRoleId);
            }
          }}
        />
      )}

      {/* Delete Confirmation Alert Modal */}
      <AlertModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleDeleteRole}
        loading={isDeleting}
        confirmText='Eliminar Rol'
        cancelText='Cancelar'
        title={`¿Eliminar el rol "${selectedRole?.name}"?`}
        description='Esta acción no se puede deshacer y revocará todos los permisos asignados a este rol.'
      />
    </PageContainer>
  );
}
