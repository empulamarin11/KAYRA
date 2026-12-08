import React from 'react';
import { BadgePill, StatusDot } from '@/presentation/components/atoms';

interface IdSyncBadgeProps {
  uniqueId: string;
  pairedName: string;
  isOnline?: boolean;
}

export const IdSyncBadge: React.FC<IdSyncBadgeProps> = ({
  uniqueId,
  pairedName,
  isOnline = true,
}) => {
  return (
    <BadgePill
      label={`${uniqueId} · Sincronizada con ${pairedName}`}
      tone={isOnline ? 'teal' : 'amber'}
      mono
      leftSlot={<StatusDot tone={isOnline ? 'emerald' : 'amber'} size={8} />}
    />
  );
};
