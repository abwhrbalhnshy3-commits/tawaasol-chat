import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Logo from './components/Logo';
import Login from './pages/Login';
import Chats from './pages/Chats';
import Chat from './pages/Chat';
import Updates from './pages/Updates';
import StatusViewer from './pages/StatusViewer';
import StatusComposer from './pages/StatusComposer';
import Calls from './pages/Calls';
import Contacts from './pages/Contacts';
import NewGroup from './pages/NewGroup';
import Settings from './pages/Settings';
import EditProfile from './pages/EditProfile';
import Privacy from './pages/Privacy';
import Notifications from './pages/Notifications';
import Appearance from './pages/Appearance';
import ChatSettings from './pages/ChatSettings';
import About from './pages/About';
import Assistant from './pages/Assistant';

function Splash() {
  return (
    <div className="app-frame items-center justify-center">
      <Logo size={72} className="animate-pulse rounded-[22px]" />
    </div>
  );
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnly>
            <Login />
          </PublicOnly>
        }
      />
      <Route
        path="/"
        element={
          <Protected>
            <Chats />
          </Protected>
        }
      />
      <Route
        path="/chat/:id"
        element={
          <Protected>
            <Chat />
          </Protected>
        }
      />
      <Route
        path="/updates"
        element={
          <Protected>
            <Updates />
          </Protected>
        }
      />
      <Route
        path="/status/new"
        element={
          <Protected>
            <StatusComposer />
          </Protected>
        }
      />
      <Route
        path="/status/:userId"
        element={
          <Protected>
            <StatusViewer />
          </Protected>
        }
      />
      <Route
        path="/calls"
        element={
          <Protected>
            <Calls />
          </Protected>
        }
      />
      <Route
        path="/new-chat"
        element={
          <Protected>
            <Contacts />
          </Protected>
        }
      />
      <Route
        path="/new-group"
        element={
          <Protected>
            <NewGroup />
          </Protected>
        }
      />
      <Route
        path="/settings"
        element={
          <Protected>
            <Settings />
          </Protected>
        }
      />
      <Route
        path="/settings/profile"
        element={
          <Protected>
            <EditProfile />
          </Protected>
        }
      />
      <Route
        path="/settings/privacy"
        element={
          <Protected>
            <Privacy />
          </Protected>
        }
      />
      <Route
        path="/settings/notifications"
        element={
          <Protected>
            <Notifications />
          </Protected>
        }
      />
      <Route
        path="/settings/appearance"
        element={
          <Protected>
            <Appearance />
          </Protected>
        }
      />
      <Route
        path="/settings/chat"
        element={
          <Protected>
            <ChatSettings />
          </Protected>
        }
      />
      <Route
        path="/settings/about"
        element={
          <Protected>
            <About />
          </Protected>
        }
      />
      <Route
        path="/assistant"
        element={
          <Protected>
            <Assistant />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
