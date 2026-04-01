import Navbar from '@/components/Navbar'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0a0f0d' }}>
      <Navbar />
      <main style={{
        maxWidth: '900px',
        margin: '0 auto',
        padding: '1.5rem 1rem 2rem',
      }}>
        {children}
      </main>
    </div>
  )
}
