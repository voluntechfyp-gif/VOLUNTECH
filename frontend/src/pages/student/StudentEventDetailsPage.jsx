import React from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Sparkles, MapPin, Calendar, Clock, Building2, ShieldCheck, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const StudentEventDetailsPage = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/student/opportunities"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-surface-500 hover:text-surface-900"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Opportunities</span>
      </Link>

      {/* Hero Header Matching "Event Details.png" */}
      <Card className="overflow-hidden p-0 border-surface-200">
        <div className="h-48 bg-gradient-to-r from-brand-700 via-brand-600 to-indigo-700 p-8 flex flex-col justify-end text-white">
          <Badge variant="primary" className="w-fit bg-white/20 text-white border-transparent mb-2">
            Technical • In-Person
          </Badge>
          <h1 className="text-2xl font-black">Community Coding Bootcamp 2026</h1>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center font-bold text-brand-600 text-lg">
                EY
              </div>
              <div>
                <h3 className="font-bold text-surface-900 flex items-center gap-1.5">
                  Edhi Youth Foundation
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </h3>
                <p className="text-xs text-surface-400">Verified Platform Partner</p>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-base font-bold text-surface-900">About the Opportunity</h2>
              <p className="text-xs text-surface-600 leading-relaxed">
                Join our volunteer mentor cohort to guide high school students in modern web development
                and programming. You will support practical labs in HTML, CSS, and basic JavaScript.
              </p>
            </div>
          </div>

          {/* AI Match Box & Action Card */}
          <div className="space-y-4">
            <Card className="p-5 bg-brand-50/60 border-brand-200 space-y-3">
              <div className="flex items-center gap-2 text-brand-700 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                <span>AI Match Confidence</span>
              </div>
              <p className="text-3xl font-black text-brand-700">95%</p>
              <p className="text-xs text-brand-900">
                Highly recommended based on your skills in Software Engineering, Web Development, and Mentoring.
              </p>
              <Button
                className="w-full py-3"
                onClick={() => alert('Application submitted!')}
              >
                Apply to Event
              </Button>
            </Card>

            <Card className="p-4 space-y-2 text-xs text-surface-600">
              <div className="flex justify-between">
                <span>Awarded Hours:</span>
                <strong className="text-surface-900">6.0 Hours</strong>
              </div>
              <div className="flex justify-between">
                <span>Spots Available:</span>
                <strong className="text-surface-900">12 / 20</strong>
              </div>
            </Card>
          </div>
        </div>
      </Card>
    </div>
  );
};
