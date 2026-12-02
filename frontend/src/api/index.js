import client from "./client"

const data = (request) => request.then((response) => response.data)

export const api = {
  // Authentication
  login: (username, password) => data(client.post("/auth/token/", { username, password })),
  register: (payload) => data(client.post("/auth/register/", payload)),
  me: () => data(client.get("/auth/me/")),
  requestPasswordReset: (email) => data(client.post("/auth/password-reset/", { email })),
  confirmPasswordReset: (payload) => data(client.post("/auth/password-reset/confirm/", payload)),

  // Products
  search: (query, page = 1) => data(client.get("/products/search/", { params: { q: query, page } })),
  bestSellers: () => data(client.get("/products/best-sellers/")),
  priceHistory: (productId) => data(client.get(`/products/${productId}/history/`)),

  // Favorites
  favorites: () => data(client.get("/favorites/")),
  addFavorite: (productId) => data(client.post("/favorites/", { product_id: productId })),
  removeFavorite: (productId) => client.delete(`/favorites/${productId}/`),
  refreshFavoritePrices: () => data(client.post("/favorites/refresh-prices/")),

  // AI assistant
  recommend: (prompt) => data(client.post("/ai/recommend/", { prompt })).then((res) => res.response),
  describe: (product) => data(client.post("/ai/describe/", { product })).then((res) => res.response),

  // Admin
  adminStats: () => data(client.get("/admin/stats/")),
}

export { errorMessage } from "./client"
