import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { errorMessage } from "../api"
import AuthLayout, { Field, PasswordField } from "../components/AuthLayout"
import { Alert, Spinner } from "../components/Feedback"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"

export default function Login() {
  const [form, setForm] = useState({ username: "", password: "" })
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError("")
    try {
      const user = await login(form.username.trim(), form.password)
      toast.success(`Welcome back, ${user?.username ?? form.username}!`)
      const from = location.state?.from
      navigate(from ? `${from.pathname}${from.search ?? ""}` : "/", { replace: true })
    } catch (err) {
      setError(err.response?.status === 401 ? "Incorrect username or password." : errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to manage your favorites and track prices."
      footer={
        <>
          New to PriceHawk?{" "}
          <Link to="/register" state={location.state} className="font-semibold text-brand-600 hover:text-brand-700">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <Field
          label="Username"
          id="username"
          name="username"
          autoComplete="username"
          value={form.username}
          onChange={update}
          required
        />
        <div>
          <PasswordField
            label="Password"
            id="password"
            name="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update}
            required
          />
          <div className="mt-2 text-right">
            <Link to="/forgot-password" className="text-sm font-medium text-brand-600 hover:text-brand-700">
              Forgot password?
            </Link>
          </div>
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
          {submitting && <Spinner className="h-4 w-4" />}
          Sign in
        </button>
      </form>
    </AuthLayout>
  )
}
