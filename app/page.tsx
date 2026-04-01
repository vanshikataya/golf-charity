import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0a0f0d] flex flex-col items-center justify-center px-4 relative overflow-hidden">

      {/* Background glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-green-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="text-center max-w-2xl relative z-10">

        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-4 py-1.5 text-green-400 text-sm mb-8">
          ⛳ Charity Golf Platform
        </div>

        {/* Headline */}
        <h1 className="font-display text-6xl md:text-7xl font-black mb-6 leading-tight">
          Play Golf.
          <span className="text-green-400"> Give Back.</span>
          <br />Win Together.
        </h1>

        <p className="text-gray-400 text-lg mb-10 leading-relaxed">
          Track your scores, support the charities you love,
          and enter weekly draws — all in one place.
        </p>

        {/* CTA Buttons */}
        <div className="flex gap-4 justify-center flex-wrap">
          <Link href="/signup" className="btn-primary text-lg px-8 py-3">
            Get Started →
          </Link>
          <Link href="/login" className="btn-ghost text-lg px-8 py-3">
            Sign In
          </Link>
        </div>

      </div>
    </main>
  )
}