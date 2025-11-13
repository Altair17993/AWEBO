import React from 'react';

const LoadingSpinner = ({ text = "Please wait..." }: { text?: string }) => (
  <div className="flex flex-col items-center justify-center gap-4 py-8">
    <div className="w-12 h-12 rounded-full animate-spin border-4 border-solid border-sky-500 border-t-transparent"></div>
    <p className="text-slate-400">{text}</p>
  </div>
);

export default LoadingSpinner;