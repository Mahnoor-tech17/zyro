import { Navigate, Route, Routes } from 'react-router-dom';
import PrivateRoute from './private-route.jsx';
import AppLayout from '../components/layout/AppLayout.jsx';
import Login from '../pages/Login.jsx';
import NewSearch from '../pages/NewSearch.jsx';
import Results from '../pages/Results.jsx';
import History from '../pages/History.jsx';
import Settings from '../pages/Settings.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<PrivateRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<NewSearch />} />
          <Route path="/jobs/:id" element={<Results />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
