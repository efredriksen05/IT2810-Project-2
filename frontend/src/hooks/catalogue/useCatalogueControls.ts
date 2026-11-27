import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type SubmitEvent,
} from "react";
import { useMediaQuery } from "../common/useMediaQuery";

type FilterSection =
  "sort" | "artists" | "period" | "origin" | "artPeriod" | "quick";

type ControlsOptions = {
  search: string;
  onSearch: (value: string) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  paginationVisible: boolean;
  galleryVisible: boolean;
};

// State for the search bar and the filter panel that is only needed in the
// browser: typed text that has not been submitted yet, open sections, the
// artist search and where keyboard focus goes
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

  // The mobile search bar floats at the bottom of the screen, so it closes
  // when the pagination scrolls into view instead of covering it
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
  const isMobileLayout = useMediaQuery("(max-width: 1023px)");
  const filterPanelRef = useRef<HTMLElement>(null);
  const desktopFilterButtonRef = useRef<HTMLButtonElement>(null);
  const mobileFilterButtonRef = useRef<HTMLButtonElement>(null);
  const mobileSearchButtonRef = useRef<HTMLButtonElement>(null);
  const previousShowFilters = useRef(showFilters);

  function toggleSection(section: FilterSection) {
    setOpenSections((current) => {
      const next = new Set(current);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }

  // Waits until the user stops typing before searching for artists
  useEffect(() => {
    if (!showFilters) return;

    const timer = window.setTimeout(() => {
      setArtistSearch(artistSearchInput.trim());
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [artistSearchInput, showFilters]);

  // Moves focus into the panel when it opens and back to the button that
  // opened it when it closes
  useEffect(() => {
    const wasOpen = previousShowFilters.current;
    previousShowFilters.current = showFilters;
    if (showFilters && !wasOpen) {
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

  // Escape closes the mobile search first, then the filter panel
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

  // On mobile the panel covers the page like a dialog, so Tab wraps around
  // inside it instead of moving to the page behind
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
