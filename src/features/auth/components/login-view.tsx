import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft } from 'lucide-react';
import LoginForm from '@/components/auth/login-form';
import { SetupRedirectGuard } from '@/components/auth/setup-redirect-guard';

export default function LoginViewPage() {
  return (
    <div className='grid min-h-screen w-full lg:grid-cols-2'>
      <SetupRedirectGuard />

      {/* Left Column: Form */}
      <div className='flex flex-col justify-between bg-background p-6 sm:p-10'>
        <div>
          <Link
            href='/'
            className='inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground'
          >
            <ArrowLeft className='h-3.5 w-3.5' />
            Volver al inicio
          </Link>
        </div>

        <div className='mx-auto my-auto flex w-full max-w-[380px] flex-col space-y-6 py-8'>
          <div className='space-y-3'>
            <div className='flex items-center gap-2.5'>
              <div className='relative h-10 w-10 overflow-hidden rounded-xl border bg-card p-1'>
                <Image
                  src='/icon.webp'
                  alt='Escudo Comuna Bambil Collao'
                  fill
                  className='object-contain'
                  priority
                />
              </div>
              <div>
                <p className='text-xs font-semibold uppercase tracking-wider text-muted-foreground'>
                  Comuna Bambil Collao
                </p>
                <p className='text-[11px] text-muted-foreground'>
                  Panel Administrativo
                </p>
              </div>
            </div>

            <div className='space-y-1 pt-2'>
              <h1 className='text-2xl font-bold tracking-tight'>
                Inicia sesión
              </h1>
              <p className='text-sm text-muted-foreground'>
                Ingresa tus credenciales para acceder al sistema comunal.
              </p>
            </div>
          </div>

          <LoginForm />
        </div>

        <p className='text-center text-xs text-muted-foreground lg:text-left'>
          Santa Elena, Ecuador · Portal de Gestión Comunitaria
        </p>
      </div>

      {/* Right Column: Editorial Visual */}
      <div className='relative hidden overflow-hidden bg-zinc-950 lg:flex lg:flex-col lg:justify-between lg:p-10 lg:text-white'>
        <Image
          src='/login-community.jpg'
          alt='Comuna Bambil Collao'
          fill
          className='object-cover opacity-70'
          priority
        />
        <div className='absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/40' />

        <div className='relative z-10 flex items-center justify-between'>
          <span className='inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-sm'>
            Parroquia Colonche · Santa Elena
          </span>
        </div>

        <div className='relative z-10 max-w-md space-y-2'>
          <p className='text-xl font-semibold leading-snug tracking-tight'>
            &ldquo;Trabajando por una mejor comunidad.&rdquo;
          </p>
          <p className='text-xs text-white/75'>
            Gestión de comuneros, catastro territorial, colectas solidarias, fondos y caja.
          </p>
        </div>
      </div>
    </div>
  );
}
