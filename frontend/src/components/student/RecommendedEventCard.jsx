import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  MapPin,
  Calendar,
  Check,
  Trees,
  GraduationCap,
  Laptop,
  Stethoscope,
  Package,
  HeartHandshake,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { cn } from '../../utils/cn';

const CATEGORY_CARD_THEME = {
  Environmental: {
    gradient: 'from-emerald-100 via-teal-50 to-emerald-200/80',
    icon: Trees,
    iconColor: 'text-emerald-600/80',
    orgBadge: 'bg-emerald-600 text-white',
  },
  Education: {
    gradient: 'from-blue-100 via-indigo-50 to-sky-200/80',
    icon: GraduationCap,
    iconColor: 'text-brand-600/80',
    orgBadge: 'bg-brand-600 text-white',
  },
  Technical: {
    gradient: 'from-indigo-100 via-violet-50 to-blue-200/80',
    icon: Laptop,
    iconColor: 'text-indigo-600/80',
    orgBadge: 'bg-indigo-600 text-white',
  },
  Healthcare: {
    gradient: 'from-rose-100 via-pink-50 to-rose-200/80',
    icon: Stethoscope,
    iconColor: 'text-rose-600/80',
    orgBadge: 'bg-rose-600 text-white',
  },
  Humanitarian: {
    gradient: 'from-amber-100 via-orange-50 to-amber-200/80',
    icon: Package,
    iconColor: 'text-amber-600/80',
    orgBadge: 'bg-amber-600 text-white',
  },
  Management: {
    gradient: 'from-purple-100 via-fuchsia-50 to-indigo-100',
    icon: HeartHandshake,
    iconColor: 'text-purple-600/80',
    orgBadge: 'bg-purple-600 text-white',
  },
};

function formatShortDate(isoDate) {
  if (!isoDate) return 'Upcoming Session';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Upcoming Session';
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * AI Recommended Opportunity Card for the Student Home Dashboard (VT-FE-17)
 * Renders match percentage pill, category artwork header, matched vs neutral
 * skill chips, capacity meter, and deep link to event details.
 */
export const RecommendedEventCard = ({ card }) => {
  const theme = CATEGORY_CARD_THEME[card.category] || CATEGORY_CARD_THEME.Education;
  const HeaderIcon = theme.icon;

  const matchBadgeClass =
    card.matchTier === 'top'
      ? 'bg-white/95 text-brand-700 border-brand-200/90'
      : card.matchTier === 'strong'
      ? 'bg-white/95 text-indigo-700 border-indigo-200/80'
      : 'bg-white/95 text-surface-700 border-surface-200/80';

  return (
    <Card
      hover
      className="p-4 flex flex-col justify-between rounded-2xl border-surface-200/90 bg-white group"
    >
      <div className="space-y-3">
        {/* Visual Category Header + AI Match % Score Badge */}
        <div
          className={cn(
            'relative h-28 rounded-xl bg-gradient-to-br flex items-center justify-center overflow-hidden',
            theme.gradient
          )}
        >
          <HeaderIcon
            className={cn(
              'w-10 h-10 transition-transform duration-300 group-hover:scale-110',
              theme.iconColor
            )}
          />

          <div
            className={cn(
              'absolute top-2 left-2 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border backdrop-blur-xs shadow-xs flex items-center gap-1',
              matchBadgeClass
            )}
          >
            <Sparkles className="w-3 h-3 text-brand-600 shrink-0" />
            <span>{card.matchPercent}% Match</span>
          </div>

          {card.isCityMatched && (
            <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-600/90 text-white shadow-2xs">
              Local
            </div>
          )}

          <div
            title={card.orgName}
            className={cn(
              'absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-2xs',
              theme.orgBadge
            )}
          >
            {card.orgInitials}
          </div>
        </div>

        {/* Title, NGO, Venue & Time */}
        <div>
          <div className="flex items-start gap-1.5">
            <h3
              title={card.title}
              className="font-bold text-sm text-surface-900 leading-snug line-clamp-2 flex-1"
            >
              {card.title}
            </h3>
            <Check
              title="Verified NGO Event"
              className="w-3.5 h-3.5 text-brand-600 shrink-0 mt-0.5"
            />
          </div>

          <p className="text-[11px] font-semibold text-surface-500 truncate mt-0.5">
            {card.orgName}
          </p>

          <div className="mt-2 space-y-1 text-xs text-surface-500">
            <p className="flex items-center gap-1.5">
              <MapPin
                className={cn(
                  'w-3 h-3 shrink-0',
                  card.isCityMatched ? 'text-emerald-600' : 'text-surface-400'
                )}
              />
              <span className="truncate">
                {card.city}
                {card.format ? ` • ${card.format}` : ''}
              </span>
            </p>
            <p className="flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-surface-400 shrink-0" />
              <span className="truncate">{formatShortDate(card.startDate)}</span>
            </p>
          </div>
        </div>

        {/* Matched Skill Chips vs Additional Event Skills */}
        <div className="space-y-1">
          {card.matchedSkillCount > 0 && (
            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
              {card.matchedSkillCount} Matched Skill{card.matchedSkillCount > 1 ? 's' : ''}
            </p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {card.skillChips.map((chip) => (
              <span
                key={chip.id}
                title={
                  chip.matched
                    ? `Matches your profile skill: ${chip.label}`
                    : `Required skill: ${chip.label}`
                }
                className={cn(
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors',
                  chip.matched
                    ? 'bg-brand-50 text-brand-700 border-brand-200'
                    : 'bg-surface-100 text-surface-600 border-transparent'
                )}
              >
                {chip.matched && <Check className="w-2.5 h-2.5 text-brand-600 shrink-0" />}
                <span>{chip.label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Capacity Progress & Details Link */}
      <div className="pt-3 border-t border-surface-100 mt-3 space-y-2.5">
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] font-semibold text-surface-500">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-surface-400" />
              <span>+{card.hoursAwarded} hrs</span>
            </span>
            <span className="text-surface-700 font-bold">
              {card.capacity.filled}/{card.capacity.total} spots
            </span>
          </div>
          <div className="w-full bg-surface-100 h-1.5 rounded-full overflow-hidden">
            <div
              className={cn('h-1.5 rounded-full transition-all', card.capacity.barColorClass)}
              style={{ width: `${card.capacity.percentage}%` }}
            />
          </div>
        </div>

        <Link
          to={`/student/events/details/${card._id}`}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-surface-50 hover:bg-brand-50 text-xs font-bold text-surface-800 hover:text-brand-700 border border-surface-200/80 hover:border-brand-200 transition-colors"
        >
          <span>View Opportunity</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </Card>
  );
};

export default RecommendedEventCard;
