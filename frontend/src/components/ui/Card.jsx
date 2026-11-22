import React from 'react';
import { cn } from '../../utils/cn';

export const Card = ({ children, className, hover = false, ...props }) => {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-surface-200/80 shadow-card p-5',
        hover && 'transition-all duration-150 hover:shadow-elevated hover:border-surface-300',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ title, subtitle, action, className }) => {
  return (
    <div className={cn('flex items-center justify-between pb-4 border-b border-surface-100', className)}>
      <div>
        {title && <h3 className="text-base font-bold text-surface-900">{title}</h3>}
        {subtitle && <p className="text-xs text-surface-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
};

export const CardBody = ({ children, className }) => {
  return <div className={cn('pt-4', className)}>{children}</div>;
};
