"use client";

import { useState } from "react";
import Link from "next/link";

interface Works24LogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  href?: string;
}

const SIZE_CLASSES = {
  sm: "h-9 w-auto",
  md: "h-12 w-auto",
  lg: "h-16 sm:h-20 w-auto",
};

export function Works24Logo({
  size = "md",
  showWordmark = false,
  href = "/",
}: Works24LogoProps) {
  const [imgError, setImgError] = useState(false);

  const mark = (
    <span className="inline-flex items-center gap-3 select-none transition-transform duration-300 ease-out hover:scale-[1.02]">
      {!imgError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/images/logo.png"
          alt="Works24"
          onError={() => setImgError(true)}
          className={`${SIZE_CLASSES[size]} object-contain`}
        />
      ) : (
        <svg
          viewBox="0 0 220 96"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={SIZE_CLASSES[size]}
          aria-label="Works24"
        >
          <defs>
            <linearGradient
              id="w24GoldClean"
              x1="110"
              y1="14"
              x2="208"
              y2="82"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#F4C95D" />
              <stop offset="50%" stopColor="#D99B26" />
              <stop offset="100%" stopColor="#9E6B11" />
            </linearGradient>
            <linearGradient
              id="w24NavyClean"
              x1="12"
              y1="14"
              x2="110"
              y2="82"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#1D56C9" />
              <stop offset="55%" stopColor="#062463" />
              <stop offset="100%" stopColor="#031233" />
            </linearGradient>
          </defs>
          <path
            d="M110 48C128 24 146 14 168 14C191 14 208 29 208 48C208 67 191 82 168 82C146 82 128 72 110 48Z"
            stroke="url(#w24GoldClean)"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <path
            d="M110 48C92 24 74 14 52 14C29 14 12 29 12 48C12 67 29 82 52 82C74 82 92 72 110 48Z"
            stroke="url(#w24NavyClean)"
            strokeWidth="15"
            strokeLinecap="round"
          />
          <text
            x="52"
            y="57"
            textAnchor="middle"
            fill="#062463"
            fontSize="26"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            W
          </text>
          <text
            x="167"
            y="57"
            textAnchor="middle"
            fill="#9E6B11"
            fontSize="24"
            fontWeight="800"
            fontFamily="sans-serif"
          >
            24
          </text>
        </svg>
      )}

      {showWordmark && (
        <span className="font-heading text-xl font-extrabold tracking-tight text-brand-navy-dark">
          WORKS<span className="text-brand-gold-dark">24</span>
        </span>
      )}
    </span>
  );

  if (!href) return mark;
  return (
    <Link href={href} aria-label="Works24 Home">
      {mark}
    </Link>
  );
}