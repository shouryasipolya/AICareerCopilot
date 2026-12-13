import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from '../components/AppLayout';
import AiErrorAlert from '../components/AiErrorAlert';
import { roadmapApi } from '../services/api';
import {
  MapPin,
  CheckCircle2,
  Circle,
  ExternalLink,
  Calendar,
  FolderGit2,
  Plus,
  X,
  Trash2,
  Sparkles
} from 'lucide-react';

export default function RoadmapPage() {
  const [roadmap, setRoadmap] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeWeek, setActiveWeek] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [newRole, setNewRole] = useState('Full Stack Software Engineer');
  const [durationWeeks, setDurationWeeks] = useState(8);
  const [currentLevel, setCurrentLevel] = useState('Beginner to Intermediate');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);

  const loadRoadmapData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [current, hist] = await Promise.all([
        roadmapApi.getCurrent(),
        roadmapApi.getHistory(),
      ]);
      setRoadmap(current);
      setHistory(hist || []);
      if (current?.weeks_data?.length > 0) {
        setActiveWeek(current.weeks_data[0].week_number);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoadmapData();
  }, [loadRoadmapData]);

  const handleToggleTask = async (taskId, currentCompleted) => {
    if (!roadmap) return;
    setError(null);
    try {
      const res = await roadmapApi.toggleTask(taskId, !currentCompleted, roadmap.id);
      setRoadmap(res);
      setHistory((prev) =>
        prev.map((item) =>
          item.id === res.id ? { ...item, progress_percentage: res.progress_percentage } : item
        )
      );
    } catch (err) {
      setError(err);
    }
  };

  const handleGenerateCustom = async (e) => {
    e.preventDefault();
    if (newRole.trim().length < 2) return;
    setIsGenerating(true);
    setError(null);
    try {
      const res = await roadmapApi.generateRoadmap({
        target_role: newRole.trim(),
        duration_weeks: durationWeeks,
        current_level: currentLevel,
      });
      setRoadmap(res);
      setShowModal(false);
      if (res?.weeks_data?.length > 0) {
        setActiveWeek(res.weeks_data[0].week_number);
      }
      const hist = await roadmapApi.getHistory();
      setHistory(hist || []);
    } catch (err) {
      setError(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectRoadmap = async (id) => {
    setError(null);
    try {
      const res = await roadmapApi.getById(id);
      setRoadmap(res);
      if (res?.weeks_data?.length > 0) {
        setActiveWeek(res.weeks_data[0].week_number);
      }
    } catch (err) {
      setError(err);
    }
  };

  const handleDeleteRoadmap = async (e, id) => {
    e.stopPropagation();
    setError(null);
    try {
      await roadmapApi.deleteRoadmap(id);
      const remaining = history.filter((item) => item.id !== id);
      setHistory(remaining);
      if (roadmap?.id === id) {
        if (remaining.length > 0) {
          const next = await roadmapApi.getById(remaining[0].id);
          setRoadmap(next);
          if (next?.weeks_data?.length > 0) {
            setActiveWeek(next.weeks_data[0].week_number);
          }
        } else {
          setRoadmap(null);
        }
      }
    } catch (err) {
      setError(err);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Personalized Learning Roadmap" subtitle="Loading your curriculum...">
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <div className="h-44 rounded-3xl bg-slate-200/70 animate-pulse" />
        </main>
      </AppLayout>
    );
  }

  const weeks = roadmap?.weeks_data || [];
  const selectedWeek = weeks.find((w) => w.week_number === activeWeek) || weeks[0];
  const progress = Math.round(roadmap?.progress_percentage || 0);

  return (
    <AppLayout
      title="Personalized Learning Roadmap"
      subtitle="Week-by-week curriculum with interactive task tracking"
    >
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-8">
        {error && <AiErrorAlert error={error} onDismiss={() => setError(null)} />}

        {roadmap ? (
          <>
            {/* Top Roadmap Overview Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                    {roadmap.duration_weeks} Weeks Curriculum
                  </span>
                  <span className="text-xs text-slate-400">Target Role</span>
                </div>
                <h2 className="text-2xl font-black text-navy-900 mb-2">{roadmap.target_role}</h2>
                <p className="text-xs text-slate-600 leading-relaxed">{roadmap.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-6 shrink-0">
                <div className="text-left sm:text-right">
                  <span className="text-3xl font-black text-violet-600">{progress}%</span>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Total Progress</p>
                  <div className="w-36 bg-slate-100 rounded-full h-2 mt-2 overflow-hidden">
                    <div
                      className="bg-violet-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Roadmap</span>
                </button>
              </div>
            </div>

            {/* Week Selector Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {weeks.map((w) => {
                const weekTasks = w.tasks || [];
                const completedCount = weekTasks.filter((t) => t.completed).length;
                const isWeekActive = w.week_number === (selectedWeek?.week_number ?? activeWeek);
                const isWeekComplete = weekTasks.length > 0 && completedCount === weekTasks.length;

                return (
                  <button
                    key={w.week_number}
                    type="button"
                    onClick={() => setActiveWeek(w.week_number)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-bold shrink-0 transition-all flex items-center gap-2 ${
                      isWeekActive
                        ? 'bg-violet-600 text-white shadow-md shadow-violet-500/25'
                        : isWeekComplete
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
                    }`}
                  >
                    {isWeekComplete ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Calendar className="w-3.5 h-3.5" />
                    )}
                    <span>Week {w.week_number}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                        isWeekActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {completedCount}/{weekTasks.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Week Content */}
            {selectedWeek && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                  <div>
                    <span className="text-xs font-bold text-violet-600 uppercase tracking-wider">
                      Week {selectedWeek.week_number} Core Objective
                    </span>
                    <h3 className="text-xl font-extrabold text-navy-900 mt-1">{selectedWeek.theme}</h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {selectedWeek.tasks?.filter((t) => t.completed).length || 0} of{' '}
                    {selectedWeek.tasks?.length || 0} tasks completed
                  </span>
                </div>

                {selectedWeek.objectives?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Key Competencies
                    </h4>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {selectedWeek.objectives.map((obj, idx) => (
                        <li
                          key={idx}
                          className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200/60 flex items-start gap-2"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-violet-600 mt-1.5 shrink-0"></span>
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                    Actionable Checkpoints
                  </h4>
                  <div className="space-y-3">
                    {selectedWeek.tasks?.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => handleToggleTask(task.id, task.completed)}
                        className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                          task.completed
                            ? 'bg-emerald-50/40 border-emerald-200 text-slate-500'
                            : 'bg-white border-slate-200 hover:border-violet-300 shadow-sm text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <button type="button" className="shrink-0">
                            {task.completed ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            ) : (
                              <Circle className="w-5 h-5 text-slate-300 hover:text-violet-500" />
                            )}
                          </button>
                          <span className={`text-xs font-bold ${task.completed ? 'line-through text-slate-400' : ''}`}>
                            {task.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                            {task.resource_type || 'Guide'}
                          </span>
                          {task.resource_url && (
                            <a
                              href={task.resource_url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="p-1 text-slate-400 hover:text-violet-600"
                              title="Open Resource"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedWeek.mini_project && (
                  <div className="p-6 rounded-2xl bg-gradient-to-r from-violet-50 to-brand-50 border border-violet-200/80">
                    <div className="flex items-center gap-2 mb-2 text-violet-800">
                      <FolderGit2 className="w-5 h-5 text-violet-600" />
                      <h4 className="text-xs font-extrabold uppercase tracking-wider">
                        Weekly Capstone Milestone
                      </h4>
                    </div>
                    <p className="text-sm font-bold text-navy-900 mb-1">{selectedWeek.mini_project}</p>
                    <p className="text-xs text-slate-600">
                      Complete this deliverable to solidify your weekly concepts and build portfolio proof.
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* Clean Empty State */
          <div className="bg-white rounded-3xl p-10 border border-slate-200/80 shadow-soft text-center max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mx-auto mb-4">
              <MapPin className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-extrabold text-navy-900 mb-2">
              No Learning Roadmap Created Yet
            </h2>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Generate a personalized week-by-week curriculum tailored to your target role, experience level, and saved skills.
            </p>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-md transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Generate My Roadmap</span>
            </button>
          </div>
        )}

        {/* Saved Roadmaps Switcher */}
        {history.length > 0 && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
            <h3 className="font-bold text-sm text-navy-900 mb-4">Saved Roadmaps ({history.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {history.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectRoadmap(item.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                    roadmap?.id === item.id
                      ? 'border-violet-400 bg-violet-50/40'
                      : 'border-slate-200 hover:border-violet-200 bg-slate-50/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-navy-900 truncate">{item.target_role}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.duration_weeks} weeks • {Math.round(item.progress_percentage || 0)}% complete
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteRoadmap(e, item.id)}
                    title="Delete roadmap"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal to Generate New Custom Roadmap */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-lg font-bold text-navy-900 mb-1">Generate Tailored Roadmap</h3>
              <p className="text-xs text-slate-500 mb-4">
                Specify your target role, current experience level, and timeframe
              </p>

              <form onSubmit={handleGenerateCustom} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target Role</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    placeholder="e.g. Cloud DevOps Engineer"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Level</label>
                  <select
                    value={currentLevel}
                    onChange={(e) => setCurrentLevel(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Beginner to Intermediate">Beginner to Intermediate</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Duration (Weeks)</label>
                  <select
                    value={durationWeeks}
                    onChange={(e) => setDurationWeeks(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value={4}>4 Weeks (Accelerated)</option>
                    <option value={8}>8 Weeks (Comprehensive)</option>
                    <option value={12}>12 Weeks (Deep Mastery)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isGenerating}
                  className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isGenerating ? 'Synthesizing Curriculum...' : 'Create Roadmap'}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </AppLayout>
  );
}
