"use client";

import {
  animate,
  AnimatePresence,
  motion,
  MotionConfig,
  MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  Variants,
} from "framer-motion";
import {
  Fragment,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import {
  FaGithub,
  FaGraduationCap,
  FaLinkedin,
  FaFileDownload,
  FaInstagram,
} from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import {
  FiArrowDown,
  FiArrowUp,
  FiArrowUpRight,
  FiBookOpen,
  FiBox,
  FiBriefcase,
  FiCheck,
  FiCopy,
  FiCloud,
  FiCode,
  FiDatabase,
  FiLayout,
  FiMenu,
  FiMoon,
  FiSend,
  FiServer,
  FiSun,
  FiX,
  FiZap,
} from "react-icons/fi";
import {
  SiExpo,
  SiExpress,
  SiGithub,
  SiGnubash,
  SiMongodb,
  SiMysql,
  SiNextdotjs,
  SiNx,
  SiNodedotjs,
  SiPostgresql,
  SiPostman,
  SiPrisma,
  SiReact,
  SiReactquery,
  SiReacthookform,
  SiReactrouter,
  SiShadcnui,
  SiSocketdotio,
  SiTailwindcss,
  SiTurborepo,
  SiTypescript,
  SiZod,
} from "react-icons/si";
import type { IconType } from "react-icons";
import { DM_Sans, Instrument_Serif } from "next/font/google";

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-display",
});
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body" });

/* ---------- Motion variants ----------
   `transitionEnd` clears what an animation leaves behind: a leftover 3D transform or `blur(0px)` keeps the
   element on its own GPU layer for good, and dozens of those make scrolling stutter. */
const fadeInUp: Variants = {
  hidden: {
    opacity: 0,
    y: 40,
    rotateX: -45,
    filter: "blur(6px)",
    transformPerspective: 900,
  },
  visible: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    filter: "blur(0px)",
    transformPerspective: 900,
    transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
    transitionEnd: { transformPerspective: 0, filter: "none" },
  },
};

const flipCell: Variants = {
  hidden: { opacity: 0, rotateY: -80, transformPerspective: 800 },
  visible: {
    opacity: 1,
    rotateY: 0,
    transformPerspective: 800,
    transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
    transitionEnd: { transformPerspective: 0 },
  },
};

/* Skill tiles: dealt face-down, then flipped up one after another */
const tileDeal: Variants = {
  hidden: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
  visible: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } },
};

/* Each pose is one `transform` string so the browser can run the flip itself instead of in JavaScript. */
const tilePose = (y: number, rotateX: number, rotateY: number, scale: number) =>
  `perspective(800px) translateY(${y}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(${scale})`;

const tileFlip: Variants = {
  hidden: { opacity: 0, transform: tilePose(14, 0, -95, 0.9) },
  visible: {
    opacity: 1,
    transform: tilePose(0, 0, 0, 1),
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

const tileFade: Variants = { hidden: { opacity: 0 }, visible: { opacity: 1 } };

const stagger: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

/* ---------- Theme persistence ---------- */
const themeStorageKey = "portfolio-theme";
const themeChangeEvent = "portfolio-theme-change";

function subscribeToTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(themeChangeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(themeChangeEvent, callback);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  return window.localStorage.getItem(themeStorageKey) === "light"
    ? "light"
    : "dark";
}

function getServerThemeSnapshot(): "dark" | "light" {
  return "dark";
}

/* ---------- Scroll spy ---------- */
const sectionIds = ["me", "skills", "experience", "projects", "contact"];

function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState(ids[0]);

  useEffect(() => {
    const sections = ids.map((id) => document.getElementById(id)).filter((el) => el !== null);
    const update = () => {
      const line = window.innerHeight * 0.4 + 1;
      const passed = sections.filter((el) => el.getBoundingClientRect().top <= line);
      setActive(passed.at(-1)?.id ?? ids[0]);
    };
    // Runs only when a section crosses the line 40% down the screen, not on every scroll frame.
    const line = new IntersectionObserver(update, { rootMargin: "-40% 0px -60% 0px" });
    sections.forEach((el) => line.observe(el));
    return () => line.disconnect();
  }, [ids]);

  return active;
}

/* ---------- Tracks whether the page has scrolled past the top ---------- */
function useScrolled(threshold = 16) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  return scrolled;
}

/* ---------- Normalized (-0.5..0.5) pointer position, for 3D parallax layers ---------- */
function useParallax() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    // On phones and tablets the hero leans with the device instead. Browsers that need a permission
    // prompt for motion sensors (iOS) simply never fire the event, so the hero stays still there.
    const handleTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      const clamp = (v: number) => Math.max(-0.5, Math.min(0.5, v));
      mx.set(clamp(e.gamma / 50));
      my.set(clamp((e.beta - 45) / 50));
    };
    const touch = !window.matchMedia("(pointer: fine)").matches;
    window.addEventListener("mousemove", handleMove);
    if (touch) window.addEventListener("deviceorientation", handleTilt);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("deviceorientation", handleTilt);
    };
  }, [mx, my]);

  return { mx, my };
}

/* Pauses endless decorative animations (`.loop` in globals.css) while they are off screen. */
function usePauseOffscreenLoops() {
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.target.classList.toggle("loop-paused", !e.isIntersecting)),
      { rootMargin: "120px" },
    );
    document.querySelectorAll(".loop").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);
}

/* True on mouse/trackpad devices. Touch devices get scroll- or tilt-driven versions of hover effects. */
function useFinePointer() {
  return useSyncExternalStore(
    (callback) => {
      const mql = window.matchMedia("(pointer: fine)");
      mql.addEventListener("change", callback);
      return () => mql.removeEventListener("change", callback);
    },
    () => window.matchMedia("(pointer: fine)").matches,
    () => true,
  );
}

/* True on touch devices whose browser can tie an animation to the scroll by itself (the `touch-*` classes in
   globals.css). Phones scroll on a separate thread, so anything JavaScript moves along with the page arrives a
   frame or two late and looks jerky. Everywhere else, ScrollLink below does the same job. */
const nativeScrollQueries = ["(pointer: fine)", "(prefers-reduced-motion: reduce)"];
function useNativeScroll() {
  return useSyncExternalStore(
    (callback) => {
      const lists = nativeScrollQueries.map((q) => window.matchMedia(q));
      lists.forEach((l) => l.addEventListener("change", callback));
      return () => lists.forEach((l) => l.removeEventListener("change", callback));
    },
    () =>
      nativeScrollQueries.every((q) => !window.matchMedia(q).matches) &&
      CSS.supports("animation-timeline", "view()"),
    () => false,
  );
}

type ScrollOffset = NonNullable<Parameters<typeof useScroll>[0]>["offset"];

/* Feeds scroll progress into `to` while mounted, and puts it back to `rest` when removed. */
function ScrollLink({
  target,
  offset,
  to,
  rest = 1,
}: {
  target?: RefObject<HTMLElement | null>;
  offset?: ScrollOffset;
  to: MotionValue<number>;
  rest?: number;
}) {
  const { scrollYProgress } = useScroll(target ? { target, offset } : undefined);
  useMotionValueEvent(scrollYProgress, "change", (p) => to.set(p));
  useEffect(() => {
    to.set(scrollYProgress.get());
    return () => to.set(rest);
  }, [scrollYProgress, to, rest]);
  return null;
}

/* ---------- Scroll progress bar ---------- */
function ScrollProgressBar() {
  const native = useNativeScroll();
  const progress = useMotionValue(0);
  const scaleX = useSpring(progress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <>
      {!native && <ScrollLink to={progress} rest={0} />}
      <motion.div
        className={`fixed top-0 left-0 right-0 h-[2px] origin-left z-[60] bg-[var(--accent)] ${native ? "touch-progress" : ""}`}
        style={{ scaleX }}
      />
    </>
  );
}

const navLabels: Record<string, string> = {
  me: "Intro",
  skills: "Skills",
  experience: "Experience",
  projects: "Work",
  contact: "Contact",
};


/* ---------- Shaped edge that paints the next section's color up into the current one ---------- */
type DividerVariant = "waves" | "peaks" | "curve" | "mountains";

type DividerLayer = { edge: string; x0: number; x1: number; opacity: number; drift?: number };

function ridgeLayer(points: [number, number][], opacity: number): DividerLayer {
  return {
    edge: `M${points.map(([x, y]) => `${x},${y}`).join(" L")}`,
    x0: points[0][0],
    x1: points[points.length - 1][0],
    opacity,
  };
}

const dividerLayers: Record<DividerVariant, DividerLayer[]> = {
  waves: [
    { edge: "M-200,70 C40,30 240,110 480,70 C720,30 920,110 1160,70 C1400,30 1600,110 1840,70", x0: -200, x1: 1840, opacity: 0.35, drift: 120 },
    { edge: "M0,100 C240,70 480,128 720,96 C960,64 1200,124 1440,92", x0: 0, x1: 1440, opacity: 1 },
  ],
  peaks: [
    ridgeLayer([[0, 95], [110, 50], [210, 92], [330, 35], [450, 88], [560, 55], [690, 100], [800, 40], [930, 92], [1050, 30], [1180, 86], [1300, 52], [1440, 80]], 0.35),
    ridgeLayer([[0, 118], [140, 82], [260, 116], [400, 74], [540, 114], [680, 86], [820, 120], [960, 76], [1100, 116], [1240, 84], [1380, 118], [1440, 100]], 1),
  ],
  curve: [
    { edge: "M0,80 Q720,-20 1440,80", x0: 0, x1: 1440, opacity: 0.35 },
    { edge: "M0,110 Q720,30 1440,110", x0: 0, x1: 1440, opacity: 1 },
  ],
  mountains: [
    ridgeLayer([[0, 100], [160, 45], [300, 92], [470, 25], [640, 88], [800, 40], [960, 96], [1130, 20], [1290, 82], [1440, 50]], 0.35),
    ridgeLayer([[0, 122], [130, 84], [260, 116], [420, 70], [580, 114], [730, 80], [900, 120], [1060, 74], [1220, 114], [1340, 88], [1440, 106]], 1),
  ],
};

function ShapeDivider({
  variant,
  fill,
}: {
  variant: DividerVariant;
  fill: string;
}) {
  const layers = dividerLayers[variant];

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-16 sm:h-24 md:h-32 overflow-hidden"
    >
      <svg
        viewBox="0 0 1440 140"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        {layers.map((layer, i) => {
          const d = `${layer.edge} L${layer.x1},140 L${layer.x0},140 Z`;
          return layer.drift ? (
            <path
              key={i}
              d={d}
              className="loop loop-drift"
              style={{ fill, opacity: layer.opacity, ["--drift" as never]: `${layer.drift}px` }}
            />
          ) : (
            <path key={i} d={d} style={{ fill, opacity: layer.opacity }} />
          );
        })}
      </svg>
    </div>
  );
}



/* ---------- Flat, poster-style Himalaya ridges with snow caps, drifting on scroll and cursor ---------- */
type Pt = [number, number];

function snowCap(peak: Pt, left: Pt, right: Pt, t = 0.3) {
  const lerp = (a: Pt, b: Pt, k: number): Pt => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
  ];
  const a = lerp(peak, left, t);
  const b = lerp(peak, right, t);
  const j1 = lerp(b, a, 0.25);
  const j2 = lerp(b, a, 0.5);
  const j3 = lerp(b, a, 0.75);
  return `M${a[0]},${a[1]} L${peak[0]},${peak[1]} L${b[0]},${b[1]} L${j1[0]},${j1[1] - 9} L${j2[0]},${j2[1] + 4} L${j3[0]},${j3[1] - 7} Z`;
}

const FAR_RIDGE: Pt[] = [
  [-80, 215], [60, 150], [170, 190], [330, 105], [480, 175], [600, 120], [720, 150], [880, 30], [1030, 150], [1150, 80], [1290, 165], [1420, 70], [1520, 180],
];
const MID_RIDGE: Pt[] = [
  [-80, 240], [80, 175], [220, 228], [390, 150], [540, 222], [680, 168], [830, 236], [990, 158], [1140, 228], [1280, 172], [1520, 230],
];
const FRONT_RIDGE: Pt[] = [
  [0, 288], [140, 258], [300, 284], [470, 248], [640, 280], [820, 252], [1000, 286], [1170, 255], [1320, 280], [1440, 262],
];

function ridgeFill(points: Pt[]) {
  return `M${points[0][0]},320 ${points.map(([x, y]) => `L${x},${y}`).join(" ")} L${points[points.length - 1][0]},320 Z`;
}

function HeroSun() {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 800], [0, 180]);
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute z-0 right-[-10%] sm:right-[4%] bottom-[4%] sm:bottom-[18%] w-[48vw] sm:w-[min(34vw,440px)] aspect-square"
      style={{ y }}
    >
      <motion.div
        className="w-full h-full rounded-full"
        style={{ background: "var(--sun)" }}
        initial={{ y: 260, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: INTRO_DELAY + 0.15, duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
      />
    </motion.div>
  );
}

function HeroMountains({
  mx,
  nextBg,
}: {
  mx: MotionValue<number>;
  nextBg: string;
}) {
  const { scrollY } = useScroll();
  const farY = useTransform(scrollY, [0, 800], [0, 120]);
  const midY = useTransform(scrollY, [0, 800], [0, 60]);
  const farX = useSpring(useTransform(mx, (v) => v * -40), { stiffness: 40, damping: 20 });
  const midX = useSpring(useTransform(mx, (v) => v * -20), { stiffness: 40, damping: 20 });

  const farPeaks = FAR_RIDGE.map((p, i) => ({ p, i })).filter(
    ({ p, i }) => i > 0 && i < FAR_RIDGE.length - 1 && p[1] < 110,
  );
  const midPeaks = MID_RIDGE.map((p, i) => ({ p, i })).filter(
    ({ p, i }) => i > 0 && i < MID_RIDGE.length - 1 && p[1] < 160,
  );

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-[190px] sm:h-[250px] lg:h-[300px]"
    >
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
      >
        <motion.g style={{ x: farX, y: farY }}>
          <path d={ridgeFill(FAR_RIDGE)} style={{ fill: "var(--mtn-far)" }} />
          {farPeaks.map(({ p, i }) => (
            <path
              key={i}
              d={snowCap(p, FAR_RIDGE[i - 1], FAR_RIDGE[i + 1])}
              style={{ fill: "var(--snow)" }}
            />
          ))}
        </motion.g>

        <motion.g style={{ x: midX, y: midY }}>
          <path d={ridgeFill(MID_RIDGE)} style={{ fill: "var(--mtn-mid)" }} />
          {midPeaks.map(({ p, i }) => (
            <path
              key={i}
              d={snowCap(p, MID_RIDGE[i - 1], MID_RIDGE[i + 1], 0.22)}
              style={{ fill: "var(--snow)", opacity: 0.9 }}
            />
          ))}
        </motion.g>

        <path d={ridgeFill(FRONT_RIDGE)} style={{ fill: nextBg }} />
      </svg>
    </div>
  );
}

/* ---------- Headline whose letters flip up in 3D one by one and hop on hover ---------- */
function SplitText3D({
  text,
  delay = 0,
  className = "",
}: {
  text: string;
  delay?: number;
  className?: string;
}) {
  const words = text.split(" ");
  let charIndex = 0;

  return (
    <span className={className}>
      {words.map((word, w) => (
        <Fragment key={w}>
          {w > 0 && " "}
          <span
            className="inline-block whitespace-nowrap"
            style={{ perspective: 600 }}
          >
            {word.split("").map((char) => {
              const i = charIndex++;
              return (
                <motion.span
                  key={i}
                  className="inline-block will-change-transform"
                  style={{ transformOrigin: "50% 100%" }}
                  initial={{ opacity: 0, rotateX: -95, y: 50 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  transition={{
                    delay: delay + i * 0.03,
                    duration: 0.9,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={{
                    y: -10,
                    rotate: -6,
                    transition: { type: "spring", stiffness: 400, damping: 12 },
                  }}
                >
                  {char}
                </motion.span>
              );
            })}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

/* ---------- Spinning circular seal that tilts toward the cursor ---------- */
function RotatingSeal({
  mx,
  my,
}: {
  mx: MotionValue<number>;
  my: MotionValue<number>;
}) {
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [22, -22]), {
    stiffness: 80,
    damping: 18,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-22, 22]), {
    stiffness: 80,
    damping: 18,
  });

  return (
    <motion.div
      className="relative w-40 h-40 xl:w-44 xl:h-44"
      style={{ rotateX, rotateY, transformPerspective: 600 }}
      initial={{ scale: 0, rotate: -120 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ delay: INTRO_DELAY + 1.3, type: "spring", stiffness: 110, damping: 14 }}
    >
      <svg
        viewBox="0 0 200 200"
        className="loop loop-spin absolute inset-0 w-full h-full"
        style={{ animationDuration: "24s" }}
      >
        <defs>
          <path
            id="seal-circle"
            d="M100,100 m-76,0 a76,76 0 1,1 152,0 a76,76 0 1,1 -152,0"
          />
        </defs>
        <text
          style={{
            fill: "var(--text)",
            fontSize: 14,
            letterSpacing: 3.4,
            textTransform: "uppercase",
            fontFamily: "var(--font-body)",
          }}
        >
          <textPath href="#seal-circle">
            Fullstack dev · Nepal · Open to work ·
          </textPath>
        </text>
      </svg>
      <span className="absolute inset-[31%] rounded-full grid place-items-center bg-[var(--accent)] text-white text-xl transition-transform duration-300 group-hover:scale-110">
        <FiArrowDown />
      </span>
    </motion.div>
  );
}

/* ---------- Subtle film-grain texture for depth ---------- */
/* Film grain. Drawn once as a small tiled image rather than a live full-screen SVG filter, and only
   blended on mouse devices: a fixed blend layer makes phones re-composite the whole screen on scroll. */
const NOISE_TILE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

function NoiseOverlay() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[2] opacity-[0.035] [@media(pointer:fine)]:opacity-[0.07] [@media(pointer:fine)]:mix-blend-overlay"
      style={{ backgroundImage: NOISE_TILE, backgroundSize: "180px 180px" }}
    />
  );
}





/* ---------- Magnetic hover wrapper for primary CTAs ---------- */
type MagneticProps = React.ComponentPropsWithoutRef<typeof motion.a> & {
  strength?: number;
};

function Magnetic({
  children,
  className,
  strength = 16,
  ...rest
}: MagneticProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 15, mass: 0.2 });
  const sy = useSpring(y, { stiffness: 200, damping: 15, mass: 0.2 });
  const rotateX = useTransform(sy, [-strength, strength], [10, -10]);
  const rotateY = useTransform(sx, [-strength, strength], [-10, 10]);

  const handleMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    x.set((e.clientX - rect.left - rect.width / 2) / strength);
    y.set((e.clientY - rect.top - rect.height / 2) / strength);
  };

  const handleLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.a
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ x: sx, y: sy, rotateX, rotateY, transformPerspective: 400 }}
      className={className}
      {...rest}
    >
      {children}
    </motion.a>
  );
}

/* ---------- Card with a mouse-tracked spotlight glow ---------- */
type AccentTint = "accent" | "accent-2" | "accent-3";

type SpotlightCardProps = React.ComponentProps<typeof motion.div> & {
  children?: React.ReactNode;
  tint?: AccentTint;
};

function SpotlightCard({
  className = "",
  children,
  tint = "accent",
  style,
  ...rest
}: SpotlightCardProps) {
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const tiltX = useSpring(rotateX, { stiffness: 160, damping: 16, mass: 0.4 });
  const tiltY = useSpring(rotateY, { stiffness: 160, damping: 16, mass: 0.4 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
    rotateY.set(((e.clientX - rect.left) / rect.width - 0.5) * 10);
    rotateX.set(((e.clientY - rect.top) / rect.height - 0.5) * -10);
  };

  const handleLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`spotlight-card ${className}`}
      style={{
        ...style,
        ["--accent-soft" as never]: `var(--${tint}-soft)`,
        rotateX: tiltX,
        rotateY: tiltY,
        transformPerspective: 900,
      }}
      {...rest}
    >
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/* ---------- Infinite scrolling row of tech marks ---------- */
function TechMarquee({
  items,
}: {
  items: { name: string; icon: IconType; color: string }[];
}) {
  const loop = [...items, ...items];
  return (
    <div
      className="relative mt-12 md:mt-14 overflow-hidden"
      style={{
        maskImage:
          "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
      }}
    >
      <div className="flex w-max gap-12 loop animate-marquee">
        {loop.map((t, i) => (
          <div
            key={`${t.name}-${i}`}
            className="flex items-center gap-2.5 whitespace-nowrap text-sm text-[var(--text-muted)]"
          >
            <t.icon size={16} />
            {t.name}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Deck behaviour: cards sit in a pile; scrolling throws the top card away to reveal the next ----------
   Scroll only decides WHICH card is on top; the cards then spring to that resting pose on their own.
   Mapping card poses straight to scroll left a card frozen half-thrown whenever scrolling stopped mid-swap. */
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Which card is on top for a given scroll progress: each card owns an equal slice of the scroll. */
function deckIndex(p: number, total: number) {
  return Math.min(total - 1, Math.max(0, Math.floor(p * total)));
}

type DeckPose = {
  y: number;
  scale: number;
  rotateX: number;
  rotate: number;
  opacity: number;
  shade: number;
};

/** Pose of card `index` when the deck sits at `pos` (0 = first card on top; fractional while animating). */
function deckPose(pos: number, index: number): DeckPose {
  const rel = index - pos;
  if (rel >= 0) {
    const depth = Math.min(rel, 2.5);
    return {
      y: depth * 18,
      scale: 1 - depth * 0.05,
      rotateX: 0,
      rotate: 0,
      opacity: rel > 2.4 ? 0 : 1,
      shade: depth * 0.2,
    };
  }
  const t = Math.min(1, -rel);
  return {
    y: -t * 720,
    scale: 1 + t * 0.04,
    rotateX: t * 30,
    rotate: -t * 8,
    opacity: t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45,
    shade: 0,
  };
}

/* ---------- One card in the Skills deck: a paper card with a bold color panel ---------- */
const PAPER = "#f4eee3";
const INK = "#17130f";

/* Slowly turning rings on the color panel — dashed differently per category */
function PanelRings({ index, color }: { index: number; color: string }) {
  const dashes = ["0", "2 10", "18 8"][index % 3];
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 200"
      className="loop loop-spin absolute -right-16 -top-16 w-56 h-56 md:w-80 md:h-80"
      style={{ animationDuration: "70s", animationDirection: index % 2 ? "reverse" : "normal" }}
    >
      {[30, 50, 70, 90].map((r, i) => (
        <circle
          key={r}
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={i === 1 ? 1.6 : 1}
          strokeDasharray={dashes}
          strokeLinecap="round"
          opacity={0.32 - i * 0.05}
        />
      ))}
      <circle cx="100" cy="10" r="4" fill={color} opacity="0.6" />
    </svg>
  );
}

function SkillStackCard({
  skill,
  next,
  index,
  total,
  pos,
}: {
  skill: SkillCategory;
  next?: SkillCategory;
  index: number;
  total: number;
  pos: MotionValue<number>;
}) {
  const y = useTransform(pos, (v) => deckPose(v, index).y);
  const scale = useTransform(pos, (v) => deckPose(v, index).scale);
  const rotateX = useTransform(pos, (v) => deckPose(v, index).rotateX);
  const rotate = useTransform(pos, (v) => deckPose(v, index).rotate);
  const opacity = useTransform(pos, (v) => deckPose(v, index).opacity);
  // Waiting cards are darkened by a shade on top. A CSS filter here would redraw the whole card every frame.
  const shade = useTransform(pos, (v) => deckPose(v, index).shade);
  // Cards that can't be seen are hidden outright, which also pauses the animations inside them.
  const visibility = useTransform(opacity, (v) => (v > 0 ? "visible" : "hidden"));
  // Tiles stay face-down while the card waits in the pile, and flip up once it is on top.
  const cardRef = useRef<HTMLDivElement>(null);
  const inView = useInView(cardRef, { amount: 0.3 });
  const [dealt, setDealt] = useState(index === 0);
  const reduce = useReducedMotion();
  useMotionValueEvent(pos, "change", (v) => {
    setDealt(Math.round(v) >= index);
    // Set on the element directly: re-rendering the whole card halfway through a swap drops frames.
    cardRef.current?.classList.toggle("loops-off", Math.round(v) !== index);
  });
  const CategoryIcon = skill.icon;

  return (
    <motion.div
      ref={cardRef}
      className={`absolute inset-0 will-change-transform ${index === 0 ? "" : "loops-off"}`}
      style={{
        y,
        scale,
        rotateX,
        rotate,
        opacity,
        visibility,
        originY: 1,
        transformPerspective: 1400,
        zIndex: total - index,
      }}
    >
      <SpotlightCard
        tint={skill.tint}
        className="h-full rounded-[28px] overflow-hidden"
        style={{
          backgroundColor: PAPER,
          color: INK,
          backgroundImage:
            "radial-gradient(120% 80% at 100% 0%, rgba(255,255,255,0.7), transparent 55%), radial-gradient(90% 70% at 60% 100%, rgba(150,105,50,0.10), transparent 70%)",
          boxShadow:
            "0 40px 80px -34px rgba(0,0,0,0.75), 0 2px 6px rgba(0,0,0,0.12), inset 0 1px 0 rgba(255,255,255,0.8)",
        }}
      >
        <div className="h-full flex flex-col md:flex-row short:flex-row">
          <div
            className="relative md:w-[42%] short:w-[36%] shrink-0 p-5 [@media(max-width:767px)_and_(max-height:660px)]:py-3.5 md:p-10 short:p-5 flex flex-col overflow-hidden rounded-[22px] m-2"
            style={{
              backgroundColor: skill.color.bg,
              color: skill.color.fg,
              backgroundImage:
                "radial-gradient(120% 90% at 0% 0%, rgba(255,255,255,0.16), transparent 55%), radial-gradient(100% 80% at 100% 100%, rgba(0,0,0,0.22), transparent 60%)",
            }}
          >
            <PanelRings index={index} color={skill.color.fg} />
            <span
              aria-hidden
              className="absolute -right-2 -bottom-16 md:-bottom-24 leading-none text-[180px] md:text-[300px] italic opacity-[0.14] select-none"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="relative flex items-center justify-between">
              <span className="text-xs md:text-sm tracking-[0.2em] uppercase opacity-80">
                No. {String(index + 1).padStart(2, "0")}
              </span>
              <span
                className="loop loop-coin grid place-items-center w-10 h-10 md:w-12 md:h-12 rounded-full"
                style={{ backgroundColor: `${skill.color.fg}22`, border: `1px solid ${skill.color.fg}44` }}
              >
                <CategoryIcon size={18} />
              </span>
            </div>
            <div className="relative mt-3 md:mt-auto">
              <h3
                className="text-[2.1rem] sm:text-[2.6rem] md:text-6xl lg:text-[4.2rem] short:text-[2.4rem] leading-[0.95] tracking-[-0.01em]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {skill.title}
              </h3>
              <p className="mt-2 md:mt-4 text-sm md:text-base opacity-85 max-w-xs leading-relaxed [@media(max-width:767px)_and_(max-height:720px)]:hidden short:hidden">
                {skill.description}
              </p>
            </div>
          </div>

          <div className="flex-1 min-h-0 px-4 pb-2.5 pt-2 md:p-9 md:pl-7 [@media(min-width:768px)_and_(max-height:680px)]:p-5 short:px-3 short:pt-2.5 short:pb-2 flex flex-col">
            <div className="hidden md:flex [@media(max-height:680px)]:hidden items-baseline justify-between mb-4">
              <p className="text-2xl italic" style={{ fontFamily: "var(--font-display)" }}>
                The toolkit
              </p>
              <p className="text-xs uppercase tracking-[0.2em] text-[#7a7066]">
                {skill.items.length} tools
              </p>
            </div>
            <motion.ul
              className="grid grid-cols-2 lg:grid-cols-3 short:grid-cols-3 gap-2 [@media(max-width:767px)_and_(max-height:660px)]:gap-1.5 md:gap-3 short:gap-1.5"
              variants={tileDeal}
              initial="hidden"
              animate={dealt && inView ? "visible" : "hidden"}
            >
              {skill.items.map((item) => {
                const brand = item.color.startsWith("var(") ? INK : item.color;
                return (
                  <motion.li
                    key={item.name}
                    variants={reduce ? tileFade : tileFlip}
                    whileHover={reduce ? undefined : { transform: tilePose(-6, 10, -10, 1.04) }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="group/tool relative flex items-center gap-2.5 md:gap-3 rounded-2xl border border-[#17130f]/10 bg-white/55 p-2 sm:p-2.5 md:p-3 short:p-1.5 short:gap-2 [@media(min-height:821px)]:lg:flex-col [@media(min-height:821px)]:lg:items-start [@media(min-height:821px)]:lg:p-4 hover:bg-white hover:shadow-[0_18px_30px_-18px_rgba(0,0,0,0.45)] transition-colors"
                  >
                    <span
                      className="grid place-items-center w-7 h-7 sm:w-8 sm:h-8 md:w-10 md:h-10 short:w-7 short:h-7 rounded-xl shrink-0 transition-transform duration-300 group-hover/tool:-rotate-12"
                      style={{ backgroundColor: `${brand}1f` }}
                    >
                      <item.icon className="w-4 h-4 md:w-5 md:h-5" style={{ color: brand }} />
                    </span>
                    <span className="text-[12.5px] md:text-sm short:text-xs short:leading-tight font-medium leading-tight">
                      {item.name}
                    </span>
                    <span
                      aria-hidden
                      className="absolute right-3 top-3 hidden lg:block w-1.5 h-1.5 rounded-full opacity-0 group-hover/tool:opacity-100 transition-opacity"
                      style={{ backgroundColor: brand }}
                    />
                  </motion.li>
                );
              })}
            </motion.ul>

            <div className="hidden md:flex [@media(max-height:740px)]:hidden flex-wrap gap-2 mt-5">
              {skill.focus.map((point) => (
                <span
                  key={point}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
                  style={{ backgroundColor: `${skill.color.bg}14`, color: INK }}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: skill.color.bg }} />
                  {point}
                </span>
              ))}
            </div>

            <div className="mt-auto pt-2 md:pt-3 flex items-center justify-between gap-3 text-xs md:text-sm text-[#7a7066]">
              <span className="md:hidden">{skill.items.length} tools</span>
              <span className="hidden md:block">Scroll to explore</span>
              {next ? (
                <span className="flex items-center gap-2">
                  Next
                  <span
                    className="italic text-base md:text-lg text-[#17130f]"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {next.title}
                  </span>
                  <span className="loop loop-nudge">
                    <FiArrowDown size={13} />
                  </span>
                </span>
              ) : (
                <span
                  className="italic text-base md:text-lg text-[#17130f]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Next: Experience
                </span>
              )}
            </div>
          </div>
        </div>
      </SpotlightCard>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[28px] bg-black"
        style={{ opacity: shade }}
      />
    </motion.div>
  );
}

/* ---------- Behind the deck: the active category's glow and its tools floating in 3D ---------- */
const ICON_SLOTS: [number, number][] = [
  [4, 22], [8.5, 50], [3, 78], [91, 16], [88, 46], [93, 74], [89.5, 92],
];

function BackdropIcon({
  item,
  slot,
  i,
  index,
  pos,
}: {
  item: SkillCategory["items"][number];
  slot: [number, number];
  i: number;
  index: number;
  pos: MotionValue<number>;
}) {
  const presence = useTransform(pos, (v) => Math.max(0, 1 - Math.abs(v - index) * 1.4));
  const y = useTransform(pos, (v) => (index - v) * (220 + i * 40));
  const scale = useTransform(presence, [0, 1], [0.4, 1]);
  const visibility = useTransform(presence, (v) => (v > 0 ? "visible" : "hidden"));
  const color = item.color.startsWith("var(") ? "#f1ebe0" : item.color;
  return (
    <motion.div
      className="absolute will-change-transform"
      style={{ left: `${slot[0]}%`, top: `${slot[1]}%`, y, opacity: presence, scale, visibility }}
    >
      <div
        className="loop loop-float grid place-items-center w-12 h-12 lg:w-14 lg:h-14 rounded-2xl border border-white/10 bg-white/[0.06] shadow-[0_20px_40px_-20px_rgba(0,0,0,0.8)]"
        style={{ animationDuration: `${6 + i}s`, animationDelay: `${i * 0.4}s` }}
      >
        <item.icon size={22} style={{ color }} />
      </div>
    </motion.div>
  );
}

function BackdropLayer({
  skill,
  index,
  pos,
}: {
  skill: SkillCategory;
  index: number;
  pos: MotionValue<number>;
}) {
  const presence = useTransform(pos, (v) => Math.max(0, 1 - Math.abs(v - index)));
  const glow = useTransform(presence, [0, 1], [0, 0.5]);

  return (
    <>
      <motion.div
        className="will-change-[opacity] absolute left-1/2 top-[58%] w-[110vw] md:w-[80vw] max-w-[1100px] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          opacity: glow,
          background: `radial-gradient(circle, ${skill.color.bg} 0%, transparent 62%)`,
        }}
      />
      <div className="hidden xl:block absolute inset-0">
        {skill.items.map((item, i) => (
          <BackdropIcon
            key={item.name}
            item={item}
            slot={ICON_SLOTS[i % ICON_SLOTS.length]}
            i={i}
            index={index}
            pos={pos}
          />
        ))}
      </div>
    </>
  );
}

function SkillsBackdrop({ pos }: { pos: MotionValue<number> }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {skillCategories.map((skill, i) => (
        <BackdropLayer key={skill.title} skill={skill} index={i} pos={pos} />
      ))}
    </div>
  );
}

/* Rolling "01 / 03" counter driven by the deck */
function SkillCounter({ pos }: { pos: MotionValue<number> }) {
  const total = skillCategories.length;
  const y = useTransform(pos, (v) => `${-v}em`);
  return (
    <span
      className="flex items-baseline gap-2 text-3xl md:text-5xl leading-none"
      style={{ fontFamily: "var(--font-display)" }}
    >
      <span className="relative inline-block h-[1em] overflow-hidden italic text-[var(--accent)]">
        <motion.span className="flex flex-col will-change-transform" style={{ y }}>
          {skillCategories.map((_, i) => (
            <span key={i} className="h-[1em] leading-none">
              {String(i + 1).padStart(2, "0")}
            </span>
          ))}
        </motion.span>
      </span>
      <span className="text-lg md:text-2xl text-[var(--text-muted)]">
        / {String(total).padStart(2, "0")}
      </span>
    </span>
  );
}

/* ---------- Pill indicator showing which card in the stack is active ---------- */
function StackProgressDot({
  index,
  color,
  pos,
}: {
  index: number;
  color: string;
  pos: MotionValue<number>;
}) {
  const presence = useTransform(pos, (v) => Math.max(0, 1 - Math.abs(v - index)));
  const opacity = useTransform(presence, [0, 1], [0.35, 1]);
  // Two dots that slide apart and a bar that stretches between them: the same growing pill as animating
  // `width`, without laying out the row again on every frame.
  const left = useTransform(presence, [0, 1], [10, 0]);
  const right = useTransform(presence, [0, 1], [-10, 0]);
  const dot = "absolute top-0 w-2 h-2 rounded-full will-change-transform";

  return (
    <motion.span className="relative block w-7 h-2 will-change-[opacity]" style={{ opacity }}>
      <motion.span className={`${dot} left-0`} style={{ x: left, backgroundColor: color }} />
      <motion.span
        className="absolute inset-y-0 left-1 right-1 will-change-transform"
        style={{ scaleX: presence, backgroundColor: color }}
      />
      <motion.span className={`${dot} right-0`} style={{ x: right, backgroundColor: color }} />
    </motion.span>
  );
}

/* ---------- Small editorial eyebrow: "(01) What I work with" ---------- */
function Eyebrow({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <motion.p
      variants={fadeInUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
      className="flex items-center gap-3 text-sm md:text-base text-[var(--text-muted)] mb-3"
    >
      <span
        className="text-[var(--accent)] text-lg md:text-xl italic"
        style={{ fontFamily: "var(--font-display)" }}
      >
        ({n})
      </span>
      {children}
    </motion.p>
  );
}

/* ---------- Matches the md breakpoint (SSR assumes desktop) ---------- */
const desktopQuery = "(min-width: 768px)";

function useIsDesktop() {
  return useSyncExternalStore(
    (callback) => {
      const mql = window.matchMedia(desktopQuery);
      mql.addEventListener("change", callback);
      return () => mql.removeEventListener("change", callback);
    },
    () => window.matchMedia(desktopQuery).matches,
    () => true,
  );
}

/* ---------- Experience book: closed → opens → one page turn per chapter → closes, all on scroll ---------- */
const BOOK_INK = "#2a2118";
const BOOK_PAPER = "#f6eedd";
const BOOK_RED = "#b8381a";
const LEATHER = "#4b1d13";
const GILT_TEXT = "linear-gradient(180deg, #f6e2a8 0%, #d6a956 45%, #9c7130 55%, #ecd08c 100%)";
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

// Scroll progress kept closed at each end, so the reader sees the cover before it opens.
const BOOK_HOLD = 0.06;

function bookFlip(p: number, k: number, flips: number) {
  const q = Math.min(1, Math.max(0, (p - BOOK_HOLD) / (1 - 2 * BOOK_HOLD)));
  const slot = 1 / flips;
  const center = (k + 0.5) * slot;
  const half = slot * 0.32;
  const t = (q - (center - half)) / (2 * half);
  return easeInOutCubic(Math.min(1, Math.max(0, t)));
}

function bookPosition(p: number, flips: number) {
  let pos = 0;
  for (let k = 0; k < flips; k++) pos += bookFlip(p, k, flips);
  return pos;
}

type Chapter = (typeof experience)[number];

/* On phones the book is bound along the top, like a notepad: pages stack vertically and flip upward,
   so the whole open spread fits a narrow screen. Every book part reads this to pick its layout. */
const BookVertical = createContext(false);
/* Pages too small for the full desktop typography: phones, tablets held upright, and short laptop screens. */
const BookCompact = createContext(false);

const shortQuery = "(max-height: 560px) and (orientation: landscape)";
const compactQuery = "(max-height: 820px), (max-width: 1023px)";

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (callback) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", callback);
      return () => mql.removeEventListener("change", callback);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

function LeatherGrain({ id }: { id: string }) {
  return (
    <svg aria-hidden className="absolute inset-0 w-full h-full opacity-50 mix-blend-overlay">
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="3" stitchTiles="stitch" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}

function MountainGlyph({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 36" className={className} aria-hidden>
      <path d="M2,34 L20,10 L28,20 L38,4 L62,34 Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M33,11 L38,4 L43,11 L40,9.5 L38,12 L36,9.5 Z" fill="currentColor" />
      <circle cx="51" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/* Leather board: outside of the front or back cover */
function CoverOutside({ back = false }: { back?: boolean }) {
  const compact = useContext(BookCompact);
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        backgroundColor: LEATHER,
        backgroundImage: back
          ? "radial-gradient(120% 90% at 70% 20%, rgba(255,255,255,0.10), transparent 55%), radial-gradient(100% 100% at 0% 100%, rgba(0,0,0,0.45), transparent 60%), linear-gradient(to left, rgba(0,0,0,0.5), rgba(0,0,0,0) 7%, rgba(255,255,255,0.07) 8.5%, rgba(0,0,0,0) 10%)"
          : "radial-gradient(120% 90% at 30% 20%, rgba(255,255,255,0.10), transparent 55%), radial-gradient(100% 100% at 100% 100%, rgba(0,0,0,0.45), transparent 60%), linear-gradient(to right, rgba(0,0,0,0.5), rgba(0,0,0,0) 7%, rgba(255,255,255,0.07) 8.5%, rgba(0,0,0,0) 10%)",
        color: "#d9b26a",
      }}
    >
      <LeatherGrain id={back ? "grain-back" : "grain-front"} />
      <div className="absolute inset-4 md:inset-6 rounded-[3px] border border-[#d9b26a]/70" />
      <div className="absolute inset-[22px] md:inset-[32px] rounded-[2px] border border-[#d9b26a]/35" />

      {back ? (
        <div className={`relative h-full flex flex-col items-center justify-center text-center px-10 ${compact ? "gap-3" : "gap-5"}`}>
          <MountainGlyph className={compact ? "w-10 opacity-80" : "w-14 md:w-16 opacity-80"} />
          <p
            className="text-3xl md:text-4xl italic bg-clip-text text-transparent"
            style={{ fontFamily: "var(--font-display)", backgroundImage: GILT_TEXT }}
          >
            To be continued
          </p>
          <p className="text-[10px] md:text-[11px] tracking-[0.4em] uppercase opacity-70">
            Tejendra Dharikar · 2023 —
          </p>
        </div>
      ) : (
        <div className={`relative h-full flex flex-col items-center justify-between text-center px-8 ${compact ? "py-8" : "py-12 md:py-16"}`}>
          <p className="text-[10px] md:text-[11px] tracking-[0.4em] uppercase opacity-80">
            Vol. I · 2023 — Present
          </p>
          <div className="flex flex-col items-center">
            <MountainGlyph className={compact ? "w-10 mb-2 opacity-90" : "w-16 md:w-20 mb-5 opacity-90"} />
            <h3
              className={`${compact ? "text-[2.8rem]" : "text-[3.4rem] md:text-[5.2rem]"} leading-none italic bg-clip-text text-transparent`}
              style={{
                fontFamily: "var(--font-display)",
                backgroundImage: GILT_TEXT,
                filter: "drop-shadow(0 1px 0 rgba(0,0,0,0.55))",
              }}
            >
              Experience
            </h3>
            <span className={`${compact ? "my-2" : "my-4"} h-px w-16 bg-[#d9b26a]/60`} />
            <p className="text-[10px] md:text-xs tracking-[0.35em] uppercase opacity-80">
              Career &amp; education
            </p>
          </div>
          <p
            className="text-lg md:text-2xl bg-clip-text text-transparent"
            style={{ fontFamily: "var(--font-display)", backgroundImage: GILT_TEXT }}
          >
            Tejendra Dharikar
          </p>
        </div>
      )}
    </div>
  );
}

/* A sheet of paper. `side` is where it sits once the book is open, so the gutter shading lands on the spine. */
function Paper({
  side,
  folio,
  head,
  inset = false,
  children,
}: {
  side: "left" | "right";
  folio?: number;
  head?: string;
  inset?: boolean;
  children: React.ReactNode;
}) {
  const vertical = useContext(BookVertical);
  const compact = useContext(BookCompact);
  // "left"/"right" is the page's place in the open book; in the vertical book that is top/bottom.
  const towardSpine = vertical
    ? side === "right" ? "to bottom" : "to top"
    : side === "right" ? "to right" : "to left";
  const edgeClass = vertical
    ? `absolute inset-x-0 ${side === "right" ? "bottom-0" : "top-0"} h-[5px]`
    : `absolute inset-y-0 ${side === "right" ? "right-0" : "left-0"} w-[5px]`;
  const padding = vertical
    ? side === "right" ? "px-5 pt-5 pb-2.5" : "px-5 pt-3.5 pb-4" // room at the spine for the wire binding
    : compact
    ? "px-5 pt-4 pb-3"
    : `${side === "right" ? "pl-7 pr-6 md:pl-12 md:pr-11" : "pl-6 pr-7 md:pl-11 md:pr-12"} pt-5 md:pt-8 pb-4 md:pb-6`;
  const sheet = (
    <div
      className={`absolute ${inset ? "inset-[8px] rounded-[2px]" : "inset-0"} flex flex-col overflow-hidden`}
      style={{
        backgroundColor: BOOK_PAPER,
        color: BOOK_INK,
        backgroundImage: `linear-gradient(${towardSpine}, rgba(70,45,20,0.32), rgba(70,45,20,0.1) 5%, transparent 13%), radial-gradient(120% 70% at 50% 0%, rgba(255,255,255,0.55), transparent 60%), radial-gradient(80% 60% at ${side === "right" || vertical ? "85%" : "15%"} 100%, rgba(150,105,50,0.14), transparent 70%)`,
      }}
    >
      {!inset && (
        <div
          aria-hidden
          className={edgeClass}
          style={{
            backgroundImage: `repeating-linear-gradient(${vertical ? "to bottom" : "to right"}, #eadfc7 0 1px, #cbbd9c 1px 2px)`,
          }}
        />
      )}
      <div className={`relative flex-1 min-h-0 flex flex-col ${padding}`}>
        {head && !compact && (
          <p
            className={`mb-4 md:mb-6 text-[11px] md:text-xs italic tracking-wide opacity-55 ${
              side === "right" ? "text-right" : "text-left"
            }`}
            style={{ fontFamily: "var(--font-display)" }}
          >
            {head}
          </p>
        )}
        {children}
        {folio !== undefined && !compact && (
          <p
            className={`mt-auto pt-3 text-sm opacity-55 ${side === "right" ? "text-right" : "text-left"}`}
            style={{ fontFamily: "var(--font-display)" }}
          >
            {folio}
          </p>
        )}
      </div>
    </div>
  );

  if (!inset) return sheet;
  // Inside of a cover: leather turn-ins framing a pasted-down endpaper.
  return (
    <div className="absolute inset-0" style={{ backgroundColor: LEATHER }}>
      {sheet}
    </div>
  );
}

function CurrentStamp() {
  const compact = useContext(BookCompact);
  return (
    <motion.div
      className={
        compact
          ? "absolute right-4 top-4 w-[72px] h-[72px]"
          : "absolute right-3 top-14 md:right-8 md:top-16 w-[86px] h-[86px] md:w-[104px] md:h-[104px]"
      }
      style={{ color: BOOK_RED, rotate: -14 }}
      initial={{ scale: 1.8, opacity: 0 }}
      whileInView={{ scale: 1, opacity: 0.85 }}
      viewport={{ once: true }}
      transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.2 }}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full">
        <defs>
          <path id="stamp-ring" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
        </defs>
        <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <text style={{ fill: "currentColor", fontSize: 12, letterSpacing: 3, fontWeight: 700, textTransform: "uppercase", fontFamily: "var(--font-body)" }}>
          <textPath href="#stamp-ring">Current role · SkillPrompt ·</textPath>
        </text>
        <text x="60" y="67" textAnchor="middle" style={{ fill: "currentColor", fontSize: 22, fontStyle: "italic", fontFamily: "var(--font-display)" }}>
          Now
        </text>
      </svg>
    </motion.div>
  );
}

function ChapterProject({ job }: { job: Chapter }) {
  if (!job.project) return null;
  return (
    <p className="text-[13px] md:text-sm mb-2 md:mb-5 short:text-xs short:mb-1.5">
      <span className="opacity-60">{job.project} — </span>
      {job.projectHref ? (
        <a
          href={job.projectHref}
          target="_blank"
          rel="noopener noreferrer"
          className="italic underline decoration-[#b8381a]/50 underline-offset-4 hover:text-[#b8381a]"
          style={{ fontFamily: "var(--font-display)", fontSize: "1.15em" }}
        >
          {job.projectLinkText}
        </a>
      ) : (
        <span className="italic" style={{ fontFamily: "var(--font-display)", fontSize: "1.15em" }}>
          {job.projectLinkText}
        </span>
      )}
    </p>
  );
}

/* Left page of a spread: the chapter opener */
function ChapterOpener({ job, n, inset = false }: { job: Chapter; n: number; inset?: boolean }) {
  const Icon = job.icon;
  const compact = useContext(BookCompact);
  if (compact) {
    return (
      <Paper side="left" inset={inset}>
        {job.current && <CurrentStamp />}
        <p className="text-[10px] tracking-[0.35em] uppercase opacity-60">Chapter</p>
        {!job.current && (
          <Icon
            aria-hidden
            className="absolute right-6 top-6 w-20 h-20 -rotate-12 opacity-[0.07]"
          />
        )}
        <div className="flex items-end gap-3">
          <p
            className="text-[3.4rem] leading-[0.85] italic"
            style={{ fontFamily: "var(--font-display)", color: BOOK_RED }}
          >
            {ROMAN[n]}
          </p>
          <span className="mb-2 flex items-center gap-2 opacity-35" style={{ color: BOOK_INK }}>
            <span className="h-px w-8 bg-current" />
            <span className="text-sm" style={{ fontFamily: "var(--font-display)" }}>❦</span>
          </span>
        </div>
        <div className="mt-auto">
          <div className="flex items-center gap-2 mb-1.5 text-[10px] tracking-[0.2em] uppercase opacity-70">
            <Icon size={12} />
            {job.type}
          </div>
          <h4 className="text-[1.4rem] leading-[1.05]" style={{ fontFamily: "var(--font-display)" }}>
            {job.role}
          </h4>
          <div className="mt-1.5 flex items-baseline justify-between gap-3 text-[12.5px]">
            <span className="opacity-75 truncate">{job.org}</span>
            <span className="italic shrink-0" style={{ fontFamily: "var(--font-display)", fontSize: "1.15em" }}>
              {job.period}
            </span>
          </div>
        </div>
      </Paper>
    );
  }
  return (
    <Paper side="left" folio={n * 2 + 1} head="Experience" inset={inset}>
      {job.current && <CurrentStamp />}
      <p className="text-[11px] md:text-xs tracking-[0.35em] uppercase opacity-60">Chapter</p>
      <p
        className="text-[5.5rem] md:text-[8rem] leading-[0.85] italic"
        style={{ fontFamily: "var(--font-display)", color: BOOK_RED }}
      >
        {ROMAN[n]}
      </p>
      <div className="mt-auto">
        <div className="flex items-center gap-2 mb-3 text-[11px] md:text-xs tracking-[0.2em] uppercase opacity-70">
          <Icon size={14} />
          {job.type}
        </div>
        <h4
          className="text-[1.7rem] md:text-[2.5rem] leading-[1.02]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {job.role}
        </h4>
        <p className="mt-2 text-sm md:text-base opacity-75">{job.org}</p>
        <div className="mt-4 md:mt-6 flex items-center gap-3 text-xs md:text-sm">
          <span className="h-px flex-1 bg-[#2a2118]/25" />
          <span className="italic" style={{ fontFamily: "var(--font-display)", fontSize: "1.2em" }}>
            {job.period}
          </span>
        </div>
      </div>
    </Paper>
  );
}

/* Right page of a spread: the chapter's notes */
function ChapterNotes({ job, n }: { job: Chapter; n: number }) {
  const compact = useContext(BookCompact);
  return (
    <Paper side="right" folio={n * 2 + 2} head="Tejendra Dharikar">
      <p
        className={compact ? "hidden" : "hidden md:block text-2xl italic mb-5"}
        style={{ fontFamily: "var(--font-display)" }}
      >
        {job.points.length > 0 ? "Key contributions" : "Overview"}
      </p>

      <ChapterProject job={job} />

      {job.points.length > 0 ? (
        <ol className={compact ? "space-y-1.5 text-[12.5px] md:text-sm md:leading-snug short:text-[11.5px] leading-snug [@media(max-height:700px)]:space-y-1 [@media(max-height:700px)]:text-[11.5px]" : "space-y-2.5 md:space-y-3.5 text-[13px] md:text-[15px] leading-relaxed"}>
          {job.points.map((point, i) => (
            <li key={point} className="flex gap-3">
              <span
                className="shrink-0 w-5 italic text-right"
                style={{ fontFamily: "var(--font-display)", color: BOOK_RED, fontSize: "1.15em" }}
              >
                {ROMAN[i].toLowerCase()}.
              </span>
              <span className="opacity-85">{point}</span>
            </li>
          ))}
        </ol>
      ) : (
        <div className="text-[13px] md:text-[15px] leading-relaxed">
          <p className="opacity-85">
            A degree in computer systems and information technology, pursued
            alongside professional development work.
          </p>
          <div className="mt-6 md:mt-8">
            <div className="flex justify-between text-xs italic opacity-70" style={{ fontFamily: "var(--font-display)", fontSize: "1rem" }}>
              <span>2023</span>
              <span>2027</span>
            </div>
            <div className="relative mt-2 h-px bg-[#2a2118]/25">
              <span className="absolute left-0 -top-[4px] w-2 h-2 rounded-full" style={{ backgroundColor: BOOK_RED }} />
              <span className="absolute left-0 top-0 h-px w-[85%]" style={{ backgroundColor: BOOK_RED }} />
              <span className="absolute right-0 -top-[4px] w-2 h-2 rounded-full border border-[#2a2118]/50 bg-[#f6eedd]" />
            </div>
            <p className="mt-3 text-xs tracking-[0.2em] uppercase opacity-60">In progress</p>
          </div>
        </div>
      )}

      {!compact && (
        <p className="mt-6 text-center text-lg opacity-40" style={{ fontFamily: "var(--font-display)" }}>
          ❦
        </p>
      )}
    </Paper>
  );
}

/* One leaf of the book, hinged at the spine. Turning it rotates it 180° over to the left. */
function BookLeaf({
  index,
  pos,
  front,
  back,
  board = false,
}: {
  index: number;
  pos: MotionValue<number>;
  front: React.ReactNode;
  back: React.ReactNode;
  board?: boolean;
}) {
  const vertical = useContext(BookVertical);
  // Leaf k turns while the book moves from page k to page k + 1.
  const f = useTransform(pos, (v) => Math.min(1, Math.max(0, v - index)));
  // Side-bound book: swing left around the spine. Top-bound book: swing up and over the top.
  const turn = useTransform(f, (v) => (vertical ? 180 * v : -180 * v));
  const zIndex = useTransform(f, (v) => (v < 0.5 ? 200 - index : 100 + index));
  // Light comes from the upper left: a page darkens as it turns away, then brightens as it lands.
  const frontShade = useTransform(f, (v) => Math.min(1, v * 2) * 0.6);
  const backShade = useTransform(f, (v) => Math.min(1, (1 - v) * 2) * 0.6);
  const boxShadow = useTransform(f, (v) => {
    const s = Math.sin(Math.PI * v);
    const rest = board ? "0 30px 60px -28px rgba(0,0,0,0.75), 0 6px 14px -6px rgba(0,0,0,0.4)" : "0 1px 2px rgba(0,0,0,0.08)";
    return `${rest}, 0 ${24 * s}px ${60 * s}px rgba(0,0,0,${(0.38 * s).toFixed(3)})`;
  });

  const faceBase = "absolute inset-0 overflow-hidden";
  const hidden = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" } as const;

  const outer = vertical ? "to top" : "to left";
  const outerBack = vertical ? "to bottom" : "to right";
  const radius = vertical
    ? board ? ["2px 2px 10px 10px", "10px 10px 2px 2px"] : ["0 0 3px 3px", "3px 3px 0 0"]
    : board ? ["2px 10px 10px 2px", "10px 2px 2px 10px"] : ["0 3px 3px 0", "3px 0 0 3px"];

  return (
    <motion.div
      className={
        vertical
          ? board
            ? "absolute inset-x-0 top-1/2 h-1/2"
            : "absolute left-[8px] right-[8px] top-1/2 h-[calc(50%-8px)]"
          : board
            ? "absolute inset-y-0 left-1/2 w-1/2"
            : "absolute top-[8px] bottom-[8px] left-1/2 w-[calc(50%-8px)]"
      }
      style={{
        ...(vertical ? { rotateX: turn, originY: 0 } : { rotateY: turn, originX: 0 }),
        zIndex,
        transformPerspective: 2600,
        transformStyle: "preserve-3d",
      }}
    >
      <motion.div
        className={faceBase}
        style={{ ...hidden, boxShadow, borderRadius: radius[0] }}
      >
        {front}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: frontShade,
            background: `linear-gradient(${outer}, rgba(25,14,6,0.8), rgba(25,14,6,0.2) 75%)`,
          }}
        />
      </motion.div>
      <motion.div
        className={faceBase}
        style={{
          ...hidden,
          ...(vertical ? { rotateX: 180 } : { rotateY: 180 }),
          boxShadow,
          borderRadius: radius[1],
        }}
      >
        {back}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: backShade,
            background: `linear-gradient(${outerBack}, rgba(25,14,6,0.8), rgba(25,14,6,0.2) 75%)`,
          }}
        />
      </motion.div>
    </motion.div>
  );
}

function TimelineStop({
  job,
  i,
  count,
  pos,
}: {
  job: Chapter;
  i: number;
  count: number;
  pos: MotionValue<number>;
}) {
  const reached = useTransform(pos, (v): number => (v >= i + 0.5 ? 1 : 0));
  const scale = useTransform(pos, (v) => (Math.abs(v - (i + 1)) < 0.5 ? 1.5 : 1));
  const labelOpacity = useTransform(reached, [0, 1], [0.45, 1]);
  const dotColor = useTransform(reached, (r) => (r ? "var(--accent)" : "var(--sec-bg)"));
  const left = count === 1 ? "50%" : `${(i / (count - 1)) * 100}%`;

  return (
    <div className="absolute top-0 flex flex-col items-center" style={{ left, transform: "translateX(-50%)" }}>
      <motion.span
        className="block w-3 h-3 -mt-[6px] rounded-full border-2 border-[var(--accent)]"
        style={{
          scale,
          backgroundColor: dotColor,
        }}
      />
      <motion.div className="mt-3 text-center whitespace-nowrap" style={{ opacity: labelOpacity }}>
        <p className="italic text-base md:text-lg leading-none" style={{ fontFamily: "var(--font-display)" }}>
          {job.year}
        </p>
        <p className="hidden md:block mt-1 text-[11px] tracking-wide text-[var(--text-muted)]">
          {job.short}
        </p>
      </motion.div>
    </div>
  );
}

function ChapterCounter({ pos, count }: { pos: MotionValue<number>; count: number }) {
  const [step, setStep] = useState(0);
  useMotionValueEvent(pos, "change", (v) => {
    const r = Math.round(v);
    setStep((prev) => (prev === r ? prev : r));
  });
  return (
    <span className="italic text-lg md:text-2xl whitespace-nowrap" style={{ fontFamily: "var(--font-display)" }}>
      {step <= 0 ? (
        "Closed"
      ) : step <= count ? (
        <>
          Chapter {ROMAN[step - 1]}
          <span className="hidden sm:inline"> of {ROMAN[count - 1]}</span>
        </>
      ) : step === count + 1 ? (
        "Epilogue"
      ) : (
        "The end"
      )}
    </span>
  );
}

/* Wire-o binding across the spine of the phone's top-bound book: pairs of metal loops through punched holes */
const WIRE_LOOPS = 13;

function WireBinding({ open }: { open: MotionValue<number> }) {
  // Loops stand tall while the book is open and lie flatter against the closed cover.
  const scaleY = useTransform(open, [0, 1], [0.7, 1]);
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-x-[6%] top-1/2 z-[300] -translate-y-1/2 flex justify-between"
      style={{ scaleY }}
    >
      {Array.from({ length: WIRE_LOOPS }, (_, i) => (
        <span key={i} className="relative flex gap-[3px]">
          {[0, 1].map((j) => (
            <span key={j} className="relative w-[4px] h-[16px]">
              {/* punched holes the wire passes through, one in each page */}
              <span className="absolute left-1/2 -top-[1px] -translate-x-1/2 w-[6px] h-[6px] rounded-full bg-[#1a120b]/60" />
              <span className="absolute left-1/2 -bottom-[1px] -translate-x-1/2 w-[6px] h-[6px] rounded-full bg-[#1a120b]/60" />
              <span
                className="absolute inset-0 rounded-full"
                style={{
                  background: "linear-gradient(to right, #6f6a62 0%, #f3efe6 35%, #b9b2a4 60%, #4d4840 100%)",
                  boxShadow: "0 2px 3px rgba(0,0,0,0.45)",
                }}
              />
            </span>
          ))}
        </span>
      ))}
    </motion.div>
  );
}

function ExperienceBook({ progress }: { progress: MotionValue<number> }) {
  const chapters = [...experience].reverse();
  const count = chapters.length;
  const flips = count + 2; // front cover, one leaf per chapter, back cover
  const isDesktop = useIsDesktop();
  const isShort = useMediaQuery(shortQuery);
  const smallPages = useMediaQuery(compactQuery);
  // Narrow phones get the top-bound book. Landscape phones are too short for it, so they keep the
  // side-by-side spread, with the compact page layout.
  const vertical = !isDesktop && !isShort;
  const compact = vertical || isShort || smallPages;

  // Scroll decides which page the book is open at; the turn itself is a spring, so a page
  // never stays half-turned when scrolling stops mid-turn.
  const target = useMotionValue(0);
  useMotionValueEvent(progress, "change", (p) => target.set(Math.round(bookPosition(p, flips))));
  const pos = useSpring(target, { stiffness: 90, damping: 21 });
  const open = useTransform(pos, (v) => Math.min(1, v, flips - v));
  // Center whatever is visible: the cover alone, the full spread, the back cover.
  // (Sideways for the side-bound book, vertically for the phone's top-bound one.)
  const shift = useTransform(pos, (v) => {
    const opening = Math.min(1, v);
    const closing = Math.max(0, v - (flips - 1));
    return `${-25 * (1 - opening) + 25 * closing}%`;
  });
  const rotateX = useTransform(open, [0, 1], [16, 4]);
  const rotateZ = useTransform(pos, (v) =>
    v < 1 ? -4 * (1 - v) : v > flips - 1 ? 4 * (v - (flips - 1)) : 0,
  );
  const scale = useTransform(open, [0, 1], [0.9, 1]);
  const ribbonOpacity = useTransform(open, [0.6, 1], [0, 1]);
  const glowOpacity = useTransform(open, [0, 1], [0.45, 1]);
  const railFill = useTransform(pos, (v) => Math.min(1, Math.max(0, (v - 1) / (count - 1))));
  const markerLeft = useTransform(railFill, (v) => `${v * 100}%`);

  const leaves: { front: React.ReactNode; back: React.ReactNode; board?: boolean }[] = [
    { front: <CoverOutside />, back: <ChapterOpener job={chapters[0]} n={0} inset />, board: true },
    ...chapters.map((job, i) => ({
      front: <ChapterNotes job={job} n={i} />,
      back:
        i < count - 1 ? (
          <ChapterOpener job={chapters[i + 1]} n={i + 1} />
        ) : (
          <Paper side="left" head="Epilogue" folio={count * 2 + 1}>
            <p className="text-[11px] md:text-xs tracking-[0.35em] uppercase opacity-60">Next</p>
            <p
              className={`${compact ? "mt-2 text-[1.85rem]" : "mt-3 text-[2.2rem] md:text-[3.4rem]"} leading-[1] italic`}
              style={{ fontFamily: "var(--font-display)" }}
            >
              Ready for the next chapter.
            </p>
            <p className={`${compact ? "mt-3" : "mt-5"} text-sm md:text-base opacity-75 max-w-xs`}>
              Available for remote fullstack and backend roles.
            </p>
            <a
              href="#contact"
              className={`${compact ? "mt-3" : "mt-6"} self-start inline-flex items-center gap-2 text-sm md:text-base italic underline underline-offset-4`}
              style={{ fontFamily: "var(--font-display)", color: BOOK_RED, fontSize: "1.25rem" }}
            >
              Discuss an opportunity <FiArrowUpRight size={16} />
            </a>
          </Paper>
        ),
    })),
    {
      front: (
        <Paper side="right" head="Index" inset>
          <ul className="space-y-3 md:space-y-4">
            {chapters.map((job, i) => (
              <li key={job.role + job.org} className="flex items-baseline gap-2 text-[13px] md:text-[15px]">
                <span className="italic w-8 shrink-0" style={{ fontFamily: "var(--font-display)", color: BOOK_RED, fontSize: "1.15em" }}>
                  {ROMAN[i]}.
                </span>
                <span className="truncate">{job.short}</span>
                <span className="flex-1 border-b border-dotted border-[#2a2118]/40 translate-y-[-3px]" />
                <span className="italic whitespace-nowrap" style={{ fontFamily: "var(--font-display)", fontSize: "1.1em" }}>
                  {job.year}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-auto pb-1 md:pb-4 text-center text-xl md:text-3xl short:text-lg whitespace-nowrap italic" style={{ fontFamily: "var(--font-display)" }}>
            Thank you for reading.
          </p>
        </Paper>
      ),
      back: <CoverOutside back />,
      board: true,
    },
  ];

  return (
    <>
      <div className="w-full max-w-5xl 2xl:max-w-6xl flex items-end justify-between gap-6 mb-5 md:mb-7 short:mb-2">
        <div>
          <div className="short:hidden">
            <Eyebrow n="02">Career &amp; education</Eyebrow>
          </div>
          <motion.h2
            variants={fadeInUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="text-[2.75rem] sm:text-5xl md:text-6xl short:text-4xl leading-none"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Experience
          </motion.h2>
        </div>
        <div className="text-right text-[var(--text-secondary)] pb-1">
          <ChapterCounter pos={pos} count={count} />
        </div>
      </div>

      <div className="relative w-full flex justify-center" style={{ perspective: 2200 }}>
        {/* Warm reading-lamp glow behind the book */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[150%] md:w-[90%] max-w-[1100px] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            opacity: glowOpacity,
            background: "radial-gradient(circle, rgba(233,162,59,0.22) 0%, rgba(233,162,59,0.07) 38%, transparent 66%)",
          }}
        />
        <BookVertical.Provider value={vertical}>
        <BookCompact.Provider value={compact}>
        <motion.div
          className={
            vertical
              ? "relative shrink-0 [--pw:min(calc(100vw_-_2.5rem),420px)] [--ph:min(calc(var(--pw)*0.8),calc((100svh_-_12.5rem)/2))]"
              : isShort
              ? "relative shrink-0 [--pw:min(46vw,470px)] [--ph:calc(100svh_-_8.75rem)]"
              : "relative shrink-0 [--pw:min(40vw,470px)] 2xl:[--pw:min(36vw,560px)] [--ph:min(calc(var(--pw)*1.32),calc(100svh_-_22rem))]"
          }
          style={{
            width: vertical ? "var(--pw)" : "calc(var(--pw) * 2)",
            height: vertical ? "calc(var(--ph) * 2)" : "var(--ph)",
            ...(vertical ? { y: shift } : { x: shift }),
            rotateX,
            rotateZ,
            scale,
          }}
        >
          {leaves.map((leaf, i) => (
            <BookLeaf
              key={i}
              index={i}
              pos={pos}
              front={leaf.front}
              back={leaf.back}
              board={leaf.board}
            />
          ))}
          {vertical && <WireBinding open={open} />}
          {/* Ribbon bookmark hanging from the spine */}
          <motion.span
            aria-hidden
            className="hidden md:block short:hidden absolute left-[calc(50%+18px)] -bottom-9 w-3 h-14 z-[300]"
            style={{
              opacity: ribbonOpacity,
              backgroundColor: BOOK_RED,
              clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)",
              boxShadow: "inset -3px 0 0 rgba(0,0,0,0.2)",
            }}
          />
        </motion.div>
        </BookCompact.Provider>
        </BookVertical.Provider>
      </div>

      {/* Timeline under the book, kept in step with the open chapter (phones show the chapter counter instead) */}
      <div className="hidden md:block short:hidden relative w-[calc(100%-10rem)] max-w-2xl mt-12 h-14">
        <div className="absolute inset-x-0 top-0 h-px bg-[var(--border-strong)]" />
        <motion.div
          className="absolute left-0 right-0 top-0 h-px origin-left bg-[var(--accent)]"
          style={{ scaleX: railFill }}
        />
        <motion.span
          aria-hidden
          className="absolute -top-[13px] -ml-[6px] w-3 h-[26px] z-10"
          style={{
            left: markerLeft,
            backgroundColor: "var(--accent-2)",
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)",
          }}
        />
        {chapters.map((job, i) => (
          <TimelineStop key={job.role + job.org} job={job} i={i} count={count} pos={pos} />
        ))}
      </div>
    </>
  );
}

/* ---------- Projects: a featured client build + an index of other work with a cursor-following preview ---------- */
type Project = (typeof projects)[number];

/* Flat poster art, one motif per project */
function ProjectArt({ project, className = "" }: { project: Project; className?: string }) {
  const { bg, fg, ink } = project.color;
  return (
    <svg viewBox="0 0 400 280" className={className} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <rect width="400" height="280" fill={bg} />
      {project.art === "records" && (
        <g>
          <circle cx="320" cy="70" r="46" fill={ink} />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect key={`${r}-${c}`} x={40 + c * 92} y={60 + r * 62} width="78" height="48" rx="8" fill={fg} opacity={r === 1 && c === 1 ? 1 : 0.18 + 0.12 * ((r + c) % 3)} />
            )),
          )}
          <rect x="132" y="122" width="78" height="48" rx="8" fill={ink} />
        </g>
      )}
      {project.art === "chautari" && (
        <g>
          <circle cx="200" cy="112" r="78" fill={fg} opacity="0.95" />
          <circle cx="150" cy="128" r="46" fill={fg} opacity="0.55" />
          <circle cx="254" cy="124" r="50" fill={fg} opacity="0.55" />
          <rect x="192" y="150" width="16" height="70" fill={ink} />
          <rect x="120" y="212" width="160" height="16" fill={ink} />
          <rect x="96" y="228" width="208" height="16" fill={ink} opacity="0.75" />
          <rect x="72" y="244" width="256" height="36" fill={ink} opacity="0.5" />
        </g>
      )}
      {project.art === "clinic" && (
        <g>
          <circle cx="300" cy="90" r="54" fill={ink} />
          <path d="M120,230 C120,150 180,100 250,90 C240,170 190,220 120,230 Z" fill={fg} />
          <path d="M120,230 C160,180 200,140 245,96" stroke={bg} strokeWidth="4" fill="none" />
        </g>
      )}
      {project.art === "monitor" && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} x={60 + i * 40} y={230 - [50, 80, 60, 110, 70, 130, 90][i]} width="24" height={[50, 80, 60, 110, 70, 130, 90][i]} fill={fg} opacity={0.2 + 0.1 * (i % 3)} />
          ))}
          <polyline points="60,190 100,170 140,180 180,120 220,150 260,80 300,130 340,110" fill="none" stroke={fg} strokeWidth="5" strokeLinejoin="round" />
          <circle cx="260" cy="80" r="16" fill={ink} />
          <circle cx="260" cy="80" r="30" fill="none" stroke={ink} strokeWidth="3" opacity="0.5" />
          <rect x="60" y="230" width="280" height="4" fill={fg} opacity="0.6" />
        </g>
      )}
      {project.art === "home" && (
        <g>
          <path d="M200,40 C160,40 130,70 130,108 C130,150 200,210 200,210 C200,210 270,150 270,108 C270,70 240,40 200,40 Z" fill={fg} />
          <path d="M168,118 L200,90 L232,118 V150 H168 Z" fill={ink} />
          <rect x="192" y="128" width="16" height="22" fill={fg} />
          <ellipse cx="200" cy="232" rx="90" ry="14" fill={fg} opacity="0.25" />
        </g>
      )}
      {project.art === "meridian" && (
        <g>
          {[110, 80, 50].map((r, i) => (
            <circle key={r} cx="200" cy="200" r={r} fill="none" stroke={fg} strokeWidth="3" opacity={0.3 + 0.25 * i} />
          ))}
          <circle cx="200" cy="200" r="22" fill={ink} />
          <rect x="198" y="40" width="4" height="200" fill={ink} />
          <rect x="40" y="200" width="320" height="80" fill={bg} />
          <rect x="40" y="198" width="320" height="4" fill={fg} />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={110 + i * 64} y="226" width="52" height="10" rx="5" fill={fg} opacity={i === 1 ? 0.9 : 0.35} />
          ))}
        </g>
      )}
    </svg>
  );
}

/* Browser window + floating admin panel, tilting in 3D toward the cursor */
function FeaturedMockup({ project }: { project: Project }) {
  const ref = useRef<HTMLDivElement>(null);
  const fine = useFinePointer();
  const native = useNativeScroll();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  // No cursor on touch screens: the mockup swings through its tilt as it scrolls past instead.
  const passing = useMotionValue(0.5);
  useMotionValueEvent(passing, "change", (p) => {
    mx.set((p - 0.5) * 0.9);
    my.set((0.5 - p) * 0.6);
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-14, 10]), { stiffness: 120, damping: 18 });
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [10, -10]), { stiffness: 120, damping: 18 });
  const { bg, fg, ink } = project.color;

  return (
    <div
      ref={ref}
      className="relative h-full min-h-[300px] md:min-h-[420px] mt-8 md:mt-0 flex items-center justify-center"
      style={{ perspective: 1400 }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      {!fine && !native && <ScrollLink target={ref} offset={["start end", "end start"]} to={passing} rest={0.5} />}
      <motion.div
        className={`relative w-[92%] md:w-[88%] ${native ? "touch-swing" : ""}`}
        style={{ rotateX, rotateY, rotateZ: -2, transformStyle: "preserve-3d" }}
        initial={{ opacity: 0, y: 60, rotateX: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Browser */}
        <div className="rounded-2xl overflow-hidden bg-[#f6efe2] text-[#17130f] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)]">
          <div className="flex items-center gap-2 px-4 py-3 bg-[#e9dfcc]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#d9431f]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#e9a23b]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#2f4a3a]" />
            <span className="ml-3 flex-1 truncate rounded-full bg-[#f6efe2] px-3 py-1 text-[10px] md:text-[11px] text-[#7a7066]">
              {project.live?.replace(/^https?:\/\//, "").replace(/\/$/, "")}
            </span>
          </div>
          <div className="relative p-5 md:p-7">
            <div className="flex items-center justify-between mb-6">
              <span className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full" style={{ backgroundColor: bg }} />
                <span className="text-sm md:text-base italic" style={{ fontFamily: "var(--font-display)" }}>
                  {project.title.split(" ")[0]}
                </span>
              </span>
              <span className="hidden sm:flex gap-3">
                {[28, 22, 30].map((w, i) => (
                  <span key={i} className="h-1.5 rounded-full bg-[#17130f]/20" style={{ width: w }} />
                ))}
              </span>
            </div>
            <div className="grid grid-cols-[1.2fr_1fr] gap-5 items-center">
              <div>
                <span className="block h-3 md:h-4 w-[90%] rounded bg-[#17130f]/80 mb-2" />
                <span className="block h-3 md:h-4 w-[65%] rounded bg-[#17130f]/80 mb-4" />
                <span className="block h-1.5 w-full rounded bg-[#17130f]/15 mb-1.5" />
                <span className="block h-1.5 w-[80%] rounded bg-[#17130f]/15 mb-4" />
                <span className="inline-block h-6 md:h-7 w-24 md:w-28 rounded-full" style={{ backgroundColor: bg }} />
              </div>
              <div className="aspect-[4/3] rounded-xl overflow-hidden">
                <ProjectArt project={project} className="w-full h-full" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-lg bg-[#17130f]/[0.06] p-2.5">
                  <span className="block w-5 h-5 rounded-full mb-2" style={{ backgroundColor: i === 1 ? ink : `${bg}55` }} />
                  <span className="block h-1.5 w-[70%] rounded bg-[#17130f]/25" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Floating admin panel */}
        <div
          className="absolute -left-[6%] -bottom-[14%] w-[52%] rounded-xl p-3 md:p-4 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)]"
          style={{ transform: "translateZ(70px)", backgroundColor: "#17130f", color: "#f1ebe0" }}
        >
          <p className="text-[10px] md:text-[11px] uppercase tracking-[0.2em] opacity-60 mb-2.5">{project.panel ?? "Admin · Dashboard"}</p>
          {["#9fbf9a", "#e9a23b", "#9fbf9a"].map((c, i) => (
            <div key={i} className="flex items-center gap-2 py-1.5 border-t border-white/10">
              <span className="w-4 h-4 rounded-full bg-white/20 shrink-0" />
              <span className="h-1.5 flex-1 rounded bg-white/25" />
              <span className="h-3 w-8 md:w-10 rounded-full" style={{ backgroundColor: c }} />
            </div>
          ))}
        </div>

        {/* Live badge */}
        <div
          className="absolute -right-[3%] -top-[7%] flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium shadow-[0_16px_30px_-12px_rgba(0,0,0,0.6)]"
          style={{ transform: "translateZ(90px)", backgroundColor: fg, color: bg }}
        >
          <span className="relative flex h-2 w-2">
            <span className="loop animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: ink }} />
            <span className="relative inline-flex rounded-full h-2 w-2" style={{ backgroundColor: ink }} />
          </span>
          Live in production
        </div>
      </motion.div>
    </div>
  );
}

function FeaturedProject({ project, index = 0 }: { project: Project; index?: number }) {
  const { bg, fg, ink } = project.color;
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  // Tied straight to the scroll: a spring in between made the cards trail behind the page.
  const native = useNativeScroll();
  const enter = useMotionValue(1);
  const exit = useMotionValue(0);
  const rotateX = useTransform([enter, exit], ([a, b]: number[]) => 22 * (1 - a) + 14 * b);
  const scale = useTransform([enter, exit], ([a, b]: number[]) => 0.88 + 0.12 * a - 0.08 * b);
  const y = useTransform(enter, [0, 1], [90, 0]);
  const opacity = useTransform([enter, exit], ([a, b]: number[]) => Math.min(1, 0.2 + a) - 0.45 * b);

  return (
    <motion.article
      ref={ref}
      className={`${native ? "touch-rise" : ""} relative rounded-[32px] overflow-hidden grid md:grid-cols-[1fr_1.15fr] gap-6 md:gap-4 p-7 pb-16 md:p-12`}
      style={{
        backgroundColor: bg,
        color: fg,
        ...(reduce ? {} : { rotateX, scale, y, opacity, transformPerspective: 1600 }),
      }}
    >
      {!native && !reduce && (
        <>
          <ScrollLink target={ref} offset={["start end", "start 0.6"]} to={enter} />
          <ScrollLink target={ref} offset={["end 0.55", "end start"]} to={exit} rest={0} />
        </>
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-10 -bottom-24 text-[16rem] md:text-[22rem] leading-none italic opacity-[0.07] select-none"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className="relative flex flex-col">
        <p className="flex items-center gap-3 text-xs md:text-sm uppercase tracking-[0.25em] opacity-80">
          <span className="h-px w-8" style={{ backgroundColor: ink }} />
          Featured · {project.tag}
        </p>
        <h3
          className="mt-6 text-5xl md:text-7xl leading-[0.95]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {project.title.split(" ")[0]}{" "}
          <span className="italic" style={{ color: ink }}>
            {project.title.split(" ").slice(1).join(" ")}
          </span>
        </h3>
        <p className="mt-5 text-base md:text-lg leading-relaxed opacity-85 max-w-md">
          {project.desc}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {project.stack.map((tech) => {
            const meta = techIconMap[tech];
            const Icon = meta?.icon;
            return (
              <span
                key={tech}
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs"
                style={{ borderColor: `${fg}33` }}
              >
                {Icon && <Icon size={13} />}
                {tech}
              </span>
            );
          })}
        </div>
        {project.live && (
          <div className="mt-8 md:mt-auto pt-2 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Magnetic
              href={project.live}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-3 pl-6 pr-1.5 py-1.5 rounded-full font-medium"
              style={{ backgroundColor: fg, color: bg }}
            >
              Visit live site
              <span
                className="grid place-items-center w-10 h-10 rounded-full transition-transform duration-300 group-hover:rotate-45"
                style={{ backgroundColor: ink, color: "#17130f" }}
              >
                <FiArrowUpRight />
              </span>
            </Magnetic>
            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.title} on GitHub`}
                className="inline-flex items-center gap-2 py-2 text-sm font-medium underline-offset-4 hover:underline"
              >
                <FaGithub size={17} />
                GitHub
              </a>
            )}
          </div>
        )}
      </div>
      <FeaturedMockup project={project} />
    </motion.article>
  );
}

/* One row of the index: hinged at its top edge, it swings down into place as it scrolls into view */
function IndexRow({
  children,
  rowFg,
  onMouseEnter,
}: {
  children: React.ReactNode;
  rowFg: string;
  onMouseEnter: () => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const reduce = useReducedMotion();
  const native = useNativeScroll();
  const progress = useMotionValue(1);
  const p = useSpring(progress, { stiffness: 140, damping: 26, mass: 0.4 });
  const rotateX = useTransform(p, [0, 1], [-80, 0]);
  const opacity = useTransform(p, [0, 0.45], [0, 1]);
  return (
    <motion.li
      ref={ref}
      onMouseEnter={onMouseEnter}
      className={native ? "touch-hinge" : undefined}
      style={{
        ["--row-fg" as never]: rowFg,
        ...(reduce ? {} : { rotateX, opacity, transformOrigin: "50% 0%" }),
      }}
    >
      {!native && !reduce && <ScrollLink target={ref} offset={["start end", "start 0.7"]} to={progress} />}
      {children}
    </motion.li>
  );
}

/* Index of the rest: rows flood with the project's color on hover, and a poster trails the cursor */
function ProjectIndex({ items, startAt }: { items: Project[]; startAt: number }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, { stiffness: 260, damping: 26, mass: 0.5 });
  const y = useSpring(py, { stiffness: 260, damping: 26, mass: 0.5 });
  const tilt = useSpring(useTransform(useVelocity(px), [-1500, 1500], [-12, 12], { clamp: true }), { stiffness: 140, damping: 18 });

  return (
    <div
      className="relative mt-20 md:mt-28"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        px.set(e.clientX - r.left);
        py.set(e.clientY - r.top);
      }}
      onMouseLeave={() => setHovered(null)}
    >
      <div className="flex items-end justify-between mb-6 md:mb-8">
        <p className="text-2xl md:text-3xl italic" style={{ fontFamily: "var(--font-display)" }}>
          More projects
        </p>
        <p className="text-xs md:text-sm text-[var(--text-muted)]">{String(items.length).padStart(2, "0")} projects</p>
      </div>

      <ul className="border-b border-[var(--border-strong)]" style={{ perspective: 1200 }}>
        {items.map((project, i) => {
          const href = project.live ?? project.github;
          const linkLabel = project.live ? "Live site" : project.github ? "GitHub" : null;
          const n = String(startAt + i).padStart(2, "0");
          const body = (
            <>
              <span
                aria-hidden
                className="absolute inset-0 origin-bottom scale-y-0 group-hover:scale-y-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ backgroundColor: project.color.bg }}
              />
              <div className="relative grid grid-cols-[2.25rem_1fr_auto] md:grid-cols-[4.5rem_1fr_auto] items-center gap-3 md:gap-8 px-1 md:px-5 transition-colors duration-500 group-hover:text-[var(--row-fg)]">
                <span className="self-start pt-2 md:pt-4 text-lg md:text-2xl italic opacity-70" style={{ fontFamily: "var(--font-display)" }}>
                  {n}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 transition-transform duration-500 group-hover:translate-x-2 md:group-hover:translate-x-4">
                    <h3
                      className="text-[2.3rem] md:text-6xl leading-none"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {project.title}
                    </h3>
                    <span className="text-[11px] md:text-xs uppercase tracking-[0.2em] opacity-60">
                      {project.tag}
                    </span>
                  </div>
                  <p className="mt-3 text-sm md:text-base max-w-xl opacity-75 leading-relaxed">
                    {project.desc}
                  </p>
                  <p className="mt-3 text-xs md:text-sm opacity-60">{project.stack.join(" · ")}</p>
                </div>
                <div className="flex flex-col items-end gap-3 self-start pt-1 md:pt-3">
                  <ProjectArt project={project} className="md:hidden w-16 h-12 rounded-lg" />
                  {href && (
                    <span className="flex items-center gap-3">
                      <span className="hidden md:inline text-sm opacity-70">{linkLabel}</span>
                      <span className="grid place-items-center w-10 h-10 md:w-12 md:h-12 rounded-full border border-[var(--border-strong)] transition-transform duration-500 group-hover:rotate-45 group-hover:border-current">
                        {project.github && !project.live ? <FaGithub size={15} /> : <FiArrowUpRight size={18} />}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </>
          );
          const rowClass =
            "group relative block overflow-hidden border-t border-[var(--border-strong)] py-7 md:py-10";
          return (
            <IndexRow
              key={project.title}
              onMouseEnter={() => setHovered(i)}
              rowFg={project.color.fg}
            >
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className={rowClass}>
                  {body}
                </a>
              ) : (
                <div className={rowClass}>{body}</div>
              )}
            </IndexRow>
          );
        })}
      </ul>

      {/* Cursor-following poster (pointer devices only) */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-20 hidden md:block"
        style={{ x, y }}
      >
        <AnimatePresence>
          {hovered !== null && (
            <motion.div
              key={hovered}
              className="absolute -left-[150px] -top-[230px] w-[300px] h-[210px] rounded-2xl overflow-hidden shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)]"
              style={{ rotate: tilt }}
              initial={{ opacity: 0, scale: 0.6, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <ProjectArt project={items[hovered]} className="w-full h-full" />
              <span
                className="absolute left-4 bottom-3 text-2xl italic"
                style={{ fontFamily: "var(--font-display)", color: items[hovered].color.fg }}
              >
                {items[hovered].title}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/* ---------- Contact: rolling headline, live Nepal clock, socials, and a postcard that opens a pre-filled email ---------- */
const CONTACT_EMAIL = "tejendradharikar@gmail.com";

const socials: { label: string; handle: string; href: string; icon: IconType }[] = [
  { label: "GitHub", handle: "TejendraDharikar", href: "https://github.com/TejendraDharikar", icon: FaGithub },
  { label: "LinkedIn", handle: "tejendra-dharikar", href: "https://www.linkedin.com/in/tejendra-dharikar/", icon: FaLinkedin },
  { label: "X", handle: "@TejendraDharikr", href: "https://x.com/TejendraDharikr", icon: FaXTwitter },
  { label: "Instagram", handle: "@tejendradharikar", href: "https://www.instagram.com/tejendradharikar/", icon: FaInstagram },
];

const nepalTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kathmandu",
  hour: "2-digit",
  minute: "2-digit",
});

function useNepalTime() {
  return useSyncExternalStore(
    (callback) => {
      const id = window.setInterval(callback, 1000);
      return () => window.clearInterval(id);
    },
    () => nepalTime.format(new Date()),
    () => "",
  );
}

function ContactMarquee() {
  const phrase = (
    <>
      <span className="italic">Let&apos;s work together</span>
      <span className="loop loop-spin inline-block mx-[0.35em] text-[var(--accent)] not-italic" style={{ animationDuration: "8s" }}>
        ✺
      </span>
      <span
        className="text-transparent"
        style={{ WebkitTextStroke: "1.5px currentColor" }}
      >
        Open to remote roles
      </span>
      <span className="loop loop-spin inline-block mx-[0.35em] text-[var(--accent)]" style={{ animationDuration: "8s" }}>
        ✺
      </span>
    </>
  );
  return (
    <div className="relative -mx-6 overflow-hidden py-2 border-y border-[var(--border)]">
      <div
        className="flex w-max whitespace-nowrap loop animate-marquee text-[clamp(3.5rem,11vw,9rem)] leading-[1.1]"
        style={{ fontFamily: "var(--font-display)", animationDuration: "40s" }}
      >
        <span className="pr-[0.35em]">{phrase}</span>
        <span className="pr-[0.35em]" aria-hidden>{phrase}</span>
      </div>
    </div>
  );
}

function AvailabilityCard() {
  const time = useNepalTime();
  return (
    <div className="grid grid-cols-2 rounded-3xl border border-[var(--border-strong)] overflow-hidden">
      <div className="p-5 md:p-6 border-r border-[var(--border-strong)]">
        <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">
          <span className="relative flex h-2 w-2">
            <span className="loop animate-ping absolute inline-flex h-full w-full rounded-full bg-[#9fe0a8] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#9fe0a8]" />
          </span>
          Status
        </p>
        <p className="mt-3 text-2xl md:text-3xl leading-tight" style={{ fontFamily: "var(--font-display)" }}>
          Open to <span className="italic">remote</span> roles
        </p>
      </div>
      <div className="p-5 md:p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Nepal time</p>
        <p
          className="mt-3 text-2xl md:text-3xl leading-tight tabular-nums"
          style={{ fontFamily: "var(--font-display)" }}
          suppressHydrationWarning
        >
          {time || "--:--"}
          <span className="ml-2 text-sm md:text-base text-[var(--text-muted)] italic">NPT</span>
        </p>
      </div>
    </div>
  );
}

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        className="text-[1.6rem] sm:text-3xl md:text-[2.6rem] leading-none italic underline underline-offset-[8px] decoration-1 hover:decoration-2 break-all"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {CONTACT_EMAIL}
      </a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(CONTACT_EMAIL);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          } catch {
            window.location.href = `mailto:${CONTACT_EMAIL}`;
          }
        }}
        className="relative inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3.5 py-1.5 text-xs hover:bg-[var(--text)] hover:text-[var(--sec-bg)] transition-colors"
        aria-live="polite"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={copied ? "done" : "copy"}
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-1.5"
          >
            {copied ? <FiCheck /> : <FiCopy />}
            {copied ? "Copied" : "Copy"}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}

function SocialRows() {
  return (
    <motion.ul
      variants={stagger}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
      className="border-b border-[var(--border-strong)]"
    >
      {socials.map(({ label, handle, href, icon: Icon }) => (
        <motion.li key={label} variants={fadeInUp}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex items-center gap-4 border-t border-[var(--border-strong)] py-4 md:py-5 overflow-hidden"
          >
            <span
              aria-hidden
              className="absolute inset-0 origin-left scale-x-0 group-hover:scale-x-100 bg-[#0d1328] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
            <span className="relative flex items-center gap-4 flex-1 min-w-0 transition-transform duration-500 group-hover:translate-x-4">
              <Icon size={18} className="shrink-0 opacity-80" />
              <span className="text-2xl md:text-3xl" style={{ fontFamily: "var(--font-display)" }}>
                {label}
              </span>
              <span className="truncate text-sm text-[var(--text-muted)] group-hover:text-[#f1ebe0]/70 transition-colors">
                {handle}
              </span>
            </span>
            <FiArrowUpRight
              size={20}
              className="relative mr-1 md:mr-4 transition-transform duration-500 group-hover:rotate-45 group-hover:text-[var(--accent)]"
            />
          </a>
        </motion.li>
      ))}
    </motion.ul>
  );
}

/* A postcard: write on it, and "Send" opens the visitor's mail app with everything filled in */
function Postcard() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const ink = "#2a2118";
  const ruled = {
    backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 31px, rgba(42,33,24,0.18) 31px 32px)",
    lineHeight: "32px",
  } as const;

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = name ? `Portfolio enquiry from ${name}` : "Portfolio enquiry";
    const body = message ? `${message}\n\n— ${name || "A visitor"}` : "";
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <motion.form
      onSubmit={send}
      initial={{ opacity: 0, y: 80, rotate: -9 }}
      whileInView={{ opacity: 1, y: 0, rotate: -2.5 }}
      whileHover={{ rotate: 0, y: -6 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ type: "spring", stiffness: 90, damping: 16 }}
      className="relative rounded-[6px] p-5 sm:p-7 md:p-8 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.65),0_2px_6px_rgba(0,0,0,0.15)]"
      style={{
        backgroundColor: "#f6eedd",
        color: ink,
        backgroundImage:
          "radial-gradient(120% 80% at 0% 0%, rgba(255,255,255,0.6), transparent 60%), radial-gradient(80% 60% at 100% 100%, rgba(150,105,50,0.16), transparent 70%)",
      }}
    >
      {/* Airmail edge */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-2 rounded-t-[6px]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, #b8381a 0 14px, #f6eedd 14px 22px, #2b3a67 22px 36px, #f6eedd 36px 44px)",
        }}
      />

      <div className="flex items-start justify-between gap-4 mt-2">
        <div>
          <p className="text-[11px] uppercase tracking-[0.35em] opacity-60">Post card</p>
          <p className="mt-1 text-3xl md:text-4xl italic" style={{ fontFamily: "var(--font-display)" }}>
            Hello,
          </p>
        </div>

        <div className="relative shrink-0 flex items-start">
          {/* Postmark */}
          <svg viewBox="0 0 120 80" className="absolute -left-20 top-2 w-28 opacity-60 hidden sm:block" aria-hidden>
            <circle cx="40" cy="40" r="30" fill="none" stroke={ink} strokeWidth="1.5" />
            <circle cx="40" cy="40" r="23" fill="none" stroke={ink} strokeWidth="0.8" />
            <text x="40" y="37" textAnchor="middle" style={{ fontSize: 8, letterSpacing: 1.5, fill: ink, fontFamily: "var(--font-body)" }}>
              NEPAL
            </text>
            <text x="40" y="48" textAnchor="middle" style={{ fontSize: 7, fill: ink, fontFamily: "var(--font-body)" }}>
              {new Date().getFullYear()}
            </text>
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M70,${26 + i * 9} q8,-5 16,0 t16,0 t16,0`} fill="none" stroke={ink} strokeWidth="1.2" />
            ))}
          </svg>
          {/* Stamp */}
          <div
            className="relative w-[78px] h-[96px] md:w-[88px] md:h-[108px] p-[6px] bg-[#fffaf0] rotate-[4deg] shadow-[0_3px_8px_rgba(0,0,0,0.18)]"
          >
            <div aria-hidden className="absolute -inset-[3px] border-[5px] border-dotted border-[#f6eedd]" />
            <svg viewBox="0 0 76 96" className="w-full h-full" aria-hidden>
              <rect width="76" height="96" fill="#2f4a3a" />
              <circle cx="52" cy="34" r="14" fill="#e9a23b" />
              <path d="M0,74 L18,48 L28,60 L42,38 L60,62 L76,50 L76,96 L0,96 Z" fill="#f1ebe0" opacity="0.9" />
              <path d="M0,84 L22,66 L38,78 L56,64 L76,76 L76,96 L0,96 Z" fill="#17130f" />
              <text x="5" y="14" style={{ fontSize: 9, fill: "#f1ebe0", fontFamily: "var(--font-display)", fontStyle: "italic" }}>
                Nepal
              </text>
            </svg>
          </div>
        </div>
      </div>

      <div className="mt-6 grid sm:grid-cols-[1.25fr_1fr] gap-6 sm:gap-0">
        <label className="block sm:pr-6 sm:border-r border-[#2a2118]/20">
          <span className="sr-only">Your message</span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            placeholder="Write your message here…"
            className="w-full resize-none bg-transparent outline-none text-[15px] placeholder:text-[#2a2118]/40 placeholder:italic"
            style={ruled}
          />
        </label>

        <div className="sm:pl-6 flex flex-col">
          <p className="text-[11px] uppercase tracking-[0.3em] opacity-60 mb-2">To</p>
          <p className="text-xl italic leading-8 border-b border-[#2a2118]/20" style={{ fontFamily: "var(--font-display)" }}>
            Tejendra Dharikar
          </p>
          <p className="text-sm leading-8 border-b border-[#2a2118]/20 opacity-70">Nepal</p>
          <label className="mt-4 block">
            <span className="text-[11px] uppercase tracking-[0.3em] opacity-60">From</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="mt-1 w-full bg-transparent outline-none border-b border-[#2a2118]/30 focus:border-[#b8381a] py-1.5 text-base placeholder:text-[#2a2118]/40 placeholder:italic transition-colors"
            />
          </label>
          <button
            type="submit"
            className="group mt-6 sm:mt-auto self-start sm:self-stretch inline-flex items-center justify-center gap-2 rounded-full bg-[#b8381a] text-[#fbf3e6] px-5 py-3 text-sm font-medium hover:bg-[#2a2118] transition-colors"
          >
            Send via email
            <FiSend className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
          </button>
        </div>
      </div>
    </motion.form>
  );
}

/* ---------- Footer: sign-off, index, a rising wordmark, and a sun setting behind the ridges ---------- */
function BackToTopSeal() {
  return (
    <a
      href="#me"
      aria-label="Back to top"
      className="group relative grid place-items-center w-28 h-28 md:w-32 md:h-32 shrink-0"
    >
      <svg
        viewBox="0 0 200 200"
        className="loop loop-spin absolute inset-0 w-full h-full"
        style={{ animationDuration: "18s" }}
        aria-hidden
      >
        <defs>
          <path id="top-circle" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <text
          style={{
            fill: "var(--text-muted)",
            fontSize: 17,
            letterSpacing: 5,
            textTransform: "uppercase",
            fontFamily: "var(--font-body)",
          }}
        >
          <textPath href="#top-circle">Back to top · Back to top ·</textPath>
        </text>
      </svg>
      <span className="relative grid place-items-center w-12 h-12 md:w-14 md:h-14 rounded-full bg-[var(--accent)] text-white text-lg transition-transform duration-500 group-hover:-translate-y-1.5 group-hover:scale-110">
        <FiArrowUp />
      </span>
    </a>
  );
}

function FooterWordmark() {
  const words = ["Tejendra", "Dharikar"];
  let index = 0;
  return (
    <motion.p
      aria-label="Tejendra Dharikar"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
      className="text-[12.4vw] xl:text-[11.5rem] leading-[0.82] tracking-[-0.035em] whitespace-nowrap text-center select-none"
      style={{ fontFamily: "var(--font-display)" }}
    >
      {words.map((word, w) => (
        <Fragment key={word}>
          {w > 0 && " "}
          <span
            aria-hidden
            className={`inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom ${w === 1 ? "italic text-[var(--accent)] pr-[0.08em]" : ""}`}
          >
            {word.split("").map((char) => {
              const i = index++;
              return (
                <motion.span
                  key={i}
                  className="inline-block"
                  variants={{
                    hidden: { y: "105%", rotateX: -70 },
                    visible: {
                      y: "0%",
                      rotateX: 0,
                      transition: { delay: i * 0.035, duration: 0.9, ease: [0.22, 1, 0.36, 1] },
                    },
                  }}
                  style={{ transformPerspective: 600, transformOrigin: "50% 100%" }}
                  whileHover={{ y: "-8%", transition: { type: "spring", stiffness: 400, damping: 12 } }}
                >
                  {char}
                </motion.span>
              );
            })}
          </span>
        </Fragment>
      ))}
    </motion.p>
  );
}

function SiteFooter() {
  const ref = useRef<HTMLElement>(null);
  const time = useNepalTime();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // Sun sinks behind the ridges as the page runs out.
  const sunY = useTransform(scrollYProgress, [0.35, 1], ["-45%", "-4%"]);
  const sunScale = useTransform(scrollYProgress, [0.35, 1], [0.9, 1.08]);
  const farY = useTransform(scrollYProgress, [0.3, 1], [70, 0]);
  const midY = useTransform(scrollYProgress, [0.3, 1], [36, 0]);

  const farPeaks = FAR_RIDGE.map((p, i) => ({ p, i })).filter(
    ({ p, i }) => i > 0 && i < FAR_RIDGE.length - 1 && p[1] < 110,
  );

  return (
    <footer ref={ref} className="sec sec-footer relative overflow-hidden pt-20 md:pt-28">
      <div className="relative z-[2] max-w-6xl mx-auto px-6 grid grid-cols-2 md:grid-cols-12 gap-x-8 gap-y-12">
        <div className="col-span-2 md:col-span-5">
          <p className="text-sm text-[var(--text-muted)] mb-4 flex items-center gap-3">
            <span className="text-[var(--accent)] text-lg italic" style={{ fontFamily: "var(--font-display)" }}>
              (05)
            </span>
            Thank you
          </p>
          <p className="text-4xl md:text-5xl leading-[1.02]" style={{ fontFamily: "var(--font-display)" }}>
            Let&apos;s build something <span className="italic text-[var(--accent-2)]">great together.</span>
          </p>
          <a
            href="#contact"
            className="group mt-6 inline-flex items-center gap-2 text-sm md:text-base"
          >
            <span className="relative">
              Start a conversation
              <span className="absolute left-0 -bottom-1 h-px w-full bg-current origin-left scale-x-100 transition-transform duration-500 group-hover:scale-x-0" />
            </span>
            <FiArrowUpRight className="transition-transform duration-300 group-hover:rotate-45" />
          </a>
        </div>

        <nav className="md:col-span-2 md:col-start-7" aria-label="Footer">
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--text-muted)] mb-4">Index</p>
          <ul className="space-y-2">
            {sectionIds.map((id, i) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="group inline-flex items-baseline gap-2 text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
                >
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums">0{i + 1}</span>
                  <span className="transition-transform duration-300 group-hover:translate-x-1.5">
                    {navLabels[id]}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-2">
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--text-muted)] mb-4">Connect</p>
          <ul className="space-y-2">
            {socials.map(({ label, href }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
                >
                  {label}
                  <FiArrowUpRight
                    size={13}
                    className="opacity-0 -translate-x-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0 text-[var(--accent)]"
                  />
                </a>
              </li>
            ))}
            <li>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors break-all"
              >
                Email
              </a>
            </li>
          </ul>
        </div>

        <div className="col-span-2 md:col-span-2 flex md:justify-end items-start">
          <BackToTopSeal />
        </div>
      </div>

      <div className="relative z-[3] mt-16 md:mt-24 px-2">
        <FooterWordmark />
      </div>

      {/* Sunset over the ridges */}
      <div aria-hidden className="relative z-[1] -mt-[4vw] h-[200px] sm:h-[260px] md:h-[320px]">
        <div className="absolute inset-x-0 top-0 flex justify-center">
          <motion.div
            className="w-[52vw] sm:w-[38vw] max-w-[440px] aspect-square rounded-full"
            style={{
              y: sunY,
              scale: sunScale,
              background: "radial-gradient(circle at 50% 40%, #f2b552, #e9a23b 55%, #d9431f)",
            }}
          />
        </div>
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <motion.g style={{ y: farY }}>
            <path d={ridgeFill(FAR_RIDGE)} fill="#3a2b22" />
            {farPeaks.map(({ p, i }) => (
              <path key={i} d={snowCap(p, FAR_RIDGE[i - 1], FAR_RIDGE[i + 1])} fill="#efe6d6" opacity="0.9" />
            ))}
          </motion.g>
          <motion.g style={{ y: midY }}>
            <path d={ridgeFill(MID_RIDGE)} fill="#1f2e25" />
          </motion.g>
          <path d={ridgeFill(FRONT_RIDGE)} fill="#060504" />
        </svg>
        <div className="absolute inset-x-0 bottom-0 z-10 px-6 pb-5 md:pb-6">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-2 md:gap-4 text-xs md:text-sm text-[#a1978a]">
            <p>© {new Date().getFullYear()} Tejendra Dharikar</p>
            <p className="flex items-center gap-2" suppressHydrationWarning>
              <span className="w-1.5 h-1.5 rounded-full bg-[#9fe0a8]" />
              Nepal · {time || "--:--"} NPT
            </p>
            <p>Built with Next.js, Tailwind CSS &amp; Framer Motion</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ---------- Opening curtain: name appears, then two panels wipe up to reveal the page ---------- */
const INTRO_DELAY = 1.15;

// Always rendered on first paint so server and client HTML match; with reduced motion
// on, MotionConfig makes the wipe instant and the curtain removes itself straight away.
function IntroCurtain() {
  const [done, setDone] = useState(false);
  if (done) return null;
  const letters = "Tejendra.".split("");
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100]">
      <motion.div
        className="absolute inset-0 bg-[#d9431f]"
        initial={{ y: "0%" }}
        animate={{ y: "-100%" }}
        transition={{ delay: INTRO_DELAY - 0.05, duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
        onAnimationComplete={() => setDone(true)}
      />
      <motion.div
        className="absolute inset-0 grid place-items-center bg-[#12100e] text-[#f1ebe0]"
        initial={{ y: "0%" }}
        animate={{ y: "-100%" }}
        transition={{ delay: INTRO_DELAY - 0.2, duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
      >
        <p
          className="overflow-hidden text-[clamp(3rem,10vw,7rem)] italic leading-none pb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {letters.map((char, i) => (
            <motion.span
              key={i}
              className={`inline-block ${char === "." ? "text-[#ef6a43]" : ""}`}
              initial={{ y: "110%", rotateX: -80 }}
              animate={{ y: "0%", rotateX: 0 }}
              transition={{ delay: 0.1 + i * 0.045, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformPerspective: 500, transformOrigin: "50% 100%" }}
            >
              {char}
            </motion.span>
          ))}
        </p>
      </motion.div>
    </div>
  );
}

/* ---------- Soft cursor ring that trails the pointer and swells over links (fine pointers only) ---------- */
const finePointerQuery = "(pointer: fine)";

function CustomCursor() {
  const enabled = useSyncExternalStore(
    (callback) => {
      const mql = window.matchMedia(finePointerQuery);
      mql.addEventListener("change", callback);
      return () => mql.removeEventListener("change", callback);
    },
    () => window.matchMedia(finePointerQuery).matches,
    () => false,
  );
  const reduce = useReducedMotion();
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const ringX = useSpring(x, { stiffness: 320, damping: 28, mass: 0.5 });
  const ringY = useSpring(y, { stiffness: 320, damping: 28, mass: 0.5 });
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (!enabled || reduce) return;
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const target = e.target as Element | null;
      setHovering(Boolean(target?.closest("a, button, input, textarea, [role='button']")));
    };
    const down = () => setPressed(true);
    const up = () => setPressed(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
    };
  }, [enabled, reduce, x, y]);

  if (!enabled || reduce) return null;
  return (
    <>
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[90] rounded-full border border-white mix-blend-difference"
        style={{ x: ringX, y: ringY, translateX: "-50%", translateY: "-50%" }}
        animate={{
          width: hovering ? 64 : 34,
          height: hovering ? 64 : 34,
          backgroundColor: hovering ? "rgba(255,255,255,1)" : "rgba(255,255,255,0)",
          scale: pressed ? 0.8 : 1,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 24 }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none fixed left-0 top-0 z-[91] w-1.5 h-1.5 rounded-full bg-white mix-blend-difference"
        style={{ x, y, translateX: "-50%", translateY: "-50%" }}
      />
    </>
  );
}

/* ---------- Number that counts up the first time it scrolls into view ---------- */
function CountUp({ value }: { value: string }) {
  const match = value.match(/^(\d+)(.*)$/);
  const target = match ? Number(match[1]) : 0;
  const suffix = match ? match[2] : "";
  const hasNumber = match !== null;
  // Years tick up over their last few values instead of from zero.
  const count = useMotionValue(target > 1900 ? target - 27 : 0);
  const text = useTransform(count, (v) => `${Math.round(v)}${suffix}`);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });

  useEffect(() => {
    if (!hasNumber || !inView) return;
    const controls = animate(count, target, { duration: 1.6, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [inView, hasNumber, count, target]);

  if (!match) return <span>{value}</span>;
  return <motion.span ref={ref}>{text}</motion.span>;
}

/* ---------- Section content that swings up from a 3D tilt as it scrolls into view ---------- */
function SectionRise({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const native = useNativeScroll();
  const raw = useMotionValue(1);
  const progress = useSpring(raw, { stiffness: 120, damping: 30, mass: 0.4 });
  const rotateX = useTransform(progress, [0, 1], [16, 0]);
  const scale = useTransform(progress, [0, 1], [0.92, 1]);
  const y = useTransform(progress, [0, 1], [110, 0]);
  const opacity = useTransform(progress, [0, 0.6], [0.25, 1]);

  return (
    <>
      {!native && <ScrollLink target={ref} offset={["start end", "start 0.35"]} to={raw} />}
      <motion.div
        ref={ref}
        className={`${className} ${native ? "touch-section" : ""}`}
        style={{ rotateX, scale, y, opacity, transformPerspective: 1600, transformOrigin: "50% 0%" }}
      >
        {children}
      </motion.div>
    </>
  );
}

/* ---------- Data ---------- */
const heroTech: { name: string; icon: IconType; color: string }[] = [
  { name: "TypeScript", icon: SiTypescript, color: "#3178C6" },
  { name: "Next.js", icon: SiNextdotjs, color: "var(--text)" },
  { name: "React", icon: SiReact, color: "#61DAFB" },
  { name: "Node.js", icon: SiNodedotjs, color: "#339933" },
  { name: "Express.js", icon: SiExpress, color: "var(--text)" },
  { name: "Prisma", icon: SiPrisma, color: "var(--text)" },
  { name: "PostgreSQL", icon: SiPostgresql, color: "#4169E1" },
  { name: "Tailwind CSS", icon: SiTailwindcss, color: "#06B6D4" },
];

type SkillColor = { bg: string; fg: string };

type SkillCategory = {
  title: string;
  description: string;
  tint: AccentTint;
  icon: IconType;
  color: SkillColor;
  focus: string[];
  items: { name: string; icon: IconType; color: string; fill?: string }[];
};

const skillCategories: SkillCategory[] = [
  {
    title: "Frontend",
    description: "Fast, responsive interfaces that are easy to use and maintain.",
    tint: "accent-2",
    icon: FiLayout,
    focus: ["Component architecture", "Responsive, accessible UI", "Server state & forms"],
    color: { bg: "#d9431f", fg: "#fbf3e6" },
    items: [
      { name: "React", icon: SiReact, color: "#61DAFB", fill: "#0e7490" },
      { name: "Next.js", icon: SiNextdotjs, color: "var(--text)" },
      { name: "TypeScript", icon: SiTypescript, color: "#3178C6" },
      { name: "Tailwind CSS", icon: SiTailwindcss, color: "#06B6D4" },
      { name: "React Query", icon: SiReactquery, color: "#FF4154" },
      { name: "React Hook Form", icon: SiReacthookform, color: "#EC5990" },
      { name: "Zustand", icon: FiBox, color: "var(--accent)" },
    ],
  },
  {
    title: "Backend",
    description: "Well-structured REST APIs with validated data and typed contracts.",
    tint: "accent",
    icon: FiServer,
    focus: ["REST API design", "Schema validation", "ORM models & migrations"],
    color: { bg: "#2f4a3a", fg: "#f1ebe0" },
    items: [
      { name: "Node.js", icon: SiNodedotjs, color: "#339933" },
      { name: "Express.js", icon: SiExpress, color: "var(--text)" },
      { name: "Prisma ORM", icon: SiPrisma, color: "var(--text)" },
      { name: "Zod Validation", icon: SiZod, color: "var(--text)" },
      { name: "REST APIs", icon: FiServer, color: "var(--accent)" },
      { name: "ts-rest", icon: FiCode, color: "var(--accent)" },
    ],
  },
  {
    title: "Databases & Tools",
    description: "Reliable data storage, version control and everyday development tools.",
    tint: "accent-3",
    icon: FiDatabase,
    focus: ["Relational & document data", "Git-based workflows", "Cloud & API tooling"],
    color: { bg: "#e9a23b", fg: "#17130f" },
    items: [
      { name: "PostgreSQL", icon: SiPostgresql, color: "#4169E1" },
      { name: "MongoDB", icon: SiMongodb, color: "#47A248" },
      { name: "MySQL", icon: SiMysql, color: "#4479A1" },
      { name: "Git & GitHub", icon: SiGithub, color: "var(--text)" },
      { name: "AWS", icon: FiCloud, color: "#FF9900" },
      { name: "Postman", icon: SiPostman, color: "#FF6C37" },
      { name: "Bash", icon: SiGnubash, color: "var(--text)" },
    ],
  },
];

const experience: {
  role: string;
  org: string;
  type: string;
  icon: IconType;
  project?: string;
  projectLinkText?: string;
  projectHref?: string;
  period: string;
  year: string;
  short: string;
  tint: AccentTint;
  current?: boolean;
  points: string[];
}[] = [
  {
    role: "Fullstack Developer",
    org: "SkillPrompt",
    type: "Part-time",
    icon: FiBriefcase,
    project: "Project",
    tint: "accent",
    current: true,
    projectLinkText: "yourOSHC",
    period: "Jun 2026 – Present",
    year: "Now",
    short: "Part-time · SkillPrompt",
    points: [
      "Build and maintain REST APIs for a live product with Express.js and Prisma ORM",
      "Deliver new pages and features end to end with Next.js and TypeScript",
      "Resolve issues across the frontend and backend in production",
      "Collaborate with a cross-functional team on a shared codebase",
    ],
  },
  {
    role: "Freelance Fullstack Developer",
    org: "Manjushree Clinic",
    type: "Freelance",
    icon: FiZap,
    project: "Live site",
    tint: "accent-2",
    projectLinkText: "manjushreeayurvediccenter.com",
    projectHref: "https://manjushreeayurvediccenter.com/",
    period: "Jun 2026",
    year: "Jun ’26",
    short: "Freelance · Manjushree",
    points: [
      "Designed, built and deployed a healthcare clinic's complete website, working independently from start to finish",
      "Created a private admin panel for managing doctor profiles and patient appointments",
      "Owned the full stack, from TypeScript, Next.js and Express.js to PostgreSQL, deployment and client delivery",
    ],
  },
  {
    role: "Fullstack Developer Intern",
    org: "SkillPrompt",
    type: "Internship",
    icon: FiBookOpen,
    project: "Project",
    tint: "accent-3",
    projectLinkText: "yourOSHC",
    period: "Jan 2026 – May 2026",
    year: "Jan ’26",
    short: "Intern · SkillPrompt",
    points: [
      "Completed a five-month internship working hands-on with a production web application",
      "Learned the team's stack and development workflow in practice, then moved into a paid developer role",
    ],
  },
  {
    role: "Bachelor of Computer System and Information Technology (CSIT)",
    org: "Pokhara University, Nepal",
    type: "Education",
    icon: FaGraduationCap,
    tint: "accent",
    period: "2023 – 2027 (In Progress)",
    year: "2023",
    short: "CSIT · Pokhara Univ.",
    points: [],
  },
];

const techIconMap: Record<
  string,
  { icon: IconType; color: string; fill?: string }
> = {
  "Next.js": { icon: SiNextdotjs, color: "var(--text)" },
  "Express.js": { icon: SiExpress, color: "var(--text)" },
  Prisma: { icon: SiPrisma, color: "var(--text)" },
  PostgreSQL: { icon: SiPostgresql, color: "#4169E1" },
  TypeScript: { icon: SiTypescript, color: "#3178C6" },
  "TanStack Query": { icon: SiReactquery, color: "#FF4154" },
  "Tailwind CSS": { icon: SiTailwindcss, color: "#06B6D4" },
  "React Router": { icon: SiReactrouter, color: "#CA4245" },
  "Socket.io": { icon: SiSocketdotio, color: "var(--text)" },
  Nx: { icon: SiNx, color: "var(--text)" },
  "shadcn/ui": { icon: SiShadcnui, color: "var(--text)" },
  "React Native": { icon: SiReact, color: "#61DAFB" },
  Expo: { icon: SiExpo, color: "var(--text)" },
  Turborepo: { icon: SiTurborepo, color: "#EF4444" },
};

type ProjectArtKind = "clinic" | "records" | "chautari" | "monitor" | "home" | "meridian";

const projects: {
  title: string;
  desc: string;
  tag: string;
  art: ProjectArtKind;
  color: { bg: string; fg: string; ink: string };
  stack: string[];
  live: string | null;
  github: string | null;
  /** Label on the floating panel in the featured mockup */
  panel?: string;
}[] = [
  {
    title: "Manjushree Clinic",
    desc: "A complete website and admin dashboard for a healthcare clinic. Patients can explore services and book appointments, while staff manage doctors and bookings in one place.",
    tag: "Client work",
    art: "clinic",
    color: { bg: "#2f4a3a", fg: "#f1ebe0", ink: "#e9a23b" },
    stack: ["Next.js", "Express.js", "Prisma", "PostgreSQL"],
    live: "https://manjushreeayurvediccenter.com/",
    github: null,
    panel: "Admin · Appointments",
  },
  {
    title: "Servo",
    desc: "A local services marketplace for booking cleaners, plumbers, electricians and movers at upfront prices. Reviews come only from completed bookings, and local hosts can rent out rooms by the month or night.",
    tag: "Marketplace",
    art: "home",
    color: { bg: "#ef6a43", fg: "#17130f", ink: "#f1ebe0" },
    stack: ["Next.js", "Express.js", "Prisma", "PostgreSQL", "TanStack Query", "shadcn/ui"],
    live: "https://servo.tejendradharikar.com.np",
    github: "https://github.com/TejendraDharikar/servo",
    panel: "Bookings · Today",
  },
  {
    title: "Inframind",
    desc: "An AI-assisted DevOps dashboard that tracks server CPU, memory, disk and network in real time. It flags anomalies, raises alerts and forwards them to other tools through webhooks.",
    tag: "DevOps",
    art: "monitor",
    color: { bg: "#17130f", fg: "#f1ebe0", ink: "#e9a23b" },
    stack: ["Next.js", "Express.js", "Prisma", "Socket.io", "ts-rest", "Nx"],
    live: "https://inframind.tejendradharikar.com.np",
    github: "https://github.com/TejendraDharikar/InfraMind",
    panel: "Alerts · Live",
  },
  {
    title: "Meridian",
    desc: "A personal life tracker that brings activities, money, plans, projects and metrics together. One API powers both an offline-ready web app and an Expo mobile app.",
    tag: "Productivity",
    art: "meridian",
    color: { bg: "#f1ebe0", fg: "#2b3a67", ink: "#d9431f" },
    stack: ["Next.js", "React Native", "Expo", "Express.js", "Prisma", "PostgreSQL", "Turborepo"],
    live: "https://meridian.tejendradharikar.com.np",
    github: "https://github.com/TejendraDharikar/meridian",
    panel: "Today · Activities",
  },
  {
    title: "Campus Mate",
    desc: "A student management system where teachers handle enrolments, grades, attendance and notices, and students view their own records.",
    tag: "Web app",
    art: "records",
    color: { bg: "#d9431f", fg: "#fbf3e6", ink: "#17130f" },
    stack: ["React", "JavaScript", "Tailwind CSS", "TanStack Query", "Zustand", "PHP", "MySQL"],
    live: null,
    github: "https://github.com/TejendraDharikar/campusMate",
  },
  {
    title: "Chautari",
    desc: "A social media web app with posts, profiles and sign-in, built on a typed React front end.",
    tag: "Social",
    art: "chautari",
    color: { bg: "#e9a23b", fg: "#17130f", ink: "#2f4a3a" },
    stack: ["React", "TypeScript", "Tailwind CSS", "TanStack Query", "Zustand", "Zod"],
    live: null,
    github: "https://github.com/TejendraDharikar/chautari",
  },
];


const stats: { label: string; value: string }[] = [
  { label: "Projects built", value: String(projects.length) },
  { label: "Client website in production", value: "1" },
  { label: "Hired after internship", value: "Jun 2026" },
  { label: "Expected CSIT graduation", value: "2027" },
];

/** The first entries of `projects` get the large featured card. */
const featuredCount = 4;

/* ---------- Page ---------- */
export default function Home() {
  const [isOpen, setIsOpen] = useState(false);
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const active = useScrollSpy(sectionIds);
  const scrolled = useScrolled();
  usePauseOffscreenLoops();
  const { mx: heroMx, my: heroMy } = useParallax();
  // Hero tips back into the distance as you scroll past it, and drifts against the cursor.
  const { scrollY } = useScroll();
  const heroOutY = useTransform(scrollY, [0, 800], [0, 160]);
  const heroOutRotate = useTransform(scrollY, [0, 800], [0, 18]);
  const heroOutScale = useTransform(scrollY, [0, 800], [1, 0.9]);
  const heroOutOpacity = useTransform(scrollY, [0, 650], [1, 0]);
  const heroDriftX = useSpring(useTransform(heroMx, [-0.5, 0.5], [16, -16]), { stiffness: 60, damping: 20 });
  const heroDriftY = useSpring(useTransform(heroMy, [-0.5, 0.5], [10, -10]), { stiffness: 60, damping: 20 });

  const skillsStackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: skillsProgressRaw } = useScroll({
    target: skillsStackRef,
    offset: ["start start", "end end"],
  });
  // Scroll picks the top card; the deck then springs there by itself, so it
  // always comes to rest on a whole card, even if scrolling stops mid-swap.
  // Damping is just above critical, so the thrown card never overshoots back.
  const skillsTarget = useMotionValue(0);
  useMotionValueEvent(skillsProgressRaw, "change", (p) => {
    skillsTarget.set(deckIndex(p, skillCategories.length));
  });
  const skillsPos = useSpring(skillsTarget, { stiffness: 170, damping: 28 });

  // The Experience book: scroll picks the page, the book turns there by itself (see ExperienceBook).
  const bookRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: bookProgress } = useScroll({
    target: bookRef,
    offset: ["start start", "end end"],
  });

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    window.localStorage.setItem(themeStorageKey, nextTheme);
    window.dispatchEvent(new Event(themeChangeEvent));
  };

  return (
    <MotionConfig reducedMotion="user">
    <div
      data-theme={theme}
      className={`${display.variable} ${body.variable} font-body bg-[var(--bg)] text-[var(--text)] min-h-screen relative`}
      style={{ fontFamily: "var(--font-body)" }}
    >
      <ScrollProgressBar />
      <NoiseOverlay />
      <IntroCurtain />
      <CustomCursor />

      {/* Navbar */}
      <header className="fixed top-0 inset-x-0 z-50 flex justify-center px-4 pt-3 md:pt-4">
        <motion.div
          className="relative w-full max-w-5xl"
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: INTRO_DELAY + 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <nav
            className={`flex items-center justify-between gap-4 rounded-full border pl-5 md:pl-6 pr-2 py-2 transition-[background-color,border-color,box-shadow] duration-500 ${
              scrolled || isOpen
                ? "bg-[var(--nav-bg)] border-[var(--border)] nav-glass backdrop-blur-xl shadow-[0_14px_40px_-22px_rgba(0,0,0,0.55)]"
                : "bg-transparent border-transparent"
            }`}
          >
            <a
              href="#me"
              className="text-[1.65rem] leading-none italic shrink-0"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Tejendra<span className="text-[var(--accent)] not-italic">.</span>
            </a>

            <ul className="hidden md:flex items-center gap-1 text-sm">
              {sectionIds.map((id) => {
                const isActive = active === id;
                return (
                  <li key={id} className="relative">
                    <a
                      href={`#${id}`}
                      className={`block px-3.5 lg:px-4 py-2 transition-colors ${
                        isActive
                          ? "text-[var(--text)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {navLabels[id]}
                    </a>
                    {isActive && (
                      <motion.span
                        layoutId="nav-dot"
                        className="absolute bottom-0 left-[calc(50%-3px)] w-1.5 h-1.5 rounded-full bg-[var(--accent)]"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-1.5">
              <motion.button
                type="button"
                whileHover={{ rotate: 25 }}
                whileTap={{ scale: 0.9 }}
                className="grid place-items-center w-10 h-10 rounded-full border border-[var(--border-strong)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === "dark" ? "day" : "night"} mode`}
                aria-pressed={theme === "light"}
                title={`Switch to ${theme === "dark" ? "day" : "night"} mode`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    initial={{ rotate: -90, opacity: 0, scale: 0.5 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 90, opacity: 0, scale: 0.5 }}
                    transition={{ duration: 0.25 }}
                    className="inline-block"
                  >
                    {theme === "dark" ? <FiSun /> : <FiMoon />}
                  </motion.span>
                </AnimatePresence>
              </motion.button>

              <a
                href="#contact"
                className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] text-[var(--bg)] pl-4 pr-3 py-2.5 text-sm font-medium transition-transform hover:-translate-y-0.5"
              >
                Let&apos;s talk <FiArrowUpRight />
              </a>

              <button
                className="md:hidden grid place-items-center w-10 h-10 text-lg rounded-full bg-[var(--text)] text-[var(--bg)]"
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Toggle navigation menu"
                aria-expanded={isOpen}
              >
                {isOpen ? <FiX /> : <FiMenu />}
              </button>
            </div>
          </nav>

          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: "top" }}
                className="md:hidden absolute inset-x-0 top-[calc(100%+0.5rem)] rounded-[28px] border border-[var(--border)] bg-[var(--nav-bg)] nav-glass backdrop-blur-xl shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)] px-6 py-3"
              >
                {sectionIds.map((id, i) => (
                  <motion.a
                    key={id}
                    href={`#${id}`}
                    onClick={() => setIsOpen(false)}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * i, duration: 0.3 }}
                    className="flex items-baseline gap-4 py-3 border-b border-[var(--border)] last:border-0"
                  >
                    <span className="text-xs text-[var(--text-muted)] w-5">0{i + 1}</span>
                    <span
                      className={`text-3xl ${active === id ? "italic" : ""}`}
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {navLabels[id]}
                    </span>
                    {active === id && (
                      <span className="ml-auto self-center w-2 h-2 rounded-full bg-[var(--accent)]" />
                    )}
                  </motion.a>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </header>

      {/* Intro */}
      <section
        id="me"
        className="sec sec-me [content-visibility:auto] [contain-intrinsic-size:auto_100vh] min-h-screen flex flex-col justify-center px-6 pt-32 pb-48 sm:pb-60 lg:pb-64 overflow-hidden"
      >
        <HeroSun />
        <HeroMountains mx={heroMx} nextBg="var(--bg-skills)" />

        <a
          href="#skills"
          aria-label="Scroll to skills"
          className="group hidden lg:block absolute z-[3] top-[16%] right-[5%]"
        >
          <RotatingSeal mx={heroMx} my={heroMy} />
        </a>

        <motion.div
          className="relative z-[2] max-w-6xl mx-auto w-full"
          style={{
            y: heroOutY,
            rotateX: heroOutRotate,
            scale: heroOutScale,
            opacity: heroOutOpacity,
            x: heroDriftX,
            translateY: heroDriftY,
            transformPerspective: 1200,
            transformOrigin: "50% 0%",
          }}
        >
          <motion.p
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: INTRO_DELAY + 0.15, duration: 0.7 }}
            className="flex items-center gap-4 text-sm md:text-base text-[var(--text-secondary)] mb-6 md:mb-8"
          >
            <span className="h-px w-10 md:w-16 bg-[var(--accent)]" />
            Tejendra Dharikar — Fullstack Developer, Nepal
          </motion.p>

          <h1
            className="text-[clamp(3.3rem,10.5vw,9.5rem)] leading-[0.9] tracking-[-0.02em] mb-8 md:mb-10"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <span className="block">
              <SplitText3D text="Web products," delay={INTRO_DELAY + 0.25} />
            </span>
            <span className="block">
              <SplitText3D text="built" delay={INTRO_DELAY + 0.6} />{" "}
              <SplitText3D
                text="end to end."
                delay={INTRO_DELAY + 0.75}
                className="italic text-[var(--accent)]"
              />
            </span>
          </h1>

          <div className="flex flex-col gap-8">
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: INTRO_DELAY + 1.1, duration: 0.7 }}
              className="text-base md:text-lg max-w-xl text-[var(--text-secondary)] leading-relaxed"
            >
              I build APIs and interfaces with TypeScript, Next.js, Express.js,
              Prisma, PostgreSQL and MySQL. I delivered a complete production
              website for a healthcare clinic, and I currently develop frontend
              and backend features on a live product at SkillPrompt.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: INTRO_DELAY + 1.25, duration: 0.7 }}
              className="flex flex-wrap items-center gap-6 shrink-0"
            >
              <Magnetic
                href="#contact"
                className="group inline-flex items-center gap-3 pl-6 pr-1.5 py-1.5 rounded-full bg-[var(--text)] text-[var(--sec-bg)] font-medium"
              >
                Get in touch
                <span className="grid place-items-center w-10 h-10 rounded-full bg-[var(--accent)] text-white transition-transform duration-300 group-hover:rotate-45">
                  <FiArrowUpRight />
                </span>
              </Magnetic>
              <a
                href="#projects"
                className="group inline-flex items-center gap-2 font-medium text-[var(--text)]"
              >
                <span className="relative">
                  View my work
                  <span className="absolute left-0 -bottom-1 h-px w-full bg-current origin-right transition-transform duration-300 group-hover:scale-x-0" />
                </span>
                <FiArrowDown className="transition-transform duration-300 group-hover:translate-y-1" />
              </a>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: INTRO_DELAY + 1.5, duration: 0.8 }}
            className="md:max-w-[62%] lg:max-w-[58%]"
          >
            <TechMarquee items={heroTech} />
          </motion.div>
        </motion.div>
      </section>

      {/* Stats strip */}
      <section className="sec sec-skills px-6 pt-10 pb-6">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="relative z-[2] max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-px bg-[var(--border)] border border-[var(--border)] rounded-3xl overflow-hidden"
        >
          {stats.map((s) => (
            <motion.div
              key={s.label}
              variants={flipCell}
              className="bg-[var(--sec-bg)] p-5 md:p-7"
            >
              <p
                className="text-4xl md:text-5xl leading-none text-[var(--accent)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                <CountUp value={s.value} />
              </p>
              <p className="mt-3 text-xs md:text-sm text-[var(--text-muted)]">
                {s.label}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Skills: a pinned deck — scrolling throws the top card away to reveal the next */}
      <section id="skills" className="sec sec-skills pb-20 sm:pb-28 md:pb-36">
        <div
          ref={skillsStackRef}
          className="relative"
          style={{ height: `${skillCategories.length * 100}vh` }}
        >
          <div className="sticky [content-visibility:auto] top-0 h-[100svh] isolate flex flex-col items-center justify-center overflow-hidden px-4 sm:px-6 pt-20 pb-6 md:pb-10 short:pt-[4.5rem] short:pb-3">
            <SkillsBackdrop pos={skillsPos} />
            <div className="w-full max-w-5xl 2xl:max-w-6xl flex items-end justify-between gap-6 mb-4 md:mb-8 short:mb-2">
              <div>
                <div className="short:hidden">
                  <Eyebrow n="01">Technical expertise</Eyebrow>
                </div>
                <motion.h2
                  variants={fadeInUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  className="text-[2.75rem] sm:text-5xl md:text-7xl short:text-4xl leading-none"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Skills
                </motion.h2>
              </div>
              <div className="flex flex-col items-end gap-3 pb-1">
                <SkillCounter pos={skillsPos} />
                <div className="hidden md:flex short:flex items-center gap-1">
                  {skillCategories.map((skill, i) => (
                    <StackProgressDot
                      key={skill.title}
                      index={i}
                      color={skill.color.bg}
                      pos={skillsPos}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div
              className="relative w-full max-w-5xl 2xl:max-w-6xl h-[min(600px,calc(100svh-10.5rem))] md:h-[min(620px,calc(100svh-12.5rem))] 2xl:h-[min(700px,calc(100svh-12.5rem))] short:h-[calc(100svh-7.5rem)]"
              style={{ perspective: 1800 }}
            >
              <div className="absolute inset-x-0 top-0 bottom-7 md:bottom-10 short:bottom-3">
                {skillCategories.map((skill, i) => (
                  <SkillStackCard
                    key={skill.title}
                    skill={skill}
                    next={skillCategories[i + 1]}
                    index={i}
                    total={skillCategories.length}
                    pos={skillsPos}
                  />
                ))}
              </div>
            </div>

            <div className="md:hidden short:hidden flex items-center gap-1 mt-3">
              {skillCategories.map((skill, i) => (
                <StackProgressDot
                  key={skill.title}
                  index={i}
                  color={skill.color.bg}
                  pos={skillsPos}
                />
              ))}
            </div>
          </div>
        </div>
        <ShapeDivider variant="waves" fill="var(--bg-experience)" />
      </section>

      {/* Experience: a book that opens, turns a page per chapter, and closes */}
      <section id="experience" className="sec sec-experience pb-20 sm:pb-28 md:pb-36">
        <div
          ref={bookRef}
          className="relative"
          style={{ height: `${(experience.length + 2) * 75 + 100}vh` }}
        >
          <div className="sticky [content-visibility:auto] top-0 h-[100svh] isolate flex flex-col items-center justify-center overflow-hidden px-5 md:px-6 pt-20 md:pt-24 pb-4 md:pb-2 short:pt-[4.5rem] short:pb-2">
            <ExperienceBook progress={bookProgress} />
          </div>
        </div>
        <ShapeDivider variant="peaks" fill="var(--bg-projects)" />
      </section>

      {/* Projects */}
      <section
        id="projects"
        className="sec sec-projects pt-24 md:pt-32 pb-40 md:pb-52 px-6 overflow-x-clip"
      >
        <ShapeDivider variant="curve" fill="var(--bg-contact)" />
        <div className="relative z-[2] max-w-6xl mx-auto">
          <SectionRise className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 md:mb-16">
            <div>
              <Eyebrow n="03">Selected work</Eyebrow>
              <motion.h2
                variants={fadeInUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="text-[clamp(3.2rem,9vw,7.5rem)] leading-[0.9] tracking-[-0.02em]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Projects I&apos;ve <span className="italic text-[var(--accent)]">built</span>
                <sup className="ml-2 text-2xl md:text-3xl text-[var(--text-muted)] align-super">
                  ({String(projects.length).padStart(2, "0")})
                </sup>
              </motion.h2>
            </div>
            <motion.p
              variants={fadeInUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="max-w-xs text-sm md:text-base text-[var(--text-secondary)] leading-relaxed"
            >
              A production website for a client, three live products of my own,
              and two further web applications.
            </motion.p>
          </SectionRise>

          <div className="flex flex-col gap-6 md:gap-8">
            {projects.slice(0, featuredCount).map((project, i) => (
              <FeaturedProject key={project.title} project={project} index={i} />
            ))}
          </div>
          <ProjectIndex items={projects.slice(featuredCount)} startAt={featuredCount + 1} />
        </div>
      </section>

      {/* Contact */}
      <section
        id="contact"
        className="sec sec-contact pt-16 md:pt-20 pb-40 md:pb-52 px-6 overflow-clip"
      >
        <ShapeDivider variant="mountains" fill="var(--bg-footer)" />
        <ContactMarquee />

        <SectionRise className="relative z-[2] max-w-6xl mx-auto mt-16 md:mt-24 grid lg:grid-cols-[1fr_1.05fr] gap-14 lg:gap-16 items-start">
          <div>
            <Eyebrow n="04">Get in touch</Eyebrow>
            <motion.h2
              variants={fadeInUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="text-[clamp(2.8rem,6vw,4.75rem)] leading-[0.95] tracking-[-0.01em]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Have a role or project <span className="italic">in mind?</span>
            </motion.h2>
            <motion.p
              variants={fadeInUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-5 text-base md:text-lg text-[var(--text-secondary)] max-w-md leading-relaxed"
            >
              I&apos;m available for remote fullstack and backend roles. Tell me
              about your team or project, and I&apos;d be glad to talk.
            </motion.p>

            <motion.div
              variants={fadeInUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-8"
            >
              <AvailabilityCard />
            </motion.div>

            <motion.div
              variants={fadeInUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-10"
            >
              <p className="text-xs uppercase tracking-[0.25em] text-[var(--text-muted)] mb-3">
                Email me
              </p>
              <CopyEmail />
            </motion.div>

            <motion.div
              variants={fadeInUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-10"
            >
              <Magnetic
                href="/resume.pdf"
                download
                className="group inline-flex items-center gap-3 pl-6 pr-1.5 py-1.5 rounded-full bg-[var(--text)] text-[var(--sec-bg)] font-medium"
              >
                Download resume
                <span className="grid place-items-center w-10 h-10 rounded-full bg-[#17130f] text-[#f1ebe0] transition-transform duration-300 group-hover:-rotate-12">
                  <FaFileDownload size={15} />
                </span>
              </Magnetic>
            </motion.div>
          </div>

          <div className="flex flex-col gap-14">
            <Postcard />
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-[var(--text-muted)] mb-3">
                Connect
              </p>
              <SocialRows />
            </div>
          </div>
        </SectionRise>
      </section>

      <SiteFooter />
    </div>
    </MotionConfig>
  );
}
