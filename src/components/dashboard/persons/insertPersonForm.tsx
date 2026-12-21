'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { IPerson } from '@/interfaces/persons';
import { useCreatePersonMutation } from '@/hooks/persons/usePersonMutations';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Events } from '@/interfaces/enums';
import { Neighborhood } from '@/store/neighborhoodsStore';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';

const formSchema = z
  .object({
    identification: z.string().min(1, 'La cédula es requerida'),
    firstName: z.string().min(1, 'El nombre es requerido'),
    lastName: z.string().min(1, 'El apellido es requerido'),
    email: z.string().email('Email inválido').optional().or(z.literal('')),
    gender: z
      .number()
      .min(1, 'El género es requerido')
      .max(2, 'El género debe ser 1 o 2'),
    birthDate: z.string().min(1, 'La fecha de nacimiento es requerida'),
    phone: z.string().optional(),
    address: z.string().optional(),
    neighborhoodId: z.string().optional(),
    hasDisability: z.boolean().optional(),
    disabilityPercentage: z
      .number()
      .min(1, 'El porcentaje debe ser mayor a 0')
      .max(100, 'El porcentaje no puede ser mayor a 100')
      .optional()
  })
  .refine(
    (data) => {
      // If hasDisability is true, disabilityPercentage must be greater than 0
      if (
        data.hasDisability &&
        (!data.disabilityPercentage || data.disabilityPercentage <= 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message:
        'El porcentaje de discapacidad es requerido cuando tiene discapacidad',
      path: ['disabilityPercentage']
    }
  );

type FormValues = z.infer<typeof formSchema>;

export default function InsertPersonForm({
  neighborhoods,
  isLoading,
  onSuccess,
  onCancel
}: {
  neighborhoods: Neighborhood[];
  isLoading: boolean;
  onSuccess?: () => void;
  onCancel?: () => void;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      identification: '',
      firstName: '',
      lastName: '',
      email: '',
      birthDate: '',
      phone: '',
      address: '',
      gender: 1,
      neighborhoodId: '__none__',
      hasDisability: false,
      disabilityPercentage: undefined
    }
  });

  const createPersonMutation = useCreatePersonMutation<{ toastId: string | number }>({
    onMutate: () => {
      const toastId = toast.loading('Guardando persona...');
      return { toastId };
    },
    onSuccess: async (response, person, context) => {
      toast.dismiss(context?.toastId);
      if (response.status) {
        const event = new CustomEvent(Events.PERSONS_CREATED, {
          bubbles: true,
          composed: true,
          detail: { person }
        });
        document.dispatchEvent(event);
        toast.success('Persona guardada exitosamente');
        form.reset();
        onSuccess?.();
        return;
      }
      toast.error(response.message);
    },
    onError: (error: any, _vars, context) => {
      toast.dismiss(context?.toastId);
      const rawMessage =
        error?.response?.data?.message ||
        error?.message ||
        'Error al guardar la persona';
      const message = Array.isArray(rawMessage)
        ? rawMessage.join(', ')
        : rawMessage;
      toast.error(message);
    }
  });

  // Neighborhood options for Select
  // This variable is outside the JSX for better readability
  const neighborhoodsOptions = neighborhoods?.map(
    (neighborhood: Neighborhood) => (
      <SelectItem
        key={neighborhood.neighborhoodId}
        value={neighborhood.neighborhoodId}
      >
        {neighborhood.neighborhoodName}
      </SelectItem>
    )
  );

  function onSubmit(data: FormValues) {
    const person: IPerson = {
      lastName: data.lastName,
      firstName: data.firstName,
      phoneNumber: data.phone,
      identification: data.identification,
      gender: data.gender,
      birthDate: data.birthDate || '',
      email: data.email || '',
      neighborhoodId:
        data.neighborhoodId && data.neighborhoodId !== '__none__'
          ? data.neighborhoodId
          : null,
      hasDisability: data.hasDisability,
      disabilityPercentage: data.disabilityPercentage
    };
    createPersonMutation.mutate(person);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-5'>
        {/* Section 1: Identity */}
        <div className='space-y-3'>
          <h3 className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
            Identidad
          </h3>
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
            <FormField
              control={form.control}
              name='identification'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Cédula <span className='text-destructive'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder='Ej: 0912345678' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='gender'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Género <span className='text-destructive'>*</span>
                  </FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(Number(value))}
                    value={field.value?.toString()}
                  >
                    <FormControl>
                      <SelectTrigger className='w-full'>
                        <SelectValue placeholder='Seleccione el género' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value='1'>Masculino</SelectItem>
                      <SelectItem value='2'>Femenino</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='firstName'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Nombres <span className='text-destructive'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder='Ingrese los nombres' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='lastName'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Apellidos <span className='text-destructive'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Input placeholder='Ingrese los apellidos' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='birthDate'
              render={({ field }) => (
                <FormItem className='sm:col-span-2'>
                  <FormLabel>
                    Fecha de nacimiento <span className='text-destructive'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Input type='date' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Section 2: Contact & Location */}
        <div className='space-y-3 border-t pt-4'>
          <h3 className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
            Contacto y ubicación
          </h3>
          <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
            <FormField
              control={form.control}
              name='phone'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teléfono</FormLabel>
                  <FormControl>
                    <Input
                      type='tel'
                      placeholder='Ej: 0991234567'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type='email'
                      placeholder='correo@ejemplo.com'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='neighborhoodId'
              disabled={isLoading}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Barrio (opcional)</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange(value)}
                    value={field.value || '__none__'}
                  >
                    <FormControl>
                      <SelectTrigger className='w-full'>
                        <SelectValue placeholder='Sin barrio' />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value='__none__'>Sin barrio</SelectItem>
                      {isLoading ? (
                        <Skeleton className='h-10 w-full' />
                      ) : (
                        neighborhoodsOptions
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='address'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dirección</FormLabel>
                  <FormControl>
                    <Input placeholder='Ingrese la dirección' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* Section 3: Disability */}
        <div className='space-y-3 border-t pt-4'>
          <FormField
            control={form.control}
            name='hasDisability'
            render={({ field }) => (
              <FormItem className='flex items-center justify-between rounded-lg border bg-muted/20 px-3 py-2.5'>
                <div className='space-y-0.5'>
                  <FormLabel className='cursor-pointer text-sm'>
                    ¿Tiene discapacidad?
                  </FormLabel>
                  <p className='text-xs text-muted-foreground'>
                    Activa esta opción para registrar el porcentaje.
                  </p>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={(checked) => {
                      field.onChange(checked);
                      if (!checked) {
                        form.setValue('disabilityPercentage', undefined);
                      }
                    }}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          {form.watch('hasDisability') && (
            <FormField
              control={form.control}
              name='disabilityPercentage'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Porcentaje de discapacidad (%) <span className='text-destructive'>*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      type='number'
                      min='1'
                      max='100'
                      placeholder='Ej: 50'
                      {...field}
                      value={
                        field.value === undefined ? '' : String(field.value)
                      }
                      onChange={(e) => {
                        if (e.target.value === '') {
                          field.onChange(undefined);
                          return;
                        }
                        field.onChange(Number(e.target.value));
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
        </div>

            <div className='flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end sm:gap-3'>
              <Button
                type='button'
                variant='outline'
                onClick={() => {
                  form.reset();
                  onCancel?.();
                }}
                disabled={createPersonMutation.isPending}
              >
                Cancelar
              </Button>
              <Button type='submit' disabled={createPersonMutation.isPending}>
                {createPersonMutation.isPending && (
                  <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                )}
                {createPersonMutation.isPending ? 'Guardando...' : 'Guardar'}
              </Button>
            </div>
          </form>
        </Form>
  );
}
