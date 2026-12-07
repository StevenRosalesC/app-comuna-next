export interface NoticeCreation {
  title: string;
  slug?: string;
  description: string;
  coverImageUrl: string;
  content: string;
  type: NoticeType;
  published: boolean;
}

export enum NoticeType {
  Noticia = 'Noticia',
  Evento = 'Evento',
  Anuncio = 'Anuncio',
  Blog = 'Blog',
  Aviso = 'Aviso'
}
