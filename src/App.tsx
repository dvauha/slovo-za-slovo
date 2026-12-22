import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ProgressProvider } from './context/ProgressContext';
import { HomePage } from './pages/HomePage';
import { TopicPage } from './pages/TopicPage';
import { SurveyApp } from './survey/SurveyApp';

function ScrollToTopOnRouteChange() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function SurveyRoute() {
  const navigate = useNavigate();
  return <SurveyApp onOpenApp={() => navigate('/')} onGoHome={() => navigate('/')} />;
}

export default function App() {
  return (
    <ProgressProvider>
      <HashRouter>
        <ScrollToTopOnRouteChange />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/topic/:topicId" element={<TopicPage />} />
          <Route path="/survey" element={<SurveyRoute />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </ProgressProvider>
  );
}
