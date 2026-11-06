import heroImageBack from "../assets/hero2.png";
import heroImageFront from "../assets/hero1.png";
import darkHeroImageBack from "../assets/hero4.jpg";
import darkHeroImageFront from "../assets/hero3.jpg";
import { ArrowDown, CircleUserRound, Moon, Sun } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";

type HeroProps = {
  onExploreClick: () => void;
};

function Hero({ onExploreClick }: HeroProps) {
  const isLoggedIn = useAuthStore((state) => Boolean(state.token));
  const isDarkMode = useThemeStore((state) => state.isDarkMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  return (
    <section className="relative mx-auto flex min-h-152 max-w-350 items-center justify-between gap-12 px-10 py-16 pt-30">
      <Link
        to={isLoggedIn ? "/profile" : "/login"}
        aria-label={isLoggedIn ? "Open profile" : "Open login"}
        className="absolute left-10 top-15 text-gray-300 hover:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-500"
      >
        <CircleUserRound size={34} strokeWidth={1.5} />
      </Link>

      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDarkMode ? "Switch to light theme" : "Switch to dark theme"}
        aria-pressed={isDarkMode}
        title={isDarkMode ? "Switch to light theme" : "Switch to dark theme"}
        className="absolute right-10 top-15 rounded-full p-2 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white"
      >
        {isDarkMode ? <Sun size={26} strokeWidth={1.5} /> : <Moon size={26} strokeWidth={1.5} />}
      </button>

      <div className="max-w-xl mx-auto translate-y-0 min-[1100px]:translate-y-30">
        <h1 className="font-serif text-5xl sm:text-6xl leading-tight">Artex</h1>

        <p className="mt-8 font-serif text-base leading-7 text-gray-700 dark:text-gray-300 sm:text-lg sm:leading-8">
          Explore thousands of artworks in the Metropolitan Museum´s collection.
          From their renowned icons to lesser known works from every corner of
          the globe.
        </p>
      </div>

      <div className="relative hidden min-h-88 w-full items-center justify-center min-[1000px]:flex min-[1000px]:flex-1 lg:min-h-136 lg:justify-end">
        <img
          src={heroImageBack}
          alt=""
          aria-hidden={isDarkMode}
          className={`absolute left-1/2 top-1/2 hidden aspect-[1686/1377] w-[88%] max-w-2xl -translate-x-1/2 -translate-y-1/2 object-contain transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:block ${isDarkMode ? "opacity-0" : "opacity-100"}`}
        />

        <img
          src={darkHeroImageBack}
          alt=""
          aria-hidden={!isDarkMode}
          className={`absolute left-1/2 top-1/2 hidden aspect-[1686/1377] w-[88%] max-w-2xl -translate-x-1/2 -translate-y-1/2 object-cover transition-opacity duration-500 ease-in-out motion-reduce:transition-none lg:block ${isDarkMode ? "opacity-100" : "opacity-0"}`}
        />

        <img
          src={heroImageFront}
          alt={isDarkMode ? "" : "Featured artwork"}
          aria-hidden={isDarkMode}
          className={`absolute left-1/2 top-1/2 hidden aspect-[843/1081] w-[72%] min-w-[320px] max-w-xl -translate-x-1/2 -translate-y-1/2 object-contain transition-opacity duration-500 ease-in-out motion-reduce:transition-none min-[1000px]:block ${isDarkMode ? "opacity-0" : "opacity-100"}`}
        />

        <img
          src={darkHeroImageFront}
          alt={isDarkMode ? "Featured artwork" : ""}
          aria-hidden={!isDarkMode}
          className={`absolute left-1/2 top-1/2 hidden aspect-[843/1081] w-[72%] min-w-[320px] max-w-xl -translate-x-1/2 -translate-y-1/2 object-cover transition-opacity duration-500 ease-in-out motion-reduce:transition-none min-[1000px]:block ${isDarkMode ? "opacity-100" : "opacity-0"}`}
        />
      </div>

      <button
        type="button"
        onClick={onExploreClick}
        aria-label="Scroll to filters"
        className="absolute bottom-5 left-1/2 -translate-x-1/2 animate-pulse rounded-full p-3 text-gray-700 transition-colors hover:bg-gray-100 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-700 motion-reduce:animate-none dark:text-gray-200 dark:hover:bg-white/10 dark:hover:text-white dark:focus-visible:outline-gray-300"
      >
        <ArrowDown aria-hidden="true" size={25} strokeWidth={1.6} />
      </button>
    </section>
  );
}

export default Hero;
