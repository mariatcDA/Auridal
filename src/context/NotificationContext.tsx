'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import Notification, { NotificationItem } from '@/components/Notification';

type NotificationType = 'success' | 'error' | 'info';

type NotificationContextType = {
    showNotification: (message: string, type?: NotificationType, duration?: number) => void;
};

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);

    const removeNotification = useCallback((id: number) => {
        setNotifications((prev) => prev.filter((notification) => notification.id !== id));
    }, []);

    const showNotification = useCallback((message: string, type: NotificationType = 'info', duration = 3500) => {
        const id = Date.now() + Math.floor(Math.random() * 1000);
        setNotifications((prev) => [...prev, { id, message, type }]);

        setTimeout(() => {
            removeNotification(id);
        }, duration);
    }, [removeNotification]);

    const value = useMemo(() => ({ showNotification }), [showNotification]);

    return (
        <NotificationContext.Provider value={value}>
            {children}
            <Notification notifications={notifications} onClose={removeNotification} />
        </NotificationContext.Provider>
    );
}

export function useNotification() {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        throw new Error('useNotification must be used within a NotificationProvider');
    }
    return context;
}