import { useEffect } from "react";
import { Toaster } from "sonner";
import { captureReferralFromUrl } from "./services/promoService"; // RANKPE_PHASE2_1_REF_CAPTURE

import ErrorBoundary from "./components/common/ErrorBoundary";
import InstallAppBanner from "./components/common/InstallAppBanner";
import AppRoutes from "./routes/AppRoutes";
import { TOAST_CONFIG } from "./lib/toast/toastConfig";

import "./styles/toast.css";

function App() {
  useEffect(() => {
    captureReferralFromUrl();
  }, []);

  return (
    <ErrorBoundary>
      <Toaster {...TOAST_CONFIG} />
      <AppRoutes />
      <InstallAppBanner />
    </ErrorBoundary>
  );
}

export default App;
