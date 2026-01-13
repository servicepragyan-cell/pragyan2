"use client";

import React, { useRef } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import RotatingEarth from "./RotatingEarth";
import CircleButton from "./CircleButton";

gsap.registerPlugin(ScrollTrigger);

export default function Entry() {
  const pageRef = useRef(null);

  const wisdomRef = useRef(null);
  const actionRef = useRef(null);
  const growthRef = useRef(null);
  const circleRef = useRef(null);
  const earthWrapperRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      /* ===================== DESKTOP ===================== */
      mm.add("(min-width: 1024px)", () => {
        gsap.set(earthWrapperRef.current, { autoAlpha: 1 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pageRef.current,
            start: "top top",
            end: "+=260%",
            scrub: 1.2,
            pin: true,
          },
        });

        // TEXT EXIT
        tl.to(wisdomRef.current, { xPercent: -160, opacity: 0 }, 0)
          .to(actionRef.current, { xPercent: 160, opacity: 0 }, 0)
          .to(growthRef.current, { yPercent: -160, opacity: 0 }, 0)
          .to(circleRef.current, { y: -140, opacity: 0 }, 0);

        // EARTH
        tl.fromTo(
          earthWrapperRef.current,
          { scale: 1, rotate: 0, y: 0 },
          {
            scale: 2.2,
            rotate: 360,
            y: -120,
            ease: "none",
          },
          0
        ).to(
          earthWrapperRef.current,
          {
            autoAlpha: 0,
            duration: 0.4,
          },
          "85%"
        );
      });

      /* ===================== MOBILE (< lg) ===================== */
      mm.add("(max-width: 1023px)", () => {
        gsap.fromTo(
          [wisdomRef.current, actionRef.current, growthRef.current],
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            stagger: 0.15,
            duration: 0.7,
            ease: "power3.out",
            scrollTrigger: {
              trigger: pageRef.current,
              start: "top 85%",
              once: true,
            },
          }
        );
      });
    },
    { scope: pageRef }
  );

  return (
    <section
      ref={pageRef}
      className="
        relative w-full min-h-screen bg-black overflow-hidden
        flex flex-col lg:flex-row
        items-center justify-center
        px-6 pt-12 pb-2 lg:pt-10 lg:pb-3
      "
    >
      {/* EARTH */}
      <div
        ref={earthWrapperRef}
        className="
          relative lg:absolute
          lg:inset-0
          z-0
          flex items-center justify-center
           lg:mb-0
        "
      >
        <RotatingEarth
          width={600}
          height={450}
          className="pointer-events-none"
        />
      </div>

      {/* TEXT */}
      <div className="relative z-10 flex flex-col gap-4 text-center lg:text-left">
        <h1
          ref={wisdomRef}
          className="text-white font-extrabold text-[18vw] sm:text-[14vw] lg:text-[12vw] leading-[0.9]"
        >
          WISDOM
        </h1>
        <h1
          ref={actionRef}
          className="text-[#f8d249] font-extrabold text-[18vw] sm:text-[14vw] lg:text-[12vw] leading-[0.9]"
        >
          ACTION
        </h1>
        <h1
          ref={growthRef}
          className="text-white font-extrabold text-[18vw] sm:text-[14vw] lg:text-[12vw] leading-[0.9]"
        >
          GROWTH
        </h1>
      </div>

      {/* BUTTON */}
      <CircleButton
        ref={circleRef}
        circleButtonText="Start a Project"
       className="lg:-top-45 md:-top-2 -top-7 sm:-top-10 -right-10 mt-8 hidden sm:flex"
        href="/portfolio"
      />
    </section>
  );
}



