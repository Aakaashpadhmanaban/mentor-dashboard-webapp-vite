
import React from 'react';

const OfflineIndicator: React.FC = () => {
    return (
        <div className="fixed bottom-0 left-0 right-0 bg-yellow-500 text-black p-3 text-center text-sm font-semibold shadow-lg z-50">
            <p>
                ⚠️ You are currently offline. Your changes are saved locally and will be synced automatically when you reconnect.
            </p>
        </div>
    );
};

export default OfflineIndicator;
