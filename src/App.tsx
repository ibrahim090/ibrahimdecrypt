import React, { useState, useRef } from 'react';
import { Upload, LockOpen, FileTerminal, Shield, FileCode2, Loader2 } from 'lucide-react';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleDecrypt = async () => {
    if (!file) return;
    setIsDecrypting(true);
    setOutput(null);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const response = await fetch('/api/decrypt', {
        method: 'POST',
        body: formData,
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        setOutput(`[ERROR] Decryption Failed\n====================\n\n${data.error || 'Unknown error'}\n\n${data.details || ''}`);
      } else {
        setOutput(JSON.stringify(data, null, 2));
      }
    } catch (error: any) {
      setOutput(`[ERROR] Network Request Failed\n====================\n\n${error.message}`);
    } finally {
      setIsDecrypting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-300 font-sans selection:bg-blue-500/30">
      {/* Background Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-500/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-500/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-12 flex flex-col min-h-screen">
        {/* Header */}
        <header className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Shield className="w-6 h-6 text-black" />
            </div>
            <div>
              <h1 className="text-2xl font-bold uppercase text-white tracking-tight">IBRAHIM DECRYPTOR</h1>
              <p className="text-sm text-zinc-500">VPN Config Parser & Decryptor</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-sm text-zinc-500 font-mono">
            <span className="flex items-center gap-1.5"><FileCode2 className="w-4 h-4" /> .dark</span>
            <span className="flex items-center gap-1.5"><FileCode2 className="w-4 h-4" /> .hc</span>
            <span className="flex items-center gap-1.5"><FileCode2 className="w-4 h-4" /> .ehi</span>
            <span className="flex items-center gap-1.5"><FileCode2 className="w-4 h-4" /> .npvt</span>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 grid lg:grid-cols-12 gap-8">
          {/* Upload Section */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            <div 
              className={`relative flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-3xl transition-all duration-300 ${
                isDragging 
                  ? 'border-blue-500 bg-blue-500/5' 
                  : file 
                    ? 'border-zinc-700 bg-zinc-900/50' 
                    : 'border-zinc-800 bg-zinc-900/30 hover:border-zinc-700 hover:bg-zinc-900/50'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input 
                type="file" 
                className="hidden" 
                ref={fileInputRef} 
                onChange={handleFileSelect}
              />
              
              {file ? (
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center">
                    <FileTerminal className="w-8 h-8 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-white">{file.name}</h3>
                    <p className="text-sm text-zinc-500 mt-1">{(file.size / 1024).toFixed(2)} KB</p>
                  </div>
                  <button 
                    onClick={() => setFile(null)}
                    className="text-sm text-zinc-400 hover:text-white transition-colors"
                  >
                    Remove file
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-zinc-800 flex items-center justify-center">
                    <Upload className="w-8 h-8 text-zinc-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium text-white">Upload Config</h3>
                    <p className="text-sm text-zinc-500 mt-1">Drag and drop your VPN config file here</p>
                  </div>
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-2 px-6 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium transition-colors"
                  >
                    Browse Files
                  </button>
                </div>
              )}
            </div>

            <button
              disabled={!file || isDecrypting}
              onClick={handleDecrypt}
              className={`w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-medium transition-all ${
                !file 
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                  : isDecrypting
                    ? 'bg-blue-500/20 text-blue-400 cursor-wait'
                    : 'bg-blue-500 hover:bg-blue-400 text-black shadow-lg shadow-blue-500/20'
              }`}
            >
              {isDecrypting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Decrypting Payload...
                </>
              ) : (
                <>
                  
                  RUN DECRYPTOR
                </>
              )}
            </button>
          </div>

          {/* Output Section */}
          <div className="flex flex-col lg:col-span-8">
            <div className="flex-1 bg-zinc-900/80 border border-zinc-800 rounded-3xl p-6 flex flex-col font-mono relative overflow-hidden">
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-zinc-800">
                <span className="text-sm text-zinc-400 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                  Output Terminal
                </span>
                {output && (
                  <button 
                    onClick={() => navigator.clipboard.writeText(output)}
                    className="text-xs text-zinc-500 hover:text-white transition-colors"
                  >
                    Copy All
                  </button>
                )}
              </div>
              
              <div className="flex-1 overflow-auto">
                {output ? (
                  <pre className="text-xs sm:text-sm text-blue-400/90 whitespace-pre-wrap leading-relaxed">
                    {output}
                  </pre>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-zinc-600 gap-3 opacity-50">
                    <FileTerminal className="w-12 h-12" />
                    <p className="text-sm">Awaiting payload extraction...</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
