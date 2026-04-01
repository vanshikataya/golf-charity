'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const links = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/scores', label: 'Scores' },
  { href: '/subscription', label: 'Membership' },
  { href: '/verification', label: 'Verification' },
  { href: '/charity', label: 'Charity' },
  { href: '/draw', label: 'Draw' },
]

export default function Navbar() {
  const path = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <nav
      style={{
        borderBottom: '1px solid #1e2d21',
        backgroundColor: 'rgba(10,15,13,0.9)',
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}
    >
      <div
        style={{
          maxWidth: '900px',
          margin: '0 auto',
          padding: '0 1rem',
          minHeight: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <Link
          href="/dashboard"
          style={{
            fontFamily: 'Playfair Display, serif',
            fontSize: '1.25rem',
            fontWeight: '900',
            color: '#4ade80',
            textDecoration: 'none',
          }}
        >
          GolfGives
        </Link>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            flexWrap: 'wrap',
            width: '100%',
            justifyContent: 'flex-end',
          }}
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              style={{
                padding: '0.5rem 0.875rem',
                borderRadius: '0.5rem',
                fontSize: '0.875rem',
                fontWeight: '500',
                textDecoration: 'none',
                transition: 'all 0.2s',
                backgroundColor: path === link.href ? 'rgba(34,197,94,0.1)' : 'transparent',
                color: path === link.href ? '#4ade80' : '#9ca3af',
              }}
            >
              {link.label}
            </Link>
          ))}

          <button
            onClick={signOut}
            style={{
              marginLeft: '0.5rem',
              fontSize: '0.875rem',
              color: '#6b7280',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '0.5rem 0.75rem',
              borderRadius: '0.5rem',
              transition: 'color 0.2s',
            }}
            onMouseOver={(event) => {
              event.currentTarget.style.color = '#f87171'
            }}
            onMouseOut={(event) => {
              event.currentTarget.style.color = '#6b7280'
            }}
          >
            Sign Out
          </button>
        </div>
      </div>
    </nav>
  )
}
