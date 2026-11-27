import { useEffect, useRef, useState, type RefObject } from "react";
import { Ellipsis, LogOut, Pencil, Trash2 } from "lucide-react";
import { profileActionClass as actionClass } from "./profileStyles";

type ProfileOptionsMenuProps = {
  buttonRef: RefObject<HTMLButtonElement | null>;
  onEdit: () => void;
  onLogout: () => void;
  onDeleteAccount?: () => void;
};

// The "..." menu next to the username. Delete account is left out when no
// handler is given, as for the test account.
export default function ProfileOptionsMenu({
  buttonRef,
  onEdit,
  onLogout,
  onDeleteAccount,
}: ProfileOptionsMenuProps) {
  const optionsRef = useRef<HTMLDivElement>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);

  // Closes the menu when the user clicks or taps anywhere outside it
  useEffect(() => {
    if (!optionsOpen) return;
    function dismiss(event: PointerEvent) {
      if (!optionsRef.current?.contains(event.target as Node))
        setOptionsOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [optionsOpen]);

  return (
    <div
      ref={optionsRef}
      className="relative shrink-0"
      // Closes the menu when keyboard focus leaves it, and Escape closes it and
      // returns focus to the button
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setOptionsOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOptionsOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label="Profile options"
        aria-expanded={optionsOpen}
        aria-controls="profile-options"
        onClick={() => setOptionsOpen(!optionsOpen)}
        className={`${actionClass} grid size-10 place-items-center justify-center rounded-full p-0`}
      >
        <Ellipsis size={22} aria-hidden="true" />
      </button>
      {optionsOpen && (
        <div
          id="profile-options"
          className="absolute right-0 top-12 z-30 w-44 rounded-xl border border-border-light bg-white p-1.5 shadow-lg dark:border-border-dark dark:bg-surface-dark"
        >
          <button
            type="button"
            onClick={() => {
              onEdit();
              setOptionsOpen(false);
            }}
            className={`${actionClass} flex w-full items-center gap-3 text-left`}
          >
            <Pencil size={16} aria-hidden="true" />
            Edit profile
          </button>
          {onDeleteAccount && (
            <button
              type="button"
              onClick={() => {
                onDeleteAccount();
                setOptionsOpen(false);
              }}
              className={`${actionClass} flex w-full items-center gap-3 text-left text-red-700 dark:text-red-400`}
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete account
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className={`${actionClass} flex w-full items-center gap-3 text-left`}
          >
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
