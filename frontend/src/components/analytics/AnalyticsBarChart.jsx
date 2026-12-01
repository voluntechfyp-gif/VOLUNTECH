import React from 'react';
import { cn } from '../../utils/cn';

/**
 * Lightweight Responsive Bar Visualization Component (VT-FE-21)
 * Used across NGO Analytics and University Admin Analytics dashboards.
 */
export const AnalyticsBarChart = ({
  items = [],
  barColorClass = 'bg-brand-600',
  unitLabel = 'hrs',
  heightClass = 'h-44',
}) => {
  const maxVal = Math.max(
    1,
    ...items.map((item) => Number(item.value) || 0)
  );

  return (
    <div className="space-y-2">
      <div
        className={cn(
          'w-full flex items-end justify-between gap-2 sm:gap-3 pt-4 pb-1 px-1',
          heightClass
        )}
      >
        {items.map((item) => {
          const val = Math.max(0, Number(item.value) || 0);
          const pct = Math.max(8, Math.round((val / maxVal) * 100));

          return (
            <div
              key={item.label}
              className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group min-w-0"
            >
              <span className="text-[10px] font-bold text-surface-500 opacity-85 group-hover:opacity-100 tabular-nums truncate">
                {val.toLocaleString()}
                {unitLabel ? ` ${unitLabel}` : ''}
              </span>

              <div className="w-full max-w-[44px] flex-1 flex items-end bg-surface-100/80 rounded-xl overflow-hidden p-0.5">
                <div
                  title={`${item.label}: ${val} ${unitLabel}`}
                  className={cn(
                    'w-full rounded-lg transition-all duration-500 group-hover:brightness-110',
                    barColorClass
                  )}
                  style={{ height: `${pct}%` }}
                />
              </div>

              <span className="text-[11px] font-bold text-surface-600 truncate">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AnalyticsBarChart;
