import React, { useEffect, useState, useMemo } from 'react';
import { getActivityLogs } from '../../services/activityLogService';
import { Activity, Search, Calendar, User } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import DataTable from '../../components/DataTable';
import LoadingSpinner from '../../components/LoadingSpinner';

const ActivityLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const data = await getActivityLogs();
        setLogs(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const term = searchTerm.toLowerCase();
      return (
        log.userName?.toLowerCase().includes(term) ||
        log.action?.toLowerCase().includes(term) ||
        log.module?.toLowerCase().includes(term) ||
        log.details?.toLowerCase().includes(term)
      );
    });
  }, [logs, searchTerm]);

  const columns = [
    { 
      header: 'Timestamp', 
      render: (row) => (
        <span className="text-slate-600 font-medium">
          {formatDate(row.timestamp)}
        </span>
      )
    },
    { 
      header: 'User', 
      render: (row) => (
        <div className="flex items-center gap-2">
          <User size={14} className="text-slate-400" />
          <span className="font-bold text-slate-900">{row.userName}</span>
        </div>
      )
    },
    { 
      header: 'Module', 
      render: (row) => (
        <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-bold rounded capitalize">
          {row.module}
        </span>
      )
    },
    { 
      header: 'Action', 
      render: (row) => (
        <span className={`font-bold capitalize ${
          row.action === 'CREATE' ? 'text-success-600' :
          row.action === 'UPDATE' ? 'text-warning-600' :
          row.action === 'DELETE' || row.action === 'CANCEL' ? 'text-danger-600' :
          'text-primary-600'
        }`}>
          {row.action}
        </span>
      )
    },
    { 
      header: 'Details', 
      accessor: 'details',
      className: 'max-w-xs truncate text-slate-500' 
    }
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      
      {/* Header */}
      <div className="flex items-center gap-3 mb-2">
        <div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl shadow-sm">
          <Activity size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">System Activity Logs</h1>
          <p className="text-slate-500 text-sm font-medium">Audit trail of all actions performed by users.</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
            <Search size={18} />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
            placeholder="Search logs by user, action, module..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden p-2">
        <DataTable 
          columns={columns} 
          data={filteredLogs} 
          loading={loading} 
          emptyMessage="No activity logs found matching your criteria."
        />
      </div>

    </div>
  );
};

export default ActivityLogs;
