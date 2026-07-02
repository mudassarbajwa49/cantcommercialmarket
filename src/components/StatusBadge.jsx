import React from 'react';
import { STATUS_COLORS } from '../utils/constants';

const StatusBadge = ({ status }) => {
  if (!status) return null;

  // Use the color mapping or a default gray if not found
  const colorClass = STATUS_COLORS[status] || 'bg-gray-100 text-gray-800';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${colorClass}`}>
      {status}
    </span>
  );
};

export default StatusBadge;
