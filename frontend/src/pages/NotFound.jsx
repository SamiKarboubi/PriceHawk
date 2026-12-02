import { Link } from "react-router-dom"
import { Compass, Home } from "lucide-react"
import { EmptyState } from "../components/Feedback"
import Layout from "../components/Layout"

export default function NotFound() {
  return (
    <Layout>
      <div className="container-page mt-16">
        <EmptyState
          icon={Compass}
          title="Page not found"
          description="The page you are looking for does not exist or has been moved."
          action={
            <Link to="/" className="btn-primary">
              <Home className="h-4 w-4" /> Back home
            </Link>
          }
        />
      </div>
    </Layout>
  )
}
