import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from '../components/AppLayout';
import AiErrorAlert from '../components/AiErrorAlert';
import { interviewApi } from '../services/api';
import {
  MessagesSquare,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Send,
  History,
  BookOpen,
  HelpCircle,
  Trash2
} from 'lucide-react';

export default function MockInterviewPage() {
  const [session, setSession] = useState(null);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [answersByQuestion, setAnswersByQuestion] = useState({});
  const [evaluations, setEvaluations] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [history, setHistory] = useState([]);
  const [roleTitle, setRoleTitle] = useState('Full Stack Software Engineer');
  const [difficulty, setDifficulty] = useState('Mid-Level');
  const [questionCount, setQuestionCount] = useState(5);
  const [error, setError] = useState(null);

  const loadHistory = useCallback(async () => {
    try {
      const data = await interviewApi.getHistory();
      setHistory(data || []);
    } catch (err) {
      setError(err);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const hydrateSession = (sess) => {
    setSession(sess);
    setActiveQuestionIndex(0);
    const evalMap = {};
    const ansMap = {};
    (sess.submissions_data || []).forEach((sub) => {
      evalMap[sub.question_id] = sub;
      ansMap[sub.question_id] = sub.user_answer || '';
    });
    setEvaluations(evalMap);
    setAnswersByQuestion(ansMap);
  };

  const handleStartSession = async (e) => {
    e.preventDefault();
    if (roleTitle.trim().length < 2) return;
    setIsStarting(true);
    setError(null);
    try {
      const newSession = await interviewApi.startSession({
        role_title: roleTitle.trim(),
        difficulty_level: difficulty,
        question_count: questionCount,
      });
      hydrateSession(newSession);
      await loadHistory();
    } catch (err) {
      setError(err);
    } finally {
      setIsStarting(false);
    }
  };

  const handleLoadSession = async (sessionId) => {
    setError(null);
    try {
      const detail = await interviewApi.getDetail(sessionId);
      hydrateSession(detail);
    } catch (err) {
      setError(err);
    }
  };

  const handleDeleteSession = async (e, sessionId) => {
    e.stopPropagation();
    setError(null);
    try {
      await interviewApi.deleteSession(sessionId);
      setHistory((prev) => prev.filter((item) => item.id !== sessionId));
      if (session?.id === sessionId) {
        setSession(null);
        setEvaluations({});
        setAnswersByQuestion({});
      }
    } catch (err) {
      setError(err);
    }
  };

  const questions = session?.questions_data || [];
  const currentQ = questions[activeQuestionIndex];
  const currentAnswer = currentQ ? answersByQuestion[currentQ.id] || '' : '';
  const currentEval = currentQ ? evaluations[currentQ.id] : null;

  const handleAnswerChange = (val) => {
    if (!currentQ) return;
    setAnswersByQuestion((prev) => ({
      ...prev,
      [currentQ.id]: val,
    }));
  };

  const handleEvaluateAnswer = async (e) => {
    e.preventDefault();
    if (!currentAnswer.trim() || !session || !currentQ) return;
    if (currentAnswer.trim().length < 5) {
      setError('Please enter at least 5 characters for your answer.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const evalResult = await interviewApi.evaluateAnswer({
        session_id: session.id,
        question_id: currentQ.id,
        user_answer: currentAnswer.trim(),
      });

      setEvaluations((prev) => ({
        ...prev,
        [currentQ.id]: evalResult,
      }));
      setSession((prev) =>
        prev
          ? {
              ...prev,
              overall_score: evalResult.overall_score ?? prev.overall_score,
              summary_feedback: evalResult.summary_feedback ?? prev.summary_feedback,
            }
          : prev
      );
      await loadHistory();
    } catch (err) {
      setError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppLayout
      title="AI Mock Interview Simulator"
      subtitle="Role-specific questions, structured answer grading, and model outlines"
    >
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-8">
        {error && <AiErrorAlert error={error} onDismiss={() => setError(null)} />}

        {/* Config / Session Starter */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100 mb-6">
            <div>
              <h2 className="text-xl font-bold text-navy-900">Configure Interview Session</h2>
              <p className="text-xs text-slate-500">
                Choose your target role, seniority level, and question count.
              </p>
            </div>

            <form onSubmit={handleStartSession} className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                required
                minLength={2}
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="Target Role"
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="Junior">Junior Level</option>
                <option value="Mid-Level">Mid-Level</option>
                <option value="Senior">Senior / Staff</option>
              </select>
              <select
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value={3}>3 Questions</option>
                <option value={5}>5 Questions</option>
                <option value={7}>7 Questions</option>
              </select>
              <button
                type="submit"
                disabled={isStarting}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-700 hover:to-violet-700 text-white text-xs font-bold shadow-md shadow-brand-500/20 transition-all flex items-center gap-1.5 disabled:opacity-60"
              >
                {isStarting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>{session ? 'New Session' : 'Start Interview'}</span>
              </button>
            </form>
          </div>

          {session && questions.length > 0 ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-navy-900">
                  {session.role_title} ({session.difficulty_level})
                </span>
                <span className="font-semibold text-brand-700 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
                  Session Score: {session.overall_score}% • {session.summary_feedback}
                </span>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {questions.map((q, idx) => {
                  const isEvaluated = !!evaluations[q.id];
                  const isActive = idx === activeQuestionIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setActiveQuestionIndex(idx)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 ${
                        isActive
                          ? 'bg-slate-900 text-white shadow-md'
                          : isEvaluated
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                      }`}
                    >
                      <span>Question {idx + 1}</span>
                      {isEvaluated && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Click "Start Interview" to generate a customized question set, or select a past session below to review your answers.
            </p>
          )}
        </div>

        {/* Active Question & Evaluation */}
        {session && currentQ && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft space-y-6">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                    {currentQ.category}
                  </span>
                  <span className="text-xs text-slate-400">
                    Question {activeQuestionIndex + 1} of {questions.length}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-navy-900 leading-relaxed mb-4">
                  {currentQ.question}
                </h3>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                    <HelpCircle className="w-3 h-3 text-brand-600" /> Key Concepts to Cover:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {currentQ.expected_key_points?.map((pt, pIdx) => (
                      <span
                        key={pIdx}
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white border border-slate-200 text-slate-700"
                      >
                        {pt}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <form onSubmit={handleEvaluateAnswer} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Your Answer</label>
                  <textarea
                    rows={7}
                    required
                    minLength={5}
                    value={currentAnswer}
                    onChange={(e) => handleAnswerChange(e.target.value)}
                    placeholder="Write a structured technical or behavioral answer covering trade-offs, design choices, and outcomes..."
                    className="w-full p-4 rounded-2xl border border-slate-200 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-500 bg-slate-50/50"
                  ></textarea>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    {currentAnswer.split(/\s+/).filter(Boolean).length} words
                  </span>
                  <button
                    type="submit"
                    disabled={isSubmitting || currentAnswer.trim().length < 5}
                    className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20 transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Evaluating...
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>{currentEval ? 'Re-evaluate Answer' : 'Submit & Evaluate'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft flex flex-col justify-between">
              {currentEval ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-6 border-b border-slate-100">
                    <div>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Evaluation Score</span>
                      <h4 className="text-3xl font-black text-navy-900 mt-1">{currentEval.score} / 100</h4>
                      <p className="text-xs font-semibold text-emerald-700 mt-1">
                        {currentEval.feedback}
                      </p>
                    </div>
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-brand-600 to-violet-600 text-white font-black text-xl flex items-center justify-center shadow-md shrink-0">
                      {currentEval.score}%
                    </div>
                  </div>

                  <div>
                    <h5 className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Strengths
                    </h5>
                    <ul className="space-y-1.5">
                      {currentEval.strengths?.map((str, sIdx) => (
                        <li key={sIdx} className="text-xs text-slate-600 flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></span>
                          <span>{str}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h5 className="text-xs font-bold text-amber-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" /> Areas for Improvement
                    </h5>
                    <ul className="space-y-1.5">
                      {currentEval.areas_for_improvement?.map((area, aIdx) => (
                        <li key={aIdx} className="text-xs text-slate-600 flex items-start gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0"></span>
                          <span>{area}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {currentEval.ideal_answer_outline && (
                    <div className="p-4 rounded-2xl bg-brand-50/60 border border-brand-200/60 text-xs text-slate-700 space-y-1">
                      <p className="font-bold text-brand-900 uppercase text-[10px] tracking-wider flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-brand-600" /> Model Answer Outline:
                      </p>
                      <p className="leading-relaxed">{currentEval.ideal_answer_outline}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                  <div className="w-16 h-16 rounded-2xl bg-slate-50 text-slate-300 flex items-center justify-center mb-4">
                    <MessagesSquare className="w-8 h-8" />
                  </div>
                  <h4 className="font-bold text-slate-700 text-sm mb-1">Awaiting Your Answer</h4>
                  <p className="text-xs max-w-xs leading-relaxed">
                    Submit your response on the left to receive a score, strengths, gaps, and a model answer outline.
                  </p>
                </div>
              )}

              {currentEval && activeQuestionIndex < questions.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveQuestionIndex((prev) => prev + 1)}
                  className="mt-6 w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center justify-center gap-2"
                >
                  <span>Next Question ({activeQuestionIndex + 2} of {questions.length})</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Past Interview History */}
        {history.length > 0 && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
            <div className="flex items-center gap-2 mb-4">
              <History className="w-4 h-4 text-slate-400" />
              <h3 className="font-bold text-sm text-navy-900">Interview Sessions ({history.length})</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {history.map((h) => (
                <div
                  key={h.id}
                  onClick={() => handleLoadSession(h.id)}
                  className={`py-3.5 px-3 rounded-xl flex items-center justify-between cursor-pointer transition-colors gap-3 ${
                    session?.id === h.id ? 'bg-brand-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-navy-900 truncate">{h.role_title}</p>
                    <p className="text-[11px] text-slate-400">
                      {h.difficulty_level} • {h.completed_count}/{h.questions_count} Completed •{' '}
                      {new Date(h.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-black text-brand-600 bg-brand-50 px-2.5 py-1 rounded-md border border-brand-200">
                      Avg: {h.overall_score}%
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteSession(e, h.id)}
                      title="Delete session"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </AppLayout>
  );
}
