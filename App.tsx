
import React from 'react';
import Header from './components/Header';
import StepCard from './components/StepCard';
import FileTree from './components/FileTree';
import { steps, projectStructure } from './constants';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-900 text-gray-100">
      <Header />
      <main className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
        <div className="space-y-8">
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-gray-700/50">
            <h2 className="text-2xl font-bold text-indigo-400 mb-4">Project Overview</h2>
            <p className="text-gray-300">
              This command center guides you through building a Retrieval-Augmented Generation (RAG) chatbot
              that uses data from India's Ministry of Statistics and Programme Implementation (MoSPI).
              Follow the steps below to scrape data, create embeddings, and run a local chatbot UI.
            </p>
          </div>
          
          <FileTree structure={projectStructure} />

          {steps.map((step) => (
            <StepCard key={step.id} step={step} />
          ))}

          <div className="bg-green-900/50 rounded-xl p-6 shadow-lg border border-green-700/50">
            <h2 className="text-2xl font-bold text-green-400 mb-4">✅ Final Notes</h2>
            <ol className="list-decimal list-inside space-y-3 text-gray-300">
              <li>
                Install Python dependencies: <br />
                <code className="bg-gray-800 text-green-300 px-2 py-1 rounded-md text-sm">pip install -r requirements.txt</code>
              </li>
              <li>
                Start Ollama locally and pull the required model: <br />
                <code className="bg-gray-800 text-green-300 px-2 py-1 rounded-md text-sm">ollama pull llama3:instruct</code>
              </li>
              <li>
                Run the chatbot UI with Docker: <br />
                <code className="bg-gray-800 text-green-300 px-2 py-1 rounded-md text-sm">docker compose up</code>
              </li>
              <li>
                Visit <a href="http://localhost:8501" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">http://localhost:8501</a> and start chatting.
              </li>
            </ol>
          </div>
        </div>
      </main>
      <footer className="text-center py-8 text-gray-500">
        <p>MoSPI RAG Command Center</p>
      </footer>
    </div>
  );
};

export default App;
