import { useEffect } from "react";
import { Map as MapIcon, Settings, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@vulpes/index";
import { createLogger } from "../logger";
import { setHomeWindowSize } from "../lib/windowSize";
import { TidyFoxLogoVertical } from "@vulpes/index";
import "../styles/Home.css";

const log = createLogger("HomePage");

interface HomePageProps {
  activeHomeTab: "smart-scan" | "disk-explorer";
  onSetActiveHomeTab: (tab: "smart-scan" | "disk-explorer") => void;
  onShowSettings: () => void;
  onStartSmartScan: () => void;
  onStartDiskExplorer: () => void;
}

export function HomePage({
  onShowSettings,
  onStartSmartScan,
  onStartDiskExplorer,
}: HomePageProps) {
  useEffect(() => {
    log.info("Home page viewed");
    setHomeWindowSize().catch(() => {});
  }, []);

  const handleSmartScan = () => {
    log.info("Smart Scan selected");
    onStartSmartScan();
  };

  const handleDiskExplorer = () => {
    log.info("Disk Explorer selected");
    onStartDiskExplorer();
  };

  const handleSettings = () => {
    log.debug("Settings opened from home");
    onShowSettings();
  };

  return (
    <div className="home-page">
      {/* Title bar drag region */}
      <div className="title-bar-drag-region"></div>

      {/* Top Bar Buttons */}
      <div className="top-bar-buttons">
        <Button variant="ghost" size="sm" icon={<Settings size={14} />} onClick={handleSettings}>
          Settings
        </Button>
      </div>

      <div className="home-content">
        {/* Branding */}
        <TidyFoxLogoVertical className="home-branding" />

        {/* Actions */}
        <div className="home-actions">
          <Button variant="secondary" fullWidth className="home-action-btn" onClick={handleSmartScan}>
            <Sparkles size={20} />
            <span className="home-action-text">
              <span className="home-action-title">Smart Scan</span>
              <span className="home-action-sub">Junk · Duplicates · Large Files</span>
            </span>
            <ArrowRight size={16} className="home-action-arrow" />
          </Button>

          <Button variant="secondary" fullWidth className="home-action-btn" onClick={handleDiskExplorer}>
            <MapIcon size={20} />
            <span className="home-action-text">
              <span className="home-action-title">Disk Explorer</span>
              <span className="home-action-sub">Visual storage map</span>
            </span>
            <ArrowRight size={16} className="home-action-arrow" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
