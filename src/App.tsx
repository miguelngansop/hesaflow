import AppRouter from './components/AppRouter';
import { AuthProvider } from './components/auth/AuthProvider';
import { ActivitiesProvider } from './contexts/ActivitiesContext';
import { SnackbarProvider } from './contexts/SnackbarContext';
import { ThemeProvider } from './contexts/ThemeContext';

const App = () => (
  <ThemeProvider>
    <SnackbarProvider>
      <AuthProvider>
        <ActivitiesProvider>
          <AppRouter />
        </ActivitiesProvider>
      </AuthProvider>
    </SnackbarProvider>
  </ThemeProvider>
);

export default App;
