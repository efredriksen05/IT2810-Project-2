import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type SubmitEvent,
} from "react";

type FilterSection =
  "sort" | "artists" | "period" | "country" | "culture" | "artPeriod";

type ControlsOptions = {
  search: string;
  onSearch: (value: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  paginationVisible: boolean;
  galleryVisible: boolean;
};

export function useCatalogueControls({
  search,
  onSearch,
  showFilters,
  onToggleFilters,
  paginationVisible,
  galleryVisible,
}: ControlsOptions) {
  const [searchInput, setSearchInput] = useState(search);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [previousPaginationVisible, setPreviousPaginationVisible] =
    useState(paginationVisible);

  if (paginationVisible !== previousPaginationVisible) {
    setPreviousPaginationVisible(paginationVisible);

    if (paginationVisible) {
      setMobileSearchOpen(false);
    }
  }

  const [openSections, setOpenSections] = useState<Set<FilterSection>>(
    () => new Set(),
  );
  const [artistSearchInput, setArtistSearchInput] = useState("");
  const [artistSearch, setArtistSearch] = useState("");
  const [isMobileLayout, setIsMobileLayout] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023px)").matches,
  );
  const filterPanelRef = useRef<HTMLElement>(null);
  const desktopFilterButtonRef = useRef<HTMLButtonElement>(null);
  const mobileFilterButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSearchButtonRef = useRef<HTMLButtonElement>(null);
  const previousShowFilters = useRef(showFilters);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1023px)");
    const updateLayout = () => setIsMobileLayout(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateLayout);
    return () => mediaQuery.removeEventListener("change", updateLayout);
  }, []);

  function toggleSection(section: FilterSection) {
    setOpenSections((current) => {
      const next = new Set(current);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }

  useEffect(() => {
    if (!showFilters) return;

    const timer = window.setTimeout(() => {
      setArtistSearch(artistSearchInput.trim());
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [artistSearchInput, showFilters]);

  useEffect(() => {
    const wasOpen = previousShowFilters.current;
    previousShowFilters.current = showFilters;
    if (isMobileLayout && showFilters && !wasOpen) {
      filterPanelRef.current
        ?.querySelector<HTMLElement>("button:not(:disabled)")
        ?.focus();
    } else if (!showFilters && wasOpen) {
      (isMobileLayout
        ? mobileFilterButtonRef.current
        : desktopFilterButtonRef.current
      )?.focus();
    }
  }, [isMobileLayout, showFilters]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;

      if (mobileSearchOpen) {
        setMobileSearchOpen(false);
        mobileSearchButtonRef.current?.focus();
      } else if (showFilters) {
        onToggleFilters();
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileSearchOpen, onToggleFilters, showFilters]);

  function handleFilterPanelKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !showFilters || !isMobileLayout) return;

    const focusableElements =
      filterPanelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
      );
    if (!focusableElements?.length) {
      event.preventDefault();
      return;
    }

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];
    if (
      event.shiftKey &&
      (document.activeElement === first ||
        !filterPanelRef.current?.contains(document.activeElement))
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last ||
        !filterPanelRef.current?.contains(document.activeElement))
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(searchInput);
    setMobileSearchOpen(false);
  }

  function resetSearch() {
    setSearchInput("");
    setArtistSearchInput("");
    setArtistSearch("");
  }

  const isMobileSearchVisible =
    mobileSearchOpen && galleryVisible && !paginationVisible;

  return {
    searchInput,
    setSearchInput,
    artistSearchInput,
    setArtistSearchInput,
    artistSearch,
    openSections,
    toggleSection,
    isMobileLayout,
    filterPanelRef,
    desktopFilterButtonRef,
    mobileFilterButtonRef,
    mobileSearchButtonRef,
    isMobileSearchVisible,
    toggleMobileSearch: () => setMobileSearchOpen(!isMobileSearchVisible),
    handleFilterPanelKeyDown,
    handleSubmit,
    resetSearch,
  };
}
