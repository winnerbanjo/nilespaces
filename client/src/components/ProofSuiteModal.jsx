import React, { useState } from 'react';
import { X, CheckCircle2, AlertOctagon, RefreshCw, Play, ShieldAlert, ExternalLink } from 'lucide-react';
import { apiRequest } from '../api';

export default function ProofSuiteModal({ onClose }) {
  const [running, setRunning] = useState(false);
  const [suiteResults, setSuiteResults] = useState(null);
  const [error, setError] = useState('');

  const runAllProofs = async () => {
    setRunning(true);
    setError('');
    try {
      const data = await apiRequest('/test/run-suite', { method: 'POST' });
      setSuiteResults(data);
    } catch (err) {
      setError(err.message || 'Failed to execute proof suite');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-cream rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-[#FFEED9] overflow-hidden my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#FFEED9]">
          <div>
            <span className="text-xs font-bold text-cobalt uppercase tracking-wider block">
              Requirement 7 Deliverable
            </span>
            <h3 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight">
              Product Verification & Proof Suite
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-ink-400 hover:text-ink hover:bg-[#FFEED9]/80 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <p className="text-xs sm:text-sm text-ink-600 leading-relaxed">
            Execute the complete automated end-to-end proof suite to verify real availability lookups, server-side payments, duplicate idempotency, supplier timeouts, the <em>vela.ng</em> refund scenario, renewal lifecycle, and live readiness.
          </p>

          <button
            onClick={runAllProofs}
            disabled={running}
            className="w-full py-3.5 bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-dark text-white font-bold text-sm rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {running ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Executing Verification Proofs…</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Run Automated Proof Suite</span>
              </>
            )}
          </button>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium">
              {error}
            </div>
          )}

          {/* Results display */}
          {suiteResults && (
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              <div className="flex items-center justify-between pb-2 border-b border-[#FFEED9]">
                <span className="text-xs font-bold text-ink-700">Suite Execution Results:</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  suiteResults.allPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {suiteResults.allPassed ? 'ALL VERIFICATIONS PASSED' : 'PARTIAL PASS'}
                </span>
              </div>

              {suiteResults.results?.map((res) => {
                const isPassed = res.status === 'PASSED';
                const isInspected = res.status === 'INSPECTED';

                return (
                  <div
                    key={res.step}
                    className="p-3.5 bg-white rounded-2xl border border-[#FFEED9] shadow-sm text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {isPassed && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        {isInspected && <ShieldAlert className="w-4 h-4 text-cobalt shrink-0" />}
                        {!isPassed && !isInspected && <AlertOctagon className="w-4 h-4 text-red-600 shrink-0" />}
                        <span className="font-bold text-ink">
                          {res.step}. {res.title}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        isPassed
                          ? 'bg-emerald-50 text-emerald-700'
                          : (isInspected ? 'bg-blue-50 text-cobalt' : 'bg-red-50 text-red-600')
                      }`}>
                        {res.status}
                      </span>
                    </div>

                    {res.details && (
                      <div className="bg-cream-50 p-2.5 rounded-xl font-mono text-[11px] text-ink-700 space-y-1 overflow-x-auto">
                        {Object.entries(res.details).map(([k, v]) => (
                          <div key={k} className="flex gap-2">
                            <span className="text-ink-400 shrink-0">{k}:</span>
                            <span className="break-all">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
