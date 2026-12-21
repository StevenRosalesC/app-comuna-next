'use client';

import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';

export interface HeadingDetailItem {
  title: string;
  description: string;
}

interface HeadingProps {
  title: string;
  description?: string;
  details?: HeadingDetailItem[];
  project?: string;
}

export const Heading: React.FC<HeadingProps> = ({
  title,
  description,
  details
}) => {
  const [helpOpen, setHelpOpen] = useState(false);
  const hasHelp = Boolean(description || (details && details.length > 0));

  return (
    <div className='min-w-0'>
      <div className='flex items-center gap-1.5'>
        <h2 className='text-xl font-bold tracking-tight sm:text-2xl truncate'>
          {title}
        </h2>
        {hasHelp && (
          <Button
            type='button'
            variant='ghost'
            size='icon'
            onClick={() => setHelpOpen(true)}
            className='h-7 w-7 shrink-0 rounded-full text-muted-foreground hover:text-foreground'
            aria-label={`Información sobre ${title}`}
            title='¿Para qué sirve este módulo?'
          >
            <HelpCircle className='h-4 w-4' />
          </Button>
        )}
      </div>

      {hasHelp && (
        <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
          <DialogContent className='sm:max-w-md'>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              {description && (
                <DialogDescription className='pt-2 text-sm leading-relaxed text-foreground/80'>
                  {description}
                </DialogDescription>
              )}
            </DialogHeader>

            {details && details.length > 0 && (
              <div className='space-y-3 border-t pt-3'>
                {details.map((item) => (
                  <div key={item.title} className='space-y-0.5'>
                    <p className='text-xs font-semibold text-foreground'>
                      {item.title}
                    </p>
                    <p className='text-xs leading-relaxed text-muted-foreground'>
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
