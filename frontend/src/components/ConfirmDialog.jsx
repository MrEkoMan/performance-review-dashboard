import { Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from "@mui/material";

// ConfirmDialog replaces window.confirm with a themed, screen-reader-friendly
// dialog. destructive=true renders the confirm action in red.
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
    >
      <DialogTitle id="confirm-dialog-title">{title}</DialogTitle>
      <DialogContent>
        <DialogContentText id="confirm-dialog-description">
          {message}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <button type="button" className="secondary-button" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={destructive ? "danger-button" : ""}
          onClick={onConfirm}
          autoFocus
        >
          {confirmLabel}
        </button>
      </DialogActions>
    </Dialog>
  );
}
