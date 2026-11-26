import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center clay-surface-ivory p-8 sm:p-10 clay-reveal">
        <div className="w-16 h-16 mx-auto mb-6 clay-squircle-forest flex items-center justify-center">
          <Compass className="w-8 h-8 text-clay-sage" />
        </div>
        <h1 className="text-5xl font-extrabold text-clay-forest mb-2 leading-none">
          404
        </h1>
        <h2 className="text-xl font-bold text-clay-olive mb-3">
          Page Not Found
        </h2>
        <p className="text-sm text-clay-olive mb-8 leading-relaxed">
          The requested page does not exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/dashboard"
            className="clay-pill-primary px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <Link
            to="/subjects"
            className="clay-pill-ivory px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2"
          >
            <span>My Subjects</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
