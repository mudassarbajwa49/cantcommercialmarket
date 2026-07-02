import React, { useState } from 'react';
import { Terminal, AlertCircle, RefreshCw, Trash2, Filter } from 'lucide-react';

const TechnicalLogs = () => {
  // In a real app, these would come from Firebase Crashlytics, Cloud Logging, or a custom logs collection.
  const [logs, setLogs] = useState([
    { id: 1, type: 'error', message: 'Failed to write to document sales/123 - Permission Denied', timestamp: new Date(Date.now() - 1000 * 60 * 5) },
    { id: 2, type: 'warning', message: 'Unindexed query on collection shops', timestamp: new Date(Date.now() - 1000 * 60 * 30) },
    { id: 3, type: 'info', message: 'Backup service executed successfully. Size: 2.4MB', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2) },
    { id: 4, type: 'error', message: 'Auth timeout during token refresh', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24) },
    { id: 5, type: 'info', message: 'System started in Production mode', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48) },
  ]);

  const [filter, setFilter] = useState('all');

  const filteredLogs = logs.filter(log => filter === 'all' || log.type === filter);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-slate-900 text-white rounded-xl shadow-sm">
            <Terminal size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Technical Logs</h1>
            <p className="text-slate-500 text-sm font-medium">System-level errors, warnings, and events</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-medium shadow-sm transition-all"
            onClick={() => {}} // Simulate refresh
          >
            <RefreshCw size={16} /> Refresh
          </button>
          <button 
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-danger-600 rounded-xl hover:bg-danger-50 font-bold shadow-sm transition-all"
            onClick={() => setLogs([])}
          >
            <Trash2 size={16} /> Clear Logs
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden flex flex-col h-[600px]">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-4">
          <Filter size={18} className="text-slate-400" />
          <div className="flex gap-2">
            {['all', 'error', 'warning', 'info'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg capitalize transition-colors ${
                  filter === f 
                    ? 'bg-slate-800 text-white' 
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Log Viewer Area */}
        <div className="flex-1 overflow-auto bg-slate-900 p-4 font-mono text-sm">
          {filteredLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-600">
              <Terminal size={48} className="mb-4 opacity-50" />
              <p>No logs found for the selected filter.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredLogs.map(log => (
                <div key={log.id} className="flex gap-4 p-1.5 hover:bg-slate-800/50 rounded transition-colors break-words">
                  <div className="w-48 shrink-0 text-slate-500">
                    [{log.timestamp.toLocaleString()}]
                  </div>
                  <div className="w-20 shrink-0">
                    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                      log.type === 'error' ? 'bg-danger-500/20 text-danger-400' :
                      log.type === 'warning' ? 'bg-warning-500/20 text-warning-400' :
                      'bg-primary-500/20 text-primary-400'
                    }`}>
                      {log.type}
                    </span>
                  </div>
                  <div className={`flex-1 ${
                    log.type === 'error' ? 'text-danger-300' :
                    log.type === 'warning' ? 'text-warning-300' :
                    'text-slate-300'
                  }`}>
                    {log.message}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TechnicalLogs;
