'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import { Heading } from '@/components/ui/heading';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useSessionContext } from '@/components/providers/session-Provider';
import { useProfileUpdate } from '../hooks/useProfileUpdate';
import {
  CheckCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  Save
} from 'lucide-react';
import { toast } from 'sonner';

const profileUpdateSchema = z
  .object({
    username: z
      .string()
      .min(3, 'El nombre de usuario debe tener al menos 3 caracteres')
      .optional()
      .or(z.literal('')),
    password: z
      .string()
      .min(6, 'La contraseña debe tener al menos 6 caracteres')
      .optional()
      .or(z.literal('')),
    confirmPassword: z.string().optional().or(z.literal('')),
    email: z
      .string()
      .email('Por favor proporciona una dirección de correo válida')
      .optional()
      .or(z.literal(''))
  })
  .refine(
    (data) => {
      if (data.password && data.password !== data.confirmPassword) {
        return false;
      }
      return true;
    },
    {
      message: 'Las contraseñas no coinciden',
      path: ['confirmPassword']
    }
  );

type ProfileFormValues = z.infer<typeof profileUpdateSchema>;

interface UpdateProfileRequest {
  username?: string;
  password?: string;
  email?: string;
}

export default function UserProfileForm() {
  const { session } = useSessionContext();
  const { updateProfile, loading, error } = useProfileUpdate();
  const [success, setSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      username: session?.username || '',
      password: '',
      confirmPassword: '',
      email: session?.email || ''
    }
  });

  useEffect(() => {
    if (session && !form.formState.isDirty) {
      form.reset({
        username: session.username || '',
        email: session.email || '',
        password: '',
        confirmPassword: ''
      });
    }
  }, [session, form]);

  const onSubmit = async (data: ProfileFormValues) => {
    setSuccess(null);

    try {
      const updateData: UpdateProfileRequest = {};
      if (data.username && data.username.trim() && data.username.trim() !== session?.username) {
        updateData.username = data.username.trim();
      }
      if (data.password && data.password.trim()) {
        updateData.password = data.password.trim();
      }
      if (data.email && data.email.trim() && data.email.trim() !== session?.email) {
        updateData.email = data.email.trim();
      }

      if (Object.keys(updateData).length === 0) {
        toast.info('No hay cambios nuevos para guardar.');
        return;
      }

      await updateProfile(updateData);
      setSuccess('Perfil actualizado exitosamente.');
      form.setValue('password', '');
      form.setValue('confirmPassword', '');
    } catch {
      toast.error('Error al actualizar el perfil');
    }
  };

  const fullName =
    `${session?.firstName || ''} ${session?.lastName || ''}`.trim() ||
    session?.username ||
    'Usuario';

  return (
    <div className='space-y-4 sm:space-y-5'>
      <div className='border-b pb-3 sm:pb-4'>
        <Heading
          title='Mi Perfil'
          description='Actualiza tu nombre de usuario, correo electrónico y contraseña de acceso al panel.'
        />
      </div>

      <div className='grid grid-cols-1 items-start gap-5 lg:grid-cols-12'>
        {/* Account Identity Card */}
        <Card className='border bg-card shadow-none lg:col-span-4'>
          <CardHeader className='border-b px-4 py-3.5 sm:px-5'>
            <div className='flex items-start justify-between gap-2'>
              <div className='min-w-0'>
                <CardTitle className='truncate text-base font-semibold'>
                  {fullName}
                </CardTitle>
                <CardDescription className='truncate text-xs'>
                  @{session?.username || 'usuario'}
                </CardDescription>
              </div>
              {session?.role && (
                <Badge variant='secondary' className='shrink-0 text-xs'>
                  {session.role}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className='space-y-3 p-4 text-xs sm:p-5'>
            <div className='flex items-center justify-between gap-3 border-b pb-2.5'>
              <span className='text-muted-foreground'>Usuario</span>
              <span className='font-medium text-foreground'>
                @{session?.username || '-'}
              </span>
            </div>
            <div className='flex items-center justify-between gap-3 border-b pb-2.5'>
              <span className='text-muted-foreground'>Correo</span>
              <span className='truncate font-medium text-foreground'>
                {session?.email || 'No registrado'}
              </span>
            </div>
            <div className='flex items-center justify-between gap-3'>
              <span className='text-muted-foreground'>Rol asignado</span>
              <span className='font-medium text-foreground'>
                {session?.role || '-'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Account & Security Form */}
        <Card className='border bg-card shadow-none lg:col-span-8'>
          <CardHeader className='border-b px-4 py-3.5 sm:px-6'>
            <CardTitle className='text-base font-semibold'>
              Cuenta y Seguridad
            </CardTitle>
            <CardDescription className='text-xs'>
              Deja los campos de contraseña vacíos si no deseas cambiarla.
            </CardDescription>
          </CardHeader>
          <CardContent className='p-4 sm:p-6'>
            {error && (
              <Alert variant='destructive' className='mb-4'>
                <AlertTriangle className='h-4 w-4' />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {success && (
              <Alert className='mb-4 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'>
                <CheckCircle className='h-4 w-4' />
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-5'>
                {/* Access Data */}
                <div className='space-y-3'>
                  <p className='text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'>
                    Datos de acceso
                  </p>
                  <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                    <FormField
                      control={form.control}
                      name='username'
                      render={({ field }) => (
                        <FormItem className='space-y-1.5'>
                          <FormLabel className='text-xs font-medium'>
                            Nombre de usuario
                          </FormLabel>
                          <FormControl>
                            <Input
                              placeholder='Ej. admin'
                              className='h-9 w-full'
                              {...field}
                              disabled={loading}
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
                        <FormItem className='space-y-1.5'>
                          <FormLabel className='text-xs font-medium'>
                            Correo electrónico
                          </FormLabel>
                          <FormControl>
                            <Input
                              type='email'
                              placeholder='usuario@comuna.local'
                              className='h-9 w-full'
                              {...field}
                              disabled={loading}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Security */}
                <div className='space-y-3 border-t pt-4'>
                  <p className='text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'>
                    Cambiar contraseña
                  </p>
                  <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
                    <FormField
                      control={form.control}
                      name='password'
                      render={({ field }) => (
                        <FormItem className='space-y-1.5'>
                          <FormLabel className='text-xs font-medium'>
                            Nueva contraseña
                          </FormLabel>
                          <FormControl>
                            <div className='relative'>
                              <Input
                                type={showPassword ? 'text' : 'password'}
                                placeholder='Mínimo 6 caracteres'
                                className='h-9 w-full pr-9'
                                {...field}
                                disabled={loading}
                              />
                              <Button
                                type='button'
                                variant='ghost'
                                size='icon'
                                className='absolute right-0 top-0 h-9 w-9 text-muted-foreground hover:bg-transparent hover:text-foreground'
                                onClick={() => setShowPassword(!showPassword)}
                                disabled={loading}
                                aria-label={
                                  showPassword
                                    ? 'Ocultar nueva contraseña'
                                    : 'Mostrar nueva contraseña'
                                }
                              >
                                {showPassword ? (
                                  <EyeOff className='h-4 w-4' />
                                ) : (
                                  <Eye className='h-4 w-4' />
                                )}
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name='confirmPassword'
                      render={({ field }) => (
                        <FormItem className='space-y-1.5'>
                          <FormLabel className='text-xs font-medium'>
                            Confirmar contraseña
                          </FormLabel>
                          <FormControl>
                            <div className='relative'>
                              <Input
                                type={showConfirmPassword ? 'text' : 'password'}
                                placeholder='Repite la nueva contraseña'
                                className='h-9 w-full pr-9'
                                {...field}
                                disabled={loading}
                              />
                              <Button
                                type='button'
                                variant='ghost'
                                size='icon'
                                className='absolute right-0 top-0 h-9 w-9 text-muted-foreground hover:bg-transparent hover:text-foreground'
                                onClick={() =>
                                  setShowConfirmPassword(!showConfirmPassword)
                                }
                                disabled={loading}
                                aria-label={
                                  showConfirmPassword
                                    ? 'Ocultar confirmación de contraseña'
                                    : 'Mostrar confirmación de contraseña'
                                }
                              >
                                {showConfirmPassword ? (
                                  <EyeOff className='h-4 w-4' />
                                ) : (
                                  <Eye className='h-4 w-4' />
                                )}
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className='flex justify-end border-t pt-4'>
                  <Button
                    type='submit'
                    disabled={loading}
                    className='h-10 w-full sm:h-9 sm:w-auto'
                  >
                    {loading ? (
                      <>
                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                        Guardando...
                      </>
                    ) : (
                      <>
                        <Save className='mr-2 h-4 w-4' />
                        Guardar cambios
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
