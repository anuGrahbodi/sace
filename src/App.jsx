import React from 'react';
import { BrowserRouter, Redirect, Route, Switch } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { BroadcasterSessionProvider } from './context/BroadcasterSessionContext';
import LandingPage from './pages/LandingPage';
import PermissionPage from './pages/PermissionPage';
import CameraQRPage from './pages/CameraQRPage';
import ConnectedPage from './pages/ConnectedPage';
import BlankScreenPage from './pages/BlankScreenPage';
import ScanQRPage from './pages/ScanQRPage';
import WatchStreamPage from './pages/WatchStreamPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <BroadcasterSessionProvider>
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
        </BroadcasterSessionProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
