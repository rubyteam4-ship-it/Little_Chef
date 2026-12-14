import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { Footer } from './components/layout/Footer';
import { Navbar } from './components/layout/Navbar';
import { AiChefDrawer } from './components/shared/AiChefAssistant';
import { ErrorBoundary } from './components/shared/ErrorBoundary';
import { RandomRecipeModal } from './components/shared/RandomRecipeModal';
import { ToastContainer } from './components/shared/ToastContainer';
import { AboutPage } from './pages/AboutPage';
import { AuthPage } from './pages/AuthPage';
import { CookingTipsPage } from './pages/CookingTipsPage';
import { CountryCuisinePage } from './pages/CountryCuisinePage';
import { FavoritesPage } from './pages/FavoritesPage';
import { HomePage } from './pages/HomePage';
import { MealPlannerPage } from './pages/MealPlannerPage';
import { MiniAppPage } from './pages/MiniAppPage';
import { ProfilePage } from './pages/ProfilePage';
import { RecipeDetailPage } from './pages/RecipeDetailPage';
import { RecipesCatalogPage } from './pages/RecipesCatalogPage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { ShoppingListPage } from './pages/ShoppingListPage';
import { TelegramHubPage } from './pages/TelegramHubPage';
import { WorldCuisinesPage } from './pages/WorldCuisinesPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isMiniAppRoute = pathname.startsWith('/miniapp');

  return (
    <>
      <ScrollToTop />
      <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#241E1A]">
        {!isMiniAppRoute && <Navbar />}
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/recipes" element={<RecipesCatalogPage />} />
            <Route path="/recipes/:categorySlug" element={<RecipesCatalogPage />} />
            <Route path="/cuisines" element={<WorldCuisinesPage />} />
            <Route path="/cuisines/:countrySlug" element={<CountryCuisinePage />} />
            <Route path="/recipe/:slug" element={<RecipeDetailPage />} />
            <Route path="/search" element={<SearchResultsPage />} />
            <Route path="/meal-planner" element={<MealPlannerPage />} />
            <Route path="/shopping-list" element={<ShoppingListPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/tips" element={<CookingTipsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/telegram" element={<TelegramHubPage />} />
            <Route path="/miniapp" element={<MiniAppPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/login" element={<AuthPage />} />
            <Route path="/register" element={<AuthPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {!isMiniAppRoute && <Footer />}
      </div>
      <RandomRecipeModal />
      <AiChefDrawer />
      <ToastContainer />
    </>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <LanguageProvider>
          <AuthProvider>
            <AppProvider>
              <AppShell />
            </AppProvider>
          </AuthProvider>
        </LanguageProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
