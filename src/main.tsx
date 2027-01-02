import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { isLoginPopupReturn } from "@/lib/loginPopup";
import "@/index.css";

const Control = lazy(() => import("@/routes/Control"));
const Display = lazy(() => import("@/routes/Display"));

const LoginReturn = lazy(() => import("@/routes/LoginReturn"));

// Lido já na abertura: o cliente do Supabase limpa a URL assim que carrega.
const loginReturn = isLoginPopupReturn();

const router = createBrowserRouter(
  [
    { path: "/", element: <Control /> },
    { path: "/projecao", element: <Display /> },
    { path: "*", element: <Control /> },
  ],
  // Sob um base path (ex: GitHub Pages em /repo/), as rotas continuam "/" e "/projecao".
  { basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/" },
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Suspense fallback={<div className="h-dvh bg-ink-950" />}>
      {loginReturn ? <LoginReturn /> : <RouterProvider router={router} />}
    </Suspense>
  </StrictMode>,
);
