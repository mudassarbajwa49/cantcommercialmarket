import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { formatCurrency } from '../../utils/formatters';
import { Store, Plus, Filter, FileSpreadsheet, UserPlus } from 'lucide-react';
import DataTable from '../../components/DataTable';
import StatusBadge from '../../components/StatusBadge';
import SearchBar from '../../components/SearchBar';
import { exportToExcel } from '../../utils/csvExport';
import { db } from '../../firebase/config';
import { collection, query, where, getDocs, addDoc, writeBatch, doc, serverTimestamp } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { useDataCache } from '../../contexts/DataCacheContext';

const Shops = () => {
  const { shops, sales, owners, shopsLoading, fetchShops, fetchSales, fetchOwners } = useDataCache();
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const navigate = useNavigate();
  const location = useLocation();

  // Build ownersMap from owners array
  const ownersMap = useMemo(() => {
    const map = {};
    owners.forEach(o => { map[o.id] = o.fullName; });
    return map;
  }, [owners]);

  // Build salesMap from sales array
  const salesMap = useMemo(() => {
    const map = {};
    sales.forEach(sale => {
      if (sale.saleStatus !== 'Cancelled' && sale.saleStatus !== 'Transferred') {
        if (!map[sale.shopId] || (sale.createdAt?.toMillis?.() || 0) > (map[sale.shopId]?.createdAt?.toMillis?.() || 0)) {
          map[sale.shopId] = sale;
        }
      }
    });
    return map;
  }, [sales]);

  // Read filter from URL query param on mount
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const filter = params.get('filter');
    if (filter === 'sold') setStatusFilter('sold');
    else if (filter === 'available') setStatusFilter('available');
    else if (filter === 'pending-installments') setStatusFilter('pending-installments');
    else if (filter === 'transferred') setStatusFilter('transferred');
  }, [location.search]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        await Promise.all([fetchShops(), fetchSales(), fetchOwners()]);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const fetchShopsRefresh = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchShops(true), fetchSales(true), fetchOwners(true)]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredShops = useMemo(() => {
    return shops.filter(shop => {
      const matchSearch = (
        shop.shopCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shop.use?.toLowerCase().includes(searchTerm.toLowerCase())
      );

      let matchStatus = true;
      if (statusFilter === 'All') {
        matchStatus = true;
      } else if (statusFilter === 'sold') {
        matchStatus = shop.inventoryStatus === 'sold' || shop.inventoryStatus === 'transferred';
      } else if (statusFilter === 'pending-installments') {
        const sale = salesMap[shop.id];
        matchStatus = (shop.inventoryStatus === 'sold' || shop.inventoryStatus === 'transferred') &&
                      !!sale && Number(sale.pendingAmount) > 0;
      } else {
        matchStatus = shop.inventoryStatus === statusFilter;
      }

      return matchSearch && matchStatus;
    });
  }, [shops, searchTerm, statusFilter, salesMap]);

  const handleExport = () => {
    exportToExcel(filteredShops, 'shops_inventory');
  };

  const handleSetupDefaultOwner = async () => {
    const confirm = window.confirm("This will configure the default 'Cant Commercial Market' owner and assign all available shops to it. Proceed?");
    if (!confirm) return;

    setLoading(true);
    try {
      const ownerSnap = await getDocs(query(collection(db, 'owners'), where('fullName', '==', 'Cant Commercial Market')));
      let marketOwnerId = null;

      if (ownerSnap.empty) {
        const newOwnerRef = await addDoc(collection(db, 'owners'), {
          fullName: 'Cant Commercial Market',
          fatherName: 'Developer',
          cnic: '00000-0000000-0',
          phoneNumber: '0000-0000000',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          type: 'developer'
        });
        marketOwnerId = newOwnerRef.id;
      } else {
        marketOwnerId = ownerSnap.docs[0].id;
      }

      const shopsSnap = await getDocs(query(collection(db, 'shops'), where('inventoryStatus', '==', 'available')));
      const batch = writeBatch(db);
      let updateCount = 0;

      shopsSnap.docs.forEach(shopDoc => {
        const data = shopDoc.data();
        if (!data.currentOwnerId) {
          batch.update(doc(db, 'shops', shopDoc.id), {
            currentOwnerId: marketOwnerId,
            currentOwnerName: 'Cant Commercial Market',
            updatedAt: serverTimestamp()
          });
          updateCount++;
        }
      });

      if (updateCount > 0) {
        await batch.commit();
        toast.success(`Successfully assigned default owner to ${updateCount} shops!`);
        fetchShopsRefresh();
      } else {
        toast.success("All available shops already have an owner assigned.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to setup default owner: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: 'Shop No', accessor: 'shopCode', className: 'font-bold text-primary-700' },
    {
      header: 'Owner',
      render: (row) => {
        const ownerName = row.currentOwnerId ? (ownersMap[row.currentOwnerId] || '—') : '—';
        return <span className="font-medium text-slate-700">{ownerName}</span>;
      }
    },
    { header: 'Area (SqFt)', render: (row) => row.calculatedAreaSqFt ? `${row.calculatedAreaSqFt} SqFt` : '—' },
    { header: 'Price', render: (row) => formatCurrency(row.totalPrice), className: 'font-medium' },
    {
      header: 'Status',
      render: (row) => {
        const sale = salesMap[row.id];
        const hasPending = sale && Number(sale.pendingAmount) > 0;
        const isSoldOrTransferred = row.inventoryStatus === 'sold' || row.inventoryStatus === 'transferred';
        return (
          <div className="flex flex-col gap-1 items-start">
            {row.inventoryStatus === 'transferred' ? (
              <div className="flex flex-col gap-1">
                <StatusBadge status="sold" />
                <StatusBadge status="transferred" />
              </div>
            ) : (
              <StatusBadge status={row.inventoryStatus} />
            )}
            {isSoldOrTransferred && hasPending && (
              <span className="text-xs font-bold text-orange-600 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-full">
                Pending: {formatCurrency(sale.pendingAmount)}
              </span>
            )}
            {isSoldOrTransferred && !hasPending && sale && (
              <span className="text-xs font-bold text-green-600 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                Fully Paid ✓
              </span>
            )}
          </div>
        );
      }
    },
    {
      header: 'Action',
      render: (row) => (
        <button
          onClick={() => navigate(`/shops/${row.id}`)}
          className="text-primary-600 hover:text-primary-800 font-medium hover:underline bg-primary-50 px-3 py-1 rounded-lg transition-colors"
        >
          View
        </button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-primary-100 text-primary-600 rounded-xl">
            <Store size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Shops Inventory</h1>
            <p className="text-slate-500 text-sm font-medium">Manage commercial plots and shops</p>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Link
            to="/shops/allocate"
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-medium shadow-sm transition-all"
          >
            <UserPlus size={18} className="text-purple-600" /> Allocate Shop
          </Link>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-medium shadow-sm transition-all"
          >
            <FileSpreadsheet size={18} className="text-success-600" /> Export
          </button>
          <Link
            to="/shops/add"
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl hover:bg-slate-800 font-bold shadow-sm hover:shadow-md transition-all"
          >
            <Plus size={18} /> Add Shop
          </Link>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <SearchBar
          placeholder="Search by shop number or market..."
          onSearch={setSearchTerm}
        />

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter size={18} className="text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full md:w-56 bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all appearance-none cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
            <option value="pending-installments">⚠ Pending Installments</option>
            <option value="transferred">Transferred</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {statusFilter === 'pending-installments' && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 flex items-center gap-2 text-orange-700 text-sm font-medium">
          <span>⚠</span>
          Showing {filteredShops.length} shops with outstanding installment balances.
        </div>
      )}

      <DataTable
        columns={columns}
        data={filteredShops}
        loading={loading}
        emptyMessage="No shops match your search or filter."
      />
    </div>
  );
};

export default Shops;
