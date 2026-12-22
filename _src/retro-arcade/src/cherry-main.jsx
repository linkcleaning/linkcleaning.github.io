import React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { WalletProvider } from "./shared/wallet";
import CherryMaster from "./games/CherryMaster";

// 체리마스터 단독판 (linkcleaning.github.io/cherry) — 오락실과 같은 CREDIT 지갑 사용
createRoot(document.getElementById("root")).render(
  <WalletProvider>
    <CherryMaster standalone />
  </WalletProvider>
);
