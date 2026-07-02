import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getAllOwners } from '../../services/ownerService';
import { Users, Plus, FileSpreadsheet } from 'lucide-react';
import DataTable from '../../components/DataTable';
import SearchBar from '../../components/SearchBar';
import { exportToExcel } from '../../utils/csvExport';

const Owners = () => {
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchOwners();
  }, []);

  const fetchOwners = async () => {
    setLoading(true);
    try {
      const data = await getAllOwners();
      setOwners(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredOwners = useMemo(() => {
    return owners.filter(owner => {
      const term = searchTerm.toLowerCase();
      return (
        owner.fullName?.toLowerCase().includes(term) ||
        owner.cnic?.includes(term) ||
        owner.phoneNumber?.includes(term)
      );
    });
  }, [owners, searchTerm]);

  const handleExport = () => {
    exportToExcel(filteredOwners, 'owners_list');
  };

  const columns = [
    { header: 'Full Name', accessor: 'fullName', className: 'font-bold text-slate-800' },
    { header: 'Father Name', accessor: 'fatherName' },
    { header: 'CNIC', accessor: 'cnic', className: 'font-medium' },
    { header: 'Phone Number', accessor: 'phoneNumber' },
    { 
      header: 'Total Shops', 
      render: (row) => (
        <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs">
          {row.totalShops || 0}
        </span>
      )
    },
    { 
      header: 'Action', 
      render: (row) => (
        <button 
          onClick={() => navigate(`/owners/${row.id}`)}
          className="text-primary-600 hover:text-primary-800 font-medium hover:underline bg-primary-50 px-3 py-1 rounded-lg transition-colors"
        >
          View Profile
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-secondary-100 text-secondary-600 rounded-xl">
            <Users size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Shop Owners</h1>
            <p className="text-slate-500 text-sm font-medium">Manage buyer and owner records</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-medium shadow-sm transition-all"
          >
            <FileSpreadsheet size={18} className="text-success-600" /> Export
          </button>
          <Link 
            to="/owners/add" 
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl hover:bg-slate-800 font-bold shadow-sm hover:shadow-md transition-all"
          >
            <Plus size={18} /> Add Owner
          </Link>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <SearchBar 
          placeholder="Search by name, CNIC, or phone..." 
          onSearch={setSearchTerm} 
        />
      </div>

      {/* Data Table */}
      <DataTable 
        columns={columns} 
        data={filteredOwners} 
        loading={loading} 
        emptyMessage="No owners match your search."
      />

    </div>
  );
};

export default Owners;
