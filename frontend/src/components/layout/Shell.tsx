import { PropsWithChildren } from 'react';

export function Shell({ children }: PropsWithChildren) {
  return <div className="mx-auto max-w-6xl px-4 pb-12 pt-6">{children}</div>;
}
