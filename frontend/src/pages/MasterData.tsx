
import { useEffect, useState } from "react";
import api from "../services/api";

type MasterDataProps = {
  activePage: "Training Centres" | "Courses";
};

export default function MasterData({ activePage }: MasterDataProps) {
  const [centres, setCentres] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [centreForm, setCentreForm] = useState({
    name: "",
    code: "",
    district: "",
  });

  const [courseForm, setCourseForm] = useState({
    name: "",
    code: "",
    description: "",
    minAttendance: 75,
    maxAttendance: 100,
    minTheoryMarks: 40,
    maxTheoryMarks: 100,
    minPracticalMarks: 20,
    maxPracticalMarks: 50,
  });

  const loadData = async () => {
    try {
      const [centreRes, courseRes] = await Promise.all([
        api.get("/centres"),
        api.get("/courses"),
      ]);
      setCentres(centreRes.data.centres || []);
      setCourses(courseRes.data.courses || []);
    } catch {
      setError("Unable to load data. Check backend connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addCentre = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      await api.post("/centres", centreForm);
      setCentreForm({ name: "", code: "", district: "" });
      setMessage("Training centre added successfully.");
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || "Unable to add centre.");
    }
  };

  const addCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const { minAttendance, maxAttendance, minTheoryMarks,
        maxTheoryMarks, minPracticalMarks, maxPracticalMarks,
        ...courseDetails } = courseForm;

        await api.post("/courses", {
        ...courseDetails,
        rules: {
            minAttendance,
            maxAttendance,
            minTheoryMarks,
            maxTheoryMarks,
            minPracticalMarks,
            maxPracticalMarks,
        },
        });
      setCourseForm({
        name: "",
        code: "",
        description: "",
        minAttendance: 75,
        maxAttendance: 100,
        minTheoryMarks: 40,
        maxTheoryMarks: 100,
        minPracticalMarks: 20,
        maxPracticalMarks: 50,
      });
      setMessage("Course added successfully.");
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message || "Unable to add course.");
    }
  };

  return (
    <div>
      {message && <div className="success-message">{message}</div>}
      {error && <div className="error-message">{error}</div>}

      {activePage === "Training Centres" ? (
        <>
          <div className="panel master-form">
            <h3>Add Training Centre</h3>
            <form onSubmit={addCentre}>
              <input
                placeholder="Centre Name"
                required
                value={centreForm.name}
                onChange={(e) =>
                  setCentreForm({ ...centreForm, name: e.target.value })
                }
              />
              <input
                placeholder="Centre Code"
                required
                value={centreForm.code}
                onChange={(e) =>
                  setCentreForm({ ...centreForm, code: e.target.value })
                }
              />
              <input
                placeholder="District"
                required
                value={centreForm.district}
                onChange={(e) =>
                  setCentreForm({ ...centreForm, district: e.target.value })
                }
              />
              <button type="submit">Add Training Centre</button>
            </form>
          </div>

          <div className="panel">
            <h3>Registered Training Centres ({centres.length})</h3>
            {loading ? (
              <p>Loading...</p>
            ) : centres.length === 0 ? (
              <p>No centres registered yet.</p>
            ) : (
              centres.map((centre) => (
                <div className="data-row" key={centre.id}>
                  <div>
                    <strong>{centre.name}</strong>
                    <small>{centre.code} · {centre.district}</small>
                  </div>
                  <span className="status-badge">Registered</span>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        <>
          <div className="panel master-form">
            <h3>Add Course</h3>
            <form onSubmit={addCourse}>
              <input
                placeholder="Course Name"
                required
                value={courseForm.name}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, name: e.target.value })
                }
              />
              <input
                placeholder="Course Code"
                required
                value={courseForm.code}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, code: e.target.value })
                }
              />
              <input
                placeholder="Description"
                value={courseForm.description}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, description: e.target.value })
                }
              />

              <h4>Eligibility Rules</h4>
              {(
                [
                  ["minAttendance", "Minimum Attendance"],
                  ["maxAttendance", "Maximum Attendance"],
                  ["minTheoryMarks", "Minimum Theory Marks"],
                  ["maxTheoryMarks", "Maximum Theory Marks"],
                  ["minPracticalMarks", "Minimum Practical Marks"],
                  ["maxPracticalMarks", "Maximum Practical Marks"],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    type="number"
                    required
                    value={courseForm[key]}
                    onChange={(e) =>
                      setCourseForm({
                        ...courseForm,
                        [key]: Number(e.target.value),
                      })
                    }
                  />
                </label>
              ))}

              <button type="submit">Add Course</button>
            </form>
          </div>

          <div className="panel">
            <h3>Registered Courses ({courses.length})</h3>
            {loading ? (
              <p>Loading...</p>
            ) : courses.length === 0 ? (
              <p>No courses registered yet.</p>
            ) : (
              courses.map((course) => (
                <div className="data-row" key={course.id}>
                  <div>
                    <strong>{course.name}</strong>
                    <small>{course.code}</small>
                  </div>
                  <span className="status-badge">Registered</span>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
