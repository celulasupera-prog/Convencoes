import axios from 'axios'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
  headers: { 'Content-Type': 'application/json' },
})

// Inject JWT on every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('mte_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

// Redirect to login on 401; retry automático quando o backend gratuito
// está acordando (erro de rede ou 502/503), até 3 tentativas.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config
    const status = error.response?.status
    const retryable = !error.response || status === 502 || status === 503
    if (config && retryable && config.method === 'get') {
      config.__retryCount = (config.__retryCount || 0) + 1
      if (config.__retryCount <= 3) {
        await new Promise((resolve) =>
          setTimeout(resolve, config.__retryCount * 4000),
        )
        return api(config)
      }
    }
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('mte_token')
      localStorage.removeItem('mte_user')
      window.location.href = '/'
    }
    return Promise.reject(error)
  }
)

export default api
