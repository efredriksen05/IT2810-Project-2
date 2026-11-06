export default function Footer() {
  return (
    <footer className="mt-auto flex min-h-16 items-center justify-center bg-[#808080] px-6 text-center text-xs text-white dark:bg-[#242321] sm:min-h-[88px] sm:text-sm">
      <p>© {new Date().getFullYear()} Artex. All rights reserved</p>
    </footer>
  );
}
