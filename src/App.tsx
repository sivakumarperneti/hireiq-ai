import React, { useEffect, useState } from 'react';
import { AISettingsModal } from './components/AISettingsModal';
import { CandidateDrawer } from './components/CandidateDrawer';
import { CloudSyncModal } from './components/CloudSyncModal';
import { CommandPalette } from './components/CommandPalette';
import { IntegrationsModal } from './components/IntegrationsModal';
import { Layout } from './components/Layout';
import { NewJobModal } from './components/NewJobModal';
import { HiringProvider, useHiring } from './store/useHiringStore';
import { AgentView } from './views/AgentView';
import { BooleanBuilderView } from './views/BooleanBuilderView';
import { CandidatesView } from './views/CandidatesView';
import { DashboardView } from './views/DashboardView';
import { JDAnalyzerView } from './views/JDAnalyzerView';
import { ResumeScreenerView } from './views/ResumeScreenerView';

function AppShell() {
  const { activeTab, activeJob } = useHiring();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [integrationsOpen, setIntegrationsOpen] = useState(false);
  const [newJobOpen, setNewJobOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);

  const selectedCandidate = activeJob.candidates.find((c) => c.id === selectedCandidateId) || null;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <Layout
      onOpenSettings={() => setSettingsOpen(true)}
      onOpenSync={() => setSyncOpen(true)}
      onOpenIntegrations={() => setIntegrationsOpen(true)}
      onOpenNewJob={() => setNewJobOpen(true)}
      onOpenCommand={() => setCommandOpen(true)}
    >
      {activeTab === 'dashboard' && (
        <DashboardView onSelectCandidate={(c) => setSelectedCandidateId(c.id)} />
      )}
      {activeTab === 'jd-analyzer' && <JDAnalyzerView />}
      {activeTab === 'boolean-builder' && <BooleanBuilderView />}
      {activeTab === 'resume-screener' && (
        <ResumeScreenerView onSelectCandidate={(c) => setSelectedCandidateId(c.id)} />
      )}
      {activeTab === 'candidates' && (
        <CandidatesView onSelectCandidate={(c) => setSelectedCandidateId(c.id)} />
      )}
      {activeTab === 'agent' && <AgentView onOpenSettings={() => setSettingsOpen(true)} />}

      <CandidateDrawer candidate={selectedCandidate} onClose={() => setSelectedCandidateId(null)} />
      <AISettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <CloudSyncModal open={syncOpen} onClose={() => setSyncOpen(false)} />
      <IntegrationsModal
        open={integrationsOpen}
        onClose={() => setIntegrationsOpen(false)}
        onOpenCloudSync={() => setSyncOpen(true)}
        onOpenAISettings={() => setSettingsOpen(true)}
      />
      <NewJobModal open={newJobOpen} onClose={() => setNewJobOpen(false)} />
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenSync={() => setSyncOpen(true)}
        onOpenIntegrations={() => setIntegrationsOpen(true)}
        onOpenNewJob={() => setNewJobOpen(true)}
      />
    </Layout>
  );
}

export default function App() {
  return (
    <HiringProvider>
      <AppShell />
    </HiringProvider>
  );
}
