import { useLayoutEffect, useSyncExternalStore } from "react";
import { I18nProvider } from "react-aria-components";
import { locale, subscribeLocale, t } from "./lib/i18n";
import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardPage from "./pages/DashboardPage";
import "./App.css";
import HomePage from "./pages/HomePage";
import CollectionsPage from "./pages/CollectionsPage";
import ProfilePage from "./pages/ProfilePage";

export default function App() {
  const language = useSyncExternalStore(subscribeLocale, () => locale);
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.title = t("Markit - Save anything, anywhere, all at once.");
  }, [language]);

  return (
    <I18nProvider locale={language}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/collections"
          element={
            <ProtectedRoute>
              <CollectionsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </I18nProvider>
  );
}
