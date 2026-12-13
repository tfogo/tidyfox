// Permission request screen component

import { invoke } from "@tauri-apps/api/core";
import { Shield, Eye, ChevronRight } from "lucide-react";
import { Button } from "@vulpes/index";
import { createLogger } from "../logger";
import { TidyFoxLogoHorizontal } from "@vulpes/index";
import "../styles/PermissionScreen.css";

const log = createLogger("Permissions");

interface PermissionScreenProps {
  onPermissionGranted?: () => void;
  // Optional custom handlers for settings page test mode
  onOpenSettings?: () => void;
  onRecheck?: () => void;
}

export function PermissionScreen({ 
  onPermissionGranted, 
  onOpenSettings,
  onRecheck 
}: PermissionScreenProps) {
  const openSystemPreferences = async () => {
    if (onOpenSettings) {
      onOpenSettings();
      return;
    }
    try {
      log.debug("Opening system preferences for Full Disk Access");
      await invoke("request_full_disk_access");
      await invoke("open_full_disk_access_preferences");
    } catch (e) {
      log.error(`Failed to open system preferences: ${e}`);
    }
  };

  const recheckPermissions = async () => {
    if (onRecheck) {
      onRecheck();
      return;
    }
    try {
      const hasAccess = await invoke<boolean>("check_full_disk_access");
      if (hasAccess && onPermissionGranted) {
        log.info("Full Disk Access granted");
        onPermissionGranted();
      } else {
        log.info("Full Disk Access denied");
      }
    } catch (e) {
      log.error(`Failed to check permissions: ${e}`);
    }
  };

  return (
    <div className="permission-page">
      <div className="permission-content">
        <div className="permission-header">
          <TidyFoxLogoHorizontal className="permission-logo-block" />
        </div>

        <div className="permission-hero">
          <h2>Get started by enabling disk access</h2>
        </div>

        <div className="permission-steps-inline">
          <div className="step-item"><span className="step-num">1</span> Open Settings</div>
          <ChevronRight size={16} className="step-chevron" />
          <div className="step-item"><span className="step-num">2</span> Find TidyFox</div>
          <ChevronRight size={16} className="step-chevron" />
          <div className="step-item"><span className="step-num">3</span> Toggle ON</div>
        </div>

        <div className="permission-trust">
          <div className="trust-item">
            <Shield size={18} />
            <div className="trust-text">
              <span className="trust-title">100% Private</span>
              <span className="trust-desc">Runs locally, no cloud</span>
            </div>
          </div>
          <div className="trust-item">
            <Eye size={18} />
            <div className="trust-text">
              <span className="trust-title">You're in Control</span>
              <span className="trust-desc">Review before deleting</span>
            </div>
          </div>
        </div>

        <div className="permission-actions">
          <Button variant="primary" fullWidth onClick={openSystemPreferences}>
            Open System Settings
          </Button>
          <Button variant="secondary" fullWidth onClick={recheckPermissions}>
            I've Enabled It
          </Button>
        </div>
      </div>
    </div>
  );
}

export default PermissionScreen;
