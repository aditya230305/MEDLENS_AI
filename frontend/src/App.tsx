import React, { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import {
  FileText,
  Stethoscope,
  HeartHandshake,
  Table,
  ShieldCheck,
  MessageSquare,
  AlertCircle
} from 'lucide-react';

import { Header } from './components/Header';
import { LandingIntro } from './components/LandingIntro';
import { DisclaimerBanner } from './components/DisclaimerBanner';
import { FileUploader } from './components/FileUploader';
import { EntityTable } from './components/EntityTable';
import { StructuredSummary } from './components/StructuredSummary';
import { PatientExplanation } from './components/PatientExplanation';
import { GuardrailReport } from './components/GuardrailReport';
import { QAChatDrawer } from './components/QAChatDrawer';

import { ProcessReportResponse } from './types';
import { savedSamples } from './samples';

type ActiveTab = 'summary' | 'explanation' | 'entities' | 'guardrail';

const BACKEND_STARTUP_TIMEOUT_MS = 90_000;
const BACKEND_HEALTH_REQUEST_TIMEOUT_MS = 10_000;
const BACKEND_RETRY_DELAY_MS = 4_000;
const BACKEND_KEEPALIVE_MS = 5 * 60_000;
const ANALYSIS_TIMEOUT_MS = 120_000;

const getApiError = async (response: Response, action: string): Promise<Error> => {
  const responseText = await response.text();
  let detail = '';

  if (responseText) {
    try {
      const body = JSON.parse(responseText);
      if (typeof body.detail === 'string') {
        detail = body.detail;
      } else if (typeof body.message === 'string') {
        detail = body.message;
      }
    } catch {
      if (!responseText.trimStart().startsWith('<')) {
        detail = responseText.trim().slice(0, 300);
      }
    }
  }

  const statusText = response.statusText ? ` ${response.statusText}` : '';
  return new Error(
    `${action} (HTTP ${response.status}${statusText})${detail ? `: ${detail}` : ''}`
  );
};

const waitFor = (milliseconds: number) =>
  new Promise((resolve) => window.setTimeout(resolve, milliseconds));

export const App: React.FC = () => {
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isBackendStarting, setIsBackendStarting] = useState<boolean>(false);
  const [report, setReport] = useState<{ data: ProcessReportResponse; version: number; saved: boolean } | null>(null);
  const reportData = report?.data;
  const [activeTab, setActiveTab] = useState<ActiveTab>('summary');
  const [isQADrawerOpen, setIsQADrawerOpen] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [serviceStatus, setServiceStatus] = useState<'checking' | 'ready' | 'unavailable'>('checking');
  const requestInProgress = useRef(false);

  useEffect(() => {
    let stopped = false;
    let controller: AbortController | null = null;
    const warmBackend = async () => {
      if (stopped || controller || document.visibilityState !== 'visible' || requestInProgress.current) return;
      controller = new AbortController();
      const timeout = window.setTimeout(() => controller?.abort(), BACKEND_HEALTH_REQUEST_TIMEOUT_MS);
      try {
        const response = await fetch('/api/health', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Backend unavailable');
        const health = await response.json();
        if (!stopped) setServiceStatus(health.status === 'ok' || health.status === 'healthy' ? 'ready' : 'unavailable');
      } catch {
        if (!stopped) setServiceStatus('unavailable');
      } finally {
        clearTimeout(timeout);
        controller = null;
      }
    };
    void warmBackend();
    const retry = window.setTimeout(warmBackend, 45_000);
    const interval = window.setInterval(warmBackend, BACKEND_KEEPALIVE_MS);
    document.addEventListener('visibilitychange', warmBackend);
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearInterval(interval);
      controller?.abort();
      document.removeEventListener('visibilitychange', warmBackend);
    };
  }, []);

  const reportOutput = useRef<HTMLDivElement>(null);

  const waitForBackend = async () => {
    const deadline = Date.now() + BACKEND_STARTUP_TIMEOUT_MS;
    let lastError = 'The backend did not respond.';
    setIsBackendStarting(true);

    try {
      while (Date.now() < deadline) {
        const controller = new AbortController();
        const timeout = window.setTimeout(
          () => controller.abort(),
          Math.min(BACKEND_HEALTH_REQUEST_TIMEOUT_MS, deadline - Date.now())
        );

        try {
          const res = await fetch('/api/health', {
            cache: 'no-store',
            signal: controller.signal
          });

          if (res.ok) {
            const health = await res.json();
            if (health.status !== 'ok' && health.status !== 'healthy') throw new Error('Backend is not ready');
            setServiceStatus('ready');
            return;
          }

          lastError = (await getApiError(res, 'Backend health check failed')).message;
        } catch (err) {
          lastError = err instanceof Error ? err.message : String(err);
        } finally {
          window.clearTimeout(timeout);
        }

        const remaining = deadline - Date.now();
        if (remaining > 0) {
          await waitFor(Math.min(BACKEND_RETRY_DELAY_MS, remaining));
        }
      }
    } finally {
      setIsBackendStarting(false);
    }

    throw new Error(
      `The backend did not become ready within 90 seconds. ${lastError}`
    );
  };

  const displayReport = (data: ProcessReportResponse, saved: boolean) => {
    setReport(previous => ({ data, saved, version: (previous?.version ?? 0) + 1 }));
    setActiveTab('summary');
    setIsQADrawerOpen(false);
    window.requestAnimationFrame(() => reportOutput.current?.focus());
  };

  const openSample = (filename: string) => {
    if (requestInProgress.current) return;
    setErrorMsg(null);
    displayReport(savedSamples[filename], true);
  };

  const processReport = async (url: string, body?: FormData, sampleFilename?: string) => {
    if (requestInProgress.current) return;
    requestInProgress.current = true;
    setIsProcessing(true);
    setErrorMsg(null);
    setIsQADrawerOpen(false);

    try {
      await waitForBackend();
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), ANALYSIS_TIMEOUT_MS);
      try {
        const response = await fetch(url, { method: 'POST', body, signal: controller.signal });
        if (!response.ok) throw await getApiError(response, 'Unable to analyze the report');
        const data: ProcessReportResponse = await response.json();
        if (!data.success) throw new Error('Analysis did not complete');
        displayReport(data, false);
      } finally {
        clearTimeout(timeout);
      }
    } catch (error) {
      console.warn('Report analysis failed', error);
      setServiceStatus('unavailable');
      if (sampleFilename) {
        displayReport(savedSamples[sampleFilename], true);
        setErrorMsg('Live analysis is unavailable. The saved sample is ready to explore below.');
      } else {
        setErrorMsg('Live analysis could not complete. Try again once the service is available, or open a saved sample from the library.');
      }
    } finally {
      requestInProgress.current = false;
      setIsProcessing(false);
      window.requestAnimationFrame(() => reportOutput.current?.focus());
    }
  };

  const handleFileUpload = (file: File, localOnly: boolean) => {
    const body = new FormData();
    body.append('file', file);
    void processReport(localOnly ? '/api/process-upload?local_only=true' : '/api/process-upload', body);
  };

  return (
    <div className="medlens-dashboard" id="top">
      <Header hasReport={Boolean(reportData)} onAsk={() => setIsQADrawerOpen(true)} />

      <main className="site-container site-main">
        <LandingIntro />
        <section className="report-workspace" id="workspace" aria-labelledby="workspace-title">
          <div className="workspace-heading">
            <h2 id="workspace-title">Report workspace</h2>
            <p>Upload your lab report or explore an example.</p>
          </div>
          <FileUploader
            onFileUpload={handleFileUpload}
            onSelectSample={openSample}
            serviceStatus={serviceStatus}
            isProcessing={isProcessing}
            isBackendStarting={isBackendStarting}
            currentFilename={reportData?.file_name}
          />
          <DisclaimerBanner />
        </section>

        <div className="report-output" ref={reportOutput} tabIndex={-1} aria-label="Report analysis">
          {errorMsg && (
            <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {reportData && (
            <section id="results" className="results-panel space-y-4" aria-labelledby="results-title">
              {report?.saved && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 border border-blue-200 p-3 text-sm text-blue-900">
                  <span><strong>Saved sample analysis.</strong> Generated from the bundled sample PDF using the local MedLens engine. Ready without the live service.</span>
                  <button className="site-button secondary" disabled={isProcessing} onClick={() => void processReport(`/api/process-sample/${encodeURIComponent(reportData.file_name)}`, undefined, reportData.file_name)}>
                    Run live analysis
                  </button>
                </div>
              )}
              <div className="results-heading">
                <span className="workflow-icon"><FileText size={21} aria-hidden="true" /></span>
                <div><h2 id="results-title">Report results</h2><p>{reportData.file_name}</p></div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-200 pb-2">

                <div className="flex flex-wrap items-center gap-2 pb-1">
                  <button
                    onClick={() => setActiveTab('summary')}
                    aria-pressed={activeTab === 'summary'}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                      activeTab === 'summary'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <Stethoscope className="w-4 h-4" />
                    <span>Overview</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('explanation')}
                    aria-pressed={activeTab === 'explanation'}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                      activeTab === 'explanation'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <HeartHandshake className="w-4 h-4" />
                    <span>Plain-language guide</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('entities')}
                    aria-pressed={activeTab === 'entities'}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                      activeTab === 'entities'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <Table className="w-4 h-4" />
                    <span>Test values ({reportData.record.tests.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab('guardrail')}
                    aria-pressed={activeTab === 'guardrail'}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                      activeTab === 'guardrail'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Accuracy checks</span>
                  </button>
                </div>

                <button
                  onClick={() => setIsQADrawerOpen(true)}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Ask about this report</span>
                </button>
              </div>

              <div className="pt-2">
                {activeTab === 'summary' && (
                  <StructuredSummary summaryText={reportData.structured_summary} />
                )}

                {activeTab === 'explanation' && (
                  <PatientExplanation explanationText={reportData.patient_explanation} />
                )}

                {activeTab === 'entities' && (
                  <EntityTable record={reportData.record} />
                )}

                {activeTab === 'guardrail' && (
                  <GuardrailReport validation={reportData.validation} />
                )}
              </div>

            </section>
          )}
        </div>
      </main>

      <QAChatDrawer
        key={report?.version}
        isOpen={isQADrawerOpen}
        onClose={() => setIsQADrawerOpen(false)}
        record={reportData ? reportData.record : null}
        savedSample={report?.saved ?? false}
      />

      <Analytics />
    </div>
  );
};

export default App;
