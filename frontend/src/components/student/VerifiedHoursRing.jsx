import React from 'react';
import { Award, Clock } from 'lucide-react';
import { cn } from '../../utils/cn';

const CATEGORY_COLOR_DOTS = {
  Education: 'bg-brand-600',
  Technical: 'bg-emerald-500',
  Environment: 'bg-teal-500',
  Healthcare: 'bg-amber-500',
  Community: 'bg-indigo-500',
};

/**
 * SVG Circular Verified Hours Ring & Impact Distribution Card (VT-FE-19)
 */
export const VerifiedHoursRing = ({
  ring,
  impactBreakdown = [],
  className = '',
}) => {
  const svgSize = 136;
  const center = svgSize / 2;
  const strokeWidth = 11;

  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-surface-200 p-5 shadow-xs flex flex-col justify-between space-y-4',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-surface-900">
            Verified Hours Ring
          </h3>
          <p className="text-[11px] text-surface-500">
            Progress to {ring.nextMilestoneName}
          </p>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-bold">
          {ring.progressPercent}%
        </span>
      </div>

      {/* Circular SVG Ring */}
      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="relative flex items-center justify-center shrink-0">
          <svg
            width={svgSize}
            height={svgSize}
            viewBox={`0 0 ${svgSize} ${svgSize}`}
            role="img"
            aria-label={`${ring.approvedHours} of ${ring.targetHours} verified volunteer hours`}
            className="-rotate-90"
          >
            <defs>
              <linearGradient id="verifiedHoursGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>

            {/* Background Track */}
            <circle
              cx={center}
              cy={center}
              r={ring.radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth={strokeWidth}
            />

            {/* Progress Arc */}
            <circle
              cx={center}
              cy={center}
              r={ring.radius}
              fill="none"
              stroke="url(#verifiedHoursGradient)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={ring.strokeDasharray}
              strokeDashoffset={ring.strokeDashoffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-black text-surface-900 tabular-nums leading-none">
              {ring.approvedHours}h
            </span>
            <span className="text-[10px] font-bold text-surface-400 mt-1">
              of {ring.targetHours}h goal
            </span>
          </div>
        </div>

        {/* Category Impact Distribution */}
        <div className="flex-1 w-full space-y-2.5 min-w-0">
          {impactBreakdown.length > 0 ? (
            impactBreakdown.slice(0, 4).map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-surface-700 truncate">
                    <span
                      className={cn(
                        'w-2 h-2 rounded-full shrink-0',
                        CATEGORY_COLOR_DOTS[item.category] || 'bg-surface-400'
                      )}
                    />
                    <span className="truncate">{item.category}</span>
                  </span>
                  <span className="font-bold text-surface-900 tabular-nums shrink-0">
                    {item.hours}h
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-100 overflow-hidden">
                  <div
                    className={cn(
                      'h-1.5 rounded-full',
                      CATEGORY_COLOR_DOTS[item.category] || 'bg-brand-500'
                    )}
                    style={{ width: `${item.sharePercent}%` }}
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="text-xs text-surface-500 space-y-1">
              <p className="font-semibold text-surface-700">No verified hours yet</p>
              <p className="text-[11px]">
                Complete QR check-in/out shifts and await University Admin approval to fill your ring.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Ring Footer Callout */}
      <div className="pt-2.5 border-t border-surface-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1 font-semibold text-surface-600">
          <Award className="w-3.5 h-3.5 text-brand-600" />
          <span>
            {ring.hoursRemaining > 0
              ? `${ring.hoursRemaining}h to unlock ${ring.nextMilestoneName}`
              : 'All milestone tiers unlocked!'}
          </span>
        </span>
        {ring.pendingHours > 0 && (
          <span className="inline-flex items-center gap-1 font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
            <Clock className="w-3 h-3" />
            <span>+{ring.pendingHours}h pending</span>
          </span>
        )}
      </div>
    </div>
  );
};

export default VerifiedHoursRing;
