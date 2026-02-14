'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { ShoppingCart, User, Search, Globe, X, Menu, ChevronDown, LogOut } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { useEffect } from 'react';

export default function Header() {
    const { t, setLanguage, language } = useLanguage();
    const { cart } = useCart();
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
    const [user, setUser] = useState<any>(null);
    const supabase = createClient();

    useEffect(() => {
        const checkUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            setUser(user);
        };
        checkUser();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user || null);
        });

        return () => subscription.unsubscribe();
    }, []);

    const handleLogout = async () => {
        const supabase = createClient();
        await supabase.auth.signOut();
        router.push('/login');
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (searchQuery.trim()) {
            router.push(`/collections?search=${encodeURIComponent(searchQuery.trim())}`);
            setIsSearchOpen(false);
            setSearchQuery('');
            setIsMobileMenuOpen(false);
        }
    };

    const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

    return (
        <header style={{
            backgroundColor: 'var(--header-bg)',
            color: 'var(--header-text)',
            position: 'sticky',
            top: 0,
            zIndex: 1000,
            padding: '1rem 0',
            borderBottom: '1px solid #333'
        }}>
            <div className="container" style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                position: 'relative'
            }}>
                <div className="mobile-only" onClick={toggleMobileMenu} style={{ cursor: 'pointer', zIndex: 20 }}>
                    {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                </div>

                <Link href="/" className="logo-link">
                    AURIDAL
                </Link>

                {!isSearchOpen ? (
                    <nav className="desktop-only nav-desktop">
                        <Link href="/collections" style={{ fontSize: '0.8rem', letterSpacing: '1px', textTransform: 'uppercase' }}>{t('collections')}</Link>
                        <Link href="/about" style={{ fontSize: '0.8rem', letterSpacing: '1px', textTransform: 'uppercase' }}>{t('about')}</Link>
                        <Link href="/contact" style={{ fontSize: '0.8rem', letterSpacing: '1px', textTransform: 'uppercase' }}>{t('contact')}</Link>
                    </nav>
                ) : (
                    <form onSubmit={handleSearch} style={{ flex: 1, margin: '0 2rem', position: 'relative' }} className="desktop-only">
                        <input
                            type="text"
                            autoFocus
                            placeholder={t('search_placeholder')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '0.5rem 1rem',
                                paddingRight: '2.5rem',
                                backgroundColor: '#222',
                                border: '1px solid #444',
                                color: 'white',
                                borderRadius: '4px',
                                outline: 'none',
                                fontSize: '0.9rem',
                                colorScheme: 'dark'
                            }}
                        />
                        <Search
                            size={18}
                            onClick={handleSearch}
                            style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5, cursor: 'pointer' }}
                        />
                    </form>
                )}

                <div className="header-actions">
                    <div className="desktop-only" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                        {isSearchOpen ? (
                            <X size={20} style={{ cursor: 'pointer', opacity: 0.7 }} onClick={() => setIsSearchOpen(false)} />
                        ) : (
                            <Search size={20} style={{ cursor: 'pointer', opacity: 0.7 }} onClick={() => setIsSearchOpen(true)} />
                        )}
                    </div>

                    <div className="desktop-only" style={{ position: 'relative' }}>
                        <div
                            onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer', fontSize: '0.75rem', opacity: 0.8 }}
                        >
                            <Globe size={14} />
                            <span>{language.toUpperCase()}</span>
                            <ChevronDown size={12} />
                        </div>
                        {isLangDropdownOpen && (
                            <div style={{
                                position: 'absolute',
                                top: '100%',
                                right: 0,
                                backgroundColor: '#1a1a1a',
                                border: '1px solid #333',
                                borderRadius: '4px',
                                marginTop: '0.5rem',
                                padding: '0.5rem',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.5rem',
                                minWidth: '60px',
                                textAlign: 'center'
                            }}>
                                {['es', 'pt', 'it', 'en'].map(lang => (
                                    <span
                                        key={lang}
                                        onClick={() => { setLanguage(lang as any); setIsLangDropdownOpen(false); }}
                                        style={{
                                            cursor: 'pointer',
                                            fontSize: '0.75rem',
                                            opacity: language === lang ? 1 : 0.5,
                                            fontWeight: language === lang ? 'bold' : 'normal'
                                        }}
                                    >
                                        {lang.toUpperCase()}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    <Link href={user ? "/orders" : "/login"}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <User size={20} />
                            {user && <span className="desktop-only" style={{ fontSize: '0.7rem', opacity: 0.6 }}>{t('orders_link')}</span>}
                        </div>
                    </Link>

                    {user && (
                        <button
                            onClick={handleLogout}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--header-text)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                padding: 0,
                                opacity: 0.8
                            }}
                            title={t('logout') || 'Cerrar Sesión'}
                        >
                            <LogOut size={20} />
                            <span className="desktop-only" style={{ fontSize: '0.7rem' }}>{t('logout')}</span>
                        </button>
                    )}

                    <Link href="/cart" style={{ position: 'relative' }}>
                        <ShoppingCart size={20} />
                        {cart.length > 0 && (
                            <span style={{
                                position: 'absolute',
                                top: '-8px',
                                right: '-8px',
                                backgroundColor: 'var(--accent)',
                                color: 'white',
                                fontSize: '0.6rem',
                                borderRadius: '50%',
                                padding: '2px 5px',
                                fontWeight: 'bold'
                            }}>
                                {cart.length}
                            </span>
                        )}
                    </Link>
                </div>
            </div>

            {/* Mobile Menu Overlay */}
            {isMobileMenuOpen && (
                <div style={{
                    position: 'fixed',
                    top: '65px',
                    left: 0,
                    width: '100%',
                    height: 'calc(100vh - 65px)',
                    backgroundColor: '#1a1a1a',
                    zIndex: 999,
                    padding: '2rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2rem'
                }}>
                    <div style={{ position: 'relative' }}>
                        <input
                            type="text"
                            placeholder={t('search_placeholder')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch(e as any)}
                            style={{
                                width: '100%',
                                padding: '1rem',
                                backgroundColor: '#222',
                                border: '1px solid #444',
                                color: 'white',
                                borderRadius: '4px'
                            }}
                        />
                        <Search size={20} style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
                    </div>

                    <nav style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', fontSize: '1.2rem' }}>
                        <Link href="/collections" onClick={toggleMobileMenu}>{t('collections')}</Link>
                        <Link href="/about" onClick={toggleMobileMenu}>{t('about')}</Link>
                        <Link href="/contact" onClick={toggleMobileMenu}>{t('contact')}</Link>
                        {user && <Link href="/orders" onClick={toggleMobileMenu}>{t('orders_link')}</Link>}
                    </nav>

                    <div style={{ borderTop: '1px solid #333', paddingTop: '1.5rem', marginTop: 'auto' }}>
                        <p style={{ fontSize: '0.8rem', opacity: 0.5, marginBottom: '1rem' }}>{t('language') || 'Language'}</p>
                        <div style={{ display: 'flex', gap: '1.5rem' }}>
                            {['es', 'pt', 'it', 'en'].map(lang => (
                                <span
                                    key={lang}
                                    onClick={() => { setLanguage(lang as any); setIsMobileMenuOpen(false); }}
                                    style={{
                                        fontSize: '1rem',
                                        fontWeight: language === lang ? 'bold' : 'normal',
                                        color: language === lang ? 'var(--accent)' : 'white'
                                    }}
                                >
                                    {lang.toUpperCase()}
                                </span>
                            ))}
                        </div>

                        {user && (
                            <button
                                onClick={handleLogout}
                                style={{
                                    marginTop: '2rem',
                                    padding: '1rem',
                                    backgroundColor: '#222',
                                    color: 'white',
                                    border: '1px solid #444',
                                    borderRadius: '4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '0.8rem',
                                    width: '100%',
                                    cursor: 'pointer'
                                }}
                            >
                                <LogOut size={20} />
                                <span>{t('logout')}</span>
                            </button>
                        )}
                    </div>
                </div>
            )}

            <style jsx>{`
                .mobile-only { display: none; }
                .nav-desktop {
                    display: flex;
                    gap: 2rem;
                }
                .header-actions {
                    display: flex;
                    gap: 1.5rem;
                    align-items: center;
                    z-index: 20;
                }
                .logo-link {
                    font-size: 1.5rem;
                    font-weight: bold;
                    letter-spacing: 2px;
                    display: flex;
                    align-items: center;
                    transition: var(--transition);
                }
                @media (max-width: 768px) {
                    .desktop-only { display: none !important; }
                    .mobile-only { display: block; }
                    .logo-link {
                        position: absolute;
                        left: 50%;
                        transform: translateX(-50%);
                        font-size: 1.25rem;
                    }
                    .header-actions {
                        gap: 1rem;
                    }
                }
            `}</style>
        </header>
    );
}
