import { TriangleAlert } from 'lucide-react';

export function DisclaimerBanner() {
  return (
    <aside className="report-disclaimer" aria-label="Medical information">
      <TriangleAlert size={18} aria-hidden="true" />
      <p><strong>Medical warning.</strong> MedLens AI helps you read lab reports. Use a clinician’s interpretation for diagnosis and treatment decisions.</p>
    </aside>
  );
}
