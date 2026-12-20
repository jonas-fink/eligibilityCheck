import { useEffect, useId, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Ein modaler Dialog auf dem nativen <dialog>: Fokusfalle, Escape und Rueckgabe
 * des Fokus kommen vom Browser. Wechselt der Titel, ist es ein neuer Schritt, und
 * der Fokus geht auf die Ueberschrift (WCAG 2.4.3).
 */
export function Dialog({
  offen,
  titel,
  onSchliessen,
  children,
}: {
  offen: boolean;
  titel: string;
  onSchliessen: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const ueberschrift = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (offen && !dialog.current?.open) dialog.current?.showModal();
    if (!offen && dialog.current?.open) dialog.current.close();
  }, [offen]);
  useEffect(() => {
    if (!offen) return;
    ueberschrift.current?.focus();
    dialog.current?.scrollTo?.(0, 0);
  }, [offen, titel]);

  return (
    <dialog ref={dialog} className="dialog" aria-labelledby={id} onClose={onSchliessen}>
      {offen && (
        <>
          <div className="mb-4 flex items-start justify-between gap-3">
            <h2 id={id} ref={ueberschrift} tabIndex={-1} className="pt-1.5 text-2xl outline-none">
              {titel}
            </h2>
            <button
              type="button"
              aria-label={t('konto.schliessen')}
              onClick={onSchliessen}
              className="bedienbar -mt-1 -mr-2 grid shrink-0 cursor-pointer place-items-center rounded-full hover:bg-[var(--color-muted)]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          {children}
        </>
      )}
    </dialog>
  );
}
