import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Button } from '../components/ui';

export function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-tangerine-50 flex items-center justify-center shadow-sm">
          <Compass className="w-8 h-8 text-tangerine-600" />
        </div>
        <h1 className="text-5xl font-extrabold text-cobalt-950 mb-2 font-manrope leading-none">
          404
        </h1>
        <h2 className="text-xl font-semibold text-cobalt-800 mb-3 font-manrope">
          Page Not Found
        </h2>
        <p className="text-sm text-content-secondary mb-8 font-inter leading-relaxed">
          The requested page does not exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild variant="primary" size="lg" className="font-inter">
            <Link to="/dashboard" className="flex items-center justify-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="font-inter">
            <Link to="/subjects" className="flex items-center justify-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              <span>Go Back</span>
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;

