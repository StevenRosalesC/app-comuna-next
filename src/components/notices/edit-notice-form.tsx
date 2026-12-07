'use client';

import TiptapEditor, { type TiptapEditorRef } from '@/components/TiptapEditor';
import { createNotice, getNotice, updateNotice } from '@/services/notices';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { notFound, usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Input } from '../ui/input';
import Image from 'next/image';
import { Button } from '../ui/button';
import Dialog from '../TiptapEditor/components/ui/Dialog';
import MediaLibrary from '../TiptapEditor/components/MediaLibrary';
import { Textarea } from '../ui/textarea';
import { toast } from 'sonner';
import { NoticeType } from 'types/notices';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Link } from 'next-view-transitions';
import { usePermissionsStore } from '@/store/permissionsStore';
import { ValidActions, ValidModules } from '@/constants/permissions';
import { isLocalImageUrl } from '@/utils/isLocalImageUrl';
import {
  MAX_SEO_SLUG_LENGTH,
  sanitizeSlugInput,
  toSeoSlug
} from '@/utils/slugify';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  ImagePlus,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2
} from 'lucide-react';

interface PostForm {
  title: string;
  slug: string;
  content: string;
  coverImageUrl: string;
  description: string;
  type: NoticeType;
  published: boolean;
}

interface Props {
  id?: string;
}

const NOTICE_CREATE_DRAFT_KEY = 'notices:create:draft:v1';
const MIN_TEXT_LENGTH = 10;

function stripHtmlText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function EditNoticeForm({ id }: Props) {
  const { permissions } = usePermissionsStore();
  const pathname = usePathname();
  const router = useRouter();
  const isCreateMode = !id || pathname.includes('create');

  const noticePermissions = permissions?.[ValidModules.NOTICES];
  const hasPermission = isCreateMode
    ? noticePermissions?.includes(ValidActions.CREATE)
    : noticePermissions?.includes(ValidActions.UPDATE) ||
      noticePermissions?.includes(ValidActions.CREATE);

  const editorRef = useRef<TiptapEditorRef>(null);
  const draftTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [isSlugManual, setIsSlugManual] = useState(!isCreateMode);
  const [saveState, setSaveState] = useState<
    'idle' | 'saving' | 'saved' | 'error'
  >('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [draftState, setDraftState] = useState<'idle' | 'dirty' | 'saved'>(
    'idle'
  );
  const [lastDraftAt, setLastDraftAt] = useState<Date | null>(null);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    description?: string;
    content?: string;
  }>({});

  const { control, reset, watch, getValues, setValue, formState } =
    useForm<PostForm>({
      defaultValues: {
        title: '',
        slug: '',
        content: '',
        coverImageUrl: '',
        description: '',
        type: NoticeType.Noticia,
        published: false
      }
    });

  const watchedTitle = watch('title');
  const watchedSlug = watch('slug');
  const watchedDescription = watch('description');
  const watchedContent = watch('content');
  const watchedPublished = watch('published');

  const suggestedSlug = useMemo(
    () => toSeoSlug(watchedTitle || ''),
    [watchedTitle]
  );

  // Auto-generate SEO-truncated slug from title until manually edited
  useEffect(() => {
    if (!isSlugManual) {
      setValue('slug', suggestedSlug, { shouldDirty: false });
    }
  }, [isSlugManual, suggestedSlug, setValue]);

  const effectiveSlug = useMemo(
    () => toSeoSlug(watchedSlug || watchedTitle || ''),
    [watchedSlug, watchedTitle]
  );

  const plainContentLength = useMemo(
    () => stripHtmlText(watchedContent || '').length,
    [watchedContent]
  );

  const handleClose = useCallback(() => {
    setOpenDialog(false);
  }, []);

  const validateBeforeSave = useCallback((values: PostForm): boolean => {
    const errors: { title?: string; description?: string; content?: string } =
      {};
    if (values.title.trim().length < MIN_TEXT_LENGTH) {
      errors.title = `El título debe tener al menos ${MIN_TEXT_LENGTH} caracteres`;
    }
    if (values.description.trim().length < MIN_TEXT_LENGTH) {
      errors.description = `La descripción debe tener al menos ${MIN_TEXT_LENGTH} caracteres`;
    }
    if (stripHtmlText(values.content).length < MIN_TEXT_LENGTH) {
      errors.content = `El contenido debe tener al menos ${MIN_TEXT_LENGTH} caracteres`;
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.error(Object.values(errors)[0]);
      return false;
    }
    return true;
  }, []);

  const handleSave = useCallback(async () => {
    const editorInstance = editorRef.current?.getInstance();
    const liveHtml = editorInstance
      ? editorInstance.isEmpty
        ? ''
        : editorInstance.getHTML()
      : undefined;

    const values: PostForm = {
      ...getValues(),
      ...(liveHtml !== undefined ? { content: liveHtml } : {})
    };
    if (liveHtml !== undefined) {
      setValue('content', liveHtml, { shouldDirty: false });
    }
    if (!validateBeforeSave(values)) {
      return;
    }

    const finalSlug = toSeoSlug(values.slug || values.title);
    const payload: PostForm = {
      title: values.title.trim(),
      slug: finalSlug,
      content: values.content,
      coverImageUrl: values.coverImageUrl?.trim() || '',
      description: values.description.trim(),
      type: values.type || NoticeType.Noticia,
      published: values.published ?? false
    };

    setSaveState('saving');
    try {
      if (isCreateMode) {
        const created = await createNotice(payload);
        if (created) {
          try {
            localStorage.removeItem(NOTICE_CREATE_DRAFT_KEY);
          } catch {}
          toast.success('Noticia creada correctamente');
          setSaveState('saved');
          setLastSavedAt(new Date());
          router.push(`/dashboard/notices/${created.newsId}`);
          return;
        }
        setSaveState('error');
        return;
      }

      if (!id) return;
      const updated = await updateNotice(id, payload);
      if (updated) {
        const nextValues: PostForm = {
          ...payload,
          slug: updated.slug || finalSlug,
          coverImageUrl: updated.coverImageUrl || payload.coverImageUrl
        };
        reset(nextValues);
        setIsSlugManual(true);
        setSaveState('saved');
        setLastSavedAt(new Date());
        toast.success('Noticia actualizada correctamente');
      } else {
        setSaveState('error');
      }
    } catch (error) {
      setSaveState('error');
      toast.error(
        error instanceof Error ? error.message : 'Error al guardar la noticia'
      );
    }
  }, [getValues, id, isCreateMode, reset, router, setValue, validateBeforeSave]);

  // Keyboard shortcut Cmd/Ctrl + S to save
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (saveState !== 'saving') {
          void handleSave();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave, saveState]);

  // Load notice in edit mode
  useEffect(() => {
    if (id) {
      getNotice(id)
        .then((notice) => {
          if (!notice) {
            router.push('/dashboard/notices');
            return;
          }

          const resolvedType = Object.values(NoticeType).includes(
            notice.type as NoticeType
          )
            ? (notice.type as NoticeType)
            : NoticeType.Noticia;

          const resolvedSlug = notice.slug || toSeoSlug(notice.title ?? '');
          const nextValues: PostForm = {
            title: notice.title ?? '',
            slug: resolvedSlug,
            content: notice.content ?? '',
            coverImageUrl: notice.coverImageUrl ?? '',
            description: notice.description ?? '',
            type: resolvedType,
            published: notice.published ?? false
          };

          reset(nextValues);
          setIsSlugManual(Boolean(notice.slug));
          setIsLoading(false);
          setSaveState('idle');
        })
        .catch(() => {
          toast.error('No se pudo cargar la noticia');
          router.push('/dashboard/notices');
        });
    } else {
      setIsLoading(false);
    }
  }, [id, reset, router]);

  // Hydrate create-mode local draft
  useEffect(() => {
    if (!isCreateMode) return;
    try {
      const raw = localStorage.getItem(NOTICE_CREATE_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<
          PostForm & { __savedAt?: number; __isSlugManual?: boolean }
        >;
        const nextValues: PostForm = {
          title: parsed.title ?? '',
          slug: parsed.slug ?? toSeoSlug(parsed.title ?? ''),
          content: parsed.content ?? '',
          coverImageUrl: parsed.coverImageUrl ?? '',
          description: parsed.description ?? '',
          type: parsed.type ?? NoticeType.Noticia,
          published: parsed.published ?? false
        };
        reset(nextValues);
        setIsSlugManual(Boolean(parsed.__isSlugManual));
        setDraftState('saved');
        if (parsed.__savedAt) setLastDraftAt(new Date(parsed.__savedAt));
      }
    } catch {}
    setDraftHydrated(true);
  }, [isCreateMode, reset]);

  // Auto-save create-mode local draft
  useEffect(() => {
    if (!isCreateMode || !draftHydrated) return;

    const subscription = watch((values, { type }) => {
      if (type !== 'change') return;
      if (draftTimeoutRef.current) clearTimeout(draftTimeoutRef.current);
      setDraftState('dirty');

      draftTimeoutRef.current = setTimeout(() => {
        try {
          const payload = {
            ...values,
            __isSlugManual: isSlugManual,
            __savedAt: Date.now()
          };
          localStorage.setItem(
            NOTICE_CREATE_DRAFT_KEY,
            JSON.stringify(payload)
          );
          setDraftState('saved');
          setLastDraftAt(new Date(payload.__savedAt));
        } catch {}
      }, 300);
    });

    return () => {
      subscription.unsubscribe();
      if (draftTimeoutRef.current) clearTimeout(draftTimeoutRef.current);
    };
  }, [draftHydrated, isCreateMode, isSlugManual, watch]);

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(NOTICE_CREATE_DRAFT_KEY);
    } catch {}
    reset({
      title: '',
      slug: '',
      content: '',
      coverImageUrl: '',
      description: '',
      type: NoticeType.Noticia,
      published: false
    });
    setIsSlugManual(false);
    setFieldErrors({});
    setDraftState('idle');
    setLastDraftAt(null);
    setEditorKey((k) => k + 1);
    toast.info('Borrador local descartado');
  };

  if (isLoading)
    return (
      <div className='mx-auto w-full max-w-6xl px-4 py-6'>
        <div className='space-y-6'>
          <div className='flex items-center justify-between border-b pb-4'>
            <Skeleton className='h-10 w-56 rounded-lg' />
            <div className='flex gap-2'>
              <Skeleton className='h-9 w-28 rounded-lg' />
              <Skeleton className='h-9 w-32 rounded-lg' />
            </div>
          </div>
          <div className='grid gap-6 lg:grid-cols-12'>
            <div className='space-y-6 lg:col-span-8'>
              <Skeleton className='h-[280px] w-full rounded-xl' />
              <Skeleton className='h-[460px] w-full rounded-xl' />
            </div>
            <div className='space-y-5 lg:col-span-4'>
              <Skeleton className='h-[180px] w-full rounded-xl' />
              <Skeleton className='h-[260px] w-full rounded-xl' />
            </div>
          </div>
        </div>
      </div>
    );

  if (!hasPermission) return notFound();

  const titleLen = watchedTitle.trim().length;
  const descLen = watchedDescription.trim().length;
  const slugLen = effectiveSlug.length;
  const readingMinutes = Math.max(1, Math.ceil(plainContentLength / 1000));
  const publicHost =
    process.env.NEXT_PUBLIC_APP_URL || 'comunabambilcollao.com';

  return (
    <div className='mx-auto w-full max-w-6xl px-3 py-4 sm:px-6 sm:py-6'>
      <div className='space-y-6'>
        {/* Clean Page Header (no heavy outer Card box) */}
        <header className='flex flex-col gap-4 border-b pb-4 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-start gap-3'>
            <Button
              variant='outline'
              size='icon'
              className='mt-0.5 h-9 w-9 shrink-0'
              asChild
              title='Volver a noticias'
            >
              <Link href='/dashboard/notices'>
                <ArrowLeft className='h-4 w-4' />
              </Link>
            </Button>
            <div className='min-w-0 space-y-1'>
              <div className='flex flex-wrap items-center gap-2'>
                <h1 className='text-xl font-semibold tracking-tight sm:text-2xl'>
                  {isCreateMode ? 'Crear noticia' : 'Editar noticia'}
                </h1>
                {saveState === 'error' ? (
                  <Badge variant='destructive'>Error al guardar</Badge>
                ) : saveState === 'saving' ? (
                  <Badge variant='secondary'>Guardando…</Badge>
                ) : saveState === 'saved' ? (
                  <Badge
                    variant='secondary'
                    className='gap-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  >
                    <CheckCircle2 className='h-3 w-3' />
                    Guardado
                    {lastSavedAt ? ` · ${lastSavedAt.toLocaleTimeString()}` : ''}
                  </Badge>
                ) : isCreateMode ? (
                  draftState === 'dirty' ? (
                    <Badge variant='outline'>Borrador sin guardar</Badge>
                  ) : draftState === 'saved' ? (
                    <Badge variant='secondary'>
                      Borrador local
                      {lastDraftAt
                        ? ` · ${lastDraftAt.toLocaleTimeString()}`
                        : ''}
                    </Badge>
                  ) : null
                ) : formState.isDirty ? (
                  <Badge
                    variant='outline'
                    className='border-amber-500/40 text-amber-700 dark:text-amber-300'
                  >
                    Cambios sin guardar
                  </Badge>
                ) : null}
              </div>
              <p className='text-xs text-muted-foreground sm:text-sm'>
                {isCreateMode
                  ? 'Tu progreso se guarda localmente en el navegador · ⌘S / Ctrl+S para guardar.'
                  : 'Actualiza el contenido, SEO o estado de publicación · ⌘S / Ctrl+S para guardar.'}
              </p>
            </div>
          </div>

          <div className='flex flex-wrap items-center gap-2 sm:shrink-0'>
            {isCreateMode && draftState !== 'idle' && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={handleDiscardDraft}
                className='h-9 gap-1.5 text-muted-foreground hover:text-destructive'
              >
                <RotateCcw className='h-3.5 w-3.5' />
                Descartar
              </Button>
            )}
            {id && (
              <Button
                variant='outline'
                size='sm'
                className='h-9 gap-1.5'
                asChild
              >
                <Link href={`/dashboard/notices/${id}/preview`}>
                  <Eye className='h-4 w-4' />
                  Previsualizar
                </Link>
              </Button>
            )}
            {id && watchedPublished && effectiveSlug && (
              <Button
                variant='outline'
                size='sm'
                className='h-9 gap-1.5'
                asChild
              >
                <Link
                  href={`/notices/${encodeURIComponent(effectiveSlug)}`}
                  target='_blank'
                  rel='noopener noreferrer'
                >
                  <ExternalLink className='h-3.5 w-3.5' />
                  Ver pública
                </Link>
              </Button>
            )}
            <Button
              size='sm'
              onClick={handleSave}
              disabled={saveState === 'saving'}
              className='h-9 gap-1.5 px-4'
            >
              {saveState === 'saving' ? (
                <Loader2 className='h-4 w-4 animate-spin' />
              ) : (
                <Save className='h-4 w-4' />
              )}
              {isCreateMode ? 'Crear noticia' : 'Guardar cambios'}
            </Button>
          </div>
        </header>

        <div className='grid gap-6 lg:grid-cols-12'>
          {/* Main Column: Details + SEO Slug + Rich Text Editor */}
          <div className='space-y-6 lg:col-span-8'>
            <Card>
              <CardHeader>
                <CardTitle>Detalles y SEO</CardTitle>
                <CardDescription>
                  Define el título, la URL amigable (máx. {MAX_SEO_SLUG_LENGTH}{' '}
                  caracteres) y la descripción para buscadores.
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                {/* Title */}
                <div className='space-y-1.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <Label htmlFor='notice-title'>Título *</Label>
                    <span
                      className={`text-xs tabular-nums ${
                        titleLen > 0 && titleLen < MIN_TEXT_LENGTH
                          ? 'text-destructive'
                          : titleLen > 70
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {titleLen} caracteres{' '}
                      {titleLen > 70 ? '(título largo)' : '(ideal 45–65)'}
                    </span>
                  </div>
                  <Controller
                    control={control}
                    name='title'
                    render={({ field }) => (
                      <Input
                        {...field}
                        id='notice-title'
                        type='text'
                        maxLength={255}
                        className='h-10 w-full text-base font-medium'
                        placeholder='Ej: Gran asamblea general de comuneros para obras 2026'
                        onChange={(e) => {
                          field.onChange(e);
                          if (fieldErrors.title) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              title: undefined
                            }));
                          }
                        }}
                      />
                    )}
                  />
                  {fieldErrors.title && (
                    <p className='text-xs text-destructive'>
                      {fieldErrors.title}
                    </p>
                  )}
                </div>

                {/* SEO Slug */}
                <div className='space-y-1.5'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <Label
                      htmlFor='notice-slug'
                      className='flex items-center gap-1.5'
                    >
                      Slug / URL SEO
                      <Badge
                        variant='outline'
                        className={`h-5 px-1.5 text-[10px] font-normal ${
                          slugLen > 0 && slugLen <= MAX_SEO_SLUG_LENGTH
                            ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : ''
                        }`}
                      >
                        {slugLen}/{MAX_SEO_SLUG_LENGTH}
                      </Badge>
                    </Label>
                    <button
                      type='button'
                      onClick={() => {
                        setIsSlugManual(false);
                        setValue('slug', suggestedSlug, { shouldDirty: true });
                      }}
                      className='inline-flex items-center gap-1 text-xs text-primary hover:underline'
                      title='Regenerar slug SEO recortado automáticamente desde el título'
                    >
                      {isSlugManual ? (
                        <RefreshCw className='h-3 w-3' />
                      ) : (
                        <Sparkles className='h-3 w-3' />
                      )}
                      {isSlugManual ? 'Regenerar del título' : 'Auto SEO'}
                    </button>
                  </div>

                  <Controller
                    control={control}
                    name='slug'
                    render={({ field }) => (
                      <div className='flex items-center overflow-hidden rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1'>
                        <span className='select-none border-r bg-muted/50 px-2.5 py-2 text-xs text-muted-foreground'>
                          /notices/
                        </span>
                        <Input
                          {...field}
                          id='notice-slug'
                          type='text'
                          maxLength={MAX_SEO_SLUG_LENGTH}
                          autoCapitalize='none'
                          autoCorrect='off'
                          spellCheck={false}
                          className='h-9 border-0 shadow-none focus-visible:ring-0'
                          placeholder='se-genera-automaticamente-del-titulo'
                          onChange={(e) => {
                            const cleaned = sanitizeSlugInput(e.target.value);
                            setIsSlugManual(cleaned.length > 0);
                            field.onChange(cleaned);
                          }}
                          onBlur={(e) => {
                            field.onBlur();
                            const trimmed = toSeoSlug(e.target.value);
                            if (trimmed !== e.target.value) {
                              field.onChange(trimmed);
                            }
                          }}
                        />
                      </div>
                    )}
                  />
                  <p className='text-[11px] text-muted-foreground'>
                    Se recorta automáticamente por palabras completas (máx.{' '}
                    {MAX_SEO_SLUG_LENGTH} caracteres) para mantener URLs limpias
                    en Google.
                    {!isCreateMode &&
                      ' Cambiar el slug de una noticia publicada modifica su enlace.'}
                  </p>
                </div>

                {/* Description */}
                <div className='space-y-1.5'>
                  <div className='flex items-center justify-between gap-2'>
                    <Label htmlFor='notice-description'>
                      Descripción / Meta descripción *
                    </Label>
                    <span
                      className={`text-xs tabular-nums ${
                        descLen > 0 && descLen < MIN_TEXT_LENGTH
                          ? 'text-destructive'
                          : descLen > 160
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {descLen} / 160 caracteres
                    </span>
                  </div>
                  <Controller
                    control={control}
                    name='description'
                    render={({ field }) => (
                      <Textarea
                        {...field}
                        id='notice-description'
                        className='min-h-[104px]'
                        placeholder='Resumen claro de la noticia (aparece en las tarjetas y resultados de búsqueda)...'
                        onChange={(e) => {
                          field.onChange(e);
                          if (fieldErrors.description) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              description: undefined
                            }));
                          }
                        }}
                      />
                    )}
                  />
                  {fieldErrors.description && (
                    <p className='text-xs text-destructive'>
                      {fieldErrors.description}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Rich Content Card */}
            <Card>
              <CardHeader>
                <CardTitle>Contenido *</CardTitle>
                <CardDescription>
                  Redacta el cuerpo completo de la noticia e inserta imágenes o
                  encabezados.
                </CardDescription>
                <CardAction>
                  <span className='text-xs tabular-nums text-muted-foreground'>
                    ~{readingMinutes} min · {plainContentLength} car.
                  </span>
                </CardAction>
              </CardHeader>
              <CardContent className='space-y-2'>
                <div className='overflow-hidden rounded-lg border'>
                  <Controller
                    control={control}
                    name='content'
                    render={({ field }) => (
                      <TiptapEditor
                        key={editorKey}
                        ref={editorRef}
                        ssr={true}
                        output='html'
                        placeholder={{
                          paragraph: 'Escribe tu noticia aquí...',
                          imageCaption: 'Pie de foto (opcional)'
                        }}
                        contentMinHeight={340}
                        contentMaxHeight={720}
                        onContentChange={(val) => {
                          field.onChange(val);
                          if (fieldErrors.content) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              content: undefined
                            }));
                          }
                        }}
                        initialContent={field.value}
                      />
                    )}
                  />
                </div>
                {fieldErrors.content && (
                  <p className='text-xs text-destructive'>
                    {fieldErrors.content}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar: Publication settings + Cover Image + Google SERP Preview */}
          <div className='space-y-5 lg:sticky lg:top-4 lg:col-span-4 lg:self-start'>
            <Card>
              <CardHeader>
                <CardTitle>Publicación</CardTitle>
                <CardDescription>
                  Controla la visibilidad y categoría de la noticia.
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-4'>
                <Controller
                  control={control}
                  name='published'
                  render={({ field }) => (
                    <div className='flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2.5'>
                      <div className='space-y-0.5'>
                        <Label
                          htmlFor='published'
                          className='cursor-pointer text-sm font-medium'
                        >
                          {field.value ? 'Publicada' : 'Borrador'}
                        </Label>
                        <p className='text-xs text-muted-foreground'>
                          {field.value
                            ? 'Visible en el portal público'
                            : 'Solo visible en el panel'}
                        </p>
                      </div>
                      <Switch
                        id='published'
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </div>
                  )}
                />

                <div className='space-y-1.5'>
                  <Label htmlFor='notice-type'>Categoría</Label>
                  <Controller
                    control={control}
                    name='type'
                    render={({ field }) => (
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <SelectTrigger id='notice-type' className='h-9 w-full'>
                          <SelectValue placeholder='Seleccionar categoría' />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Tipo de publicación</SelectLabel>
                            {Object.values(NoticeType).map((type) => (
                              <SelectItem key={type} value={type}>
                                {type}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Imagen de portada</CardTitle>
                <CardDescription>
                  Formato 16:9 recomendado para tarjetas y redes sociales.
                </CardDescription>
              </CardHeader>
              <CardContent className='space-y-3'>
                <Controller
                  control={control}
                  name='coverImageUrl'
                  render={({ field }) => (
                    <>
                      <div className='relative aspect-video w-full overflow-hidden rounded-lg border bg-muted'>
                        <Image
                          src={field.value || '/not-found-1.webp'}
                          alt='Portada de la noticia'
                          fill
                          className='object-cover'
                          unoptimized={isLocalImageUrl(field.value)}
                        />
                      </div>
                      <div className='flex gap-2'>
                        <Button
                          type='button'
                          variant='outline'
                          onClick={() => setOpenDialog(true)}
                          className='flex-1 gap-1.5'
                        >
                          <ImagePlus className='h-4 w-4' />
                          {field.value
                            ? 'Cambiar imagen'
                            : 'Seleccionar imagen'}
                        </Button>
                        {field.value && (
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            onClick={() => field.onChange('')}
                            title='Quitar imagen de portada'
                            className='text-muted-foreground hover:text-destructive'
                          >
                            <Trash2 className='h-4 w-4' />
                          </Button>
                        )}
                      </div>
                      <Dialog
                        key='media-library'
                        open={openDialog}
                        onOpenChange={handleClose}
                      >
                        <MediaLibrary
                          key='media-library-content'
                          onClose={handleClose}
                          onInsert={(image) => {
                            field.onChange(image.url);
                            handleClose();
                          }}
                        />
                      </Dialog>
                    </>
                  )}
                />
              </CardContent>
            </Card>

            {/* Live SEO / Search Preview */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-1.5 text-sm'>
                  <Globe className='h-4 w-4 text-muted-foreground' />
                  Vista previa en buscadores
                </CardTitle>
                <CardDescription className='text-xs'>
                  Así aparecerá el enlace en Google y al compartirlo.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className='space-y-1 rounded-lg border bg-muted/20 p-3'>
                  <p className='truncate text-xs text-emerald-700 dark:text-emerald-400'>
                    https://{publicHost}/notices/
                    <span className='font-medium'>
                      {effectiveSlug || 'slug-de-la-noticia'}
                    </span>
                  </p>
                  <p className='line-clamp-2 text-sm font-medium text-blue-700 dark:text-blue-400'>
                    {watchedTitle.trim() || 'Título de la noticia'} | Comuna
                    Bambil Collao
                  </p>
                  <p className='line-clamp-3 text-xs text-muted-foreground'>
                    {watchedDescription.trim() ||
                      'Escribe una descripción clara de entre 120 y 160 caracteres para mejorar la visibilidad en buscadores.'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
