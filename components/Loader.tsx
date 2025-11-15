
import React from 'react';

interface LoaderProps {
  text: string;
}

const Loader: React.FC<LoaderProps> = ({ text }) => {
  return (
    <div className="flex flex-col items-center justify-center space-y-2">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
      <p className="text-slate-400 text-sm">{text}</p>
    </div>
  );
};

export default Loader;
