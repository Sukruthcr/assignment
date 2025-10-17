
import React from 'react';
import type { Step } from '../constants';
import CodeBlock from './CodeBlock';

interface StepCardProps {
  step: Step;
}

const StepCard: React.FC<StepCardProps> = ({ step }) => {
  return (
    <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl overflow-hidden shadow-lg border border-gray-700/50">
      <div className="p-6">
        <div className="flex items-center space-x-4">
          <div className="flex-shrink-0 bg-indigo-500/20 text-indigo-400 rounded-full h-10 w-10 flex items-center justify-center font-bold">
            {step.id}
          </div>
          <h3 className="text-xl font-bold text-gray-100">{step.title}</h3>
        </div>
        <p className="mt-4 text-gray-300">{step.description}</p>
      </div>
      {step.code && <CodeBlock code={step.code.content} language={step.code.language} fileName={step.code.fileName} />}
    </div>
  );
};

export default StepCard;
