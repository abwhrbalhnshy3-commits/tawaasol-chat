import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import AppShell from './components/AppShell.jsx';
import SignIn from './pages/SignIn.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Contacts from './pages/Contacts.jsx';
import ChatInterface from './pages/ChatInterface.jsx';
import Profile from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import MessageHistory from './pages/MessageHistory.jsx';
import ConnectionRequests from './pages/ConnectionRequests.jsx';
import SharedMedia from './pages/SharedMedia.jsx';

function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-note">Loading your workspace…</div>;
  if (!user) return <Navigate to="/signin" replace />;
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/signin" element={<SignIn />} />
          <Route element={<Protected />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/chat-interface" element={<ChatInterface />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/message-history" element={<MessageHistory />} />
            <Route path="/connection-requests" element={<ConnectionRequests />} />
            <Route path="/shared-media" element={<SharedMedia />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
