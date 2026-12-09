import type { PointerEvent } from 'react';
import { ArrowDown, ArrowRight, FileText, ListChecks, MessageCircle, ScanLine, Upload } from 'lucide-react';

const workflow = [
  { icon: Upload, title: 'Add a lab report', text: 'Upload a PDF or scan, or start with a sample from the library.' },
  { icon: ListChecks, title: 'Review your results', text: 'See extracted values, units, and reference ranges together.' },
  { icon: MessageCircle, title: 'Ask about the details', text: 'Read a plain-language summary and ask follow-up questions about the report.' },
];

function tiltScene(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const scene = event.currentTarget;
  const bounds = scene.getBoundingClientRect();
  const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
  const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
  scene.style.setProperty('--tilt-x', `${-vertical * 14}deg`);
  scene.style.setProperty('--tilt-y', `${horizontal * 18}deg`);
}

export function LandingIntro() {
  return (
    <>
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="hero-copy">
          <div className="hero-topic"><ScanLine size={15} aria-hidden="true" /> Lab report companion</div>
          <h1 id="landing-title">Understand your <em>lab report.</em></h1>
          <p>See what your lab measured, review results against the reported reference ranges, and unpack unfamiliar terms in plain language.</p>
          <div className="hero-actions">
            <a className="site-button" href="#upload">Upload a report <ArrowRight size={17} aria-hidden="true" /></a>
            <a className="site-button secondary" href="#samples">Try a sample <ArrowDown size={16} aria-hidden="true" /></a>
          </div>
        </div>
        <div
          className="lens-scene"
          aria-hidden="true"
          onPointerMove={tiltScene}
          onPointerLeave={({ currentTarget }) => {
            currentTarget.style.removeProperty('--tilt-x');
            currentTarget.style.removeProperty('--tilt-y');
          }}
        >
          <div className="scene-radar" />
          <div className="scene-stage">
            <div className="scene-doc scene-doc-back" />
            <div className="scene-doc scene-doc-front">
              <span className="scene-file"><FileText size={20} /></span>
              <strong>Lab report</strong>
              <span>Sample results</span>
              <div className="scene-doc-line" />
              <div className="scene-doc-line short" />
              <div className="scene-doc-line" />
              <div className="scene-scan" />
            </div>
            <div className="scene-lens"><div className="lens-glass" /></div>
            <div className="scene-note"><ListChecks size={18} /><span><strong>Results, organized</strong><small>Values · Units · Ranges</small></span></div>
          </div>
        </div>
      </section>
      <section id="how-it-works" className="workflow" aria-labelledby="workflow-title">
        <h2 id="workflow-title">From lab report to plain language</h2>
        <div className="workflow-grid">
          {workflow.map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <span className="workflow-icon"><Icon size={20} aria-hidden="true" /></span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
