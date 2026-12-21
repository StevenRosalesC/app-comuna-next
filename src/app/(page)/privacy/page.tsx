import type { Metadata } from 'next';
import Link from 'next/link';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'Política de Privacidad | Comuna Bambil Collao',
  description:
    'Política de Privacidad y Tratamiento de Datos Personales de la Comuna Bambil Collao conforme a la Ley Orgánica de Protección de Datos Personales (LOPDP) del Ecuador.',
  alternates: {
    canonical: `${APP_URL}/privacy`
  }
};

export default function PrivacyPolicyPage() {
  return (
    <section className='mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8'>
      <div className='rounded-3xl border border-border/60 bg-background/70 p-6 shadow-sm backdrop-blur sm:p-10'>
        <header className='mb-8 border-b border-border/60 pb-6'>
          <p className='text-xs font-semibold uppercase tracking-wider text-primary'>
            Marco Legal — LOPDP Ecuador
          </p>
          <h1 className='mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
            Política de Privacidad y Protección de Datos
          </h1>
          <p className='mt-2 text-sm text-muted-foreground'>
            Última actualización: Diciembre de 2026
          </p>
        </header>

        <div className='space-y-8 text-sm leading-relaxed text-muted-foreground sm:text-base'>
          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              1. Responsable del tratamiento de datos
            </h2>
            <p>
              El responsable del tratamiento de los datos personales recabados a través
              de este portal web y su sistema de gestión interna es la{' '}
              <strong className='text-foreground'>Comuna Bambil Collao</strong>,
              con domicilio en Santa Elena, Parroquia Colonche, Bambil Collao -
              Barrio 3 de Noviembre (frente a la cancha de uso múltiple), Ecuador.
            </p>
            <p>
              Para cualquier consulta o solicitud relacionada con el tratamiento de
              datos personales, puedes escribir al correo oficial:{' '}
              <a
                href='mailto:22defebrerobambil@gmail.com'
                className='font-medium text-primary underline underline-offset-4'
              >
                22defebrerobambil@gmail.com
              </a>
              .
            </p>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              2. Datos personales que recopilamos
            </h2>
            <ul className='list-disc space-y-1.5 pl-5'>
              <li>
                <strong className='text-foreground'>Formulario de contacto público:</strong>{' '}
                nombre, dirección de correo electrónico y el contenido del mensaje
                enviado voluntariamente por el visitante.
              </li>
              <li>
                <strong className='text-foreground'>Portal administrativo y padrón comunal:</strong>{' '}
                para comuneros, residentes y personal autorizado, se gestionan datos
                identificativos, de contacto, estado de aportes/cuotas y registros de
                terrenos o predios comunales necesarios para la administración de la
                comuna.
              </li>
              <li>
                <strong className='text-foreground'>Datos técnicos de navegación:</strong>{' '}
                dirección IP y registros de acceso temporales utilizados
                exclusivamente para proteger la seguridad del servicio y prevenir
                abusos o accesos no autorizados.
              </li>
            </ul>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              3. Finalidad y base legal del tratamiento
            </h2>
            <p>
              En cumplimiento de la{' '}
              <strong className='text-foreground'>
                Ley Orgánica de Protección de Datos Personales (LOPDP)
              </strong>{' '}
              del Ecuador, tratamos tus datos personales únicamente para:
            </p>
            <ul className='list-disc space-y-1.5 pl-5'>
              <li>
                Atender consultas, solicitudes o mensajes enviados mediante el
                formulario de contacto, con base en tu consentimiento expreso.
              </li>
              <li>
                Gestionar la administración comunitaria, padrón de comuneros, control
                de cuotas y servicios comunales de acuerdo con el estatuto de la
                Comuna Bambil Collao.
              </li>
              <li>
                Garantizar la seguridad, integridad y disponibilidad de la plataforma.
              </li>
            </ul>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              4. Uso de cookies y almacenamiento local
            </h2>
            <p>
              Este sitio utiliza únicamente{' '}
              <strong className='text-foreground'>
                cookies técnicas y almacenamiento estrictamente necesarios
              </strong>{' '}
              para su funcionamiento (autenticación de sesión en el panel
              administrativo, protección CSRF y preferencia de tema claro/oscuro). No
              utilizamos cookies publicitarias, de perfilado ni de seguimiento
              comercial de terceros.
            </p>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              5. Conservación y seguridad de la información
            </h2>
            <p>
              Los datos enviados mediante el formulario de contacto se conservan
              únicamente durante el tiempo necesario para responder y dar seguimiento
              a la solicitud. Los registros del padrón comunal se mantienen mientras
              exista vinculación con la comuna o obligación legal de archivo. Aplicamos
              medidas técnicas de cifrado en tránsito (HTTPS), control de acceso por
              roles y limitación de peticiones para resguardar la información.
            </p>
          </section>

          <section className='space-y-2'>
            <h2 className='text-lg font-semibold text-foreground'>
              6. Derechos de los titulares (ARCO)
            </h2>
            <p>
              Como titular de tus datos personales, puedes ejercer en cualquier
              momento tus derechos de{' '}
              <strong className='text-foreground'>
                acceso, rectificación, actualización, eliminación, oposición y
                portabilidad
              </strong>{' '}
              enviando una solicitud a{' '}
              <a
                href='mailto:22defebrerobambil@gmail.com'
                className='font-medium text-primary underline underline-offset-4'
              >
                22defebrerobambil@gmail.com
              </a>{' '}
              o acercándote a la directiva de la Comuna Bambil Collao.
            </p>
          </section>
        </div>

        <footer className='mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-6 text-sm'>
          <Link
            href='/terms'
            className='font-medium text-primary hover:underline'
          >
            Ver Términos y Condiciones de Uso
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
