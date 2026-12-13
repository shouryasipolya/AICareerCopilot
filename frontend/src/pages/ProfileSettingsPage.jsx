import React, { useState, useEffect } from 'react';
import AppLayout from '../components/AppLayout';
import AiErrorAlert from '../components/AiErrorAlert';
import { profileApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Save, CheckCircle2, Plus, X } from 'lucide-react';

export default function ProfileSettingsPage() {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    full_name: '',
    education: '',
    current_role: '',
    experience_years: 0,
    skills: [],
    interests: [],
    career_goals: [],
    target_industry: '',
    preferred_locations: '',
    bio: '',
    readiness_score: 40,
  });

  const [newSkill, setNewSkill] = useState('');
  const [newInterest, setNewInterest] = useState('');
  const [newGoal, setNewGoal] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await profileApi.getProfile();
        setFormData({
          full_name: data.full_name || user?.full_name || '',
          education: data.education || '',
          current_role: data.current_role || '',
          experience_years: data.experience_years || 0,
          skills: data.skills || [],
          interests: data.interests || [],
          career_goals: data.career_goals || [],
          target_industry: data.target_industry || '',
          preferred_locations: data.preferred_locations || '',
          bio: data.bio || '',
          readiness_score: data.readiness_score || 40,
        });
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [user?.full_name]);

  const addTag = (field, value, setter) => {
    const trimmed = value.trim();
    if (trimmed && !formData[field].includes(trimmed)) {
      setFormData((prev) => ({ ...prev, [field]: [...prev[field], trimmed] }));
      setter('');
    }
  };

  const removeTag = (field, item) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((v) => v !== item),
    }));
  };

  const handleTagKeyDown = (e, field, value, setter) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(field, value, setter);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError(null);
    try {
      const res = await profileApi.updateProfile({
        full_name: formData.full_name.trim() || undefined,
        education: formData.education,
        current_role: formData.current_role,
        experience_years: Number(formData.experience_years) || 0,
        skills: formData.skills,
        interests: formData.interests,
        career_goals: formData.career_goals,
        target_industry: formData.target_industry,
        preferred_locations: formData.preferred_locations,
        bio: formData.bio,
      });
      setFormData((prev) => ({
        ...prev,
        full_name: res.full_name || prev.full_name,
        readiness_score: res.readiness_score,
      }));
      await refreshUser();
      setMessage('Profile updated and saved to database.');
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Profile & Career Preferences" subtitle="Loading your profile...">
        <main className="flex-1 p-4 sm:p-8 max-w-5xl w-full mx-auto">
          <div className="h-64 rounded-3xl bg-slate-200/70 animate-pulse" />
        </main>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Profile & Career Preferences"
      subtitle="Configure your background, skills, interests, and target roles"
    >
      <main className="flex-1 p-4 sm:p-8 max-w-5xl w-full mx-auto space-y-8">
        {message && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {error && <AiErrorAlert error={error} onDismiss={() => setError(null)} />}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Readiness Summary */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-navy-900">Career Profile Completeness</h3>
              <p className="text-xs text-slate-500">
                Your saved skills, education, and goals power personalized AI recommendations.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-2xl font-black text-brand-600">{formData.readiness_score}%</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700">
                Readiness
              </span>
            </div>
          </div>

          {/* Core Details */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft space-y-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Professional Background
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Highest Education</label>
                <input
                  type="text"
                  value={formData.education}
                  onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                  placeholder="e.g. B.Tech in Computer Science"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Current Title / Role</label>
                <input
                  type="text"
                  value={formData.current_role}
                  onChange={(e) => setFormData({ ...formData, current_role: e.target.value })}
                  placeholder="e.g. CS Final-Year Student or Junior Developer"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Years of Experience</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="60"
                  value={formData.experience_years}
                  onChange={(e) => setFormData({ ...formData, experience_years: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Target Industry</label>
                <input
                  type="text"
                  value={formData.target_industry}
                  onChange={(e) => setFormData({ ...formData, target_industry: e.target.value })}
                  placeholder="e.g. AI / SaaS / FinTech"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Locations</label>
                <input
                  type="text"
                  value={formData.preferred_locations}
                  onChange={(e) => setFormData({ ...formData, preferred_locations: e.target.value })}
                  placeholder="e.g. Remote, Bengaluru, San Francisco"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Professional Bio</label>
              <textarea
                rows={3}
                value={formData.bio}
                onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                placeholder="Summarize your technical focus, projects, and career objectives..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-500"
              ></textarea>
            </div>
          </div>

          {/* Skills */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Skills & Technologies ({formData.skills.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {formData.skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => removeTag('skills', skill)}
                    className="hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => handleTagKeyDown(e, 'skills', newSkill, setNewSkill)}
                placeholder="Add skill (press Enter or click Add)..."
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs w-full sm:w-72 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                type="button"
                onClick={() => addTag('skills', newSkill, setNewSkill)}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Skill</span>
              </button>
            </div>
          </div>

          {/* Interests & Goals */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Technical Interests
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {formData.interests.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => removeTag('interests', item)}
                      className="hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  onKeyDown={(e) => handleTagKeyDown(e, 'interests', newInterest, setNewInterest)}
                  placeholder="e.g. Generative AI"
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs flex-1 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <button
                  type="button"
                  onClick={() => addTag('interests', newInterest, setNewInterest)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Career Goals
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {formData.career_goals.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() => removeTag('career_goals', item)}
                      className="hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  onKeyDown={(e) => handleTagKeyDown(e, 'career_goals', newGoal, setNewGoal)}
                  placeholder="e.g. Backend Engineer"
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs flex-1 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <button
                  type="button"
                  onClick={() => addTag('career_goals', newGoal, setNewGoal)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-700 hover:to-violet-700 text-white text-sm font-bold shadow-md shadow-brand-500/25 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Profile...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </main>
    </AppLayout>
  );
}
