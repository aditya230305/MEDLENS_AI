import React, { useRef, useState } from 'react';
import { UploadCloud, FileText, CheckCircle2, ArrowUpRight, LoaderCircle } from 'lucide-react';

interface FileUploaderProps {
  onFileUpload: (file: File, localOnly: boolean) => void;
  onSelectSample: (sampleFilename: string) => void;
  isProcessing: boolean;
  isBackendStarting: boolean;
  currentFilename?: string;
  serviceStatus: 'checking' | 'ready' | 'unavailable';
}

const SAMPLE_REPORTS = [
  {
    filename: 'Sample_Diabetic_Lipid_Panel.pdf',
    title: 'Diabetic & Lipid Panel',
    tag: 'Metabolic & Cardiac Risk',
  },
  {
    filename: 'Sample_Anemia_CBC_Report.pdf',
    title: 'Anemia & CBC Report',
    tag: 'Hematology & Microcytosis',
  },
  {
    filename: 'Sample_Comprehensive_Normal_Checkup.pdf',
    title: 'Normal Health Checkup',
    tag: 'Normal Baseline',
  }
];

export const FileUploader: React.FC<FileUploaderProps> = ({
  onFileUpload,
  onSelectSample,
  isProcessing,
  isBackendStarting,
  currentFilename,
  serviceStatus
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [localOnly, setLocalOnly] = useState(false);

  return (
    <div className="ingestion-grid">
      <section
        id="upload"
        className="upload-card"
        aria-labelledby="upload-title"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file && !isProcessing) onFileUpload(file, localOnly);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.tiff"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file && !isProcessing) onFileUpload(file, localOnly);
          }}
          disabled={isProcessing}
          hidden
        />
        <span className="workflow-icon"><UploadCloud size={24} aria-hidden="true" /></span>
        <h3 id="upload-title">Upload a report</h3>
        <p>Drag and drop a PDF, PNG, JPG, or TIFF.</p>
        <button className="site-button" type="button" onClick={() => fileInputRef.current?.click()} disabled={isProcessing}>
          Choose file
        </button>
        <label className="flex items-center gap-2 mt-3 text-sm text-slate-700">
          <input type="checkbox" checked={localOnly} disabled={isProcessing} onChange={event => setLocalOnly(event.target.checked)} />
          Quick analysis (local engine)
        </label>
        <p role="status" className={serviceStatus === 'ready' ? 'text-emerald-700' : 'text-slate-600'}>
          {serviceStatus === 'ready' ? 'Live service ready' : serviceStatus === 'checking' ? 'Checking live service…' : 'Live service unavailable or waking up'}
        </p>
        {isProcessing && (
          <div className="upload-status" role="status">
            <LoaderCircle size={16} aria-hidden="true" />
            {isBackendStarting ? 'Connecting to the analysis service…' : 'Analyzing your report…'}
          </div>
        )}
      </section>

      <section id="samples" className="sample-library" aria-labelledby="samples-title">
        <h3 id="samples-title">Sample library</h3>
        <p>Open a saved analysis instantly, then run the live pipeline when available.</p>
        <div className="sample-list">
          {SAMPLE_REPORTS.map((sample) => {
            const isSelected = currentFilename === sample.filename;
            const ActionIcon = isSelected ? CheckCircle2 : ArrowUpRight;
            return (
              <button
                type="button"
                key={sample.filename}
                onClick={() => onSelectSample(sample.filename)}
                disabled={isProcessing}
                aria-current={isSelected ? 'true' : undefined}
                className="sample-item"
              >
                <span className="sample-icon"><FileText size={18} aria-hidden="true" /></span>
                <span>
                  <strong>{sample.title}</strong>
                  <small>{sample.tag}</small>
                </span>
                <ActionIcon size={17} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
