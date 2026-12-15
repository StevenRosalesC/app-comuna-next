'use client';
import InsertPersonForm from '@/components/dashboard/persons/insertPersonForm';
import PersonsDataTable from '@/components/dashboard/persons/persons-datatable';
import PersonsActionsSection from '@/components/dashboard/persons/personsActionsSection';
import { usePermissionsStore } from '@/store/permissionsStore';
import { useNeighborhoodsStore } from '@/hooks/store/useNeighborhoodsStore';
import { useEffect, useState } from 'react';
import { ValidActions, ValidModules } from '@/constants/permissions';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { UserPlus } from 'lucide-react';

export default function PersonsDashboardView() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { permissions } = usePermissionsStore();
  const canCreatePerson = permissions?.[ValidModules.PERSONS]?.includes(
    ValidActions.CREATE
  );
  const neighborhoods = useNeighborhoodsStore((state) => state.neighborhoods);
  const isLoading = useNeighborhoodsStore((state) => state.isLoading);
  const fetchNeighborhoods = useNeighborhoodsStore((state) => state.fetchNeighborhoods);

  useEffect(() => {
    fetchNeighborhoods();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className='container mx-auto max-w-350 space-y-5 px-2 py-4 sm:px-4'>
      {/* Unified page header: title on the left, secondary + primary actions on the right */}
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <div className='space-y-0.5'>
          <h1 className='text-xl font-bold tracking-tight sm:text-2xl'>
            Personas
          </h1>
          <p className='text-xs text-muted-foreground sm:text-sm'>
            Padrón general de habitantes y registro de nuevos comuneros.
          </p>
        </div>

        <div className='flex items-center gap-2'>
          <PersonsActionsSection />
          {canCreatePerson && (
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button type='button' size='sm' className='h-9 gap-1.5'>
                  <UserPlus className='h-4 w-4' />
                  <span>Nueva persona</span>
                </Button>
              </DialogTrigger>
              <DialogContent className='max-h-[90dvh] overflow-y-auto sm:max-w-2xl'>
                <DialogHeader>
                  <DialogTitle>Registrar Nueva Persona</DialogTitle>
                  <DialogDescription>
                    Completa los datos de identidad y contacto para agregar una
                    persona al padrón.
                  </DialogDescription>
                </DialogHeader>
                <InsertPersonForm
                  neighborhoods={neighborhoods}
                  isLoading={isLoading}
                  onSuccess={() => setIsCreateOpen(false)}
                  onCancel={() => setIsCreateOpen(false)}
                />
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      <div className='w-full overflow-hidden'>
        <PersonsDataTable />
      </div>
    </div>
  );
}
