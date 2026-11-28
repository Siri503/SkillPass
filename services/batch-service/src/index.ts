
import express from "express";
import cors from "cors";
import { prisma } from "./lib/prisma.js";
import { checkEligibility } from "./services/eligibility.service.js";
import multer from "multer";
import { parse } from "csv-parse/sync";
import { randomUUID } from "crypto";
const app = express();

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024
  }
});
// Health check
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "SkillPass Batch Service is running!"
  });
});

// 1. Create Course with eligibility rules
app.post("/api/courses", async (req, res) => {
  try {
    const {
      name, code, description, rules
    } = req.body;

    if (!name || !code || !rules) {
      return res.status(400).json({
        success: false,
        message: "Name, code and rules are required"
      });
    }

    const course = await prisma.course.create({
      data: {
        name,
        code,
        description,
        rules: {
          create: {
            version: 1,
            ...rules
          }
        }
      },
      include: { rules: true }
    });

    res.status(201).json({
      success: true,
      course
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not create course"
    });
  }
});

// 2. Get all courses
app.get("/api/courses", async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      include: { rules: true },
      orderBy: { createdAt: "desc" }
    });

    res.json({ success: true, courses });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false });
  }
});

// 3. Register Training Centre
app.post("/api/centres", async (req, res) => {
  try {
    const { name, code, district } = req.body;

    if (!name || !code || !district) {
      return res.status(400).json({
        success: false,
        message: "Name, code and district are required"
      });
    }

    const centre = await prisma.trainingCentre.create({
      data: { name, code, district }
    });

    res.status(201).json({
      success: true,
      centre
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not create training centre"
    });
  }
});

// 4. Get all Training Centres
app.get("/api/centres", async (req, res) => {
  try {
    const centres = await prisma.trainingCentre.findMany();

    res.json({ success: true, centres });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false });
  }
});

// 5. Create Batch
app.post("/api/batches", async (req, res) => {
  try {
    const { name, courseId, centreId, ruleId } = req.body;

    if (!name || !courseId || !centreId || !ruleId) {
      return res.status(400).json({
        success: false,
        message: "Name, courseId, centreId and ruleId are required"
      });
    }

    const batch = await prisma.batch.create({
      data: {
        name,
        courseId,
        centreId,
        ruleId
      }
    });

    res.status(201).json({
      success: true,
      batch
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not create batch. Check the supplied IDs."
    });
  }
});

// 6. Register and evaluate Candidate
app.post("/api/candidates", async (req, res) => {
  try {
    const {
      batchId,
      name,
      phone,
      attendance,
      theoryMarks,
      practicalMarks
    } = req.body;

    if (
      !batchId || !name || !phone ||
      attendance == null ||
      theoryMarks == null ||
      practicalMarks == null
    ) {
      return res.status(400).json({
        success: false,
        message: "All candidate fields are required"
      });
    }

    const batch = await prisma.batch.findUnique({
      where: { id: batchId },
      include: { rule: true }
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found"
      });
    }

    const result = checkEligibility(
      { name, attendance, theoryMarks, practicalMarks },
      batch.rule
    );

    const candidate = await prisma.candidate.create({
      data: {
        batchId,
        name,
        phone,
        attendance,
        theoryMarks,
        practicalMarks,
        status: result.eligible
          ? "ELIGIBLE"
          : "NOT_ELIGIBLE",
        eligibilityReason: result.reasons.join("; ") || null
      }
    });

    res.status(201).json({
      success: true,
      candidate,
      eligibility: result
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not register candidate"
    });
  }
});

// 7. Get candidates in a batch

app.get("/api/batches/:id/candidates", async (req, res) => {
  try {
    const candidates = await prisma.candidate.findMany({
      where: { batchId: req.params.id },
      include: {
        certificate: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    res.json({
      success: true,
      count: candidates.length,
      candidates,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch candidates",
    });
  }
});


const PORT = 4000;

app.post(
  "/api/batches/:id/upload",
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload a CSV file"
        });
      }

      const batchId = String(req.params.id);

      const batch = await prisma.batch.findUnique({
        where: { id: batchId },
        include: { rule: true }
      });

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: "Batch not found"
        });
      }

      const rows = parse(req.file.buffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true
      }) as Record<string, string>[];

      const requiredHeaders = [
        "name",
        "phone",
        "attendance",
        "theoryMarks",
        "practicalMarks"
      ];

      if (
        rows.length === 0 ||
        !requiredHeaders.every(
          (header) => Object.keys(rows[0]).includes(header)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid CSV headers or empty file",
          requiredHeaders
        });
      }

      const candidates = [];

      for (const row of rows) {
        const attendance = Number(row.attendance);
        const theoryMarks = Number(row.theoryMarks);
        const practicalMarks = Number(row.practicalMarks);

        if (
          !row.name ||
          !row.phone ||
          !Number.isFinite(attendance) ||
          !Number.isFinite(theoryMarks) ||
          !Number.isFinite(practicalMarks)
        ) {
          return res.status(400).json({
            success: false,
            message: "CSV contains invalid candidate data",
            row
          });
        }

        const result = checkEligibility(
          {
            name: row.name,
            attendance,
            theoryMarks,
            practicalMarks
          },
          batch.rule
        );

        candidates.push({
          batchId: batch.id,
          name: row.name,
          phone: row.phone,
          attendance,
          theoryMarks,
          practicalMarks,
          status: result.eligible
            ? "ELIGIBLE" as const
            : "NOT_ELIGIBLE" as const,
          eligibilityReason:
            result.reasons.join("; ") || null
        });
      }

      const saved = await prisma.candidate.createMany({
        data: candidates,
        skipDuplicates: true
      });

      return res.status(201).json({
        success: true,
        message: "CSV processing completed",
        totalRows: rows.length,
        imported: saved.count,
        skipped: rows.length - saved.count,
        eligible: candidates.filter(
          c => c.status === "ELIGIBLE"
        ).length,
        notEligible: candidates.filter(
          c => c.status === "NOT_ELIGIBLE"
        ).length
      });

    } catch (error) {
      console.error("CSV Upload Error:", error);

      return res.status(500).json({
        success: false,
        message: "CSV processing failed"
      });
    }
  }
);


app.post("/api/batches/:id/approve", async (req, res) => {
  try {
    const batchId = req.params.id;

    const batch = await prisma.batch.findUnique({
      where: { id: batchId },
      include: { candidates: true }
    });

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found"
      });
    }

    const eligibleCandidates = batch.candidates.filter(
      candidate => candidate.status === "ELIGIBLE"
    );

    const result = await prisma.$transaction(async (tx) => {
      await tx.batch.update({
        where: { id: batchId },
        data: { status: "APPROVED" }
      });

      const certificates = eligibleCandidates.map(
        (candidate, index) => ({
          candidateId: candidate.id,
          certificateNumber:
            `SP-${Date.now()}-${index + 1}`,
          verificationCode: randomUUID()
        })
      );

      const created = await tx.certificate.createMany({
        data: certificates,
        skipDuplicates: true
      });

      return created.count;
    });

    res.json({
      success: true,
      message: "Batch approved successfully",
      batchId,
      totalCandidates: batch.candidates.length,
      eligibleCandidates: eligibleCandidates.length,
      certificatesIssued: result
    });

  } catch (error) {
    console.error("Approval error:", error);

    res.status(500).json({
      success: false,
      message: "Batch approval failed"
    });
  }
});
app.get("/api/batches", async (req, res) => {
  try {
    const batches = await prisma.batch.findMany({
      include: {
        course: true,
        centre: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json({ success: true, batches });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Unable to fetch batches",
    });
  }
});
app.get("/api/certificates/verify/:code", async (req, res) => {
  try {
    const certificate = await prisma.certificate.findUnique({
      where: {
        verificationCode: req.params.code
      },
      include: {
        candidate: {
          include: {
            batch: {
              include: {
                course: true,
                centre: true
              }
            }
          }
        }
      }
    });

    if (!certificate) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: "Certificate not found or invalid"
      });
    }

    res.json({
      success: true,
      valid: true,
      certificate: {
        certificateNumber: certificate.certificateNumber,
        issuedAt: certificate.issuedAt,
        candidateName: certificate.candidate.name,
        courseName: certificate.candidate.batch.course.name,
        trainingCentre: certificate.candidate.batch.centre.name,
        status: certificate.candidate.status
      }
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Verification failed"
    });
  }
});

app.listen(PORT, () => {
  console.log(`SkillPass Batch Service running on port ${PORT}`);
});
