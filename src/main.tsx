import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import Landing from "./Landing";
import { LangProvider } from "./i18n";
import type { EnterIntent } from "./types/models";

function Root() {
  const [hash, setHash] = useState(window.location.hash);
  const [enterIntent, setEnterIntent] = useState<EnterIntent | null>(null);
  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (hash === "#app") {
    return (
      <App
        initialIntent={enterIntent}
        onIntentHandled={() => setEnterIntent(null)}
      />
    );
  }
  return (
    <Landing
      onEnter={(intent) => {
        setEnterIntent(intent);
        window.location.hash = "app";
        window.scrollTo(0, 0);
      }}
    />
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LangProvider>
      <Root />
    </LangProvider>
  </StrictMode>
);
