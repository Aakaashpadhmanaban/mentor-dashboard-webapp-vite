
import React from 'react';
import CheckCircleIcon from './icons/CheckCircleIcon';
import CloudOffIcon from './icons/CloudOffIcon';

interface ConnectionStatusIndicatorProps {
    isOnline: boolean;
}

const ConnectionStatusIndicator: React.FC<ConnectionStatusIndicatorProps> = ({ isOnline }) => {
    // State 1: Offline (Browser is offline)
    if (!isOnline) {
        return (
            <div 
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-yellow-100 dark:bg-yellow-900/50 border border-yellow-300 dark:border-yellow-700"
                title="You are offline. Your changes will be queued and sent when you reconnect."
            >
                <CloudOffIcon className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                <span className="text-xs font-semibold text-yellow-800 dark:text-yellow-200">Offline</span>
            </div>
        );
    }
    
    // State 2: Online
    return (
        <div 
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-100 dark:bg-green-900/50 border border-green-300 dark:border-green-700"
            title="Application is online."
        >
            <CheckCircleIcon className="h-5 w-5 text-green-600 dark:text-green-400" />
            <span className="text-xs font-semibold text-green-800 dark:text-green-200">Online</span>
        </div>
    );
};

export default ConnectionStatusIndicator;