import React from 'react';
import { AlertCircle, Key, RefreshCw } from 'lucide-react';

export default function AiErrorAlert({ error, onRetry, onDismiss }) {
  if (!error) return null;

  const isKeyMissing =
    typeof error === 'object'
      ? error.errorCode === 'AI_KEY_MISSING'
      : String(error).includes('GEMINI_API_KEY');
  const message = typeof error === 'object' ? error.message : String(error);

  return (
    <div
      className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isKeyMissing
          ? 'bg-amber-50 border-amber-200 text-amber-900'
          : 'bg-rose-50 border-rose-200 text-rose-800'
      }`}
    >
      <div className="flex items-start gap-2.5">
        {isKeyMissing ? (
          <Key className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
        )}
        <div className="space-y-1">
          <p className="font-bold">
            {isKeyMissing ? 'Google Gemini API Key Required' : 'Request Failed'}
          </p>
          <p className="leading-relaxed">{message}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="px-2.5 py-1.5 rounded-lg text-slate-500 hover:bg-white/60 font-semibold"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
