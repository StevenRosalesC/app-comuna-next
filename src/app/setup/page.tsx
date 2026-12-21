import { SetupWizard } from '@/components/setup/setup-wizard';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Configuración Inicial | App Comuna',
  description: 'Asistente inicial para crear el primer administrador y presidente de la comunidad.'
};

export default function SetupPage() {
  return <SetupWizard />;
}
