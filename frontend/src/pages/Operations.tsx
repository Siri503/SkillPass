
import { useEffect, useState } from "react";
import {
  Users,
  Upload,
  CheckCircle,
  Award,
  FileSpreadsheet,
  Search,
  ShieldCheck,
} from "lucide-react";
import api from "../services/api";

type OperationsProps = {
  activePage: "Candidates" | "CSV Upload" | "Approvals" | "Certificates";
};

type Batch = {
  id: string;
  name: string;
  status: string;
  course?: { name: string; code: string };
  centre?: { name: string };
};

type Candidate = {
  id: string;
  name: string;
  phone: string;
  attendance: number;
  theoryMarks: number;
  practicalMarks: number;
  status: "ELIGIBLE" | "NOT_ELIGIBLE";
  eligibilityReason?: string | null;
  certificate?: {
    certificateNumber: string;
    verificationCode: string;
    issuedAt?: string;
  } | null;
};

export default function Operations({ activePage }: OperationsProps) {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [batchId, setBatchId] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [batchLoading, setBatchLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationResult, setVerificationResult] = useState<any>(null);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    attendance: 0,
    theoryMarks: 0,
    practicalMarks: 0,
  });

  const selectedBatch = batches.find((batch) => batch.id === batchId);

  const eligible = candidates.filter(
    (candidate) => candidate.status === "ELIGIBLE"
  );

  const notEligible = candidates.filter(
    (candidate) => candidate.status === "NOT_ELIGIBLE"
  );

  // Load all batches for the dropdown.
  const loadBatches = async () => {
    try {
      const response = await api.get("/batches");
      setBatches(response.data.batches || []);
    } catch (err) {
      console.error(err);
      setError("Unable to load batches. Check backend connection.");
    } finally {
      setBatchLoading(false);
    }
  };

  useEffect(() => {
    loadBatches();
  }, []);

  // Load candidates for the selected batch.
  const loadCandidates = async (id = batchId) => {
    if (!id) {
      setCandidates([]);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await api.get(`/batches/${id}/candidates`);
      setCandidates(response.data.candidates || []);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Unable to load candidates.");
      setCandidates([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBatchChange = async (id: string) => {
    setBatchId(id);
    setCandidates([]);
    setMessage("");
    setError("");
    setVerificationResult(null);

    if (id && activePage !== "CSV Upload") {
      await loadCandidates(id);
    }
  };

  // Register one candidate.
  const addCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!batchId) {
      setError("Please select a batch.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await api.post("/candidates", {
        batchId,
        ...form,
      });

      const eligibleResult = response.data.eligibility?.eligible;

      setMessage(
        eligibleResult === true
          ? "Candidate registered successfully. Candidate is eligible!"
          : eligibleResult === false
          ? "Candidate registered successfully. Candidate is not eligible."
          : "Candidate registered successfully."
      );

      setForm({
        name: "",
        phone: "",
        attendance: 0,
        theoryMarks: 0,
        practicalMarks: 0,
      });

      await loadCandidates(batchId);
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message || "Unable to register candidate."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Upload candidate CSV.
  const uploadCSV = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!batchId || !file) {
      setError("Please select a batch and CSV file.");
      return;
    }

    const data = new FormData();
    data.append("file", file);

    setSubmitting(true);

    try {
      const response = await api.post(
        `/batches/${batchId}/upload`,
        data
      );

      const result = response.data;

      setMessage(
        `${result.message}. Imported: ${result.imported}, Eligible: ${result.eligible}, Not eligible: ${result.notEligible}, Skipped: ${result.skipped}.`
      );

      setFile(null);
      await loadCandidates(batchId);
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message ||
          "CSV upload failed. Check the file format."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Approve selected batch and issue certificates.
  const approveBatch = async () => {
    if (!batchId) {
      setError("Please select a batch first.");
      return;
    }

    const confirmed = window.confirm(
      "Approve this batch and issue certificates to all eligible candidates?"
    );

    if (!confirmed) return;

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post(`/batches/${batchId}/approve`);

      setMessage(
        `${response.data.message}. Total candidates: ${response.data.totalCandidates}. Eligible: ${response.data.eligibleCandidates}. Certificates issued: ${response.data.certificatesIssued}.`
      );

      await loadCandidates(batchId);
      await loadBatches();
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message || "Batch approval failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Verify a certificate using its verification code.
  const verifyCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setVerificationResult(null);

    if (!verificationCode.trim()) {
      setError("Enter a verification code.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await api.get(
        `/certificates/verify/${encodeURIComponent(
          verificationCode.trim()
        )}`
      );

      setVerificationResult(response.data);
    } catch (err: any) {
      console.error(err);
      setError(
        err.response?.data?.message || "Certificate verification failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="operations-page">
      {message && <div className="success-message">{message}</div>}
      {error && <div className="error-message">{error}</div>}

      {/* COMMON BATCH SELECTION */}
      <div className="panel operation-card">
        <div className="operation-heading">
          <FileSpreadsheet />
          <div>
            <h3>Select Training Batch</h3>
            <p>Choose a batch to manage its candidates and records.</p>
          </div>
        </div>

        <label className="batch-select-label">
          Training Batch
          <select
            value={batchId}
            disabled={batchLoading}
            onChange={(e) => handleBatchChange(e.target.value)}
          >
            <option value="">
              {batchLoading ? "Loading batches..." : "Choose a batch"}
            </option>

            {batches.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.name} — {batch.course?.code || "Course"} —{" "}
                {batch.centre?.name || "Centre"}
              </option>
            ))}
          </select>
        </label>

        {selectedBatch && (
          <p className="batch-selected-info">
            Selected: <strong>{selectedBatch.name}</strong>
            {" · "}Status: {selectedBatch.status}
          </p>
        )}

        {!batchLoading && batches.length === 0 && (
          <p>No batches found. Create a batch first in Batch Management.</p>
        )}
      </div>

      {/* CANDIDATES */}
      {activePage === "Candidates" && (
        <>
          <div className="panel operation-card">
            <div className="operation-heading">
              <Users />
              <div>
                <h3>Candidate Registration</h3>
                <p>Register candidates and automatically evaluate eligibility.</p>
              </div>
            </div>

            <form className="operation-grid" onSubmit={addCandidate}>
              <label>
                Candidate Name
                <input
                  required
                  placeholder="Full name"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </label>

              <label>
                Phone Number
                <input
                  required
                  type="tel"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  placeholder="10-digit phone number"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: e.target.value })
                  }
                />
              </label>

              <label>
                Attendance (%)
                <input
                  required
                  type="number"
                  min="0"
                  max="100"
                  value={form.attendance}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      attendance: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Theory Marks
                <input
                  required
                  type="number"
                  min="0"
                  value={form.theoryMarks}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      theoryMarks: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                Practical Marks
                <input
                  required
                  type="number"
                  min="0"
                  value={form.practicalMarks}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      practicalMarks: Number(e.target.value),
                    })
                  }
                />
              </label>

              <button
                className="operation-button"
                disabled={submitting || !batchId}
              >
                {submitting ? "Registering..." : "Register Candidate"}
              </button>
            </form>
          </div>

          <CandidateTable
            candidates={candidates}
            loading={loading}
            title="Registered Candidates"
          />
        </>
      )}

      {/* CSV UPLOAD */}
      {activePage === "CSV Upload" && (
        <div className="panel operation-card">
          <div className="operation-heading">
            <FileSpreadsheet />
            <div>
              <h3>Bulk Candidate Upload</h3>
              <p>Upload candidate attendance and marks using a CSV file.</p>
            </div>
          </div>

          <form onSubmit={uploadCSV} className="csv-form">
            <div className="csv-drop-area">
              <Upload size={35} />
              <h4>Select CSV File</h4>
              <p>Choose a CSV file containing candidate details.</p>

              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) =>
                  setFile(e.target.files?.[0] || null)
                }
              />

              {file && <p className="selected-file">{file.name}</p>}
            </div>

            <button
              className="operation-button"
              disabled={submitting || !file || !batchId}
            >
              {submitting ? "Uploading..." : "Upload Candidates"}
            </button>
          </form>

          <div className="csv-instructions">
            <h4>Required CSV columns</h4>
            <code>name,phone,attendance,theoryMarks,practicalMarks</code>
            <p>Example:</p>
            <code>Rahul,9876543210,85,75,40</code>
          </div>
        </div>
      )}

      {/* APPROVALS */}
      {activePage === "Approvals" && (
        <>
          <div className="approval-stats">
            <div className="panel approval-stat">
              <span>Total Candidates</span>
              <h2>{candidates.length}</h2>
            </div>

            <div className="panel approval-stat">
              <span>Eligible</span>
              <h2 className="eligible-text">{eligible.length}</h2>
            </div>

            <div className="panel approval-stat">
              <span>Not Eligible</span>
              <h2 className="rejected-text">{notEligible.length}</h2>
            </div>
          </div>

          <div className="panel operation-card">
            <div className="operation-heading">
              <CheckCircle />
              <div>
                <h3>Batch Eligibility Review</h3>
                <p>Review eligibility before approving the selected batch.</p>
              </div>
            </div>

            <button
              className="operation-button"
              onClick={approveBatch}
              disabled={
                submitting ||
                loading ||
                !batchId ||
                candidates.length === 0 ||
                selectedBatch?.status === "APPROVED"
              }
            >
              <CheckCircle size={17} />
              {submitting
                ? "Processing..."
                : selectedBatch?.status === "APPROVED"
                ? "Batch Already Approved"
                : "Approve Batch & Issue Certificates"}
            </button>

            {selectedBatch?.status === "APPROVED" && (
              <p className="certificate-note">
                This batch has already been approved.
              </p>
            )}
          </div>

          <CandidateTable
            candidates={candidates}
            loading={loading}
            title="Eligibility Results"
          />
        </>
      )}

      {/* CERTIFICATES */}
      {activePage === "Certificates" && (
        <>
          <div className="panel operation-card">
            <div className="operation-heading">
              <Award />
              <div>
                <h3>Issued Certificates</h3>
                <p>Certificates issued to eligible candidates in this batch.</p>
              </div>
            </div>

            {loading ? (
              <p>Loading certificate records...</p>
            ) : (
              <div className="operation-table-wrap">
                <table className="operation-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Certificate Number</th>
                      <th>Verification Code</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {candidates
                      .filter((candidate) => candidate.certificate)
                      .map((candidate) => (
                        <tr key={candidate.id}>
                          <td>{candidate.name}</td>
                          <td>{candidate.certificate?.certificateNumber}</td>
                          <td>{candidate.certificate?.verificationCode}</td>
                          <td>
                            <span className="eligible-badge">Issued</span>
                          </td>
                        </tr>
                      ))}

                    {candidates.filter((candidate) => candidate.certificate)
                      .length === 0 && (
                      <tr>
                        <td colSpan={4}>
                          No issued certificates found. Approve the batch first.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="panel operation-card">
            <div className="operation-heading">
              <ShieldCheck />
              <div>
                <h3>Verify Certificate</h3>
                <p>Check whether a certificate verification code is valid.</p>
              </div>
            </div>

            <form className="candidate-search" onSubmit={verifyCertificate}>
              <input
                placeholder="Enter certificate verification code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
              />

              <button className="operation-button" disabled={submitting}>
                <Search size={17} />
                {submitting ? "Verifying..." : "Verify"}
              </button>
            </form>

            {verificationResult && (
              <div className="verification-result">
                <span className="eligible-badge">Valid Certificate</span>
                <p>
                  <strong>Candidate:</strong>{" "}
                  {verificationResult.certificate?.candidateName}
                </p>
                <p>
                  <strong>Course:</strong>{" "}
                  {verificationResult.certificate?.courseName}
                </p>
                <p>
                  <strong>Training Centre:</strong>{" "}
                  {verificationResult.certificate?.trainingCentre}
                </p>
                <p>
                  <strong>Certificate Number:</strong>{" "}
                  {verificationResult.certificate?.certificateNumber}
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function CandidateTable({
  candidates,
  loading,
  title,
}: {
  candidates: Candidate[];
  loading: boolean;
  title: string;
}) {
  return (
    <div className="panel operation-card">
      <div className="operation-heading">
        <Users />
        <div>
          <h3>{title}</h3>
          <p>Candidate performance and eligibility details.</p>
        </div>
      </div>

      <div className="operation-table-wrap">
        <table className="operation-table">
          <thead>
            <tr>
              <th>Candidate</th>
              <th>Phone</th>
              <th>Attendance</th>
              <th>Theory</th>
              <th>Practical</th>
              <th>Eligibility</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6}>Loading candidates...</td>
              </tr>
            ) : candidates.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  No candidates found. Select a batch first.
                </td>
              </tr>
            ) : (
              candidates.map((candidate) => {
                const isEligible = candidate.status === "ELIGIBLE";

                return (
                  <tr key={candidate.id}>
                    <td>{candidate.name}</td>
                    <td>{candidate.phone}</td>
                    <td>{candidate.attendance}%</td>
                    <td>{candidate.theoryMarks}</td>
                    <td>{candidate.practicalMarks}</td>
                    <td>
                      <span
                        className={
                          isEligible ? "eligible-badge" : "rejected-badge"
                        }
                      >
                        {isEligible ? "Eligible" : "Not Eligible"}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
