import React from 'react';
import { EXTRACTION_STATUS } from '../../lib/extractionStatus';
import type { ExtractionStatus } from '../../types/instance';

const StatusBadge: React.FC<{ status: ExtractionStatus }> = ({ status }) => {
  const { label, icon: Icon, badge } = EXTRACTION_STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${badge}`}>
      <Icon className={`h-3 w-3 ${status === 'processing' ? 'animate-spin' : ''}`} />
      {label}
    </span>
  );
};

export default StatusBadge;
