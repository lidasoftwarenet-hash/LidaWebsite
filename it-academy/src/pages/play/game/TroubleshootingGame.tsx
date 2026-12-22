import { useState } from 'react';
import { ScenarioSelector } from './ScenarioSelector';
import { GameSession } from './GameSession';
import { DiagnosisModal } from './DiagnosisModal';
import { GameResult } from './GameResult';
import { buildSessionRecord } from '../../../lib/scenarioEngine';
import { useTroubleshootingStore } from '../../../store/troubleshootingStore';
import type { TroubleshootingScenario, GameSessionRecord } from '../../../types/troubleshooting';

type GamePhase = 'selecting' | 'playing' | 'result';

export function TroubleshootingGame() {
  const { addSession } = useTroubleshootingStore();

  const [phase, setPhase] = useState<GamePhase>('selecting');
  const [selectedScenario, setSelectedScenario] = useState<TroubleshootingScenario | null>(null);
  const [usedActionIds, setUsedActionIds] = useState<string[]>([]);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [showDiagnosisModal, setShowDiagnosisModal] = useState(false);
  const [sessionRecord, setSessionRecord] = useState<GameSessionRecord | null>(null);

  function handleScenarioSelect(scenario: TroubleshootingScenario) {
    setSelectedScenario(scenario);
    setUsedActionIds([]);
    setWrongAttempts(0);
    setShowDiagnosisModal(false);
    setSessionRecord(null);
    setPhase('playing');
  }

  function handleActionUsed(actionId: string) {
    setUsedActionIds(prev => {
      if (prev.includes(actionId)) return prev;
      return [...prev, actionId];
    });
  }

  function handleDiagnoseCorrect() {
    if (!selectedScenario) return;
    setShowDiagnosisModal(false);
    const record = buildSessionRecord(selectedScenario, usedActionIds, wrongAttempts);
    addSession(record);
    setSessionRecord(record);
    setPhase('result');
  }

  function handleDiagnoseWrong() {
    setWrongAttempts(prev => prev + 1);
  }

  function handleReplay() {
    setUsedActionIds([]);
    setWrongAttempts(0);
    setShowDiagnosisModal(false);
    setSessionRecord(null);
    setPhase('playing');
  }

  function handleNewScenario() {
    setSelectedScenario(null);
    setUsedActionIds([]);
    setWrongAttempts(0);
    setShowDiagnosisModal(false);
    setSessionRecord(null);
    setPhase('selecting');
  }

  if (phase === 'selecting') {
    return <ScenarioSelector onSelect={handleScenarioSelect} />;
  }

  if (phase === 'playing' && selectedScenario) {
    return (
      <>
        <GameSession
          scenario={selectedScenario}
          usedActionIds={usedActionIds}
          onActionUsed={handleActionUsed}
          onDiagnose={() => setShowDiagnosisModal(true)}
          onAbandon={handleNewScenario}
        />
        <DiagnosisModal
          open={showDiagnosisModal}
          scenario={selectedScenario}
          wrongAttempts={wrongAttempts}
          onCorrect={handleDiagnoseCorrect}
          onWrong={handleDiagnoseWrong}
          onClose={() => setShowDiagnosisModal(false)}
        />
      </>
    );
  }

  if (phase === 'result' && sessionRecord && selectedScenario) {
    return (
      <GameResult
        sessionRecord={sessionRecord}
        scenario={selectedScenario}
        onReplay={handleReplay}
        onNewScenario={handleNewScenario}
      />
    );
  }

  return null;
}
