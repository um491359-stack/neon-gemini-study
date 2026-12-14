'use client';

import React, { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { cn } from '@/lib/utils';

interface MainLayoutProps {
  children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Check localStorage for sidebar state
    const saved = localStorage.getItem('sidebarCollapsed');
    if (saved !== null) {
      setIsSidebarCollapsed(JSON.parse(saved));
    }
  }, []);

  const toggleSidebar = () => {
    const newState = !isSidebarCollapsed;
    setIsSidebarCollapsed(newState);
    localStorage.setItem('sidebarCollapsed', JSON.stringify(newState));
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background">
        <div className="fixed inset-0 bg-background z-50 flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-neon-purple border-t-transparent" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-35 bg-black/50 lg:hidden"
          onClick={closeMobileMenu}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed || isMobileMenuOpen}
        onToggle={isMobileMenuOpen ? closeMobileMenu : toggleSidebar}
      />

      {/* Header */}
      <Header
        onMenuClick={toggleMobileMenu}
        isSidebarCollapsed={isSidebarCollapsed}
      />

      {/* Main content */}
      <main
        id="main-content"
        className={cn(
          'min-h-screen pt-16 transition-all duration-300',
          isSidebarCollapsed ? 'lg:pl-16' : 'lg:pl-72'
        )}
        tabIndex={-1}
      >
        <div className="p-4 lg:p-6 xl:p-8">
          {children}
        </div>
      </main>

      {/* Toaster */}
      <div className="fixed bottom-4 right-4 z-50 lg:hidden" style={{ width: 'calc(100vw - 1rem)' }}>
        {/* Toast viewport will be rendered here by components that use toast */}
      </div>
    </div>
  );
}