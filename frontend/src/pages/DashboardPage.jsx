import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import AiErrorAlert from '../components/AiErrorAlert';
import { dashboardApi } from '../services/api';
import {
  Sparkles,
  ArrowRight,
  FileText,
  MapPin,
  MessagesSquare,
  Bot
} from 'lucide-react';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await dashboardApi.getOverview();
      setData(res);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <AppLayout title="Career Command Center" subtitle="Loading your workspace...">
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          <div className="h-44 rounded-3xl bg-slate-200/70 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
            <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
            <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
          </div>
        </main>
      </AppLayout>
    );
  }

  const user = data?.user;
  const readiness = data?.readiness_score ?? 40;
  const resume = data?.latest_resume;
  const roadmap = data?.active_roadmap;
  const interviews = data?.interview_stats;
  const nextSteps = data?.recommended_next_steps || [];
  const headlineRole = roadmap?.target_role || user?.target_goal || user?.current_role || 'Your Next Tech Role';

  return (
    <AppLayout
      title="Career Command Center"
      subtitle={`Welcome back, ${user?.full_name || 'Engineer'}`}
    >
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-8">
        {error && <AiErrorAlert error={error} onRetry={loadData} />}

        {/* Welcome & Readiness Hero Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-navy-950 via-navy-900 to-brand-950 text-white p-6 sm:p-10 shadow-soft">
          <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-brand-500/10 to-transparent pointer-events-none"></div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 relative z-10">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-brand-300 text-xs font-semibold mb-4 border border-white/10">
                <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                Career Readiness Assessment
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
                Building toward{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-violet-300">
                  {headlineRole}
                </span>
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed mb-5">
                Track your profile completeness, ATS resume score, roadmap checkpoints, and mock interview averages in one place.
              </p>
              <Link
                to="/coach"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors"
              >
                <Bot className="w-4 h-4 text-brand-300" />
                <span>Ask AI Career Coach</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Circular Readiness Gauge */}
            <div className="flex items-center gap-6 bg-white/5 border border-white/10 p-5 rounded-2xl backdrop-blur-md shrink-0">
              <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                <svg className="w-24 h-24 transform -rotate-90">
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="currentColor"
                    strokeWidth="8"
                    className="text-white/10"
                    fill="transparent"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeDasharray={251.2}
                    strokeDashoffset={251.2 - (251.2 * readiness) / 100}
                    strokeLinecap="round"
                    className="text-brand-400 transition-all duration-700 ease-out"
                    fill="transparent"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black">{readiness}%</span>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Ready</span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-300">Career Readiness Score</p>
                <p className="text-xs text-brand-300 font-bold">
                  {readiness >= 80
                    ? 'Strong Market Readiness'
                    : readiness >= 60
                    ? 'Active Growth Phase'
                    : 'Getting Started'}
                </p>
                <p className="text-[11px] text-slate-400 max-w-[180px]">
                  Calculated from your profile, resume ATS score, roadmap progress, and interviews.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Core Feature Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* 1. Resume ATS Status */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft flex flex-col justify-between hover:border-brand-300 transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                {resume ? (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ATS: {resume.ats_score}%
                  </span>
                ) : (
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    Not Uploaded
                  </span>
                )}
              </div>
              <h3 className="font-bold text-navy-900 text-base mb-1">Resume & ATS Analyzer</h3>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                {resume
                  ? `Latest: "${resume.filename}" • Career Fit: ${resume.career_fit_score}%`
                  : 'Upload your PDF or DOCX resume for skill extraction and ATS evaluation.'}
              </p>
            </div>
            <Link
              to="/resume"
              className="inline-flex items-center justify-between text-xs font-bold text-brand-600 hover:text-brand-700 pt-3 border-t border-slate-100"
            >
              <span>{resume ? 'View ATS Insights' : 'Upload Resume'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* 2. Active Roadmap Progress */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft flex flex-col justify-between hover:border-violet-300 transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                  {roadmap ? `${Math.round(roadmap.progress_percentage || 0)}% Complete` : 'No Plan Yet'}
                </span>
              </div>
              <h3 className="font-bold text-navy-900 text-base mb-1">Learning Roadmap</h3>
              <p className="text-xs text-slate-500 mb-3 leading-relaxed">
                {roadmap
                  ? `${roadmap.target_role} • ${roadmap.duration_weeks} Weeks`
                  : 'Create a tailored multi-week curriculum with trackable tasks.'}
              </p>
              <div className="w-full bg-slate-100 rounded-full h-2 mb-4 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-violet-600 to-brand-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${roadmap ? roadmap.progress_percentage || 0 : 0}%` }}
                ></div>
              </div>
            </div>
            <Link
              to="/roadmap"
              className="inline-flex items-center justify-between text-xs font-bold text-violet-600 hover:text-violet-700 pt-3 border-t border-slate-100"
            >
              <span>{roadmap ? 'Continue Roadmap Tasks' : 'Generate Roadmap'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* 3. AI Mock Interview Status */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft flex flex-col justify-between hover:border-indigo-300 transition-colors">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MessagesSquare className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {interviews?.sessions_count || 0} Sessions
                </span>
              </div>
              <h3 className="font-bold text-navy-900 text-base mb-1">AI Mock Interview</h3>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                {interviews?.sessions_count > 0
                  ? `Average score: ${interviews.average_score}%. Review feedback or start a new session.`
                  : 'Practice role-specific technical and behavioral interview questions.'}
              </p>
            </div>
            <Link
              to="/interview"
              className="inline-flex items-center justify-between text-xs font-bold text-indigo-600 hover:text-indigo-700 pt-3 border-t border-slate-100"
            >
              <span>{interviews?.sessions_count > 0 ? 'Continue Practice' : 'Start Interview'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Two Column: Skills & Next Steps */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-navy-900 text-sm">
                Verified Skills ({data?.skills_count || 0})
              </h3>
              <Link to="/profile" className="text-xs font-bold text-brand-600 hover:text-brand-700">
                Manage
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {data?.skills && data.skills.length > 0 ? (
                data.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200/70"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <p className="text-xs text-slate-400 leading-relaxed">
                  No skills recorded yet. Update your profile or upload a resume to populate your skill profile.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft">
            <h3 className="font-bold text-navy-900 text-sm mb-4">Recommended Next Steps</h3>
            <div className="space-y-3">
              {nextSteps.map((step, idx) => (
                <Link
                  key={idx}
                  to={step.link}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 hover:border-brand-200 bg-slate-50/50 hover:bg-brand-50/30 transition-all group gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-2 h-2 rounded-full bg-brand-500 shrink-0"></div>
                    <span className="text-xs font-bold text-slate-800 group-hover:text-brand-700 truncate">
                      {step.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                      {step.badge}
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>
    </AppLayout>
  );
}
