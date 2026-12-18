'use client';

import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import MembersDataTable from '@/components/dashboard/members/members-datatable';
import MemberCreateForm from '@/components/dashboard/members/member-create-form';
import { ValidActions, ValidModules } from '@/constants/permissions';
import { usePermissionsStore } from '@/store/permissionsStore';
import { Plus } from 'lucide-react';

export default function MembersDashboardView() {
  const [createOpen, setCreateOpen] = useState(false);
  const queryClient = useQueryClient();
  const { permissions } = usePermissionsStore();
  const canCreateMember = permissions?.[ValidModules.MEMBERS]?.includes(
    ValidActions.CREATE
  );

  return (
    <PageContainer>
      <div className='space-y-6'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <Heading
            title='Comuneros'
            description='Administra el padrón de comuneros, requisitos y estado de cuotas.'
          />
          {canCreateMember && (
            <Button
              onClick={() => setCreateOpen(true)}
              className='w-full sm:w-auto shrink-0'
            >
              <Plus className='mr-2 h-4 w-4' />
              Nuevo comunero
            </Button>
          )}
        </div>
        <Separator />

        <div className='w-full overflow-hidden'>
          <MembersDataTable />
        </div>
      </div>

      {canCreateMember && (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className='sm:max-w-xl p-0 overflow-hidden'>
            <DialogHeader className='border-b bg-muted/20 px-6 py-4 pr-10 text-left'>
              <DialogTitle className='text-lg font-semibold tracking-tight'>
                Registrar Comunero
              </DialogTitle>
              <DialogDescription className='text-xs text-muted-foreground'>
                Selecciona una persona que cumpla con los requisitos y asigna su número de casa si aplica.
              </DialogDescription>
            </DialogHeader>
            <div className='p-6 pt-4'>
              <MemberCreateForm
                onSuccess={() => {
                  setCreateOpen(false);
                  queryClient.invalidateQueries({ queryKey: ['members'] });
                }}
                onCancel={() => setCreateOpen(false)}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </PageContainer>
  );
}
