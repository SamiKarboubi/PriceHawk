import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { errorMessage } from "../api"
import AuthLayout, { Field, PasswordField } from "../components/AuthLayout"
import { Alert, Spinner } from "../components/Feedback"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"

const EMPTY = { username: "", email: "", password: "", confirm: "" }

export default function Register() {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const { register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    if (form.password !== form.confirm) {
      setErrors({ confirm: "Passwords do not match." })
      return
    }
    setSubmitting(true)
    setErrors({})
    try {
      await register({ username: form.username.trim(), email: form.email.trim(), password: form.password })
      toast.success("Your account is ready. Happy deal hunting!")
      const from = location.state?.from
      navigate(from ? `${from.pathname}${from.search ?? ""}` : "/", { replace: true })
    } catch (err) {
      const data = err.response?.data
      if (data && typeof data === "object" && !data.detail) {
        // Field errors from the API: {"email": ["..."], "password": ["..."]}
        setErrors(Object.fromEntries(Object.entries(data).map(([field, messages]) => [field, [].concat(messages)[0]])))
      } else {
        setErrors({ form: errorMessage(err) })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Save products, follow their price and never overpay again."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" state={location.state} className="font-semibold text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        {(errors.form || errors.non_field_errors) && <Alert>{errors.form || errors.non_field_errors}</Alert>}
        <Field
          label="Username"
          id="username"
          name="username"
          autoComplete="username"
          value={form.username}
          onChange={update}
          error={errors.username}
          required
        />
        <Field
          label="Email"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={update}
          error={errors.email}
          required
        />
        <PasswordField
          label="Password"
          id="password"
          name="password"
          autoComplete="new-password"
          value={form.password}
          onChange={update}
          error={errors.password}
          required
        />
        <PasswordField
          label="Confirm password"
          id="confirm"
          name="confirm"
          autoComplete="new-password"
          value={form.confirm}
          onChange={update}
          error={errors.confirm}
          required
        />
        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {submitting && <Spinner className="h-4 w-4" />}
          Create account
        </button>
      </form>
    </AuthLayout>
  )
}
