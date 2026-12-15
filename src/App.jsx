import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Redirect, Route, Switch } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { BroadcasterSessionProvider } from './context/BroadcasterSessionContext';
import LandingPage from './pages/LandingPage';

// Lazy-load secondary routes so '/' stays ultra-fast without loading jsQR or QRCode upfront
const PermissionPage = lazy(() => import('./pages/PermissionPage'));
const CameraQRPage = lazy(() => import('./pages/CameraQRPage'));
const ConnectedPage = lazy(() => import('./pages/ConnectedPage'));
const BlankScreenPage = lazy(() => import('./pages/BlankScreenPage'));
const ScanQRPage = lazy(() => import('./pages/ScanQRPage'));
const WatchStreamPage = lazy(() => import('./pages/WatchStreamPage'));

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <BroadcasterSessionProvider>
          <Suspense fallback={<div className="route-loading">Loading Sacé...</div>}>
            <Switch>
              <Route exact path="/" component={LandingPage} />
              <Route exact path="/permission" component={PermissionPage} />
              <Route exact path="/camera" component={CameraQRPage} />
              <Route exact path="/camera/connected" component={ConnectedPage} />
              <Route exact path="/blank-screen" component={BlankScreenPage} />
              <Route exact path="/scan" component={ScanQRPage} />
              <Route path="/watch/:roomId" component={WatchStreamPage} />
              <Redirect to="/" />
            </Switch>
          </Suspense>
        </BroadcasterSessionProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
