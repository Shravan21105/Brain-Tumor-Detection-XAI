import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Brain, Menu, X, Sun, Moon, Monitor, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../../contexts/ThemeContext';
import { healthService } from '../../services/healthService';

const Navbar: React.FC = () => {
  const location = useLocation();
  const { theme, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'connected' | 'disconnected'>('disconnected');
  const [modelStatus, setModelStatus] = useState<'ready' | 'loading' | 'error'>('loading');

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkStatus = async () => {
    try {
      await healthService.checkHealth();
      setBackendStatus('connected');

      const modelHealth = await healthService.checkModelHealth();
      setModelStatus(modelHealth.is_ready ? 'ready' : 'error');
    } catch {
      setBackendStatus('disconnected');
      setModelStatus('error');
    }
  };

  const navLinks = [
    { path: '/', label: 'Home' },
    { path: '/analyze', label: 'Scan & Analyse MRI' },
    { path: '/history', label: 'History' },
    { path: '/how-it-works', label: 'How It Works' },
  ];

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-md bg-white/85 dark:bg-[#0b0f19]/85 border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center space-x-3 group select-none">
            <div className="relative p-2 rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 shadow-sm shadow-blue-500/20 group-hover:shadow-md group-hover:shadow-indigo-500/30 transition-all duration-300">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
                NeuroXAI
              </span>
              <span className="text-[10px] -mt-1 font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                Medical XAI Platform
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative px-3.5 py-2 rounded-lg text-sm font-semibold transition-all duration-150 ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 bg-blue-50/80 dark:bg-blue-950/40 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      className="absolute bottom-0 left-2 right-2 h-0.5 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Right Controls: Status & Theme */}
          <div className="hidden md:flex items-center space-x-3">
            {/* Live Service Indicators */}
            <div className="flex items-center space-x-2 pl-1 pr-2 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/60 text-xs">
              <div className="flex items-center space-x-1.5" title={backendStatus === 'connected' ? 'FastAPI Backend Online' : 'Backend Disconnected'}>
                <span className="relative flex h-2 w-2">
                  {backendStatus === 'connected' && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  )}
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${backendStatus === 'connected' ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                </span>
                <span className="font-medium text-slate-700 dark:text-slate-300 text-[11px]">API</span>
              </div>

              <span className="text-slate-300 dark:text-slate-600">|</span>

              <div className="flex items-center space-x-1.5" title={modelStatus === 'ready' ? 'VGG16 Keras Model Loaded' : 'Model Offline'}>
                <span className="relative flex h-2 w-2">
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${modelStatus === 'ready' ? 'bg-emerald-500' : modelStatus === 'loading' ? 'bg-amber-500' : 'bg-rose-500'}`}></span>
                </span>
                <span className="font-medium text-slate-700 dark:text-slate-300 text-[11px]">VGG16</span>
              </div>
            </div>

            {/* Global Theme Selector Pill */}
            <div
              className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/70"
              role="radiogroup"
              aria-label="Theme mode selector"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-1.5 rounded-md transition-all ${
                  theme === 'light'
                    ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-700 dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
                title="Light mode"
                aria-checked={theme === 'light'}
                role="radio"
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-1.5 rounded-md transition-all ${
                  theme === 'dark'
                    ? 'bg-slate-700 text-blue-400 shadow-xs dark:bg-slate-700 dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
                title="Dark mode"
                aria-checked={theme === 'dark'}
                role="radio"
              >
                <Moon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('system')}
                className={`p-1.5 rounded-md transition-all ${
                  theme === 'system'
                    ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-700 dark:text-blue-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
                title="System theme"
                aria-checked={theme === 'system'}
                role="radio"
              >
                <Monitor className="w-4 h-4" />
              </button>
            </div>

            {/* Settings Link */}
            <Link
              to="/settings"
              className={`p-2 rounded-lg transition-colors ${
                location.pathname === '/settings'
                  ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Application Settings"
            >
              <Settings className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden py-4 border-t border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <div className="flex flex-col space-y-2">
                {navLinks.map((link) => (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-4 py-2.5 rounded-lg text-sm font-medium ${
                      location.pathname === link.path
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  to="/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>Settings</span>
                  <Settings className="w-4 h-4 text-slate-400" />
                </Link>

                {/* Mobile Theme Controls */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between px-4">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Theme Mode</span>
                  <div className="flex items-center space-x-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                    <button
                      onClick={() => setTheme('light')}
                      className={`p-1.5 rounded ${theme === 'light' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-xs' : 'text-slate-400'}`}
                      title="Light"
                    >
                      <Sun className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setTheme('dark')}
                      className={`p-1.5 rounded ${theme === 'dark' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-xs' : 'text-slate-400'}`}
                      title="Dark"
                    >
                      <Moon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setTheme('system')}
                      className={`p-1.5 rounded ${theme === 'system' ? 'bg-white dark:bg-slate-700 text-blue-600 shadow-xs' : 'text-slate-400'}`}
                      title="System"
                    >
                      <Monitor className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </nav>
  );
};

export default Navbar;
