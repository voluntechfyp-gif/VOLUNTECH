import React, { useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Search, MapPin, Calendar, Clock, Filter, Sparkles, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const StudentOpportunitiesPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Technical', 'Healthcare', 'Education', 'Environment', 'Humanitarian'];

  return (
    <div className="space-y-6">
      {/* Header Matching "Student Opportunities.png" */}
      <div className="text-center max-w-2xl mx-auto space-y-2 py-4">
        <h1 className="text-3xl font-extrabold text-surface-900 tracking-tight">
          Find Your Next Impact
        </h1>
        <p className="text-xs text-surface-500">
          Discover AI-matched volunteer opportunities tailored to your skills, university degree, and availability.
        </p>

        {/* Big Search Bar */}
        <div className="pt-3">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              placeholder="Search opportunities, partner NGOs, required skills..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 bg-white border border-surface-200 rounded-2xl shadow-card text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-all placeholder:text-surface-400"
            />
          </div>
          <div className="flex items-center justify-center gap-1.5 mt-2.5 text-[11px] text-surface-400">
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            <span>Try: "Web development for healthcare camps in Islamabad"</span>
          </div>
        </div>
      </div>

      {/* Category Pills Filter */}
      <div className="flex items-center justify-center flex-wrap gap-2 pt-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              selectedCategory === cat
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-white text-surface-600 hover:bg-surface-100 border border-surface-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Opportunities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-4">
        {/* Sample Card 1 */}
        <Card hover className="p-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="primary" dot>
                98% AI Match
              </Badge>
              <span className="text-[11px] text-surface-400">Capacity: 12/20</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-surface-900 leading-snug">
                Community Coding Bootcamp 2026
              </h3>
              <p className="text-xs text-brand-600 font-semibold flex items-center gap-1.5 mt-1">
                <Building2 className="w-3.5 h-3.5" />
                <span>Edhi Youth Foundation</span>
              </p>
            </div>
            <p className="text-xs text-surface-500 line-clamp-2">
              Guide high school students through foundational programming concepts in web development.
            </p>
            <div className="space-y-1.5 text-xs text-surface-600 pt-2 border-t border-surface-100">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-surface-400" />
                <span>Lahore IT Park, Lahore</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-surface-400" />
                <span>6.0 Verified Hours Awarded</span>
              </div>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-surface-100 flex items-center justify-between">
            <Badge variant="neutral">Technical</Badge>
            <Link to="/student/events/details" className="btn-primary text-xs py-2 px-3.5">
              View & Apply
            </Link>
          </div>
        </Card>

        {/* Sample Card 2 */}
        <Card hover className="p-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="success" dot>
                92% AI Match
              </Badge>
              <span className="text-[11px] text-surface-400">Capacity: 45/50</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-surface-900 leading-snug">
                Clean & Green Tree Plantation Drive
              </h3>
              <p className="text-xs text-brand-600 font-semibold flex items-center gap-1.5 mt-1">
                <Building2 className="w-3.5 h-3.5" />
                <span>Al-Khidmat Foundation</span>
              </p>
            </div>
            <p className="text-xs text-surface-500 line-clamp-2">
              Join environmental advocates in planting native trees to combat urban heat islands.
            </p>
            <div className="space-y-1.5 text-xs text-surface-600 pt-2 border-t border-surface-100">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-surface-400" />
                <span>Fatima Jinnah Park, Islamabad</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-surface-400" />
                <span>5.0 Verified Hours Awarded</span>
              </div>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-surface-100 flex items-center justify-between">
            <Badge variant="neutral">Environment</Badge>
            <Link to="/student/events/details" className="btn-primary text-xs py-2 px-3.5">
              View & Apply
            </Link>
          </div>
        </Card>

        {/* Sample Card 3 */}
        <Card hover className="p-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="warning" dot>
                85% AI Match
              </Badge>
              <span className="text-[11px] text-surface-400">Capacity: 18/30</span>
            </div>
            <div>
              <h3 className="text-base font-bold text-surface-900 leading-snug">
                Medical & First Aid Relief Camp
              </h3>
              <p className="text-xs text-brand-600 font-semibold flex items-center gap-1.5 mt-1">
                <Building2 className="w-3.5 h-3.5" />
                <span>Red Crescent Society</span>
              </p>
            </div>
            <p className="text-xs text-surface-500 line-clamp-2">
              Assist field doctors in crowd management and patient registration for free healthcare outreach.
            </p>
            <div className="space-y-1.5 text-xs text-surface-600 pt-2 border-t border-surface-100">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-surface-400" />
                <span>Community Center, Rawalpindi</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-surface-400" />
                <span>8.0 Verified Hours Awarded</span>
              </div>
            </div>
          </div>
          <div className="pt-4 mt-4 border-t border-surface-100 flex items-center justify-between">
            <Badge variant="neutral">Healthcare</Badge>
            <Link to="/student/events/details" className="btn-primary text-xs py-2 px-3.5">
              View & Apply
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
};
