"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { PrivacyPolicy } from "@/types";

interface PrivacyPolicyViewerProps {
  policy: PrivacyPolicy;
  children: React.ReactNode;
}

export default function PrivacyPolicyViewer({ policy, children }: PrivacyPolicyViewerProps) {
  const [activeId, setActiveId] = useState<string>("");
  const [headings, setHeadings] = useState<{ id: string; text: string; level: number }[]>([]);
  const [readProgress, setReadProgress] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // Extract headings from DOM on mount
  useEffect(() => {
    if (!contentRef.current) return;
    const elements = Array.from(contentRef.current.querySelectorAll("h2, h3"));
    const headingData = elements.map((el) => ({
      id: el.id,
      text: el.textContent?.replace("#", "") || "",
      level: el.tagName.toLowerCase() === "h2" ? 2 : 3,
    })).filter(h => h.id);
    setHeadings(headingData);
  }, [children]);

  // Scroll spy & reading progress
  useEffect(() => {
    const handleScroll = () => {
      // Progress calculation
      const totalHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const progress = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
      setReadProgress(progress);
      
      // Save progress to localStorage (debounced ideally, but fine for now)
      localStorage.setItem(`read-progress-${policy.id}`, progress.toString());

      // Scroll spy
      const headingElements = headings.map(h => document.getElementById(h.id)).filter(Boolean) as HTMLElement[];
      const scrollPosition = window.scrollY + 150; // Offset for fixed header/spy trigger

      let currentActiveId = "";
      for (const element of headingElements) {
        if (element.offsetTop <= scrollPosition) {
          currentActiveId = element.id;
        }
      }

      if (currentActiveId && currentActiveId !== activeId) {
        setActiveId(currentActiveId);
      }
    };

    // Load initial progress
    const savedProgress = localStorage.getItem(`read-progress-${policy.id}`);
    if (savedProgress) {
      setTimeout(() => setReadProgress(parseFloat(savedProgress)), 0);
    }

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // Init
    return () => window.removeEventListener("scroll", handleScroll);
  }, [headings, activeId, policy.id]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[var(--bg-paper)] text-[var(--foreground)] font-[var(--font-serif)]">
      {/* Reading Progress Bar */}
      <div 
        className="fixed top-0 left-0 h-1 bg-[var(--amber)] z-50 transition-all duration-150 ease-out"
        style={{ width: `${readProgress}%` }}
      />

      {/* Mobile Header / Menu Toggle */}
      <div className="lg:hidden sticky top-0 z-40 bg-[var(--sidebar-bg)] border-b border-[var(--border)] p-4 flex justify-between items-center shadow-sm">
        <Link href="/privacy" className="text-sm font-[var(--font-mono)] font-medium text-[var(--navy)]">
          ← Back
        </Link>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="text-[var(--navy)] p-2"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row relative pt-8 lg:pt-12 pb-24">
        
        {/* Left Sidebar (TOC & Metadata) */}
        <aside className={`
          fixed lg:sticky top-0 lg:top-12 left-0 h-screen lg:h-[calc(100vh-6rem)] w-full lg:w-[280px] 
          bg-[var(--sidebar-bg)] lg:bg-transparent z-40 lg:z-auto p-6 lg:p-0 
          border-r border-[var(--border)] lg:border-none overflow-y-auto
          transition-transform duration-300 ease-in-out
          ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}>
          <div className="lg:pr-8 flex flex-col h-full pb-20 lg:pb-0">
            <Link href="/privacy" className="hidden lg:inline-flex items-center text-sm font-[var(--font-mono)] text-[var(--text-secondary)] hover:text-[var(--navy)] transition-colors mb-8">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              All Policies
            </Link>

            {/* Metadata Card */}
            <div className="bg-[var(--sidebar-bg)] border border-[var(--border)] rounded-xl p-5 mb-8 shadow-sm">
              <div className="flex justify-between items-start mb-4">
                <span className="font-[var(--font-mono)] text-xs font-semibold uppercase tracking-wider text-[var(--navy)]">{policy.companyName}</span>
                <span className={`text-[10px] px-2 py-1 rounded-full font-[var(--font-mono)] uppercase tracking-wider ${
                  policy.status === "Active" ? "bg-emerald-100 text-emerald-800" :
                  policy.status === "Draft" ? "bg-amber-100 text-amber-800" :
                  "bg-slate-100 text-slate-800"
                }`}>
                  {policy.status}
                </span>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Version</span>
                  <span className="font-[var(--font-mono)]">v{policy.version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Effective</span>
                  <span className="font-[var(--font-mono)]">{policy.effectiveDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Language</span>
                  <span className="font-[var(--font-mono)]">{policy.language}</span>
                </div>
              </div>
            </div>


            {/* Quick Actions */}
            <div className="space-y-2 border-t border-[var(--border)] pt-4">
              <button onClick={handlePrint} className="w-full text-left px-3 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--navy)] hover:bg-[var(--navy-light)] rounded-md transition-colors flex items-center">
                <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
                Download PDF
              </button>
              <button onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                alert("Link copied!");
              }} className="w-full text-left px-3 py-2 text-sm text-[var(--text-secondary)] hover:text-[var(--navy)] hover:bg-[var(--navy-light)] rounded-md transition-colors flex items-center">
                <svg className="w-4 h-4 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                Copy Link
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile menu overlay */}
        {isMobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-black/20 z-30 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* Main Content Area */}
        <main className="flex-1 lg:max-w-[800px] lg:mx-auto lg:px-12 w-full">
          {/* Hero Section */}
          <header className="mb-12 border-b border-[var(--border)] pb-10">
            <h1 className="font-[var(--font-display)] text-4xl lg:text-5xl font-bold text-[var(--navy)] tracking-tight mb-6">
              {policy.title}
            </h1>
            
            <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--text-secondary)] font-[var(--font-mono)] mb-8">
              <span>Updated: {policy.updatedAt}</span>
              <span>•</span>
              <span>~{Math.max(1, Math.ceil(readProgress === 100 ? 0 : headings.length * 1.5))} min read</span>
            </div>

            {/* TLDR Summary Card */}
            {policy.tldr && policy.tldr.length > 0 && (
              <div className="bg-[var(--navy)] text-white rounded-xl p-6 lg:p-8 shadow-md">
                <h2 className="font-[var(--font-mono)] text-sm uppercase tracking-widest text-white/70 mb-4 flex items-center">
                  <svg className="w-4 h-4 mr-2 text-[var(--amber)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  At a Glance
                </h2>
                <ul className="space-y-3">
                  {policy.tldr.map((item, idx) => (
                    <li key={idx} className="flex items-start font-sans">
                      <span className="text-[var(--amber)] mr-3 mt-1">•</span>
                      <span className="leading-relaxed text-[0.95rem]">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </header>

          {/* MDX Content */}
          <div ref={contentRef} className="prose prose-slate dark:prose-invert max-w-none prose-headings:font-[var(--font-display)] prose-headings:text-[var(--navy)] prose-a:text-[var(--navy)] hover:prose-a:text-[var(--amber)] prose-a:transition-colors prose-blockquote:border-l-[var(--amber)] prose-blockquote:bg-[var(--amber-light)] prose-blockquote:text-[var(--foreground)] prose-blockquote:rounded-r-lg prose-blockquote:not-italic prose-li:marker:text-[var(--text-secondary)]">
            {children}
          </div>

          {/* Footer */}
          <footer className="mt-24 border-t border-[var(--border)] pt-8 pb-12 flex flex-col sm:flex-row justify-between items-start sm:items-center text-sm text-[var(--text-secondary)] font-[var(--font-mono)]">
            <div className="mb-4 sm:mb-0">
              Questions? Contact <a href={`mailto:${policy.contactEmail}`} className="text-[var(--navy)] hover:text-[var(--amber)] transition-colors">{policy.contactEmail}</a>
            </div>
            {policy.previousVersionUrl && (
              <Link href={policy.previousVersionUrl} className="hover:text-[var(--navy)] transition-colors">
                View previous version
              </Link>
            )}
          </footer>
        </main>

        {/* Right Rail (Key Highlights) */}
        <aside className="hidden xl:block w-[220px] shrink-0 sticky top-12 h-[calc(100vh-6rem)] overflow-y-auto pl-8">
          <div className="space-y-10">
            {/* Table of Contents */}
            {headings.length > 0 && (
              <div className="flex-1 overflow-y-auto scrollbar-hide pr-2 mb-8">
                <h4 className="font-[var(--font-mono)] text-[0.8rem] uppercase tracking-wider text-[var(--foreground)] font-semibold mb-4">On this page</h4>
                <nav className="flex flex-col relative before:absolute before:inset-y-0 before:left-0 before:w-[1px] before:bg-[var(--border)] space-y-0.5">
                  {headings.map((heading) => (
                    <a
                      key={heading.id}
                      href={`#${heading.id}`}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`
                        block text-[0.85rem] py-1.5 pl-4 relative transition-colors z-10
                        ${heading.level === 3 ? "pl-7 text-[0.8rem]" : ""}
                        ${activeId === heading.id 
                          ? "text-[var(--amber)] font-medium" 
                          : "text-[var(--text-secondary)] hover:text-[var(--foreground)]"
                        }
                      `}
                    >
                      {/* Active indicator line */}
                      {activeId === heading.id && (
                        <span className="absolute left-[-1px] top-1 bottom-1 w-[2px] rounded-full bg-[var(--amber)]" />
                      )}
                      {heading.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}

          </div>
        </aside>

      </div>
    </div>
  );
}
