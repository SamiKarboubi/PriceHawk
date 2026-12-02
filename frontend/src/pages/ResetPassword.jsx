import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { api, errorMessage } from "../api"
import AuthLayout, { PasswordField } from "../components/AuthLayout"
import { Alert, Spinner } from "../components/Feedback"

export default function ResetPassword() {
  const { uid, token } = useParams()
  const [form, setForm] = useState({ password: "", confirm: "" })
  const [status, setStatus] = useState({ type: "", message: "" })
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    if (form.password !== form.confirm) {
      setStatus({ type: "error", message: "Passwords do not match." })
      return
    }
    setSubmitting(true)
    try {
      const { detail } = await api.confirmPasswordReset({ uid, token, new_password: form.password })
      setStatus({ type: "success", message: detail })
      setDone(true)
    } catch (err) {
      setStatus({ type: "error", message: errorMessage(err) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick a strong password you do not use anywhere else."
      footer={
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Back to sign in
        </Link>
      }
    >
      {done ? (
        <div className="space-y-5">
          <Alert type="success">{status.message}</Alert>
          <Link to="/login" className="btn-primary w-full py-3">
            Sign in with your new password
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          {status.message && <Alert type={status.type}>{status.message}</Alert>}
          <PasswordField
            label="New password"
            id="password"
            name="password"
            autoComplete="new-password"
            value={form.password}
            onChange={update}
            required
          />
          <PasswordField
            label="Confirm new password"
            id="confirm"
            name="confirm"
            autoComplete="new-password"
            value={form.confirm}
            onChange={update}
            required
          />
          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting && <Spinner className="h-4 w-4" />}
            Update password
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
