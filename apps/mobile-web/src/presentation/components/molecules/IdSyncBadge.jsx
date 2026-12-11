import React from 'react';
import { BadgePill } from '../atoms/BadgePill.jsx';
import { StatusDot } from '../atoms/StatusDot.jsx';
export const IdSyncBadge = ({ uniqueId, pairedName, isOnline = true, }) => {
    return (<BadgePill label={`${uniqueId} · Sincronizada con ${pairedName}`} tone={isOnline ? 'teal' : 'amber'} mono leftSlot={<StatusDot tone={isOnline ? 'emerald' : 'amber'} size={8}/>}/>);
};
