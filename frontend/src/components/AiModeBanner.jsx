import React, { useState, useEffect } from 'react';
import { Info, X, ExternalLink, Key, CheckCircle2 } from 'lucide-react';
import { aiApi } from '../services/api';

export default function AiModeBanner() {
  const [status, setStatus] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    let mounted = true;
    aiApi
      .getStatus()
      .then((res) => {
        if (mounted) setStatus(res);
      })
      .catch(() => {
        if (mounted) {
          setStatus({
            ai_configured: false,
            model: 'gemini-2.5-flash',
            status_message: 'Unable to verify backend AI status.',
          });
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (!status) {
    return (
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200">
        Checking AI...
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center gap-2">
        {status.ai_configured ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="hidden sm:inline">{status.model}</span>
            <span className="sm:hidden">AI Ready</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 hover:bg-amber-100 transition-all cursor-pointer shadow-sm"
          >
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            AI Key Required
            <Info className="w-3.5 h-3.5 text-amber-600" />
          </button>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Key className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Configure Google Gemini API</h3>
                <p className="text-xs text-slate-500">Required for AI generation endpoints</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 mb-4 leading-relaxed">
              Account authentication, profile management, saved history, progress tracking, and job search work out of the box. To enable live AI analysis, roadmaps, career coaching, and mock interviews, configure your Gemini API key:
            </p>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs font-mono text-slate-700 mb-4 space-y-1">
              <div className="text-slate-500 font-sans font-semibold">1. Edit environment file:</div>
              <div className="text-brand-700 font-bold">backend/.env</div>
              <div className="text-slate-500 font-sans font-semibold pt-2">2. Add your API key & restart backend:</div>
              <div className="text-emerald-700 font-bold break-all">GEMINI_API_KEY=AIzaSy...</div>
              <div className="text-slate-600">GEMINI_MODEL=gemini-2.5-flash</div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-600 hover:text-brand-700"
              >
                Get Gemini API Key <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
