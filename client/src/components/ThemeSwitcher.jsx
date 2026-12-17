import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Droplets, Leaf, Monitor, Check, Palette } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const THEME_ICONS = {
  light: Sun,
  dark: Moon,
  blue: Droplets,
  green: Leaf,
  system: Monitor
};

/**
 * Reusable Theme Settings picker.
 * - variant="dropdown": Compact trigger + popover for Navbar and auth screens
 * - variant="grid": Full interactive palette cards for Profile / Settings page
 */
const ThemeSwitcher = ({ variant = 'dropdown' }) => {
  const { theme, resolvedTheme, setTheme, themes } = useTheme();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  if (variant === 'grid') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {themes.map((item) => {
          const Icon = THEME_ICONS[item.id] || Palette;
          const isSelected = theme === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTheme(item.id)}
              className={`text-left p-4 rounded-xl border transition-all duration-200 flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'theme-accent-box ring-2 ring-[var(--accent-primary)]'
                  : 'bg-surface-muted border-edge hover:bg-surface-hover'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-lg ${
                      isSelected ? 'bg-[var(--accent-primary)] text-white' : 'bg-surface text-accent-text border border-edge'
                    }`}
                  >
                    <Icon size={16} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-content">{item.label}</p>
                    {item.id === 'system' && (
                      <p className="text-[11px] text-content-muted">
                        Active: {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
                      </p>
                    )}
                  </div>
                </div>
                {isSelected && (
                  <span className="h-5 w-5 rounded-full bg-[var(--accent-primary)] text-white flex items-center justify-center shrink-0">
                    <Check size={12} />
                  </span>
                )}
              </div>

              <p className="text-xs text-content-muted leading-relaxed">{item.description}</p>

              <div className="flex items-center gap-1.5 pt-1">
                {item.swatches.map((color, idx) => (
                  <span
                    key={idx}
                    className="h-4 w-7 rounded-md border border-edge-input"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  const ActiveIcon = THEME_ICONS[theme] || Palette;
  const activeOption = themes.find((t) => t.id === theme);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-content-secondary hover:text-content bg-surface-muted hover:bg-surface-hover border border-edge transition-colors"
        aria-label="Theme Settings"
        title="Theme Settings"
      >
        <ActiveIcon size={15} className="text-accent-text" />
        <span className="hidden lg:inline">{activeOption?.label || 'Theme'}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-60 theme-dropdown rounded-xl overflow-hidden z-50">
          <div className="px-3.5 py-2.5 border-b border-edge bg-surface-muted flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-content-muted">
              Theme Settings
            </span>
            <Palette size={13} className="text-accent-text" />
          </div>
          <div className="p-1.5 space-y-1">
            {themes.map((item) => {
              const Icon = THEME_ICONS[item.id] || Palette;
              const isSelected = theme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTheme(item.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isSelected
                      ? 'theme-accent-box font-semibold'
                      : 'text-content-secondary hover:bg-surface-hover hover:text-content'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span
                      className="h-3 w-3 rounded-full border border-edge-input"
                      style={{ backgroundColor: item.swatches[2] }}
                    />
                    {isSelected && <Check size={14} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeSwitcher;
