'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cashRegisterService } from '@/services/cash-register';
import { toast } from 'sonner';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import {
  DollarSign,
  Loader2,
  LockOpen,
  ShieldAlert
} from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const getDefaultCashRegisterName = () => {
  return `Caja ${format(new Date(), 'dd/MM/yyyy HH:mm', { locale: es })}`;
};

const formSchema = z.object({
  cashRegisterName: z.string().optional(),
  initialAmount: z.number().min(0, 'El monto inicial no puede ser negativo.'),
  notes: z.string().optional()
});

type FormValues = z.infer<typeof formSchema>;

const QUICK_AMOUNTS = [0, 20, 50, 100];

export default function OpenCashRegister({
  canOpenCashRegister = false,
  onSuccess
}: {
  canOpenCashRegister?: boolean;
  onSuccess?: () => void;
}) {
  const queryClient = useQueryClient();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      cashRegisterName: getDefaultCashRegisterName(),
      initialAmount: 0,
      notes: ''
    }
  });

  const openRegisterMutation = useMutation({
    mutationFn: (values: FormValues) =>
      cashRegisterService.openRegister({
        ...values,
        cashRegisterName:
          values.cashRegisterName?.trim() || getDefaultCashRegisterName()
      }),
    onSuccess: () => {
      toast.success('Caja abierta y sesión de cobros iniciada correctamente.');
      queryClient.invalidateQueries({ queryKey: ['activeCashRegister'] });
      form.reset({
        cashRegisterName: getDefaultCashRegisterName(),
        initialAmount: 0,
        notes: ''
      });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Error al abrir la caja.');
    }
  });

  const onSubmit = (values: FormValues) => {
    openRegisterMutation.mutate(values);
  };

  if (!canOpenCashRegister) {
    return (
      <Card className='max-w-xl border-destructive/30 bg-destructive/5 shadow-none'>
        <CardHeader>
          <div className='flex items-center gap-3'>
            <ShieldAlert className='h-5 w-5 shrink-0 text-destructive' />
            <div>
              <CardTitle className='text-base text-destructive'>
                Acceso Denegado
              </CardTitle>
              <CardDescription className='text-xs'>
                No tienes privilegios para abrir una nueva sesión de caja.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className='text-xs text-muted-foreground'>
            Contacta a un administrador con rol autorizado para proceder con la
            apertura.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className='w-full border bg-card shadow-none'>
      <CardHeader className='border-b px-4 py-3.5 sm:px-6'>
        <CardTitle className='text-base font-semibold'>
          Apertura de Caja
        </CardTitle>
        <CardDescription className='text-xs'>
          Inicia una nueva jornada para habilitar el registro de cobros y movimientos.
        </CardDescription>
      </CardHeader>

      <CardContent className='p-4 sm:p-5'>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
              {/* Cash Register Name */}
              <FormField
                control={form.control}
                name='cashRegisterName'
                render={({ field }) => (
                  <FormItem className='space-y-1.5'>
                    <FormLabel className='text-xs font-medium text-foreground'>
                      Nombre / Identificador (opcional)
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder='Ej: Caja 22/08/2026 15:45'
                        className='h-10 w-full text-sm'
                        value={field.value ?? ''}
                        onChange={field.onChange}
                        disabled={openRegisterMutation.isPending}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Initial Amount */}
              <FormField
                control={form.control}
                name='initialAmount'
                render={({ field }) => (
                  <FormItem className='space-y-1.5'>
                    <FormLabel className='text-xs font-medium text-foreground'>
                      Monto inicial ($) <span className='text-destructive'>*</span>
                    </FormLabel>
                    <FormControl>
                      <div className='relative'>
                        <DollarSign className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                        <Input
                          type='number'
                          step='0.01'
                          min='0'
                          placeholder='0.00'
                          className='h-10 w-full pl-8 text-base font-semibold tabular-nums'
                          autoFocus
                          value={field.value !== undefined ? field.value : ''}
                          onChange={(e) =>
                            field.onChange(parseFloat(e.target.value) || 0)
                          }
                          disabled={openRegisterMutation.isPending}
                        />
                      </div>
                    </FormControl>
                    {/* Quick Amount Selector Chips */}
                    <div className='flex flex-wrap items-center gap-1.5 pt-1'>
                      <span className='mr-0.5 text-xs text-muted-foreground'>
                        Sugerido:
                      </span>
                      {QUICK_AMOUNTS.map((amt) => (
                        <Button
                          key={amt}
                          type='button'
                          variant={form.watch('initialAmount') === amt ? 'default' : 'outline'}
                          size='sm'
                          className='h-7 rounded-md px-2.5 text-xs tabular-nums'
                          onClick={() =>
                            form.setValue('initialAmount', amt, { shouldValidate: true })
                          }
                          disabled={openRegisterMutation.isPending}
                        >
                          ${amt.toFixed(2)}
                        </Button>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Notes */}
            <FormField
              control={form.control}
              name='notes'
              render={({ field }) => (
                <FormItem className='space-y-1.5'>
                  <FormLabel className='text-xs font-medium text-foreground'>
                    Notas u observaciones (opcional)
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder='Ej: Fondo entregado por tesorería en billetes fraccionados...'
                      className='min-h-[76px] w-full text-sm'
                      {...field}
                      disabled={openRegisterMutation.isPending}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='flex justify-end border-t pt-4'>
              <Button
                type='submit'
                disabled={openRegisterMutation.isPending}
                className='h-10 w-full text-sm font-semibold sm:w-auto sm:min-w-[230px]'
              >
                {openRegisterMutation.isPending ? (
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                ) : (
                  <LockOpen className='mr-2 h-4 w-4' />
                )}
                Abrir Caja e Iniciar Cobros
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
