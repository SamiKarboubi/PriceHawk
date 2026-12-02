import { useEffect } from "react"
import { X } from "lucide-react"

/** Accessible dialog: closes on Escape and backdrop click, locks page scroll. */
export default function Modal({ open, onClose, title, children, size = "max-w-3xl" }) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event) => event.key === "Escape" && onClose()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative max-h-[90vh] w-full ${size} animate-fade-in overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8`}>
        <button onClick={onClose} className="btn-ghost absolute right-4 top-4 p-2" aria-label="Close">
          <X className="h-5 w-5" />
        </button>
        {children}
      </div>
    </div>
  )
}
