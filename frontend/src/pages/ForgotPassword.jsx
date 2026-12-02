import { useState } from "react"
import { Link } from "react-router-dom"
import { api, errorMessage } from "../api"
import AuthLayout, { Field } from "../components/AuthLayout"
import { Alert, Spinner } from "../components/Feedback"

export default function ForgotPassword() {
  const [email, setEmail] = useState("")
  const [status, setStatus] = useState({ type: "", message: "" })
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      const { detail } = await api.requestPasswordReset(email.trim())
      setStatus({ type: "success", message: detail })
    } catch (err) {
      setStatus({ type: "error", message: errorMessage(err) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter the email of your account and we will send you a reset link."
      footer={
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        {status.message && <Alert type={status.type}>{status.message}</Alert>}
        <Field
          label="Email"
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {submitting && <Spinner className="h-4 w-4" />}
          Send reset link
        </button>
      </form>
    </AuthLayout>
  )
}
