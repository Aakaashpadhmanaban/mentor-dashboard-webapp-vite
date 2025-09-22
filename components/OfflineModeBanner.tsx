
import React from 'react';
import CloudOffIcon from './icons/CloudOffIcon';

const OfflineModeBanner: React.FC = () => {
    return (
        <div 
            className="fixed top-0 left-0 right-0 h-8 bg-yellow-400 text-yellow-900 flex items-center justify-center text-sm font-semibold z-[100] shadow-lg"
            role="status"
            aria-live="polite"
        >
            <CloudOffIcon className="h-5 w-5 mr-2 shrink-0" />
            <p><strong>Offline Mode:</strong> All changes are being saved locally. They will sync automatically when you reconnect.</p>
        </div>
    );
};

export default OfflineModeBanner;
