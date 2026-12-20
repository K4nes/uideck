"use client";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { ArrowUpRight, Filter, Globe } from "reicon-react";
import { cn } from "@/shared/lib/cn";
import { FooterWordmark } from "./footer-wordmark";

const HERO_CATEGORIES = [
  { label: "All", count: 28, active: true },
  { label: "Landing Pages", count: 12, active: false },
  { label: "Animations", count: 9, active: false },
  { label: "Backgrounds", count: 6, active: false },
  { label: "Forms", count: 5, active: false },
  { label: "Dashboards", count: 4, active: false },
] as const;

const HERO_LIBRARIES = [
  {
    name: "Magic UI",
    pricing: "Freemium",
    screenshot: "/images/samples/magic-ui.avif",
  },
  {
    name: "coss ui",
    pricing: "Free",
    screenshot: "/images/samples/coss-ui.avif",
  },
  {
    name: "Aceternity UI",
    pricing: "Freemium",
    screenshot: "/images/samples/aceternity-ui.avif",
  },
  {
    name: "Motion Primitives",
    pricing: "Free",
    screenshot: "/images/samples/motion-primitives.avif",
  },
  {
    name: "Cult UI",
    pricing: "Freemium",
    screenshot: "/images/samples/cult-ui.avif",
  },
  {
    name: "React Bits",
    pricing: "Free",
    screenshot: "/images/samples/react-bits.avif",
  },
] as const;

const FEATURES = [
  {
    value: "capture",
    title: "1-Click Homepage Capture",
    description:
      "Press Alt+S on any library site to grab the real above-the-fold view—never a generic OG logo.",
  },
  {
    value: "tagging",
    title: "Auto Pricing & Stack Tagging",
    description:
      "Reads public docs and nav links to classify Free, Freemium, Paid, and tech stack automatically.",
  },
  {
    value: "collections",
    title: "Visual Collections",
    description:
      "Group libraries across multiple project shelves with clean 3-tile visual covers.",
  },
  {
    value: "public",
    title: "Shareable Public Shelves",
    description:
      "Toggle any collection public to publish a clean read-only /u/handle/slug deck link.",
  },
] as const;

const SHELVES = [
  {
    name: "SaaS Starter",
    isPublic: true,
    count: 4,
    images: [
      "/images/samples/coss-ui.avif",
      "/images/samples/magic-ui.avif",
      "/images/samples/cult-ui.avif",
    ],
  },
  {
    name: "Hero & Shaders",
    isPublic: true,
    count: 4,
    images: [
      "/images/samples/react-bits.avif",
      "/images/samples/aceternity-ui.avif",
      "/images/samples/motion-primitives.avif",
    ],
  },
  {
    name: "Forms & Inputs",
    isPublic: false,
    count: 3,
    images: [
      "/images/samples/motion-primitives.avif",
      "/images/samples/coss-ui.avif",
      "/images/samples/cult-ui.avif",
    ],
  },
] as const;

const PUBLIC_LIBRARIES = [
  {
    name: "React Bits",
    pricing: "Free",
    screenshot: "/images/samples/react-bits.avif",
  },
  {
    name: "Magic UI",
    pricing: "Freemium",
    screenshot: "/images/samples/magic-ui.avif",
  },
  {
    name: "coss ui",
    pricing: "Free",
    screenshot: "/images/samples/coss-ui.avif",
  },
  {
    name: "Cult UI",
    pricing: "Freemium",
    screenshot: "/images/samples/cult-ui.avif",
  },
] as const;

const FOOTER_LINKS = [
  { label: "Privacy", href: "#" },
  { label: "Terms", href: "#" },
] as const;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

function ExtensionPopup({
  className,
  hideHeaderOnMobile = false,
}: {
  className?: string;
  hideHeaderOnMobile?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex w-[308px] flex-col gap-4 rounded-dialog border border-hairline-strong bg-canvas p-5",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between",
          hideHeaderOnMobile && "hidden sm:flex",
        )}
      >
        <span className="text-[18px] font-bold tracking-[-0.02em] text-ink">
          UIDeck
        </span>
        <span className="text-[13px] text-ink-secondary">Alt+S</span>
      </div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-[12px] border border-hairline bg-surface">
        <Image
          src="/images/samples/react-bits.avif"
          alt="React Bits homepage preview"
          fill
          loading="eager"
          sizes="300px"
          className="object-cover object-top"
        />
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[16px] font-semibold text-ink">React Bits</span>
        <span className="text-[13px] text-ink-secondary">reactbits.dev</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-[12px] font-medium text-ink-secondary">
          Collection
        </span>
        <div className="flex h-10 items-center rounded-input border border-hairline bg-tint px-3 text-[14px] text-ink">
          Hero &amp; Shaders
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-[12px] font-medium text-ink-secondary">Note</span>
        <div className="rounded-input border border-hairline bg-tint px-3 py-2.5 text-[13px] leading-[1.45] text-ink">
          Go-to for dark hero shader backgrounds and Split Text reveals.
        </div>
      </div>
      <div className="flex h-10 items-center justify-center rounded-control bg-accent text-[14px] font-medium text-accent-foreground">
        Save
      </div>
    </div>
  );
}

function CaptureStage() {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-dialog border border-hairline-strong bg-canvas">
      <Image
        src="/images/samples/react-bits.avif"
        alt=""
        fill
        loading="eager"
        sizes="(min-width: 1024px) 760px, 100vw"
        className="object-cover object-top opacity-[0.85]"
      />
      <div className="absolute inset-x-4 top-4 flex justify-end sm:inset-x-auto sm:right-6 sm:top-6">
        <ExtensionPopup
          hideHeaderOnMobile
          className="w-[240px] gap-2.5 p-3 sm:w-[300px] sm:gap-4 sm:p-5"
        />
      </div>
    </div>
  );
}

function TaggingStage() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex max-h-full w-full max-w-[464px] flex-col gap-4 rounded-sheet border border-hairline-strong bg-[#18181B] p-6 sm:gap-5 sm:p-7">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-[18px] font-bold tracking-[-0.02em] text-ink">
            React Bits
          </h3>
          <span className="text-[13px] text-ink-secondary">reactbits.dev</span>
        </div>
        <div className="relative aspect-[16/10] shrink-0 overflow-hidden rounded-[14px] border border-hairline bg-surface">
          <Image
            src="/images/samples/react-bits.avif"
            alt="React Bits homepage preview"
            fill
            sizes="464px"
            className="object-cover object-top"
          />
        </div>
        <div className="grid grid-cols-[84px_1fr] gap-x-3 gap-y-3 text-[14px] leading-[1.45]">
          <span className="text-ink-secondary">Pricing</span>
          <span className="text-ink">Free</span>
          <span className="text-ink-secondary">Stack</span>
          <span className="text-ink">Tailwind · Motion · GSAP · WebGL</span>
          <span className="text-ink-secondary">Collection</span>
          <span className="text-ink">Hero &amp; Shaders</span>
          <span className="text-ink-secondary">Note</span>
          <span className="text-ink">
            Go-to for dark hero shader backgrounds and Split Text reveals.
          </span>
        </div>
      </div>
    </div>
  );
}

function ShelvesStage() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="grid w-full max-w-[740px] grid-cols-2 gap-5 sm:gap-6">
        {SHELVES.map((shelf) => (
          <div key={shelf.name} className="flex flex-col gap-2.5">
            <div className="grid aspect-[16/10] grid-cols-[1.45fr_1fr] grid-rows-2 gap-px overflow-hidden rounded-[14px] border border-hairline bg-hairline">
              <div className="relative row-span-2 overflow-hidden bg-surface">
                <Image
                  src={shelf.images[0]}
                  alt=""
                  fill
                  sizes="260px"
                  className="object-cover object-top"
                />
              </div>
              <div className="relative overflow-hidden bg-surface">
                <Image
                  src={shelf.images[1]}
                  alt=""
                  fill
                  sizes="150px"
                  className="object-cover object-top"
                />
              </div>
              <div className="relative overflow-hidden bg-surface">
                <Image
                  src={shelf.images[2]}
                  alt=""
                  fill
                  sizes="150px"
                  className="object-cover object-top"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-[14px]">
              <span className="truncate font-medium text-ink">
                {shelf.name}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-secondary tabular-nums">
                {shelf.isPublic ? (
                  <Globe size={14} aria-hidden="true" />
                ) : null}
                {shelf.count}
              </span>
            </div>
          </div>
        ))}
        <div className="flex aspect-[16/10] w-full items-center justify-center self-start rounded-[14px] border border-dashed border-hairline-strong text-[14px] font-medium text-ink-secondary">
          + New Collection
        </div>
      </div>
    </div>
  );
}

function PublicShelfStage() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="flex w-full max-w-[700px] flex-col gap-6 rounded-dialog border border-hairline-strong bg-[#18181B] p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h3 className="text-[22px] font-bold tracking-[-0.03em] text-ink sm:text-[24px]">
              SaaS Starter
            </h3>
            <span className="text-[13px] text-ink-secondary">kanes</span>
          </div>
          <span className="rounded-control border border-hairline bg-surface px-2.5 py-1 font-mono text-[12px] text-ink-secondary">
            uideck.app/u/kanes/saas-starter
          </span>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-5">
          {PUBLIC_LIBRARIES.map((library) => (
            <div key={library.name} className="flex flex-col gap-2.5">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] border border-hairline bg-surface">
                <Image
                  src={library.screenshot}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 310px, 45vw"
                  className="object-cover object-top"
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[14px]">
                <span className="font-medium text-ink">{library.name}</span>
                <span className="text-ink-secondary">{library.pricing}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const STAGES: Record<
  (typeof FEATURES)[number]["value"],
  ComponentType
> = {
  capture: CaptureStage,
  tagging: TaggingStage,
  collections: ShelvesStage,
  public: PublicShelfStage,
};

function FeatureScrollShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const lineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    let rafId = 0;

    const applyLineProgress = (idx: number, stepProgress: number) => {
      for (let i = 0; i < FEATURES.length; i += 1) {
        const line = lineRefs.current[i];
        if (!line) continue;
        line.style.transform =
          i === idx ? `scaleX(${Math.max(0.06, stepProgress)})` : "scaleX(0)";
      }
    };

    const syncScroll = () => {
      rafId = 0;
      const section = sectionRef.current;
      if (!section) return;

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const isDesktop = window.innerWidth >= 1024;

      if (!isDesktop || reducedMotion) {
        applyLineProgress(activeIndexRef.current, 1);
        return;
      }

      const rect = section.getBoundingClientRect();
      const stickyHeight = Math.max(1, window.innerHeight - 80);
      const scrollable = Math.max(1, rect.height - stickyHeight);
      const scrolled = -(rect.top - 80);
      const progress = Math.min(1, Math.max(0, scrolled / scrollable));
      const scaled = progress * FEATURES.length;
      const nextIdx = Math.min(FEATURES.length - 1, Math.floor(scaled));
      const stepProgress =
        nextIdx === FEATURES.length - 1 && progress >= 0.999
          ? 1
          : Math.min(1, Math.max(0, scaled - nextIdx));

      applyLineProgress(nextIdx, stepProgress);

      if (nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
      }
    };

    const scheduleSync = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(syncScroll);
    };

    syncScroll();
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
    };
  }, []);

  function handleTabChange(nextValue: string | null) {
    if (!nextValue) return;
    const idx = FEATURES.findIndex((f) => f.value === nextValue);
    if (idx === -1) return;

    activeIndexRef.current = idx;
    setActiveIndex(idx);

    const section = sectionRef.current;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!section || window.innerWidth < 1024 || reducedMotion) {
      for (let i = 0; i < FEATURES.length; i += 1) {
        const line = lineRefs.current[i];
        if (line) line.style.transform = i === idx ? "scaleX(1)" : "scaleX(0)";
      }
      return;
    }

    const rect = section.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top - 80;
    const stickyHeight = Math.max(1, window.innerHeight - 80);
    const scrollable = Math.max(1, rect.height - stickyHeight);
    const targetScroll =
      sectionTop + ((idx + 0.12) / FEATURES.length) * scrollable;

    window.scrollTo({ top: targetScroll, behavior: "smooth" });
  }

  const activeFeature = FEATURES[activeIndex] ?? FEATURES[0];

  return (
    <section
      id="features"
      ref={sectionRef}
      className="mx-auto mt-36 max-w-[1344px] px-6 md:px-12 lg:h-[300vh]"
    >
      <div className="lg:sticky lg:top-20 lg:flex lg:h-[calc(100dvh-80px)] lg:items-center">
        <Tabs
          value={activeFeature.value}
          onValueChange={handleTabChange}
          orientation="vertical"
          className="grid w-full items-center gap-12 lg:grid-cols-[1fr_360px] lg:gap-16"
        >
          <TabsList
            aria-label="UIDeck features"
            className="order-1 flex flex-col border-0 [border-inline-end-width:0px] lg:order-2 lg:col-start-2 lg:row-start-1"
          >
            {FEATURES.map((feature, index) => (
              <TabsTab
                key={feature.value}
                value={feature.value}
                className={cn(
                  "group relative m-0 flex h-auto w-full flex-col items-start rounded-none border-0 border-b border-hairline bg-transparent px-0 py-5 text-left text-inherit cursor-pointer",
                  focusRing,
                )}
              >
                <span className="text-[16px] font-semibold leading-[22px] tracking-[-0.015em] text-[#6C6C72] transition-colors duration-200 group-hover:text-ink/80 group-data-selected:text-ink">
                  {feature.title}
                </span>
                <span className="grid w-full grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-300 ease-out group-data-selected:grid-rows-[1fr] group-data-selected:opacity-100 motion-reduce:transition-none">
                  <span className="min-h-0 overflow-hidden">
                    <span className="block max-w-[344px] pt-2 text-[14px] font-normal leading-[1.55] text-ink-secondary">
                      {feature.description}
                    </span>
                  </span>
                </span>
                <span
                  ref={(el) => {
                    lineRefs.current[index] = el;
                  }}
                  aria-hidden="true"
                  style={{
                    transform: index === 0 ? "scaleX(0.08)" : "scaleX(0)",
                  }}
                  className="pointer-events-none absolute inset-x-0 -bottom-px h-[1.5px] origin-left bg-accent opacity-0 transition-opacity duration-200 will-change-transform group-data-selected:opacity-100"
                />
              </TabsTab>
            ))}
          </TabsList>

          <div className="relative order-2 grid h-[460px] sm:h-[540px] lg:order-1 lg:col-start-1 lg:row-start-1 lg:h-[584px]">
            {FEATURES.map((feature) => {
              const Stage = STAGES[feature.value];
              return (
                <TabsPanel
                  key={feature.value}
                  value={feature.value}
                  className="col-start-1 row-start-1 h-full w-full p-0 transition-[opacity,transform] duration-300 ease-out data-starting-style:translate-y-2 data-starting-style:opacity-0 data-ending-style:-translate-y-1 data-ending-style:opacity-0 motion-reduce:transition-none"
                >
                  <Stage />
                </TabsPanel>
              );
            })}
          </div>
        </Tabs>
      </div>
    </section>
  );
}

export function LandingPage() {
  const heroCtaRef = useRef<HTMLDivElement>(null);
  const [showHeaderCta, setShowHeaderCta] = useState(false);

  useEffect(() => {
    const target = heroCtaRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowHeaderCta(
          !entry.isIntersecting && entry.boundingClientRect.bottom <= 80,
        );
      },
      { rootMargin: "-80px 0px 0px 0px", threshold: 0 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-30 h-20 bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-20 max-w-[1344px] items-center justify-between px-6 md:px-12">
          <Link
            href="/"
            className={cn(
              "rounded-control text-[18px] font-bold tracking-[-0.02em] text-ink",
              focusRing,
            )}
          >
            UIDeck
          </Link>
          <div className="flex items-center gap-5">
            <Link
              href="/login"
              tabIndex={showHeaderCta ? 0 : -1}
              aria-hidden={!showHeaderCta}
              className={cn(
                "inline-flex h-9 items-center rounded-control bg-accent px-4 text-[14px] font-medium text-accent-foreground transition-[opacity,translate,background-color] duration-200 hover:bg-accent/90 motion-reduce:transition-none",
                focusRing,
                showHeaderCta
                  ? "translate-y-0 opacity-100"
                  : "pointer-events-none -translate-y-1 opacity-0",
              )}
            >
              Start your deck
            </Link>
            <Link
              href="/login"
              className={cn(
                "rounded-control text-[14px] font-medium text-ink-secondary transition-colors hover:text-ink",
                focusRing,
              )}
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-[1344px] px-6 pt-16 md:px-12">
          <h1 className="max-w-[920px] text-[40px] font-bold leading-[1.06] tracking-[-0.04em] sm:text-[52px] lg:text-[60px]">
            <span className="block text-ink">Every UI library you find.</span>{" "}
            <span className="block text-ink-secondary">
              Clipped in one click, kept visual forever.
            </span>
          </h1>
          <div
            ref={heroCtaRef}
            className="mt-8 flex flex-wrap items-center gap-7"
          >
            <Link
              href="/login"
              className={cn(
                "inline-flex h-11 items-center rounded-input bg-accent px-6 text-[16px] font-medium text-accent-foreground transition-colors hover:bg-accent/90",
                focusRing,
              )}
            >
              Start your deck
            </Link>
            <Link
              href="/vault"
              className={cn(
                "inline-flex h-11 items-center gap-1.5 rounded-control text-[16px] font-medium text-ink-secondary transition-colors hover:text-ink",
                focusRing,
              )}
            >
              <span>Add Chrome Extension</span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>

          <div className="relative mt-14">
            <div className="max-w-[1184px] rounded-dialog border border-hairline-strong bg-canvas p-6 lg:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  {HERO_CATEGORIES.map((category) => (
                    <span
                      key={category.label}
                      className="inline-flex items-baseline gap-1.5 text-[14px]"
                    >
                      <span
                        className={
                          category.active
                            ? "font-medium text-ink"
                            : "text-ink-secondary"
                        }
                      >
                        {category.label}
                      </span>
                      <span
                        className={cn(
                          "tabular-nums",
                          category.active
                            ? "text-accent"
                            : "text-ink-secondary",
                        )}
                      >
                        {category.count}
                      </span>
                    </span>
                  ))}
                </div>
                <span className="inline-flex h-9 shrink-0 items-center gap-2 rounded-control border border-hairline-strong bg-tint px-3.5 text-[14px] font-medium text-ink">
                  <Filter size={16} aria-hidden="true" />
                  <span>Filter</span>
                </span>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
                {HERO_LIBRARIES.map((library) => (
                  <figure key={library.name} className="group">
                    <div className="relative aspect-[16/10] overflow-hidden rounded-[14px] border border-hairline bg-surface">
                      <Image
                        src={library.screenshot}
                        alt={`${library.name} homepage preview`}
                        fill
                        loading="eager"
                        sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                        className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline-strong bg-canvas/90 px-3 text-[13px] font-medium text-ink opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100 motion-reduce:transition-none"
                      >
                        <span>Open</span>
                        <ArrowUpRight size={14} />
                      </span>
                    </div>
                    <figcaption className="mt-3 flex items-center justify-between gap-3 text-[14px]">
                      <span className="font-medium text-ink">
                        {library.name}
                      </span>
                      <span className="text-ink-secondary">
                        {library.pricing}
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>

            <ExtensionPopup className="absolute bottom-0 right-0 z-10 hidden lg:flex" />
          </div>
        </section>

        <FeatureScrollShowcase />

        <section className="mx-auto mt-36 flex max-w-[1344px] flex-col items-center gap-9 px-6 text-center md:px-12">
          <h2 className="max-w-[760px] text-[36px] font-bold leading-[1.08] tracking-[-0.035em] sm:text-[48px] lg:text-[56px]">
            <span className="block text-ink">Stop losing UI libraries</span>{" "}
            <span className="block text-ink-secondary">
              in browser bookmarks.
            </span>
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-7">
            <Link
              href="/login"
              className={cn(
                "inline-flex h-12 items-center rounded-input bg-accent px-7 text-[16px] font-medium text-accent-foreground transition-colors hover:bg-accent/90",
                focusRing,
              )}
            >
              Start your deck
            </Link>
            <Link
              href="/vault"
              className={cn(
                "inline-flex h-12 items-center gap-1.5 rounded-control text-[16px] font-medium text-ink-secondary transition-colors hover:text-ink",
                focusRing,
              )}
            >
              <span>Open Vault</span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="mt-36">
        <div className="mx-auto flex max-w-[1344px] flex-wrap items-center justify-between gap-4 border-t border-hairline px-6 pt-6 text-[14px] text-ink-secondary md:px-12">
          <span>© 2026 UIDeck</span>
          <div className="flex flex-wrap items-center gap-6">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className={cn(
                  "rounded-control transition-colors hover:text-ink",
                  focusRing,
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="mt-6 w-full overflow-hidden leading-none">
          <FooterWordmark />
        </div>
      </footer>
    </div>
  );
}
