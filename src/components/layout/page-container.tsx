import React from 'react';

export default function PageContainer({
  children,
  scrollable: _scrollable = true
}: {
  children: React.ReactNode;
  scrollable?: boolean;
}) {
  return (
    <div className='w-full max-w-full min-w-0 p-3 sm:p-4 md:px-6'>
      {children}
    </div>
  );
}
