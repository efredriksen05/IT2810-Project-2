import heroImageBack from "../../assets/hero-light-back.webp";
import heroImageFront from "../../assets/hero-light-front.webp";
import darkHeroImageBack from "../../assets/hero-dark-back.webp";
import darkHeroImageFront from "../../assets/hero-dark-front.webp";
import { ArrowDown, CircleUserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useMediaQuery } from "../../hooks/common/useMediaQuery";
import { useShownThemes } from "../../hooks/common/useShownThemes";
import { useAuthStore } from "../../store/authStore";
import { useThemeStore } from "../../store/themeStore";
import ThemeToggleButton from "../common/ThemeToggleButton";

type HeroProps = {
  onExploreClick: () => void;
};

// The introduction at the top of the catalogue. On desktop the artwork images
// sit next to the text; on mobile one image fills the background behind it.
function Hero({ onExploreClick }: HeroProps) {
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));
  const isDarkMode = useThemeStore((state) => state.isDarkMode);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const { light: showLight, dark: showDark } = useShownThemes(isDarkMode);

  return (
    <section className="relative mx-auto -mt-14 flex min-h-svh max-w-350 flex-col items-center gap-5 overflow-hidden px-6 pb-8 pt-22 lg:mt-0 lg:min-h-152 lg:flex-row lg:justify-between lg:gap-12 lg:overflow-visible lg:px-10 lg:py-16 lg:pt-20">
      {!isDesktop && showLight && (
        <img
          src={heroImageFront}
          alt=""
          aria-hidden="true"
          fetchPriority={isDarkMode ? undefined : "high"}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:hidden ${isDarkMode ? "opacity-0" : "opacity-100"}`}
        />
      )}
      {!isDesktop && showDark && (
        <img
          src={darkHeroImageFront}
          alt=""
          aria-hidden="true"
          fetchPriority={isDarkMode ? "high" : undefined}
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:hidden ${isDarkMode ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <div
        className="absolute inset-0 bg-linear-to-b from-black/75 via-black/40 to-black/60 lg:hidden"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col justify-center text-left min-[1100px]:translate-y-30 lg:flex-none">
        <h1 className="w-full font-serif text-5xl leading-tight text-white sm:text-6xl lg:text-inherit">
          Artex
        </h1>

        <p className="mt-8 font-serif text-base leading-7 text-white/90 sm:text-lg sm:leading-8 lg:text-gray-700 dark:lg:text-gray-300">
          Explore thousands of artworks in the Metropolitan Museum´s collection.
          From their renowned icons to lesser known works from every corner of
          the globe.
        </p>

        <div
          role="group"
          aria-label="Explore Artex"
          className="mt-8 hidden w-full grid-cols-3 gap-2 sm:gap-3 lg:grid"
        >
          <Link
            to={isLoggedIn ? "/profile" : "/login"}
            className="flex min-h-20 flex-col items-center justify-center gap-2 rounded border border-border-light bg-white/60 px-2 py-3 text-center text-xs text-foreground-secondary-light transition-[background-color,border-color,color] hover:border-[#aaa19a] hover:bg-[#f7f5f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:border-border-dark dark:bg-[#22211f]/70 dark:text-accent-dark dark:hover:border-[#777068] dark:hover:bg-surface-hover-dark sm:text-sm"
          >
            <CircleUserRound size={22} strokeWidth={1.5} aria-hidden="true" />
            <span>{isLoggedIn ? "Profile" : "Log in"}</span>
          </Link>

          <ThemeToggleButton
            showLabel
            className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-2 rounded border border-border-light bg-white/60 px-2 py-3 text-center text-xs text-foreground-secondary-light transition-[background-color,border-color,color] hover:border-[#aaa19a] hover:bg-[#f7f5f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:border-border-dark dark:bg-[#22211f]/70 dark:text-accent-dark dark:hover:border-[#777068] dark:hover:bg-surface-hover-dark sm:text-sm"
          />

          <button
            type="button"
            onClick={onExploreClick}
            className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-2 rounded border border-border-light bg-white/60 px-2 py-3 text-center text-xs text-foreground-secondary-light transition-[background-color,border-color,color] hover:border-[#aaa19a] hover:bg-[#f7f5f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-accent-dark dark:border-border-dark dark:bg-[#22211f]/70 dark:text-accent-dark dark:hover:border-[#777068] dark:hover:bg-surface-hover-dark sm:text-sm"
          >
            <ArrowDown size={20} strokeWidth={1.5} aria-hidden="true" />
            <span>Explore art</span>
          </button>
        </div>
      </div>

      {isDesktop && (
        <div className="relative hidden lg:translate-y-12 min-h-88 w-full items-center justify-center lg:flex lg:min-h-136 lg:flex-1 lg:justify-end">
          {showLight && (
            <img
              src={heroImageBack}
              alt=""
              aria-hidden={isDarkMode}
              className={`absolute left-1/2 top-1/2 hidden aspect-1686/1377 w-[88%] max-w-2xl -translate-x-1/2 -translate-y-1/2 object-contain transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:block ${isDarkMode ? "opacity-0" : "opacity-100"}`}
            />
          )}

          {showDark && (
            <img
              src={darkHeroImageBack}
              alt=""
              aria-hidden={!isDarkMode}
              className={`absolute left-1/2 top-1/2 hidden aspect-1686/1377 w-[88%] max-w-2xl -translate-x-1/2 -translate-y-1/2 object-cover transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:block ${isDarkMode ? "opacity-100" : "opacity-0"}`}
            />
          )}

          {showLight && (
            <img
              src={heroImageFront}
              alt={isDarkMode ? "" : "Featured artwork"}
              aria-hidden={isDarkMode}
              fetchPriority={isDarkMode ? undefined : "high"}
              className={`absolute left-1/2 top-1/2 hidden aspect-843/1081 w-[72%] min-w-[320px] max-w-xl -translate-x-1/2 -translate-y-1/2 object-contain transition-opacity duration-500 ease-in-out motion-reduce:transition-none min-[1000px]:block ${isDarkMode ? "opacity-0" : "opacity-100"}`}
            />
          )}

          {showDark && (
            <img
              src={darkHeroImageFront}
              alt={isDarkMode ? "Featured artwork" : ""}
              aria-hidden={!isDarkMode}
              fetchPriority={isDarkMode ? "high" : undefined}
              className={`absolute left-1/2 top-1/2 hidden aspect-843/1081 w-[72%] min-w-[320px] max-w-xl -translate-x-1/2 -translate-y-1/2 object-cover transition-opacity duration-500 ease-in-out motion-reduce:transition-none min-[1000px]:block ${isDarkMode ? "opacity-100" : "opacity-0"}`}
            />
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onExploreClick}
        className="relative z-10 mt-auto inline-flex shrink-0 animate-bounce items-center gap-2 rounded-full px-4 py-2 text-sm text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:animate-none lg:hidden"
      >
        <ArrowDown size={19} strokeWidth={1.6} aria-hidden="true" />
        <span>Explore the collection</span>
      </button>
    </section>
  );
}

export default Hero;
