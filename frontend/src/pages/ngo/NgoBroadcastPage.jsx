import React from 'react';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Megaphone, Send, ShieldCheck } from 'lucide-react';

export const NgoBroadcastPage = () => {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          Broadcast Messaging
        </h1>
        <p className="text-xs text-surface-500 mt-1">
          Send emergency alerts or logistics updates to volunteers registered for your initiatives.
        </p>
      </div>

      <Card className="p-6 space-y-4">
        <Input label="Subject / Announcement Title" placeholder="e.g. Venue Change Notice" required />

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-surface-700">Message Body</label>
          <textarea
            rows={5}
            className="w-full text-sm bg-white border border-surface-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="Write announcement message here..."
          />
        </div>

        <div className="flex items-center gap-4 text-xs pt-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="rounded text-brand-600" />
            <span>Send In-App Notification</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" defaultChecked className="rounded text-brand-600" />
            <span>Send Email via SendGrid</span>
          </label>
        </div>

        <div className="pt-4 border-t border-surface-100 flex justify-end">
          <Button leftIcon={Send} onClick={() => alert('Broadcast Dispatched!')}>
            Dispatch Broadcast
          </Button>
        </div>
      </Card>
    </div>
  );
};
