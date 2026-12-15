'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { Loader2, Printer } from 'lucide-react';
import { PersonsReport } from '../reports/persons';
import { toast } from 'sonner';

// Action button and confirmation dialog for generating the persons PDF list
export default function PersonsActionsSection() {
  const [open, setOpen] = useState(false);
  const [includeMembers, setIncludeMembers] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleListPersons = async () => {
    setIsGenerating(true);
    try {
      const pdf = await PersonsReport.listAllPersons(includeMembers);
      const blob = new Blob([pdf], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      toast.success('Reporte generado correctamente');
      window.open(url, '_blank');
      setOpen(false);
    } catch {
      toast.error('Error al generar el reporte');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type='button'
          variant='ghost'
          size='sm'
          className='h-9 gap-1.5 text-muted-foreground hover:text-foreground'
        >
          <Printer className='h-4 w-4' />
          <span className='hidden sm:inline'>Listar</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Generar listado de personas</AlertDialogTitle>
          <AlertDialogDescription>
            Configura qué personas deseas incluir en el reporte PDF antes de
            generarlo.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className='flex items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3'>
          <div className='space-y-0.5'>
            <Label
              htmlFor='include-members-toggle'
              className='cursor-pointer text-sm font-medium'
            >
              Incluir comuneros
            </Label>
            <p className='text-xs text-muted-foreground'>
              Si lo desactivas, se omitirán las personas que ya son comuneros.
            </p>
          </div>
          <Switch
            id='include-members-toggle'
            checked={includeMembers}
            onCheckedChange={setIncludeMembers}
            disabled={isGenerating}
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isGenerating}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleListPersons();
            }}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <>
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                Generando...
              </>
            ) : (
              <>
                <Printer className='mr-2 h-4 w-4' />
                Generar PDF
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
