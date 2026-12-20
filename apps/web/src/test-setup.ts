import '@testing-library/jest-dom/vitest';

// jsdom kennt <dialog>, aber nicht seine Methoden
// (kontrast.test.ts laeuft ohne DOM)
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}
