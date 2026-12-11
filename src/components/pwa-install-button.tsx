"use client";

import { Download } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type InstallStatus = "loading" | "installed" | "ios" | "other";

let installedInCurrentPage = false;

function getInstallStatusSnapshot(): InstallStatus {
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (installedInCurrentPage || isStandalone) return "installed";

  const isAppleMobile =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return isAppleMobile ? "ios" : "other";
}

function subscribeToInstallStatus(onChange: () => void) {
  const displayMode = window.matchMedia("(display-mode: standalone)");
  const handleAppInstalled = () => {
    installedInCurrentPage = true;
    onChange();
  };

  displayMode.addEventListener("change", onChange);
  window.addEventListener("appinstalled", handleAppInstalled);
  return () => {
    displayMode.removeEventListener("change", onChange);
    window.removeEventListener("appinstalled", handleAppInstalled);
  };
}

function getServerInstallStatusSnapshot(): InstallStatus {
  return "loading";
}

export function PwaInstallButton({
  className = "",
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);
  const installStatus = useSyncExternalStore(
    subscribeToInstallStatus,
    getInstallStatusSnapshot,
    getServerInstallStatusSnapshot,
  );

  useEffect(() => {
    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  async function handleInstallClick() {
    if (!installPrompt) {
      setShowInstructions((visible) => !visible);
      return;
    }

    const prompt = installPrompt;
    setInstallPrompt(null);
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      console.error("PWA installation prompt failed:", error);
      setShowInstructions(true);
    }
  }

  if (installStatus === "loading" || installStatus === "installed") return null;

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        aria-label="Installer PassyEventz"
        aria-expanded={showInstructions}
        aria-controls="pwa-install-instructions"
        onClick={handleInstallClick}
        className={`inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[rgba(244,213,138,0.3)] text-sm font-semibold text-light-gold transition-colors hover:border-light-gold hover:bg-[rgba(244,213,138,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
          compact ? "w-10 px-0" : "w-full px-4"
        }`}
      >
        <Download aria-hidden="true" size={16} />
        <span className={compact ? "sr-only" : undefined}>Installer l’application</span>
      </button>
      {showInstructions ? (
        <div
          id="pwa-install-instructions"
          role="status"
          className="absolute right-0 top-full z-60 mt-2 w-72 rounded-2xl border border-[rgba(214,163,77,0.24)] bg-foreground p-4 text-sm leading-6 text-background shadow-[0_16px_40px_rgba(0,0,0,0.3)]"
        >
          {installStatus === "ios"
            ? "Dans Safari, touchez Partager, puis « Sur l’écran d’accueil » pour ajouter PassyEventz."
            : "Ouvrez le menu de votre navigateur, puis choisissez « Installer PassyEventz » ou « Ajouter à l’écran d’accueil »."}
        </div>
      ) : null}
    </div>
  );
}
