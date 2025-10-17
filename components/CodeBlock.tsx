import React, { useState, useCallback, useEffect } from 'react';

// For PrismJS loaded via CDN
declare global {
  interface Window {
    Prism?: {
      highlightAll: () => void;
    };
  }
}

interface CodeBlockProps {
  code: string;
  language: string;
  fileName?: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ code, language, fileName }) => {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    // Let the DOM update first, then highlight.
    // A timeout of 0 pushes this to the end of the event loop.
    const timer = setTimeout(() => {
      if (window.Prism) {
        window.Prism.highlightAll();
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [code, language]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  }, [code]);
  
  const FileIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );

  const CopyIcon = () => (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
  );
  
  const CheckIcon = () => (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
  );


  return (
    <div className="bg-gray-900/70 rounded-b-xl border-t border-gray-700/50">
       <div className="flex justify-between items-center px-4 py-2 text-xs text-gray-400 bg-gray-800/50">
        <div className="flex items-center">
            {fileName && <FileIcon /> }
            <span>{fileName ? fileName : language}</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center space-x-1 bg-gray-700/50 hover:bg-gray-700 text-gray-300 px-2 py-1 rounded-md transition-colors"
        >
          {isCopied ? <CheckIcon /> : <CopyIcon />}
          <span className="text-xs">{isCopied ? 'Copied!' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-4 text-sm overflow-x-auto">
        <code className={`language-${language}`}>{code}</code>
      </pre>
    </div>
  );
};

export default CodeBlock;