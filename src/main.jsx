import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import Reports from './pages/Reports';
import ReportView from './pages/ReportView';
import Editor from './pages/Editor';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <nav className="no-print">
      <Link to="/">Reports</Link>
      <span className="grow" />
      <Link to="/edit/new">+ New report</Link>
    </nav>
    <main>
      <Routes>
        <Route path="/" element={<Reports />} />
        <Route path="/reports/:id" element={<ReportView />} />
        <Route path="/edit/:id" element={<Editor />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </main>
  </BrowserRouter>,
);

// Saves the app's own files so it opens without internet (production build only).
if (import.meta.env.PROD) navigator.serviceWorker?.register('/sw.js');
