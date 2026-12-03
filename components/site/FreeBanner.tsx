"use client";

import { useEffect, useState } from "react";
import Icon from "./Icon";

/**
 * "Posting ads is completely free" in Sinhala and English — a small pill on
 * the home page that slides away after a few seconds.
 */
export default function FreeBanner() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 6000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      aria-hidden={!show}
      className={`grid transition-all duration-500 ease-out ${show ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
    >
      <div className="overflow-hidden">
        <p
          lang="si"
          className="mx-auto mb-4 flex w-fit max-w-full items-center gap-2 rounded-[20px] bg-[#fbf1cc] px-4 py-2 text-[12.5px] leading-snug font-bold text-[#4a2a12] shadow-[var(--shadow-card)] sm:rounded-full sm:text-[15px]"
        >
          <Icon name="check" size={16} stroke={2.8} className="shrink-0" />
          <span>
            දැන්වීම් පළ කිරීම සම්පූර්ණයෙන්ම නොමිලේ <span className="whitespace-nowrap">· 100% FREE</span>
          </span>
        </p>
      </div>
    </div>
  );
}
