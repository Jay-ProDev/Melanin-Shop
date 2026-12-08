import { useEffect } from "react";
import { useLocation } from "react-router";

// Remonte en haut à chaque changement de page
// (React Router change le contenu sans recharger la page)
export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}