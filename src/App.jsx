import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import Header from './components/Header'
import Footer from './components/Footer'
import SearchOverlay from './components/SearchOverlay'
import CartDrawer from './components/CartDrawer'
import ScrollToTop from './components/ScrollToTop'
import { prefersReducedMotion } from './lib/motionPref'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Collections from './pages/Collections'
import ProductDetails from './pages/ProductDetails'
import About from './pages/About'
import Contact from './pages/Contact'
import Wishlist from './pages/Wishlist'
import Cart from './pages/Cart'
import SearchPage from './pages/SearchPage'
import Account from './pages/Account'
import Checkout from './pages/Checkout'
import OrderStatus from './pages/OrderStatus'
import NotFound from './pages/NotFound'
import {
  CookiePolicy,
  FaqPage,
  JewelleryCareGuide,
  PrivacyPolicy,
  ReturnsExchangePolicy,
  ShippingPolicy,
  TermsConditions,
} from './pages/PolicyPages'
import InventoryModule from './inventory/InventoryModule'
import AdminLogin from './inventory/components/AdminLogin'
import ProtectedRoute from './inventory/components/ProtectedRoute'
import LaunchingSoonModal from './components/LaunchingSoonModal'

export default function App() {
  const location = useLocation()

  return (
    <>
      <ScrollToTop />
      <Header />

      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname + location.search}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
        >
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/necklaces" element={<Shop initialCategory="necklaces" />} />
            <Route path="/earrings" element={<Shop initialCategory="earrings" />} />
            <Route path="/bangles" element={<Shop initialCategory="bangles" />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/product/:slug" element={<ProductDetails />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/shipping" element={<ShippingPolicy />} />
            <Route path="/returns-exchange" element={<ReturnsExchangePolicy />} />
            <Route path="/jewellery-care" element={<JewelleryCareGuide />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsConditions />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/account" element={<Account />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order/:orderId" element={<OrderStatus />} />
            <Route path="/zeyura-admin-login" element={<AdminLogin />} />
            <Route
              path="/zeyura-admin-portal/*"
              element={
                <ProtectedRoute>
                  <InventoryModule />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.main>
      </AnimatePresence>

      <Footer />
      <SearchOverlay />
      <CartDrawer />
      <LaunchingSoonModal />
    </>
  )
}
