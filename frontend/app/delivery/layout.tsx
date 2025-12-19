'use client';

import { ReactNode } from 'react';
import { DeliverySidebar } from '@/components/delivery/DeliverySidebar';
import { DeliveryTopBar } from '@/components/delivery/DeliveryTopBar';

export default function DeliveryLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--color-bg-page)' }}>
      {/* Sidebar */}
      <DeliverySidebar />
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <DeliveryTopBar />
        
        {/* Page Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
