import heroImageBack from "../assets/hero2.png";
import heroImageFront from "../assets/hero1.png";
import { CircleUserRound } from "lucide-react";
import { Link } from "react-router-dom";

function Hero() {
  return (
    <section className="relative mx-auto flex min-h-152 max-w-350 items-center justify-between gap-12 px-10 py-16 pt-30">
      <Link
        to="/login"
        aria-label="Open login"
        className="absolute left-10 top-15 text-gray-300 hover:text-gray-500"
        >
        <CircleUserRound size={34} strokeWidth={1.5} />
      </Link>

      <div className="max-w-xl translate-y-30">
        <h1 className="font-serif text-6xl leading-tight">Artex</h1>

        <p className="mt-8 font-serif text-lg leading-8 text-gray-700">
          Explore thousands of artworks in the Art Institute of Chiacago’s collection. From their renowned icons to lesser known works from every corner of the globe. 
        </p>
      </div>

      <div className="relative flex min-h-136 flex-1 items-center justify-end">
        <img
          src={heroImageBack}
          alt=""
          className="absolute -right-3 top-1/2 w-[85%] max-w-2xl -translate-y-1/2 object-contain"
        />

        <img
          src={heroImageFront}
          alt="Featured artwork"
          className="absolute right-10 top-1/2 w-[70%] max-w-xl -translate-y-1/2 object-contain"
        />
      </div>
    </section>
  );
}

export default Hero;