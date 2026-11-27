export default function SuccessToast({ message }: { message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-8 left-4 right-4 z-50 sm:bottom-12 sm:left-auto sm:right-8 sm:w-full sm:max-w-md"
    >
      {message && (
        <p className="rounded-lg border border-gray-300 bg-white px-5 py-4 text-base leading-relaxed wrap-anywhere text-gray-800 shadow-lg dark:border-border-dark dark:bg-surface-dark dark:text-accent-dark">
          {message}
        </p>
      )}
    </div>
  );
}
