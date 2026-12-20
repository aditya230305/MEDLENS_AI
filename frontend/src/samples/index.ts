import type { ProcessReportResponse, StructuredMedicalRecord } from '../types';
import diabetes from './Sample_Diabetic_Lipid_Panel.json';
import anemia from './Sample_Anemia_CBC_Report.json';
import normal from './Sample_Comprehensive_Normal_Checkup.json';

export const savedSamples: Record<string, ProcessReportResponse> = Object.fromEntries(
  [diabetes, anemia, normal].map(sample => [sample.file_name, sample as ProcessReportResponse])
);

export const savedQuestions = [
  'Which results are flagged?',
  'Which results are within range?',
  'What should I ask my clinician?'
];

export function answerSavedQuestion(question: string, record: StructuredMedicalRecord): string {
  const formatTests = (tests: StructuredMedicalRecord['tests']) =>
    tests.map(test => `• ${test.test_name}: ${test.value} ${test.unit} (reported range: ${test.reference_range}; ${test.status})`).join('\n');

  if (question === savedQuestions[0]) {
    return record.abnormal_tests.length ? formatTests(record.abnormal_tests) : 'This sample has no flagged results.';
  }
  if (question === savedQuestions[1]) {
    return formatTests(record.tests.filter(test => test.status === 'NORMAL')) || 'No results are labeled within range in this sample.';
  }
  return 'Questions to discuss with your clinician:\n• How should I interpret these results alongside my medical history?\n• Are any flagged values worth checking again?\n• Which results should we review at my next appointment?';
}
