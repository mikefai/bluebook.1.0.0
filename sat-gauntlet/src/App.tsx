import type { JSX } from 'react';
import { EXAMS } from './content/exams';
import { createExamRepository } from './content/repository';
import type { ExamRepository } from './domain/types';
import { AppShell } from './app/AppShell';

const defaultRepository = createExamRepository(EXAMS);

interface AppProps {
  readonly repository?: ExamRepository;
}

export function App({ repository = defaultRepository }: AppProps = {}): JSX.Element {
  return <AppShell repository={repository} />;
}
