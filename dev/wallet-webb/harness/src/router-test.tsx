import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import { createRootRoute, createRoute, createRouter, Outlet, RouterProvider, useNavigate } from "@tanstack/react-router";
import { replaceAddress, setCardNote, takeCardNote } from "./app/lib/webcard";
const w = window as any; w.__log = JSON.parse(sessionStorage.getItem("log") ?? "[]"); const log = (x: string) => { w.__log.push(x); sessionStorage.setItem("log", JSON.stringify(w.__log)); };
const root = createRootRoute({ component: Outlet });
function T() { const [n, setN] = useState(0); useEffect(() => { log("stämpel"); setTimeout(() => { replaceAddress("/kort/jernet"); setN(1); }, 100); return () => log("bort"); }, []); return <p>stämpelsidan {n}</p>; }
function K() { const [note] = useState(takeCardNote); return <p>kortsidan {note ?? "utan"}</p>; }
function W() { const nav = useNavigate(); useEffect(() => { setCardNote("merged"); void nav({ to: "/kort/$slug", params: { slug: "jernet" }, replace: true } as any); }, []); return <p>länk</p>; }
const tree = root.addChildren([createRoute({ getParentRoute: () => root, path: "/t/$", component: T }), createRoute({ getParentRoute: () => root, path: "/kort/$slug", component: K }), createRoute({ getParentRoute: () => root, path: "/w/$serial", component: W })]);
createRoot(document.getElementById("root")!).render(<RouterProvider router={createRouter({ routeTree: tree })} />);
