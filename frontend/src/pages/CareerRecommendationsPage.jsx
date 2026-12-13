import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/AppLayout';
import AiErrorAlert from '../components/AiErrorAlert';
import { careerApi, roadmapApi } from '../services/api';
import {
  Compass,
  Sparkles,
  ArrowRight,
  TrendingUp,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ListChecks,
  History
} from 'lucide-react';

export default function CareerRecommendationsPage() {
  const [recommendations, setRecommendations] = useState([]);
  const [skillGapSummary, setSkillGapSummary] = useState('');
  const [nextSteps, setNextSteps] = useState([]);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [targetRole, setTargetRole] = useState('Full Stack Software Engineer');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingRoadmapRole, setGeneratingRoadmapRole] = useState('');
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const hist = await careerApi.getHistory();
      setHistory(hist || []);
    } catch (err) {
      // Non-fatal on initial load
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleAnalyze = async (e) => {
    if (e) e.preventDefault();
    setIsGenerating(true);
    setError(null);
    try {
      const res = await careerApi.analyzeCareer({ target_role: targetRole.trim() });
      setRecommendations(res.top_recommendations || []);
      setSkillGapSummary(res.overall_skill_gap_summary || '');
      setNextSteps(res.actionable_next_steps || []);
      await loadHistory();
    } catch (err) {
      setError(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateRoadmapForRole = async (role) => {
    setGeneratingRoadmapRole(role);
    setError(null);
    try {
      await roadmapApi.generateRoadmap({ target_role: role, duration_weeks: 8 });
      navigate('/roadmap');
    } catch (err) {
      setError(err);
    } finally {
      setGeneratingRoadmapRole('');
    }
  };

  return (
    <AppLayout
      title="Career Recommendations & Skill Gaps"
      subtitle="Role matching, skill gap diagnosis, and career path comparisons"
    >
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-8">
        {error && <AiErrorAlert error={error} onDismiss={() => setError(null)} />}

        {/* Target Role Form */}
        <form
          onSubmit={handleAnalyze}
          className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-base font-bold text-navy-900">Career Trajectory Analyzer</h2>
            <p className="text-xs text-slate-500">
              Uses your saved profile, skills, and latest resume to benchmark fit and identify missing competencies.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Target Role (e.g. Cloud Engineer)"
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500 w-full sm:w-64"
            />
            <button
              type="submit"
              disabled={isGenerating}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
            >
              {isGenerating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{isGenerating ? 'Analyzing...' : 'Analyze Career Fit'}</span>
            </button>
          </div>
        </form>

        {/* Loading State */}
        {isGenerating && (
          <div className="bg-white rounded-3xl p-12 border border-slate-200/80 shadow-soft flex flex-col items-center justify-center gap-3 text-slate-500 text-xs">
            <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
            Analyzing your profile and generating tailored career recommendations...
          </div>
        )}

        {/* Executive Summary & Next Steps */}
        {!isGenerating && skillGapSummary && (
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-brand-900 via-navy-900 to-violet-950 text-white shadow-soft space-y-4">
            <div className="flex items-center gap-2 text-brand-300">
              <Sparkles className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-wider">Skill Gap & Readiness Summary</span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed max-w-4xl">{skillGapSummary}</p>

            {nextSteps.length > 0 && (
              <div className="pt-4 border-t border-white/10">
                <p className="text-xs font-bold text-brand-200 uppercase tracking-wider mb-2">
                  Actionable Next Steps
                </p>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {nextSteps.map((step, idx) => (
                    <li key={idx} className="text-xs text-slate-200 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Active Recommendations */}
        {!isGenerating && recommendations.length > 0 ? (
          <div className="space-y-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Matched Career Pathways ({recommendations.length})
            </h3>

            {recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                      <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                        Rank #{idx + 1}
                      </span>
                      <h4 className="text-xl sm:text-2xl font-extrabold text-navy-900">{rec.role_title}</h4>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500">
                      <span className="flex items-center gap-1 text-emerald-600">
                        <DollarSign className="w-4 h-4" /> {rec.salary_range}
                      </span>
                      <span className="flex items-center gap-1 text-violet-600">
                        <TrendingUp className="w-4 h-4" /> {rec.job_market_growth}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-2xl font-black text-brand-600">{rec.match_percentage}%</span>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Role Match</p>
                    </div>
                    <button
                      type="button"
                      disabled={generatingRoadmapRole === rec.role_title}
                      onClick={() => handleGenerateRoadmapForRole(rec.role_title)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-700 hover:to-violet-700 text-white text-xs font-bold shadow-md shadow-brand-500/20 transition-all flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <span>
                        {generatingRoadmapRole === rec.role_title ? 'Creating...' : 'Generate Roadmap'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5 text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" /> Why You Fit
                    </h5>
                    <ul className="space-y-2">
                      {rec.why_fit?.map((reason, rIdx) => (
                        <li key={rIdx} className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></span>
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5 text-amber-700">
                      <AlertCircle className="w-4 h-4" /> Missing Skills
                    </h5>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {rec.missing_skills?.map((skill, sIdx) => (
                        <span
                          key={sIdx}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                    {rec.suitable_alternatives?.length > 0 && (
                      <div className="text-xs text-slate-500">
                        <span className="font-bold text-slate-700">Related Roles: </span>
                        {rec.suitable_alternatives.join(', ')}
                      </div>
                    )}
                  </div>

                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5 text-brand-700">
                      <ListChecks className="w-4 h-4" /> Key Responsibilities
                    </h5>
                    <ul className="space-y-2">
                      {rec.key_responsibilities?.map((resp, respIdx) => (
                        <li key={respIdx} className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-1.5 shrink-0"></span>
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          !isGenerating && (
            <div className="bg-white rounded-3xl p-10 border border-slate-200/80 shadow-soft text-center">
              <Compass className="w-8 h-8 mx-auto mb-3 text-brand-400" />
              <h3 className="text-sm font-bold text-navy-900">Ready to Analyze Your Career Fit</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Enter your target role above and click "Analyze Career Fit" to run a personalized role and skill gap evaluation.
              </p>
            </div>
          )
        )}

        {/* Saved History */}
        {!loadingHistory && history.length > 0 && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
            <div className="flex items-center gap-2 mb-4">
              <History className="w-4 h-4 text-slate-400" />
              <h3 className="font-bold text-sm text-navy-900">Recent Career Evaluations ({history.length})</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {history.slice(0, 6).map((item) => (
                <div key={item.id} className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-navy-900 truncate">{item.role_title}</p>
                    <span className="text-xs font-black text-brand-600 shrink-0">{item.match_percentage}%</span>
                  </div>
                  <p className="text-[11px] text-slate-500">{item.salary_range}</p>
                  {item.missing_skills?.length > 0 && (
                    <p className="text-[10px] text-amber-700 truncate">
                      Gaps: {item.missing_skills.slice(0, 3).join(', ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </AppLayout>
  );
}
