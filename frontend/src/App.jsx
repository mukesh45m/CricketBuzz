import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { HomePage } from "./pages/HomePage";
import { MatchesPage } from "./pages/MatchesPage";
import { SeriesPage } from "./pages/SeriesPage";
import { TeamsPage } from "./pages/TeamsPage";
import { PublicTeamDetailPage } from "./pages/PublicTeamDetailPage";
import { PlayerProfilePage } from "./pages/PlayerProfilePage";
import { MatchDetailStubPage } from "./pages/MatchDetailStubPage";
import { SetupStatusPage } from "./pages/SetupStatusPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ConductorDashboardPage } from "./pages/conductor/ConductorDashboardPage";
import { ConductorTeamsPage } from "./pages/conductor/ConductorTeamsPage";
import { ConductorTeamDetailPage } from "./pages/conductor/ConductorTeamDetailPage";
import { ConductorMatchesPage } from "./pages/conductor/ConductorMatchesPage";
import { ConductorMatchManagePage } from "./pages/conductor/ConductorMatchManagePage";
import { ConductorScoringPage } from "./pages/conductor/ConductorScoringPage";
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminLayout } from './layouts/AdminLayout';
import { AdminConductorsPage } from './pages/admin/AdminConductorsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminPlaceholderPage } from './pages/admin/AdminPlaceholderPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/live"
            element={
              <MatchesPage
                defaultStatus="active"
                title="Live Scores"
                subtitle="Ongoing and paused cricket matches updating in real time."
              />
            }
          />
          <Route
            path="/upcoming"
            element={
              <MatchesPage
                defaultStatus="upcoming"
                title="Upcoming Fixtures"
                subtitle="Scheduled matches and fixtures with completed tosses."
              />
            }
          />
          <Route
            path="/results"
            element={
              <MatchesPage
                defaultStatus="completed"
                title="Recent Results"
                subtitle="Completed matches and published final outcomes."
              />
            }
          />
          <Route path="/matches" element={<MatchesPage />} />
          <Route path="/matches/:id" element={<MatchDetailStubPage />} />
          <Route path="/series" element={<SeriesPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/teams/:id" element={<PublicTeamDetailPage />} />
          <Route path="/players/:id" element={<PlayerProfilePage />} />
          <Route path="/status" element={<SetupStatusPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["super_admin"]}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="conductors" element={<AdminConductorsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route
              path="matches"
              element={<AdminPlaceholderPage title="Match Management" />}
            />
            <Route
              path="teams"
              element={<AdminPlaceholderPage title="Team Management" />}
            />
            <Route
              path="analytics"
              element={<AdminPlaceholderPage title="Analytics" />}
            />
            <Route
              path="audit-logs"
              element={<AdminPlaceholderPage title="Audit Logs" />}
            />
          </Route>
          <Route
            path="/conductor"
            element={
              <ProtectedRoute allowedRoles={["conductor", "super_admin"]}>
                <ConductorDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/conductor/teams"
            element={
              <ProtectedRoute
                allowedRoles={["conductor", "super_admin"]}
                requireApproved
              >
                <ConductorTeamsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/conductor/teams/:id"
            element={
              <ProtectedRoute
                allowedRoles={["conductor", "super_admin"]}
                requireApproved
              >
                <ConductorTeamDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/conductor/matches"
            element={
              <ProtectedRoute
                allowedRoles={["conductor", "super_admin"]}
                requireApproved
              >
                <ConductorMatchesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/conductor/matches/:id"
            element={
              <ProtectedRoute
                allowedRoles={["conductor", "super_admin"]}
                requireApproved
              >
                <ConductorMatchManagePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/conductor/matches/:id/score"
            element={
              <ProtectedRoute
                allowedRoles={["conductor", "super_admin"]}
                requireApproved
              >
                <ConductorScoringPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/conductor/profile"
            element={
              <ProtectedRoute allowedRoles={["conductor", "super_admin"]}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

