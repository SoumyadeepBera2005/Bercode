import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export function Navbar() {
  const { pathname } = useLocation();

  const linkClass = (path: string) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      pathname === path
        ? 'bg-teal-700 text-white'
        : 'text-slate-700 hover:bg-slate-100'
    }`;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-teal-800">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white text-sm">
            BC
          </span>
          <span>Universal Barcode Scanner</span>
        </Link>
        <nav className="flex items-center gap-1.5">
          <Link to="/" className={linkClass('/')}>
            Home
          </Link>
          <Link to="/scan" className={linkClass('/scan')}>
            Scan
          </Link>
          <Link to="/search" className={linkClass('/search')}>
            Search
          </Link>
        </nav>
      </div>
    </header>
  );
}
