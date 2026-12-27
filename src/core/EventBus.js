export const Events = {
  DOCK: "cargo:docked",
  HIT: "cargo:hit",
  BOUNCE: "cargo:bounce",
  RESET: "cargo:rescue",
};
export const bus = new EventTarget();
export function emit(type, detail) {
  bus.dispatchEvent(new CustomEvent(type, { detail }));
}
