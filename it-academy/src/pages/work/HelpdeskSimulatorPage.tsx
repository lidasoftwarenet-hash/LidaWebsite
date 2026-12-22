import { useNavigate } from 'react-router-dom';
import { HelpdeskSimulator } from './simulator/HelpdeskSimulator';

export function HelpdeskSimulatorPage() {
  const navigate = useNavigate();
  return <HelpdeskSimulator onExit={() => navigate('/work')} />;
}
