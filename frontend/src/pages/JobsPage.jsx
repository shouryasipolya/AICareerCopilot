import React, { useState, useEffect, useCallback } from 'react';
import AppLayout from '../components/AppLayout';
import AiErrorAlert from '../components/AiErrorAlert';
import { jobsApi, profileApi } from '../services/api';
import {
  Briefcase,
  Search,
  ExternalLink,
  MapPin,
  DollarSign,
  Calendar,
  Building2,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [portalLinks, setPortalLinks] = useState([]);
  const [profileSkills, setProfileSkills] = useState([]);
  const [searchQuery, setSearchQuery] = useState('software engineer');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [metaInfo, setMetaInfo] = useState({ source: '', is_live_api: false, notice: '' });

  const fetchJobListings = useCallback(async (query) => {
    setLoading(true);
    setError(null);
    try {
      const data = await jobsApi.getJobs(query, 12);
      setJobs(data.jobs || []);
      setPortalLinks(data.portal_links || []);
      setMetaInfo({
        source: data.source,
        is_live_api: data.is_live_api,
        notice: data.notice,
      });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobListings('software engineer');
    profileApi
      .getProfile()
      .then((p) => {
        if (p?.skills?.length) setProfileSkills(p.skills.slice(0, 6));
      })
      .catch(() => {});
  }, [fetchJobListings]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchJobListings(searchQuery);
  };

  const handleQuickFilter = (term) => {
    setSearchQuery(term);
    fetchJobListings(term);
  };

  return (
    <AppLayout
      title="Job Role Recommendations"
      subtitle="Live remote job listings from Remotive paired with your skill profile"
    >
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
        {error && <AiErrorAlert error={error} onRetry={() => fetchJobListings(searchQuery)} />}

        {/* Provenance Banner */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-3 h-3 rounded-full shrink-0 ${
                metaInfo.is_live_api ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            ></div>
            <div>
              <p className="text-xs font-bold text-navy-900">
                Source:{' '}
                <span className="text-brand-600 font-extrabold">
                  {metaInfo.source || 'Remotive Public Feed'}
                </span>
              </p>
              <p className="text-[11px] text-slate-500">{metaInfo.notice}</p>
            </div>
          </div>

          <span className="text-[10px] font-extrabold px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1 shrink-0 self-start sm:self-auto">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Direct Employer Links
          </span>
        </div>

        {/* Search & Quick Skill Chips */}
        <div className="space-y-3">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search role or technology (e.g. Python, React, DevOps)..."
                className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200/90 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white shadow-soft"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md shadow-brand-500/25 transition-all flex items-center justify-center gap-2 shrink-0"
            >
              {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>Search Jobs</span>
            </button>
          </form>

          {profileSkills.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Your Skills:</span>
              {profileSkills.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => handleQuickFilter(skill)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-slate-200 hover:border-brand-300 hover:text-brand-700 text-slate-600 transition-colors"
                >
                  {skill}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Listings */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-48 rounded-3xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : jobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft hover:shadow-lg hover:border-brand-300 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {job.company_logo_url ? (
                        <img
                          src={job.company_logo_url}
                          alt={job.company_name}
                          className="w-10 h-10 rounded-xl object-contain border border-slate-100 p-1 bg-white shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                          <Building2 className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-500 uppercase truncate">{job.company_name}</h4>
                        <h3 className="text-base font-extrabold text-navy-900 leading-snug">{job.title}</h3>
                      </div>
                    </div>

                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-md shrink-0 bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {job.listing_type}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mb-4 pt-1">
                    <span className="flex items-center gap-1 font-semibold text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {job.candidate_required_location}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-emerald-600">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                      {job.salary}
                    </span>
                    {job.publication_date && (
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Calendar className="w-3.5 h-3.5" />
                        {job.publication_date}
                      </span>
                    )}
                  </div>

                  {job.tags?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {job.tags.map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">{job.job_type}</span>
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-brand-600 text-white text-xs font-bold transition-all shadow-sm"
                  >
                    <span>Apply Now</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-10 border border-slate-200/80 shadow-soft text-center space-y-4">
            <Briefcase className="w-8 h-8 mx-auto text-slate-300" />
            <div>
              <h3 className="text-sm font-bold text-navy-900">No Live Listings Loaded</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-lg mx-auto">{metaInfo.notice}</p>
            </div>
            {portalLinks.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {portalLinks.map((portal) => (
                  <a
                    key={portal.name}
                    href={portal.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-brand-50 text-slate-700 hover:text-brand-700 text-xs font-bold transition-colors"
                  >
                    <span>Search {portal.name}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </AppLayout>
  );
}
