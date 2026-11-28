
import { useEffect, useState } from "react";
import api from "./services/api";
import MasterData from "./pages/MasterData";
import Batches from "./pages/Batches";
import Operations from "./pages/Operations";
import {
  LayoutDashboard,
  Building2,
  BookOpen,
  Users,
  GraduationCap,
  Upload,
  Award,
  CheckCircle,
} from "lucide-react";
import "./App.css";

type Page =
  | "Dashboard"
  | "Training Centres"
  | "Courses"
  | "Batches"
  | "Candidates"
  | "CSV Upload"
  | "Approvals"
  | "Certificates";

function App() {
  const [activePage, setActivePage] = useState<Page>("Dashboard");
  const [courses, setCourses] = useState<any[]>([]);
  const [centres, setCentres] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Training Centres", icon: Building2 },
    { name: "Courses", icon: BookOpen },
    { name: "Batches", icon: GraduationCap },
    { name: "Candidates", icon: Users },
    { name: "CSV Upload", icon: Upload },
    { name: "Approvals", icon: CheckCircle },
    { name: "Certificates", icon: Award },
  ] as const;

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [coursesResponse, centresResponse] = await Promise.all([
        api.get("/courses"),
        api.get("/centres"),
      ]);

      setCourses(coursesResponse.data.courses || []);
      setCentres(centresResponse.data.centres || []);
    } catch (err) {
      console.error("Dashboard data loading failed:", err);
      setError("Unable to load dashboard data. Please check the backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">S</div>
          <div>
            <h2>SkillPass</h2>
            <span>Management Portal</span>
          </div>
        </div>

        <p className="nav-heading">MAIN MENU</p>

        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => setActivePage(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="profile-avatar">A</div>
          <div>
            <strong>Administrator</strong>
            <span>SkillPass Admin</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">SkillPass / {activePage}</span>
            <h2>{activePage}</h2>
          </div>
          <div className="admin-label">
            <span className="online-dot"></span>
            Admin Portal
          </div>
        </header>

        <section className="content-area">
          {activePage === "Dashboard" ? (
            <>
              <div className="welcome-section">
                <div>
                  <h1>Welcome to SkillPass 👋</h1>
                  <p>
                    Manage training centres, courses, batches and
                    candidate certifications.
                  </p>
                </div>
              </div>

              {error && (
                <div className="error-message">
                  {error}
                  <button onClick={fetchDashboardData}>Retry</button>
                </div>
              )}

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon purple">
                    <BookOpen />
                  </div>
                  <span>Total Courses</span>
                  <h2>{loading ? "..." : courses.length}</h2>
                  <small>Registered courses</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon blue">
                    <Building2 />
                  </div>
                  <span>Training Centres</span>
                  <h2>{loading ? "..." : centres.length}</h2>
                  <small>Registered centres</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">
                    <GraduationCap />
                  </div>
                  <span>Batch Management</span>
                  <h2>Active</h2>
                  <small>Batch service available</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">
                    <Award />
                  </div>
                  <span>Certificates</span>
                  <h2>Ready</h2>
                  <small>Certificate verification enabled</small>
                </div>
              </div>

              <div className="dashboard-grid">
                <div className="panel">
                  <div className="panel-header">
                    <h3>Registered Courses</h3>
                    <button onClick={() => setActivePage("Courses")}>
                      View all
                    </button>
                  </div>

                  {loading ? (
                    <p>Loading courses...</p>
                  ) : courses.length === 0 ? (
                    <p>No courses registered yet.</p>
                  ) : (
                    courses.map((course) => (
                      <div className="data-row" key={course.id}>
                        <div className="course-avatar">
                          <BookOpen size={18} />
                        </div>
                        <div>
                          <strong>{course.name}</strong>
                          <small>{course.code}</small>
                        </div>
                        <span className="status-badge">Registered</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h3>Training Centres</h3>
                    <button
                      onClick={() => setActivePage("Training Centres")}
                    >
                      View all
                    </button>
                  </div>

                  {loading ? (
                    <p>Loading centres...</p>
                  ) : centres.length === 0 ? (
                    <p>No training centres registered yet.</p>
                  ) : (
                    centres.map((centre) => (
                      <div className="data-row" key={centre.id}>
                        <div className="course-avatar blue">
                          <Building2 size={18} />
                        </div>
                        <div>
                          <strong>{centre.name}</strong>
                          <small>{centre.district}</small>
                        </div>
                        <span className="status-badge">Registered</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : activePage === "Training Centres" ||
            activePage === "Courses" ? (
            <MasterData activePage={activePage} />
          ) : activePage === "Batches" ? (
            <Batches />
          ) : (
            <Operations activePage={activePage} />
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
