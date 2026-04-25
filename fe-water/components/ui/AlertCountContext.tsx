"use client";

// AlertCountContext — shares the live ongoing alert count across the app tree.
// Used by NavBar to show badge; fed by useDashboardData on data load.
//
// Separate from ToastContext to avoid NavBar depending on the toast system.

import React, { createContext, useContext, useState } from "react";

type AlertCountContextValue = {
  ongoingCount: number;
  setOngoingCount: (n: number) => void;
};

const AlertCountContext = createContext<AlertCountContextValue>({
  ongoingCount: 0,
  setOngoingCount: () => {},
});

export function AlertCountProvider({ children }: { children: React.ReactNode }) {
  const [ongoingCount, setOngoingCount] = useState(0);
  return (
    <AlertCountContext.Provider value={{ ongoingCount, setOngoingCount }}>
      {children}
    </AlertCountContext.Provider>
  );
}

export function useAlertCount(): AlertCountContextValue {
  return useContext(AlertCountContext);
}
