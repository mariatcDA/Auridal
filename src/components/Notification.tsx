'use client';

type NotificationType = 'success' | 'error' | 'info';

export type NotificationItem = {
    id: number;
    message: string;
    type: NotificationType;
};

type NotificationProps = {
    notifications: NotificationItem[];
    onClose: (id: number) => void;
};

const getStylesByType = (type: NotificationType) => {
    if (type === 'success') {
        return {
            borderColor: 'var(--foreground)',
            color: 'var(--foreground)',
            backgroundColor: 'var(--background)'
        };
    }

    if (type === 'error') {
        return {
            borderColor: 'var(--accent)',
            color: 'var(--accent)',
            backgroundColor: 'var(--background)'
        };
    }

    return {
        borderColor: 'var(--foreground)',
        color: 'var(--foreground)',
        backgroundColor: 'var(--background)'
    };
};

export default function Notification({ notifications, onClose }: NotificationProps) {
    return (
        <div
            style={{
                position: 'fixed',
                top: '1.5rem',
                right: '1.5rem',
                zIndex: 5000,
                display: 'grid',
                gap: '0.75rem',
                maxWidth: '420px',
                width: 'calc(100% - 2rem)'
            }}
        >
            {notifications.map((notification) => {
                const styles = getStylesByType(notification.type);
                return (
                    <div
                        key={notification.id}
                        role="status"
                        aria-live="polite"
                        style={{
                            border: `1px solid ${styles.borderColor}`,
                            backgroundColor: styles.backgroundColor,
                            color: styles.color,
                            padding: '0.9rem 1rem',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.75rem',
                            boxShadow: '0 10px 20px rgba(0,0,0,0.08)',
                            animation: 'fadeIn 0.2s ease-out'
                        }}
                    >
                        <span style={{ fontSize: '0.9rem', lineHeight: 1.4 }}>{notification.message}</span>
                        <button
                            onClick={() => onClose(notification.id)}
                            aria-label="Close notification"
                            style={{
                                border: 'none',
                                background: 'transparent',
                                color: 'inherit',
                                cursor: 'pointer',
                                fontSize: '1rem',
                                lineHeight: 1,
                                opacity: 0.6
                            }}
                        >
                            ✕
                        </button>
                    </div>
                );
            })}
        </div>
    );
}