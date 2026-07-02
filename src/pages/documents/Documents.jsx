import React, { useEffect, useState, useMemo } from 'react';
import { getAllDocuments, deleteDocument } from '../../services/documentService';
import { useAuth } from '../../hooks/useAuth';
import { useRole } from '../../hooks/useRole';
import { formatDate } from '../../utils/formatters';
import { Files, Download, Trash2, FileText, Image as ImageIcon } from 'lucide-react';
import DataTable from '../../components/DataTable';
import SearchBar from '../../components/SearchBar';
import ConfirmModal from '../../components/ConfirmModal';
import toast from 'react-hot-toast';

const Documents = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  const { userProfile } = useAuth();
  const { canAccessTechnical } = useRole();
  
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const data = await getAllDocuments();
      setDocuments(data);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const filteredDocs = useMemo(() => {
    return documents.filter(doc => {
      const term = searchTerm.toLowerCase();
      return (
        doc.fileName?.toLowerCase().includes(term) ||
        doc.documentType?.toLowerCase().includes(term) ||
        doc.relatedModule?.toLowerCase().includes(term)
      );
    });
  }, [documents, searchTerm]);

  const initiateDelete = (docRecord) => {
    setDocToDelete(docRecord);
    setIsDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteDocument(docToDelete.id, docToDelete.storagePath, userProfile);
      toast.success('Document deleted successfully');
      setIsDeleteModalOpen(false);
      fetchDocuments();
    } catch (err) {
      toast.error('Failed to delete document');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { 
      header: 'File', 
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="p-2 bg-slate-100 text-slate-500 rounded-lg">
            {row.mimeType?.includes('image') ? <ImageIcon size={20} /> : <FileText size={20} />}
          </div>
          <div>
            <p className="font-bold text-slate-800 text-sm max-w-[200px] truncate" title={row.originalName || row.fileName}>
              {row.originalName || row.fileName}
            </p>
            <p className="text-xs text-slate-500">{(row.fileSize / 1024 / 1024).toFixed(2)} MB</p>
          </div>
        </div>
      )
    },
    { header: 'Type', accessor: 'documentType', className: 'font-medium' },
    { header: 'Module', render: (row) => <span className="capitalize">{row.relatedModule}</span> },
    { header: 'Uploaded By', accessor: 'uploaderName' },
    { header: 'Date', render: (row) => formatDate(row.uploadedAt) },
    { 
      header: 'Action', 
      render: (row) => (
        <div className="flex items-center gap-2">
          <a 
            href={row.fileUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
            title="Download/View File"
          >
            <Download size={18} />
          </a>
          
          {canAccessTechnical && (
            <button 
              onClick={() => initiateDelete(row)}
              className="p-1.5 text-danger-500 hover:bg-danger-50 rounded-lg transition-colors"
              title="Delete Document"
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-secondary-100 text-secondary-600 rounded-xl">
            <Files size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Documents Registry</h1>
            <p className="text-slate-500 text-sm font-medium">All uploaded system documents</p>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <SearchBar 
          placeholder="Search files by name, type, or module..." 
          onSearch={setSearchTerm} 
        />
        {/* We can add a simple Upload button here in the future if needed globally. Right now documents are uploaded contextually in transfers/owners/etc */}
      </div>

      {/* Data Table */}
      <DataTable 
        columns={columns} 
        data={filteredDocs} 
        loading={loading} 
        emptyMessage="No documents found."
      />

      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="Delete Document"
        message={`Are you sure you want to permanently delete "${docToDelete?.originalName || docToDelete?.fileName}"? This action cannot be undone and the file will be removed from storage.`}
        onConfirm={handleDelete}
        onCancel={() => setIsDeleteModalOpen(false)}
        confirmText="Yes, Delete"
        isDanger={true}
        isLoading={deleting}
      />
    </div>
  );
};

export default Documents;
