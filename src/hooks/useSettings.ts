import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { AppSettings } from "../types";
import { DEFAULT_SETTINGS } from "../constants";
import { migrateSettings } from "../utils";

export function useSettings() {
  const [showSettings, setShowSettings] = useState(false);
  const [isDevMode, setIsDevMode] = useState(false);

  // Settings state (loaded from localStorage, set via Settings window)
  const [settings, setSettings] = useState<AppSettings>(() => {
    // Load settings from localStorage on init
    try {
      const saved = localStorage.getItem('tidyfox_settings');
      if (saved) {
        return migrateSettings(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
    return DEFAULT_SETTINGS;
  });

  // Reload settings when storage changes (e.g., from Settings window)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'tidyfox_settings' && e.newValue) {
        try {
          setSettings(migrateSettings(JSON.parse(e.newValue)));
        } catch (err) {
          console.error('Failed to parse settings:', err);
        }
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Listen for show-settings event from menu
  useEffect(() => {
    const unlisten = listen("show-settings", () => {
      setShowSettings(true);
    });

    return () => {
      unlisten.then(fn => fn());
    };
  }, []);

  // Fallback keyboard shortcut for Cmd+, (in case the native menu accelerator doesn't fire)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey && e.key === ",") {
        e.preventDefault();
        setShowSettings(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Load dev mode status on init and when settings open
  useEffect(() => {
    invoke<boolean>("is_dev_mode")
      .then(setIsDevMode)
      .catch(console.error);
  }, [showSettings]);

  // Ensure dark theme is always set
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "dark");
  }, []);

  // Settings update function
  const updateSettings = useCallback((newSettings: Partial<AppSettings>) => {
    setSettings(prev => {
      const updated = { ...prev, ...newSettings };
      try {
        localStorage.setItem('tidyfox_settings', JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to save settings:', e);
      }
      return updated;
    });
  }, []);

  return {
    settings,
    showSettings,
    setShowSettings,
    isDevMode,
    updateSettings,
  };
}
