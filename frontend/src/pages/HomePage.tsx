import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clearRecentScans, getRecentScans } from '../services/history';

export function HomePage() {
  const navigate = useNavigate();
  const [barcode, setBarcode] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeError, setBarcodeError] = useState<string | null>(null);
  const [recent, setRecent] = useState(() => getRecentScans());

  function handleBarcodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = barcode.trim();
    if (!trimmed) {
      setBarcodeError('Please enter a barcode number.');
      return;
    }
    if (/^https?:\/\//i.test(trimmed)) {
      setBarcodeError('URLs are not valid product barcodes.');
      return;
    }
    setBarcodeError(null);
    navigate(`/product/${encodeURIComponent(trimmed)}`);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  }

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Scan any retail barcode
          </h1>
          <p className="mt-2 text-slate-600 text-sm sm:text-base">
            Look up packaged food, cosmetics, household items, and retail products using your
            camera or manual barcode entry. Product-data availability varies by barcode and
            connected provider.
          </p>
        </div>

        <Link
          to="/scan"
          className="block w-full text-center py-4 px-6 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-lg shadow-sm transition"
        >
          Scan Product with Camera
        </Link>

        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <form onSubmit={handleBarcodeSubmit} className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Manual Barcode Entry
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. 3017620422003"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium"
              >
                Lookup
              </button>
            </div>
            {barcodeError && <p className="text-xs text-red-600">{barcodeError}</p>}
          </form>

          <form onSubmit={handleSearchSubmit} className="space-y-2">
            <label className="block text-sm font-medium text-slate-700">
              Search Cached Products
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Name, brand, or barcode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-medium"
              >
                Search
              </button>
            </div>
          </form>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pt-1">
          <span>Try live barcodes:</span>
          {['3017620422003', '5449000000996', '8901058851234', '737628064502'].map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => navigate(`/product/${code}`)}
              className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 font-mono text-slate-700"
            >
              {code}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-slate-900">Recently Scanned</h2>
          {recent.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearRecentScans();
                setRecent([]);
              }}
              className="text-xs font-medium text-red-600 hover:underline"
            >
              Clear history
            </button>
          )}
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-500">No recent scans yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((item) => (
              <Link
                key={item.barcode}
                to={`/product/${encodeURIComponent(item.barcode)}`}
                className="py-2.5 flex items-center justify-between hover:bg-slate-50 px-2 rounded-lg transition"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {item.name || 'Unknown product'}
                  </div>
                  <div className="text-xs text-slate-500 font-mono">{item.barcode}</div>
                </div>
                <span className="text-xs text-teal-700 font-medium">View →</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
