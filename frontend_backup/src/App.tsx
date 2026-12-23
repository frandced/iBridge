import { useState } from "react";
import "./App.css";
import SalesRegisterView from "./views/SalesRegisterView";
import strideLogo from "./assets/stride-logo.jpg";
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Landmark,
  ClipboardList,
  Truck,
  Map,
  Package,
  ArrowLeftRight,
  Settings,
  Bell,
  Search,
  ChevronDown,
  TrendingUp,
  Clock,
  CheckCircle2,

} from "lucide-react";

const stats = [
  { label: "Total Sales", value: "₱4.82M", change: "+12.8%", positive: true, icon: TrendingUp },
  { label: "Sales Orders", value: "1,248", change: "+8.4%", positive: true, icon: ShoppingCart },
  { label: "Deliveries", value: "186", change: "+5.2%", positive: true, icon: Truck },
  { label: "Active Routes", value: "24", change: "Live routes", positive: true, icon: Map },
];

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [lighthouseOpen, setLighthouseOpen] = useState(true);
  return (
    <div className="app-shell">
      <aside className="sidebar">
      <div className="brand">
        <img
          src={strideLogo}
          alt="STRIDE - GFTI"
          className="brand-logo"
        />
      </div>


      <nav className="sidebar-navigation" aria-label="Main navigation">
        <button
          type="button"
          className={`menu-item standalone-menu-item ${activePage === "Dashboard" ? "active" : ""}`}
          onClick={() => setActivePage("Dashboard")}
        >
          <LayoutDashboard size={19} strokeWidth={1.8} />
          <span>Dashboard</span>
        </button>

        <div className={`menu-group lighthouse-group ${lighthouseOpen ? "is-open" : ""}`}>
          <button
            type="button"
            className={`menu-item menu-parent ${["Sales Register", "Odoo Customer Mapping", "Odoo Product Mapping"].includes(activePage) ? "parent-active" : ""}`}
            aria-expanded={lighthouseOpen}
            onClick={() => setLighthouseOpen((open) => !open)}
          >
            <Landmark size={19} strokeWidth={1.8} />
            <span>Lighthouse</span>
            <ChevronDown className="menu-chevron" size={17} />
          </button>

          {lighthouseOpen && (
            <div className="submenu">
              <button
                type="button"
                className={`menu-item submenu-item ${activePage === "Sales Register" ? "active" : ""}`}
                onClick={() => setActivePage("Sales Register")}
              >
                <ClipboardList size={19} strokeWidth={1.8} />
                <span>Sales Register</span>
              </button>
              <button
                type="button"
                className={`menu-item submenu-item ${activePage === "Odoo Customer Mapping" ? "active" : ""}`}
                onClick={() => setActivePage("Odoo Customer Mapping")}
              >
                <Users size={19} strokeWidth={1.8} />
                <span>Odoo Customer Mapping</span>
              </button>
              <button
                type="button"
                className={`menu-item submenu-item ${activePage === "Odoo Product Mapping" ? "active" : ""}`}
                onClick={() => setActivePage("Odoo Product Mapping")}
              >
                <Package size={19} strokeWidth={1.8} />
                <span>Odoo Product Mapping</span>
              </button>
            </div>
          )}
        </div>
      </nav>


        <div className="sidebar-bottom">
          <div className="menu-item">
            <Settings size={19} />
            <span>Settings</span>
          </div>
          <div className="profile">
            <div className="avatar">GF</div>
            <div className="profile-info">
              <strong>Administrator</strong>
              <span>IT Department</span>
            </div>
            <ChevronDown size={16} />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span>/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <button className="icon-button"><Search size={19} /></button>
            <button className="icon-button notification">
              <Bell size={19} />
              <span />
            </button>
            <div className="top-user">
              <div className="avatar">GF</div>
              <span>Administrator</span>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        {activePage === "Sales Register" ? (
  <SalesRegisterView />
) : (
  <div className="dashboard">
          <section className="welcome-section">
            <div>
              <p className="eyebrow">BUSINESS OVERVIEW</p>
              <h1>Dashboard Overview</h1>
              <p className="subtitle">
                Monitor your sales, distribution, and integration activities.
              </p>
            </div>
            <button className="date-button">
              <Clock size={16} />
              December 17, 2026
              <ChevronDown size={15} />
            </button>
          </section>

          <section className="stats-grid">
            {stats.map((stat) => (
              <div className="stat-card" key={stat.label}>
                <div className="stat-top">
                  <span>{stat.label}</span>
                  <div className="stat-icon">
                    <stat.icon size={19} />
                  </div>
                </div>
                <h2>{stat.value}</h2>
                <div className="stat-footer">
                  <span className="positive">
                    <TrendingUp size={14} /> {stat.change}
                  </span>
                  <span>vs previous period</span>
                </div>
              </div>
            ))}
          </section>

          <section className="content-grid">
            <div className="panel sales-panel">
              <div className="panel-header">
                <div>
                  <h3>Sales Performance</h3>
                  <p>Sales revenue overview</p>
                </div>
                <button className="select-button">This Month <ChevronDown size={14} /></button>
              </div>
              <div className="chart-placeholder">
                <div className="chart-y-labels">
                  <span>₱500k</span><span>₱400k</span><span>₱300k</span><span>₱200k</span><span>₱100k</span><span>₱0</span>
                </div>
                <div className="chart-area">
                  {[35, 55, 42, 72, 60, 85, 68, 92, 74, 100, 83, 95].map((height, i) => (
                    <div className="chart-column" key={i}>
                      <div style={{ height: `${height}%` }} />
                      <span>{["1","3","5","7","9","11","13","15","17","19","21","23"][i]}</span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="chart-note">Illustrative figures — awaiting database integration.</p>
            </div>

            <div className="panel distribution-panel">
              <div className="panel-header">
                <div>
                  <h3>Distribution Overview</h3>
                  <p>Delivery status summary</p>
                </div>
              </div>

              {[
                { label: "Delivered", count: 142, percent: 76, color: "#16a34a" },
                { label: "In Transit", count: 32, percent: 17, color: "#7043b5" },
                { label: "Pending", count: 12, percent: 7, color: "#e5a329" },
              ].map((item) => (
                <div className="progress-item" key={item.label}>
                  <div className="progress-info">
                    <span>{item.label}</span>
                    <strong>{item.count}</strong>
                  </div>
                  <div className="progress-track">
                    <div style={{ width: `${item.percent}%`, background: item.color }} />
                  </div>
                </div>
              ))}

              <div className="distribution-total">
                <span>Total Deliveries</span>
                <strong>186</strong>
              </div>
            </div>
          </section>

          <section className="content-grid bottom-grid">
            <div className="panel integration-panel">
              <div className="panel-header">
                <div>
                  <h3>System Integration</h3>
                  <p>POS-to-Odoo processing overview</p>
                </div>
                <span className="status-badge"><span /> Operational</span>
              </div>

              <div className="integration-steps">
                {[
                  { label: "POS Transactions", detail: "VXceed / Lighthouse", icon: ShoppingCart },
                  { label: "Staging Database", detail: "Validation & transformation", icon: Package },
                  { label: "Odoo-Ready Files", detail: "Structured sales orders", icon: CheckCircle2 },
                  { label: "Odoo ERP", detail: "Sales order import", icon: ArrowLeftRight },
                ].map((step, i) => (
                  <div className="integration-step" key={step.label}>
                    <div className="step-icon"><step.icon size={19} /></div>
                    <div>
                      <strong>{step.label}</strong>
                      <span>{step.detail}</span>
                    </div>
                    {i !== 3 && <div className="step-arrow">→</div>}
                  </div>
                ))}
              </div>
            </div>

            <div className="panel activity-panel">
              <div className="panel-header">
                <div>
                  <h3>Recent Activities</h3>
                  <p>Latest system activities</p>
                </div>
                <button className="view-all">View all</button>
              </div>

              {[
                { title: "Sales order received", detail: "New customer order recorded", time: "10:42 AM", icon: ShoppingCart },
                { title: "Data validation completed", detail: "Sales Register staging database", time: "10:25 AM", icon: CheckCircle2 },
                { title: "Delivery dispatched", detail: "Vehicle assigned for delivery", time: "09:50 AM", icon: Truck },
                { title: "Odoo import completed", detail: "Sales order successfully imported", time: "09:30 AM", icon: ArrowLeftRight },
              ].map((activity) => (
                <div className="activity-item" key={activity.title}>
                  <div className="activity-icon"><activity.icon size={17} /></div>
                  <div className="activity-details">
                    <strong>{activity.title}</strong>
                    <span>{activity.detail}</span>
                  </div>
                  <time>{activity.time}</time>
                </div>
              ))}
            </div>
          </section>

          <footer className="footer">
            <span>STRIDE © 2026 · GFTI</span>
            <span>Sales, Tracking, Routing & Integrated Distribution Engine</span>
          </footer>
        </div>
)}  
      </main>
    </div>
  );
}

export default App;
