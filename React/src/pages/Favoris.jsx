"use client"

import { useState, useEffect } from "react"
import ProductCard from "../components/ProductCard"
import axiosInstance from "../components/axiosInstance"

function Favoris() {
  const [favoris, setFavoris] = useState([])
  const [loading, setLoading] = useState(false)

  const handlesuppfavori = async (id) => {
    try {
      await axiosInstance.post("http://127.0.0.1:8000/api/supp_favori/", { produit_id: id })
      const updatedFavoris = favoris.filter((favori) => favori.id !== id)
      setFavoris(updatedFavoris)
    } catch (err) {
      console.error(err)
    }
  }

  const getFavoris = async () => {
    const token = localStorage.getItem("access_token")
    if (!token) return
    try {
      const res = await axiosInstance.get("http://127.0.0.1:8000/api/favoris/")
      const favs = res.data.favoris.map((f) => f.product)
      setFavoris(favs)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    getFavoris()
  }, [])

  const verifyPrice = async () => {
    try {
      setLoading(true)
      await axiosInstance.get("/api/verify_price")
      await getFavoris()
      setLoading(false)
    } catch (err) {
      console.error(err)
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <header className="flex justify-between items-center py-6 mb-8 border-b border-gray-200">
          <a href="/" className="text-2xl font-extrabold text-blue-600 hover:text-blue-700 transition-colors">
            ComparaTech
          </a>
          <div className="flex items-center space-x-4">
            <a href="/" className="text-blue-600 hover:text-blue-700 font-medium transition-colors">
              Accueil
            </a>
          </div>
        </header>

        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-gray-800 relative pb-3 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-1 after:w-20 after:bg-blue-600">
            Mes produits favoris
          </h2>

          <button
            onClick={verifyPrice}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition-colors flex items-center"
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
                Vérification en cours...
              </>
            ) : (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 mr-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Vérifier les prix
              </>
            )}
          </button>
        </div>

        {favoris.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-10 text-center my-12 border border-gray-100">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-16 w-16 mx-auto text-gray-400 mb-4"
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
            <p className="text-gray-600 text-lg mb-6">Vous n'avez pas encore de produits favoris</p>
            <a
              href="/"
              className="inline-flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              Découvrir des produits
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 my-8">
            {favoris.map((favori) => (
              <div key={favori.id} className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100">
                <div className="p-4">
                  <ProductCard product={favori} />
                  <div className="mt-3 flex items-center text-xs text-gray-500">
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
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    Date du Scraping : {favori.date}
                  </div>
                  <button
                    onClick={() => handlesuppfavori(favori.id)}
                    className="mt-3 w-full py-2 px-4 bg-red-100 text-red-600 rounded-lg text-sm font-medium hover:bg-red-200 transition-colors flex items-center justify-center"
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
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                    Supprimer des favoris
                  </button>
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

export default Favoris
