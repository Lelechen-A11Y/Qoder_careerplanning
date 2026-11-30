import { Suspense, lazy, useEffect } from 'react';
import { useReducedMotion } from 'framer-motion';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout';
import Analytics from './components/Analytics';
import ErrorBoundary from './components/ErrorBoundary';
import JourneyGuard from './components/JourneyGuard';
import { AppProvider } from './context/AppContext';

const Explore = lazy(() => import('./pages/Explore'));
const Assessment = lazy(() => import('./pages/AssessmentPage'));
const Home = lazy(() => import('./pages/Home'));
const Mentor = lazy(() => import('./pages/Mentor'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Overview = lazy(() => import('./pages/Overview'));
const ParentShare = lazy(() => import('./pages/ParentShare'));
const Result = lazy(() => import('./pages/Result'));
const Review = lazy(() => import('./pages/Review'));
const Survey = lazy(() => import('./pages/Survey'));
const Safeguard = lazy(() => import('./pages/Safeguard'));
const Careers = lazy(() => import('./pages/Careers'));
const CareerDetail = lazy(() => import('./pages/CareerDetail'));
const CareerCompare = lazy(() => import('./pages/CareerCompare'));
const CareerReport = lazy(() => import('./pages/CareerReport'));

function ScrollToTop() {
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [pathname, reduceMotion]);
  return null;
}

export default function App() {
  return <ErrorBoundary><AppProvider><BrowserRouter>
    <ScrollToTop />
    <Analytics />
    <Suspense fallback={<div className="grid min-h-[60vh] place-items-center bg-[#010828] text-sm text-slate-400">正在打开你的决策空间…</div>}>
      <Routes>
        <Route path="/parent" element={<ParentShare />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/overview" element={<JourneyGuard require="overview"><Overview /></JourneyGuard>} />
          <Route path="/survey" element={<Survey />} />
          <Route path="/assessment" element={<Assessment />} />
          <Route path="/explore" element={<JourneyGuard require="survey"><Explore /></JourneyGuard>} />
          <Route path="/result" element={<JourneyGuard require="selection"><Result /></JourneyGuard>} />
          <Route path="/review" element={<JourneyGuard require="plan"><Review /></JourneyGuard>} />
          <Route path="/safeguard" element={<JourneyGuard require="plan"><Safeguard /></JourneyGuard>} />
          <Route path="/mentor" element={<Mentor />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/careers/compare" element={<CareerCompare />} />
          <Route path="/careers/report" element={<CareerReport />} />
          <Route path="/careers/report/:reportId" element={<CareerReport />} />
          <Route path="/careers/:careerId" element={<CareerDetail />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </BrowserRouter></AppProvider></ErrorBoundary>;
}
