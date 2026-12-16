'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { PiggyBank, Loader2, Sparkles } from 'lucide-react';
import { fundsService } from '@/services/funds';

interface CreateFundDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function CreateFundDialog({
  open,
  onOpenChange,
  onSuccess
}: CreateFundDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const resetForm = () => {
    setName('');
    setDescription('');
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      onOpenChange(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('El nombre del fondo es obligatorio');
      return;
    }

    setIsSubmitting(true);
    try {
      await fundsService.createFund({
        name: name.trim(),
        description: description.trim() || undefined
      });
      toast.success('Fondo comunitario creado exitosamente');
      handleClose();
      onSuccess?.();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || 'Error al crear el fondo comunitario'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='flex max-h-[92dvh] flex-col overflow-hidden rounded-xl p-0 sm:max-w-[480px]'>
        <div className='shrink-0 border-b bg-muted/20 px-5 py-4'>
          <DialogHeader className='flex flex-row items-center gap-3 space-y-0'>
            <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border bg-background text-foreground'>
              <PiggyBank className='h-5 w-5 text-primary' />
            </div>
            <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
              <DialogTitle className='text-base font-semibold tracking-tight'>
                Nuevo Fondo Comunitario
              </DialogTitle>
              <DialogDescription className='text-xs text-muted-foreground'>
                Crea un fondo comunal permanente para retenciones y presupuestos específicos.
              </DialogDescription>
            </div>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className='flex flex-1 flex-col overflow-hidden'>
          <div className='flex-1 space-y-4 overflow-y-auto p-5 text-sm'>
            <div className='space-y-1.5'>
              <Label htmlFor='fundName' className='font-semibold text-xs'>
                Nombre del Fondo <span className='text-destructive'>*</span>
              </Label>
              <Input
                id='fundName'
                placeholder='Ej: Fondo Común, Fondo de Agua Potable, Fondo Pro-Obras'
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                autoFocus
              />
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='fundDescription' className='font-semibold text-xs'>
                Descripción / Finalidad
              </Label>
              <Textarea
                id='fundDescription'
                placeholder='Ej: Destinado al mantenimiento de infraestructura y apoyo en emergencias comunales...'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                disabled={isSubmitting}
              />
            </div>
          </div>

          <DialogFooter className='mx-0 mb-0 shrink-0 flex-row items-center justify-end gap-2 border-t bg-muted/20 px-5 py-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={handleClose}
              disabled={isSubmitting}
              className='h-9 px-4'
            >
              Cancelar
            </Button>
            <Button
              type='submit'
              size='sm'
              className='h-9 px-4 font-semibold'
              disabled={isSubmitting || !name.trim()}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                  Creando...
                </>
              ) : (
                'Crear fondo'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
