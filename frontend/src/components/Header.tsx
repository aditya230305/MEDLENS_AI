import { ArrowUpRight, FlaskConical, Focus, LayoutGrid, MessageCircle, Upload } from 'lucide-react';

interface HeaderProps {
  hasReport: boolean;
  onAsk: () => void;
}

export function Header({ hasReport, onAsk }: HeaderProps) {
  return (
    <header className="site-header">
      <div className="site-container header-inner">
        <a className="site-brand" href="#top">
          <span className="brand-mark"><Focus size={21} aria-hidden="true" /></span>
          MedLens<span className="brand-ai"> AI</span>
        </a>
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#samples"><FlaskConical size={16} aria-hidden="true" /> Sample library</a>
          <a href={hasReport ? '#results' : '#workspace'}><LayoutGrid size={16} aria-hidden="true" /> Report workspace</a>
          {hasReport ? (
            <button type="button" onClick={onAsk}><MessageCircle size={16} aria-hidden="true" /> Ask AI</button>
          ) : (
            <a href="#how-it-works">How it works <ArrowUpRight size={14} aria-hidden="true" /></a>
          )}
        </nav>
        <a className="site-button header-upload" href="#upload"><Upload size={16} aria-hidden="true" /> Upload report</a>
      </div>
    </header>
  );
}
