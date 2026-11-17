import { useEffect, useRef } from "react";
import { t } from "../i18n";
import { OfficeScene } from "./OfficeScene";

/** Mounts the PixiJS office once. The scene syncs itself from the stores. */
export function OfficeCanvas() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const scene = new OfficeScene();
    void scene.init(el);
    return () => scene.destroy();
  }, []);

  return <div ref={host} className="fixed inset-0" aria-label={t("office.aria")} role="img" />;
}
