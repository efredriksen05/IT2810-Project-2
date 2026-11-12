import heroImageBack from "../assets/hero2.png";
import heroImageFront from "../assets/hero1.png";
import darkHeroImageBack from "../assets/hero4.jpg";
import darkHeroImageFront from "../assets/hero3.jpg";
import { ArrowDown, CircleUserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";
import ThemeToggleButton from "./ThemeToggleButton";

type HeroProps = {
  onExploreClick: () => void;
};

function Hero({ onExploreClick }: HeroProps) {
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));
  const isDarkMode = useThemeStore((state) => state.isDarkMode);

  return (
    <section className="relative mx-auto -mt-14 flex min-h-svh max-w-350 flex-col items-center gap-5 overflow-hidden px-6 pb-8 pt-[5.5rem] lg:mt-0 lg:min-h-152 lg:flex-row lg:justify-between lg:gap-12 lg:overflow-visible lg:px-10 lg:py-16 lg:pt-20">
      <img
        src={heroImageFront}
        alt=""
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:hidden ${isDarkMode ? "opacity-0" : "opacity-100"}`}
      />
      <img
        src={darkHeroImageFront}
        alt=""
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:hidden ${isDarkMode ? "opacity-100" : "opacity-0"}`}
      />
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
          className="mt-8 hidden w-full grid-cols-3 gap-2 sm:gap-3 lg:grid"
          aria-label="Explore Artex"
        >
          <Link
            to={isLoggedIn ? "/profile" : "/login"}
            aria-label={isLoggedIn ? "Open profile" : "Open login"}
            className="flex min-h-20 flex-col items-center justify-center gap-2 rounded border border-[#dedbd8] bg-white/60 px-2 py-3 text-center text-xs text-[#514943] transition-[background-color,border-color,color] hover:border-[#aaa19a] hover:bg-[#f7f5f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] dark:border-[#504b46] dark:bg-[#22211f]/70 dark:text-[#e6dfd6] dark:hover:border-[#777068] dark:hover:bg-[#302e2a] sm:text-sm"
          >
            <CircleUserRound size={22} strokeWidth={1.5} aria-hidden="true" />
            <span>{isLoggedIn ? "Profile" : "Log in"}</span>
          </Link>

          <ThemeToggleButton
            showLabel
            className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-2 rounded border border-[#dedbd8] bg-white/60 px-2 py-3 text-center text-xs text-[#514943] transition-[background-color,border-color,color] hover:border-[#aaa19a] hover:bg-[#f7f5f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] dark:border-[#504b46] dark:bg-[#22211f]/70 dark:text-[#e6dfd6] dark:hover:border-[#777068] dark:hover:bg-[#302e2a] sm:text-sm"
          />

          <button
            type="button"
            onClick={onExploreClick}
            className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-2 rounded border border-[#dedbd8] bg-white/60 px-2 py-3 text-center text-xs text-[#514943] transition-[background-color,border-color,color] hover:border-[#aaa19a] hover:bg-[#f7f5f2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 dark:focus-visible:outline-[#e6dfd6] dark:border-[#504b46] dark:bg-[#22211f]/70 dark:text-[#e6dfd6] dark:hover:border-[#777068] dark:hover:bg-[#302e2a] sm:text-sm"
          >
            <ArrowDown size={20} strokeWidth={1.5} aria-hidden="true" />
            <span>Explore art</span>
          </button>
        </div>
      </div>

      <div className="relative hidden lg:translate-y-12 min-h-88 w-full items-center justify-center lg:flex lg:min-h-136 lg:flex-1 lg:justify-end">
        <img
          src={heroImageBack}
          alt=""
          aria-hidden={isDarkMode}
          className={`absolute left-1/2 top-1/2 hidden aspect-1686/1377 w-[88%] max-w-2xl -translate-x-1/2 -translate-y-1/2 object-contain transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:block ${isDarkMode ? "opacity-0" : "opacity-100"}`}
        />

        <img
          src={darkHeroImageBack}
          alt=""
          aria-hidden={!isDarkMode}
          className={`absolute left-1/2 top-1/2 hidden aspect-1686/1377 w-[88%] max-w-2xl -translate-x-1/2 -translate-y-1/2 object-cover transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:block ${isDarkMode ? "opacity-100" : "opacity-0"}`}
        />

        <img
          src={heroImageFront}
          alt={isDarkMode ? "" : "Featured artwork"}
          aria-hidden={isDarkMode}
          className={`absolute left-1/2 top-1/2 hidden aspect-843/1081 w-[72%] min-w-[320px] max-w-xl -translate-x-1/2 -translate-y-1/2 object-contain transition-opacity duration-500 ease-in-out motion-reduce:transition-none min-[1000px]:block ${isDarkMode ? "opacity-0" : "opacity-100"}`}
        />

        <img
          src={darkHeroImageFront}
          alt={isDarkMode ? "Featured artwork" : ""}
          aria-hidden={!isDarkMode}
          className={`absolute left-1/2 top-1/2 hidden aspect-843/1081 w-[72%] min-w-[320px] max-w-xl -translate-x-1/2 -translate-y-1/2 object-cover transition-opacity duration-500 ease-in-out motion-reduce:transition-none min-[1000px]:block ${isDarkMode ? "opacity-100" : "opacity-0"}`}
        />
      </div>

      <button
        type="button"
        onClick={onExploreClick}
        aria-label="Scroll to filters"
        className="relative z-10 mt-auto inline-flex shrink-0 animate-bounce items-center gap-2 rounded-full px-4 py-2 text-sm text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:animate-none lg:hidden"
      >
        <ArrowDown size={19} strokeWidth={1.6} aria-hidden="true" />
        <span>Explore the collection</span>
      </button>
    </section>
  );
}

export default Hero;
