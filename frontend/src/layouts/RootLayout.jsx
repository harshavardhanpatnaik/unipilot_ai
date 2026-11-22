import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar';

export function RootLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-cloud-offWhite text-content-primary">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="bg-cloud-white border-t border-cloud-border py-4 text-center text-xs text-content-secondary">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} UniPilot AI. Academic Assistant Platform.</span>
          <span className="text-cobalt-700 font-mono text-[11px]">Foundation Architecture Active</span>
        </div>
      </footer>
    </div>
  );
}

export default RootLayout;

