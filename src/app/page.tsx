"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LandingPage() {
  const router = useRouter();
  const [searchSkill, setSearchSkill] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/auth?redirect=/app/discover&skill=${encodeURIComponent(searchSkill)}`);
  };


  return (
    <div className="min-h-screen bg-[#fcf5ed] text-[#312e29] overflow-x-hidden">

      {/* ── TOP NAV ── */}
      <nav className="fixed top-0 w-full z-50 border-b-[3px] border-black bg-[#fcf5ed]/80 backdrop-blur-md shadow-[4px_4px_0px_0px_rgba(178,247,0,1)] flex justify-between items-center px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex items-center gap-4 sm:gap-8">
          <span className="text-2xl sm:text-3xl font-black text-black font-headline tracking-tighter uppercase" style={{ transform: "rotate(-2deg)" }}>
            Seekho
          </span>
          <div className="hidden md:flex gap-6 items-center">
            <a
              className="text-[#b30065] underline decoration-[3px] decoration-[#b2f700] underline-offset-4 font-headline font-black uppercase tracking-tighter hover:scale-105 transition-transform"
              href="#features"
            >
              Discover
            </a>
            <a
              className="text-black font-headline font-black uppercase tracking-tighter hover:scale-105 transition-transform"
              href="#how-it-works"
            >
              How It Works
            </a>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/auth"
            className="bg-[#b30065] text-[#ffeff2] border-[3px] border-black px-4 sm:px-6 py-2 font-headline font-black uppercase text-sm sm:text-base shadow-[4px_4px_0px_0px_rgba(178,247,0,1)] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* ── SIDEBAR STICKERS (Desktop) ── */}
      <div className="fixed left-4 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col gap-8">
        {[
          { bg: "#b2f700", icon: "star", rotate: "-12deg" },
          { bg: "#00d2fd", icon: "sentiment_very_satisfied", rotate: "6deg" },
          { bg: "#ff6eaa", icon: "bolt", rotate: "-3deg" },
        ].map(({ bg, icon, rotate }) => (
          <div
            key={icon}
            className="w-12 h-12 border-[3px] border-black flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
            style={{ backgroundColor: bg, transform: `rotate(${rotate})` }}
          >
            <span className="material-symbols-outlined text-black" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
          </div>
        ))}
      </div>

      {/* ══════════════════════════════════════════
          HERO SECTION
      ══════════════════════════════════════════ */}
      <section className="min-h-screen pt-20 sm:pt-24 pb-12 flex items-center justify-center relative overflow-hidden notebook-grid">
        <div className="max-w-[1440px] w-full px-4 sm:px-6 md:px-16 grid md:grid-cols-2 gap-8 md:gap-12 items-center relative z-10">

          {/* Left Content */}
          <div className="space-y-6 sm:space-y-10">
            <div
              className="inline-block px-3 sm:px-4 py-1 bg-[#00d2fd] text-black font-label text-xs sm:text-sm font-bold border-[2px] border-black"
              style={{ transform: "rotate(-2deg)" }}
            >
              #1 SKILL SHARING COMMUNITY
            </div>

            <h1 className="font-headline font-black text-4xl sm:text-5xl md:text-7xl leading-[0.9] text-black tracking-tighter">
              Swap Skills,{" "}
              <span className="relative inline-block">
                <span className="relative z-10">Grow Together</span>
                <span
                  className="absolute bottom-0 sm:bottom-1 left-0 w-full h-5 sm:h-8 bg-[#b2f700] -z-10"
                  style={{ transform: "rotate(-1deg)" }}
                ></span>
              </span>
            </h1>

            <p className="font-body text-base sm:text-xl text-[#5f5b55] max-w-lg leading-relaxed">
              Stop paying for courses. Trade your expertise in coding, guitar, or cooking for something you&apos;ve always wanted to learn.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
              <Link href="/auth" className="relative group inline-block">
                <div className="absolute inset-0 bg-[#ff6eaa] border-[3px] border-black translate-x-2 translate-y-2 group-hover:translate-x-0 group-hover:translate-y-0 transition-transform"></div>
                <div className="relative bg-[#b30065] text-[#ffeff2] border-[3px] border-black px-6 sm:px-8 py-3 sm:py-4 font-headline font-black text-lg sm:text-xl uppercase tracking-wider flex items-center justify-center gap-3">
                  Get Started Free
                  <span className="material-symbols-outlined">trending_flat</span>
                </div>
              </Link>

              <a href="#how-it-works" className="flex items-center gap-4 group">
                <div
                  className="w-12 h-12 sm:w-14 sm:h-14 bg-white border-[3px] border-black flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] group-hover:scale-110 transition-transform flex-shrink-0"
                  style={{ transform: "rotate(3deg)" }}
                >
                  <span className="material-symbols-outlined text-[#b30065]" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
                </div>
                <span className="font-headline font-black uppercase text-black border-b-[3px] border-black pb-1 text-sm sm:text-base">Watch Demo</span>
              </a>
            </div>

          </div>

          {/* Right Content: Scrapbook Illustration */}
          <div className="relative hidden md:block min-h-[520px]">
            {/* Polaroid 1: Guitar */}
            <div
              className="absolute -top-12 left-0 z-20 w-64 p-3 pb-12 bg-white border border-[#b2aca5] shadow-lg"
              style={{ transform: "rotate(-6deg)" }}
            >
              <img
                alt="guitar lesson"
                className="w-full h-40 object-cover grayscale"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCTIp5VQJBfKMcSsUo5PuUytNRmIg_0QJq0FEPYRyyvEL15oKIR5PqJuNpFRu1-twDjLUDMHmtrE-uMnISJqZiKW73J8Bbl8azVerq6SfZf4eK0aFLv-_56hx72mj4z1mVnFJRayxk-FpI1zUUl-katyjw2n0RFzRvrSgTi6Q-fcKSbZuaXqb32vpXzKnr0cC90TfR5awm6C6wMsQYVitSr_mejVEslbw0AfACbj-hgUoD0ppHW80hAgSYBl83yic-ctBWUQJlnpoJ4"
              />
              <div className="mt-4 font-headline font-black text-black text-center italic">Guitar 101</div>
              <div
                className="absolute -top-3 left-1/2 -translate-x-1/2 w-24 h-7 bg-[#00d2fd]/60"
              ></div>
            </div>

            {/* Main Swap Card */}
            <div
              className="relative z-10 bg-white border-[3px] border-black p-6 shadow-[12px_12px_0px_0px_rgba(255,110,170,1)] mt-16"
              style={{ transform: "rotate(2deg)" }}
            >
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <div className="font-label uppercase font-black text-black text-lg">Active Swaps Today</div>
                  <div className="w-12 h-6 bg-[#b2f700] border-[2px] border-black rounded-full"></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="h-36 bg-[#eee7de] border-[3px] border-black flex items-center justify-center p-2">
                      <img
                        alt="coding"
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuAAEa8yZSfXe1iUplXuKLtzDN9f32e0CJPMTvbfzyNqwLz6KlM2A2RUQpg9jV44BtvUhohXzRMTKXBgqEAvTsigvSUYodxVwZi0oJSh_9mBiMF8ZwAS032OinWXPBjc1pJ951_JqpiHEEAKPKpCV1RTqSmzLolLxliW-CHwOqfAoCeLb4MqLCDU1yn7OVtkcMdFg0eLH2CsgOxXzufS1WDjQOvG3YiJIZNhdumiZmZfbBumTBAjG8S742Y3kDakqHP_dmSpZTXAmwl1"
                      />
                    </div>
                    <div className="font-headline font-black uppercase text-xs">Teaching: Javascript</div>
                  </div>
                  <div className="space-y-2 mt-4">
                    <div className="h-36 bg-[#eee7de] border-[3px] border-black flex items-center justify-center p-2">
                      <img
                        alt="cooking"
                        className="w-full h-full object-cover"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuBQWSlWmRzwK7hrKQuK4UTAeE5R1aA12nP3ADXrgtAYaoCizEsnWVtCHxcvatOdvgQ39bMBANAjVCFZKF3PXfwoFYx4i3H8MD-AKXxjoHNBYnYH6PobWEhwovyEEfevUvsv59oxAzJX_8nnXa_-NoLuiaO-zZFjqWhRX8KszX38_SZeo7-1ova7TEzKdXzYHOOpCdNs-dHNwPPPiufl86ZEeLaEidtXfzgtKm94vcLSlDt_RbZ-Hg0hsrVqNevjnbRAyZp55MkA4if1"
                      />
                    </div>
                    <div className="font-headline font-black uppercase text-xs">Learning: Italian Cuisine</div>
                  </div>
                </div>
                <div className="h-px bg-black/20 w-full"></div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-[#b2f700] rounded-full flex items-center justify-center border-[2px] border-black flex-shrink-0">
                    <span className="material-symbols-outlined text-black">sync</span>
                  </div>
                  <div className="font-label font-bold text-sm italic">&quot;I taught Leo React, he taught me Pasta Carbonara!&quot;</div>
                </div>
              </div>
            </div>

            {/* Polaroid 2: Oil Painting */}
            <div
              className="absolute -bottom-16 right-0 z-20 w-56 p-2 pb-10 bg-white border border-[#b2aca5] shadow-lg"
              style={{ transform: "rotate(12deg)" }}
            >
              <img
                alt="painting"
                className="w-full h-32 object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBZxCBM-gnTGs6XPQgf-7GjFEnEJG_yq8nKzNbwK3zayqcjwTPa2ErHo_S8LnJk0W3TN4krL88g6QEwW0-Qxpb62SqywiWSdtDebW3MTQHCMXhICETPA9k7YfAdzaURs64MvpVDu0mCJ81Ki9tU1HBbnG-qDv4TY39LzIIPCtsG-dNMpwDq7bgbBfir6yJZvuG4HoiClyNGLQStdMRwD6K53SkKY-Ln2ULuf83JoXNfOqLOwrlkfBxMVODSKpT_U2QwTDpIz1jr0uaM"
              />
              <div className="mt-2 font-headline font-black text-black text-center">Oil Painting</div>
              <div
                className="absolute -bottom-2 right-4 w-12 h-12 bg-[#ff6eaa] flex items-center justify-center border-[2px] border-black rounded-full"
                style={{ transform: "rotate(-12deg)" }}
              >
                <span className="material-symbols-outlined text-black" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative blobs */}
        <div className="absolute top-1/4 right-10 w-32 h-32 bg-[#b2f700]/20 rounded-full blur-3xl -z-10 pointer-events-none"></div>
        <div className="absolute bottom-1/4 left-10 w-48 h-48 bg-[#ff6eaa]/20 rounded-full blur-3xl -z-10 pointer-events-none"></div>
      </section>

      {/* ══════════════════════════════════════════
          FEATURES SECTION
      ══════════════════════════════════════════ */}
      <section id="features" className="py-16 sm:py-24 px-4 sm:px-6 md:px-12 notebook-grid">
        {/* Header */}
        <div className="max-w-4xl mx-auto text-center mb-12 sm:mb-20 relative">
          <div
            className="absolute -top-8 sm:-top-10 left-1/2 -translate-x-1/2 bg-[#b2f700] text-black px-3 sm:px-4 py-1 rounded-full border-2 border-black font-label text-xs sm:text-sm whitespace-nowrap"
            style={{ transform: "translateX(-50%) rotate(-2deg)" }}
          >
            HOW IT WORKS
          </div>
          <h2 className="font-headline text-3xl sm:text-5xl md:text-7xl font-black tracking-tighter mb-4 sm:mb-6" style={{ transform: "rotate(-1deg)" }}>
            Swap Skills,{" "}
            <span className="bg-[#ff6eaa] px-2 sm:px-4 inline-block" style={{ transform: "rotate(1deg)" }}>Earn Aura</span>
          </h2>
          <p className="font-body text-base sm:text-xl md:text-2xl max-w-2xl mx-auto text-[#5f5b55] font-medium">
            The world is your classroom. Connect with experts, learn new crafts, and build your digital reputation one session at a time.
          </p>
        </div>

        {/* 4 Feature Cards */}
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12 relative">
          <svg className="hidden lg:block absolute top-1/2 left-0 w-full h-24 -translate-y-1/2 pointer-events-none z-0" viewBox="0 0 1200 100">
            <path d="M150,50 Q300,0 450,50 T750,50 T1050,50" fill="none" stroke="black" strokeDasharray="10,10" strokeWidth="3" />
            <polygon fill="black" points="1100,50 1080,40 1080,60" />
          </svg>

          {/* Card 1 */}
          <div className="relative z-10 hover:rotate-0 transition-transform duration-300" style={{ transform: "rotate(-2deg)" }}>
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-24 h-8 bg-[#00d2fd] opacity-70 z-20" style={{ transform: "translateX(-50%) rotate(3deg)" }}></div>
            <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0px_0px_#ff6eaa] flex flex-col h-full">
              <div className="mb-4">
                <span className="material-symbols-outlined text-[#b30065]" style={{ fontSize: "48px" }}>diversity_2</span>
              </div>
              <h3 className="font-headline font-black text-2xl mb-3 uppercase">Match &amp; Connect</h3>
              <p className="font-body text-[#5f5b55] mb-6 grow">Our AI-powered scrapbook finds the perfect mentor for your curiosity. Filter by skill, vibe, or proximity.</p>
              <div className="bg-[#eee7de] p-4 border-2 border-black rounded-lg">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-full bg-[#b2f700] border-2 border-black"></div>
                  <div className="h-2 w-24 bg-[#b2aca5] rounded-full opacity-50"></div>
                </div>
                <div className="flex gap-2">
                  <div className="px-2 py-1 bg-white border border-black text-[10px] font-label">UI DESIGN</div>
                  <div className="px-2 py-1 bg-white border border-black text-[10px] font-label">CERAMICS</div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="relative z-10 hover:rotate-0 transition-transform duration-300 md:mt-12 lg:mt-0" style={{ transform: "rotate(1deg)" }}>
            <div className="absolute -top-4 right-4 w-20 h-8 bg-[#b2f700] opacity-70 z-20" style={{ transform: "rotate(-6deg)" }}></div>
            <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0px_0px_#b2f700] flex flex-col h-full">
              <div className="mb-4 text-[#476500]">
                <span className="material-symbols-outlined" style={{ fontSize: "48px", fontVariationSettings: "'FILL' 1" }}>star</span>
              </div>
              <h3 className="font-headline font-black text-2xl mb-3 uppercase">Earn Aura Points</h3>
              <p className="font-body text-[#5f5b55] mb-6 grow">Teach what you know to unlock premium sessions. Aura is the only currency that matters here.</p>
              <div className="bg-[#eee7de] p-4 border-2 border-black rounded-lg text-center">
                <div className="text-3xl font-headline font-black text-[#476500]">+500</div>
                <div className="font-label text-[10px] uppercase">Aura Gained</div>
                <div className="mt-2 h-2 w-full bg-[#b2aca5]/20 rounded-full overflow-hidden">
                  <div className="h-full bg-[#b2f700] w-3/4"></div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3 */}
          <div className="relative z-10 hover:rotate-0 transition-transform duration-300" style={{ transform: "rotate(-1deg)" }}>
            <div className="absolute -top-4 left-4 w-24 h-8 bg-[#ff6eaa] opacity-70 z-20" style={{ transform: "rotate(12deg)" }}></div>
            <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0px_0px_#00d2fd] flex flex-col h-full">
              <div className="mb-4 text-[#00647a]">
                <span className="material-symbols-outlined" style={{ fontSize: "48px" }}>videocam</span>
              </div>
              <h3 className="font-headline font-black text-2xl mb-3 uppercase">Learn Live Sessions</h3>
              <p className="font-body text-[#5f5b55] mb-6 grow">Ditch the recorded tutorials. Join interactive, face-to-face sessions that feel like a coffee hangout.</p>
              <div className="bg-[#eee7de] border-2 border-black rounded-lg aspect-video relative overflow-hidden">
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                  <span className="material-symbols-outlined text-white" style={{ fontSize: "36px" }}>play_circle</span>
                </div>
                <div className="absolute bottom-2 left-2 flex gap-1 items-center">
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                  <span className="text-[8px] font-label text-white uppercase">Live</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4 */}
          <div className="relative z-10 hover:rotate-0 transition-transform duration-300 md:mt-12 lg:mt-0" style={{ transform: "rotate(3deg)" }}>
            <div className="absolute -bottom-4 right-1/2 translate-x-1/2 w-28 h-8 bg-[#00d2fd] opacity-70 z-20" style={{ transform: "translateX(50%) rotate(2deg)" }}></div>
            <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0px_0px_#ff4e9f] flex flex-col h-full">
              <div className="mb-4 text-[#ff6eaa]">
                <span className="material-symbols-outlined" style={{ fontSize: "48px", fontVariationSettings: "'FILL' 1" }}>card_membership</span>
              </div>
              <h3 className="font-headline font-black text-2xl mb-3 uppercase">Unlock Rewards</h3>
              <p className="font-body text-[#5f5b55] mb-6 grow">Collect digital stickers, get featured on the global map, and earn real-world skill certifications.</p>
              <div className="flex justify-center items-center gap-2 py-4">
                {[
                  { bg: "#b2f700", icon: "auto_awesome", rotate: "-12deg" },
                  { bg: "#00d2fd", icon: "brush", rotate: "6deg" },
                  { bg: "#ff6eaa", icon: "emoji_events", rotate: "-6deg" },
                ].map(({ bg, icon, rotate }) => (
                  <div
                    key={icon}
                    className="w-12 h-12 rounded-full border-2 border-black flex items-center justify-center hover:rotate-0 transition-transform"
                    style={{ backgroundColor: bg, transform: `rotate(${rotate})` }}
                  >
                    <span className="material-symbols-outlined text-sm">{icon}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section CTA */}
        <div className="mt-16 sm:mt-24 text-center px-4">
          <Link
            href="/auth"
            className="inline-block bg-black text-white font-headline font-black text-lg sm:text-2xl px-8 sm:px-12 py-3 sm:py-4 border-[3px] border-black shadow-[6px_6px_0px_0px_#00d2fd] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all uppercase italic"
          >
            Start Swapping Now
          </Link>
          <p className="mt-4 sm:mt-6 font-label text-xs sm:text-sm opacity-60 uppercase tracking-widest">Join 12,400+ Curators Worldwide</p>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          HOW IT WORKS — BOARD GAME PATH
      ══════════════════════════════════════════ */}
      <section id="how-it-works" className="py-16 sm:py-24 px-4 sm:px-6 md:px-20 notebook-grid overflow-hidden relative">
        <div className="max-w-4xl mx-auto mb-12 sm:mb-20 relative">
          <div
            className="absolute -top-8 sm:-top-10 left-0 sm:-left-2 bg-[#ff6eaa] text-black font-label text-xs font-bold px-3 py-1 border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] rounded-full"
            style={{ transform: "rotate(12deg)" }}
          >
            HOW IT WORKS
          </div>
          <h2 className="font-headline font-black text-4xl sm:text-6xl md:text-8xl text-black tracking-tighter leading-none mb-4" style={{ transform: "rotate(-1deg)" }}>
            Your Skill Swap <span className="text-[#b30065] italic">Adventure</span>
          </h2>
          <div className="h-3 sm:h-4 w-48 sm:w-64 bg-[#b2f700] ml-4" style={{ transform: "rotate(-2deg)" }}></div>
        </div>

        <div className="max-w-6xl mx-auto relative lg:min-h-[800px]">
          <svg className="absolute inset-0 w-full h-full pointer-events-none hidden lg:block" fill="none" viewBox="0 0 1200 800">
            <path
              d="M150 150 C 400 150, 400 400, 600 400 C 800 400, 800 150, 1050 150 C 1200 150, 1200 650, 950 650 C 700 650, 700 400, 400 400 C 100 400, 100 650, 250 650"
              stroke="black" strokeLinecap="round" strokeWidth="4" strokeDasharray="10,10"
            />
          </svg>

          {/* Step 1 */}
          <div className="lg:absolute top-[50px] left-[50px] z-10 w-full lg:w-72 mb-12 lg:mb-0">
            <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0px_0px_#ff6eaa] relative" style={{ transform: "rotate(-2deg)" }}>
              <div className="absolute -top-4 -right-4 bg-[#b2f700] text-black font-headline font-black text-2xl w-10 h-10 border-[3px] border-black flex items-center justify-center" style={{ transform: "rotate(6deg)" }}>1</div>
              <div className="flex flex-col gap-4">
                <div className="w-16 h-16 bg-[#eee7de] rounded-lg flex items-center justify-center border-2 border-black">
                  <span className="material-symbols-outlined text-[#b30065]" style={{ fontSize: "40px" }}>person_add</span>
                </div>
                <h3 className="font-headline font-black text-2xl uppercase tracking-tight">Create Profile</h3>
                <p className="font-body text-sm">Tell us what you&apos;re a pro at and what you&apos;re dying to learn.</p>
                <div className="bg-[#00d2fd]/30 border-2 border-black p-2 font-label text-[10px] font-bold uppercase" style={{ transform: "rotate(-1deg)" }}>
                  Takes 2 minutes!
                </div>
              </div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="lg:absolute top-[320px] left-[450px] z-10 w-full lg:w-72 mb-12 lg:mb-0">
            <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0px_0px_#00d2fd] relative" style={{ transform: "rotate(3deg)" }}>
              <div className="absolute -top-4 -left-4 bg-[#b30065] text-white font-headline font-black text-2xl w-10 h-10 border-[3px] border-black flex items-center justify-center" style={{ transform: "rotate(-12deg)" }}>2</div>
              <div className="flex flex-col gap-4">
                <div className="w-16 h-16 bg-[#eee7de] rounded-lg flex items-center justify-center border-2 border-black">
                  <span className="material-symbols-outlined text-[#b30065]" style={{ fontSize: "40px" }}>explore</span>
                </div>
                <h3 className="font-headline font-black text-2xl uppercase tracking-tight">Discover</h3>
                <p className="font-body text-sm">Browse our galaxy of creators, makers, and thinkers.</p>
                <div className="bg-[#b2f700] text-black font-label text-[10px] font-bold px-2 py-1 inline-block w-fit border-2 border-black" style={{ transform: "rotate(2deg)" }}>
                  Instant matches!
                </div>
              </div>
            </div>
          </div>

          {/* Step 3 */}
          <div className="lg:absolute top-[50px] right-[50px] z-10 w-full lg:w-72 mb-12 lg:mb-0">
            <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0px_0px_#b2f700] relative" style={{ transform: "rotate(-1deg)" }}>
              <div className="absolute -top-4 -right-4 bg-[#00d2fd] text-black font-headline font-black text-2xl w-10 h-10 border-[3px] border-black flex items-center justify-center" style={{ transform: "rotate(12deg)" }}>3</div>
              <div className="flex flex-col gap-4">
                <div className="w-16 h-16 bg-[#eee7de] rounded-lg flex items-center justify-center border-2 border-black">
                  <span className="material-symbols-outlined text-[#b30065]" style={{ fontSize: "40px" }}>handshake</span>
                </div>
                <h3 className="font-headline font-black text-2xl uppercase tracking-tight">Connect</h3>
                <p className="font-body text-sm">Send a swap request and start chatting about your exchange.</p>
              </div>
            </div>
          </div>

          {/* Step 4 */}
          <div className="lg:absolute bottom-[50px] left-[150px] z-10 w-full lg:w-72 mb-12 lg:mb-0">
            <div className="bg-white border-[3px] border-black p-6 shadow-[8px_8px_0px_0px_#000000] relative" style={{ transform: "rotate(2deg)" }}>
              <div className="absolute -top-4 -left-4 bg-[#a7e800] text-black font-headline font-black text-2xl w-10 h-10 border-[3px] border-black flex items-center justify-center" style={{ transform: "rotate(-6deg)" }}>4</div>
              <div className="flex flex-col gap-4">
                <div className="w-16 h-16 bg-[#eee7de] rounded-lg flex items-center justify-center border-2 border-black">
                  <span className="material-symbols-outlined text-[#b30065]" style={{ fontSize: "40px" }}>potted_plant</span>
                </div>
                <h3 className="font-headline font-black text-2xl uppercase tracking-tight">Grow</h3>
                <p className="font-body text-sm">Master a new skill and help someone else unlock their potential.</p>
              </div>
            </div>
          </div>

          {/* Floating stickers */}
          <span className="material-symbols-outlined absolute top-[20%] right-[30%] hidden lg:block text-[#b2f700] pointer-events-none" style={{ fontSize: "64px", fontVariationSettings: "'FILL' 1", transform: "rotate(45deg)" }}>star</span>
          <span className="material-symbols-outlined absolute bottom-[30%] right-[15%] hidden lg:block text-[#ff6eaa] pointer-events-none" style={{ fontSize: "80px", fontVariationSettings: "'FILL' 1", transform: "rotate(-12deg)" }}>favorite</span>
          <span className="material-symbols-outlined absolute top-[50%] left-[20%] hidden lg:block text-[#00d2fd] pointer-events-none" style={{ fontSize: "48px", transform: "rotate(12deg)" }}>auto_awesome</span>
        </div>

        {/* CTA */}
        <div className="mt-16 sm:mt-32 text-center relative z-20 px-4 sm:px-0">
          <div className="inline-block bg-white border-[3px] border-black p-6 sm:p-8 shadow-[8px_8px_0px_0px_#b30065] sm:shadow-[12px_12px_0px_0px_#b30065] max-w-2xl" style={{ transform: "rotate(-1deg)" }}>
            <h2 className="font-headline font-black text-2xl sm:text-4xl uppercase mb-4 sm:mb-6 leading-none">Ready to start the journey?</h2>
            <Link
              href="/auth"
              className="inline-block bg-[#b2f700] text-black border-[3px] border-black px-6 sm:px-10 py-3 sm:py-4 font-headline font-black text-lg sm:text-2xl uppercase tracking-tighter shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all"
            >
              Launch My Profile
            </Link>
          </div>
        </div>
      </section>


      {/* ══════════════════════════════════════════
          CTA — FIND MENTORS
      ══════════════════════════════════════════ */}
      <section className="mx-3 sm:mx-4 md:mx-6 my-12 sm:my-20">
        <div className="bg-[#eee7de] p-5 sm:p-8 md:p-16 border-[3px] border-black relative overflow-hidden notebook-grid shadow-[8px_8px_0px_0px_#b2f700] sm:shadow-[12px_12px_0px_0px_#b2f700]">
          <div className="absolute -top-2 left-1/4 w-32 h-8 bg-[#00d2fd]/60 border-x-2 border-black/10" style={{ transform: "rotate(2deg)" }}></div>
          <div className="absolute -bottom-2 right-1/4 w-40 h-10 bg-[#ff6eaa]/60 border-x-2 border-black/10" style={{ transform: "rotate(-3deg)" }}></div>

          <div className="relative z-20 text-center max-w-3xl mx-auto">
            <h2 className="font-headline text-2xl sm:text-4xl md:text-7xl font-black uppercase tracking-tighter mb-6 sm:mb-8 leading-none">
              Ready to swap<br />
              your <span className="bg-[#b2f700] px-2">superpower?</span>
            </h2>

            <form onSubmit={handleSearch} className="mb-12">
              <div className="relative">
                <span className="absolute -top-4 left-4 sm:left-6 bg-white border-[3px] border-black px-2 sm:px-4 py-1 font-label text-[10px] sm:text-sm font-bold uppercase z-30">
                  What skill do you want to learn?
                </span>
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="relative flex-grow">
                    <input
                      type="text"
                      value={searchSkill}
                      onChange={(e) => setSearchSkill(e.target.value)}
                      className="w-full h-12 sm:h-16 bg-white border-[3px] border-black px-4 sm:px-6 text-base sm:text-xl font-bold focus:outline-none placeholder:text-[#b2aca5] shadow-[4px_4px_0px_0px_#000000]"
                      placeholder="e.g. Pottery, Python, Surfing..."
                    />
                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2" style={{ fontSize: "28px" }}>search</span>
                  </div>
                  <button
                    type="submit"
                    className="h-12 sm:h-16 px-6 sm:px-10 bg-[#b30065] text-white border-[3px] border-black font-headline font-black uppercase text-base sm:text-xl shadow-[4px_4px_0px_0px_#000000] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all"
                  >
                    FIND MENTORS
                  </button>
                </div>
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <span className="font-label text-sm font-bold uppercase opacity-60 flex items-center">Trending:</span>
                {["Coding", "Guitar", "Cooking", "French"].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSearchSkill(tag)}
                    className="px-4 py-1 rounded-full border-[2px] border-black bg-white font-label font-bold text-xs uppercase hover:bg-[#00d2fd] transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════ */}
      <footer className="w-full border-t-[3px] border-black bg-[#fcf5ed] py-8 sm:py-12">
        <div className="flex flex-col md:flex-row justify-between items-center px-4 sm:px-10 gap-8">
          {/* Brand */}
          <div className="flex flex-col items-center md:items-start gap-4">
            <span className="text-[#b2f700] font-black text-2xl font-headline italic bg-black px-2 py-0.5">SEEKHO</span>
            <div className="flex items-center gap-2">
              <span className="font-label text-xs text-[#5f5b55] uppercase">A product of</span>
              <Image src="/seekhofooter.png" alt="Visanet Software Private Limited" width={140} height={48} className="object-contain" />
            </div>
            <p className="font-body text-sm font-medium opacity-80 max-w-xs text-center md:text-left">
              The world&apos;s most chaotic &amp; energetic skill-swapping platform for the digital native.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-col items-center gap-6">
            <div className="flex gap-6">
              <Link href="/app/terms" className="font-label text-sm font-bold uppercase hover:text-[#00d2fd] transition-colors underline underline-offset-4 decoration-2 decoration-[#b30065]">Privacy</Link>
              <Link href="/app/terms" className="font-label text-sm font-bold uppercase hover:text-[#00d2fd] transition-colors underline underline-offset-4 decoration-2 decoration-[#b2f700]">Terms</Link>
              <a href="mailto:support@seekho.app" className="font-label text-sm font-bold uppercase hover:text-[#00d2fd] transition-colors">Support</a>
            </div>
          </div>

          {/* App badges — Coming Soon */}
          <div className="flex flex-col items-center md:items-end gap-4">
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <div className="w-40 h-14 bg-black/80 border-[2px] border-white/20 rounded-xl flex items-center justify-center p-2 relative overflow-hidden">
                <div className="text-white flex items-center gap-2 opacity-60">
                  <span className="material-symbols-outlined">phone_iphone</span>
                  <div className="flex flex-col leading-none">
                    <span className="text-[8px] uppercase">Coming Soon on</span>
                    <span className="text-sm font-bold">App Store</span>
                  </div>
                </div>
                <div className="absolute top-1 right-1 bg-[#ff6eaa] text-black px-1.5 py-0.5 font-label text-[8px] font-bold uppercase border border-black" style={{ transform: "rotate(3deg)" }}>Soon</div>
              </div>
              <div className="w-40 h-14 bg-black/80 border-[2px] border-white/20 rounded-xl flex items-center justify-center p-2 relative overflow-hidden">
                <div className="text-white flex items-center gap-2 opacity-60">
                  <span className="material-symbols-outlined">play_arrow</span>
                  <div className="flex flex-col leading-none">
                    <span className="text-[8px] uppercase">Coming Soon on</span>
                    <span className="text-sm font-bold">Google Play</span>
                  </div>
                </div>
                <div className="absolute top-1 right-1 bg-[#b2f700] text-black px-1.5 py-0.5 font-label text-[8px] font-bold uppercase border border-black" style={{ transform: "rotate(3deg)" }}>Soon</div>
              </div>
            </div>
            <span className="font-body text-xs font-medium opacity-60">© 2024 SEEKHO. Built for the curious.</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
