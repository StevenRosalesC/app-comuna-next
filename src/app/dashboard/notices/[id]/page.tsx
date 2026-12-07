import { EditNoticeView } from '@/components/views/dashboard/notices/edit-notice-view';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bambil Collao APP | Editar noticia',
  description: 'Aplicación de la comuna Bambil Collao.'
};
interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditNoticePage({ params }: Props) {
  const { id } = await params;
  return <EditNoticeView id={id} />;
}
