import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import ibridgeLogo from "../assets/ibridge-logo.png";
import {
  LayoutDashboard,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  Users,
  Package,
  X,
} from 'lucide-react'

interface SidebarProps {
  onClose?: () => void
}

export default function Sidebar({ onClose }: SidebarProps) {
  const [lighthouseOpen, setLighthouseOpen] = useState(true)

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium transition-colors ${
      isActive
        ? 'bg-blue-600 text-white shadow-md shadow-blue-950/20'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`

  return (
    <aside className="flex h-full w-[220px] min-w-[220px] flex-col bg-[#071B3A] text-white">
      {/* BRAND */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
        <img
          src="/src/assets/ibridge-logo.png"
          alt="iBRIDGE"
          className="h-10 w-auto max-w-[165px] object-contain"
        />

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={19} />
          </button>
        )}
      </div>

      {/* NAVIGATION */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2.5 px-3 text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500">
          Main Menu
        </p>

        <nav className="space-y-1.5">
          <NavLink to="/" end className={linkClass} onClick={onClose}>
            <LayoutDashboard size={17} className="shrink-0" />
            <span>Dashboard</span>
          </NavLink>

          <button
            type="button"
            onClick={() => setLighthouseOpen(!lighthouseOpen)}
            aria-expanded={lighthouseOpen}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[13px] font-semibold text-slate-200 transition-colors hover:bg-white/10"
          >
            <span className="flex items-center gap-2.5">
              <FileSpreadsheet size={17} className="shrink-0" />
              Lighthouse
            </span>

            {lighthouseOpen ? (
              <ChevronDown size={15} className="shrink-0 text-slate-400" />
            ) : (
              <ChevronRight size={15} className="shrink-0 text-slate-400" />
            )}
          </button>

          {lighthouseOpen && (
            <div className="ml-4 space-y-1 border-l border-white/10 pl-2.5">
              <NavLink
                to="/lighthouse/sales-register"
                className={linkClass}
                onClick={onClose}
              >
                <FileSpreadsheet size={16} className="shrink-0" />
                <span>Sales Register</span>
              </NavLink>

              <NavLink
                to="/lighthouse/customer-mapping"
                className={linkClass}
                onClick={onClose}
              >
                <Users size={16} className="shrink-0" />
                <span>Customer Mapping</span>
              </NavLink>

              <NavLink
                to="/lighthouse/product-mapping"
                className={linkClass}
                onClick={onClose}
              >
                <Package size={16} className="shrink-0" />
                <span>Product Mapping</span>
              </NavLink>
            </div>
          )}
        </nav>
      </div>

      {/* FOOTER */}
      <div className="shrink-0 border-t border-white/10 px-4 py-4">
        <p className="text-[11px] font-semibold tracking-wide text-slate-300">
          STRIDE
        </p>
        <p className="mt-1 text-[10px] leading-4 text-slate-500">
          Sales, Tracking, Routing & Integrated Distribution Engine
        </p>
      </div>
    </aside>
  )
}
