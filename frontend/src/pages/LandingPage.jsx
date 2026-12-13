import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import {
  ArrowRight,
  FileCheck2,
  Compass,
  MapPin,
  MessagesSquare,
  Briefcase,
  Bot,
  CheckCircle2,
  ShieldCheck,
  Database,
  Cpu
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden bg-gradient-to-b from-brand-50/40 via-white to-white">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-gradient-to-tr from-brand-400/20 via-violet-400/20 to-pink-300/10 blur-[100px] -z-10 pointer-events-none rounded-full"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-brand-200/80 shadow-sm text-xs font-semibold text-brand-700 mb-8">
            <span className="h-2 w-2 rounded-full bg-brand-600"></span>
            Powered by Google Gemini & FastAPI
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-navy-950 tracking-tight leading-[1.1] max-w-4xl mx-auto mb-6">
            Your Personalized AI Career Copilot for{' '}
            <span className="bg-gradient-to-r from-brand-600 via-violet-600 to-indigo-600 bg-clip-text text-transparent">
              Tech Growth
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto mb-10 font-normal leading-relaxed">
            Analyze your resume against ATS criteria, uncover high-fit career paths and skill gaps, follow interactive learning roadmaps, and practice technical interviews in one workspace.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto mb-16">
            <Link
              to="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-gradient-to-r from-brand-600 to-violet-600 hover:from-brand-700 hover:to-violet-700 text-white font-bold text-base shadow-lg shadow-brand-500/25 hover:-translate-y-0.5 transition-all"
            >
              <span>Create Account</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 font-semibold text-base transition-colors"
            >
              Sign In
            </Link>
          </div>

          {/* Core Capabilities Overview */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto pt-8 border-t border-slate-100">
            <div>
              <p className="text-2xl font-extrabold text-navy-900">ATS & Skills</p>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-1">PDF & DOCX Resume Parsing</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-navy-900">2–24 Weeks</p>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-1">Interactive Skill Roadmaps</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-navy-900">0–100 Rubric</p>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-1">AI Mock Interview Grading</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-navy-900">Live Feed</p>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mt-1">Remotive Tech Job Search</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-slate-50 border-y border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold text-brand-600 tracking-wider uppercase mb-3">Platform Capabilities</h2>
            <p className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
              End-to-end career planning in one unified workspace
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-6">
                <FileCheck2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-navy-900 mb-3">Resume & ATS Analyzer</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Upload PDF or DOCX resumes for real text extraction, keyword detection, ATS compatibility scoring, and actionable rewrite feedback.
              </p>
              <ul className="space-y-2 text-xs font-medium text-slate-700">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> PDF and DOCX document parsing</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Auto-syncs skills to your profile</li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-6">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-navy-900 mb-3">Career Paths & Skill Gaps</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Match your education, experience, and resume against target roles to identify role fit, missing skills, and next steps.
              </p>
              <ul className="space-y-2 text-xs font-medium text-slate-700">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Role match percentages & gaps</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> One-click roadmap generation</li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center mb-6">
                <MapPin className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-navy-900 mb-3">Personalized Roadmaps</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Generate multi-week learning curricula with weekly objectives, curated resource links, mini-projects, and persistent progress tracking.
              </p>
              <ul className="space-y-2 text-xs font-medium text-slate-700">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Persistent task checkboxes</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Multiple saved roadmaps</li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-navy-900 mb-3">AI Career Coach</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Ask career, portfolio, or skill-transition questions to an AI mentor grounded in your profile, resume, and roadmap progress.
              </p>
              <ul className="space-y-2 text-xs font-medium text-slate-700">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Context-aware guidance</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Persistent chat history</li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-6">
                <MessagesSquare className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-navy-900 mb-3">Mock Interview Simulator</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Practice role-specific technical, system design, and behavioral questions with structured scoring, strengths, and model answer outlines.
              </p>
              <ul className="space-y-2 text-xs font-medium text-slate-700">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Junior, Mid, and Senior levels</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Review past graded sessions</li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-soft">
              <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-6">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-navy-900 mb-3">Job Recommendations</h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4">
                Search remote engineering openings via the Remotive live job feed and filter directly by your profile skills.
              </p>
              <ul className="space-y-2 text-xs font-medium text-slate-700">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Real-time keyword search</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Direct employer application links</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold text-brand-600 tracking-wider uppercase mb-3">How It Works</h2>
            <p className="text-3xl font-extrabold text-navy-900 tracking-tight">Your 4-Step Career Acceleration Loop</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70">
              <span className="text-4xl font-extrabold text-brand-600/30">01</span>
              <h4 className="text-lg font-bold text-navy-900 mt-2 mb-2">Build Profile & Upload</h4>
              <p className="text-xs text-slate-600 leading-relaxed">Create an account, add your background, and upload your PDF or DOCX resume.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70">
              <span className="text-4xl font-extrabold text-brand-600/30">02</span>
              <h4 className="text-lg font-bold text-navy-900 mt-2 mb-2">Analyze Skill Gaps</h4>
              <p className="text-xs text-slate-600 leading-relaxed">Benchmark your skills against target roles and discover missing competencies.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70">
              <span className="text-4xl font-extrabold text-brand-600/30">03</span>
              <h4 className="text-lg font-bold text-navy-900 mt-2 mb-2">Follow Your Roadmap</h4>
              <p className="text-xs text-slate-600 leading-relaxed">Complete weekly tasks, build capstone mini-projects, and track readiness progress.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70">
              <span className="text-4xl font-extrabold text-brand-600/30">04</span>
              <h4 className="text-lg font-bold text-navy-900 mt-2 mb-2">Practice & Apply</h4>
              <p className="text-xs text-slate-600 leading-relaxed">Run AI mock interviews, refine answers with feedback, and apply to live roles.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture / Platform Section */}
      <section id="architecture" className="py-20 bg-slate-50 border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-xs font-bold text-brand-600 tracking-wider uppercase mb-2">Architecture</h2>
            <p className="text-2xl sm:text-3xl font-extrabold text-navy-900">Built for reliability and data isolation</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-soft">
              <ShieldCheck className="w-6 h-6 text-brand-600 mb-3" />
              <h3 className="font-bold text-sm text-navy-900 mb-1">JWT & Bcrypt Security</h3>
              <p className="text-xs text-slate-600 leading-relaxed">Protected user endpoints, salted bcrypt password hashing, and isolated per-user data records.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-soft">
              <Database className="w-6 h-6 text-violet-600 mb-3" />
              <h3 className="font-bold text-sm text-navy-900 mb-1">Persistent Storage</h3>
              <p className="text-xs text-slate-600 leading-relaxed">SQLAlchemy ORM backed by MySQL or local SQLite persistence for resumes, roadmaps, chats, and scores.</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-soft">
              <Cpu className="w-6 h-6 text-emerald-600 mb-3" />
              <h3 className="font-bold text-sm text-navy-900 mb-1">Google Gemini SDK</h3>
              <p className="text-xs text-slate-600 leading-relaxed">Structured JSON generation and conversational coaching via official server-side Gemini API integration.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-tr from-navy-950 via-navy-900 to-brand-950 text-white relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
            Ready to Start Your Career Plan?
          </h2>
          <p className="text-slate-300 text-base max-w-xl mx-auto mb-8">
            Register an account to access your personalized career dashboard, resume analyzer, learning roadmap, and interview simulator.
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-brand-500 to-violet-500 hover:from-brand-600 hover:to-violet-600 font-bold text-base shadow-xl shadow-brand-500/30 hover:-translate-y-0.5 transition-all"
          >
            <span>Get Started</span>
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      <footer className="py-8 bg-slate-900 text-slate-400 text-xs text-center border-t border-slate-800">
        <p>© 2026 AI Career Copilot. Built with FastAPI, SQLAlchemy, React & Google Gemini AI.</p>
      </footer>
    </div>
  );
}
