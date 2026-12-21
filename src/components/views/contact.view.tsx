'use client';

import Image from 'next/image';
import Link from 'next/link';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type FieldErrors } from 'react-hook-form';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  Mail,
  MapPin,
  Phone,
  Send
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '../ui/form';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { sendContactMessage } from '@/services/contact';
import { cn } from '@/lib/utils';

const contactSchema = z.object({
  name: z.string().min(3, {
    message: 'El nombre es requerido (mínimo 3 caracteres)'
  }),
  email: z.string().email({
    message: 'Ingresa un correo electrónico válido'
  }),
  message: z.string().min(10, {
    message: 'El mensaje debe tener al menos 10 caracteres'
  }),
  acceptPrivacy: z.boolean().refine((val) => val === true, {
    message: 'Debes aceptar la Política de Privacidad'
  })
});

type ContactFormValues = z.infer<typeof contactSchema>;

const INQUIRY_TYPES = [
  {
    id: 'tramite',
    label: 'Trámite comunal',
    hint: 'Solicitudes internas, registros y gestión de comuneros.'
  },
  {
    id: 'oficio',
    label: 'Certificado u oficio',
    hint: 'Constancias, cartas oficiales y documentos parroquiales.'
  },
  {
    id: 'visita',
    label: 'Visita institucional',
    hint: 'Coordinación de delegaciones, recorridos y reuniones.'
  },
  {
    id: 'general',
    label: 'Consulta general',
    hint: 'Orientación sobre horarios, ubicación y atención.'
  }
] as const;

const COMMUNITY_GALLERY = [
  {
    src: '/page/church.webp',
    alt: 'Capilla y espacio comunitario de la Comuna Bambil Collao',
    caption: 'Capilla y punto de encuentro en el centro comunal.'
  },
  {
    src: '/page/leaders.webp',
    alt: 'Dirigencia y representantes de la Comuna Bambil Collao',
    caption: 'Coordinación directiva y atención a las familias.'
  },
  {
    src: '/page/mision.webp',
    alt: 'Jornada de trabajo y organización en Bambil Collao',
    caption: 'Gestión parroquial junto a los barrios de Colonche.'
  },
  {
    src: '/page/vision.webp',
    alt: 'Paisaje y territorio de la Comuna Bambil Collao en Santa Elena',
    caption: 'Territorio comunal en la provincia de Santa Elena.'
  }
] as const;

const TERRITORY_FACTS = [
  {
    value: '08:00 – 16:00',
    label: 'Atención presencial de lunes a viernes'
  },
  {
    value: 'Colonche',
    label: 'Parroquia rural, provincia de Santa Elena'
  },
  {
    value: '3 de Noviembre',
    label: 'Barrio sede, frente a la cancha múltiple'
  }
] as const;

function getOfficeStatus(): { isOpen: boolean; label: string } {
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Guayaquil',
      weekday: 'short',
      hour: 'numeric',
      hour12: false
    });
    const parts = formatter.formatToParts(now);
    const weekday = parts.find((p) => p.type === 'weekday')?.value ?? '';
    const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? -1);
    const isWeekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday);
    const isOpen = isWeekday && hour >= 8 && hour < 16;

    return {
      isOpen,
      label: isOpen
        ? 'Ventanilla abierta ahora · 08:00–16:00'
        : 'Horario de atención · Lun a Vie 08:00–16:00'
    };
  } catch {
    return {
      isOpen: false,
      label: 'Horario de atención · Lun a Vie 08:00–16:00'
    };
  }
}

export default function ContactView() {
  const [copied, setCopied] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<string>(
    INQUIRY_TYPES[0].id
  );
  const [errorSummary, setErrorSummary] = useState<
    Array<{ id: string; label: string; message: string }>
  >([]);
  const [officeStatus, setOfficeStatus] = useState<{
    isOpen: boolean;
    label: string;
  }>({
    isOpen: false,
    label: 'Horario de atención · Lun a Vie 08:00–16:00'
  });

  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const address =
    'Santa Elena, Parroquia Colonche, Bambil Collao - Barrio 3 de Noviembre - Frente a la cancha de uso múltiple, Ecuador.';
  const officeHours = 'Lunes a viernes · 08:00 a 16:00';
  const mapsUrl = 'https://goo.gl/maps/2Qn6Qn6Qn6Qn6Qn6A';

  useEffect(() => {
    setOfficeStatus(getOfficeStatus());
  }, []);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      email: '',
      message: '',
      acceptPrivacy: false
    }
  });

  const {
    formState: { isSubmitting }
  } = form;

  const activeTopic =
    INQUIRY_TYPES.find((t) => t.id === selectedTopic) ?? INQUIRY_TYPES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      toast.success('Dirección copiada al portapapeles');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('No se pudo copiar la dirección automáticamente.');
    }
  };

  function onInvalid(errors: FieldErrors<ContactFormValues>) {
    const summary: Array<{ id: string; label: string; message: string }> = [];
    if (errors.name?.message) {
      summary.push({
        id: 'contact-name',
        label: 'Nombre completo',
        message: errors.name.message
      });
    }
    if (errors.email?.message) {
      summary.push({
        id: 'contact-email',
        label: 'Correo electrónico',
        message: errors.email.message
      });
    }
    if (errors.message?.message) {
      summary.push({
        id: 'contact-message',
        label: 'Mensaje',
        message: errors.message.message
      });
    }
    if (errors.acceptPrivacy?.message) {
      summary.push({
        id: 'contact-privacy',
        label: 'Política de Privacidad',
        message: errors.acceptPrivacy.message
      });
    }
    setErrorSummary(summary);
    requestAnimationFrame(() => {
      errorSummaryRef.current?.focus();
    });
  }

  async function onSubmit(data: ContactFormValues) {
    setErrorSummary([]);
    try {
      await sendContactMessage({
        name: data.name,
        email: data.email,
        message: `[${activeTopic.label}] ${data.message}`
      });
      toast.success('¡Mensaje enviado con éxito!', {
        description: 'Gracias por contactarnos. Te responderemos pronto.'
      });
      form.reset();
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error('Ocurrió un error inesperado.');
      }
    }
  }

  return (
    <div className='relative z-0 w-full bg-background text-foreground'>
      {/* 1. HERO: Official Dispatch Sheet ("The page is the object") */}
      <section className='mx-auto w-full max-w-[1376px] px-4 pt-6 pb-16 sm:px-8 sm:pt-10 lg:px-8 lg:pb-24'>
        <div className='relative overflow-hidden bg-secondary px-6 py-10 dark:bg-card sm:px-12 sm:py-14 lg:px-16 lg:py-16'>
          {/* Scalloped inner corners in background colour (object stationery motif) */}
          <span
            aria-hidden='true'
            className='pointer-events-none absolute -top-5 -left-5 h-10 w-10 rounded-full bg-background'
          />
          <span
            aria-hidden='true'
            className='pointer-events-none absolute -top-5 -right-5 h-10 w-10 rounded-full bg-background'
          />
          <span
            aria-hidden='true'
            className='pointer-events-none absolute -bottom-5 -left-5 h-10 w-10 rounded-full bg-background'
          />
          <span
            aria-hidden='true'
            className='pointer-events-none absolute -bottom-5 -right-5 h-10 w-10 rounded-full bg-background'
          />

          {/* Main hero grid: Display title + dominant real photograph */}
          <div className='grid items-end gap-10 lg:grid-cols-12 lg:gap-12'>
            <div className='lg:col-span-6'>
              <h1
                className='contact-reveal text-[clamp(3.25rem,6.8vw,6.25rem)] font-black leading-[0.95] tracking-[-0.03em] text-foreground'
                style={{ animationDelay: '60ms' }}
              >
                Contacto
                <br />
                comunal
              </h1>

              <p
                className='contact-reveal mt-6 max-w-[44ch] text-lg leading-relaxed text-foreground'
                style={{ animationDelay: '130ms' }}
              >
                Ventanilla oficial para atención a comuneros, coordinación de
                trámites parroquiales y orientación para visitantes en Bambil
                Collao.
              </p>

              <div
                className='contact-reveal mt-8 flex flex-wrap items-center gap-4'
                style={{ animationDelay: '200ms' }}
              >
                <Button
                  asChild
                  size='lg'
                  className='h-12 cursor-pointer rounded-none bg-primary px-7 text-base font-semibold text-primary-foreground transition-transform duration-150 hover:bg-primary/90 active:scale-[0.98]'
                >
                  <a href='#formulario-contacto'>
                    Escribir mensaje
                    <ArrowDown className='ml-2 h-4 w-4' aria-hidden='true' />
                  </a>
                </Button>
                <a
                  href='#ubicacion-comuna'
                  className='inline-flex h-12 cursor-pointer items-center gap-1.5 px-3 text-base font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4 transition-colors duration-150 hover:text-primary'
                >
                  Ver ubicación
                  <ArrowUpRight className='h-4 w-4' aria-hidden='true' />
                </a>
              </div>
            </div>

            <div
              className='contact-reveal lg:col-span-6'
              style={{ animationDelay: '170ms' }}
            >
              <div className='relative aspect-[16/10] w-full overflow-hidden bg-muted'>
                <Image
                  fill
                  src='/login-community.jpg'
                  alt='Entorno natural y espacio comunitario de la Comuna Bambil Collao en Santa Elena'
                  className='contact-drift object-cover'
                  sizes='(min-width: 1024px) 46vw, 100vw'
                  priority
                />
              </div>
              <p className='mt-3 text-sm text-muted-foreground'>
                Sede comunal en el Barrio 3 de Noviembre, Parroquia Colonche.
              </p>
            </div>
          </div>

          {/* Bottom stationery metadata row */}
          <div
            className='contact-reveal mt-10 flex flex-wrap items-center justify-between gap-3 pt-2 text-sm text-foreground lg:mt-12'
            style={{ animationDelay: '260ms' }}
          >
            <p className='font-medium'>
              Comuna Bambil Collao · Parroquia Colonche, Santa Elena
            </p>
            <p className='inline-flex items-center gap-2 text-sm text-foreground'>
              <span
                aria-hidden='true'
                className={cn(
                  'inline-block h-2.5 w-2.5 rounded-full',
                  officeStatus.isOpen ? 'bg-primary' : 'bg-muted-foreground'
                )}
              />
              <span>{officeStatus.label}</span>
            </p>
          </div>
        </div>
      </section>

      {/* 2. CLIP-OUT COUPON FORM: Channels + Accessible Dispatch Form */}
      <section
        id='formulario-contacto'
        aria-labelledby='contacto-form-heading'
        className='mx-auto w-full max-w-[1376px] px-4 py-12 sm:px-8 lg:px-8 lg:py-20'
      >
        <div className='relative overflow-hidden bg-secondary dark:bg-card'>
          <div className='grid lg:grid-cols-12'>
            {/* Left of perforation */}
            <div className='flex flex-col justify-between gap-10 p-6 sm:p-10 lg:col-span-5 lg:p-12'>
              <div>
                <h2
                  id='contacto-form-heading'
                  className='contact-reveal text-4xl font-bold leading-[1.05] tracking-[-0.025em] text-foreground lg:text-5xl'
                >
                  Envíanos
                  <br />
                  un mensaje
                </h2>
                <p className='contact-reveal mt-4 max-w-[38ch] text-base leading-relaxed text-foreground'>
                  Selecciona el motivo de tu gestión y completa el talón de
                  atención. Responderemos por nuestros canales oficiales.
                </p>

                {/* Live thing: Inquiry type selector */}
                <div className='mt-7'>
                  <p className='text-sm font-semibold text-foreground'>
                    Motivo de contacto
                  </p>
                  <div
                    role='radiogroup'
                    aria-label='Motivo de contacto'
                    className='mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2'
                  >
                    {INQUIRY_TYPES.map((topic) => {
                      const active = topic.id === selectedTopic;
                      return (
                        <button
                          key={topic.id}
                          type='button'
                          role='radio'
                          aria-checked={active}
                          onClick={() => setSelectedTopic(topic.id)}
                          className={cn(
                            'cursor-pointer px-3.5 py-3 text-left text-sm font-medium transition-colors duration-150 active:scale-[0.99]',
                            active
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-background text-foreground hover:bg-muted dark:hover:bg-secondary'
                          )}
                        >
                          {topic.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className='mt-2.5 text-sm text-muted-foreground'>
                    {activeTopic.hint}
                  </p>
                </div>
              </div>

              {/* Direct institutional channels */}
              <div className='space-y-4 pt-2'>
                <a
                  href='mailto:22defebrerobambil@gmail.com'
                  className='contact-reveal flex cursor-pointer items-center justify-between gap-4 bg-background p-4 transition-colors duration-150 hover:bg-muted dark:hover:bg-secondary'
                >
                  <div className='flex min-w-0 items-center gap-3.5'>
                    <Mail
                      className='h-5 w-5 shrink-0 text-primary'
                      aria-hidden='true'
                    />
                    <div className='min-w-0'>
                      <p className='text-sm text-muted-foreground'>
                        Correo electrónico
                      </p>
                      <p className='truncate text-base font-medium text-foreground'>
                        22defebrerobambil@gmail.com
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className='h-4 w-4 shrink-0 text-foreground'
                    aria-hidden='true'
                  />
                </a>

                <a
                  href='tel:+593912345678'
                  className='contact-reveal flex cursor-pointer items-center justify-between gap-4 bg-background p-4 transition-colors duration-150 hover:bg-muted dark:hover:bg-secondary'
                >
                  <div className='flex min-w-0 items-center gap-3.5'>
                    <Phone
                      className='h-5 w-5 shrink-0 text-primary'
                      aria-hidden='true'
                    />
                    <div className='min-w-0'>
                      <p className='text-sm text-muted-foreground'>Teléfono</p>
                      <p className='text-base font-medium text-foreground'>
                        (+593) 9 1234 5678
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className='h-4 w-4 shrink-0 text-foreground'
                    aria-hidden='true'
                  />
                </a>

                <div className='contact-reveal bg-background p-4'>
                  <div className='flex items-start gap-3.5'>
                    <Clock
                      className='mt-0.5 h-5 w-5 shrink-0 text-primary'
                      aria-hidden='true'
                    />
                    <div className='min-w-0'>
                      <p className='text-sm text-muted-foreground'>
                        Horario referencial
                      </p>
                      <p className='text-base font-medium text-foreground'>
                        {officeHours}
                      </p>
                    </div>
                  </div>
                </div>

                <div className='contact-reveal space-y-3 bg-background p-4'>
                  <div className='flex items-start gap-3.5'>
                    <MapPin
                      className='mt-0.5 h-5 w-5 shrink-0 text-primary'
                      aria-hidden='true'
                    />
                    <div className='min-w-0'>
                      <p className='text-sm text-muted-foreground'>Dirección</p>
                      <p className='mt-0.5 text-base leading-relaxed text-foreground'>
                        {address}
                      </p>
                    </div>
                  </div>
                  <div className='flex flex-wrap gap-2 pl-8'>
                    <Button
                      type='button'
                      variant='secondary'
                      size='sm'
                      onClick={handleCopy}
                      aria-label='Copiar dirección'
                      className='h-10 cursor-pointer rounded-none px-4 text-sm font-medium'
                    >
                      {copied ? (
                        <>
                          <Check
                            className='mr-1.5 h-4 w-4 text-primary'
                            aria-hidden='true'
                          />
                          Copiada
                        </>
                      ) : (
                        <>
                          <Copy className='mr-1.5 h-4 w-4' aria-hidden='true' />
                          Copiar dirección
                        </>
                      )}
                    </Button>
                    <Button
                      asChild
                      variant='ghost'
                      size='sm'
                      className='h-10 cursor-pointer rounded-none px-3 text-sm font-medium text-primary'
                    >
                      <a
                        href={mapsUrl}
                        target='_blank'
                        rel='noopener noreferrer'
                      >
                        Ver en Google Maps
                        <ArrowUpRight
                          className='ml-1 h-4 w-4'
                          aria-hidden='true'
                        />
                      </a>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* Perforation divider: horizontal on mobile with side notches, vertical on desktop with top/bottom notches */}
            <div className='relative flex items-center justify-center lg:col-span-1'>
              <span
                aria-hidden='true'
                className='pointer-events-none absolute -left-3.5 h-7 w-7 rounded-full bg-background lg:hidden'
              />
              <span
                aria-hidden='true'
                className='pointer-events-none absolute -right-3.5 h-7 w-7 rounded-full bg-background lg:hidden'
              />
              <span
                aria-hidden='true'
                className='pointer-events-none absolute -top-3.5 left-1/2 z-10 hidden h-7 w-7 -translate-x-1/2 rounded-full bg-background lg:block'
              />
              <span
                aria-hidden='true'
                className='pointer-events-none absolute -bottom-3.5 left-1/2 z-10 hidden h-7 w-7 -translate-x-1/2 rounded-full bg-background lg:block'
              />
              <div
                aria-hidden='true'
                className='h-0 w-full border-t-[5px] border-dotted border-background lg:h-full lg:w-0 lg:border-t-0 lg:border-l-[5px]'
              />
            </div>

            {/* Right of perforation: Accessible Form */}
            <div className='p-6 sm:p-10 lg:col-span-6 lg:p-12'>
              {errorSummary.length > 0 && (
                <div
                  ref={errorSummaryRef}
                  role='alert'
                  tabIndex={-1}
                  aria-labelledby='contact-error-summary-title'
                  className='mb-6 bg-destructive/15 p-4 text-foreground focus:outline-none focus:ring-2 focus:ring-destructive'
                >
                  <h3
                    id='contact-error-summary-title'
                    className='text-base font-bold text-foreground'
                  >
                    Revisa los siguientes campos antes de enviar
                  </h3>
                  <ul className='mt-2 list-disc space-y-1 pl-5 text-sm'>
                    {errorSummary.map((err) => (
                      <li key={err.id}>
                        <a
                          href={`#${err.id}`}
                          className='font-medium text-foreground underline underline-offset-4 hover:text-primary'
                        >
                          {err.label}: {err.message}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Form {...form}>
                <form
                  className='flex flex-col gap-6'
                  onSubmit={form.handleSubmit(onSubmit, onInvalid)}
                  noValidate
                >
                  <FormField
                    control={form.control}
                    name='name'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel
                          htmlFor='contact-name'
                          className='text-sm font-semibold text-foreground'
                        >
                          Nombre completo
                        </FormLabel>
                        <FormControl>
                          <Input
                            id='contact-name'
                            type='text'
                            autoComplete='name'
                            placeholder='Ej. María González'
                            className='h-13 rounded-none border border-border bg-background px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary'
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className='text-sm' />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='email'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel
                          htmlFor='contact-email'
                          className='text-sm font-semibold text-foreground'
                        >
                          Correo electrónico
                        </FormLabel>
                        <FormControl>
                          <Input
                            id='contact-email'
                            type='email'
                            autoComplete='email'
                            placeholder='tu@correo.com'
                            className='h-13 rounded-none border border-border bg-background px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary'
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className='text-sm' />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='message'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel
                          htmlFor='contact-message'
                          className='text-sm font-semibold text-foreground'
                        >
                          Mensaje ({activeTopic.label})
                        </FormLabel>
                        <FormControl>
                          <Textarea
                            id='contact-message'
                            rows={6}
                            placeholder='Describe tu consulta, trámite o solicitud...'
                            className='resize-y rounded-none border border-border bg-background p-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary'
                            {...field}
                          />
                        </FormControl>
                        <FormMessage className='text-sm' />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='acceptPrivacy'
                    render={({ field }) => (
                      <FormItem>
                        <div className='flex items-start gap-3'>
                          <FormControl>
                            <Checkbox
                              id='contact-privacy'
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className='mt-1 h-5 w-5 cursor-pointer rounded-none border-foreground/40 bg-background'
                            />
                          </FormControl>
                          <FormLabel
                            htmlFor='contact-privacy'
                            className='block cursor-pointer text-sm font-normal leading-relaxed text-foreground'
                          >
                            He leído y acepto la{' '}
                            <Link
                              href='/privacy'
                              target='_blank'
                              className='font-semibold text-primary underline underline-offset-4'
                            >
                              Política de Privacidad
                            </Link>{' '}
                            para el tratamiento de mis datos de contacto.
                          </FormLabel>
                        </div>
                        <FormMessage className='text-sm' />
                      </FormItem>
                    )}
                  />

                  <div className='pt-2'>
                    <Button
                      type='submit'
                      size='lg'
                      disabled={isSubmitting}
                      className='h-14 w-full cursor-pointer rounded-none bg-primary text-base font-semibold text-primary-foreground transition-transform duration-150 hover:bg-primary/90 active:scale-[0.99]'
                    >
                      <Send className='mr-2 h-4 w-4' aria-hidden='true' />
                      {isSubmitting ? 'Enviando...' : 'Enviar mensaje'}
                    </Button>
                  </div>
                </form>
              </Form>
            </div>
          </div>
        </div>
      </section>

      {/* 3. INTRO + FACTS ROW + TERRITORY GALLERY */}
      <section
        aria-labelledby='territorio-heading'
        className='mx-auto w-full max-w-[1376px] px-4 py-14 sm:px-8 lg:px-8 lg:py-24'
      >
        {/* Split intro row */}
        <div className='grid items-end gap-8 lg:grid-cols-12'>
          <h2
            id='territorio-heading'
            className='contact-reveal text-4xl font-bold leading-[1.02] tracking-[-0.025em] text-foreground lg:col-span-6 lg:text-5xl'
          >
            Atención en
            <br />
            territorio
          </h2>
          <p className='contact-reveal max-w-[36ch] text-lg leading-relaxed text-foreground lg:col-span-4 lg:col-start-9'>
            La casa comunal recibe solicitudes presenciales en el Barrio 3 de
            Noviembre y coordina visitas técnicas en la Parroquia Colonche.
          </p>
        </div>

        {/* Printed programme-style facts row */}
        <div className='mt-14 grid gap-8 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3 lg:gap-12'>
          {TERRITORY_FACTS.map((fact, idx) => (
            <div
              key={fact.value}
              className='contact-reveal'
              style={{ animationDelay: `${idx * 70}ms` }}
            >
              <p className='text-4xl font-bold leading-tight tracking-[-0.02em] text-foreground'>
                {fact.value}
              </p>
              <p className='mt-2 text-base text-muted-foreground'>
                {fact.label}
              </p>
            </div>
          ))}
        </div>

        {/* Community photographs (4 real images, uniform 4:3 frames) */}
        <div className='mt-14 grid gap-6 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4'>
          {COMMUNITY_GALLERY.map((photo, idx) => (
            <figure
              key={photo.src}
              className='contact-reveal group'
              style={{ animationDelay: `${idx * 70}ms` }}
            >
              <div className='relative aspect-[4/3] w-full overflow-hidden bg-muted'>
                <Image
                  fill
                  src={photo.src}
                  alt={photo.alt}
                  className='object-cover transition-transform duration-500 group-hover:scale-[1.03]'
                  sizes='(min-width: 1024px) 22vw, (min-width: 640px) 46vw, 100vw'
                  loading='lazy'
                />
              </div>
              <figcaption className='mt-3 text-sm leading-relaxed text-foreground'>
                {photo.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 4. EMBEDDED MAP SECTION */}
      <section
        id='ubicacion-comuna'
        aria-labelledby='mapa-heading'
        className='mx-auto w-full max-w-[1376px] px-4 pt-4 pb-20 sm:px-8 lg:px-8 lg:pb-28'
      >
        <div className='bg-secondary p-6 dark:bg-card sm:p-10 lg:p-12'>
          <div className='mb-6 flex flex-wrap items-end justify-between gap-4'>
            <div>
              <h2
                id='mapa-heading'
                className='contact-reveal text-4xl font-bold leading-[1.08] tracking-[-0.02em] text-foreground lg:text-5xl'
              >
                Ubicación en
                <br />
                el mapa
              </h2>
              <p className='mt-2 text-base text-foreground'>
                Referencia para coordinar visitas en Bambil Collao, Parroquia
                Colonche.
              </p>
            </div>
            <a
              href={mapsUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex h-11 cursor-pointer items-center gap-1.5 bg-primary px-5 text-base font-semibold text-primary-foreground transition-transform duration-150 hover:bg-primary/90 active:scale-[0.98]'
            >
              Cómo llegar
              <ArrowUpRight className='h-4 w-4' aria-hidden='true' />
            </a>
          </div>

          <div className='overflow-hidden bg-muted'>
            <iframe
              title='Mapa de ubicación de la Comuna Bambil Collao'
              src='https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3987.4845036976058!2d-80.65723262576253!3d-1.9598173980224185!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x902dd00ad3b3106d%3A0x18ff9cc5561eac86!2sBambil%20Collao!5e0!3m2!1ses-419!2sec!4v1698342874224!5m2!1ses-419!2sec'
              className='h-80 w-full border-0 sm:h-[420px]'
              loading='lazy'
              referrerPolicy='no-referrer-when-downgrade'
            />
          </div>
        </div>
      </section>
    </div>
  );
}
