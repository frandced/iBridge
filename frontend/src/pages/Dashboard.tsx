import {
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Database,
  ArrowUpRight,
  Clock3,
  TrendingUp,
  TrendingDown,
  Activity,
  CalendarDays,
  ChevronRight,
  FileCheck2,
  UploadCloud,
  RefreshCw,
  CircleAlert,
  Zap,
} from 'lucide-react'

const stats = [
  {
    label: 'Total Documents',
    value: '1,248',
    description: 'Processed sales documents',
    change: '+12.8%',
    positive: true,
    icon: FileSpreadsheet,
    iconColor: 'bg-blue-50/90 text-blue-600',
    barColor: 'bg-blue-500',
    progress: '82%',
  },
  {
    label: 'Successfully Processed',
    value: '1,106',
    description: '88.6% validation success rate',
    change: '+8.4%',
    positive: true,
    icon: CheckCircle2,
    iconColor: 'bg-emerald-50/90 text-emerald-600',
    barColor: 'bg-emerald-500',
    progress: '88.6%',
  },
  {
    label: 'Pending Validation',
    value: '86',
    description: 'Awaiting review and approval',
    change: '6.9% of total',
    positive: false,
    icon: AlertCircle,
    iconColor: 'bg-amber-50/90 text-amber-600',
    barColor: 'bg-amber-500',
    progress: '6.9%',
  },
  {
    label: 'Odoo Integration',
    value: 'Ready',
    description: 'Integration status',
    change: 'Connection healthy',
    positive: true,
    icon: Database,
    iconColor: 'bg-indigo-50/90 text-indigo-600',
    barColor: 'bg-cyan-500',
    progress: '100%',
  },
]

const weeklyActivity = [
  { day: 'Mon', value: 142 },
  { day: 'Tue', value: 168 },
  { day: 'Wed', value: 154 },
  { day: 'Thu', value: 192 },
  { day: 'Fri', value: 216 },
  { day: 'Sat', value: 185 },
  { day: 'Sun', value: 191 },
]

const recentActivity = [
  {
    title: 'Sales register uploaded',
    detail: 'SalesRegister_CAS_2026-12-23.csv',
    time: '10:42 AM',
    status: 'Received',
    tone: 'blue',
    icon: UploadCloud,
  },
  {
    title: 'Document validation completed',
    detail: '118 documents passed validation',
    time: '10:39 AM',
    status: 'Successful',
    tone: 'green',
    icon: CheckCircle2,
  },
  {
    title: 'Odoo load file generated',
    detail: '118 records prepared for integration',
    time: '10:32 AM',
    status: 'Ready',
    tone: 'indigo',
    icon: FileCheck2,
  },
  {
    title: 'Validation review required',
    detail: '6 documents need attention',
    time: '09:58 AM',
    status: 'Review',
    tone: 'amber',
    icon: CircleAlert,
  },
]

const quickLinks = [
  {
    title: 'Sales Register',
    description: 'Upload, validate, and process sales register files.',
    icon: FileSpreadsheet,
    iconColor: 'text-blue-600',
    iconBg: 'bg-blue-50',
    href: '/lighthouse/sales-register',
    action: 'Open workspace',
  },
  {
    title: 'Odoo Integration',
    description: 'Review integration readiness and prepared output files.',
    icon: Database,
    iconColor: 'text-indigo-600',
    iconBg: 'bg-indigo-50',
    href: '#integration-status',
    action: 'View status',
  },
]

const statusSegments = [
  { label: 'Successfully processed', value: '1,106', percent: 88.6, color: '#10B981' },
  { label: 'Pending validation', value: '86', percent: 6.9, color: '#F59E0B' },
  { label: 'Needs correction', value: '56', percent: 4.5, color: '#F87171' },
]

const toneClasses: Record<string, { icon: string; badge: string; dot: string }> = {
  blue: {
    icon: 'bg-blue-50 text-blue-600',
    badge: 'bg-blue-50 text-blue-700',
    dot: 'bg-blue-500',
  },
  green: {
    icon: 'bg-emerald-50 text-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700',
    dot: 'bg-emerald-500',
  },
  indigo: {
    icon: 'bg-indigo-50 text-indigo-600',
    badge: 'bg-indigo-50 text-indigo-700',
    dot: 'bg-indigo-500',
  },
  amber: {
    icon: 'bg-amber-50 text-amber-600',
    badge: 'bg-amber-50 text-amber-700',
    dot: 'bg-amber-500',
  },
}

export default function Dashboard() {
  const maxActivity = Math.max(...weeklyActivity.map((item) => item.value))

  return (
    <div className="dashboard-root relative isolate min-h-full space-y-6 overflow-x-clip bg-[radial-gradient(ellipse_at_top_left,rgba(0,184,212,0.10),transparent_32%),radial-gradient(ellipse_at_top_right,rgba(8,120,201,0.09),transparent_34%),linear-gradient(135deg,#EEF4FA_0%,#F7FAFD_52%,#EAF2F8_100%)] p-3 text-[#172B49] sm:space-y-7 sm:p-5 xl:p-6">

      <style>{`
        /* 14-inch laptop layout: retain the visual style, but use the
           available height more efficiently. Large desktop remains unchanged. */
        @media screen and (min-width: 1280px) and (max-width: 1600px) {
          .dashboard-root {
            padding: 16px !important;
            row-gap: 18px !important;
          }
          .dashboard-root > .dashboard-hero {
            margin-top: 0 !important;
          }

          .dashboard-hero {
            padding: 22px 26px !important;
            border-radius: 20px !important;
          }
          .dashboard-hero-content {
            align-items: center !important;
            gap: 18px 24px !important;
          }
          .dashboard-hero-copy {
            max-width: 590px !important;
          }
          .dashboard-hero-copy > div:first-child {
            margin-bottom: 10px !important;
            padding: 5px 11px !important;
            font-size: 9px !important;
          }
          .dashboard-hero-copy h1 {
            font-size: 30px !important;
            line-height: 1.15 !important;
          }
          .dashboard-hero-copy p {
            margin-top: 9px !important;
            font-size: 12px !important;
            line-height: 1.5 !important;
          }
          .dashboard-hero-side {
            flex: 0 0 auto !important;
            flex-wrap: nowrap !important;
            gap: 10px !important;
          }
          .dashboard-hero-chip {
            min-width: 210px !important;
            padding: 11px 13px !important;
            border-radius: 12px !important;
          }
          .dashboard-hero-chip > div:first-child {
            font-size: 9px !important;
            line-height: 1.3 !important;
          }
          .dashboard-hero-chip > div:last-child {
            margin-top: 5px !important;
            font-size: 11px !important;
            line-height: 1.35 !important;
          }

          .dashboard-root > section + section,
          .dashboard-root > div + section {
            margin-top: 0 !important;
          }
          .dashboard-root section > div.mb-4 {
            margin-bottom: 10px !important;
          }
          .dashboard-root h2 {
            line-height: 1.25 !important;
          }

          .dashboard-kpi-grid {
            gap: 12px !important;
          }
          .dashboard-kpi-card {
            padding: 15px !important;
            border-radius: 16px !important;
          }
          .dashboard-kpi-card h3 {
            margin-top: 9px !important;
            font-size: 23px !important;
            line-height: 1.15 !important;
          }
          .dashboard-kpi-card p {
            margin-top: 8px !important;
          }
          .dashboard-kpi-card > div:last-child {
            margin-top: 10px !important;
          }

          .dashboard-root article {
            border-radius: 16px !important;
          }
          .dashboard-root article.p-5,
          .dashboard-root article.sm\\:p-6 {
            padding: 16px !important;
          }
          .dashboard-root .grid.grid-cols-7 .h-40 {
            height: 126px !important;
          }
          .dashboard-root .mt-7 {
            margin-top: 18px !important;
          }
          .dashboard-root .mt-6 {
            margin-top: 14px !important;
          }
          .dashboard-root .space-y-6 > :not([hidden]) ~ :not([hidden]) {
            margin-top: 16px !important;
          }
          .dashboard-root .space-y-5 > :not([hidden]) ~ :not([hidden]) {
            margin-top: 12px !important;
          }
        }

        @media screen and (min-width: 1280px) and (max-width: 1600px) and (max-height: 900px) {
          .dashboard-root {
            padding-top: 12px !important;
            padding-bottom: 14px !important;
          }
          .dashboard-hero {
            padding-top: 18px !important;
            padding-bottom: 18px !important;
          }
          .dashboard-hero-copy h1 {
            font-size: 28px !important;
          }
          .dashboard-kpi-card {
            padding: 13px !important;
          }
          .dashboard-root .grid.grid-cols-7 .h-40 {
            height: 112px !important;
          }
        }
      `}</style>

      {/* PAGE BANNER */}
      <section className="dashboard-hero relative isolate overflow-hidden rounded-2xl bg-gradient-to-r from-[#071B3A] via-[#0B3670] to-[#0878C9] p-6 text-white shadow-[0_18px_45px_rgba(7,38,79,0.20)] sm:rounded-[22px] sm:p-8 md:p-9">
        <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.06]" />
        <div className="pointer-events-none absolute -right-2 -top-16 h-56 w-56 rounded-full border border-cyan-200/[0.10]" />
        <div className="pointer-events-none absolute -bottom-32 right-32 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-52 w-52 rounded-full bg-blue-300/[0.06] blur-3xl" />

        <div className="dashboard-hero-content relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="dashboard-hero-copy max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-100 backdrop-blur-md">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_0_4px_rgba(103,232,249,0.12)]" />
              Operations overview
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
              Sales Operations Dashboard
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
              Monitor document processing, validation activity, and integration readiness
              from one central workspace.
            </p>
          </div>

          <div className="dashboard-hero-side flex flex-wrap items-center gap-3">
            <div className="dashboard-hero-chip rounded-xl border border-white/20 bg-white/10 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-blue-100/80">
                <CalendarDays size={14} />
                Reporting period
              </div>
              <div className="mt-1 text-sm font-bold">December 17–23, 2026</div>
            </div>
            <div className="dashboard-hero-chip rounded-xl border border-white/20 bg-white/10 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-blue-100/80">
                <Activity size={14} />
                Workspace status
              </div>
              <div className="mt-1 flex items-center gap-2 text-sm font-bold">
                <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.12)]" />
                All systems operational
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SAMPLE DATA NOTICE */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/70 bg-amber-50/65 px-4 py-2.5 text-xs text-amber-800 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-2">
          <AlertCircle size={15} />
          <span className="font-semibold">Sample dashboard data</span>
          <span className="text-amber-700/80">— figures are for layout preview only.</span>
        </div>
        <span className="font-medium">Not connected to live records</span>
      </div>

      {/* KPI OVERVIEW */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#10284C]">Overview</h2>
            <p className="mt-1 text-sm text-slate-500">
              Summary of document processing and integration activity.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/55 px-3 py-1.5 text-[11px] font-semibold text-slate-500 shadow-sm backdrop-blur-lg">
            <Clock3 size={13} />
            Last 7 days
          </div>
        </div>

        <div className="dashboard-kpi-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon
            const TrendIcon = stat.positive ? TrendingUp : TrendingDown

            return (
              <article
                key={stat.label}
                className="dashboard-kpi-card group relative overflow-hidden rounded-2xl border border-white/85 bg-white/60 p-5 shadow-[0_12px_34px_rgba(12,48,83,0.07)] ring-1 ring-white/60 backdrop-blur-xl transition duration-200 hover:-translate-y-1 hover:bg-white/75 hover:shadow-[0_18px_40px_rgba(12,48,83,0.12)]"
              >
                <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br from-white/70 to-blue-100/20 blur-xl" />
                <div className="relative flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-500">{stat.label}</p>
                    <h3 className="mt-3 text-2xl font-extrabold tracking-tight text-[#10284C] sm:text-[28px]">
                      {stat.value}
                    </h3>
                  </div>
                  <div className={`rounded-xl p-3 shadow-sm ring-1 ring-white/80 ${stat.iconColor}`}>
                    <Icon size={21} strokeWidth={1.9} />
                  </div>
                </div>

                <p className="relative mt-3 text-[11px] text-slate-500">{stat.description}</p>

                <div className="relative mt-4 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
                      stat.positive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {stat.label === 'Odoo Integration' ? (
                      <CheckCircle2 size={11} />
                    ) : (
                      <TrendIcon size={11} />
                    )}
                    {stat.change}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    {stat.label === 'Total Documents' ? 'Weekly volume' : 'Current period'}
                  </span>
                </div>

                <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100/90">
                  <div
                    className={`h-full rounded-full ${stat.barColor}`}
                    style={{ width: stat.progress }}
                  />
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* ANALYTICS */}
      <section className="dashboard-analytics-grid grid gap-5 xl:grid-cols-3">
        <article className="rounded-2xl border border-white/85 bg-white/60 p-5 shadow-[0_14px_36px_rgba(12,48,83,0.07)] ring-1 ring-white/60 backdrop-blur-xl sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-blue-50/90 p-2.5 text-blue-700">
                  <Activity size={18} />
                </span>
                <div>
                  <h2 className="font-bold text-[#10284C]">Processing Activity</h2>
                  <p className="mt-1 text-xs text-slate-500">Daily document volume for the selected period</p>
                </div>
              </div>
            </div>
            <span className="rounded-lg border border-white/80 bg-white/60 px-3 py-1.5 text-[10px] font-semibold text-slate-500 shadow-sm">
              1,248 documents
            </span>
          </div>

          <div className="mt-7 grid grid-cols-7 gap-2 sm:gap-4">
            {weeklyActivity.map((item) => {
              const height = Math.max(12, (item.value / maxActivity) * 100)

              return (
                <div key={item.day} className="flex min-w-0 flex-col items-center">
                  <span className="mb-2 text-[10px] font-semibold tabular-nums text-slate-500">
                    {item.value}
                  </span>
                  <div className="flex h-40 w-full items-end justify-center rounded-t-lg bg-blue-50/55 px-1">
                    <div
                      title={`${item.day}: ${item.value} documents`}
                      className="w-full max-w-9 rounded-t-md bg-gradient-to-t from-[#0B3670] to-[#1596CC] shadow-[0_4px_12px_rgba(11,80,139,0.16)] transition-all duration-300 hover:brightness-110"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span className="mt-2 text-[10px] font-semibold text-slate-400">{item.day}</span>
                </div>
              )
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/80 pt-4">
            <span className="text-xs text-slate-500">Average daily volume</span>
            <span className="text-sm font-bold text-[#10284C]">178 documents</span>
          </div>
        </article>

        <article className="rounded-2xl border border-white/85 bg-white/60 p-5 shadow-[0_14px_36px_rgba(12,48,83,0.07)] ring-1 ring-white/60 backdrop-blur-xl sm:p-6">
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-emerald-50/90 p-2.5 text-emerald-700">
              <CheckCircle2 size={18} />
            </span>
            <div>
              <h2 className="font-bold text-[#10284C]">Validation Breakdown</h2>
              <p className="mt-1 text-xs text-slate-500">Document status distribution</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center">
            <div
              className="relative flex h-40 w-40 items-center justify-center rounded-full shadow-inner"
              style={{
                background:
                  'conic-gradient(#10B981 0% 88.6%, #F59E0B 88.6% 95.5%, #F87171 95.5% 100%)',
              }}
            >
              <div className="flex h-[116px] w-[116px] flex-col items-center justify-center rounded-full border border-white/80 bg-white/85 shadow-[inset_0_2px_8px_rgba(12,48,83,0.06)] backdrop-blur-xl">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Total
                </span>
                <span className="mt-1 text-2xl font-extrabold text-[#10284C]">1,248</span>
                <span className="text-[10px] text-slate-400">documents</span>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {statusSegments.map((segment) => (
              <div key={segment.label} className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: segment.color }}
                  />
                  <span className="truncate text-[11px] text-slate-500">{segment.label}</span>
                </div>
                <span className="shrink-0 text-xs font-bold tabular-nums text-[#10284C]">
                  {segment.value}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>

      {/* QUICK ACCESS + RECENT ACTIVITY */}
      <section className="grid gap-5 xl:grid-cols-3">
        <article className="rounded-2xl border border-white/85 bg-white/60 p-5 shadow-[0_14px_36px_rgba(12,48,83,0.07)] ring-1 ring-white/60 backdrop-blur-xl sm:p-6 xl:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#10284C]">Quick Access</h2>
              <p className="mt-1 text-xs text-slate-500">Open your frequently used workspaces.</p>
            </div>
            <ArrowUpRight className="text-slate-400" size={19} />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {quickLinks.map((item) => {
              const Icon = item.icon

              return (
                <a
                  key={item.title}
                  href={item.href}
                  className="group rounded-xl border border-white/90 bg-white/50 p-4 shadow-sm backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-white/80 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className={`rounded-xl p-2.5 ${item.iconBg} ${item.iconColor}`}>
                      <Icon size={21} />
                    </span>
                    <ArrowUpRight
                      size={17}
                      className="text-slate-300 transition group-hover:text-blue-600"
                    />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-[#10284C]">{item.title}</h3>
                  <p className="mt-1 min-h-9 text-xs leading-5 text-slate-500">
                    {item.description}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-blue-700">
                    {item.action}
                    <ChevronRight size={13} />
                  </span>
                </a>
              )
            })}
          </div>
        </article>

        <article className="rounded-2xl border border-white/85 bg-white/60 p-5 shadow-[0_14px_36px_rgba(12,48,83,0.07)] ring-1 ring-white/60 backdrop-blur-xl sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-blue-50/90 p-2 text-blue-700">
                <Clock3 size={17} />
              </span>
              <h2 className="font-bold text-[#10284C]">Recent Activity</h2>
            </div>
            <span className="text-[10px] font-semibold text-slate-400">Today</span>
          </div>

          <div className="mt-5 space-y-4">
            {recentActivity.map((activity, index) => {
              const Icon = activity.icon
              const tone = toneClasses[activity.tone]

              return (
                <div key={`${activity.title}-${index}`} className="relative flex gap-3">
                  {index !== recentActivity.length - 1 && (
                    <span className="absolute left-[15px] top-9 h-8 w-px bg-slate-200/80" />
                  )}
                  <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${tone.icon}`}>
                    <Icon size={15} />
                  </span>
                  <div className="min-w-0 flex-1 pb-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <h3 className="text-[11px] font-bold text-[#10284C]">{activity.title}</h3>
                      <span className="text-[9px] font-medium text-slate-400">{activity.time}</span>
                    </div>
                    <p className="mt-1 truncate text-[10px] text-slate-500">{activity.detail}</p>
                    <span className={`mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold ${tone.badge}`}>
                      {activity.status}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </article>
      </section>

      {/* SYSTEM STATUS */}
      <section
        id="integration-status"
        className="flex flex-col justify-between gap-4 rounded-2xl border border-white/85 bg-white/55 p-4 shadow-[0_12px_32px_rgba(12,48,83,0.06)] ring-1 ring-white/60 backdrop-blur-xl sm:flex-row sm:items-center sm:p-5"
      >
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
            <Zap size={19} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#10284C]">Integration Status</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Sample environment status for the dashboard preview.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            API Available
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Odoo Ready
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/70 px-3 py-1.5 font-semibold text-slate-500">
            <RefreshCw size={12} />
            Demo status
          </span>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-[10px] text-slate-400">
        <span>Operations dashboard · Sample data preview</span>
        <span>Reporting period: December 17–23, 2026</span>
      </footer>
    </div>
  )
}
