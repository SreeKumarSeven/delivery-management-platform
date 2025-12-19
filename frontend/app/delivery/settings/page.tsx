'use client';

import { GoogleCalendarSync } from '@/components/delivery/GoogleCalendarSync';

export default function DeliverySettingsPage() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Settings</h1>
      
      <div className="max-w-2xl space-y-6">
        <GoogleCalendarSync />
      </div>
    </div>
  );
}
