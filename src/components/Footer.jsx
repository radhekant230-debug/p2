import { Link } from 'react-router-dom'
import { Instagram, Facebook } from 'lucide-react'

const columns = [
  {
    title: 'Customer Care',
    links: [
      { label: 'Contact Us', to: '/contact' },
      { label: 'Shipping', to: '/shipping' },
      { label: 'Returns & Exchange', to: '/returns-exchange' },
      { label: 'Jewellery Care', to: '/jewellery-care' },
      { label: 'FAQ', to: '/faq' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', to: '/privacy' },
      { label: 'Terms', to: '/terms' },
      { label: 'Cookie Policy', to: '/cookie-policy' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <span className="brand-name">ZEYURA</span>
            <span className="brand-sub">BY ANSHIKA</span>
            <p className="footer-brand-text">
              Curated fine &amp; imitation jewellery, everyday accessories, and modern
              electronics — handpicked for effortless style and utility.
            </p>
            <div className="footer-social">
              <a
                href="https://www.instagram.com/zeyurabyanshika/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                <Instagram size={18} strokeWidth={1.2} />
              </a>
              <a
                href="https://www.facebook.com/pankhbyrj/reels/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
              >
                <Facebook size={18} strokeWidth={1.2} />
              </a>
            </div>
          </div>

          {columns.map((col) => (
            <div className="footer-col" key={col.title}>
              <h4>{col.title}</h4>
              <ul>
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Zeyura by Anshika. All rights reserved.</span>
          <span className="footer-bottom-note">
            Fine &amp; Imitation Jewellery · Accessories · Modern Electronics
          </span>
        </div>
      </div>
    </footer>
  )
}
