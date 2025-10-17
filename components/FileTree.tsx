import React, { useState } from 'react';
import type { FileNode } from '../constants';

const FolderIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-indigo-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
  </svg>
);

const FileIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-gray-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
  </svg>
);

const ChevronDownIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
);
  
const ChevronRightIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
);

const TreeNode: React.FC<{ node: FileNode; level: number, defaultOpen?: boolean }> = ({ node, level, defaultOpen = false }) => {
    const isDirectory = node.children !== undefined;
    const [isOpen, setIsOpen] = useState(isDirectory && defaultOpen);
  
    const handleToggle = () => {
      if (isDirectory) {
        setIsOpen(!isOpen);
      }
    };
    
    const indentStyle = { paddingLeft: `${level * 1.5}rem` };
  
    return (
      <div>
        <div 
          className={`flex items-center py-1 rounded-md transition-colors hover:bg-gray-700/50 ${isDirectory ? 'cursor-pointer' : ''}`} 
          style={indentStyle}
          onClick={handleToggle}
          role={isDirectory ? "button" : "listitem"}
          aria-expanded={isDirectory ? isOpen : undefined}
        >
          <span className="w-6 h-6 flex items-center justify-center flex-shrink-0 text-gray-500">
            {isDirectory && (isOpen ? <ChevronDownIcon /> : <ChevronRightIcon />)}
          </span>
          {isDirectory ? <FolderIcon /> : <FileIcon />}
          <span className="text-gray-300 truncate">{node.name}</span>
        </div>
        {isDirectory && isOpen && node.children?.map(child => <TreeNode key={child.name} node={child} level={level + 1} defaultOpen={false} />)}
      </div>
    );
};
  
interface FileTreeProps {
  structure: FileNode;
}

const FileTree: React.FC<FileTreeProps> = ({ structure }) => {
  return (
    <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-700/50">
      <h2 className="text-2xl font-bold text-indigo-400 mb-4">Project File Structure</h2>
      <div className="font-mono text-sm" role="tree">
        <TreeNode node={structure} level={0} defaultOpen={true} />
      </div>
    </div>
  );
};

export default FileTree;