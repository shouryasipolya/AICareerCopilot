import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from '../components/AppLayout';
import AiErrorAlert from '../components/AiErrorAlert';
import { resumeApi } from '../services/api';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  History,
  Trash2,
  Briefcase,
  FolderGit2
} from 'lucide-react';

export default function ResumeAnalyzerPage() {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);

  const mapHistoryToResult = (item) => ({
    id: item.id,
    ats_score: item.ats_score,
    career_fit_score: item.career_fit_score,
    extracted_skills: item.skills || [],
    strengths: item.strengths || [],
    weaknesses: item.weaknesses || [],
    suggestions: item.suggestions || [],
    experience_summary: item.experience_summary || '',
    projects_summary: item.projects_summary || '',
    recommended_roles: item.recommended_roles || [],
    filename: item.filename,
  });

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const data = await resumeApi.getHistory();
      setHistory(data);
      if (data.length > 0) {
        setAnalysisResult((prev) => prev || mapHistoryToResult(data[0]));
      } else {
        setAnalysisResult(null);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF or DOCX file to analyze.');
      return;
    }
    setIsUploading(true);
    setError(null);
    try {
      const res = await resumeApi.uploadResume(file);
      setAnalysisResult({ ...res, filename: res.filename || file.name });
      setFile(null);
      await loadHistory();
    } catch (err) {
      setError(err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteResume = async (e, id) => {
    e.stopPropagation();
    setError(null);
    try {
      await resumeApi.deleteResume(id);
      const updated = history.filter((item) => item.id !== id);
      setHistory(updated);
      if (analysisResult?.id === id) {
        setAnalysisResult(updated.length > 0 ? mapHistoryToResult(updated[0]) : null);
      }
    } catch (err) {
      setError(err);
    }
  };

  return (
    <AppLayout
      title="AI Resume & ATS Analyzer"
      subtitle="Document text extraction, ATS scoring, and tailored improvement recommendations"
    >
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-8">
        {error && <AiErrorAlert error={error} onDismiss={() => setError(null)} />}

        {/* Upload Zone */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-soft">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-xl font-bold text-navy-900 mb-2">Upload Your Resume for AI Analysis</h2>
            <p className="text-xs text-slate-500 mb-6">
              Supports text-based PDF and DOCX files up to 10MB. Detected skills automatically sync to your profile.
            </p>

            <form onSubmit={handleUpload} className="space-y-4">
              <label className="border-2 border-dashed border-slate-300 hover:border-brand-500 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer bg-slate-50/50 hover:bg-brand-50/20 transition-all group">
                <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform shadow-sm">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <span className="text-sm font-bold text-slate-800 break-all">
                  {file ? file.name : 'Choose a PDF or DOCX file'}
                </span>
                <span className="text-xs text-slate-400 mt-1">
                  {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB • Ready to analyze` : 'PDF or DOCX up to 10MB'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <div className="flex items-center justify-center">
                <button
                  type="submit"
                  disabled={!file || isUploading}
                  className="px-8 py-3 rounded-xl bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-700 hover:to-violet-700 text-white font-bold text-sm shadow-md shadow-brand-500/25 transition-all disabled:opacity-50 flex items-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Analyzing Resume...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Run AI Resume Analysis
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Analysis Results */}
        {analysisResult ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                Active Report: <span className="text-navy-900">{analysisResult.filename}</span>
              </h3>
            </div>

            {/* Score Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">ATS Compatibility Score</span>
                  <h3 className="text-3xl font-black text-navy-900 mt-1 mb-1">
                    {analysisResult.ats_score}%
                  </h3>
                  <p className="text-xs text-emerald-700 font-semibold">
                    {analysisResult.ats_score >= 75
                      ? 'Strong keyword & formatting match'
                      : 'Needs keyword or structure optimization'}
                  </p>
                </div>
                <div className="w-20 h-20 rounded-2xl bg-emerald-50 text-emerald-600 font-black text-2xl flex items-center justify-center border border-emerald-100 shrink-0">
                  {analysisResult.ats_score}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Career Fit Score</span>
                  <h3 className="text-3xl font-black text-navy-900 mt-1 mb-1">
                    {analysisResult.career_fit_score}%
                  </h3>
                  <p className="text-xs text-brand-700 font-semibold">
                    Role alignment based on extracted competencies
                  </p>
                </div>
                <div className="w-20 h-20 rounded-2xl bg-brand-50 text-brand-600 font-black text-2xl flex items-center justify-center border border-brand-100 shrink-0">
                  {analysisResult.career_fit_score}
                </div>
              </div>
            </div>

            {/* Experience & Projects Summary */}
            {(analysisResult.experience_summary || analysisResult.projects_summary) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {analysisResult.experience_summary && (
                  <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
                    <div className="flex items-center gap-2 mb-2 text-navy-900">
                      <Briefcase className="w-4 h-4 text-brand-600" />
                      <h3 className="font-bold text-sm">Experience Summary</h3>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{analysisResult.experience_summary}</p>
                  </div>
                )}
                {analysisResult.projects_summary && (
                  <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
                    <div className="flex items-center gap-2 mb-2 text-navy-900">
                      <FolderGit2 className="w-4 h-4 text-violet-600" />
                      <h3 className="font-bold text-sm">Projects & Impact Summary</h3>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{analysisResult.projects_summary}</p>
                  </div>
                )}
              </div>
            )}

            {/* Skills & Recommended Roles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
                <h3 className="text-sm font-bold text-navy-900 mb-3">Extracted Technical & Soft Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {analysisResult.extracted_skills?.length > 0 ? (
                    analysisResult.extracted_skills.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200/70"
                      >
                        {s}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">No skills extracted.</span>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
                <h3 className="text-sm font-bold text-navy-900 mb-3">Recommended Target Roles</h3>
                <div className="flex flex-wrap gap-2">
                  {analysisResult.recommended_roles?.length > 0 ? (
                    analysisResult.recommended_roles.map((role, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/70"
                      >
                        {role}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">No specific roles listed.</span>
                  )}
                </div>
              </div>
            </div>

            {/* Strengths & Weaknesses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
                <div className="flex items-center gap-2 mb-4 text-emerald-700">
                  <CheckCircle2 className="w-5 h-5" />
                  <h3 className="font-bold text-sm text-navy-900">Key Resume Strengths</h3>
                </div>
                <ul className="space-y-2.5">
                  {analysisResult.strengths?.map((str, idx) => (
                    <li key={idx} className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
                <div className="flex items-center gap-2 mb-4 text-amber-700">
                  <AlertTriangle className="w-5 h-5" />
                  <h3 className="font-bold text-sm text-navy-900">Gaps & ATS Weaknesses</h3>
                </div>
                <ul className="space-y-2.5">
                  {analysisResult.weaknesses?.map((w, idx) => (
                    <li key={idx} className="text-xs text-slate-600 leading-relaxed flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0"></span>
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Actionable Suggestions */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
              <div className="flex items-center gap-2 mb-4 text-brand-700">
                <Sparkles className="w-5 h-5" />
                <h3 className="font-bold text-sm text-navy-900">Actionable Improvements</h3>
              </div>
              <div className="space-y-3">
                {analysisResult.suggestions?.map((sug, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 flex items-start gap-3"
                  >
                    <span className="font-bold text-brand-600 shrink-0">0{idx + 1}.</span>
                    <p className="leading-relaxed">{sug}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          !loadingHistory && (
            <div className="bg-white rounded-3xl p-10 border border-slate-200/80 shadow-soft text-center text-slate-500">
              <FileText className="w-8 h-8 mx-auto mb-3 text-slate-300" />
              <p className="text-sm font-bold text-slate-700">No resumes analyzed yet</p>
              <p className="text-xs text-slate-400 mt-1">Upload a PDF or DOCX resume above to view your ATS analysis.</p>
            </div>
          )
        )}

        {/* Upload History */}
        {history.length > 0 && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft">
            <div className="flex items-center gap-2 mb-4">
              <History className="w-4 h-4 text-slate-400" />
              <h3 className="font-bold text-sm text-navy-900">Saved Resume History ({history.length})</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {history.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setAnalysisResult(mapHistoryToResult(item))}
                  className={`py-3 flex items-center justify-between rounded-xl px-3 transition-colors cursor-pointer gap-3 ${
                    analysisResult?.id === item.id ? 'bg-brand-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-brand-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">{item.filename}</p>
                      <p className="text-[10px] text-slate-400">
                        Uploaded {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-emerald-600">ATS: {item.ats_score}%</span>
                    <span className="text-xs font-bold text-brand-600 hidden sm:inline">
                      Fit: {item.career_fit_score}%
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteResume(e, item.id)}
                      title="Delete resume record"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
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
