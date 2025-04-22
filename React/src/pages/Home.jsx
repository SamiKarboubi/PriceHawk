"use client"

import { useState, useEffect } from "react"
import ProductCard from "../components/ProductCard"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import { jwtDecode } from "jwt-decode"
import axiosInstance from "../components/axiosInstance"

function Home() {
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const [sort, setSort] = useState("")
  const [loading, setLoading] = useState(false)
  const [aiResponse, setAiResponse] = useState("")
  const [userInput, setUserInput] = useState("")
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [favoris, setFavoris] = useState([])

  useEffect(() => {
    const getFavoris = async () => {
      const token = localStorage.getItem("access_token")
      if (!token) return
      try {
        const res = await axiosInstance.get("/api/favoris/")
        const ids = res.data.favoris.map((f) => f.product.id)
        console.log(ids)
        setFavoris(ids)
      } catch (err) {
        console.error(err)
      }
    }
    getFavoris()
  }, [])

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("access_token")
      if (!token) return

      try {
        const res = await axiosInstance.get("/api/check_auth/")
        if (res.data.authenticated) {
          setIsAuthenticated(true)
          const decoded = jwtDecode(token)
          console.log(decoded)
        }
      } catch (err) {
        console.error(err)
      }
    }

    checkAuth()
  }, [])

  const handleAIRequest = async () => {
    if (!userInput.trim()) return
    setLoading(true)
    try {
      const res = await axios.post("http://127.0.0.1:8000/api/ai/", { user_input: userInput })

      setAiResponse(res.data.response)
    } catch (error) {
      setAiResponse("Une erreur est survenue.")
    }
    setLoading(false)
  }

  const logout = () => {
    localStorage.removeItem("access_token")
    localStorage.removeItem("refresh_token")
    delete axios.defaults.headers.common["Authorization"]
    navigate("/login")
  }

  const handlesuppfavori = async (id) => {
    try {
      const token = localStorage.getItem("access_token")
      const res = await axiosInstance.post("http://127.0.0.1:8000/api/supp_favori/", { produit_id: id })

      const updatedFavoris = favoris.filter((favori) => favori !== id)
      setFavoris(updatedFavoris)
    } catch (err) {
      console.error(err)
    }
  }

  const handleaddfavori = async (id) => {
    try {
      const token = localStorage.getItem("access_token")
      const res = await axiosInstance.post("http://127.0.0.1:8000/add_favori/", { produit_id: id })
      setFavoris((prevFavoris) => [...prevFavoris, id])
      console.log(res.data)
    } catch (err) {
      alert("Une erreur est survenue: " + err.message)
      console.error(err)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!search.trim()) return
    navigate(`/recherche?product=${encodeURIComponent(search)}&sort=${sort}`)
  }

  const [products, setProducts] = useState({
    amazon: [],
    alternate: [],
    ldlc: [],
    materiel: [],
  })
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await axios.get("http://127.0.0.1:8000/api/home/")
        setProducts(res.data)
      } catch (err) {
        console.error(err)
      }
    }
    fetchProducts()
  }, [])
  console.log(products.alternate)
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <header className="flex justify-between items-center py-6 mb-8 border-b border-gray-200">
          <a href="/" className="text-2xl font-extrabold text-blue-600 hover:text-blue-700 transition-colors">
            ComparaTech
          </a>
          <div className="flex items-center space-x-4">
            <a href="/favoris" className="text-blue-600 hover:text-blue-700 font-medium transition-colors">
              Favoris
            </a>
            <span className="text-gray-300">|</span>
            {isAuthenticated ? (
              <button onClick={logout} className="text-blue-600 hover:text-blue-700 font-medium transition-colors">
                Se déconnecter
              </button>
            ) : (
              <button
                onClick={() => {
                  navigate("login/")
                }}
                className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
              >
                Se connecter
              </button>
            )}
          </div>
        </header>

        <h2 className="text-3xl font-bold text-gray-800 mb-8 relative pb-3 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-1 after:w-20 after:bg-blue-600">
          Trouvez les meilleurs prix pour vos produits high-tech
        </h2>

        <form
          onSubmit={handleSubmit}
          className="max-w-3xl mx-auto my-10 flex rounded-lg overflow-hidden shadow-lg border border-gray-100"
        >
          <input
            name="product"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            type="text"
            placeholder="Rechercher un produit..."
            required
            className="flex-1 py-4 px-6 outline-none text-gray-700 placeholder-gray-400"
          />
          <select
            name="sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="py-4 px-4 bg-white border-l border-gray-200 text-gray-700 outline-none cursor-pointer"
          >
            <option value="">Trier par</option>
            <option value="prix_asc">Prix croissant</option>
            <option value="prix_desc">Prix décroissant</option>
          </select>
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 font-semibold transition-colors"
          >
            Rechercher
          </button>
        </form>

        <div className="max-w-3xl mx-auto my-12 bg-white p-6 rounded-xl shadow-md">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Assistant IA</h3>
          <label htmlFor="area" className="block mb-3 font-medium text-gray-700">
            Décrivez ce dont vous avez besoin et notre IA vous recommandera des produits adaptés
          </label>
          <textarea
            id="area"
            onChange={(e) => setUserInput(e.target.value)}
            value={userInput}
            placeholder="Je cherche un PC portable pour faire de la programmation, un peu de montage vidéo et qui soit léger pour les déplacements."
            className="w-full p-4 border border-gray-300 rounded-lg resize-y min-h-[120px] text-gray-700 outline-none transition-all focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          ></textarea>
          <button
            onClick={handleAIRequest}
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-colors flex items-center justify-center"
            disabled={loading}
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Chargement...
              </>
            ) : (
              "Obtenir des recommandations"
            )}
          </button>
          {aiResponse && (
            <div
              className="mt-6 p-5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 shadow-inner"
              style={{ whiteSpace: "pre-wrap" }}
            >
              {aiResponse}
            </div>
          )}
        </div>

        <h2 className="text-3xl font-bold text-gray-800 mb-8 relative pb-3 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-1 after:w-20 after:bg-blue-600">
          Les meilleures ventes
        </h2>
        {!Object.values(products).every((arr) => arr.length > 0) ? (
          <div className="flex flex-col items-center justify-center py-16">
            <svg
              className="animate-spin h-12 w-12 text-blue-600 mb-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <h2 className="text-xl font-medium text-gray-600">
              Patientez quelques instants, le scraping est en cours...
            </h2>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 my-8">
            {["amazon", "alternate", "ldlc", "materiel"].map((site) => (
              <div key={site} className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100">
                <h2 className="text-lg font-bold text-center text-white bg-blue-600 py-3">{site.toUpperCase()}</h2>
                <div className="p-4 space-y-4">
                  {products[site].length === 0 ? (
                    <p className="text-center text-gray-500 py-4">Aucun produit trouvé pour {site}</p>
                  ) : (
                    products[site].map((product) => (
                      <div key={product.id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                        <ProductCard product={product} />
                        {favoris.includes(product.id) ? (
                          <button
                            onClick={() => handlesuppfavori(product.id)}
                            className="mt-2 w-full py-2 px-4 bg-red-100 text-red-600 rounded-lg text-sm font-medium hover:bg-red-200 transition-colors flex items-center justify-center"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4 mr-1"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                            Retirer des favoris
                          </button>
                        ) : (
                          <button
                            onClick={() => handleaddfavori(product.id)}
                            className="mt-2 w-full py-2 px-4 bg-blue-100 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-200 transition-colors flex items-center justify-center"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4 mr-1"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                              />
                            </svg>
                            Ajouter aux favoris
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <footer className="mt-16 pt-8 border-t border-gray-200 text-center text-gray-500">
          <p className="pb-8">&copy; 2025 ComparaTech - Tous droits réservés</p>
        </footer>
      </div>
    </div>
  )
}
export default Home
