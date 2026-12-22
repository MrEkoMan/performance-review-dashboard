// Cross-component signal that 1:1 records changed (created / updated /
// deleted) so the docked overdue 1:1 panel can refresh its queue without a
// page reload. Kept in its own module so fast-refresh does not complain about
// non-component exports from component files.
export const ONE_ON_ONES_CHANGED_EVENT = "one-on-ones-changed";

export function notifyOneOnOnesChanged() {
  window.dispatchEvent(new Event(ONE_ON_ONES_CHANGED_EVENT));
}
