
import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Menu, Bell, Search } from 'lucide-react'
import Sidebar from './Sidebar'

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  const pageTitle =
    location.pathname === '/'
      ? 'Dashboard'
      : location.pathname.includes('sales-register')
        ? 'Sales Register'
        : 'Lighthouse'

  return (
    <div className="flex min-h-screen bg-[#F3F6FA]">
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          />
          <div className="relative z-10">
            <Sidebar onClose={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={22} />
            </button>

            <div>
              <h1 className="text-lg font-bold text-[#10284C]">
                {pageTitle}
              </h1>
              <p className="hidden text-xs text-slate-400 sm:block">
                STRIDE / {pageTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
              <Search size={16} className="text-slate-400" />
              <input
                placeholder="Search..."
                className="w-36 bg-transparent text-sm outline-none"
              />
            </div>

            <button className="relative rounded-xl p-2.5 text-slate-500 hover:bg-slate-100">
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-green-500" />
            </button>

            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0D3975] text-sm font-bold text-white">
              A
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] p-5 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
