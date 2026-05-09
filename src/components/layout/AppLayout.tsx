import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';

interface Props {
  children: ReactNode;
}

export function AppLayout({ children }: Props) {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="app-layout__main">
        {children}
      </main>
    </div>
  );
}
