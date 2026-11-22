import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Sparkles, Calendar, MapPin, Users, Clock, ArrowRight } from 'lucide-react';

export const NgoCreateEventPage = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Technical',
    description: '',
    city: '',
    address: '',
    startDate: '',
    endDate: '',
    maxVolunteers: 30,
    hoursAwarded: 4,
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          Create Volunteer Opportunity
        </h1>
        <p className="text-xs text-surface-500 mt-1">
          Publish a verified volunteering drive and engage skill-matched university students.
        </p>
      </div>

      {/* Step Wizard (Matching "Create New Event.png") */}
      <div className="flex items-center justify-between border-b border-surface-200 pb-3 text-xs font-semibold">
        <span className={step >= 1 ? 'text-brand-600 font-bold' : 'text-surface-400'}>
          1. Basic Info
        </span>
        <span className={step >= 2 ? 'text-brand-600 font-bold' : 'text-surface-400'}>
          2. Logistics & Dates
        </span>
        <span className={step >= 3 ? 'text-brand-600 font-bold' : 'text-surface-400'}>
          3. Venue Location
        </span>
        <span className={step >= 4 ? 'text-brand-600 font-bold' : 'text-surface-400'}>
          4. Review & Publish
        </span>
      </div>

      <Card className="p-6 space-y-5">
        <Input
          label="Event Title"
          placeholder="e.g. Community Coding Bootcamp"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required
        />

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-surface-700">Description</label>
          <textarea
            rows={4}
            className="w-full text-sm bg-white border border-surface-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-brand-500"
            placeholder="Describe the opportunity, roles, and guidelines..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="City"
            placeholder="e.g. Islamabad"
            value={formData.city}
            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            leftIcon={MapPin}
          />
          <Input
            label="Awarded Verified Hours"
            type="number"
            value={formData.hoursAwarded}
            onChange={(e) => setFormData({ ...formData, hoursAwarded: Number(e.target.value) })}
            leftIcon={Clock}
          />
        </div>

        {/* AI Suggestion Box */}
        <div className="p-4 rounded-xl bg-brand-50 border border-brand-200 flex items-start gap-3 text-xs text-brand-900">
          <Sparkles className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">AI Skill Matching Suggestion</p>
            <p className="text-brand-700 mt-0.5">
              Tagging this event with <strong>"Web Development"</strong> and <strong>"Mentorship"</strong> will increase visibility among 450+ matching students in your region.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-surface-100">
          <Button onClick={() => alert('Event published successfully!')} rightIcon={ArrowRight}>
            Publish Opportunity
          </Button>
        </div>
      </Card>
    </div>
  );
};
