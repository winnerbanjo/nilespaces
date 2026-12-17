import React, { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';

export default function SearchHero({ query, setQuery, onSearch, isSearching }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (query && query.trim()) {
      onSearch(query.trim());
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  return (
    <section className="pt-12 pb-8 sm:pt-20 sm:pb-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto text-center">
        {/* Exact Approved Headline */}
        <h1 className="text-3xl sm:text-5xl font-extrabold text-ink tracking-tight mb-6 sm:mb-8">
          Find your domain.
        </h1>

        {/* Wide Search Field & Cobalt Button */}
        <form
          onSubmit={handleSubmit}
          className="relative flex flex-col sm:flex-row items-stretch gap-2.5 sm:gap-2 bg-white p-2 rounded-2xl shadow-sm border border-[#FFEED9] focus-within:border-cobalt/60 focus-within:ring-2 focus-within:ring-cobalt/20 transition-all"
        >
          <div className="relative flex-1 flex items-center pl-3">
            <Search className="w-5 h-5 text-ink-400 shrink-0 mr-2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter your business name or domain"
              className="w-full py-3 pr-4 text-base sm:text-lg text-ink placeholder:text-ink-400 bg-transparent focus:outline-none font-medium"
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
            />
          </div>

          <button
            type="submit"
            disabled={!query.trim() || isSearching}
            className="w-full sm:w-auto px-7 py-3.5 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white font-semibold text-base rounded-xl transition-colors duration-150 flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            {isSearching ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Checking…</span>
              </>
            ) : (
              <span>Search</span>
            )}
          </button>
        </form>

        <p className="mt-3 text-xs sm:text-sm text-ink-500 font-normal">
          Check real-time availability for <span className="font-semibold text-ink-700">.com.ng</span>, <span className="text-ink-600">.ng</span>, and <span className="text-ink-600">.com</span> domains in naira.
        </p>
      </div>
    </section>
  );
}
