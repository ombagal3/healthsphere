import React from 'react';

export const LoadingSkeleton = ({ lines = 4, className = '' }) => {
  return (
    <div className={`space-y-3 animate-pulse ${className}`}>
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-4 bg-slate-200 dark:bg-slate-800 rounded"
          style={{ width: `${Math.max(40, 100 - idx * 15)}%` }}
        />
      ))}
    </div>
  );
};

export default LoadingSkeleton;
