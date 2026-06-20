import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ElevatorDetail from './pages/ElevatorDetail';
import Analytics from './pages/Analytics';
import Copilot from './pages/Copilot';
import Operations from './pages/Operations';
import SimCenter from './pages/SimCenter';
import AiSandbox from './pages/AiSandbox';
import TechnicianPortal from './pages/TechnicianPortal';
import { ElevatorProvider } from './context/ElevatorContext';
import './index.css';
import './App.css';

export default function App() {
  return (
    <ElevatorProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="elevator/:id" element={<ElevatorDetail />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="copilot" element={<Copilot />} />
            <Route path="operations" element={<Operations />} />
            <Route path="sim-center" element={<SimCenter />} />
            <Route path="ai-sandbox" element={<AiSandbox />} />
            <Route path="tech-portal" element={<TechnicianPortal />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ElevatorProvider>
  );
}
