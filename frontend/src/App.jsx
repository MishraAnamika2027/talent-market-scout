
import { jsPDF } from "jspdf";
import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import "./App.css";

function App() {
  const [formData, setFormData] = useState({
    jobTitle: "",
    location: "",
    experience: "2-4 years",
    workMode: "Hybrid",
    employmentType: "Full-time",
  });

  const [backendStatus, setBackendStatus] = useState("checking");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [researchResult, setResearchResult] = useState(null);
  const [activePage, setActivePage] = useState("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Editable workspace profile, persisted in this browser.
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("talentScoutProfile") || "null") || {
        fullName: "Recruiter",
        email: "",
        jobRole: "Talent Acquisition",
        company: "",
        bio: "I use TalentScout to research hiring markets and talent availability.",
      };
    } catch {
      return {
        fullName: "Recruiter",
        email: "",
        jobRole: "Talent Acquisition",
        company: "",
        bio: "I use TalentScout to research hiring markets and talent availability.",
      };
    }
  });
  const [profileSaved, setProfileSaved] = useState(false);

  // Application settings are stored locally in this browser.
  const defaultPreferences = {
    location: "",
    experience: "2-4 years",
    workMode: "Hybrid",
    employmentType: "Full-time",
  };
  const [settings, setSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("talentScoutSettings") || "null") || {
        theme: "light",
        preferences: defaultPreferences,
      };
    } catch {
      return { theme: "light", preferences: defaultPreferences };
    }
  });
  const [settingsSaved, setSettingsSaved] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("talentScoutSettings", JSON.stringify(settings));
    } catch (storageError) {
      console.error("Unable to save settings:", storageError);
    }
  }, [settings]);

  const handlePreferenceChange = (event) => {
    const { name, value } = event.target;
    setSettings((current) => ({
      ...current,
      preferences: { ...current.preferences, [name]: value },
    }));
    setSettingsSaved(false);
  };

  const handleSaveSettings = (event) => {
    event.preventDefault();
    setFormData((current) => ({
      ...current,
      location: settings.preferences.location,
      experience: settings.preferences.experience,
      workMode: settings.preferences.workMode,
      employmentType: settings.preferences.employmentType,
    }));
    setSettingsSaved(true);
  };

  const handleClearResearchHistory = () => {
    if (!window.confirm("Delete all saved research history and reports? This cannot be undone.")) return;
    setResearchHistory([]);
    setResearchResult(null);
    localStorage.removeItem("talentScoutResearchHistory");
  };

  const handleResetSettings = () => {
    if (!window.confirm("Reset appearance and research preferences to their defaults?")) return;
    setSettings({ theme: "light", preferences: defaultPreferences });
    setFormData((current) => ({
      ...current,
      location: "",
      experience: "2-4 years",
      workMode: "Hybrid",
      employmentType: "Full-time",
    }));
    setSettingsSaved(false);
  };

  const handleProfileChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
    setProfileSaved(false);
  };

  const handleProfileSave = (event) => {
    event.preventDefault();
    try {
      localStorage.setItem("talentScoutProfile", JSON.stringify(profile));
      setProfileSaved(true);
    } catch (storageError) {
      setError("Unable to save profile. Browser storage may be unavailable.");
    }
  };

  // Restore saved research reports from this browser.
  const [researchHistory, setResearchHistory] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("talentScoutResearchHistory") || "[]"
      );
    } catch (storageError) {
      console.error("Unable to read research history:", storageError);
      return [];
    }
  });

  // Persist history whenever a report is added or deleted.
  useEffect(() => {
    try {
      localStorage.setItem(
        "talentScoutResearchHistory",
        JSON.stringify(researchHistory)
      );
    } catch (storageError) {
      console.error("Unable to save research history:", storageError);
      setError("Research history could not be saved. Browser storage may be full.");
    }
  }, [researchHistory]);

  // Check FastAPI backend connection
  useEffect(() => {
    fetch("http://localhost:8000/api/health")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend unavailable");
        }
        return response.json();
      })
      .then(() => setBackendStatus("connected"))
      .catch(() => setBackendStatus("disconnected"));
  }, []);

  // Handle form inputs
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setError("");
  };

  // Submit research requirements
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.jobTitle.trim() || !formData.location.trim()) {
      setError("Please enter job title and location.");
      return;
    }

    setLoading(true);
    setError("");
    setResearchResult(null);

    const payload = {
      job_title: formData.jobTitle.trim(),
      location: formData.location.trim(),
      experience: formData.experience,
      work_mode: formData.workMode,
      employment_type: formData.employmentType,
    };

    try {
      const response = await fetch(
        "http://localhost:8000/api/research/run",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail || "Research failed")
        );
      }

      setResearchResult(data);

      // Save every successfully completed research request.
      const historyEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        requirements: data.requirements || payload,
        result: data,
      };

      setResearchHistory((previousHistory) => [
        historyEntry,
        ...previousHistory,
      ]);
      setActivePage("dashboard");
    } catch (err) {
      setError(err.message || "Unable to complete research.");
    } finally {
      setLoading(false);
    }
  };

  // Open a previously saved research report.
  const handleOpenHistory = (entry) => {
    setResearchResult(entry.result);

    setFormData({
      jobTitle: entry.requirements?.job_title || "",
      location: entry.requirements?.location || "",
      experience: entry.requirements?.experience || "2-4 years",
      workMode: entry.requirements?.work_mode || "Hybrid",
      employmentType: entry.requirements?.employment_type || "Full-time",
    });

    setError("");
    setActivePage("report-detail");
  };

  // Delete one saved research report.
  const handleDeleteHistory = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this research report?"
    );

    if (!confirmed) return;

    setResearchHistory((previousHistory) =>
      previousHistory.filter((entry) => entry.id !== id)
    );
  };

  // Extract analysis data
  const analysis = researchResult?.analysis || {};
  const chartData = analysis.chart_data || {};

  // Validate numerical chart values and source URLs
  const salaryData = (
    Array.isArray(chartData.salary_comparison)
      ? chartData.salary_comparison
      : []
  ).filter(
    (item) =>
      item.label &&
      item.min_salary !== null &&
      item.max_salary !== null &&
      item.min_salary !== "" &&
      item.max_salary !== "" &&
      Number.isFinite(Number(item.min_salary)) &&
      Number.isFinite(Number(item.max_salary)) &&
      item.source_url
  );

  const skillData = (
    Array.isArray(chartData.skill_demand)
      ? chartData.skill_demand
      : []
  ).filter(
    (item) =>
      item.skill &&
      item.value !== null &&
      item.value !== "" &&
      Number.isFinite(Number(item.value)) &&
      item.source_url
  );

  const trendData = (
    Array.isArray(chartData.hiring_trends)
      ? chartData.hiring_trends
      : []
  ).filter(
    (item) =>
      item.label &&
      item.value !== null &&
      item.value !== "" &&
      Number.isFinite(Number(item.value)) &&
      item.source_url
  );

  // Only compare matching salary currencies and periods
  const salaryCurrency = salaryData[0]?.currency;
  const salaryPeriod = salaryData[0]?.period;

  const comparableSalaryData = salaryData.filter(
    (item) =>
      item.currency === salaryCurrency &&
      item.period === salaryPeriod
  );

  // Do not mix different skill-demand units
  const skillUnit = skillData[0]?.unit;

  const comparableSkillData = skillData.filter(
    (item) => item.unit === skillUnit
  );

  // Do not mix different hiring-trend units
  const trendUnit = trendData[0]?.unit;

  const comparableTrendData = trendData.filter(
    (item) => item.unit === trendUnit
  );

  // Reusable insight list
  const InsightList = ({ items, emptyMessage }) => {
    if (!Array.isArray(items) || items.length === 0) {
      return <p className="empty-insight">{emptyMessage}</p>;
    }

    return (
      <ul className="insight-list">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    );
  };

  // Reusable source links for chart evidence
  const ChartSources = ({ items, labelField }) => {
    if (!items || items.length === 0) return null;

    return (
      <div className="chart-sources">
        <p>Data sources:</p>
        <ul>
          {items.map((item, index) => (
            <li key={index}>
              <a
                href={item.source_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {item[labelField]}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  // Download the generated research report as a multi-page PDF
  const handleDownloadPDF = (reportData = researchResult) => {
    if (!reportData?.final_report) {
      setError("No completed research report is available to download.");
      return;
    }

    try {
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 18;
      const contentWidth = pageWidth - margin * 2;
      const bottomLimit = pageHeight - margin - 8;
      const lineHeight = 4.8;
      let y = 20;

      const addPageIfNeeded = (requiredHeight) => {
        if (y + requiredHeight > bottomLimit) {
          pdf.addPage();
          y = 20;
        }
      };

      // PDF title
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(20);
      pdf.setTextColor(42, 36, 85);
      pdf.text("Talent Market Scout", margin, y);
      y += 9;

      // Recruiter requirements
      const requirements = reportData.requirements || {};
      const metadata = [
        `Job Title: ${requirements.job_title || "Not specified"}`,
        `Location: ${requirements.location || "Not specified"}`,
        `Experience: ${requirements.experience || "Not specified"}`,
        `Work Mode: ${requirements.work_mode || "Not specified"}`,
        `Employment Type: ${requirements.employment_type || "Not specified"}`,
        `Generated: ${new Date().toLocaleDateString("en-IN")}`,
      ];

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9.5);
      pdf.setTextColor(75, 80, 95);

      metadata.forEach((item) => {
        const wrapped = pdf.splitTextToSize(item, contentWidth);
        const blockHeight = wrapped.length * lineHeight;
        addPageIfNeeded(blockHeight);
        pdf.text(wrapped, margin, y);
        y += blockHeight;
      });

      y += 4;
      addPageIfNeeded(8);
      pdf.setDrawColor(210, 210, 220);
      pdf.line(margin, y, pageWidth - margin, y);
      y += 8;

      // Convert Markdown report lines into readable PDF text.
      const reportLines = reportData.final_report.split(/\r?\n/);

      reportLines.forEach((rawLine) => {
        let line = rawLine.trim();

        if (!line) {
          y += 2.5;
          return;
        }

        const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
        const isHeading = Boolean(headingMatch);
        const isBullet = /^[-*]\s+/.test(line);

        if (headingMatch) {
          line = headingMatch[2];
        } else if (isBullet) {
          line = `- ${line.replace(/^[-*]\s+/, "")}`;
        }

        // Preserve Markdown link text and its URL in the PDF.
        line = line.replace(
          /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
          "$1 ($2)"
        );

        // Remove common Markdown formatting and normalize unsupported glyphs.
        line = line
          .replace(/\*\*/g, "")
          .replace(/__/g, "")
          .replace(/[*_`]/g, "")
          .replace(/₹/g, "INR ")
          .replace(/[–—]/g, "-")
          .replace(/[‘’]/g, "'")
          .replace(/[“”]/g, '"')
          .replace(/[^\x20-\x7E]/g, " ");

        if (!line.trim()) {
          y += 2.5;
          return;
        }

        if (isHeading) {
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(headingMatch[1].length === 1 ? 15 : 11.5);
          pdf.setTextColor(42, 36, 85);
          y += 2;
        } else {
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9.5);
          pdf.setTextColor(55, 60, 75);
        }

        const wrappedLines = pdf.splitTextToSize(line, contentWidth);
        const blockHeight = wrappedLines.length * lineHeight;
        addPageIfNeeded(blockHeight);
        pdf.text(wrappedLines, margin, y);
        y += blockHeight + (isHeading ? 2.5 : 1.5);
      });

      // Add page numbers after all pages have been generated.
      const totalPages = pdf.internal.getNumberOfPages();

      for (let page = 1; page <= totalPages; page += 1) {
        pdf.setPage(page);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(8);
        pdf.setTextColor(130, 130, 140);
        pdf.text(
          `Talent Market Scout | Page ${page} of ${totalPages}`,
          pageWidth - margin,
          pageHeight - 10,
          { align: "right" }
        );
      }

      // Create a filename from the research requirements.
      const filename = [
        requirements.job_title,
        requirements.location,
        "Market-Research",
      ]
        .filter(Boolean)
        .join("-")
        .replace(/[^a-z0-9]+/gi, "-")
        .replace(/^-|-$/g, "")
        .toLowerCase();

      pdf.save(`${filename || "talent-market-research"}.pdf`);
      setError("");
    } catch (err) {
      console.error("PDF generation failed:", err);
      setError("Unable to generate the PDF report. Please try again.");
    }
  };

  return (
    <div className={`app ${settings.theme === "dark" ? "theme-dark" : ""}`}>
      <style>{`
        .app.theme-dark { background: #111827; color: #e5e7eb; }
        .app.theme-dark .main-content { background: #111827; color: #e5e7eb; }
        .app.theme-dark .topbar { border-color: #30394d; }
        .app.theme-dark .breadcrumb, .app.theme-dark .section-heading p,
        .app.theme-dark .settings-description { color: #aab3c5; }
        .app.theme-dark .settings-card, .app.theme-dark .history-card,
        .app.theme-dark .history-empty, .app.theme-dark .executive-card,
        .app.theme-dark .chart-card, .app.theme-dark .preview-result {
          background: #1b2538 !important; color: #e5e7eb !important; border-color: #354158 !important;
        }
        .app.theme-dark .settings-card h2, .app.theme-dark .settings-card h3,
        .app.theme-dark .settings-card label, .app.theme-dark .settings-card p { color: #e5e7eb; }
        .app.theme-dark .settings-card input, .app.theme-dark .settings-card select,
        .app.theme-dark .settings-card textarea { background: #111827; color: #e5e7eb; border-color: #46516a; }
      `}</style>

      {/* MOBILE NAVIGATION BACKDROP */}
      {mobileMenuOpen && (
        <button
          type="button"
          className="mobile-nav-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${mobileMenuOpen ? "mobile-open" : ""}`}>
        <button
          type="button"
          className="mobile-sidebar-close"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
        >
          ×
        </button>
        <div className="brand">
          <div className="brand-icon">T</div>
          <div>
            <h2>TalentScout</h2>
            <span>Market Intelligence</span>
          </div>
        </div>

        <nav>
          <p className="nav-label">WORKSPACE</p>

          <a
            href="#"
            className={`nav-item ${activePage === "dashboard" ? "active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("dashboard");
              setMobileMenuOpen(false);
            }}
          >
            ⌂ Dashboard
          </a>

          <a
            href="#"
            className={`nav-item ${activePage === "history" ? "active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("history");
              setMobileMenuOpen(false);
            }}
          >
            ◈ Research History
          </a>

          <a
            href="#"
            className={`nav-item ${activePage === "reports" ? "active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("reports");
              setMobileMenuOpen(false);
            }}
          >
            ▤ Reports
          </a>

          <p className="nav-label second-label">SETTINGS</p>
          <a
            href="#"
            className={`nav-item ${activePage === "profile" ? "active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("profile");
              setMobileMenuOpen(false);
              setError("");
            }}
          >
            ◉ My Profile
          </a>
          <a
            href="#"
            className={`nav-item ${activePage === "settings" ? "active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              setActivePage("settings");
              setMobileMenuOpen(false);
              setError("");
            }}
          >
            ⚙ Settings
          </a>
        </nav>

        <div className="sidebar-footer">
          <div className="avatar">A</div>
          <div>
            <strong>{profile.fullName || "Recruiter"}</strong>
            <span>{profile.jobRole || "Talent Research"}</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* TOPBAR */}
        <header className="topbar">
          <div className="topbar-leading">
            <button
              type="button"
              className="mobile-menu-button"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
            >
              <span></span><span></span><span></span>
            </button>
            <span className="breadcrumb">
              Workspace / {
                activePage === "history"
                  ? "Research History"
                  : activePage === "reports"
                  ? "Reports"
                  : activePage === "report-detail"
                  ? "Report Details"
                  : activePage === "profile"
                  ? "My Profile"
                  : activePage === "settings"
                  ? "Settings"
                  : "Dashboard"
              }
            </span>
          </div>

          <div className="connection">
            <span className={`status-dot ${backendStatus}`}></span>

            {backendStatus === "connected"
              ? "Backend Connected"
              : backendStatus === "checking"
              ? "Checking Backend..."
              : "Backend Disconnected"}
          </div>
        </header>

        {/* PROFILE PAGE */}
        {activePage === "profile" && (
          <section style={{ maxWidth: "920px", margin: "28px auto", width: "100%" }}>
            <div style={{ marginBottom: "22px" }}>
              <p className="eyebrow">ACCOUNT SETTINGS</p>
              <h1 style={{ margin: "6px 0", color: "#20243a" }}>My Profile</h1>
              <p style={{ color: "#777f91", margin: 0 }}>
                Manage the personal and workspace details shown in TalentScout.
              </p>
            </div>

            <div style={{ background: "#fff", border: "1px solid #e5e7ef", borderRadius: "16px", padding: "28px", boxShadow: "0 5px 20px rgba(28, 32, 60, 0.04)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "18px", paddingBottom: "24px", marginBottom: "24px", borderBottom: "1px solid #edf0f5" }}>
                <div style={{ width: "76px", height: "76px", borderRadius: "50%", background: "linear-gradient(135deg, #7565e8, #493b9c)", color: "white", display: "grid", placeItems: "center", fontSize: "30px", fontWeight: 700 }}>
                  {(profile.fullName || "R").trim().charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 style={{ margin: "0 0 5px", color: "#20243a" }}>{profile.fullName || "Your name"}</h2>
                  <p style={{ margin: 0, color: "#7b8190" }}>{profile.jobRole || "Your role"}{profile.company ? ` · ${profile.company}` : ""}</p>
                </div>
              </div>

              <form onSubmit={handleProfileSave}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "20px" }}>
                  {[
                    { label: "Full Name", name: "fullName", placeholder: "Enter your name", type: "text" },
                    { label: "Email Address", name: "email", placeholder: "name@example.com", type: "email" },
                    { label: "Job Role", name: "jobRole", placeholder: "e.g. Talent Acquisition", type: "text" },
                    { label: "Company / Organization", name: "company", placeholder: "Enter company name", type: "text" },
                  ].map((field) => (
                    <label key={field.name} style={{ display: "flex", flexDirection: "column", gap: "8px", color: "#34394d", fontWeight: 600, fontSize: "14px" }}>
                      {field.label}
                      <input
                        type={field.type}
                        name={field.name}
                        value={profile[field.name]}
                        onChange={handleProfileChange}
                        placeholder={field.placeholder}
                        style={{ width: "100%", boxSizing: "border-box", padding: "13px 14px", border: "1px solid #dfe2eb", borderRadius: "9px", outlineColor: "#7162d8", color: "#303548", font: "inherit", fontWeight: 400 }}
                      />
                    </label>
                  ))}
                </div>

                <label style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "22px", color: "#34394d", fontWeight: 600, fontSize: "14px" }}>
                  About
                  <textarea
                    name="bio"
                    value={profile.bio}
                    onChange={handleProfileChange}
                    rows={4}
                    placeholder="Write a short introduction..."
                    style={{ width: "100%", boxSizing: "border-box", padding: "13px 14px", border: "1px solid #dfe2eb", borderRadius: "9px", resize: "vertical", color: "#303548", font: "inherit", fontWeight: 400 }}
                  />
                </label>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "14px", flexWrap: "wrap", marginTop: "24px" }}>
                  {profileSaved && <span role="status" style={{ color: "#16834b", fontSize: "14px", fontWeight: 600 }}>✓ Profile saved</span>}
                  <button type="submit" style={{ border: 0, borderRadius: "9px", background: "#5b4bc4", color: "#fff", padding: "12px 22px", fontWeight: 600, cursor: "pointer" }}>
                    Save Profile
                  </button>
                </div>
              </form>
            </div>
            <p style={{ color: "#858b99", fontSize: "12px", marginTop: "14px" }}>
              Profile details are stored in this browser only. No account login or server-side profile sync is configured.
            </p>
          </section>
        )}

        {/* SETTINGS PAGE */}
        {activePage === "settings" && (
          <section style={{ maxWidth: "920px", margin: "28px auto", width: "100%" }}>
            <div style={{ marginBottom: "22px" }}>
              <p className="eyebrow">PREFERENCES & CONFIGURATION</p>
              <h1 style={{ margin: "6px 0", color: "inherit" }}>Settings</h1>
              <p className="settings-description" style={{ color: "#777f91", margin: 0 }}>
                Customize the TalentScout workspace and manage your locally stored data.
              </p>
            </div>

            <div className="settings-card" style={{ background: "#fff", border: "1px solid #e5e7ef", borderRadius: "14px", padding: "24px", marginBottom: "18px", boxShadow: "0 5px 20px rgba(28, 32, 60, 0.04)" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "19px" }}>Appearance</h2>
              <p className="settings-description" style={{ color: "#777f91", marginTop: 0 }}>Choose how TalentScout looks on this browser.</p>
              <label style={{ display: "block", fontWeight: 600, marginBottom: "9px" }}>Color theme</label>
              <select value={settings.theme} onChange={(e) => setSettings((current) => ({ ...current, theme: e.target.value }))} style={{ maxWidth: "280px", width: "100%", padding: "11px", border: "1px solid #dfe2eb", borderRadius: "8px" }}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>

            <form className="settings-card" onSubmit={handleSaveSettings} style={{ background: "#fff", border: "1px solid #e5e7ef", borderRadius: "14px", padding: "24px", marginBottom: "18px", boxShadow: "0 5px 20px rgba(28, 32, 60, 0.04)" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "19px" }}>Research Preferences</h2>
              <p className="settings-description" style={{ color: "#777f91", marginTop: 0 }}>These preferences can be applied to your next research request.</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "18px" }}>
                <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontWeight: 600 }}>Default Location
                  <input name="location" value={settings.preferences.location} onChange={handlePreferenceChange} placeholder="e.g. Noida, India" style={{ padding: "11px", border: "1px solid #dfe2eb", borderRadius: "8px" }} />
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontWeight: 600 }}>Experience Level
                  <select name="experience" value={settings.preferences.experience} onChange={handlePreferenceChange} style={{ padding: "11px", border: "1px solid #dfe2eb", borderRadius: "8px" }}>
                    <option>Entry level</option><option>0-2 years</option><option>2-4 years</option><option>5-8 years</option><option>8+ years</option>
                  </select>
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontWeight: 600 }}>Work Mode
                  <select name="workMode" value={settings.preferences.workMode} onChange={handlePreferenceChange} style={{ padding: "11px", border: "1px solid #dfe2eb", borderRadius: "8px" }}>
                    <option>On-site</option><option>Remote</option><option>Hybrid</option>
                  </select>
                </label>
                <label style={{ display: "flex", flexDirection: "column", gap: "8px", fontWeight: 600 }}>Employment Type
                  <select name="employmentType" value={settings.preferences.employmentType} onChange={handlePreferenceChange} style={{ padding: "11px", border: "1px solid #dfe2eb", borderRadius: "8px" }}>
                    <option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option>
                  </select>
                </label>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "12px", marginTop: "20px" }}>
                {settingsSaved && <span role="status" style={{ color: "#16834b", fontWeight: 600, fontSize: "14px" }}>✓ Preferences applied to the research form</span>}
                <button type="submit" style={{ border: 0, borderRadius: "8px", background: "#5b4bc4", color: "#fff", padding: "11px 18px", fontWeight: 600, cursor: "pointer" }}>Save Preferences</button>
              </div>
            </form>

            <div className="settings-card" style={{ background: "#fff", border: "1px solid #e5e7ef", borderRadius: "14px", padding: "24px", marginBottom: "18px" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "19px" }}>Data Management</h2>
              <p className="settings-description" style={{ color: "#777f91", marginTop: 0 }}>Remove saved research data from this browser. Your profile is not affected by clearing research history.</p>
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <button type="button" onClick={handleClearResearchHistory} style={{ border: "1px solid #d94b57", borderRadius: "8px", background: "#fff", color: "#c43e4a", padding: "10px 15px", fontWeight: 600, cursor: "pointer" }}>Clear Research History</button>
                <button type="button" onClick={handleResetSettings} style={{ border: "1px solid #dfe2eb", borderRadius: "8px", background: "transparent", color: "inherit", padding: "10px 15px", fontWeight: 600, cursor: "pointer" }}>Reset Preferences</button>
              </div>
              <p style={{ color: "#8a91a0", fontSize: "12px", marginBottom: 0 }}>Research history, profile and preferences are stored locally in this browser. No cloud sync is configured.</p>
            </div>

            <div className="settings-card" style={{ background: "#fff", border: "1px solid #e5e7ef", borderRadius: "14px", padding: "24px" }}>
              <h2 style={{ margin: "0 0 6px", fontSize: "19px" }}>About TalentScout</h2>
              <p style={{ margin: 0, color: "#777f91" }}>TalentScout · AI-powered Talent Market Intelligence</p>
              <p style={{ margin: "8px 0 0", color: "#8a91a0", fontSize: "13px" }}>A research workspace for exploring talent availability, hiring trends and market insights.</p>
            </div>
          </section>
        )}

        {/* WELCOME BANNER */}
        {activePage === "dashboard" && (
        <section className="welcome">
          <div>
            <p className="eyebrow">
              AI-POWERED RECRUITMENT INTELLIGENCE
            </p>

            <h1>Talent Market Scout</h1>

            <p>
              Discover talent availability, hiring trends and market
              insights with AI-powered research.
            </p>
          </div>

          <div className="welcome-icon">✦</div>
        </section>
)}
        {activePage === "dashboard" && (
          <>
        {/* STATISTICS */}
        <section className="stats">

          <div className="stat-card">
            <span>Research Projects</span>
            <h2>{researchResult ? "1" : "--"}</h2>
            <small>Research completed in this session</small>
          </div>

          <div className="stat-card">
            <span>Research Results</span>
            <h2>{researchResult?.market_data?.length ?? "--"}</h2>
            <small>Web results collected</small>
          </div>

          <div className="stat-card">
            <span>Sources Analyzed</span>
            <h2>{analysis.sources?.length ?? "--"}</h2>
            <small>References in market analysis</small>
          </div>

        </section>

        {/* RESEARCH FORM */}
        <section className="research-section">

          <div className="section-heading">
            <div>
              <h2>Start New Research</h2>
              <p>
                Define your hiring requirements to begin market analysis.
              </p>
            </div>

            <span className="ai-badge">✦ AI Powered</span>
          </div>

          <form onSubmit={handleSubmit}>

            <div className="form-grid">

              <div className="form-group">
                <label>Job Title *</label>

                <input
                  name="jobTitle"
                  placeholder="e.g. Software Engineer"
                  value={formData.jobTitle}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Target Location *</label>

                <input
                  name="location"
                  placeholder="e.g. Bangalore, India"
                  value={formData.location}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Experience Level</label>

                <select
                  name="experience"
                  value={formData.experience}
                  onChange={handleChange}
                >
                  <option>0-2 years</option>
                  <option>2-4 years</option>
                  <option>4-7 years</option>
                  <option>7-10 years</option>
                  <option>10+ years</option>
                </select>
              </div>

              <div className="form-group">
                <label>Work Mode</label>

                <select
                  name="workMode"
                  value={formData.workMode}
                  onChange={handleChange}
                >
                  <option>Remote</option>
                  <option>Hybrid</option>
                  <option>On-site</option>
                </select>
              </div>

              <div className="form-group full-width">
                <label>Employment Type</label>

                <select
                  name="employmentType"
                  value={formData.employmentType}
                  onChange={handleChange}
                >
                  <option>Full-time</option>
                  <option>Part-time</option>
                  <option>Contract</option>
                  <option>Internship</option>
                </select>
              </div>

            </div>

            <div className="form-footer">
              <p>* Required fields</p>

              <button type="submit" disabled={loading}>
                {loading
                  ? "Researching..."
                  : "✦ Start AI Research →"}
              </button>
            </div>

          </form>

          {/* LOADING MESSAGE */}
          {loading && (
            <div className="preview-result">
              <h3>AI research is in progress...</h3>

              <p>
                Planner, Researcher, Analyst and Reporter agents
                are processing your requirements.
              </p>

              <small>
                This may take some time. Please keep this page open.
              </small>
            </div>
          )}

          {/* ERROR MESSAGE */}
          {error && (
            <div className="preview-result error-result">
              <h3>Research could not be completed</h3>
              <p>{error}</p>
            </div>
          )}

        </section>
          </>
        )}

        {/* RESEARCH HISTORY PAGE */}
        {activePage === "history" && (
          <section className="history-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">SAVED RESEARCH</p>
                <h2>Research History</h2>
                <p>View and manage your previously completed research.</p>
              </div>

              <span className="ai-badge">
                {researchHistory.length} Saved Reports
              </span>
            </div>

            {researchHistory.length === 0 ? (
              <div className="history-empty">
                <h3>No research history yet</h3>
                <p>
                  Your completed research reports will appear here.
                  Start a new research request to create your first report.
                </p>
                <button
                  type="button"
                  onClick={() => setActivePage("dashboard")}
                >
                  Start New Research
                </button>
              </div>
            ) : (
              <div className="history-list">
                {researchHistory.map((entry) => (
                  <div className="history-card" key={entry.id}>
                    <div className="history-card-info">
                      <h3>
                        {entry.requirements?.job_title || "Untitled Research"}
                      </h3>
                      <p>
                        {entry.requirements?.location || "Location not specified"}
                      </p>
                      <small>
                        {new Date(entry.createdAt).toLocaleString("en-IN")}
                      </small>
                      <span className="history-status">
                        ✓ Research Completed
                      </span>
                    </div>

                    <div className="history-card-actions">
                      <button
                        type="button"
                        onClick={() => handleOpenHistory(entry)}
                      >
                        View Report
                      </button>
                      <button
                        type="button"
                        className="history-delete-btn"
                        onClick={() => handleDeleteHistory(entry.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* REPORTS PAGE */}
        {activePage === "reports" && (
          <section className="history-section reports-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">GENERATED DOCUMENTS</p>
                <h2>Research Reports</h2>
                <p>
                  Access, view and download your completed market research reports.
                </p>
              </div>

              <span className="ai-badge">
                {researchHistory.length} Total Reports
              </span>
            </div>

            {researchHistory.length === 0 ? (
              <div className="history-empty">
                <h3>No reports available</h3>
                <p>
                  Complete an AI research request to generate your first report.
                </p>
                <button
                  type="button"
                  onClick={() => setActivePage("dashboard")}
                >
                  Start New Research
                </button>
              </div>
            ) : (
              <div className="history-list">
                {researchHistory.map((entry) => (
                  <div className="history-card" key={entry.id}>
                    <div className="history-card-info">
                      <h3>
                        {entry.requirements?.job_title || "Untitled Research"}
                      </h3>
                      <p>
                        {entry.requirements?.location || "Location not specified"}
                      </p>
                      <small>
                        Generated: {" "}
                        {new Date(entry.createdAt).toLocaleString("en-IN")}
                      </small>
                      <span className="history-status">
                        ✓ Report Available
                      </span>
                    </div>

                    <div className="history-card-actions">
                      <button
                        type="button"
                        onClick={() => handleOpenHistory(entry)}
                      >
                        View Report
                      </button>
                      <button
                        type="button"
                        className="download-pdf-btn"
                        onClick={() => handleDownloadPDF(entry.result)}
                      >
                        ↓ Download PDF
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* MARKET INSIGHTS DASHBOARD */}
        {(activePage === "dashboard" || activePage === "report-detail") && researchResult && (
          <section className="dashboard-section">

            {/* DASHBOARD HEADER */}
            <div className="dashboard-heading">
              <div>
                <p className="eyebrow">RESEARCH OUTPUT</p>

                <h2>
                  {activePage === "report-detail"
                    ? "Research Report Details"
                    : "Market Insights Dashboard"}
                </h2>

                <p>
                  {researchResult.requirements.job_title} ·{" "}
                  {researchResult.requirements.location}
                </p>
              </div>

              <div className="dashboard-actions">
                {activePage === "report-detail" && (
                  <button
                    type="button"
                    className="back-to-reports-btn"
                    onClick={() => setActivePage("reports")}
                  >
                    ← Back to Reports
                  </button>
                )}
                <button
                  type="button"
                  className="download-pdf-btn"
                  onClick={() => handleDownloadPDF()}
                >
                  ↓ Download PDF
                </button>

                <span className="completed-badge">
                  ✓ Research Completed
                </span>
              </div>
            </div>

            {/* EXECUTIVE SUMMARY */}
            <div className="executive-card">

              <div className="insight-title">
                <span className="insight-icon">✦</span>
                <h3>Executive Summary</h3>
              </div>

              <p>
                {analysis.executive_summary || "No summary available."}
              </p>

            </div>

            {/* MARKET INSIGHTS */}
            <div className="insights-grid">

              {/* HIRING TRENDS */}
              <div className="insight-card">

                <div className="insight-title">
                  <span className="insight-icon">↗</span>
                  <h3>Hiring Market Trends</h3>
                </div>

                <InsightList
                  items={analysis.market_trends}
                  emptyMessage="No market trends available."
                />

              </div>

              {/* SALARY INSIGHTS */}
              <div className="insight-card">

                <div className="insight-title">
                  <span className="insight-icon">₹</span>
                  <h3>Salary Insights</h3>
                </div>

                <InsightList
                  items={analysis.salary_insights}
                  emptyMessage="No salary information available."
                />

              </div>

              {/* IN-DEMAND SKILLS */}
              <div className="insight-card">

                <div className="insight-title">
                  <span className="insight-icon">⌘</span>
                  <h3>In-Demand Skills</h3>
                </div>

                <div className="skill-tags">

                  {analysis.in_demand_skills?.length ? (
                    analysis.in_demand_skills.map((skill, index) => (
                      <span className="skill-tag" key={index}>
                        {skill}
                      </span>
                    ))
                  ) : (
                    <p className="empty-insight">
                      No skills identified.
                    </p>
                  )}

                </div>
              </div>

              {/* TALENT AVAILABILITY */}
              <div className="insight-card">

                <div className="insight-title">
                  <span className="insight-icon">◎</span>
                  <h3>Talent Availability</h3>
                </div>

                <p className="insight-description">
                  {analysis.talent_availability || "Insufficient data."}
                </p>

              </div>

              {/* HIRING LOCATIONS */}
              <div className="insight-card">

                <div className="insight-title">
                  <span className="insight-icon">⌖</span>
                  <h3>Hiring Locations</h3>
                </div>

                <InsightList
                  items={analysis.hiring_locations}
                  emptyMessage="No hiring locations identified."
                />

              </div>

              {/* SOURCING CHANNELS */}
              <div className="insight-card">

                <div className="insight-title">
                  <span className="insight-icon">◈</span>
                  <h3>Sourcing Channels</h3>
                </div>

                <InsightList
                  items={analysis.sourcing_channels}
                  emptyMessage="No sourcing channels identified."
                />

              </div>

              {/* COMPETITOR INSIGHTS */}
              <div className="insight-card">

                <div className="insight-title">
                  <span className="insight-icon">▣</span>
                  <h3>Competitor Insights</h3>
                </div>

                <InsightList
                  items={analysis.competitor_insights}
                  emptyMessage="No competitor insights available."
                />

              </div>

              {/* RESEARCH GAPS */}
              <div className="insight-card">

                <div className="insight-title">
                  <span className="insight-icon">!</span>
                  <h3>Research Gaps</h3>
                </div>

                <InsightList
                  items={analysis.research_gaps}
                  emptyMessage="No research gaps reported."
                />

              </div>

            </div>

            {/* INTERACTIVE CHARTS */}
            <div className="charts-grid">

              {/* SALARY COMPARISON */}
              <div className="chart-card">

                <h3>Salary Comparison</h3>

                <p className="chart-description">
                  Salary ranges reported by collected research sources.
                </p>

                {comparableSalaryData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={comparableSalaryData}>
                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11 }}
                        />

                        <YAxis
                          tickFormatter={(value) =>
                            new Intl.NumberFormat("en", {
                              notation: "compact",
                              maximumFractionDigits: 1,
                            }).format(value)
                          }
                        />

                        <Tooltip />
                        <Legend />

                        <Bar
                          dataKey="min_salary"
                          name="Minimum Salary"
                          fill="#7564ee"
                        />

                        <Bar
                          dataKey="max_salary"
                          name="Maximum Salary"
                          fill="#20b981"
                        />
                      </BarChart>
                    </ResponsiveContainer>

                    <small className="chart-description">
                      Currency: {salaryCurrency} · Period: {salaryPeriod}
                    </small>

                    <ChartSources
                      items={comparableSalaryData}
                      labelField="label"
                    />
                  </>
                ) : (
                  <p className="empty-insight">
                    Insufficient numerical salary data for a chart.
                  </p>
                )}

              </div>

              {/* SKILL DEMAND */}
              <div className="chart-card">

                <h3>Technical Skill Demand</h3>

                <p className="chart-description">
                  Numerical skill-demand measurements from research sources.
                </p>

                {comparableSkillData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart
                        data={comparableSkillData}
                        layout="vertical"
                        margin={{ left: 25, right: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis type="number" />

                        <YAxis
                          type="category"
                          dataKey="skill"
                          width={90}
                          tick={{ fontSize: 11 }}
                        />

                        <Tooltip />

                        <Bar
                          dataKey="value"
                          name="Demand"
                          fill="#7564ee"
                          radius={[0, 5, 5, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>

                    <small className="chart-description">
                      Measurement: {skillUnit}
                    </small>

                    <ChartSources
                      items={comparableSkillData}
                      labelField="skill"
                    />
                  </>
                ) : (
                  <p className="empty-insight">
                    Insufficient numerical skill-demand data for a chart.
                  </p>
                )}

              </div>

              {/* HIRING TRENDS */}
              <div className="chart-card">

                <h3>Hiring Trends</h3>

                <p className="chart-description">
                  Hiring activity measurements reported by research sources.
                </p>

                {comparableTrendData.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={comparableTrendData}>
                        <CartesianGrid strokeDasharray="3 3" />

                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11 }}
                        />

                        <YAxis />

                        <Tooltip />

                        <Bar
                          dataKey="value"
                          name="Hiring Activity"
                          fill="#20b981"
                          radius={[5, 5, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>

                    <small className="chart-description">
                      Measurement: {trendUnit}
                    </small>

                    <ChartSources
                      items={comparableTrendData}
                      labelField="label"
                    />
                  </>
                ) : (
                  <p className="empty-insight">
                    Insufficient numerical hiring-trend data for a chart.
                  </p>
                )}

              </div>

            </div>

            {/* RESEARCH SOURCES */}
            <div className="sources-card">

              <div className="insight-title">
                <span className="insight-icon">↗</span>
                <h3>Research Sources</h3>
              </div>

              {analysis.sources?.length ? (
                <ol className="source-list">

                  {analysis.sources.map((source, index) => (
                    <li key={index}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {source.title || source.url}
                      </a>
                    </li>
                  ))}

                </ol>
              ) : (
                <p className="empty-insight">
                  No sources available.
                </p>
              )}

            </div>

            {/* COMPLETE RESEARCH REPORT */}
            <details className="full-report">

              <summary>
                View Complete Research Report
              </summary>

              <div className="report-content">
                <ReactMarkdown>
                  {researchResult.final_report || ""}
                </ReactMarkdown>
              </div>

            </details>

          </section>
        )}

        <footer>
          TalentScout AI · Intelligent Talent Market Research
        </footer>

      </main>
    </div>
  );
}

export default App;
