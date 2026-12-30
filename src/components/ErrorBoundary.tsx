import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/** Last resort: shows a recovery screen when a component crashes while rendering. */
class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Rendering error:', error, info.componentStack);
  }

  private handleRetry = () => this.setState({ error: null });

  private handleGoHome = () => {
    window.location.href = '/';
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-center mb-6">
            <div className="bg-red-100 dark:bg-red-900/40 p-3 rounded-full">
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
          </div>
          
          <div className="text-center mb-6">
            <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
              Oups ! Quelque chose s'est mal passé
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              Une erreur inattendue s'est produite. Nous nous excusons pour ce désagrément.
            </p>
            
            <p className="bg-gray-100 dark:bg-slate-800 rounded p-3 mb-4 text-left text-sm text-gray-700 dark:text-gray-200 font-mono">
              {error.message}
            </p>
          </div>

          <div className="space-y-3">
            <button
              onClick={this.handleRetry}
              className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Réessayer
            </button>
            
            <button
              onClick={this.handleGoHome}
              className="w-full flex items-center justify-center px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
            >
              <Home className="h-4 w-4 mr-2" />
              Retour à l'accueil
            </button>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-slate-700">
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              Si le problème persiste, contactez le support technique.
            </p>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
