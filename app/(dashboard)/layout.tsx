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
        padding: '2rem 1rem',
      }}>
        {children}
      </main>
    </div>
  )
}