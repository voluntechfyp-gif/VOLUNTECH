import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { User, MapPin, Sparkles, Plus, BookOpen } from 'lucide-react';

export const StudentProfilePage = () => {
  const { user, profile } = useAuth();

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-surface-900 tracking-tight">
          My Academic Profile & Skills
        </h1>
        <p className="text-xs text-surface-500 mt-1">
          Manage your skills taxonomy and availability to train your AI recommendation feed.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Profile Card (Matching "Student Profile.png") */}
        <Card className="p-6 text-center space-y-4">
          <div className="w-20 h-20 rounded-full bg-brand-100 border-4 border-brand-200 mx-auto flex items-center justify-center text-brand-700 font-black text-2xl">
            {user?.name ? user.name.charAt(0) : 'S'}
          </div>
          <div>
            <h2 className="text-base font-extrabold text-surface-900">{user?.name}</h2>
            <p className="text-xs text-brand-600 font-semibold">{profile?.department || 'Student'}</p>
            <p className="text-xs text-surface-400 mt-1 flex items-center justify-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{profile?.city || 'Pakistan'}</span>
            </p>
          </div>

          <div className="pt-4 border-t border-surface-100 text-left space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-surface-400">Roll Number:</span>
              <span className="font-bold text-surface-800">{profile?.registrationNumber || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-surface-400">University:</span>
              <span className="font-bold text-surface-800 truncate max-w-[150px]">{profile?.universityName || 'NUST'}</span>
            </div>
          </div>
        </Card>

        {/* Right: Skills Taxonomy & Interests */}
        <div className="md:col-span-2 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-surface-900">Registered Skills</h3>
                <p className="text-xs text-surface-500">Skills validated against master taxonomy</p>
              </div>
              <Button size="sm" variant="outline" leftIcon={Plus}>
                Add Skill
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {(profile?.skillTags && profile.skillTags.length > 0
                ? profile.skillTags
                : ['web development', 'teaching', 'first aid', 'python']
              ).map((skill) => (
                <Badge key={skill} variant="primary" size="md">
                  {skill}
                </Badge>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-600" />
              <h3 className="text-base font-bold text-surface-900">AI Recommendation Engine</h3>
            </div>
            <p className="text-xs text-surface-600 leading-relaxed">
              Your profile vector uses TF-IDF analysis to calculate cosine similarity with available NGO events.
              Keeping your city and skills current ensures you receive notifications for local initiatives.
            </p>
            <Button variant="secondary" size="sm">
              Recalculate AI Matches
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};
