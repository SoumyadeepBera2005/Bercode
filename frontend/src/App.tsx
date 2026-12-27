import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { ScannerPage } from './pages/ScannerPage';
import { SearchPage } from './pages/SearchPage';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="max-w-xl mx-auto mt-12 bg-white rounded-2xl border border-red-200 p-6 space-y-3">
          <h1 className="text-lg font-bold text-red-700">Something went wrong</h1>
          <p className="text-sm text-slate-700">{this.state.error.message}</p>
          <button
            onClick={() => {
              this.setState({ error: null });
              window.location.href = '/';
            }}
            className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-medium"
          >
            Back to Home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
          <ErrorBoundary>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/scan" element={<ScannerPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/product/:barcode" element={<ProductDetailsPage />} />
            </Routes>
          </ErrorBoundary>
        </main>
      </div>
    </BrowserRouter>
  );
}
