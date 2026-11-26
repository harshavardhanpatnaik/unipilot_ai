import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar';

export function RootLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-clay-canvas text-clay-forest">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="py-5 text-center text-xs text-clay-olive">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-medium">&copy; {new Date().getFullYear()} UniPilot AI. Tactile Academic Assistant Platform.</span>
          <span className="clay-pill-sage px-3 py-1 font-mono text-[11px] font-bold">
            Claymorphism v5 Active
          </span>
        </div>
      </footer>
    </div>
  );
}

export default RootLayout;
