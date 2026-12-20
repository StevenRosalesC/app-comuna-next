import type { Metadata } from 'next';
import Link from 'next/link';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'Términos y Condiciones de Uso | Comuna Bambil Collao',
  description:
    'Términos y condiciones que regulan el acceso y uso del portal informativo y administrativo de la Comuna Bambil Collao.',
  alternates: {
    canonical: `${APP_URL}/terms`
  }
};

export default function TermsOfUsePage() {
  return (
    <section className='mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8'>
      <div className='rounded-3xl border border-border/60 bg-background/70 p-6 shadow-sm backdrop-blur sm:p-10'>
        <header className='mb-8 border-b border-border/60 pb-6'>
          <p className='text-xs font-semibold uppercase tracking-wider text-primary'>
            Normativa del Portal
          </p>
          <h1 className='mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
            Términos y Condiciones de Uso
          </h1>
          <p className='mt-2 text-sm text-muted-foreground'>
            Última actualización: Diciembre de 2026
          </p>
        </header>

        <div className='space-y-8 text-sm leading-relaxed text-muted-foreground sm:text-base'>
          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              1. Objeto y aceptación
            </h2>
            <p>
              El presente documento regula el uso del portal web oficial de la{' '}
              <strong className='text-foreground'>Comuna Bambil Collao</strong>,
              ubicada en la Parroquia Colonche, provincia de Santa Elena, Ecuador. Al
              navegar en este sitio o enviar consultas a través de sus formularios, el
              usuario acepta estos términos y condiciones.
            </p>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              2. Uso adecuado del portal público
            </h2>
            <p>
              La sección pública del sitio tiene carácter informativo sobre noticias,
              proyectos, historia y canales de contacto de la comuna. El usuario se
              compromete a utilizar el portal de forma lícita y respetuosa,
              absteniéndose de enviar contenido ofensivo, falso, automatizado (spam) o
              realizar acciones que afecten la disponibilidad o seguridad del servicio.
            </p>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              3. Acceso al panel administrativo
            </h2>
            <p>
              El acceso al panel de gestión interna está restringido exclusivamente a
              directivos y personal autorizado por la Comuna Bambil Collao. Las
              credenciales son personales e intransferibles. Todo uso no autorizado o
              intento de intrusión será bloqueado y podrá dar lugar a las acciones
              administrativas o legales correspondientes.
            </p>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              4. Contenido institucional y propiedad intelectual
            </h2>
            <p>
              Los textos, noticias, fotografías, documentos y símbolos
              institucionales publicados en este portal pertenecen a la Comuna Bambil
              Collao o cuentan con autorización para su difusión comunitaria. Se
              permite su consulta informativa, quedando prohibida su reproducción con
              fines comerciales o de suplantación institucional.
            </p>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              5. Limitación de responsabilidad y modificaciones
            </h2>
            <p>
              La Comuna Bambil Collao procura mantener la información pública
              actualizada y el servicio operativo, pero no garantiza la disponibilidad
              ininterrumpida ante mantenimientos técnicos o causas de fuerza mayor.
              Estos términos podrán actualizarse cuando sea necesario para reflejar
              mejoras del portal o cambios normativos.
            </p>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              6. Contacto
            </h2>
            <p>
              Si tienes dudas sobre estos términos o deseas reportar un incidente en
              el portal, contáctanos en{' '}
              <a
                href='mailto:22defebrerobambil@gmail.com'
                className='font-medium text-primary underline underline-offset-4'
              >
                22defebrerobambil@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <footer className='mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-6 text-sm'>
          <Link
            href='/privacy'
            className='font-medium text-primary hover:underline'
          >
            Ver Política de Privacidad
          </Link>
          <Link
            href='/contact'
            className='font-medium text-muted-foreground hover:text-foreground hover:underline'
          >
            Ir al formulario de contacto
          </Link>
        </footer>
      </div>
    </section>
  );
}
