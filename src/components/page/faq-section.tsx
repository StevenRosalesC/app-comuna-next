'use client';
import { SubTitle } from '../ui/atoms/sub-title';
import { Paragraph } from '../ui/atoms/paragraph';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '../ui/accordion';
import Link from 'next/link';
import { SiteSettings } from 'types';

const DEFAULT_FAQS = [
  {
    question: '¿Cómo puedo participar en la comuna?',
    answer:
      'En el reglamento interno estipula que debe de estar en la primera asamblea pidiendo su afiliación bajo una solicitud y debe asistir a 5 asambleas consecutivas para otorgarle su afiliación.'
  },
  {
    question: '¿En que horarios puedo visitar la comuna?',
    answer:
      'Puede visitar la comuna en cualquier horario, pero se recomienda visitar en horarios de oficina.'
  }
];

export default function FaqSection({ settings }: { settings?: SiteSettings }) {
  const faqs =
    settings?.faqs && settings.faqs.length > 0 ? settings.faqs : DEFAULT_FAQS;
  return (
    <section
      id='faq'
      className='mx-auto w-full max-w-screen-xl px-4 py-10 lg:px-6 lg:py-16'
    >
      <div
        className='grid gap-4 rounded-3xl border border-border/60 bg-background/70 p-6 shadow-sm backdrop-blur dark:bg-background/40 md:gap-6 md:p-10'
        data-aos='fade-up'
      >
        <div className='space-y-2'>
          <SubTitle className='text-center'>Atención e información</SubTitle>
          <Paragraph
            size={'sm'}
            className='text-muted-foreground md:text-xl/relaxed'
          >
            Respuestas rápidas y canales oficiales para comunicarte con la
            comuna.
          </Paragraph>
        </div>
        <div data-aos='fade-up'>
          <Accordion type='single' collapsible>
            {faqs.map((item, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className='animate-fade-in-card'
              >
                <AccordionTrigger>
                  <h3 className='text-center text-xl sm:text-left'>
                    {item.question}
                  </h3>
                </AccordionTrigger>
                <AccordionContent>{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
        <div className='mt-4 text-center'>
          <span className='text-muted-foreground'>
            ¿No encontraste tu respuesta?
          </span>{' '}
          <Link
            href='/contact'
            className='ml-1 font-semibold text-primary underline'
            aria-label='Ir a contacto'
          >
            Contáctanos
          </Link>
        </div>
      </div>
    </section>
  );
}
