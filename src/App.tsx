import { useState } from "react";
import { AgeGate } from "./components/game/AgeGate";
import { SpicyGame } from "./components/game/SpicyGame";
import { ToastProvider } from "./components/ui/Toast";
import { confirmAge, hasConfirmedAge } from "./lib/storage";

export default function App() {
  const [ageConfirmed, setAgeConfirmed] = useState(hasConfirmedAge);

  return (
    <ToastProvider>
      {ageConfirmed ? (
        <SpicyGame onReset={() => setAgeConfirmed(false)} />
      ) : (
        <AgeGate
          onConfirm={() => {
            confirmAge();
            setAgeConfirmed(true);
          }}
        />
      )}
    </ToastProvider>
  );
}
