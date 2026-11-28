# SkillPass – Certificate Issuance and Verification Platform

SkillPass is a web-based platform designed to manage training centres, courses, batches, and candidate certifications.

The application evaluates candidate eligibility based on course-specific attendance and examination criteria. It also supports bulk candidate data uploads, batch approvals, certificate generation, and certificate verification.

## Features Implemented

- **Training Centre Management:** Register and view training centres.
- **Course Management:** Create courses and configure eligibility rules.
- **Batch Management:** Create batches by selecting a course and training centre.
- **Candidate Registration:** Add candidates with attendance, theory marks, and practical marks.
- **Eligibility Evaluation:** Automatically determine whether candidates are eligible based on configured course rules.
- **CSV Upload:** Upload multiple candidate records using a CSV file.
- **Batch Approval:** Approve batches and issue certificates to eligible candidates.
- **Certificate Generation:** Generate unique certificate numbers and verification codes.
- **Certificate Verification:** Verify certificates using their verification codes.
- **Dashboard:** View registered courses and training centres.

## Technology Stack

- **Frontend:** React.js, TypeScript, Vite
- **Styling:** CSS
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **ORM:** Prisma
- **API Integration:** Axios
- **Icons:** Lucide React
- **CSV Processing:** csv-parse
- **File Upload:** Multer

## Application Workflow

1. Register training centres.
2. Create courses and define eligibility criteria.
3. Create batches by selecting a course and training centre.
4. Register candidates manually or upload candidate details through CSV.
5. Automatically evaluate candidate eligibility.
6. View eligible and ineligible candidates.
7. Approve the batch.
8. Generate certificates for eligible candidates.
9. Verify certificates using unique verification codes.

## Eligibility Criteria

Candidate eligibility is evaluated using the rules configured for each course:

- Minimum and maximum attendance percentage.
- Minimum and maximum theory marks.
- Minimum and maximum practical marks.

## Project Structure

```text
SkillPass/
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── App.css
│   └── package.json
│
├── services/
│   └── batch-service/
│       ├── prisma/
│       ├── src/
│       └── package.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js
- npm
- PostgreSQL

### Backend Setup

```bash
cd services/batch-service
npm install
```

Configure your PostgreSQL connection in the backend `.env` file.

Run database migrations:

```bash
npx prisma migrate deploy
```

Start the backend using the configured development script:

```bash
npm run dev
```

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the application at:

```text
http://localhost:5173
```

Backend API:

```text
http://localhost:4000
```

## Developer

**Siri Kanthi Achanta**

GitHub: https://github.com/Siri503/SkillPass

## Repository

https://github.com/Siri503/SkillPass
