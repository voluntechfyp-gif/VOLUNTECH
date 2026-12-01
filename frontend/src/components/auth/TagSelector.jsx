import React, { useState } from 'react';
import { Plus, X, Check } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * Interactive Tag Chip Selector for Skills, Interests, and Focus Areas
 */
export const TagSelector = ({
  label,
  helperText,
  availableTags = [],
  selectedTags = [],
  onChange,
  maxTags = 15,
  allowCustom = true,
  colorScheme = 'brand', // 'brand' | 'emerald'
}) => {
  const [customInput, setCustomInput] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      onChange(selectedTags.filter((t) => t !== tag));
    } else {
      if (selectedTags.length >= maxTags) return;
      onChange([...selectedTags, tag]);
    }
  };

  const handleAddCustom = (e) => {
    e?.preventDefault();
    const trimmed = customInput.trim();
    if (!trimmed) return;
    if (!selectedTags.includes(trimmed) && selectedTags.length < maxTags) {
      onChange([...selectedTags, trimmed]);
    }
    setCustomInput('');
    setShowCustomInput(false);
  };

  const activeStyles =
    colorScheme === 'emerald'
      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
      : 'bg-brand-600 text-white border-brand-600 shadow-sm';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        {label && (
          <label className="block text-xs font-semibold text-surface-700">
            {label}{' '}
            <span className="text-[10px] font-normal text-surface-400">
              ({selectedTags.length}/{maxTags})
            </span>
          </label>
        )}
        {helperText && (
          <span className="text-[10px] text-surface-400">{helperText}</span>
        )}
      </div>

      {/* Tag Chips Container */}
      <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-surface-50 border border-surface-200 min-h-[46px]">
        {availableTags.map((tag) => {
          const isSelected = selectedTags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all select-none',
                isSelected
                  ? activeStyles
                  : 'bg-white text-surface-700 border-surface-200 hover:border-surface-300 hover:bg-surface-100/60'
              )}
            >
              {isSelected ? (
                <Check className="w-3 h-3 shrink-0" />
              ) : (
                <Plus className="w-3 h-3 shrink-0 text-surface-400" />
              )}
              <span>{tag}</span>
            </button>
          );
        })}

        {/* Selected Custom Tags (if not in availableTags) */}
        {selectedTags
          .filter((tag) => !availableTags.includes(tag))
          .map((tag) => (
            <span
              key={tag}
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border',
                activeStyles
              )}
            >
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => toggleTag(tag)}
                className="hover:opacity-80 p-0.5 rounded-full"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}

        {/* Custom Tag Input Trigger */}
        {allowCustom && selectedTags.length < maxTags && (
          <>
            {showCustomInput ? (
              <form onSubmit={handleAddCustom} className="inline-flex items-center gap-1">
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Custom tag..."
                  className="px-2 py-0.5 text-xs bg-white border border-brand-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-brand-500 w-28"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setShowCustomInput(false);
                  }}
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 text-xs bg-brand-600 text-white rounded-lg hover:bg-brand-700"
                >
                  Add
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowCustomInput(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-dashed border-surface-300 text-surface-500 hover:border-brand-400 hover:text-brand-600 bg-white"
              >
                <Plus className="w-3 h-3" />
                <span>Custom</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
