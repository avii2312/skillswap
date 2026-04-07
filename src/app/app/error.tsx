'use client'

import { useEffect } from 'react'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error) }, [error])

  return (
    <div className="min-h-screen bg-[#FFF8F0] flex items-center justify-center p-4">
      <div className="border-3 border-[#1a1a2e] shadow-[6px_6px_0px_#1a1a2e] bg-white rounded-2xl p-8 max-w-md text-center">
        <h2 className="text-2xl font-black text-[#1a1a2e] mb-3">oops, something broke</h2>
        <p className="text-gray-600 mb-6">don&apos;t worry bestie, just try again</p>
        <button onClick={reset} className="px-6 py-3 bg-[#FF2E97] text-white font-bold rounded-xl border-2 border-[#1a1a2e] shadow-[4px_4px_0px_#1a1a2e] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#1a1a2e] transition-all">
          try again
        </button>
      </div>
    </div>
  )
}
