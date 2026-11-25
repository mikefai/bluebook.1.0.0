import type { JSX } from 'react';
import { EXAM_CATALOG } from './domain/blueprint';
import type { ExamRepository } from './domain/types';
import { AppShell } from './app/AppShell';

const catalogOnlyRepository: ExamRepository = {
  list: () => EXAM_CATALOG,
  get: () => undefined,
};

interface AppProps {
  readonly repository?: ExamRepository;
}

export function App({ repository = catalogOnlyRepository }: AppProps = {}): JSX.Element {
  return <AppShell repository={repository} />;
}
