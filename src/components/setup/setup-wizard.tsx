'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { AxiosError } from 'axios';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ShieldCheck,
  User,
  Lock,
  Building2,
  Sparkles
} from 'lucide-react';
import { setupService } from '@/services/setup';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

const setupSchema = z
  .object({
    firstName: z.string().min(2, 'Ingresa al menos 2 caracteres').max(100),
    lastName: z.string().min(2, 'Ingresa al menos 2 caracteres').max(100),
    identification: z
      .string()
      .min(5, 'Ingresa una identificación válida')
      .max(10, 'Máximo 10 caracteres'),
    email: z.string().email('Correo electrónico inválido'),
    phoneNumber: z.string().max(10, 'Máximo 10 dígitos').optional(),
    birthDate: z.string().min(1, 'La fecha de nacimiento es obligatoria'),
    gender: z.enum(['1', '2']),
    username: z
      .string()
      .min(3, 'El usuario debe tener al menos 3 caracteres')
      .max(30, 'Máximo 30 caracteres'),
    password: z
      .string()
      .min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmPassword: z.string().min(8, 'Confirma tu contraseña'),
    communityName: z.string().max(120).optional(),
    neighborhoodName: z.string().max(120).optional(),
    houseNumber: z.string().max(50).optional(),
    registerAsMemberAndPresident: z.boolean(),
    leadershipRole: z.string().max(60).optional(),
    seedBaseCatalogs: z.boolean()
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword']
  });

type SetupFormValues = z.infer<typeof setupSchema>;

const STEPS = [
  { id: 0, title: 'Datos personales', icon: User },
  { id: 1, title: 'Cuenta admin', icon: Lock },
  { id: 2, title: 'Directiva y comuna', icon: Building2 },
  { id: 3, title: 'Confirmación', icon: Sparkles }
] as const;

export function SetupWizard() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<SetupFormValues>({
    resolver: zodResolver(setupSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      identification: '',
      email: '',
      phoneNumber: '',
      birthDate: '1985-01-01',
      gender: '1',
      username: 'admin',
      password: '',
      confirmPassword: '',
      communityName: 'Comuna Bambil Collao',
      neighborhoodName: 'Barrio Central',
      houseNumber: '',
      registerAsMemberAndPresident: true,
      leadershipRole: 'Presidente',
      seedBaseCatalogs: true
    }
  });

  useEffect(() => {
    let active = true;
    setupService
      .getStatus()
      .then((res) => {
        if (!active) return;
        if (!res.needsSetup) {
          router.replace('/auth/login');
          return;
        }
        setNeedsSetup(true);
        setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        toast.error('No se pudo verificar el estado de inicialización del servidor.');
        setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleNext = async () => {
    let fieldsToValidate: (keyof SetupFormValues)[] = [];
    if (step === 0) {
      fieldsToValidate = [
        'firstName',
        'lastName',
        'identification',
        'email',
        'phoneNumber',
        'birthDate',
        'gender'
      ];
    } else if (step === 1) {
      fieldsToValidate = ['username', 'password', 'confirmPassword'];
    } else if (step === 2) {
      fieldsToValidate = [
        'communityName',
        'neighborhoodName',
        'houseNumber',
        'leadershipRole'
      ];
    }

    const valid = await form.trigger(fieldsToValidate);
    if (!valid) return;
    setStep((prev) => Math.min(prev + 1, STEPS.length - 1));
  };

  const handleBack = () => {
    setStep((prev) => Math.max(prev - 1, 0));
  };

  const onSubmit = async (values: SetupFormValues) => {
    setSubmitting(true);
    try {
      await setupService.initialize({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        identification: values.identification.trim(),
        email: values.email.trim(),
        phoneNumber: values.phoneNumber?.trim() || undefined,
        birthDate: values.birthDate,
        gender: Number(values.gender),
        username: values.username.trim(),
        password: values.password,
        communityName: values.communityName?.trim() || undefined,
        neighborhoodName: values.neighborhoodName?.trim() || undefined,
        houseNumber: values.houseNumber?.trim() || undefined,
        registerAsMemberAndPresident: values.registerAsMemberAndPresident,
        leadershipRole: values.leadershipRole?.trim() || 'Presidente',
        seedBaseCatalogs: values.seedBaseCatalogs
      });

      toast.success('Sistema inicializado correctamente. Ya puedes iniciar sesión.');
      router.replace('/auth/login');
    } catch (error) {
      const msg =
        error instanceof AxiosError
          ? (error.response?.data as { message?: string })?.message || error.message
          : 'Error al inicializar el sistema.';
      toast.error(Array.isArray(msg) ? msg.join(', ') : msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-muted/30 p-4'>
        <div className='flex flex-col items-center gap-3 text-center'>
          <Loader2 className='h-8 w-8 animate-spin text-primary' />
          <p className='text-sm text-muted-foreground'>
            Verificando estado del sistema...
          </p>
        </div>
      </div>
    );
  }

  if (!needsSetup) {
    return null;
  }

  const values = form.watch();

  return (
    <div className='flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-8'>
      <div className='w-full max-w-2xl space-y-6'>
        <div className='text-center space-y-2'>
          <Badge variant='outline' className='gap-1.5 px-3 py-1 text-xs'>
            <ShieldCheck className='h-3.5 w-3.5 text-emerald-600' />
            Configuración inicial del sistema
          </Badge>
          <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
            Bienvenido a App Comuna
          </h1>
          <p className='text-sm text-muted-foreground max-w-lg mx-auto'>
            La base de datos está vacía. Crea al primer administrador y presidente de la comunidad paso a paso.
          </p>
        </div>

        {/* Stepper */}
        <div className='grid grid-cols-4 gap-2'>
          {STEPS.map((item) => {
            const Icon = item.icon;
            const isCompleted = step > item.id;
            const isActive = step === item.id;
            return (
              <div
                key={item.id}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                  isActive
                    ? 'border-primary bg-primary/5 font-semibold text-foreground'
                    : isCompleted
                      ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-400'
                      : 'bg-card text-muted-foreground'
                }`}
              >
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {isCompleted ? (
                    <Check className='h-3.5 w-3.5' />
                  ) : (
                    <Icon className='h-3.5 w-3.5' />
                  )}
                </div>
                <span className='hidden truncate sm:inline'>{item.title}</span>
              </div>
            );
          })}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{STEPS[step].title}</CardTitle>
            <CardDescription>
              {step === 0 && 'Ingresa los datos personales del administrador inicial.'}
              {step === 1 && 'Configura las credenciales de acceso al panel.'}
              {step === 2 &&
                'Vincula la cuenta como comunero, presidente en el sitio público y catálogos base.'}
              {step === 3 &&
                'Revisa los datos antes de inicializar la base de datos.'}
            </CardDescription>
          </CardHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <CardContent className='space-y-4'>
                {step === 0 && (
                  <div className='grid gap-4 sm:grid-cols-2'>
                    <FormField
                      control={form.control}
                      name='firstName'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombres *</FormLabel>
                          <FormControl>
                            <Input placeholder='Ej. Edison Javier' {...field} />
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
                          <FormLabel>Apellidos *</FormLabel>
                          <FormControl>
                            <Input placeholder='Ej. Catuto Tomalá' {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name='identification'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cédula *</FormLabel>
                          <FormControl>
                            <Input placeholder='0912345678' maxLength={10} {...field} />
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
                          <FormLabel>Correo electrónico *</FormLabel>
                          <FormControl>
                            <Input
                              type='email'
                              placeholder='presidente@comuna.org'
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name='phoneNumber'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Teléfono</FormLabel>
                          <FormControl>
                            <Input placeholder='0991234567' maxLength={10} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name='birthDate'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fecha de nacimiento *</FormLabel>
                          <FormControl>
                            <Input type='date' {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name='gender'
                      render={({ field }) => (
                        <FormItem className='sm:col-span-2'>
                          <FormLabel>Género *</FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder='Selecciona un género' />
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
                  </div>
                )}

                {step === 1 && (
                  <div className='space-y-4'>
                    <FormField
                      control={form.control}
                      name='username'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre de usuario *</FormLabel>
                          <FormControl>
                            <Input placeholder='admin' maxLength={30} {...field} />
                          </FormControl>
                          <FormDescription>
                            Se utilizará junto con el correo para iniciar sesión.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className='grid gap-4 sm:grid-cols-2'>
                      <FormField
                        control={form.control}
                        name='password'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contraseña *</FormLabel>
                            <FormControl>
                              <Input type='password' placeholder='••••••••' {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name='confirmPassword'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Confirmar contraseña *</FormLabel>
                            <FormControl>
                              <Input type='password' placeholder='••••••••' {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className='space-y-4'>
                    <div className='grid gap-4 sm:grid-cols-2'>
                      <FormField
                        control={form.control}
                        name='communityName'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nombre de la comunidad</FormLabel>
                            <FormControl>
                              <Input placeholder='Comuna Bambil Collao' {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name='neighborhoodName'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Barrio / Sector inicial</FormLabel>
                            <FormControl>
                              <Input placeholder='Barrio Central' {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name='registerAsMemberAndPresident'
                      render={({ field }) => (
                        <FormItem className='flex items-center justify-between rounded-xl border p-4'>
                          <div className='space-y-0.5 pr-4'>
                            <FormLabel className='text-sm font-medium'>
                              Registrar como Comunero y Directiva
                            </FormLabel>
                            <FormDescription className='text-xs'>
                              Crea su ficha de comunero, aprueba requisitos iniciales y lo asigna en la página pública.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    {values.registerAsMemberAndPresident && (
                      <div className='grid gap-4 sm:grid-cols-2'>
                        <FormField
                          control={form.control}
                          name='leadershipRole'
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Cargo en la directiva</FormLabel>
                              <FormControl>
                                <Input placeholder='Presidente' {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name='houseNumber'
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Casa / Solar (opcional)</FormLabel>
                              <FormControl>
                                <Input placeholder='Mz. 1 - Sl. 1' {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    <FormField
                      control={form.control}
                      name='seedBaseCatalogs'
                      render={({ field }) => (
                        <FormItem className='flex items-center justify-between rounded-xl border p-4'>
                          <div className='space-y-0.5 pr-4'>
                            <FormLabel className='text-sm font-medium'>
                              Crear catálogos iniciales
                            </FormLabel>
                            <FormDescription className='text-xs'>
                              Crea el Fondo Común inicial y los 4 requisitos estándar de ingreso si no existen.
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {step === 3 && (
                  <div className='space-y-3 rounded-xl border bg-muted/30 p-4 text-sm'>
                    <div className='flex justify-between gap-2'>
                      <span className='text-muted-foreground'>Administrador:</span>
                      <span className='font-medium text-right'>
                        {values.firstName} {values.lastName}
                      </span>
                    </div>
                    <div className='flex justify-between gap-2'>
                      <span className='text-muted-foreground'>Cédula / Correo:</span>
                      <span className='font-medium tabular-nums text-right'>
                        {values.identification} • {values.email}
                      </span>
                    </div>
                    <div className='flex justify-between gap-2'>
                      <span className='text-muted-foreground'>Usuario y Rol:</span>
                      <span className='font-medium text-right'>
                        @{values.username} (Administrador)
                      </span>
                    </div>
                    <div className='flex justify-between gap-2'>
                      <span className='text-muted-foreground'>Comunidad / Barrio:</span>
                      <span className='font-medium text-right'>
                        {values.communityName || 'Comuna Bambil Collao'} •{' '}
                        {values.neighborhoodName || 'Sin barrio'}
                      </span>
                    </div>
                    <div className='flex justify-between gap-2'>
                      <span className='text-muted-foreground'>Directiva pública:</span>
                      <span className='font-medium text-right'>
                        {values.registerAsMemberAndPresident
                          ? `Comunero + ${values.leadershipRole || 'Presidente'}`
                          : 'Solo usuario administrador'}
                      </span>
                    </div>
                    <div className='flex justify-between gap-2'>
                      <span className='text-muted-foreground'>Catálogos base:</span>
                      <span className='font-medium text-right'>
                        {values.seedBaseCatalogs
                          ? 'Fondo Común + 4 requisitos'
                          : 'No crear catálogos'}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>

              <CardFooter className='flex justify-between border-t pt-4'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={handleBack}
                  disabled={step === 0 || submitting}
                >
                  <ChevronLeft className='mr-1.5 h-4 w-4' />
                  Anterior
                </Button>

                {step < STEPS.length - 1 ? (
                  <Button type='button' onClick={handleNext}>
                    Siguiente
                    <ChevronRight className='ml-1.5 h-4 w-4' />
                  </Button>
                ) : (
                  <Button type='submit' disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                        Inicializando...
                      </>
                    ) : (
                      <>
                        <Check className='mr-2 h-4 w-4' />
                        Inicializar sistema
                      </>
                    )}
                  </Button>
                )}
              </CardFooter>
            </form>
          </Form>
        </Card>
      </div>
    </div>
  );
}
