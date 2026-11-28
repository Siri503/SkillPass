
import { useEffect, useState } from "react";
import { GraduationCap, Building2, BookOpen } from "lucide-react";
import api from "../services/api";

export default function Batches() {
  const [courses, setCourses] = useState<any[]>([]);
  const [centres, setCentres] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    courseId: "",
    centreId: "",
  });

  // Load courses and training centres
  const loadData = async () => {
    try {
      const [courseRes, centreRes] = await Promise.all([
        api.get("/courses"),
        api.get("/centres"),
      ]);

      setCourses(courseRes.data.courses || []);
      setCentres(centreRes.data.centres || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load courses and training centres.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Find selected course and its eligibility rule
  const selectedCourse = courses.find(
    (course) => course.id === form.courseId
  );

  const selectedRuleId = selectedCourse?.rules?.[0]?.id || "";

  // Create batch
  const createBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!selectedRuleId) {
      setError("Eligibility rule not found for this course.");
      return;
    }

    setSubmitting(true);

    try {
      await api.post("/batches", {
        name: form.name,
        courseId: form.courseId,
        centreId: form.centreId,
        ruleId: selectedRuleId,
      });

      setMessage("Batch created successfully!");

      setForm({
        name: "",
        courseId: "",
        centreId: "",
      });
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message || "Unable to create batch."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="batches-page">

      {/* Success and Error Messages */}
      {message && (
        <div className="success-message">
          {message}
        </div>
      )}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      {/* Create Batch Form */}
      <div className="panel batch-form">

        <div className="batch-section-heading">
          <div className="batch-heading-icon">
            <GraduationCap size={23} />
          </div>
          <div>
            <h3>Create New Batch</h3>
            <p>Register a batch by selecting a course and training centre.</p>
          </div>
        </div>

        {loading ? (
          <p>Loading courses and training centres...</p>
        ) : (
          <form
            onSubmit={createBatch}
            className="batch-form-grid"
          >

            {/* Batch Name */}
            <div className="batch-field">
              <label>Batch Name</label>
              <input
                type="text"
                placeholder="Enter batch name"
                required
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                  })
                }
              />
            </div>

            {/* Course Selection */}
            <div className="batch-field">
              <label>
                <BookOpen size={15} />
                Select Course
              </label>

              <select
                required
                value={form.courseId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    courseId: e.target.value,
                  })
                }
              >
                <option value="">Choose Course</option>

                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name} ({course.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Centre Selection */}
            <div className="batch-field">
              <label>
                <Building2 size={15} />
                Select Training Centre
              </label>

              <select
                required
                value={form.centreId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    centreId: e.target.value,
                  })
                }
              >
                <option value="">Choose Centre</option>

                {centres.map((centre) => (
                  <option key={centre.id} value={centre.id}>
                    {centre.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="batch-submit"
              disabled={!selectedRuleId || submitting}
            >
              <GraduationCap size={18} />
              {submitting ? "Creating Batch..." : "Create Batch"}
            </button>

          </form>
        )}
      </div>

      {/* Selected Course Information */}
      {selectedCourse && (
        <div className="panel selected-course-panel">
          <div className="selected-course-icon">
            <BookOpen size={21} />
          </div>

          <div>
            <strong>{selectedCourse.name}</strong>
            <p>Course Code: {selectedCourse.code}</p>
            <span className="status-badge">
              {selectedRuleId
                ? "Eligibility Rules Available"
                : "Eligibility Rule Missing"}
            </span>
          </div>
        </div>
      )}

    </div>
  );
}
